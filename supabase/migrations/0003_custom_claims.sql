-- Prumo — Custom Access Token Hook (Sub-bloco 1.1)
--
-- Esta função é registrada como "Auth Hook" no dashboard do Supabase em:
--   Authentication → Hooks → Custom Access Token
--   Function name: public.custom_access_token_hook
--
-- Quando o usuário faz signin ou refresh do JWT, esta função recebe o
-- evento e injeta tenant_id + tenant_role nas claims do JWT. As policies
-- RLS leem `auth.jwt() ->> 'tenant_id'` para isolar tenants.

create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
as $$
declare
  claims jsonb;
  member record;
begin
  claims := event -> 'claims';

  -- Busca o vínculo ativo mais recente do usuário com algum tenant.
  -- Em V1 esperamos no máximo um vínculo ativo por usuário.
  select tm.tenant_id, tm.role
    into member
    from public.tenant_members tm
   where tm.user_id = (event ->> 'user_id')::uuid
     and tm.status = 'active'
   order by tm.created_at desc
   limit 1;

  if member.tenant_id is not null then
    claims := jsonb_set(claims, '{tenant_id}',   to_jsonb(member.tenant_id::text));
    claims := jsonb_set(claims, '{tenant_role}', to_jsonb(member.role::text));
  end if;

  return jsonb_set(event, '{claims}', claims);
end;
$$;

-- =====================================================================
-- Permissões: o hook roda como supabase_auth_admin.
-- =====================================================================

grant usage on schema public to supabase_auth_admin;

grant execute on function public.custom_access_token_hook(jsonb)
  to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook(jsonb)
  from authenticated, anon, public;

-- O hook precisa ler tenant_members. Não revogamos das demais roles —
-- usuários autenticados continuam acessando via policies em 0002_rls.sql.
grant select on public.tenant_members to supabase_auth_admin;

drop policy if exists tenant_members_auth_admin_read on public.tenant_members;
create policy tenant_members_auth_admin_read on public.tenant_members
  as permissive
  for select
  to supabase_auth_admin
  using (true);

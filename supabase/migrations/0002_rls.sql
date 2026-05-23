-- Prumo — Row-Level Security (Sub-bloco 1.1)
--
-- Habilita RLS em todas as tabelas e define políticas.
-- Princípio: cada usuário só acessa dados do próprio tenant. tenant_id
-- é injetado no JWT pela função custom_access_token_hook
-- (ver 0003_custom_claims.sql).

-- =====================================================================
-- Helpers
-- =====================================================================

create or replace function public.current_tenant_id()
returns uuid
language sql
stable
as $$
  select nullif(auth.jwt() ->> 'tenant_id', '')::uuid;
$$;

create or replace function public.is_tenant_admin()
returns boolean
language sql
stable
as $$
  select exists (
    select 1
      from public.tenant_members
     where user_id = auth.uid()
       and tenant_id = public.current_tenant_id()
       and role = 'admin'
       and status = 'active'
  );
$$;

-- =====================================================================
-- tenants
-- =====================================================================

alter table public.tenants enable row level security;

drop policy if exists tenants_select on public.tenants;
create policy tenants_select on public.tenants
  for select
  using (id = public.current_tenant_id());

drop policy if exists tenants_update on public.tenants;
create policy tenants_update on public.tenants
  for update
  using (id = public.current_tenant_id() and public.is_tenant_admin())
  with check (id = public.current_tenant_id());

-- INSERT/DELETE deliberadamente sem policy: só service_role pode criar
-- ou apagar tenants (signup do master, exclusão administrativa).

-- =====================================================================
-- tenant_members
-- =====================================================================

alter table public.tenant_members enable row level security;

drop policy if exists tenant_members_select on public.tenant_members;
create policy tenant_members_select on public.tenant_members
  for select
  using (tenant_id = public.current_tenant_id());

drop policy if exists tenant_members_admin_write on public.tenant_members;
create policy tenant_members_admin_write on public.tenant_members
  for all
  using (tenant_id = public.current_tenant_id() and public.is_tenant_admin())
  with check (tenant_id = public.current_tenant_id());

-- =====================================================================
-- invitations
-- =====================================================================

alter table public.invitations enable row level security;

drop policy if exists invitations_select on public.invitations;
create policy invitations_select on public.invitations
  for select
  using (tenant_id = public.current_tenant_id());

drop policy if exists invitations_admin_write on public.invitations;
create policy invitations_admin_write on public.invitations
  for all
  using (tenant_id = public.current_tenant_id() and public.is_tenant_admin())
  with check (tenant_id = public.current_tenant_id());

-- =====================================================================
-- hotmart_products
-- =====================================================================
-- Configuração global. Leitura pública (necessária para o frontend
-- mapear produtos no checkout). Escrita só por service_role.

alter table public.hotmart_products enable row level security;

drop policy if exists hotmart_products_select on public.hotmart_products;
create policy hotmart_products_select on public.hotmart_products
  for select
  using (true);

-- =====================================================================
-- plan_features
-- =====================================================================
-- Limites por plano são públicos: a UI precisa exibir "X/Y obras" e
-- comparar com o plano do tenant antes mesmo do signup.

alter table public.plan_features enable row level security;

drop policy if exists plan_features_select on public.plan_features;
create policy plan_features_select on public.plan_features
  for select
  using (true);

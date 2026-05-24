-- Prumo — Materials RLS + grants
-- Sub-bloco 3.1 do Bloco 3.
--
-- Isolamento por tenant em material_groups e materials. Politicas
-- seguem o padrao do Bloco 1/2 (ver 0002_rls.sql, 0006_activities_rls.sql)
-- com uma diferenca importante de escopo de escrita:
--
--   No Bloco 2, configuracao (phases/categorias/units) e composicao
--   de atividades (activity_inputs) tem WRITE so para tenant admin
--   (*_admin_write). No Bloco 3, materials usa _member_write porque o
--   spec define explicitamente que qualquer membro do tenant pode
--   importar planilhas — restringir a admin contradiria isso.
--   material_groups segue a mesma logica porque a importacao auto-cria
--   grupos faltantes (regra do spec).
--
-- Refinamento futuro: trocar _member_write por uma checagem mais
-- granular (e.g., has_permission('manage_materials')) quando o sistema
-- de permissoes do Bloco 1 estiver completo. As tabelas nao precisam
-- mudar — so as policies.

-- =====================================================================
-- material_groups
-- =====================================================================

alter table public.material_groups enable row level security;

drop policy if exists material_groups_select on public.material_groups;
create policy material_groups_select on public.material_groups
  for select
  using (tenant_id = public.current_tenant_id());

drop policy if exists material_groups_member_write on public.material_groups;
create policy material_groups_member_write on public.material_groups
  for all
  using (tenant_id = public.current_tenant_id())
  with check (tenant_id = public.current_tenant_id());

-- =====================================================================
-- materials
-- =====================================================================

alter table public.materials enable row level security;

drop policy if exists materials_select on public.materials;
create policy materials_select on public.materials
  for select
  using (tenant_id = public.current_tenant_id());

drop policy if exists materials_member_write on public.materials;
create policy materials_member_write on public.materials
  for all
  using (tenant_id = public.current_tenant_id())
  with check (tenant_id = public.current_tenant_id());

-- =====================================================================
-- Grants explicitos
-- =====================================================================
-- A 0004 ja configurou ALTER DEFAULT PRIVILEGES, mas heranca de grants
-- ja foi vista falhar em alguns timings (ver nota na 0006). Repetir
-- aqui eh idempotente e barato.

grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

grant select on all tables in schema public to anon;
grant usage, select on all sequences in schema public to anon;

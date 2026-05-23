-- Prumo — Activities RLS + grants
-- Sub-bloco 2.2 do Bloco 2.
--
-- Isolamento por tenant em todas as tabelas criadas pela 0005.
-- Policies seguem o padrao do Bloco 1 (ver 0002_rls.sql):
--   SELECT: qualquer membro do tenant.
--   WRITE (INSERT/UPDATE/DELETE): apenas tenant admin.
--
-- Refinamento futuro: trocar `is_tenant_admin()` por algo como
--   `is_tenant_admin() or public.has_permission('create_edit_activities')`
-- assim que a funcao has_permission(text) (que le tenant_members.permissions
-- jsonb do Bloco 1) for adicionada — sem precisar alterar as tabelas.
--
-- Guarda de "unidade do sistema nao pode ser deletada" continua sendo o
-- trigger units_block_system_delete (0005), nao policy.

-- =====================================================================
-- phases
-- =====================================================================

alter table public.phases enable row level security;

drop policy if exists phases_select on public.phases;
create policy phases_select on public.phases
  for select
  using (tenant_id = public.current_tenant_id());

drop policy if exists phases_admin_write on public.phases;
create policy phases_admin_write on public.phases
  for all
  using (tenant_id = public.current_tenant_id() and public.is_tenant_admin())
  with check (tenant_id = public.current_tenant_id());

-- =====================================================================
-- activity_categories
-- =====================================================================

alter table public.activity_categories enable row level security;

drop policy if exists activity_categories_select on public.activity_categories;
create policy activity_categories_select on public.activity_categories
  for select
  using (tenant_id = public.current_tenant_id());

drop policy if exists activity_categories_admin_write on public.activity_categories;
create policy activity_categories_admin_write on public.activity_categories
  for all
  using (tenant_id = public.current_tenant_id() and public.is_tenant_admin())
  with check (tenant_id = public.current_tenant_id());

-- =====================================================================
-- units
-- =====================================================================
-- A regra "unidade is_system nao pode ser deletada" eh enforced pelo
-- trigger units_block_system_delete (0005). A policy aqui so cuida do
-- isolamento por tenant.

alter table public.units enable row level security;

drop policy if exists units_select on public.units;
create policy units_select on public.units
  for select
  using (tenant_id = public.current_tenant_id());

drop policy if exists units_admin_write on public.units;
create policy units_admin_write on public.units
  for all
  using (tenant_id = public.current_tenant_id() and public.is_tenant_admin())
  with check (tenant_id = public.current_tenant_id());

-- =====================================================================
-- activities
-- =====================================================================

alter table public.activities enable row level security;

drop policy if exists activities_select on public.activities;
create policy activities_select on public.activities
  for select
  using (tenant_id = public.current_tenant_id());

drop policy if exists activities_admin_write on public.activities;
create policy activities_admin_write on public.activities
  for all
  using (tenant_id = public.current_tenant_id() and public.is_tenant_admin())
  with check (tenant_id = public.current_tenant_id());

-- =====================================================================
-- activity_phases   (m:n sem tenant_id proprio)
-- =====================================================================
-- Tenant eh derivado via activity_id. WRITE valida que phase_id tambem
-- pertence ao mesmo tenant — bloqueia "amarrar minha atividade na
-- fase de outro tenant".

alter table public.activity_phases enable row level security;

drop policy if exists activity_phases_select on public.activity_phases;
create policy activity_phases_select on public.activity_phases
  for select
  using (
    exists (
      select 1 from public.activities a
       where a.id = activity_phases.activity_id
         and a.tenant_id = public.current_tenant_id()
    )
  );

drop policy if exists activity_phases_admin_write on public.activity_phases;
create policy activity_phases_admin_write on public.activity_phases
  for all
  using (
    public.is_tenant_admin()
    and exists (
      select 1 from public.activities a
       where a.id = activity_phases.activity_id
         and a.tenant_id = public.current_tenant_id()
    )
  )
  with check (
    exists (
      select 1 from public.activities a
       where a.id = activity_phases.activity_id
         and a.tenant_id = public.current_tenant_id()
    )
    and exists (
      select 1 from public.phases p
       where p.id = activity_phases.phase_id
         and p.tenant_id = public.current_tenant_id()
    )
  );

-- =====================================================================
-- activity_inputs
-- =====================================================================

alter table public.activity_inputs enable row level security;

drop policy if exists activity_inputs_select on public.activity_inputs;
create policy activity_inputs_select on public.activity_inputs
  for select
  using (tenant_id = public.current_tenant_id());

drop policy if exists activity_inputs_admin_write on public.activity_inputs;
create policy activity_inputs_admin_write on public.activity_inputs
  for all
  using (tenant_id = public.current_tenant_id() and public.is_tenant_admin())
  with check (tenant_id = public.current_tenant_id());

-- =====================================================================
-- Grants explicitos
-- =====================================================================
-- A 0004 ja configurou ALTER DEFAULT PRIVILEGES, entao tabelas criadas
-- depois dela deveriam herdar os grants. Em projetos com as novas chaves
-- sb_publishable_* / sb_secret_*, a heranca ja foi vista falhar em alguns
-- timings — repetir aqui eh idempotente e barato.

grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

grant select on all tables in schema public to anon;
grant usage, select on all sequences in schema public to anon;

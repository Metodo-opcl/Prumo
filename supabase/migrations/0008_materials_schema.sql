-- Prumo — Materials schema
-- Sub-bloco 3.1 do Bloco 3 (Banco de Materiais e Insumos)
--
-- Cria 2 tabelas: material_groups, materials.
--
-- RLS e grants ficam na migration seguinte (0009_materials_rls.sql).
-- Os 4 grupos padrao (Material, Mao de Obra, Equipamento, Outros) sao
-- injetados em 0010 estendendo seed_tenant_defaults (sub-bloco 3.2).
-- FK activity_inputs.material_id -> materials(id) eh adicionada em 0011
-- (sub-bloco 3.3) para nao acoplar este arquivo ao Bloco 2 e permitir
-- rollback independente.
--
-- Decisao confirmada pelo operador no sub-bloco 3.0:
--   - material_groups: ON DELETE RESTRICT em materials.group_id (pendencia e)
--   - materials:       ON DELETE RESTRICT na futura FK em
--                      activity_inputs.material_id (pendencia f, vira na 0011)
--
-- Campos reservados em materials (supplier_id, brand, manufacturer_code)
-- existem aqui pensando no modulo de compras futuro. Nao aparecem em
-- nenhuma tela no Bloco 3.

-- =====================================================================
-- material_groups
-- =====================================================================
-- Grupos sao customizaveis por tenant. Os 4 padrao serao injetados pela
-- funcao seed_tenant_defaults estendida em 0010 no signup.

create table if not exists public.material_groups (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  order_index int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists material_groups_updated_at on public.material_groups;
create trigger material_groups_updated_at
  before update on public.material_groups
  for each row execute function public.set_updated_at();

create index if not exists material_groups_tenant_idx
  on public.material_groups (tenant_id);
create index if not exists material_groups_tenant_order_idx
  on public.material_groups (tenant_id, order_index);
-- Nome eh case-insensitive por tenant: evita duplicar "Material" e "material"
-- via importacao (que auto-cria grupos faltantes).
create unique index if not exists material_groups_tenant_name_unique
  on public.material_groups (tenant_id, lower(name));

-- =====================================================================
-- materials
-- =====================================================================
-- code eh unique por tenant. Excluir grupo em uso eh bloqueado pelo
-- ON DELETE RESTRICT em group_id (e a UI mostra "X materiais usam este
-- grupo. Desative-o em vez de excluir.").
--
-- unit_cost permanece nullable: spec define preco como opcional. O front
-- exibe badge amarelo "Sem preco" quando vazio. NAO bloqueia salvar nem
-- vinculacao com atividade.

create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  code text not null,
  description text not null,
  detailed_description text,
  group_id uuid references public.material_groups(id) on delete restrict,
  unit_id uuid references public.units(id) on delete restrict,
  unit_cost numeric(14,4) check (unit_cost is null or unit_cost >= 0),
  active boolean not null default true,

  -- Reservados para modulo de compras (nao exibidos no Bloco 3).
  -- supplier_id sera FK para suppliers(id) quando essa tabela existir.
  supplier_id uuid,
  brand text,
  manufacturer_code text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, code)
);

drop trigger if exists materials_updated_at on public.materials;
create trigger materials_updated_at
  before update on public.materials
  for each row execute function public.set_updated_at();

create index if not exists materials_tenant_idx
  on public.materials (tenant_id);
create index if not exists materials_tenant_group_idx
  on public.materials (tenant_id, group_id);
create index if not exists materials_tenant_unit_idx
  on public.materials (tenant_id, unit_id);
create index if not exists materials_tenant_active_idx
  on public.materials (tenant_id, active);
-- Busca por codigo eh case-insensitive: importacao usa para detectar
-- duplicatas (vai para aba "Serao atualizados") e o front filtra por
-- ilike. lower() permite usar o indice nesses dois cenarios.
create index if not exists materials_tenant_code_lower_idx
  on public.materials (tenant_id, lower(code));

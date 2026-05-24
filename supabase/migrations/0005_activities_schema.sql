-- Prumo — Activities schema
-- Sub-bloco 2.1 do Bloco 2 (Banco de Atividades e Indices)
--
-- Cria 6 tabelas: phases, activity_categories, units, activities,
-- activity_phases, activity_inputs. + 3 enums (productivity_mode,
-- cost_mode, input_group_type). + 1 trigger guardiao em units
-- (impede delete de unidades do sistema).
--
-- RLS e grants ficam na migration seguinte (0006_activities_rls.sql).
-- Defaults por tenant (5 fases / 16 categorias / 13 unidades) viram
-- na 0007 com a funcao seed_tenant_defaults().
--
-- Dependencias adiadas (intencionalmente nao tocadas aqui):
--   - activity_inputs.material_id eh uuid SEM FK por enquanto.
--     A tabela materials nasce no Bloco 3; la a FK eh adicionada.
--   - daily_production_logs (e o trigger de calculo de
--     productivity_calculated) ficam para o Bloco 4, junto com a
--     tabela works.
-- Ate la, productivity_calculated permanece null e o front mostra
-- "Aguardando dados" no modo auto.

-- =====================================================================
-- Enums
-- =====================================================================

do $$
begin
  if not exists (select 1 from pg_type where typname = 'productivity_mode') then
    create type public.productivity_mode as enum ('manual', 'auto');
  end if;
  if not exists (select 1 from pg_type where typname = 'cost_mode') then
    create type public.cost_mode as enum ('simple', 'composed');
  end if;
  if not exists (select 1 from pg_type where typname = 'input_group_type') then
    create type public.input_group_type as enum ('material', 'labor', 'equipment', 'other');
  end if;
end $$;

-- =====================================================================
-- phases
-- =====================================================================
-- Fases sao customizaveis por tenant. As 5 padrao (Obra Bruta,
-- Obra Fina, Piscina, Obra Externa, Obra Fina Externa) sao injetadas
-- pela funcao seed_tenant_defaults (migration 0007) no signup.

create table if not exists public.phases (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  order_index int not null default 0,
  color text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists phases_updated_at on public.phases;
create trigger phases_updated_at
  before update on public.phases
  for each row execute function public.set_updated_at();

create index if not exists phases_tenant_idx
  on public.phases (tenant_id);
create index if not exists phases_tenant_order_idx
  on public.phases (tenant_id, order_index);

-- =====================================================================
-- activity_categories
-- =====================================================================

create table if not exists public.activity_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  order_index int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists activity_categories_updated_at on public.activity_categories;
create trigger activity_categories_updated_at
  before update on public.activity_categories
  for each row execute function public.set_updated_at();

create index if not exists activity_categories_tenant_idx
  on public.activity_categories (tenant_id);
create index if not exists activity_categories_tenant_order_idx
  on public.activity_categories (tenant_id, order_index);

-- =====================================================================
-- units
-- =====================================================================
-- Cada tenant recebe a lista padrao via seed_tenant_defaults com
-- is_system=true. Tenant pode criar unidades adicionais
-- (is_system=false). Unidades do sistema nao podem ser deletadas:
-- o trigger BEFORE DELETE enforce a regra mesmo em SQL direto.

create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  abbreviation text not null,
  name text not null,
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists units_tenant_idx
  on public.units (tenant_id);
-- abbreviation eh case-insensitive: "m2" e "M2" sao a mesma unidade.
create unique index if not exists units_tenant_abbrev_unique
  on public.units (tenant_id, lower(abbreviation));

create or replace function public.units_prevent_system_delete()
returns trigger
language plpgsql
as $$
begin
  if old.is_system then
    raise exception
      'Unidade de sistema nao pode ser deletada (%, %).',
      old.abbreviation, old.name
      using errcode = 'P0001';
  end if;
  return old;
end;
$$;

drop trigger if exists units_block_system_delete on public.units;
create trigger units_block_system_delete
  before delete on public.units
  for each row execute function public.units_prevent_system_delete();

-- =====================================================================
-- activities
-- =====================================================================
-- code eh unique por tenant. Categorias/unidades em uso nao podem ser
-- removidas (FK on delete restrict).
--
-- Modo de custo:
--   simple   -> usa direct_cost direto.
--   composed -> soma activity_inputs.total_cost (calculo na app).
-- Modo de produtividade:
--   manual -> usa productivity_manual.
--   auto   -> usa productivity_calculated quando sample_count >= 3;
--             abaixo disso o front exibe "Aguardando dados".
-- O banco apenas guarda os valores; o "indice efetivo" eh decidido
-- pela camada de aplicacao.

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  code text not null,
  name text not null,
  description text,
  unit_id uuid references public.units(id) on delete restrict,
  category_id uuid references public.activity_categories(id) on delete restrict,
  alert_enabled boolean not null default true,
  alert_days int not null default 2 check (alert_days >= 0),
  productivity_mode public.productivity_mode not null default 'auto',
  productivity_manual numeric(14,4),
  productivity_calculated numeric(14,4),
  productivity_sample_count int not null default 0
    check (productivity_sample_count >= 0),
  cost_mode public.cost_mode not null default 'composed',
  direct_cost numeric(14,4),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, code)
);

drop trigger if exists activities_updated_at on public.activities;
create trigger activities_updated_at
  before update on public.activities
  for each row execute function public.set_updated_at();

create index if not exists activities_tenant_idx
  on public.activities (tenant_id);
create index if not exists activities_tenant_category_idx
  on public.activities (tenant_id, category_id);
create index if not exists activities_tenant_unit_idx
  on public.activities (tenant_id, unit_id);
create index if not exists activities_tenant_active_idx
  on public.activities (tenant_id, active);

-- =====================================================================
-- activity_phases   (atividade <-> fase, many-to-many)
-- =====================================================================
-- Cascade nos dois lados: o vinculo some quando o pai some, mas
-- nem a atividade nem a fase somem por causa do vinculo.

create table if not exists public.activity_phases (
  activity_id uuid not null references public.activities(id) on delete cascade,
  phase_id uuid not null references public.phases(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (activity_id, phase_id)
);

create index if not exists activity_phases_phase_idx
  on public.activity_phases (phase_id);

-- =====================================================================
-- activity_inputs
-- =====================================================================
-- material_id eh uuid SEM FK por enquanto. A tabela materials nasce
-- no Bloco 3; la a FK sera adicionada via:
--   alter table public.activity_inputs
--     add constraint activity_inputs_material_id_fkey
--     foreign key (material_id) references public.materials(id)
--     on delete set null;
-- Ate la, o front aceita cadastro manual (material_id=null,
-- descricao/unidade/grupo digitados).

create table if not exists public.activity_inputs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  activity_id uuid not null references public.activities(id) on delete cascade,
  material_id uuid,
  code text,
  description text not null,
  group_type public.input_group_type not null,
  unit text not null,
  coefficient numeric(14,6) not null default 0
    check (coefficient >= 0),
  unit_cost numeric(14,4) not null default 0
    check (unit_cost >= 0),
  total_cost numeric(20,6)
    generated always as (coefficient * unit_cost) stored,
  created_at timestamptz not null default now()
);

create index if not exists activity_inputs_tenant_idx
  on public.activity_inputs (tenant_id);
create index if not exists activity_inputs_activity_idx
  on public.activity_inputs (activity_id);
create index if not exists activity_inputs_group_idx
  on public.activity_inputs (activity_id, group_type);

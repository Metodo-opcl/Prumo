-- Prumo — Initial schema
-- Sub-bloco 1.1 da Fundação Multi-tenant.
--
-- Cria 5 tabelas: tenants, tenant_members, invitations, hotmart_products,
-- plan_features. Enums para plan, plan_status, member_role, member_status.
-- RLS é habilitada na migration seguinte (0002_rls.sql).

-- =====================================================================
-- Enums
-- =====================================================================

do $$
begin
  if not exists (select 1 from pg_type where typname = 'plan') then
    create type public.plan as enum ('free', 'starter', 'silver', 'gold');
  end if;
  if not exists (select 1 from pg_type where typname = 'plan_status') then
    create type public.plan_status as enum ('active', 'suspended', 'cancelled');
  end if;
  if not exists (select 1 from pg_type where typname = 'member_role') then
    create type public.member_role as enum ('admin', 'user');
  end if;
  if not exists (select 1 from pg_type where typname = 'member_status') then
    create type public.member_status as enum ('active', 'invited', 'removed');
  end if;
end $$;

-- =====================================================================
-- Helper: trigger genérico para updated_at
-- =====================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- =====================================================================
-- tenants
-- =====================================================================

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  cnpj text,
  logo_url text,
  cep text,
  address text,
  address_number text,
  address_complement text,
  neighborhood text,
  city text,
  state text,
  country text default 'BR',
  phone text,
  email text,
  website text,
  plan public.plan not null default 'free',
  plan_status public.plan_status not null default 'active',
  hotmart_subscription_id text,
  working_days_per_week int not null default 5
    check (working_days_per_week between 1 and 7),
  working_days_per_month int not null default 22
    check (working_days_per_month between 1 and 31),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists tenants_updated_at on public.tenants;
create trigger tenants_updated_at
  before update on public.tenants
  for each row execute function public.set_updated_at();

create index if not exists tenants_plan_idx        on public.tenants (plan);
create index if not exists tenants_plan_status_idx on public.tenants (plan_status);

create unique index if not exists tenants_cnpj_unique
  on public.tenants (cnpj) where cnpj is not null;
create unique index if not exists tenants_hotmart_subscription_unique
  on public.tenants (hotmart_subscription_id) where hotmart_subscription_id is not null;

-- =====================================================================
-- tenant_members
-- =====================================================================

create table if not exists public.tenant_members (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.member_role not null default 'user',
  permissions jsonb not null default '{}'::jsonb,
  access_all_works boolean not null default true,
  work_ids uuid[] not null default '{}',
  status public.member_status not null default 'active',
  last_activity_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, user_id)
);

drop trigger if exists tenant_members_updated_at on public.tenant_members;
create trigger tenant_members_updated_at
  before update on public.tenant_members
  for each row execute function public.set_updated_at();

create index if not exists tenant_members_tenant_idx on public.tenant_members (tenant_id);
create index if not exists tenant_members_user_idx   on public.tenant_members (user_id);
create index if not exists tenant_members_status_idx on public.tenant_members (status);

-- =====================================================================
-- invitations
-- =====================================================================

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  invited_by uuid not null references auth.users(id),
  email text not null,
  name text not null,
  role public.member_role not null default 'user',
  permissions jsonb not null default '{}'::jsonb,
  access_all_works boolean not null default true,
  work_ids uuid[] not null default '{}',
  token text unique not null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists invitations_tenant_idx on public.invitations (tenant_id);
create index if not exists invitations_email_idx  on public.invitations (email);
create index if not exists invitations_token_idx  on public.invitations (token);
create index if not exists invitations_pending_idx
  on public.invitations (tenant_id)
  where accepted_at is null and cancelled_at is null;

-- =====================================================================
-- hotmart_products
-- =====================================================================

create table if not exists public.hotmart_products (
  id uuid primary key default gen_random_uuid(),
  hotmart_product_id text unique not null,
  plan public.plan not null,
  description text,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- plan_features
-- =====================================================================
-- Limites e feature flags por plano. feature_key = 'base' representa os
-- limites principais; outros valores ficam reservados para módulos
-- cobrados à parte (extensibilidade futura).

create table if not exists public.plan_features (
  id uuid primary key default gen_random_uuid(),
  plan public.plan not null,
  max_members int,
  max_works int,
  feature_key text not null default 'base',
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique (plan, feature_key)
);

create index if not exists plan_features_plan_idx on public.plan_features (plan);

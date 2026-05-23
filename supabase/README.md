# supabase/

Base de dados do Prumo. Multi-tenant com isolamento via RLS.

```
supabase/
├── README.md                              este arquivo
├── migrations/
│   ├── 0001_initial_schema.sql           5 tabelas + enums + triggers
│   ├── 0002_rls.sql                      RLS em tudo + helpers
│   ├── 0003_custom_claims.sql            hook do JWT (tenant_id)
│   ├── 0004_grants.sql                   GRANTs explícitos (fix p/ novas chaves sb_*)
│   ├── 0005_activities_schema.sql        6 tabelas do Banco de Atividades (Bloco 2)
│   ├── 0006_activities_rls.sql           RLS + grants do Bloco 2
│   └── 0007_seed_tenant_defaults.sql     função que popula defaults por tenant
└── seeds/
    ├── plan_features.sql                 limites dos 4 planos (Free/Starter/Silver/Gold)
    └── hotmart_products.sql              mapeamento Hotmart → plano (placeholder)
```

---

## Passo a passo (uma vez por ambiente)

### 1. Criar projeto Supabase

1. Em [supabase.com](https://supabase.com), criar um novo projeto.
2. Anotar:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY` (nunca expor no
     browser; ela vai só no servidor).
3. Copiar `.env.example` para `.env.local` e preencher.

### 2. Aplicar migrations

Opção A — Supabase CLI (recomendado):

```bash
# Link com o projeto remoto (uma vez)
npx supabase login
npx supabase link --project-ref <project-ref>

# Aplicar as 3 migrations
npx supabase db push
```

Opção B — SQL Editor do dashboard:

1. Abrir Supabase → SQL Editor.
2. Colar e rodar `migrations/0001_initial_schema.sql`.
3. Repetir para `0002_rls.sql`, `0003_custom_claims.sql`,
   `0004_grants.sql`, `0005_activities_schema.sql`,
   `0006_activities_rls.sql` e `0007_seed_tenant_defaults.sql`
   (nesta ordem).

As migrations são idempotentes (`create ... if not exists`,
`drop policy if exists`, `grant`/`alter default privileges`),
então podem ser reaplicadas sem efeito colateral.

> **Por que `0004_grants.sql`?** Projetos Supabase que usam as novas
> chaves `sb_publishable_*` / `sb_secret_*` por vezes não aplicam os
> privilégios padrão em tabelas criadas via migration. Sem grants, o
> service_role recebe 403 "permission denied" mesmo bypassando RLS.
> A migration 0004 cura isso e configura `ALTER DEFAULT PRIVILEGES`
> para tabelas futuras herdarem grants corretamente.

### 3. Rodar seeds

```bash
# Via CLI (com a conexão linkada)
psql "$DATABASE_URL" -f supabase/seeds/plan_features.sql
```

Ou cole no SQL Editor. O seed de `plan_features` é obrigatório — sem
ele, o app não consegue ler os limites e bloqueia operações de
criar obra/convidar membro.

O seed de `hotmart_products` fica para o Sub-bloco 1.7 (webhook), quando
você tiver os product_ids reais da Hotmart.

### 4. Ativar o Custom Access Token Hook

Após `0003_custom_claims.sql` rodar:

1. Supabase → **Authentication** → **Hooks** (aba "Hooks").
2. **Custom Access Token Hook** → **Enable**.
3. **Schema**: `public`.
4. **Function name**: `custom_access_token_hook`.
5. Salvar.

A partir daí, cada signin/refresh injeta `tenant_id` e `tenant_role`
nas claims do JWT, e as policies RLS funcionam.

### 5. Gerar types TypeScript (opcional, recomendado)

Os tipos em `lib/types/database.ts` são mantidos à mão neste sub-bloco.
Quando o projeto Supabase estiver linkado, regenere:

```bash
npx supabase gen types typescript --linked > lib/types/database.ts
```

---

## Variáveis de ambiente necessárias

Veja `.env.example` na raiz. Para o Sub-bloco 1.1 e 1.2:

- `NEXT_PUBLIC_SUPABASE_URL`        (público)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`   (público)
- `SUPABASE_SERVICE_ROLE_KEY`       (SERVER-ONLY — protege)

---

## Modelo de dados — resumo

```
tenants
   ↓ 1:N
tenant_members ── user_id ── auth.users
   ↓ 1:N
invitations (token único, expira em 7 dias)

plan_features (configuração — limites por plano)
hotmart_products (configuração — mapeamento de produto Hotmart → plano)
```

- Tudo escopado por `tenant_id`.
- RLS força isolamento no banco — código que esquecer de filtrar
  `tenant_id` retorna conjunto vazio (não vaza).
- `current_tenant_id()` lê do JWT (claim injetada pelo hook).
- `is_tenant_admin()` valida vínculo ativo + role admin no tenant
  do JWT.

---

## Como validar o setup

Após aplicar tudo, no SQL Editor:

```sql
-- Tabelas
select table_name from information_schema.tables
 where table_schema = 'public' order by table_name;
-- esperado (apos 0001..0005):
--   activities, activity_categories, activity_inputs, activity_phases,
--   hotmart_products, invitations, phases, plan_features,
--   tenant_members, tenants, units

-- RLS habilitada?
select relname, relrowsecurity
  from pg_class
 where relnamespace = 'public'::regnamespace
   and relname in ('tenants','tenant_members','invitations',
                   'hotmart_products','plan_features',
                   'phases','activity_categories','units',
                   'activities','activity_phases','activity_inputs');
-- esperado: relrowsecurity = true em todas (apos 0002 e 0006)

-- Seed dos planos
select plan, feature_key, max_members, max_works
  from public.plan_features
 order by plan;
-- esperado: 4 linhas (free/starter/silver/gold com os limites)

-- Função do hook existe?
select proname from pg_proc
 where proname = 'custom_access_token_hook';
-- esperado: 1 linha

-- Função seed_tenant_defaults existe?
select proname from pg_proc
 where proname = 'seed_tenant_defaults';
-- esperado: 1 linha

-- Defaults populados para um tenant (Bloco 2)
-- Substitua <tenant_id> por um id real (ex.: o do user de teste).
-- select count(*) from public.phases              where tenant_id = '<tenant_id>'; -- 5
-- select count(*) from public.activity_categories where tenant_id = '<tenant_id>'; -- 16
-- select count(*) from public.units               where tenant_id = '<tenant_id>'; -- 13
```

---

## Reverter (cuidado — destrutivo)

```sql
-- 0004_grants e 0006 (grants/RLS) sao idempotentes; n.precisa rollback explícito.
-- Os DROPs abaixo derrubam as tabelas e tipos do Bloco 2 e do Bloco 1.

-- 0005/0006/0007 (Bloco 2)
drop function if exists public.seed_tenant_defaults(uuid);
drop table if exists public.activity_inputs     cascade;
drop table if exists public.activity_phases     cascade;
drop table if exists public.activities          cascade;
drop table if exists public.units               cascade;
drop table if exists public.activity_categories cascade;
drop table if exists public.phases              cascade;
drop function if exists public.units_prevent_system_delete();
drop type if exists public.input_group_type;
drop type if exists public.cost_mode;
drop type if exists public.productivity_mode;

-- 0001..0003 (Bloco 1)
drop policy if exists tenant_members_auth_admin_read on public.tenant_members;
drop function if exists public.custom_access_token_hook(jsonb);
drop function if exists public.is_tenant_admin();
drop function if exists public.current_tenant_id();
drop table if exists public.plan_features    cascade;
drop table if exists public.hotmart_products cascade;
drop table if exists public.invitations      cascade;
drop table if exists public.tenant_members   cascade;
drop table if exists public.tenants          cascade;
drop function if exists public.set_updated_at();
drop type if exists public.member_status;
drop type if exists public.member_role;
drop type if exists public.plan_status;
drop type if exists public.plan;
```

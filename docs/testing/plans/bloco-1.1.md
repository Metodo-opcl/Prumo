# Plano De Testes — Sub-bloco 1.1 (Supabase + RLS + Tipos)

> Bloco 1 — Fundação Multi-tenant
> Sub-bloco 1.1 — Schema, RLS, custom claim, seeds, wrappers TS.
> Branch: `feat/fundacao`

---

## 1. Feature

Modelar no Supabase a base multi-tenant (5 tabelas + enums + RLS +
custom access token hook), além dos wrappers TypeScript que o app vai
usar nos próximos sub-blocos.

## 2. Objetivo Do Usuário

Que os dados de cada construtora fiquem isolados **no banco** (não só
no código), e que o app Next consiga conversar com o Supabase com
tipos fortes desde o primeiro sub-bloco que escrever lógica real
(1.2 = auth).

## 3. Critérios De Aceite

- [ ] **AC-1**: 3 migrations idempotentes em `supabase/migrations/`:
  schema, RLS, custom claims. Cada uma roda sozinha sem erro.
- [ ] **AC-2**: Todas as 5 tabelas existem com as colunas, tipos e
  defaults do prompt (incluindo `working_days_per_week`/`_per_month`).
- [ ] **AC-3**: RLS ativada em **todas** as 5 tabelas.
- [ ] **AC-4**: Helper `public.current_tenant_id()` extrai
  `tenant_id` do JWT.
- [ ] **AC-5**: Helper `public.is_tenant_admin()` retorna true só
  para membros ativos com `role = 'admin'` no tenant do JWT.
- [ ] **AC-6**: Política em `tenants` permite SELECT só do próprio
  tenant; UPDATE só por admin do próprio tenant.
- [ ] **AC-7**: Política em `tenant_members` e `invitations` segue o
  mesmo padrão (tenant próprio; escrita só por admin).
- [ ] **AC-8**: `plan_features` é leitura pública (para mostrar
  limites na UI); escrita só via service_role.
- [ ] **AC-9**: `custom_access_token_hook` injeta `tenant_id` e
  `tenant_role` nas claims do JWT.
- [ ] **AC-10**: Seed de `plan_features` cobre os 4 planos com os
  limites do prompt (free 2/1, starter 6/3, silver 10/5, gold ∞/∞).
- [ ] **AC-11**: Wrappers TS expõem `createClient()` para browser e
  server, e `createAdminClient()` server-only (com `import 'server-only'`).
- [ ] **AC-12**: `lib/env.ts` falha com mensagem clara quando uma var
  obrigatória está ausente.
- [ ] **AC-13**: `npm run type-check` zero erros.
- [ ] **AC-14**: `npm run build` ok.
- [ ] **AC-15**: `npm run test:e2e` mantém suíte verde (sem regressão
  no scaffold do 1.0).

## 4. Cenários Principais

- **C1**: Aplicar migrations em uma instância Supabase nova → 5 tabelas
  + 3 funções + RLS em todas + seed dos planos.
- **C2**: Usuário autenticado consulta `tenants` → vê apenas o seu.
- **C3**: Usuário tenta `UPDATE` em outro tenant → bloqueado por RLS.
- **C4**: Hook é acionado em signin → JWT vem com `tenant_id`.

## 5. Cenários Alternativos

- **A1**: Usuário sem `tenant_member` ativo recebe JWT **sem**
  `tenant_id` (claims base). `current_tenant_id()` retorna null,
  policies negam acesso a tabelas tenant-scoped.
- **A2**: Usuário com múltiplos tenants ativos (futuro) — hook pega o
  mais recente; aceitamos como limitação V1.

## 6. Edge Cases

- **E1**: `auth.jwt() ->> 'tenant_id'` ausente → `current_tenant_id()`
  retorna null; comparações com `null` excluem registros.
- **E2**: Service role bypassa RLS → seeds, signup, webhook funcionam.
- **E3**: `hotmart_subscription_id` duplicado entre tenants → bloqueado
  por unique partial index.

## 7. Riscos De Regressão

- Mudar `tsconfig.json` ou imports do `next` quebrar o type-check do
  scaffold 1.0. **Mitigação:** type-check ao final.
- Importar `lib/supabase/admin.ts` em um Client Component → vaza chave
  service_role. **Mitigação:** `import 'server-only'` no topo do arquivo.

## 8. Cobertura Proposta

| Tipo | Onde | Status |
|---|---|---|
| Schema SQL | `supabase/migrations/0001_initial_schema.sql` | criado |
| RLS SQL | `supabase/migrations/0002_rls.sql` | criado |
| Hook SQL | `supabase/migrations/0003_custom_claims.sql` | criado |
| Seed planos | `supabase/seeds/plan_features.sql` | criado |
| Tipos TS | `lib/types/database.ts` | criado |
| Wrappers TS | `lib/supabase/*.ts` + `lib/env.ts` | criado |
| Smoke env validation | `tests/e2e/_lib-env.spec.ts` (fixme) | placeholder |
| Smoke RLS isolation | `tests/e2e/_rls-isolation.spec.ts` (fixme) | **deferido para 1.8** com credenciais reais |

A validação **runtime** das migrations e da RLS exige instância
Supabase provisionada — entra no Sub-bloco 1.8 (E2E críticos com
credenciais reais).

## 9. Pontos Abertos / Limitações Conhecidas

- **Tipos hand-written.** Vai ser substituído por
  `supabase gen types typescript --linked > lib/types/database.ts`
  quando o projeto Supabase existir.
- **Hook precisa ser ativado no dashboard.** A migration cria a função
  e dá grants, mas o ativador "Authentication → Hooks → Custom Access
  Token" é manual. Documentado em `supabase/README.md`.
- **`current_tenant_id()` assume 1 tenant ativo por usuário**.
  Multi-tenant por usuário virá depois.

## 10. Validação Manual

```bash
npm run type-check    # 0 erros
npm run build         # OK
npm run test:e2e      # sem regressão (6 pass, 25 skipped)

# Quando o Supabase estiver provisionado:
# 1. Aplicar migrations: supabase db push  (ou via SQL editor do dashboard)
# 2. Aplicar seeds:      psql -f supabase/seeds/plan_features.sql
# 3. Ativar hook no dashboard:
#    Authentication → Hooks → Custom Access Token →
#    "public.custom_access_token_hook"
# 4. (Sub-bloco 1.2+) testar signup ponta a ponta.
```

## 11. Resultado Da Validação

Executado em 2026-05-23 na branch `feat/fundacao`.

| Comando | Resultado |
|---|---|
| `npm run type-check` | OK — 0 erros |
| `npm run build` | OK — `/` static, ~88 KB First Load JS (sem regressão) |
| `npm run test:e2e` | **6 passed / 25 skipped** em 7.3s |

Observação operacional: o dev server do preview Claude precisou ser
reiniciado antes da rodada — o HMR ficou em estado obsoleto após a
adição de muitos arquivos fora de `app/`. Sem o preview rodando, a
suíte passou na primeira tentativa.

Validação **runtime** das migrations e da RLS ficou fora do escopo
deste sub-bloco (precisa de instância Supabase real). Entra em 1.8
(E2E críticos com credenciais).

Pendências conhecidas (§ 9 continua válida):

- Hook custom_access_token_hook precisa ser ativado manualmente no
  dashboard Supabase (Auth → Hooks).
- Tipos hand-written; regenerar com `supabase gen types typescript`
  quando o projeto estiver linkado.

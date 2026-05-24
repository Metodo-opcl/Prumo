# Plano De Testes — Bloco 3: Banco de Materiais e Insumos

> Documento vivo. Esboçado no sub-bloco 3.0, refinado a cada sub-bloco. Cobre o
> escopo inteiro do bloco. Os cenários ganham `test.fixme` correspondentes em
> `tests/e2e/*.fixme.spec.ts` ao longo dos sub-blocos e viram testes reais no
> sub-bloco 3.11.

---

## 1. Feature

Banco de Materiais multi-tenant — biblioteca de insumos (materiais físicos,
mão de obra, equipamentos) com grupos customizáveis, CRUD completo,
importação/atualização por planilha e snapshot de preço na vinculação com
atividades (Bloco 2) e orçamentos (Bloco 5).

## 2. Objetivo Do Usuário

Construtoras precisam de uma fonte única de preços de insumos para alimentar o
cálculo de custo das atividades compostas (Bloco 2) e dos orçamentos
(Bloco 5). O Banco de Materiais é essa biblioteca: cada material tem código,
unidade, grupo, preço atual e descrição. Sem ele, atividades compostas não
calculam custo automaticamente e o orçamento perde a base de custo real.

## 3. Critérios De Aceite (Testáveis)

### Schema / RLS (sub-bloco 3.1)
- [ ] **AC-1.1**: tenants distintos não veem `material_groups` nem `materials` uns dos outros (RLS).
- [ ] **AC-1.2**: `code` de material é único por tenant — duplicar no mesmo tenant rejeita; em tenants diferentes é permitido.
- [ ] **AC-1.3**: campos reservados (`supplier_id`, `brand`, `manufacturer_code`) existem no schema mas não aparecem em nenhuma página.
- [ ] **AC-1.4**: deletar `material_group` em uso é bloqueado no banco (`ON DELETE RESTRICT`) — UI mostra mensagem clara antes de tentar.

### Seeds (sub-bloco 3.2)
- [ ] **AC-2.1**: novo tenant criado via signup recebe automaticamente os 4 grupos padrão (Material, Mão de Obra, Equipamento, Outros) com `order_index` 1..4 (consistente com fases).
- [ ] **AC-2.2**: `seed_tenant_defaults` estendido continua idempotente — rodar 2x não duplica grupos.
- [ ] **AC-2.3**: rollback do signup (caso tenant falhe) não deixa `material_groups` órfãos.

### FK `activity_inputs.material_id` (sub-bloco 3.3)
- [ ] **AC-3.1**: FK `activity_inputs.material_id → materials(id)` adicionada via migration sem quebrar `activity_inputs` existentes (campo nullable).
- [ ] **AC-3.2**: tentar deletar `material` em uso é bloqueado no banco (`ON DELETE RESTRICT`).
- [ ] **AC-3.3**: insumo cadastrado manualmente (sem `material_id`) continua válido após a migração.

### Gestão de grupos — `/configuracoes/grupos-materiais` (sub-bloco 3.4)
- [ ] **AC-4.1**: criar, renomear e ativar/inativar grupo persistem.
- [ ] **AC-4.2**: reordenação persiste `order_index` (mecanismo a decidir — pendência **(b)**).
- [ ] **AC-4.3**: tentar deletar grupo com materiais vinculados mostra mensagem bloqueante "X materiais usam este grupo. Desative-o em vez de excluir."
- [ ] **AC-4.4**: inativar grupo NÃO inativa os materiais vinculados.

### Tabela `/materiais` (sub-bloco 3.5)
- [ ] **AC-5.1**: tabela lista materiais do tenant com Código, Descrição, Grupo (badge), Unidade, Custo, Usado em, Status, Ações.
- [ ] **AC-5.2**: busca em tempo real filtra por código ou descrição (case-insensitive).
- [ ] **AC-5.3**: filtros (grupo multi-select / status / com-preço x sem-preço) funcionam combinados.
- [ ] **AC-5.4**: toggle ativo/inativo inline persiste sem reload.
- [ ] **AC-5.5**: badge amarelo "Sem preço" aparece quando `unit_cost` é `null` ou `0`.
- [ ] **AC-5.6**: número formatado em R$ (separador de milhar PT-BR) na coluna Custo.

### Formulário (sub-bloco 3.6)
- [ ] **AC-6.1**: `/materiais/novo` valida obrigatórios (código único, descrição, grupo, unidade).
- [ ] **AC-6.2**: preço opcional — salva e exibe badge "Sem preço" depois.
- [ ] **AC-6.3**: `/materiais/[id]` carrega valores atuais; salvar atualiza `updated_at`.
- [ ] **AC-6.4**: duplicar cria entrada independente com sufixo " (cópia)" na descrição e código sugerido novo.
- [ ] **AC-6.5**: tooltips de Código, Custo e Grupo aparecem conforme spec.
- [ ] **AC-6.6**: nunca bloqueia salvar por ausência de preço — só sinaliza.

### Coluna "Usado em" (sub-bloco 3.7)
- [ ] **AC-7.1**: contador exibe número de `activity_inputs` distintas (por `activity_id`) que referenciam o material.
- [ ] **AC-7.2**: clique no contador abre painel lateral com nome/código/fase das atividades vinculadas.
- [ ] **AC-7.3**: contador reflete remoção do insumo na atividade após reload (estratégia depende de **(d)**).

### Importação `/materiais` (sub-bloco 3.8)
- [ ] **AC-8.1**: aceita formato(s) de planilha conforme pendência **(c)**; valida cabeçalho.
- [ ] **AC-8.2**: preview em 3 abas — "Serão criados (X)", "Serão atualizados (X)", "Com erro (X)".
- [ ] **AC-8.3**: grupos inexistentes são criados automaticamente; unidades inexistentes viram erro de linha (não criam).
- [ ] **AC-8.4**: código duplicado vai para aba "Atualizados" e sobrescreve `description` e `unit_cost`.
- [ ] **AC-8.5**: usuário pode desmarcar linhas individualmente antes de confirmar.
- [ ] **AC-8.6**: download do template e download do relatório de erros (CSV).
- [ ] **AC-8.7**: importação permitida para qualquer membro do tenant, não só admin.

### Atualização de preços em lote (sub-bloco 3.9)
- [ ] **AC-9.1**: template simplificado (`codigo, custo_unitario`) disponível para download.
- [ ] **AC-9.2**: atualiza apenas `unit_cost` dos materiais cujo `code` existir no tenant.
- [ ] **AC-9.3**: materiais não encontrados são listados como erro.
- [ ] **AC-9.4**: NÃO altera `activity_inputs` existentes nem itens de orçamentos.

### Snapshot + "Sincronizar preço" (sub-bloco 3.10)
- [ ] **AC-10.1**: ao vincular `material` em `activity_input`, os campos `description`, `unit`, `unit_cost` (e `group_type` derivado do grupo) são copiados como snapshot.
- [ ] **AC-10.2**: alterar `unit_cost` no `materials` NÃO atualiza nenhum `activity_input` automaticamente.
- [ ] **AC-10.3**: botão "Sincronizar preço" em `app/(app)/atividades/[id]/InsumosTab.tsx` (retroflag autorizada) atualiza apenas o `unit_cost` daquele insumo específico.
- [ ] **AC-10.4**: badge visual no insumo quando `unit_cost` snapshot ≠ `materials.unit_cost` atual.

### E2E reais + polimento (sub-bloco 3.11)
- [ ] **AC-11.1**: testes E2E (sem `fixme`) cobrindo grupos, CRUD, importação, preços em lote e snapshot/sync.
- [ ] **AC-11.2**: `npm run type-check` passa.
- [ ] **AC-11.3**: smoke manual final dos 6 cenários da seção 4 documentado.

## 4. Cenários Principais (Caminho Feliz)

- **C1**: signup novo → tenant recebe 4 grupos padrão + 13 unidades (Bloco 2) → `/materiais` aparece vazio com CTA "Novo material".
- **C2**: criar material com preço (`ARGAMASSA AC3 - 30KG` / R$ 42,00 / sc / Material) → vincular em uma activity_input → custo da atividade calcula = `coefficient * 42,00`.
- **C3**: criar material sem preço → tabela exibe badge amarelo "Sem preço" → vincular em atividade → atividade salva sem bloqueio, sinalização propaga.
- **C4**: importar planilha de 10 materiais com 1 unidade inválida → preview mostra "Criados (9)" e "Com erro (1)" → confirmar → 9 criados, relatório de erro disponível.
- **C5**: atualizar preços em lote (5 materiais) → preços atualizados na tabela → `activity_inputs` antigas mantêm preço original → criar nova activity_input agora usa preço novo.
- **C6**: clicar "Sincronizar preço" em um insumo de atividade → `unit_cost` daquele insumo atualizado, badge de desatualização some, outros insumos da mesma atividade intocados.

## 5. Cenários Alternativos

- **A1**: importar planilha com código duplicado de material existente → linha vai para aba "Serão atualizados" → confirmar sobrescreve `description` e `unit_cost`.
- **A2**: tentar excluir material em uso por `activity_inputs` → modal bloqueia com "Este material está em uso em X atividades. Desative-o em vez de excluir."
- **A3**: tentar excluir grupo com materiais → modal bloqueia com "X materiais usam este grupo. Desative-o em vez de excluir."
- **A4**: importar planilha vazia → mensagem "nenhuma linha encontrada".
- **A5**: duas sessões editando o mesmo material → última escrita vence (sem optimistic lock no Bloco 3).
- **A6**: importação por usuário não-admin → aceita normalmente (regra explícita do spec).

## 6. Edge Cases

- **E1**: 5000 materiais no tenant → tabela paginada/virtual scroll, busca permanece fluida.
- **E2**: planilha com 1000 linhas → preview não trava o navegador; upload e parse rodam server-side.
- **E3**: `unit_cost` zero (aceita, gera badge "Sem preço") vs negativo (rejeitar com erro de linha).
- **E4**: código com caracteres especiais (espaços, acentos) → aceitar, fazer trim, manter case.
- **E5**: planilha `.xlsx` corrompida ou de formato inesperado → mensagem clara, sem stacktrace.
- **E6**: signup falha após criar `material_groups` → rollback completo (sem grupos órfãos).
- **E7**: deletar grupo inativo sem materiais → permitido.
- **E8**: importar com unidade existente porém **inativa** → ainda é erro? (ponto aberto).
- **E9**: contador "Usado em" considerar apenas `activity_inputs` ativas? (atividades inativas/arquivadas no Bloco 2 não bloqueiam contagem.)
- **E10**: snapshot desatualizado em massa (preço subiu para 200 materiais) → "Sincronizar preço" é por insumo; não há "sincronizar tudo" no Bloco 3 (confirmar).
- **E11**: tentar deletar último grupo do tenant → permitido se sem materiais; senão bloqueia normal.

## 7. Riscos De Regressão

- [`supabase/migrations/0007_seed_tenant_defaults.sql`](../../supabase/migrations/0007_seed_tenant_defaults.sql) — vai ganhar grupos de materiais; verificar idempotência e rollback do signup.
- [`app/signup/actions.ts`](../../app/signup/actions.ts) — se a chamada de seed mudar de assinatura, o fluxo de signup precisa continuar atômico.
- `activity_inputs` (Bloco 2) — adicionar FK `material_id → materials(id)` em migration; linhas existentes com `material_id` aleatório (caso o smoke do Bloco 2 tenha gerado algum) podem precisar de limpeza prévia.
- [`app/(app)/atividades/[id]/InsumosTab.tsx`](../../app/(app)/atividades/[id]/InsumosTab.tsx) — retroflag autorizada para sub-bloco 3.10 (botão "Sincronizar preço"). Verificar que CRUD de insumos não regride após edição.
- [`app/styleguide/page.tsx`](../../app/styleguide/page.tsx) — novos componentes (`Badge "Sem preço"`, painel lateral) devem aparecer.
- Sidebar / navegação principal — `/materiais` precisa de item de menu; cuidado para não quebrar destaque de rota ativa.

## 8. Cobertura Proposta

| Tipo | Onde | Status |
|---|---|---|
| E2E Playwright (grupos de materiais) | `tests/e2e/materiais-grupos.fixme.spec.ts` | fixmes (3.4) → real (3.11) |
| E2E Playwright (CRUD `/materiais`) | `tests/e2e/materiais.fixme.spec.ts` | fixmes (3.5–3.7) → real (3.11) |
| E2E Playwright (importação) | `tests/e2e/materiais-import.fixme.spec.ts` | fixmes (3.8) → real (3.11) |
| E2E Playwright (preços em lote) | `tests/e2e/materiais-precos.fixme.spec.ts` | fixmes (3.9) → real (3.11) |
| E2E Playwright (snapshot + sync) | `tests/e2e/atividades-insumos-sync.fixme.spec.ts` | fixmes (3.10) → real (3.11) |
| SQL: RLS por tenant em `material_groups` e `materials` | manual + `tests/e2e/_critical.fixme.spec.ts` | fixmes (3.1) → real (3.11) |
| Smoke manual a cada sub-bloco | seção 10 | contínuo |

**Conversão dos fixmes em testes reais** depende dos mesmos pré-requisitos do
Bloco 2 (ver [`bloco-2-feature-test-plan.md` §8](./bloco-2-feature-test-plan.md))
— `.env.local` preenchido, migrations 0001..0011 aplicadas (0008 schema +
0009 RLS no 3.1, 0010 seed no 3.2, 0011 FK no 3.3), Custom Access Token Hook
habilitado, `npm run dev:seed-test-user` rodado.

## 9. Pontos Abertos / Dúvidas

Pendências sinalizadas na sessão e levantadas durante o rascunho:

- **(a) Branch:** spec diz `feature/bloco-3-banco-materiais`; estamos em
  `feat/bloco-3-materiais` (vindo da sessão anterior). Manter o nome curto ou
  renomear?
- **(b) Reordenação de grupos** (sub-bloco 3.4): botões `↑/↓` (consistente com
  Bloco 2.6) **vs** `@dnd-kit` (UX moderna; nova dep)?
- **(c) Template de importação** (sub-bloco 3.8): só CSV (consistente com
  Bloco 2.9) **vs** `.xlsx` nativo (precisa `xlsx`/`sheetjs` no servidor)?
- **(d) Contador "Usado em"** (sub-bloco 3.7): subquery `COUNT(DISTINCT
  activity_id) WHERE material_id = ?` por linha (simples, lento em catálogos
  grandes) **vs** view materializada com refresh por trigger?
- **(e)** `material_groups` deletion: `ON DELETE RESTRICT` é a proposta (UI
  bloqueia + banco também). Confirma?
- **(f)** `materials` deletion: `ON DELETE RESTRICT` em `activity_inputs.material_id`
  (espelha o item e). Confirma? (alternativa: `SET NULL`, mas perderia rastro.)
- **(g) Sub-blocos**: proposta tentativa abaixo — 12 etapas (3.0..3.11) como
  você mencionou. Ajustar se discordar:
  - **3.0** Feature test plan (este documento)
  - **3.1** Schema SQL + RLS (`material_groups`, `materials`)
  - **3.2** Seeds de grupos padrão (extensão de `seed_tenant_defaults`)
  - **3.3** Migration FK `activity_inputs.material_id → materials(id)`
  - **3.4** `/configuracoes/grupos-materiais` — gestão de grupos
  - **3.5** `/materiais` — tabela + filtros + toggle inline
  - **3.6** `/materiais/novo` + `/materiais/[id]` — `MaterialForm` + duplicar
  - **3.7** Coluna "Usado em" + painel lateral
  - **3.8** Importação via planilha (`ImportModal`)
  - **3.9** Atualização de preços em lote (`PriceUpdateModal`)
  - **3.10** Snapshot de preço + botão "Sincronizar preço" em `InsumosTab` (retroflag)
  - **3.11** Conversão dos fixmes em testes reais + polimento + smoke final
- **(h)** Snapshot mostra `group_type` derivado: hoje `activity_inputs` tem
  `group_type` (Material/MO/Equip/Outros) como enum/string? Se grupos viram
  customizáveis, o snapshot copia o `nome do grupo` no momento da vinculação,
  ou guarda `group_id` + nome? (impacta sub-bloco 3.10.)
- **(i)** "Sincronizar tudo" no Bloco 3? Spec só fala em sincronizar por
  insumo; assumindo **não** por ora.
- **(j)** Item de menu `/materiais` no sidebar — adicionar no sub-bloco 3.5
  ou já no 3.1?

---

## 10. Validação Manual (Após Implementar)

```bash
# Pré-condição: Supabase com migrations 0001..0011 aplicadas, hook habilitado,
# .env.local preenchido.
node --env-file=.env.local scripts/dev/seed-test-user.mjs
npm run dev

# C1 — seed automático
# 1. abrir http://localhost:3000/signup → criar novo tenant
# 2. logar → /materiais
# 3. esperado: 4 grupos padrão visíveis em /configuracoes/grupos-materiais

# C2 — material com preço vinculado a atividade
# 1. /materiais/novo → 00125 / ARGAMASSA AC3 - 30KG / Material / sc / 42,00
# 2. /atividades/[id] → aba Insumos → adicionar insumo selecionando este material
# 3. esperado: linha do insumo mostra unit_cost = 42,00; total = coef * 42

# C4 — importação parcial com erro
# 1. /materiais → "Importar planilha" → subir CSV de 10 linhas (1 unidade inexistente)
# 2. esperado: preview "Criados (9)" + "Com erro (1)" → confirmar → toast "9 criados"
# 3. baixar relatório de erros → CSV com a linha problema

# C6 — sincronizar preço
# 1. /materiais → editar material vinculado → mudar unit_cost de 42 para 50
# 2. /atividades/[id] → InsumosTab → badge de desatualização aparece no insumo
# 3. clicar "Sincronizar preço" → unit_cost atualiza para 50; badge some
```

## 11. Resultado Da Validação (Preencher Ao Concluir)

- `npm run type-check`: <pass/fail por sub-bloco>
- `npx playwright test --list`: <pass/fail>
- `npm run test:e2e`: <pass/fail — colar resumo>
- Smoke manual: <pass/fail por cenário>
- Bugs encontrados em exploração: <ids ou "nenhum">

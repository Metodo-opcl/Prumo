# Plano De Testes — Bloco 2: Banco de Atividades e Índices

> Documento vivo. Esboçado no Step 0 do Bloco 2, refinado a cada Step. Cobre o
> escopo inteiro do bloco. Os cenários ganham `test.fixme` correspondentes em
> `tests/e2e/_critical.fixme.spec.ts` e viram testes reais no Step 10.

---

## 1. Feature

Banco de Atividades multi-tenant com cadastro hierárquico (Fases → Categorias →
Atividades), índice de produtividade (manual ou calculado), composição de
insumos e importação por planilha.

## 2. Objetivo Do Usuário

Construtoras precisam de uma fonte única de verdade para alimentar os 3 pilares
(Orçamento, Cronograma, Pacote de Serviço). O Banco de Atividades é esse
catálogo: cada atividade tem unidade, índice de produtividade e composição de
insumos. Sem ele, nenhum pilar funciona.

## 3. Critérios De Aceite (Testáveis)

### Shell e auth (Step 0)
- [ ] **AC-0.1**: rota protegida (`/atividades`, `/configuracoes`) sem sessão redireciona para `/login?next=...` (middleware).
- [ ] **AC-0.2**: usuário com sessão tentando abrir `/login` ou `/signup` é redirecionado para `/atividades`.
- [ ] **AC-0.3**: `/login` aceita e-mail/senha válidos e redireciona para `?next` (se seguro) ou `/atividades`.
- [ ] **AC-0.4**: `/login` em senha errada exibe mensagem clara, não vaza se o usuário existe.
- [ ] **AC-0.5**: botão Sair encerra a sessão e leva para `/login`.
- [ ] **AC-0.6**: em `NODE_ENV=development`, botão "[dev] Entrar como usuário de teste" preenche e submete com `teste@prumo.dev`.
- [ ] **AC-0.7**: o script `npm run dev:seed-test-user` é idempotente (rodar 2x deixa o usuário ativo, admin, com senha conhecida).

### Schema / RLS (Steps 1–4)
- [ ] **AC-1.1**: tenants distintos não veem `phases`, `activity_categories`, `units`, `activities`, `activity_inputs` uns dos outros (RLS).
- [ ] **AC-1.2**: novo tenant criado via signup recebe automaticamente as 5 fases, 16 categorias e 13 unidades padrão (com `is_system=true` nas unidades).
- [ ] **AC-1.3**: tentar deletar unidade `is_system=true` retorna erro claro.
- [ ] **AC-1.4**: `code` da atividade é único por tenant — duplicar código no mesmo tenant rejeita; em tenants diferentes é permitido.

### Configurações (Step 6)
- [ ] **AC-6.1**: criar/editar/inativar Fase, Categoria e Unidade.
- [ ] **AC-6.2**: reordenação por botões ↑/↓ persiste o `order_index`.
- [ ] **AC-6.3**: deletar fase com atividades vinculadas mostra aviso bloqueante.
- [ ] **AC-6.4**: inativar fase ou categoria NÃO inativa atividades vinculadas.

### Atividades — listagem e filtros (Step 7)
- [ ] **AC-7.1**: tabela lista atividades do tenant com Código, Nome, Categoria, Unidade, Fases (badges), Índice, Insumos, Status.
- [ ] **AC-7.2**: busca em tempo real filtra por nome/código.
- [ ] **AC-7.3**: filtros de categoria/fase/status/completude funcionam combinados.
- [ ] **AC-7.4**: duplicar cria entrada independente com sufixo " (cópia)" e código novo.

### Atividades — formulário 3 abas (Step 8)
- [ ] **AC-8.1**: aba Dados gerais valida obrigatórios (código único, nome, unidade, categoria).
- [ ] **AC-8.2**: aba Produtividade alterna entre manual e auto; sem 3+ lançamentos no modo auto, badge "Aguardando dados".
- [ ] **AC-8.3**: aba Insumos calcula `total_cost = coefficient * unit_cost` e rodapé soma por grupo.
- [ ] **AC-8.4**: modo simplificado (custo direto) salva e exibe badge laranja sem bloquear o orçamento.
- [ ] **AC-8.5**: nunca bloqueia salvar por ausência de índice ou insumos — só sinaliza.

### Importação (Step 9)
- [ ] **AC-9.1**: aceita CSV com colunas `codigo, nome, descricao, unidade, categoria, fases, indice_produtividade, alertas_dias`.
- [ ] **AC-9.2**: preview em 3 abas (Criadas / Com erro / Atualizadas) antes de confirmar.
- [ ] **AC-9.3**: categorias/fases inexistentes são criadas; unidade inexistente vira erro de linha.
- [ ] **AC-9.4**: download do template e do relatório de erros.

## 4. Cenários Principais

- **C1**: login com user de teste → ver `/atividades` placeholder → ver sidebar → sair.
- **C2**: signup novo → seed automático cria 5 fases / 16 categorias / 13 unidades.
- **C3**: criar atividade composta com 3 insumos → ver custo total calculado.
- **C4**: criar atividade simplificada (custo direto) → ver badge laranja.
- **C5**: importar CSV de 10 atividades com 1 erro de unidade → 9 criadas, 1 reportada.
- **C6**: editar Fase, reordenar com ↑/↓ → recarregar e ordem persiste.

## 5. Cenários Alternativos

- **A1**: signup quando tenant já existe (e-mail duplicado) → erro claro, sem lixo no banco.
- **A2**: editar atividade enquanto outro usuário do mesmo tenant edita → última escrita vence (sem optimistic lock no Bloco 2).
- **A3**: importar planilha vazia → mensagem "nenhuma linha encontrada".

## 6. Edge Cases

- **E1**: 1000 atividades — paginação ou virtual scroll na tabela.
- **E2**: coeficiente / custo zero — total = 0, sem divisão.
- **E3**: insumo sem material_id (banco de materiais virá no Bloco 3) — cadastro manual aceito.
- **E4**: sessão expira durante edição → middleware redireciona para login com `next`.
- **E5**: tentar deletar atividade em uso por orçamento ativo (regra existirá quando o Bloco 5 chegar) — placeholder por enquanto.
- **E6**: unidade `is_system=true` — botão Excluir desabilitado, com tooltip.

## 7. Riscos De Regressão

- `app/signup/actions.ts` — vai ser modificado no Step 3 para chamar `seed_tenant_defaults`. Verificar que o fluxo Auth + tenant + member não regride e que o rollback continua íntegro.
- Custom Access Token Hook (`tenant_id` no JWT) — telas do Bloco 2 dependem dele estar habilitado no dashboard. Validar no smoke.
- `app/styleguide/page.tsx` — UI primitives novas (Select, Tabs, etc.) devem aparecer nele.

## 8. Cobertura Proposta

| Tipo | Onde | Status |
|---|---|---|
| E2E Playwright (auth + shell) | [`tests/e2e/auth-shell.fixme.spec.ts`](../../tests/e2e/auth-shell.fixme.spec.ts) | fixmes (Step 10) |
| E2E Playwright (configurações) | [`tests/e2e/configuracoes.fixme.spec.ts`](../../tests/e2e/configuracoes.fixme.spec.ts) | fixmes (Step 10) |
| E2E Playwright (atividades CRUD) | [`tests/e2e/atividades.fixme.spec.ts`](../../tests/e2e/atividades.fixme.spec.ts) | fixmes (Step 10) |
| E2E Playwright (importação CSV) | [`tests/e2e/atividades-import.fixme.spec.ts`](../../tests/e2e/atividades-import.fixme.spec.ts) | fixmes (Step 10) |
| Smoke manual a cada Step | seção 10 | contínuo |
| SQL: RLS por tenant | manual + `_critical.fixme` | Step 10 |

**Conversão dos fixmes em testes reais** requer (em ordem):

1. `.env.local` na raiz com as 3 chaves Supabase preenchidas.
2. Migrations 0001..0007 aplicadas no projeto Supabase.
3. Custom Access Token Hook habilitado no dashboard (ver `supabase/README.md §4`).
4. `npm run dev:seed-test-user` (cria `teste@prumo.dev / Prumo2026!` + tenant + defaults).
5. `npm run test:e2e` — o `webServer` do Playwright sobe `npm run dev` automaticamente.

## 9. Pontos Abertos / Dúvidas

- Materiais (`materials`) virão no Bloco 3 — `activity_inputs.material_id` fica como `uuid` sem FK por ora. FK será adicionada via migration no Bloco 3.
- `daily_production_logs` + trigger de cálculo de produtividade ficam para o Bloco 4 (módulo de Obras + Diário). No Bloco 2, `productivity_calculated` é sempre `null` e o modo auto sempre mostra "Aguardando dados".
- Reordenação por drag-and-drop fica para uma melhoria posterior (Bloco 2 usa botões ↑/↓ sem dep externa).

---

## 10. Validação Manual (Após Implementar)

```bash
# Pré-condição: Supabase com migrations 0001..0007 aplicadas, hook habilitado,
# .env.local preenchido.
node --env-file=.env.local scripts/dev/seed-test-user.mjs
npm run dev

# C1
# 1. abrir http://localhost:3000/atividades  → redireciona para /login?next=/atividades
# 2. clicar "[dev] Entrar como usuário de teste"
# 3. esperado: vai para /atividades, vê sidebar + tenant "Construtora Teste"
# 4. clicar "Sair" → volta para /login
```

## 11. Resultado Da Validação (Preencher Ao Concluir)

### Status no fechamento do Bloco 2 (commit `feat(2.10)`)

- `npm run type-check`: **pass** (após cada Step).
- `npx playwright test --list`: **pass** — reconhece os 4 arquivos fixme do Bloco 2.
- `npm run test:e2e`: **bloqueado por env** — `.env.local` não preenchido nesta worktree; o `webServer` do Playwright não consegue subir o `npm run dev` (mesmo erro `Variável de ambiente ausente: NEXT_PUBLIC_SUPABASE_URL` que aparece em qualquer rota tocada pelo middleware). Conversão dos fixmes em testes reais fica a cargo do operador após preencher o `.env.local`.
- Smoke manual: documentado em cada step do Bloco 2; verificado por type-check e leitura. Smoke visual depende do mesmo pré-requisito de env.
- Bugs encontrados em exploração interna durante o Bloco 2: 1 — `Td`/`Th` da primitiva `Table` não tipavam `colSpan`; corrigido em [components/ui/table.tsx](../../components/ui/table.tsx) no Step 8.

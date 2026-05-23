# Engineering Workflow

Documento oficial do processo de desenvolvimento, revisão, merge e publicação
deste repositório. Aplica-se a pessoas e a agentes de IA. Em caso de conflito
entre este documento e qualquer outra orientação informal, este documento
prevalece.

---

## 1. Objetivo

Reduzir regressões de forma estrutural, impedindo:

- Trabalho direto na `main`.
- Bundles acidentais (vários problemas misturados num mesmo PR).
- Deploy a partir da branch errada.
- Mudanças sem revisão.
- Hotfixes misturados a refatorações.
- Atuação descoordenada de múltiplos agentes ou desenvolvedores na mesma
  branch.

O padrão prioriza mudanças pequenas, reversíveis e auditáveis. Quando há
dúvida entre duas formas de proceder, escolhe-se a mais segura e a mais
auditável.

---

## 2. Conceitos

**Branch.** Linha de desenvolvimento independente. Toda mudança vive numa
branch dedicada criada a partir da `main` atualizada.

**Checkout.** Trocar a branch ativa na worktree. Antes de qualquer checkout, a
worktree precisa estar limpa ou com mudanças deliberadamente preservadas
(commit, stash, ou branch própria). Ver `scripts/git/safe-checkout.sh`.

**Commit.** Snapshot atômico de mudanças relacionadas. Um commit ideal tem uma
intenção única, descrita pelo título no padrão de Conventional Commits.

**PR/MR.** Pull Request (GitHub) ou Merge Request (GitLab). Mecanismo formal
de revisão, discussão e integração de uma branch na `main`. Um PR/MR resolve
um problema principal.

**Merge.** Integração de uma branch revisada na `main`. Só acontece com
autorização e CI verde.

**Deploy / publicação.** Promoção de uma versão da `main` (ou tag) para um
ambiente externo (staging, produção). Só sai da branch estável oficial.

**Hotfix.** Correção urgente e cirúrgica em produção. Branch própria, escopo
mínimo, revisão obrigatória mesmo sob pressão.

---

## 3. Fluxo Oficial

1. **Atualizar `main`**: `git checkout main && git pull --ff-only`.
2. **Criar branch dedicada**: `scripts/git/new-branch.sh <tipo> <nome>` ou
   `git checkout -b <tipo>/<nome>` seguindo a convenção da seção 4.
3. **Implementar** em commits pequenos e coerentes.
4. **Testar localmente** o que foi mudado e os fluxos críticos adjacentes.
   Rodar `scripts/git/preflight.sh` antes de subir.
5. **Commitar** com mensagens claras (Conventional Commits recomendado).
6. **Push** da branch.
7. **Abrir PR** preenchendo o template (`.github/pull_request_template.md`).
8. **Revisar**: pelo menos um revisor além do autor (humano ou agente
   autorizado). Esperar o CI verde.
9. **Mergear** somente com autorização explícita do responsável. Estratégia
   padrão: `squash` (mantém histórico limpo) ou `merge commit` para mudanças
   estruturais grandes; nunca rebase destrutivo em `main`.
10. **Deletar** a branch remota após o merge. Atualizar `main` local.
11. **Deploy** somente a partir da `main` (ou tag oficial), nunca da branch de
    feature.

---

## 4. Convenção De Branches

Toda branch nasce de `main` atualizada e segue o formato
`<tipo>/<nome-curto-kebab-case>`. Tipos aceitos:

| Tipo | Quando usar |
|---|---|
| `feat/` | Nova funcionalidade visível ao usuário. |
| `fix/` | Correção de bug não urgente. |
| `refactor/` | Mudança sem alteração de comportamento externo. |
| `hotfix/` | Correção urgente em produção. Escopo mínimo. |
| `chore/` | Tarefas operacionais (deps, configs, scripts). |
| `docs/` | Apenas documentação. |
| `test/` | Apenas testes (sem mudança de código de produção). |

Exemplos válidos: `feat/login-sso`, `fix/paginacao-export`, `hotfix/timeout-api-cobranca`.

Branches fora desse padrão geram alerta nos hooks locais e podem ser rejeitadas
no merge.

---

## 5. Regras Para Agentes De IA

Aplicam-se a Claude Code, Codex, Cursor, Windsurf e qualquer outro agente:

1. Ler `AGENTS.md` (e, se for o caso, `CLAUDE.md`) antes de editar.
2. Verificar a branch atual antes de qualquer edição. Se for `main`, parar e
   sugerir a criação de uma branch adequada.
3. Declarar o escopo da mudança antes de aplicá-la (arquivos previstos,
   intenção, impacto).
4. Não fazer merge, push, deploy, force push, reset destrutivo, rebase
   destrutivo ou delete de branch sem autorização explícita do operador
   humano.
5. Não sobrescrever trabalho existente sem mostrar diff e gerar `.bak` quando
   apropriado.
6. Ao final de cada tarefa, informar arquivos alterados, riscos e impactos, e
   sugerir mensagem de commit e PR.
7. Em incidentes, aplicar hotfixes cirúrgicos, um problema por vez.
8. Em tarefas grandes, dividir em PRs menores, cada um com um problema
   principal.
9. Quando dois agentes podem atuar na mesma área, coordenar antes via branches
   separadas ou pausando até consenso. Ver seção 12.

---

## 6. Política De Merge

- Merge na `main` exige: CI verde, ao menos uma revisão, branch atualizada com
  a `main`, autorização explícita.
- Estratégias permitidas: squash merge (preferida) ou merge commit. Rebase em
  `main` é proibido.
- Não mergear PR próprio sem revisão de outra pessoa ou agente autorizado.
- Não mergear "para destravar". Se está travado, registrar o motivo e
  endereçar a causa.
- Não fazer "merge especulativo" para testar coisas em `main`. Usar branches
  de integração se necessário.

---

## 7. Política De Hotfix

- Branch dedicada: `hotfix/<descrição-curta>`.
- Escopo mínimo: corrige um problema específico, nada mais.
- Mesmo sob pressão, o PR é obrigatório e a revisão é obrigatória, ainda que
  expressa.
- CI verde é obrigatório. Se um teste estiver bloqueando o hotfix legítimo,
  documentar o motivo no PR e abrir tarefa de follow-up.
- Após o merge, validar em produção com smoke test e registrar pós-incidente
  (ver checklist de pós-produção).
- Se o hotfix exigir mudança em banco, infraestrutura ou config externa, abrir
  PR separado para essas mudanças e coordenar a ordem de aplicação.

---

## 8. Política Anti-Bundle

Um PR resolve um problema principal. Não misturar:

- Correção + refatoração não relacionada.
- Feature nova + ajuste de estilo amplo.
- Dependências atualizadas + mudança de comportamento.
- Mudança de schema + reorganização de arquivos.

Se durante o trabalho aparecerem outras melhorias, abrir issues ou PRs
separados. "Já que estou aqui" é o sinal de bundle indevido.

PRs grandes que cresceram organicamente devem ser quebrados antes da revisão.

---

## 9. Política De Deploy / Publicação

- **Produção sai apenas da `main`** (ou de tag criada a partir da `main`).
  Nunca de branch de feature, hotfix em andamento ou branch experimental.
- **Staging / preview** pode sair de PR aberto ou de branches dedicadas.
- **Deploy de produção requer autorização explícita** do responsável.
- **Smoke test pós-deploy é obrigatório.** Sem smoke test, o deploy é
  considerado não validado.
- **Rollback** deve estar documentado antes do deploy: comando ou
  procedimento, tempo estimado, responsável.
- Mudanças em banco, infraestrutura ou config externa exigem checklist
  separado (`docs/deploy-policy.md`).
- Segredos, variáveis de ambiente e configurações externas são documentados
  por nome e função, **nunca por valor**.

---

## 10. Checklists

### 10.1. Checklist De "Pronto" (Antes De Abrir Um PR)

- [ ] Branch criada a partir da `main` atualizada.
- [ ] Branch segue a convenção de nomes.
- [ ] Commits coesos, mensagens claras.
- [ ] Resolvi um problema principal (sem bundle).
- [ ] Rodei lint, typecheck e testes localmente.
- [ ] Rodei `scripts/git/preflight.sh`.
- [ ] Atualizei documentação afetada.
- [ ] Inclui evidências de teste no PR.
- [ ] Plano de rollback descrito quando aplicável.

### 10.2. Checklist De Revisão

- [ ] O PR resolve um problema principal.
- [ ] O escopo bate com o título e descrição.
- [ ] O código é legível e seguro.
- [ ] Não introduz vulnerabilidades conhecidas (injection, XSS, secrets em
      claro, etc.).
- [ ] Cobertura de testes adequada ao risco.
- [ ] Mudanças em banco/infra/config externa estão sinalizadas e
      documentadas.
- [ ] Não há TODOs vagos ou "fix later" sem ticket.
- [ ] Sem dependências novas não justificadas.
- [ ] CI verde.
- [ ] Plano de rollback presente quando aplicável.

### 10.3. Checklist Pré-Produção

- [ ] Branch é a `main` (ou tag derivada).
- [ ] CI verde no commit que será publicado.
- [ ] Mudanças sensíveis (banco/infra/integrações) revisadas em PR separado.
- [ ] Janela de deploy combinada (se aplicável).
- [ ] Plano de rollback testado ou documentado.
- [ ] Smoke test definido e pronto para executar.
- [ ] Autorização explícita registrada.

### 10.4. Checklist Pós-Produção

- [ ] Smoke test executado com sucesso.
- [ ] Logs e métricas monitorados por uma janela mínima (definir por
      projeto).
- [ ] Sem regressão observada nos fluxos críticos.
- [ ] Comunicação para stakeholders, quando aplicável.
- [ ] Issues residuais registradas como follow-up.

### 10.5. Checklist "Projeto Saneado"

Um projeto é considerado saneado quando, simultaneamente:

- [ ] `main` é a única fonte de produção.
- [ ] Push e force push diretos em `main` estão bloqueados local e
      remotamente.
- [ ] Todo merge em `main` passa por PR com CI verde e revisão.
- [ ] Hooks locais estão instalados e auditáveis.
- [ ] CI executa pelo menos build/typecheck/lint/test conforme a stack.
- [ ] Existe template de PR e está sendo usado.
- [ ] `ENGINEERING_WORKFLOW.md`, `AGENTS.md` e (se aplicável) `CLAUDE.md`
      estão presentes e atualizados.
- [ ] Deploy de produção é documentado e sai somente da `main`.
- [ ] Smoke tests mínimos estão identificados e documentados.
- [ ] Sem branches longevas órfãs sem dono.
- [ ] Sem PRs abertos há mais de N dias sem ação (definir N por projeto,
      sugerido: 14).

---

## 11. Boas Práticas Para Múltiplos Agentes Ou Desenvolvedores

- Uma branch tem **um responsável principal** por vez. Outros podem revisar,
  comentar, sugerir; não devem commitar simultaneamente sem coordenação
  explícita.
- Antes de começar a mexer numa área, verificar PRs abertos relacionados
  (`gh pr list` ou equivalente).
- Se um agente foi iniciado e ficou ocioso, assume-se que pode ter trabalho em
  andamento. Não derrubar a branch nem reescrever histórico até confirmar com
  o operador humano.
- Quando dois agentes atuam no mesmo projeto, dividir por subsistema, não por
  arquivo. Sobreposição em arquivos comuns gera conflitos e perda de trabalho.
- Sempre declarar escopo antes de editar para reduzir colisões.

---

## 12. Recuperação De Incidentes Sem Sobrescrever Trabalho Válido

Princípio geral: **investigar antes de apagar**. Estado inesperado é, na
maioria das vezes, trabalho em progresso de outro fluxo.

- **Worktree suja inesperada**: rodar `git status` e `git diff` antes de
  qualquer reset. Se houver mudanças que você não fez, fazer stash nominal
  (`git stash push -m "incident <data> <descrição>"`) em vez de descartar.
- **Branch em estado estranho**: criar branch de backup antes de qualquer
  operação destrutiva (`git branch backup/<branch>-<data>`).
- **Commit acidental na `main` local**: criar nova branch a partir do HEAD
  (`git switch -c feat/recuperacao-x`) e fazer `git reset --hard origin/main`
  apenas na `main` local, depois de confirmar que `origin/main` reflete o
  estado correto.
- **Push acidental em `main`**: **nunca force push**. Reverter via novo
  commit (`git revert`). Force push em `main` é proibido por padrão; se
  realmente for necessário (incidente grave), exige autorização explícita do
  responsável.
- **Conflito de merge**: resolver lendo o histórico dos dois lados. Não
  descartar sem entender o que está sendo descartado.
- **Lock file ou arquivo desconhecido**: investigar antes de remover. Pode
  ser de outro processo legítimo (instalador de deps, outro agente).

Em qualquer caso, se o ato seguinte é destrutivo (reset, force, delete,
overwrite), parar e pedir autorização ao responsável humano.

---

## 13. Referências Internas

- `AGENTS.md` — instruções persistentes para agentes de IA.
- `CLAUDE.md` — instruções específicas para Claude Code.
- `.github/pull_request_template.md` — template oficial de PR.
- `.github/workflows/ci.yml` — pipeline de CI.
- `.githooks/` — hooks locais de Git.
- `scripts/git/` — utilitários operacionais (checkout seguro, nova branch,
  preflight, instalação de hooks, bootstrap).
- `scripts/git/branch-protection-checklist.md` — passo a passo de proteção
  remota no provedor.
- `docs/deploy-policy.md` — política de deploy e publicação.
- `docs/smoke-tests.md` — smoke tests recomendados.

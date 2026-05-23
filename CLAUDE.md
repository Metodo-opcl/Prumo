# CLAUDE.md

Instruções específicas para o **Claude Code** atuando neste repositório.
Complementa `AGENTS.md`. Em caso de conflito, este arquivo prevalece para o
Claude Code; `AGENTS.md` prevalece para os demais.

Leia também: [`ENGINEERING_WORKFLOW.md`](./ENGINEERING_WORKFLOW.md),
[`AGENTS.md`](./AGENTS.md) e [`TESTING_WORKFLOW.md`](./TESTING_WORKFLOW.md).

---

## Antes De Editar

Sempre execute, no início de uma sessão de trabalho:

```bash
git status
git branch --show-current
git log --oneline -10
```

Se a branch atual for `main`, **pare**, mostre o estado e proponha criar uma
branch adequada com:

```bash
bash scripts/git/new-branch.sh <tipo> <nome-curto>
# ex.: bash scripts/git/new-branch.sh feat login-sso
```

Aguarde confirmação humana antes de aplicar.

---

## Durante A Edição

- Prefira `Edit` sobre `Write` para arquivos existentes (envia apenas o diff).
- Use `Read` antes do primeiro `Edit` em um arquivo.
- Não use `git add -A` nem `git add .`. Adicione arquivos específicos.
- Não rode `cat`, `head`, `tail`, `sed`, `awk` para tarefas que `Read`/`Edit`
  resolvem.
- Mantenha commits pequenos e coesos. Conventional Commits recomendado:
  `feat:`, `fix:`, `refactor:`, `chore:`, `docs:`, `test:`, `hotfix:`.

---

## Ações Que Exigem Autorização Explícita Do Operador

Nunca execute sem confirmação explícita na conversa:

- `git push`
- `git push --force` / `--force-with-lease` (proibido por padrão)
- `git merge` em `main`
- `git reset --hard`
- `git rebase` em branches já compartilhadas
- `git branch -D` (delete forçado)
- `git remote add` / `git remote set-url`
- `gh pr create`
- `gh pr merge`
- `gh repo create`
- Comandos de deploy de qualquer natureza
- Mudanças em segredos, variáveis de ambiente ou configuração de infra
- Instalação de dependências novas (`npm install <novo-pacote>`,
  `pnpm add ...`)

Para essas ações, **descreva o comando exato, justifique e peça aprovação**.

---

## Política De Hooks E CI

- Hooks locais estão em `.githooks/`. Para ativá-los, rode
  `bash scripts/git/install-hooks.sh` (configura `core.hooksPath`).
- Não use `--no-verify` para pular hooks. Se um hook falhar, investigue a
  causa.
- O CI roda em GitHub Actions (`.github/workflows/ci.yml`). Falhas no CI
  bloqueiam merge. Não desabilite jobs para destravar PRs.

---

## Testes

Política completa: [`TESTING_WORKFLOW.md`](./TESTING_WORKFLOW.md). Resumo
operacional para o Claude Code:

- **Antes de marcar tarefa pronta**, rode `npm run test:e2e` e cole o
  resumo (passou/falhou/pulado) na resposta.
- **Em features novas**, esboce o plano com
  [`docs/testing/feature-test-plan.template.md`](./docs/testing/feature-test-plan.template.md)
  **antes** de codar; termine propondo `test.fixme(...)` ou specs
  reais.
- **Em revisão de diff**, atue como QA usando
  [`docs/testing/llm-review-prompt.md`](./docs/testing/llm-review-prompt.md).
- **Cenários novos** vão em `tests/e2e/<feature>.spec.ts`. **Importe
  sempre** `test, expect` de `tests/e2e/fixtures/test.fixture.ts`, não
  de `@playwright/test`.
- **`test.fixme(...)` é OK** como contrato quando a feature ainda não
  existe; conversao para teste real é parte de "pronto".
- **Não instale browsers extras** sem autorização. Chromium já está
  instalado.
- **Diagnóstico rápido** do inventário:
  `npx playwright test --list` (ou `npm run test:e2e -- --list`).
- **Falha analisada** via `npm run test:e2e:report` (HTML report com
  trace, screenshot e vídeo).

Comandos memorizados:

```bash
npm run test:e2e          # rodar tudo
npm run test:e2e:ui       # UI interativa
npm run test:e2e:headed   # browser visível
npm run test:e2e:debug    # inspector
npm run test:e2e:report   # abrir último relatório
```

---

## Formato De Resposta

Ao concluir uma tarefa, responda em PT-BR (idioma do projeto), de forma
concisa, seguindo o padrão definido em
[`AGENTS.md` § Padrão de Resposta](./AGENTS.md#padrão-de-resposta-esperado).

Use links em markdown com caminhos relativos (ex.:
[arquivo.ts](src/arquivo.ts)) para que o operador possa clicar.

---

## Coordenação Com Outros Agentes

- Antes de editar uma área do código, verifique branches abertas relacionadas:
  `git branch -a` e (quando houver remoto) `gh pr list`.
- Se houver PR aberto na mesma área, **pare e pergunte** antes de prosseguir
  numa branch paralela.
- Não derrube nem reescreva branches de outros agentes. Branches de backup
  (`backup/...`) são intocáveis sem ordem explícita.

---

## Recuperação De Incidentes

Em caso de estado inesperado da worktree ou do repositório, siga
[`ENGINEERING_WORKFLOW.md § 12`](./ENGINEERING_WORKFLOW.md#12-recuperação-de-incidentes-sem-sobrescrever-trabalho-válido).

Resumo: investigue antes de apagar, faça `git stash push -m "..."` nominal
antes de descartar mudanças, crie `backup/<branch>-<data>` antes de qualquer
operação destrutiva, **nunca force push em `main`**.

---

## Memória Persistente Do Claude Code

O Claude Code mantém memória em `/Users/<user>/.claude/projects/...`. Use-a
para preferências do operador e contexto duradouro, **não** para regras deste
projeto — regras vivem aqui, em `AGENTS.md` e em `ENGINEERING_WORKFLOW.md`.
Se a memória conflitar com este arquivo, este arquivo vence.

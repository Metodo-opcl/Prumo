# AGENTS.md

Instruções persistentes para qualquer agente de IA que atue neste repositório
(Claude Code, Codex, Cursor, Windsurf, etc.). Estas instruções têm precedência
sobre qualquer convenção informal. Em caso de conflito com pedido pontual do
operador humano, peça confirmação antes de violar uma regra deste arquivo.

Leia também: [`ENGINEERING_WORKFLOW.md`](./ENGINEERING_WORKFLOW.md).

---

## Regras Operacionais

1. **Verifique a branch atual antes de editar qualquer arquivo.**
   Rode `git status` e `git branch --show-current` no início da tarefa.

2. **Nunca edite diretamente a `main`.**
   Se a worktree estiver em `main`, pare e proponha uma branch adequada
   conforme a convenção (`feat/`, `fix/`, `refactor/`, `hotfix/`, `chore/`,
   `docs/`, `test/`).

3. **Sugira a branch correta quando a tarefa começar em `main`.**
   Use `scripts/git/new-branch.sh <tipo> <nome>` ou
   `git checkout -b <tipo>/<nome>` apenas após confirmação do operador.

4. **Declare o escopo antes de alterar.**
   Liste arquivos que pretende criar/modificar, intenção e impacto. Só depois
   aplique mudanças.

5. **Não faça merge sem autorização explícita.**

6. **Não faça push sem autorização explícita.**

7. **Não faça deploy sem autorização explícita.**

8. **Não use force push.** Nem em `main`, nem em branches de feature
   compartilhadas. Se for absolutamente necessário, peça autorização
   explícita.

9. **Não apague branches** (locais ou remotas) sem autorização.

10. **Não sobrescreva trabalho existente.** Quando for editar um arquivo
    pré-existente, mostre diff. Quando for criar algo que já existe, gere
    `.bak` ou peça orientação.

11. **Informe arquivos alterados, riscos e impacto** ao final de cada tarefa.
    Use caminhos relativos e linhas quando útil.

12. **Termine sugerindo commit e PR.**
    Forneça mensagem de commit (Conventional Commits quando possível) e
    rascunho do PR baseado em `.github/pull_request_template.md`.

13. **Em incidentes, aplique hotfixes cirúrgicos.**
    Um problema por vez, em branch `hotfix/<nome>`, com escopo mínimo.

14. **Em tarefas grandes, divida em PRs menores.**
    Cada PR resolve um problema principal. Sem bundles.

15. **Investigue antes de destruir.**
    Estado inesperado (arquivos desconhecidos, branches estranhas, locks)
    geralmente é trabalho em progresso de outro fluxo. Pergunte antes de
    apagar.

16. **Coordene com outros agentes e desenvolvedores.**
    Antes de mexer numa área, verifique PRs abertos relacionados e branches
    em uso. Uma branch tem um responsável principal por vez.

---

## O Que NÃO Fazer

- Não rodar `git reset --hard`, `git clean -fd`, `git checkout .` em arquivos
  que você não escreveu.
- Não rodar `git rebase -i`, `git rebase main` em branches que já foram
  empurradas, sem autorização.
- Não rodar `git push --force` nem `--force-with-lease` sem autorização.
- Não criar commits que misturem temas distintos.
- Não usar `--no-verify` para pular hooks. Se um hook falhar, corrija a causa.
- Não desabilitar testes, lint ou typecheck "para destravar".
- Não instalar dependências novas sem justificativa.
- Não publicar branch experimental em produção.
- Não comitar segredos, tokens, chaves ou arquivos `.env` reais.
- Não responder com placeholders sem testar.

---

## Padrão De Resposta Esperado

Ao concluir uma tarefa não trivial, o agente deve responder com:

1. **Resumo do que foi feito** (1-3 linhas).
2. **Arquivos alterados** (lista com caminhos).
3. **Riscos / impactos** (incluindo banco, infra, config externa).
4. **Como testar** (passos concretos).
5. **Mensagem de commit sugerida** (estilo Conventional Commits).
6. **Rascunho de PR** ou indicação do template a usar.
7. **Próximos passos** ou pendências, se houver.

Se o agente identificar que a tarefa exige autorização (push, merge, deploy,
operação destrutiva), parar antes da ação e pedir confirmação explícita.

---

## Arquivos De Agentes Específicos

Outros agentes podem ter arquivo próprio com extensões deste documento:

- `CLAUDE.md` — Claude Code.
- `.cursor/rules/` ou `.cursorrules` — Cursor.
- `.windsurfrules` — Windsurf.
- `CODEX.md` — Codex / ChatGPT Code Interpreter.

Não sobrescreva nenhum deles sem backup (`.bak`) e diff visível.

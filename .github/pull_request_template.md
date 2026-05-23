<!--
Antes de abrir: leia ENGINEERING_WORKFLOW.md (seção "Checklist de Pronto").
Um PR resolve UM problema principal. Sem bundles.
-->

## Objetivo

<!-- O que este PR resolve, em 1–3 linhas. Vincule issue/ticket se houver. -->

## Tipo da mudança

<!-- Marque apenas um (o tipo principal). -->

- [ ] feat — nova funcionalidade
- [ ] fix — correção de bug
- [ ] hotfix — correção urgente em produção
- [ ] refactor — sem mudança de comportamento externo
- [ ] chore — operacional (deps, config, scripts)
- [ ] docs — apenas documentação
- [ ] test — apenas testes

## Escopo

<!-- Resumo do que está dentro e do que ficou de fora propositalmente. -->

## Áreas afetadas

<!-- Módulos, telas, endpoints, jobs, integrações. Use caminhos relativos. -->

## Riscos

<!-- Riscos técnicos, de UX, de performance, de dados. Probabilidade × impacto. -->

## Evidências de teste

<!--
Como você testou. Comandos, prints, gifs, links de preview, logs.
Inclua o resultado de lint, typecheck e testes locais quando aplicável.
-->

## Impacto em deploy, banco, infraestrutura ou configuração externa

<!--
Marque o que se aplica e descreva. Se nada se aplica, escreva "nenhum".
-->

- [ ] Mudança em **banco** (migration, schema, dados). Descreva ordem,
      reversibilidade e plano de rollback de dados.
- [ ] Mudança em **infraestrutura** (deploy, runners, recursos cloud).
- [ ] Mudança em **configuração externa** (variáveis de ambiente, secrets,
      feature flags). Descreva nomes, **sem valores**.
- [ ] **Quebra de compatibilidade** com clientes, APIs externas ou consumidores
      internos.
- [ ] **Nenhum** dos itens acima.

## Plano de rollback

<!--
Obrigatório quando há impacto em produção, banco ou config externa.
Comando ou procedimento, tempo estimado, responsável. Se não se aplica,
escreva "não aplicável" e justifique.
-->

## Checklist de revisão

- [ ] O PR resolve **um** problema principal (sem bundle).
- [ ] Branch criada a partir da `main` atualizada e segue a convenção
      (`feat/`, `fix/`, `refactor/`, `hotfix/`, `chore/`, `docs/`, `test/`).
- [ ] **Não houve trabalho direto na `main`.**
- [ ] Commits coesos, mensagens claras (Conventional Commits quando possível).
- [ ] Lint, typecheck e testes rodaram localmente (quando configurados).
- [ ] `scripts/git/preflight.sh` executado sem erros (quando aplicável).
- [ ] Documentação afetada foi atualizada.
- [ ] Sem segredos, tokens ou `.env` reais no diff.
- [ ] Sem dependências novas não justificadas.
- [ ] Mudanças sensíveis (banco/infra/config externa) sinalizadas acima.
- [ ] Plano de rollback presente quando aplicável.

## Notas para o revisor

<!-- Pontos de atenção, decisões de design, alternativas consideradas. -->

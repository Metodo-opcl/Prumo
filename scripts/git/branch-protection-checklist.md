# Branch Protection — Checklist Para O GitHub

Configurar este checklist é **manual e exige autorização explícita** do
responsável pelo repositório. As travas locais (hooks) protegem o clone
individual; somente a branch protection remota protege o repositório
compartilhado.

> **Importante:** este documento descreve o que configurar. Não execute os
> comandos `gh` listados sem autorização do operador humano dono do
> repositório.

---

## Pré-Requisitos

- Repositório criado no GitHub (`gh repo create <owner>/<repo>`).
- `gh auth status` retorna autenticado.
- Você (ou quem aplicar) é admin do repositório.
- A branch `main` existe no remoto.

---

## Checklist UI (recomendado da primeira vez)

Em `https://github.com/<owner>/<repo>/settings/branches`, crie uma regra para
`main` com:

- [ ] **Require a pull request before merging**
  - [ ] Required approvals: **≥ 1**
  - [ ] Dismiss stale approvals when new commits are pushed
  - [ ] Require review from Code Owners (se houver `CODEOWNERS`)
- [ ] **Require status checks to pass before merging**
  - [ ] Require branches to be up to date before merging
  - [ ] Status checks obrigatórios: `branch-name`, `node`
- [ ] **Require conversation resolution before merging**
- [ ] **Require signed commits** (opcional, mas recomendado)
- [ ] **Require linear history** (opcional; força squash/rebase)
- [ ] **Do not allow bypassing the above settings**
- [ ] **Restrict who can push to matching branches** (apenas mantenedores)
- [ ] **Allow force pushes**: **DESMARCADO**
- [ ] **Allow deletions**: **DESMARCADO**

Também configurar:

- [ ] **Settings → Actions → General → Workflow permissions**
      `Read repository contents permission` (mínimo necessário).
- [ ] **Settings → Secrets and variables → Actions**: registrar secrets
      necessários (nunca colar valores em PR, issue ou commit).
- [ ] **Settings → Environments**: criar `production` com
      `Required reviewers` e (opcional) `Wait timer`. Restringir deploys de
      produção a `main`.

---

## Equivalente Via `gh` CLI (referência — não execute sem autorização)

> Substitua `<owner>/<repo>` e revise antes de rodar.

```bash
# 1) Regra de proteção da branch main
gh api -X PUT "repos/<owner>/<repo>/branches/main/protection" \
  -H "Accept: application/vnd.github+json" \
  -f required_status_checks.strict=true \
  -F required_status_checks.contexts[]="branch-name" \
  -F required_status_checks.contexts[]="node" \
  -F enforce_admins=true \
  -F required_pull_request_reviews.required_approving_review_count=1 \
  -F required_pull_request_reviews.dismiss_stale_reviews=true \
  -F restrictions= \
  -F allow_force_pushes=false \
  -F allow_deletions=false \
  -F required_conversation_resolution=true

# 2) Environment 'production' com aprovação manual
gh api -X PUT "repos/<owner>/<repo>/environments/production" \
  -H "Accept: application/vnd.github+json" \
  -f wait_timer=0 \
  -F "reviewers[][type]=User" -F "reviewers[][id]=<seu-user-id>" \
  -F "deployment_branch_policy[protected_branches]=true" \
  -F "deployment_branch_policy[custom_branch_policies]=false"
```

> A sintaxe exata pode variar conforme a versão do GitHub API; confira
> a documentação atual antes de executar.

---

## Verificação Pós-Configuração

- [ ] Tentar push direto na `main` a partir de outra máquina → deve ser
      rejeitado pelo remoto.
- [ ] Tentar force push em PR aberto → deve ser rejeitado (se a regra estiver
      ativa para a branch protegida).
- [ ] Abrir PR sem CI verde → não deve ser possível mergear.
- [ ] Abrir PR sem revisão → não deve ser possível mergear.
- [ ] Tentar deletar `main` via UI → opção deve estar ausente.

Registre o resultado de cada item neste arquivo (PR separado: `docs:
register branch protection results`).

---

## Em Caso De Múltiplos Ambientes

Replique a regra para outras branches estáveis (ex.: `release/*`,
`production`) com os mesmos critérios. Branches de feature/fix/etc.
**não** devem ter regras de proteção pesadas, mas o CI sim.

---

## Em Caso De Incidente

Não relaxe regras em produção sem PR + aprovação + plano de rollback.
Para hotfixes, use a branch `hotfix/<nome>` e siga o fluxo normal —
hooks e CI continuam aplicáveis.

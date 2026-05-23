#!/usr/bin/env bash
# new-branch.sh
# Cria uma nova branch seguindo a convenção oficial, a partir da main atualizada.

set -euo pipefail

VALID_TYPES="feat fix refactor hotfix chore docs test"
NAME_PATTERN='^[a-z0-9][a-z0-9._-]*$'

usage() {
  cat <<'EOF'
Uso: scripts/git/new-branch.sh <tipo> <nome-curto>

Tipos válidos: feat, fix, refactor, hotfix, chore, docs, test
Nome: kebab-case minúsculo (a-z, 0-9, '.', '_', '-'), começa com letra/dígito.

Exemplos:
  scripts/git/new-branch.sh feat login-sso
  scripts/git/new-branch.sh fix paginacao-export
  scripts/git/new-branch.sh hotfix timeout-api-cobranca
EOF
}

if [ $# -lt 2 ]; then
  usage
  exit 2
fi

type="$1"
name="$2"

ok=0
for t in $VALID_TYPES; do
  if [ "$type" = "$t" ]; then ok=1; break; fi
done
if [ $ok -eq 0 ]; then
  echo "  Erro: tipo '$type' inválido."
  echo "  Tipos válidos: $VALID_TYPES"
  exit 2
fi

if ! echo "$name" | grep -Eq "$NAME_PATTERN"; then
  echo "  Erro: nome '$name' inválido. Use kebab-case minúsculo."
  exit 2
fi

branch="$type/$name"

# Worktree precisa estar limpa
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo ""
  echo "  Erro: há mudanças não commitadas na worktree."
  echo "  Faça commit, stash ou descarte antes de criar uma nova branch:"
  echo "    git status"
  echo "    git stash push -u -m 'wip antes de criar $branch'"
  echo ""
  git status --short
  exit 1
fi

# Garante que partimos da main atualizada
current="$(git symbolic-ref --short HEAD 2>/dev/null || echo "")"
if [ "$current" != "main" ]; then
  echo "  Trocando para main..."
  git checkout main
fi

if git remote | grep -q .; then
  echo "  Atualizando main a partir do remoto..."
  git fetch --prune
  if git rev-parse --verify origin/main >/dev/null 2>&1; then
    git pull --ff-only
  fi
fi

if git show-ref --verify --quiet "refs/heads/$branch"; then
  echo "  Erro: a branch '$branch' já existe localmente."
  echo "  Use: git checkout '$branch'"
  exit 1
fi

git checkout -b "$branch"

echo ""
echo "  Branch '$branch' criada e ativa, a partir da main atualizada."
echo ""

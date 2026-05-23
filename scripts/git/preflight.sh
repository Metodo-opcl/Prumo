#!/usr/bin/env bash
# preflight.sh
# Verifica o estado do repositório antes de commitar/abrir PR.
# Retorna 0 se nenhum bloqueador, 1 se há bloqueador, 2 se uso incorreto.
# Avisos não falham; bloqueadores falham.

set -euo pipefail

PROTECTED_BRANCHES="main master production"
BRANCH_PATTERN='^(feat|fix|refactor|hotfix|chore|docs|test)/[a-z0-9][a-z0-9._-]*$'

errors=0
warns=0

echo "  Preflight: verificando estado do repositório."
echo ""

current_branch="$(git symbolic-ref --short HEAD 2>/dev/null || echo "")"
echo "  Branch atual: ${current_branch:-(detached HEAD)}"

# 1. Branch não pode ser protegida
is_protected=0
for b in $PROTECTED_BRANCHES; do
  if [ "$current_branch" = "$b" ]; then
    is_protected=1
    echo "  [ERRO] Você está em '$b'. Crie uma branch dedicada antes de prosseguir."
    errors=$((errors+1))
  fi
done

# 2. Branch precisa seguir convenção (se não for protegida e estiver definida)
if [ -n "$current_branch" ] && [ $is_protected -eq 0 ]; then
  if ! echo "$current_branch" | grep -Eq "$BRANCH_PATTERN"; then
    echo "  [AVISO] Branch '$current_branch' fora do padrão oficial."
    warns=$((warns+1))
  fi
fi

# 3. Conflitos não resolvidos
if git ls-files -u | grep -q .; then
  echo "  [ERRO] Há conflitos de merge não resolvidos."
  errors=$((errors+1))
fi

# 4. Worktree
if ! git diff --quiet; then
  echo "  [AVISO] Há mudanças não staged (modificações sem 'git add')."
  warns=$((warns+1))
fi
if ! git diff --cached --quiet; then
  echo "  [INFO] Há mudanças staged (esperado se você está prestes a commitar)."
fi

# 5. Hooks instalados
hooks_path="$(git config --get core.hooksPath 2>/dev/null || echo "")"
if [ "$hooks_path" != ".githooks" ]; then
  echo "  [AVISO] core.hooksPath não está configurado para '.githooks' (atual: '${hooks_path:-default}')."
  echo "          Rode: bash scripts/git/install-hooks.sh"
  warns=$((warns+1))
fi

# 6. Atraso em relação a origin/main
if git remote | grep -q . && [ -n "$current_branch" ]; then
  if git rev-parse --verify origin/main >/dev/null 2>&1; then
    behind="$(git rev-list --count HEAD..origin/main 2>/dev/null || echo 0)"
    if [ "$behind" != "0" ] && [ "$behind" -gt 0 ]; then
      echo "  [AVISO] A branch está $behind commit(s) atrás de origin/main. Considere atualizar."
      warns=$((warns+1))
    fi
  fi
fi

# 7. Aviso simples sobre segredos óbvios em arquivos staged
if ! git diff --cached --quiet; then
  staged_files="$(git diff --cached --name-only)"
  for f in $staged_files; do
    case "$f" in
      .env|.env.*|*secret*|*.pem|*.key)
        if [ "$f" != ".env.example" ] && [ "$f" != ".env.sample" ]; then
          echo "  [AVISO] Arquivo potencialmente sensível staged: '$f'. Confirme se deve ser commitado."
          warns=$((warns+1))
        fi
        ;;
    esac
  done
fi

echo ""
echo "  Resumo: $errors erro(s), $warns aviso(s)."
echo ""

if [ $errors -gt 0 ]; then
  exit 1
fi
exit 0

#!/usr/bin/env bash
# safe-checkout.sh
# Troca de branch protegendo a worktree contra perda de trabalho.
# Por padrão, recusa o checkout se houver mudanças não commitadas.
# Com --stash, preserva as mudanças num stash nomeado.

set -euo pipefail

usage() {
  cat <<'EOF'
Uso: scripts/git/safe-checkout.sh <branch> [--stash]

  --stash    Salva mudanças não commitadas num stash datado antes de trocar.

Sem --stash, o script falha se a worktree estiver suja.
EOF
}

if [ $# -lt 1 ]; then
  usage
  exit 2
fi

target="$1"
shift || true
do_stash=0
while [ $# -gt 0 ]; do
  case "$1" in
    --stash) do_stash=1 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "  Opção desconhecida: $1"; usage; exit 2 ;;
  esac
  shift
done

dirty=0
if ! git diff --quiet || ! git diff --cached --quiet; then
  dirty=1
fi
# Considera arquivos untracked também
if [ -n "$(git ls-files --others --exclude-standard)" ]; then
  dirty=1
fi

if [ $dirty -eq 1 ]; then
  if [ $do_stash -eq 1 ]; then
    stamp="$(date +%Y%m%d-%H%M%S)"
    msg="safe-checkout autosave $stamp (origem: $(git symbolic-ref --short HEAD 2>/dev/null || echo HEAD))"
    git stash push -u -m "$msg"
    echo "  Mudanças preservadas em stash:"
    echo "    $msg"
    echo "  Recuperar: git stash list && git stash pop stash@{N}"
    echo ""
  else
    echo ""
    echo "  Erro: há mudanças não commitadas (ou arquivos novos) na worktree."
    echo ""
    echo "  Opções:"
    echo "    - commit:     'git add ... && git commit -m ...'"
    echo "    - stash:      re-rodar com --stash"
    echo "    - descartar:  'git restore .' (cuidado: perde trabalho)"
    echo ""
    git status --short
    exit 1
  fi
fi

git checkout "$target"
echo "  Checkout para '$target' concluído."

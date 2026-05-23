#!/usr/bin/env bash
# bootstrap-workflow.sh
# Ativa o sistema local de governança (hooks + core.hooksPath).
# Idempotente. Padrão: --dry-run.
#
# Princípios:
#   - Nunca sobrescreve cegamente.
#   - Conteúdo (docs, templates, hooks, scripts) NÃO é gerado por este script.
#     Esses arquivos vivem em version control. Este script apenas verifica a
#     presença deles e aplica a configuração local de hooks.
#   - Em --apply, exige confirmação interativa (a menos que --yes).
#
# Reverter:
#   git config --unset core.hooksPath

set -euo pipefail

mode="dry-run"
auto_yes=0

usage() {
  cat <<'EOF'
Uso: scripts/git/bootstrap-workflow.sh [--dry-run | --apply] [--yes]

  --dry-run    (padrão) Mostra o que seria feito; não altera nada.
  --apply      Aplica: chmod +x em hooks/scripts e core.hooksPath=.githooks.
  --yes, -y    Pula a confirmação interativa em --apply.
  -h, --help   Mostra esta ajuda.
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) mode="dry-run" ;;
    --apply)   mode="apply" ;;
    --yes|-y)  auto_yes=1 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Opção desconhecida: $1" >&2; usage; exit 2 ;;
  esac
  shift
done

repo_root="$(git rev-parse --show-toplevel 2>/dev/null || true)"
if [ -z "$repo_root" ]; then
  echo "  Erro: este diretório não é um repositório Git." >&2
  exit 1
fi
cd "$repo_root"

echo ""
echo "  bootstrap-workflow.sh — modo: $mode"
echo "  repo:                   $repo_root"
echo ""

# Lista de arquivos de governança esperados
EXPECTED_FILES="
ENGINEERING_WORKFLOW.md
AGENTS.md
CLAUDE.md
.github/pull_request_template.md
.github/workflows/ci.yml
.githooks/pre-commit
.githooks/pre-push
scripts/git/install-hooks.sh
scripts/git/new-branch.sh
scripts/git/safe-checkout.sh
scripts/git/preflight.sh
"

missing=0
echo "  Verificando arquivos esperados:"
for f in $EXPECTED_FILES; do
  if [ -e "$f" ]; then
    printf "    [OK]      %s\n" "$f"
  else
    printf "    [MISSING] %s\n" "$f"
    missing=$((missing+1))
  fi
done
echo ""

if [ $missing -gt 0 ]; then
  echo "  $missing arquivo(s) ausente(s)."
  echo "  Restore/commite esses arquivos antes de aplicar o bootstrap (este script"
  echo "  não regenera conteúdo — o conteúdo vive em version control)."
  if [ "$mode" = "apply" ]; then
    exit 1
  fi
fi

current_hooks_path="$(git config --get core.hooksPath 2>/dev/null || true)"
echo "  core.hooksPath atual:   '${current_hooks_path:-default (.git/hooks)}'"
echo ""

# Plano de ação
echo "  Plano:"
if [ -d .githooks ]; then
  echo "    - chmod +x em .githooks/*"
fi
if [ -d scripts/git ]; then
  echo "    - chmod +x em scripts/git/*.sh"
fi
if [ "$current_hooks_path" = ".githooks" ]; then
  echo "    - core.hooksPath já está em '.githooks' (nada a fazer)."
else
  echo "    - git config core.hooksPath .githooks"
fi
echo ""

if [ "$mode" = "dry-run" ]; then
  echo "  Dry-run concluído. Para efetivar, rode com --apply."
  exit 0
fi

# Modo --apply
if [ $auto_yes -eq 0 ]; then
  printf "  Confirma aplicar as mudanças acima? [y/N] "
  read -r ans || ans=""
  case "$ans" in
    y|Y|yes|YES|sim|SIM) ;;
    *) echo "  Abortado pelo operador."; exit 1 ;;
  esac
fi

if [ -d .githooks ]; then
  for f in .githooks/*; do
    if [ -f "$f" ]; then chmod +x "$f"; fi
  done
  echo "  chmod +x aplicado em .githooks/"
fi
if [ -d scripts/git ]; then
  for f in scripts/git/*.sh; do
    if [ -f "$f" ]; then chmod +x "$f"; fi
  done
  echo "  chmod +x aplicado em scripts/git/"
fi

if [ "$current_hooks_path" != ".githooks" ]; then
  git config core.hooksPath .githooks
  echo "  core.hooksPath configurado para '.githooks'."
fi

echo ""
echo "  Bootstrap concluído com sucesso."
echo ""
echo "  Validar: bash scripts/git/preflight.sh"
echo "  Reverter local: git config --unset core.hooksPath"
echo ""

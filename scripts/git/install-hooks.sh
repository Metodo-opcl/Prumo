#!/usr/bin/env bash
# install-hooks.sh
# Configura core.hooksPath para .githooks neste repositório.
# Idempotente. Não modifica nada além de config local do git e permissões dos
# arquivos em .githooks/.

set -euo pipefail

repo_root="$(git rev-parse --show-toplevel 2>/dev/null || true)"
if [ -z "$repo_root" ]; then
  echo "  Erro: este diretório não é um repositório Git." >&2
  exit 1
fi
cd "$repo_root"

if [ ! -d .githooks ]; then
  echo "  Erro: diretório .githooks/ não encontrado em $repo_root." >&2
  exit 1
fi

# Torna executáveis (idempotente)
for f in .githooks/*; do
  if [ -f "$f" ]; then
    chmod +x "$f"
  fi
done

current="$(git config --get core.hooksPath 2>/dev/null || true)"
if [ "$current" = ".githooks" ]; then
  echo "  core.hooksPath já está em '.githooks'. Nada a fazer."
else
  git config core.hooksPath .githooks
  echo "  core.hooksPath configurado para '.githooks'."
fi

echo ""
echo "  Hooks ativos:"
for f in .githooks/*; do
  if [ -f "$f" ]; then
    printf "    %s\n" "$(basename "$f")"
  fi
done
echo ""
echo "  Para reverter a instalação:"
echo "    git config --unset core.hooksPath"

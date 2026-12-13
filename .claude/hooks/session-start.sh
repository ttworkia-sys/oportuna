#!/bin/bash
# Instala as dependências do projeto quando uma sessão do Claude Code na nuvem começa.
set -euo pipefail

# Só roda na nuvem (no seu computador, você instala com "npm install").
if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}"

# Só reinstala se package.json, package-lock.json ou este script mudaram.
hashes=node_modules/.session-start.sha256
if ! sha256sum --check --status "$hashes" 2>/dev/null; then
  rm -f "$hashes"
  npm install --no-audit --no-fund
  sha256sum .claude/hooks/session-start.sh package.json package-lock.json > "$hashes" || rm -f "$hashes"
fi

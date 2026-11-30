#!/bin/zsh
set -e
cd -- "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
PORT="${PORT:-4190}"

if curl -fsS "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1; then
  /usr/bin/open "http://127.0.0.1:${PORT}/admin.html"
  exit 0
fi

(sleep 0.8 && /usr/bin/open "http://127.0.0.1:${PORT}/admin.html") &
exec node server.mjs

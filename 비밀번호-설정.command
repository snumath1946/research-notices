#!/bin/zsh
set -e
cd -- "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

node scripts/set-admin-password.mjs "$@"

echo "엔터(Enter) 키를 누르면 창이 닫힙니다..."
read -r _

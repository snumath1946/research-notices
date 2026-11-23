#!/bin/zsh
set -e
cd -- "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

echo "============================================================"
echo " 서울대학교 수리과학부 연구과제 공모 포털 · GitHub 자동 푸시·배포"
echo "============================================================"

node scripts/git-sync.mjs "$@"

echo "엔터(Enter) 키를 누르면 창이 닫힙니다..."
read -r _

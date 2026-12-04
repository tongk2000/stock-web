#!/bin/sh
# 클라우드 세션(claude.ai/code) 시작 훅: 커밋 작성자를 GitHub 계정 이메일로 맞추고(Vercel Hobby가 배포를 막지 않게)
# 의존성이 없거나 lock이 바뀌었으면 `npm ci`를 돈다. 로컬(CLAUDE_CODE_REMOTE가 true가 아님)에서는 아무것도 하지 않는다.
# `.claude/settings.json`의 SessionStart 훅이 부른다.
[ "${CLAUDE_CODE_REMOTE-}" = "true" ] || exit 0

root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$root"

git config user.name 'tongk2000'
git config user.email 'tongk2000@gmail.com'

stamp=node_modules/.lock-sha
want=$(sha256sum package-lock.json | cut -d' ' -f1)
if [ ! -f "$stamp" ] || [ "$(cat "$stamp")" != "$want" ]; then
  npm ci --no-audit --no-fund >/dev/null 2>&1 && echo "$want" > "$stamp" || echo "cloud-setup: npm ci 실패" >&2
fi
exit 0

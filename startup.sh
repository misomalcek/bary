#!/bin/sh
set -eu
# Works in the Grok sandbox (/workspace) and in a plain local checkout:
# always run from the directory this script lives in.
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$ROOT"
export PATH="$PATH:/tmp/opencode/node22/bin"
if curl -sf -o /dev/null --max-time 2 http://127.0.0.1:8080/; then
  exit 0
fi
node scripts/preview.mjs stop >/dev/null 2>&1 || true
nohup npm run dev >>/tmp/app-startup.log 2>&1 &

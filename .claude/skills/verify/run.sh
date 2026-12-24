#!/bin/bash
# Check RIMBA in a real browser on invented data. Never touches a real database.
# Usage: .claude/skills/verify/run.sh [--no-build] [--only <word in a shot name>]
# Shots and report.txt go to $VERIFY_OUT (default: a new folder under ${TMPDIR:-/tmp}).
# Exit: 0 clean, 1 findings, 2 could not run.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/../../.." && pwd)
build=1; only=""
while [ $# -gt 0 ]; do case $1 in
  --no-build) build=0;; --only) only=$2; shift;; *) echo "unknown: $1" >&2; exit 2;; esac; shift; done

tmp=$(mktemp -d); pid=""
cleanup() { [ -z "$pid" ] || { kill "$pid" 2>/dev/null; wait "$pid" 2>/dev/null; } || true; rm -rf "$tmp"; }
trap cleanup EXIT
out=${VERIFY_OUT:-$(mktemp -d "${TMPDIR:-/tmp}/rimba-verify.XXXXXX")}; mkdir -p "$out"

if [ $build = 1 ]; then
  (cd "$root/front" && npm run build >"$out/build.log" 2>&1) || { tail -30 "$out/build.log"; exit 2; }
  rm -rf "$root/back/src/rimba/statics"; mkdir "$root/back/src/rimba/statics"
  mv "$root"/front/out/* "$root/back/src/rimba/statics/"
fi
[ -f "$root/back/src/rimba/statics/index.html" ] || { echo "no front end build: run without --no-build" >&2; exit 2; }

# (the login cookie belongs to "localhost", so the browser must use that name)
# a free port chosen by the system, so a running RIMBA is never hit
port=$(python3 -c 'import socket;s=socket.socket();s.bind(("127.0.0.1",0));print(s.getsockname()[1])')
export RIMBA_DATA_DIR=$tmp RIMBA_DB_NAME=$tmp/verify.db RIMBA_AUDIO_DIR=$tmp/audio RIMBA_LOG_DIR=$tmp/logs
export RIMBA_HOST=127.0.0.1 RIMBA_PORT=$port RIMBA_OPEN_ON_STARTUP=false RIMBA_LOG_TO_STDOUT=true RIMBA_DEV=false
unset RIMBA_DB_URL
export VERIFY_PASSWORD=$(python3 -c 'import secrets;print(secrets.token_urlsafe(12))')
cd "$tmp"
# (re)install when back/.venv is missing or points at another checkout. Not "uv sync": the locked rasterio has
# no wheel for Linux on ARM.
py=$root/back/.venv/bin/python
if ! "$py" -c "import sys, rimba; sys.exit(not rimba.__file__.startswith(sys.argv[1]))" "$root/back/" 2>/dev/null; then
  [ -x "$py" ] || uv venv -q -p 3.12 "$root/back/.venv"
  uv pip install -q -p "$py" -e "$root/back[dev]" || exit 2
fi
project=$("$py" "$here/seed.py" 2>"$out/seed.log" | tail -1) || { tail -20 "$out/seed.log"; exit 2; }
"$py" -m rimba >"$out/server.log" 2>&1 & pid=$!
for _ in $(seq 60); do
  curl -fs -o /dev/null "http://127.0.0.1:$port/login/" && break
  kill -0 $pid 2>/dev/null || { tail -20 "$out/server.log"; pid=""; exit 2; }
  sleep 0.5
done
code=0
BASE=http://localhost:$port PROJECT=$project OUT=$out ONLY=$only ROOT=$root node "$here/shots.mjs" || code=$?
echo "Shots and report: $out"
exit $code

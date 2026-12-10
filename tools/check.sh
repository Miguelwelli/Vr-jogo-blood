#!/usr/bin/env bash
# Static validation for GDScript: syntax + lint with the project's rules.
set -uo pipefail
cd "$(dirname "$0")/.."
FILES=$(find scripts tests -name '*.gd' 2>/dev/null)
if [ -z "$FILES" ]; then echo "no gd files"; exit 0; fi
FAIL=0
python3 - "$@" <<'PY' || FAIL=1
import sys, subprocess, os
files = subprocess.run(["bash","-lc","find scripts tests -name '*.gd'"],capture_output=True,text=True).stdout.split()
bad = 0
for f in files:
    r = subprocess.run(["/tmp/venv/bin/gdparse", f], capture_output=True, text=True)
    if r.returncode != 0:
        print(f"PARSE FAIL {f}\n{r.stdout}{r.stderr}")
        bad += 1
r = subprocess.run(["/tmp/venv/bin/gdlint"] + files, capture_output=True, text=True)
print(r.stdout[-8000:])
if r.returncode not in (0,):
    if "Failure" in r.stdout or "Failure" in r.stderr:
        bad += 1
sys.exit(1 if bad else 0)
PY
exit $FAIL

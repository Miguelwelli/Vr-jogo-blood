#!/usr/bin/env bash
# Runs every automated test of the project headless.
#   GODOT=/path/to/godot tools/test.sh
# Exits non-zero if any suite fails.
set -uo pipefail
cd "$(dirname "$0")/.."

GODOT="${GODOT:-godot}"
if ! command -v "$GODOT" >/dev/null 2>&1 && [ ! -x "$GODOT" ]; then
  echo "Godot binary not found. Set GODOT=/path/to/godot (4.3 or newer)." >&2
  exit 2
fi

SUITES=(
  "tests/smoke_test.tscn"
  "tests/input_test.tscn"
  "tests/layout_test.tscn"
  "tests/gameplay_test.tscn"
)
FAILED=0
for suite in "${SUITES[@]}"; do
  echo
  echo "=== $suite ==="
  if "$GODOT" --headless --path . "res://$suite" 2>&1 | grep -E "RESULT|checks|FAIL"; then
    status=${PIPESTATUS[0]}
  else
    status=${PIPESTATUS[0]}
  fi
  if [ "$status" -ne 0 ]; then
    echo "!! $suite FAILED (exit $status)"
    FAILED=1
  fi
done
echo
if [ "$FAILED" -eq 0 ]; then
  echo "ALL TEST SUITES PASSED"
else
  echo "SOME TEST SUITES FAILED"
fi
exit $FAILED

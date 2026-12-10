#!/usr/bin/env bash
# Creates the distribution ZIP of the Godot project.
#   tools/package.sh            -> dist/AuroraRoyale-Godot.zip
#
# IMPORTANT: the archive must contain explicit *directory entries*. The Godot
# Project Manager installs a zip with this loop (editor/project_manager/
# project_dialog.cpp):
#
#   if (rel_path.ends_with("/"))  da->make_dir(path.path_join(rel_path));
#   else                          FileAccess::open(path.path_join(rel_path), WRITE);
#
# It never creates a file's parent directories implicitly, so a flat list of
# file names (e.g. `zip -@`) makes every file inside a subfolder fail with
# "Os arquivos a seguir falharam ao serem extraídos do pacote". `zip -r` writes
# the directory entries for us - and the check at the end of this script proves
# it, so the bug cannot silently come back.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p dist
OUT="dist/AuroraRoyale-Godot.zip"
rm -f "$OUT"

# Ship every source file: tracked files plus untracked ones that are not
# ignored (.gitignore already excludes .godot/, dist/ and caches).
zip -q -r "$OUT" . \
  -x ".git/*" \
     ".godot/*" \
     ".arena/*" \
     "dist/*" \
     "site/*" \
     "*.zip" \
     ".DS_Store" \
     "*.import"

# ------------------------------------------------------------------ verify
# 1) The project entry point must exist at the archive root.
if ! unzip -Z1 "$OUT" | grep -qx "project.godot"; then
  echo "ERROR: project.godot missing from the archive." >&2
  exit 1
fi

# 2) Replay Godot's extraction loop in order: every directory must be present
#    as a "/"-terminated entry *before* a file inside it is read.
MISSING=$(unzip -Z1 "$OUT" | awk '
  {
    p = $0
    if (p == "") next
    if (substr(p, length(p), 1) == "/") { dirs[p] = 1; next }
    # Root-level files need no directory entry (Godot skips the mkdir for them).
    if (p !~ /\//) next
    d = p
    sub(/\/[^\/]*$/, "/", d)
    if (!(d in dirs)) { print "  missing directory entry: " d " (needed by " p ")"; bad = 1 }
  }
  END { exit bad }' || true)

if [ -n "$MISSING" ]; then
  echo "ERROR: the archive would fail to install in Godot:" >&2
  echo "$MISSING" >&2
  exit 1
fi

DIRS=$(unzip -Z1 "$OUT" | grep -c '/$' || true)
FILES=$(unzip -Z1 "$OUT" | grep -vc '/$' || true)
SIZE=$(du -h "$OUT" | cut -f1)
echo "created $OUT ($SIZE, $FILES files, $DIRS directory entries) - Godot-installable"

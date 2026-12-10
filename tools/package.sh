#!/usr/bin/env bash
# Creates the distribution ZIP of the Godot project (ready to open in Godot 4.3+).
#   tools/package.sh            -> dist/AuroraRoyale-Godot.zip
# The result is a self-contained copy of the project: open the extracted folder
# with Godot (Import -> project.godot) and press Play, or export it to Android
# with the presets in export_presets.cfg.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p dist
OUT="dist/AuroraRoyale-Godot.zip"
rm -f "$OUT"
# Ship every source file of the project: tracked files plus untracked ones that
# are not ignored (the .gitignore already excludes .godot/, dist/ and caches).
# This project is often delivered before its first commit, so never rely on the
# index alone.
FILES=$(git ls-files --cached --others --exclude-standard 2>/dev/null || true)
if [ -z "$FILES" ]; then
  FILES=$(find . -type f \
    -not -path "./.git/*" -not -path "./.godot/*" -not -path "./dist/*" \
    -not -path "./.arena/*" -not -name "*.import")
fi
printf '%s\n' "$FILES" | zip -q "$OUT" -@
# Bell and braces: the project entry point must always be inside the archive.
for must in project.godot icon.svg assets/ui/icon.svg scenes/main.tscn; do
  if [ -e "$must" ] && ! unzip -l "$OUT" "$must" >/dev/null 2>&1; then
    zip -q "$OUT" "$must"
  fi
done
echo "created $OUT ($(du -h "$OUT" | cut -f1), $(unzip -l "$OUT" | tail -1 | awk '{print $2}') files)"

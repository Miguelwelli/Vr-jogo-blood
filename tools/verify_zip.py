#!/usr/bin/env python3
"""Replays Godot 4.3's project-ZIP installer to prove the archive is installable.

Source of truth: editor/project_manager/project_dialog.cpp (4.3-stable)

    if (rel_path.ends_with("/")) {          // Directory entry
        da->make_dir(path.path_join(rel_path));   // NOTE: not recursive
    } else {                               // File entry
        FileAccess::open(path.path_join(rel_path), WRITE);   // no mkdir -p
        ...
        failed_files.push_back(rel_path);   // shown in the "failed to extract" alert
    }

Because the installer never creates a file's parent directory implicitly, a ZIP
without explicit "<dir>/" entries loses every file inside a subfolder - even
though the archive is perfectly valid for Windows Explorer, macOS or unzip.

Usage: tools/verify_zip.py dist/AuroraRoyale-Godot.zip
Exit code 0 when Godot would extract every entry, 1 otherwise.
"""
import os
import shutil
import sys
import tempfile
import zipfile


def godot_extract(zip_path: str, root: str) -> list[str]:
    os.makedirs(root, exist_ok=True)
    failed: list[str] = []
    with zipfile.ZipFile(zip_path) as archive:
        for info in archive.infolist():
            rel = info.filename
            if rel.endswith("/"):
                try:
                    os.mkdir(os.path.join(root, rel))  # make_dir, non-recursive
                except OSError:
                    pass  # Godot ignores make_dir errors
                continue
            target = os.path.join(root, rel)
            try:
                with open(target, "wb") as handle:  # FileAccess::open(WRITE)
                    handle.write(archive.read(info))
            except OSError:
                failed.append(rel)  # failed_files.push_back()
    return failed


def main() -> int:
    if len(sys.argv) < 2:
        print("usage: verify_zip.py <project.zip>", file=sys.stderr)
        return 2
    zip_path = sys.argv[1]
    if not os.path.isfile(zip_path):
        print(f"missing archive: {zip_path}", file=sys.stderr)
        return 2

    root = tempfile.mkdtemp(prefix="godot-zip-check-")
    try:
        failed = godot_extract(zip_path, root)
        files = sum(len(names) for _, _, names in os.walk(root))
        dirs = len({rel.rsplit("/", 1)[0] for rel in zipfile.ZipFile(zip_path).namelist() if "/" in rel})
        print(f"archive : {zip_path}")
        print(f"extracted: {files} files, {dirs} directories")

        if failed:
            print(f"FAIL: Godot would fail to extract {len(failed)} file(s):", file=sys.stderr)
            for rel in failed[:20]:
                print(f"  {rel}", file=sys.stderr)
            if len(failed) > 20:
                print(f"  ... and {len(failed) - 20} more", file=sys.stderr)
            return 1

        required = ["project.godot", "scenes/main.tscn", "scripts/main.gd"]
        missing = [rel for rel in required if not os.path.isfile(os.path.join(root, rel))]
        if missing:
            print(f"FAIL: missing project files: {missing}", file=sys.stderr)
            return 1

        print("PASS: Godot 4.3 would extract every entry (0 failures)")
        return 0
    finally:
        shutil.rmtree(root, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())

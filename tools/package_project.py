#!/usr/bin/env python3
"""Build/check the Godot distribution ZIP (runtime files only, explicit directories)."""

import argparse
from pathlib import Path, PurePosixPath
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
PROJECT = ROOT / "GuilaTag"
ARCHIVE = ROOT / "GuilaTag.zip"
PREFIX = PurePosixPath("GuilaTag")

# Tests and editor caches belong in the repository, not the playable release.
RELEASE_FILES = (
    "README.md",
    "icon.svg",
    "project.godot",
    "scenes/main.tscn",
    "scripts/ai_gorilla.gd",
    "scripts/audio_manager.gd",
    "scripts/gorilla.gd",
    "scripts/hud.gd",
    "scripts/main.gd",
    "scripts/player.gd",
    "scripts/touch_controls.gd",
)


def directory_entries() -> list[str]:
    directories = {PREFIX}
    for name in RELEASE_FILES:
        directories.update(
            parent for parent in (PREFIX / name).parents if parent != PurePosixPath(".")
        )
    return [str(path) + "/" for path in sorted(directories, key=lambda p: (len(p.parts), str(p)))]


def validate_package(archive: Path = ARCHIVE) -> None:
    """Check integrity, source parity and Godot 4.2's directory-first extraction."""
    directories = directory_entries()
    files = {str(PREFIX / name): PROJECT / name for name in RELEASE_FILES}
    expected = set(directories) | set(files)
    with zipfile.ZipFile(archive) as package:
        names = package.namelist()
        if len(names) != len(expected) or set(names) != expected:
            raise ValueError("ZIP must contain only the release files and explicit directories")
        if package.testzip() is not None:
            raise ValueError("ZIP integrity check failed")
        created = {PurePosixPath(".")}
        for info in package.infolist():
            path = PurePosixPath(info.filename)
            if path.is_absolute() or ".." in path.parts or "\\" in info.filename:
                raise ValueError(f"Unsafe ZIP entry: {info.filename}")
            if path.parent not in created:
                raise ValueError(f"Missing parent directory before ZIP entry: {info.filename}")
            if info.flag_bits & 1 or info.compress_type not in (
                zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED
            ):
                raise ValueError(f"Unsupported ZIP encoding: {info.filename}")
            if info.is_dir():
                created.add(path)
            elif package.read(info) != files[info.filename].read_bytes():
                raise ValueError(f"Packaged file differs from source: {info.filename}")


def build_package(archive: Path = ARCHIVE) -> Path:
    archive = Path(archive).resolve()
    archive.parent.mkdir(parents=True, exist_ok=True)
    for name in RELEASE_FILES:
        source = PROJECT / name
        if not source.is_file() or source.is_symlink():
            raise ValueError(f"Missing or unsupported release file: {source}")
    # Validate a temporary archive before replacing the downloadable one.
    with tempfile.TemporaryDirectory(prefix="guila-package-", dir=archive.parent) as temp:
        output = Path(temp) / "GuilaTag.zip"
        with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as package:
            # Godot 4.2 creates folders only from directory entries, not file paths.
            # Parents must appear before children; ZIP CRC checks alone miss this.
            for name in directory_entries():
                relative = PurePosixPath(name).relative_to(PREFIX)
                package.write(PROJECT / relative, name, compress_type=zipfile.ZIP_STORED)
            for name in RELEASE_FILES:
                package.write(PROJECT / name, str(PREFIX / name))
        validate_package(output)
        output.replace(archive)
    return archive


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Validate the committed ZIP without rebuilding")
    args = parser.parse_args()
    if args.check:
        validate_package()
        print("ZIP OK: source files match; directories precede files; no tests or caches.")
    else:
        archive = build_package()
        print(f"Built {archive.name}: {len(RELEASE_FILES)} files, {len(directory_entries())} directories, {archive.stat().st_size} bytes.")


if __name__ == "__main__":
    main()

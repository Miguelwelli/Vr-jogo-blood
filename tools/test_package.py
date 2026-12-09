"""Release packaging regressions; no Godot binary or third-party libraries needed."""

from pathlib import Path
import tempfile
import unittest
import zipfile

from package_project import (
    ARCHIVE,
    PREFIX,
    PROJECT,
    RELEASE_FILES,
    build_package,
    validate_package,
)


def install_like_godot_42(archive: Path, destination: Path) -> None:
    """Mirror ProjectDialog's ZIP extraction: only directory entries create dirs.

    Unlike ZipFile.extractall(), the Godot 4.2 importer does NOT create a file's
    parents automatically. Ordinary unzip/CRC checks can mask this exact bug.
    """
    destination.mkdir()
    with zipfile.ZipFile(archive) as package:
        root = next(name for name in package.namelist() if name.endswith("project.godot"))
        root = root.removesuffix("project.godot")
        for info in package.infolist():
            if info.filename == root:
                continue
            if not info.filename.startswith(root):
                raise ValueError("Unexpected file outside the project root")
            relative = info.filename[len(root):].rstrip("/")
            target = destination / relative
            if info.is_dir():
                target.mkdir()  # Deliberately no parents=True.
            else:
                target.write_bytes(package.read(info))


class PackageTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.folder = Path(self.temp.name)
        self.archive = build_package(self.folder / "GuilaTag.zip")

    def test_committed_archive_matches_source(self) -> None:
        validate_package(ARCHIVE)

    def test_game_files_extract_to_an_empty_folder_with_godot_42_rules(self) -> None:
        destination = self.folder / "installed"
        install_like_godot_42(self.archive, destination)
        extracted = {
            path.relative_to(destination).as_posix()
            for path in destination.rglob("*") if path.is_file()
        }
        self.assertEqual(extracted, set(RELEASE_FILES))
        for name in RELEASE_FILES:
            self.assertEqual((destination / name).read_bytes(), (PROJECT / name).read_bytes())

    def test_distribution_excludes_optional_tests_and_caches(self) -> None:
        with zipfile.ZipFile(self.archive) as package:
            self.assertIsNone(package.testzip())
            self.assertFalse(any("/tests/" in name for name in package.namelist()))
            self.assertFalse(any("/.godot/" in name for name in package.namelist()))
            self.assertEqual(
                {info.filename for info in package.infolist() if info.is_dir()},
                {f"{PREFIX}/", f"{PREFIX}/scenes/", f"{PREFIX}/scripts/"},
            )

    def test_old_files_only_format_has_valid_crc_but_fails_godot_extraction(self) -> None:
        old_format = self.folder / "without-directories.zip"
        with zipfile.ZipFile(self.archive) as source, zipfile.ZipFile(old_format, "w") as target:
            for info in source.infolist():
                if not info.is_dir():
                    target.writestr(info, source.read(info))
        with zipfile.ZipFile(old_format) as package:
            self.assertIsNone(package.testzip())
        with self.assertRaises(FileNotFoundError):
            install_like_godot_42(old_format, self.folder / "old-format-install")
        with self.assertRaises(ValueError):
            validate_package(old_format)

    def test_directories_must_precede_the_files(self) -> None:
        bad_order = self.folder / "directories-last.zip"
        with zipfile.ZipFile(self.archive) as source, zipfile.ZipFile(bad_order, "w") as target:
            entries = sorted(source.infolist(), key=lambda info: info.is_dir())
            for info in entries:
                target.writestr(info, source.read(info))
        with self.assertRaisesRegex(ValueError, "Missing parent directory"):
            validate_package(bad_order)

    def test_stale_payload_is_rejected_even_with_valid_crc(self) -> None:
        stale = self.folder / "stale.zip"
        with zipfile.ZipFile(self.archive) as source, zipfile.ZipFile(stale, "w") as target:
            for info in source.infolist():
                data = source.read(info)
                if info.filename.endswith("project.godot"):
                    data += b"\n; stale settings\n"
                target.writestr(info, data)
        with zipfile.ZipFile(stale) as package:
            self.assertIsNone(package.testzip())
        with self.assertRaisesRegex(ValueError, "differs from source"):
            validate_package(stale)


if __name__ == "__main__":
    unittest.main()

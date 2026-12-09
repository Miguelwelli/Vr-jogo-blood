#!/usr/bin/env python3
"""Run the real Godot importer and menu/input regression test without hiding errors."""

import argparse
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def run_checked(command: list[str]) -> bool:
    print("+ " + " ".join(command), flush=True)
    try:
        result = subprocess.run(
            command,
            cwd=ROOT,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            timeout=60,
            check=False,
        )
    except subprocess.TimeoutExpired as error:
        output = error.stdout or b""
        print(output.decode(errors="replace") if isinstance(output, bytes) else output)
        print("Godot timed out; the regression test did not finish.", file=sys.stderr)
        return False
    print(result.stdout)
    # Godot can report script/runtime errors while still exiting with code 0.
    errors = re.search(r"(?:SCRIPT ERROR:|(?:^|\n)ERROR:)", result.stdout)
    success = result.returncode == 0 and errors is None
    if not success and os.environ.get("GITHUB_ACTIONS"):
        # Make diagnostics available in the Checks API as well as the log archive.
        message = result.stdout[-60000:].replace("%", "%25").replace("\r", "%0D").replace("\n", "%0A")
        print("::error title=Godot validation failed::" + message, flush=True)
    return success


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--godot", default=shutil.which("godot") or shutil.which("godot4"))
    args = parser.parse_args()
    if not args.godot:
        parser.error("Godot 4 is required. Pass --godot /path/to/godot if it is not on PATH.")
    prefix = [args.godot, "--headless", "--path", str(ROOT / "GuilaTag")]
    if not run_checked(prefix + ["--editor", "--import", "--quit"]):
        return 1
    return 0 if run_checked(prefix + ["--script", "res://tests/test_menu_input.gd"]) else 1


if __name__ == "__main__":
    raise SystemExit(main())

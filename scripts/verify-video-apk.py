#!/usr/bin/env python3
"""Check optional Full HD assets in dist, Android sync and the final APK."""
import json
import re
import sys
import zipfile
from pathlib import Path

frontend, apk = map(Path, sys.argv[1:3])
index = json.loads((frontend / "src/lib/tetefit-video-index.json").read_text())
paths = set()
for entry in index["entries"].values():
    for figure, rel in entry.items():
        if figure not in ("male", "female") or not re.fullmatch(
            r"tetefit-videos/" + figure + r"/[a-zA-Z0-9][a-zA-Z0-9_-]*\.mp4", rel
        ):
            raise SystemExit(f"Invalid video path: {rel}")
        paths.add(rel)
if index["count"] != len(paths):
    raise SystemExit("Video manifest count mismatch")
expected = paths | ({"tetefit-videos/" + f for f in ("NOTICE.txt", "LICENSE", "VIDEO-LICENSE.txt")} if paths else set())
roots = [frontend / "dist", frontend / "android/app/src/main/assets/public"]
for root in roots:
    actual = {p.relative_to(root).as_posix() for p in (root / "tetefit-videos").rglob("*") if p.is_file()}
    if expected != actual:
        raise SystemExit(f"Unexpected/missing HD assets in {root}: {expected ^ actual}")
with zipfile.ZipFile(apk) as archive:
    prefix = "assets/public/"
    actual = {p[len(prefix):] for p in archive.namelist() if p.startswith(prefix + "tetefit-videos/") and not p.endswith("/")}
    if actual != expected:
        raise SystemExit(f"Unexpected/missing HD assets in APK: {expected ^ actual}")
    for rel in expected:
        if archive.getinfo(prefix + rel).file_size != (roots[0] / rel).stat().st_size:
            raise SystemExit(f"APK asset size differs: {rel}")
print(f"Verified {len(paths)} local HD clips in dist, Android assets and APK.")

#!/usr/bin/env python3
"""Validate a separately licensed set of genuine 1080px animated WebP canvases."""
from pathlib import Path
import sys

folder = Path(sys.argv[1])
files = sorted(folder.glob("*.webp"))
if not files:
    raise SystemExit("No WebP animations found.")
for f in files:
    with f.open("rb") as stream:
        h = stream.read(30)
    if len(h) != 30 or h[:4] != b"RIFF" or h[8:12] != b"WEBP" or h[12:16] != b"VP8X":
        raise SystemExit(f"Not extended WebP: {f.name}")
    width = 1 + int.from_bytes(h[24:27], "little")
    height = 1 + int.from_bytes(h[27:30], "little")
    if not h[20] & 0x02 or max(width, height) != 1080:
        raise SystemExit(f"Expected animated 1080px canvas, got {width}x{height}: {f.name}")
print(f"Validated {len(files)} animated WebP headers (1080px).")

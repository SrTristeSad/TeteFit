"""Regression tests for the media-size gate; synthetic headers, no licensed assets."""
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

VERIFY = Path(__file__).with_name("verify-media-1080.py")

def header(width, height, animated=True):
    h = bytearray(30)
    h[:4] = b"RIFF"
    h[4:8] = (22).to_bytes(4, "little")
    h[8:16] = b"WEBPVP8X"
    h[16:20] = (10).to_bytes(4, "little")
    h[20] = 2 if animated else 0
    h[24:27] = (width - 1).to_bytes(3, "little")
    h[27:30] = (height - 1).to_bytes(3, "little")
    return h

class MediaHeaderTests(unittest.TestCase):
    def check(self, payloads, expected):
        with tempfile.TemporaryDirectory() as d:
            for index, data in enumerate(payloads):
                (Path(d) / f"{index}.webp").write_bytes(data)
            result = subprocess.run([sys.executable, str(VERIFY), d], capture_output=True, text=True)
            self.assertEqual(result.returncode == 0, expected, result.stdout + result.stderr)

    def test_hd(self): self.check([header(1080, 1080), header(720, 1080)], True)
    def test_low_resolution(self): self.check([header(180, 180)], False)
    def test_still(self): self.check([header(1080, 1080, False)], False)
    def test_mixed(self): self.check([header(1080, 1080), header(180, 180)], False)
    def test_empty(self): self.check([], False)
    def test_invalid(self): self.check([b"invalid"], False)

if __name__ == "__main__":
    unittest.main()

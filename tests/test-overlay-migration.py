import sys
import unittest
from pathlib import Path
import json

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from overlay_patch import migrate_text

# Exact current and historical patch blocks, including overlapping anchors.
MIGRATIONS = json.loads("[[\"frontend/src/components/Media.jsx\",\"      {minimizable && (\\n        //\",\"      {teteEnhance && minimizable && !compact && !mini && hasClip && BUILTIN_PX <= 240 && <TeteClipEnhancer key={'filter-' + gif} videoRef={videoRef} source={clipSrc} />}\\n      {minimizable && (\\n        //\",\"      {minimizable && !compact && !mini && hasClip && BUILTIN_PX <= 240 && <TeteClipEnhancer key={gif} videoRef={videoRef} source={clipSrc} />}\\n      {minimizable && (\\n        //\",\"      {teteEnhance && minimizable && !compact && !mini && hasClip && BUILTIN_PX <= 240 && <TeteClipEnhancer key={gif} videoRef={videoRef} source={clipSrc} />}\\n      {minimizable && (\\n        //\"],[\"frontend/src/views/Workout.jsx\",\"<Media ex={ex} notes={entry.target?.notes} key={entry.id} compact={compact} minimizable sayAs={exSay} />\",\"<Media ex={ex} notes={entry.target?.notes} key={entry.id} compact={compact} minimizable sayAs={exSay} teteEnhance={!listed && !dense && !compact && !tetePreview} />\",\"<Media ex={ex} notes={entry.target?.notes} key={entry.id} compact={compact} minimizable sayAs={exSay} teteEnhance={!listed && !dense && !compact} />\"]]")

class OverlayMigrationTests(unittest.TestCase):
    def test_all_known_versions_and_repeated_application(self):
        for path, original, target, *legacy in MIGRATIONS:
            for version in (original, target, *legacy):
                with self.subTest(path=path, version=version):
                    expected = "before\n" + target + "\nafter"
                    source = "before\n" + version + "\nafter"
                    first = migrate_text(source, original, target, *legacy)
                    self.assertEqual(first, expected)
                    self.assertEqual(migrate_text(first, original, target, *legacy), expected)

    def test_missing_and_duplicate_anchors_fail(self):
        with self.assertRaises(ValueError):
            migrate_text("unknown", "old", "new")
        with self.assertRaises(ValueError):
            migrate_text("old old", "old", "new")
        with self.assertRaises(ValueError):
            migrate_text("new new", "old", "new")

if __name__ == "__main__":
    unittest.main()

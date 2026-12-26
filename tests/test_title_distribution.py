"""The portable bundle is generated. Review its provenance before refreshing it."""
import hashlib
import json
from pathlib import Path
import unittest


class TitleDistribution(unittest.TestCase):
    def test_bundle_integrity(self):
        root = Path(__file__).resolve().parents[1] / 'references/chat-titles'
        files = json.loads((root / 'generated.json').read_text())
        self.assertEqual(set(files), {'guide.md', 'recent_emojis.py', 'voice_family.py',
                                      'test_voice_family.py', 'child-title.js', 'test-child-title.cjs'})
        for name, digest in files.items():
            with self.subTest(name=name):
                path = root / name
                self.assertFalse(path.is_symlink())
                self.assertEqual(digest, hashlib.sha256(path.read_bytes()).hexdigest())

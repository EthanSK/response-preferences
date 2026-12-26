# Generated from the chat title source. Do not edit this distribution.
"""Isolated tests. No Codex chats or real symbol histories are used."""
import concurrent.futures
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unicodedata
import unittest
from uuid import uuid4

from voice_family import (CHARACTERS, ZODIAC, ROTATION, SYMBOLS, TILE_COLOUR,
                          choose, family, observed_symbol)
from recent_emojis import MAX_ENTRIES


class VoiceFamilyTests(unittest.TestCase):
    def setUp(self):
        home = TemporaryDirectory()
        self.addCleanup(home.cleanup)
        self.home = Path(home.name)
        self.path = self.home / "state" / "voice-families.json"
        self.parent = str(uuid4())

    def invoke(self, *args, ok=True, script="voice_family.py"):
        run = subprocess.run([sys.executable, "-B", str(Path(__file__).with_name(script)), *args],
                             env=dict(os.environ, CODEX_HOME=str(self.home)),
                             text=True, capture_output=True)
        self.assertEqual(run.returncode == 0, ok, run.stderr)
        return run.stdout

    def render(self, role, *args):
        return json.loads(self.invoke(role, "--coordinator-id", self.parent, *args))

    def test_new_parent_siblings_and_resume(self):
        self.assertEqual(self.render("lookup"), {"symbol": ""})
        parent = self.render("coordinator")
        self.assertIn(parent["symbol"], CHARACTERS)
        before = self.path.read_bytes()
        title = parent["prefix"] + "Music" + parent["suffix"]
        self.assertEqual(title, "🗣️" + parent["symbol"] + " Voice | Music")
        for topic in ("🥁", "🎹", "🧑🏾‍💻", "🇬🇧", "🖨️"):
            child = self.render("child", "--topic", topic, "--parent-title", title)
            self.assertEqual(child["prefix"] + "Sound" + child["suffix"],
                             topic + "🗣️" + parent["symbol"] + " Sound (from voice)")
        self.assertEqual(self.render("coordinator", "--avoid", parent["symbol"]), parent)
        self.assertEqual(self.render("lookup")["symbol"], parent["symbol"])
        self.assertEqual(before, self.path.read_bytes())
        self.assertNotIn("Music", before.decode())

    def test_legacy_children_and_recovery(self):
        old = "🗣️ Voice | Music"
        self.assertEqual(family(self.path, self.parent, title=old),
                         family(self.path, self.parent, title=old))
        other = str(uuid4())
        self.assertEqual(family(self.path, other, title="🗣☯ Voice | Music"), "☯️")
        with self.assertRaises(ValueError):
            family(self.path, other, title="🗣️✦ Voice | Music")
        self.assertEqual(family(self.path, other, lookup=True), "☯️")

    def test_read_legacy_pictures_without_giving_them_to_new_families(self):
        self.render("coordinator", "--parent-title", "🗣️🦊 Voice | Weekend")
        for _ in range(len(ROTATION) + 1):
            self.assertIn(family(self.path, str(uuid4())), CHARACTERS)
        self.assertEqual(self.render("child", "--topic", "🪄")["prefix"], "🪄🗣️🦊 ")

    def test_character_ids_recover_and_rotate_even_without_selectors(self):
        self.assertEqual(len(CHARACTERS), 18)
        self.assertEqual(len(ZODIAC), 13)
        for tile in CHARACTERS:
            self.assertRegex(unicodedata.name(tile[0]),
                             r"^(SQUARED (CJK|KATAKANA)|CIRCLED IDEOGRAPH|MAHJONG TILE RED DRAGON)")
        for tile in ROTATION:
            self.assertEqual(observed_symbol("🗣" + tile.rstrip("️") + " Voice | Test"), tile)
        visible = "".join(CHARACTERS).replace("️", "")
        overflow = [family(self.path, str(uuid4()), avoid=visible) for _ in ZODIAC]
        self.assertEqual(set(overflow), set(ZODIAC))
        self.assertEqual(family(self.path, str(uuid4()), avoid=visible), overflow[0])

    def test_text_star_survives_new_allocations_and_child_creation(self):
        star = self.render("coordinator", "--parent-title", "🗣️✦ Voice | Dinner")
        self.assertEqual(star["symbol"], "✦")
        self.assertIn(family(self.path, str(uuid4())), CHARACTERS)
        child = self.render("child", "--topic", "🍽️", "--avoid", "✦")
        self.assertEqual(child["prefix"], "🍽️🗣️✦ ")

    def test_nearby_colours_from_every_start_including_wrap(self):
        n = len(CHARACTERS)
        for first in CHARACTERS:
            with self.subTest(first=first):
                rows = [{"symbol": first}]
                for _ in range(2 * n - 1):
                    rows.append({"symbol": choose(rows, "")})
                ids = [row["symbol"] for row in rows]
                self.assertEqual(set(ids[:n]), set(CHARACTERS))
                self.assertEqual(ids[:n], ids[n:])
                colours = [TILE_COLOUR[s] for s in ids]
                self.assertFalse(any(a == b for a, b in zip(colours, colours[1:])))
                # Count across the seam too. Seven reds and six oranges in 18
                # slots force some repeats with just one other colour between.
                self.assertLessEqual(sum(colours[i] == colours[i+2] for i in range(n)), 4)
                for i in range(n):
                    self.assertTrue(set(colours[i:i+4]) - {"red", "orange"})

    def test_visible_tiles_and_old_history_do_not_force_a_colour_repeat(self):
        # The oldest tile would repeat the most recent colour.
        rows = [{"symbol": s} for s in CHARACTERS if TILE_COLOUR[s] != "red"]
        rows = [{"symbol": "🈴"}] + rows + [{"symbol": "🈵"}]
        self.assertEqual(choose(rows, ""), rows[1]["symbol"])
        avoid = "".join(row["symbol"] for row in rows[1:-1])
        self.assertEqual(TILE_COLOUR[choose(rows, avoid)], "red")
        for first in CHARACTERS:
            for blocked in CHARACTERS:
                nxt = choose([{"symbol": first}], blocked.rstrip("️"))
                self.assertNotEqual(nxt, blocked)
                self.assertNotEqual(TILE_COLOUR[first], TILE_COLOUR[nxt])

    def test_rotation_avoids_visible_then_uses_last_allocation_order(self):
        self.assertEqual(len(SYMBOLS), len(set(s.rstrip("️") for s in SYMBOLS)))
        self.assertFalse(any(c.isdigit() for c in "".join(SYMBOLS)))
        # Start with a known tile so bypassing it still leaves two different colours.
        first = family(self.path, self.parent, title="🗣️🈳 Voice | Weekend")
        order = [first] + [family(self.path, str(uuid4())) for _ in CHARACTERS[1:]]
        self.assertEqual(set(order), set(CHARACTERS))
        self.assertEqual(family(self.path, self.parent), first)
        self.assertEqual(family(self.path, str(uuid4()), avoid=first), order[1])
        self.assertIn(family(self.path, str(uuid4()), avoid="".join(order)), ZODIAC)
        self.assertEqual(family(self.path, str(uuid4()), avoid="".join(SYMBOLS)), first)
        self.assertEqual(family(self.path, str(uuid4())), order[2])
        for _ in range(MAX_ENTRIES):
            family(self.path, str(uuid4()))
        self.assertEqual(family(self.path, self.parent, lookup=True), first)

    def test_one_available_emoji_beats_every_unused_reserve_symbol(self):
        only = family(self.path, self.parent)
        visible = "".join(s for s in CHARACTERS if s != only)
        self.assertEqual(family(self.path, str(uuid4()), avoid=visible), only)

    def test_concurrent_processes(self):
        keys = [str(uuid4()) for _ in range(8)] + [self.parent] * 6
        def reserve(key):
            return json.loads(self.invoke("coordinator", "--coordinator-id", key))["symbol"]
        with concurrent.futures.ThreadPoolExecutor(max_workers=7) as jobs:
            results = list(jobs.map(reserve, keys))
        self.assertEqual(len(set(results)), 9)
        self.assertEqual(len(set(results[-6:])), 1)
        self.assertEqual(len(json.loads(self.path.read_text())), 9)

    def test_wrong_roles_and_missing_identity_never_allocate(self):
        for args in (("ordinary",), ("notification",), ("approval",), ("child", "--topic", "🔔"),
                     ("child", "--topic", "🈷"), ("child", "--topic", "♌"),
                     ("child", "--topic", "🗣️"), ("child", "--topic", "🥁🗣️✦"),
                     ("child",), ("coordinator", "--topic", "🎸")):
            self.invoke(*args, "--coordinator-id", self.parent, ok=False)
        self.invoke("coordinator", "--coordinator-id", "Music", ok=False)
        self.assertFalse(self.path.exists())

    def test_damaged_state_is_preserved(self):
        self.path.parent.mkdir()
        self.path.write_text('[{"missing":"symbol"}]')
        with self.assertRaises(ValueError):
            family(self.path, self.parent)
        self.assertEqual(self.path.read_text(), '[{"missing":"symbol"}]')

    def test_subject_history_remains_separate(self):
        for _ in range(2):
            self.invoke("record", "--thread-id", str(self.parent), "--emoji", "🥁",
                        "--family", "music", script="recent_emojis.py")
        self.assertEqual(self.invoke("recent", script="recent_emojis.py"), "🥁\tmusic\n")
        self.assertFalse(self.path.exists())


if __name__ == "__main__":
    unittest.main()

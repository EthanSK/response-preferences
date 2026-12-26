# Generated from the chat title source. Do not edit this distribution.
"""Allocate one private Voice family symbol per coordinator. Never change chats."""
import argparse
import json
import random
import re
from pathlib import Path
from uuid import UUID

from recent_emojis import default_state_path, locked_entries, write_entries

# The “ID of the chat” is a character on a tile. The first icon owns the topic.
# Unicode emoji-test.txt, Japanese buttons plus the 中 tile. Keep emoji selectors.
# “Spread out the colors” even across the wrap. On Apple Color Emoji, break up
# the 13 red/orange tiles with the other five every three or four assignments.
# The order also minimises repeats two places apart. Keep this one palette.
TILE_COLOUR = {
    "🈳": "blue",  "🈴": "red",    "🈷️": "orange",
    "🈯": "green", "㊙️": "red",    "🈸": "orange",
    "🈁": "blue",  "🈵": "red",    "🉑": "orange", "🉐": "red",
    "🀄": "ivory", "🈹": "red",    "🈺": "orange", "㊗️": "red",
    "🈂️": "blue",  "🈶": "orange", "🈲": "red",    "🈚": "orange",
}
CHARACTERS = tuple(TILE_COLOUR)
ZODIAC = tuple("♌ ♊ ♒ ♐ ♉ ♎ ♓ ♏ ♈ ♋ ♑ ⛎ ♍".split())
ROTATION = CHARACTERS + ZODIAC
# Read old assignments and titles without ever allocating their IDs again.
OLD_PICTURES = tuple("🦊 🐸 🐼 🦄 🐷 🦋 🐝 🦇 🐢 🐬 🦀 🦩 🦜 🐧 🦉 🐨 🦔 🦕 🐠 🦓 🐰 🐥 🐊 🦒 🌵 🍄 🍁 🍀 🌸 🌴".split())
OLD_SYMBOLS = tuple("✦ ☯️ ❖ ☀️ ♞ ❄️ ✿ ☂️ ♫ ⚓️ ⚛️ ❧ ☕️ ✈️ ◈ ☘️ ✂️ ☾ ⚙️ ♜ ⚡️ ✺ ∞ ☁️ ⌘ ☄️ ⚖️ ☺️ ✪ ☎️ ⚜️".split())
SYMBOLS = ROTATION + OLD_PICTURES + OLD_SYMBOLS
VOICE = "🗣️"


def observed_symbol(title: str) -> str:
    """Only a verified coordinator title can restore a missing local assignment."""
    match = re.match(r"^🗣\ufe0f?(\S*) Voice \| ", title)
    if not match or not match[1]:
        return ""
    symbol = match[1]
    for item in SYMBOLS:
        if item.rstrip("\ufe0f") == symbol.rstrip("\ufe0f"):
            return item
    raise ValueError("Unrecognized Voice prefix. Preserve the manual title.")


def choose(entries: list[dict[str, str]], avoid: str) -> str:
    # The ledger itself is allocation order. No separate cursor or recency cache.
    last = {row["symbol"]: i for i, row in enumerate(entries)}

    def free(pool):
        return [s for s in pool if s.rstrip("\ufe0f") not in avoid]

    available = free(CHARACTERS) or free(ZODIAC) or CHARACTERS
    previous = entries[-1]["symbol"] if entries else None
    if previous in TILE_COLOUR and available[0] in TILE_COLOUR:
        # Visible IDs and older assignments can interrupt the normal sequence.
        # Change colour whenever possible. Within that choice use unused IDs,
        # then the oldest, breaking ties in palette order from the last tile.
        start = CHARACTERS.index(previous) + 1
        ring = CHARACTERS[start:] + CHARACTERS[:start]
        different = [s for s in ring if s in available and TILE_COLOUR[s] != TILE_COLOUR[previous]]
        return min(different or available, key=lambda s: last.get(s, -1))

    # Random starting point or the single-colour zodiac reserve.
    unused = [s for s in available if s not in last]
    return random.choice(unused) if unused else min(available, key=last.__getitem__)


def family(path: Path, coordinator_id: str, *, lookup: bool = False,
           title: str = "", avoid: str = "") -> str:
    key = str(UUID(coordinator_id))
    with locked_entries(path, write=not lookup) as rows:
        known = {}
        for row in rows:
            parent = row.get("coordinator", "")
            if (not isinstance(parent, str) or str(UUID(parent)) != parent or
                    parent in known or row.get("symbol") not in SYMBOLS):
                raise ValueError("Invalid Voice family history. Preserve it for review.")
            known[parent] = row["symbol"]
        if lookup:
            return known.get(key, "")
        observed = observed_symbol(title)
        if key in known:
            if observed and observed != known[key]:
                raise ValueError("Title and saved symbol differ. Preserve the manual title.")
            return known[key]
        symbol = observed or choose(rows, avoid)
        rows.append({"coordinator": key, "symbol": symbol})
        write_entries(path, rows)
        return symbol


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("role", choices=("lookup", "coordinator", "child"))
    parser.add_argument("--coordinator-id", required=True)
    parser.add_argument("--parent-title", default="")
    parser.add_argument("--topic", default="", help="One subject emoji for a new regular child")
    parser.add_argument("--avoid", default="", help="Symbols of other visible Voice families")
    args = parser.parse_args()
    if args.role == "child":
        # Reject pasted whole prefixes while keeping joined icons, modifiers and flags intact.
        unit = r"[^\s\w🔔🗣\ufe0f\u200d]\ufe0f?[🏻-🏿]?"
        if not re.fullmatch(rf"[🇦-🇿]{{2}}|{unit}(?:\u200d{unit})*", args.topic):
            parser.error("Supply a regular child's topic emoji only.")
        if any(args.topic.rstrip("\ufe0f") == s.rstrip("\ufe0f") for s in ROTATION):
            parser.error("That symbol is a Voice ID. Choose the subject emoji instead.")
    elif args.topic:
        parser.error("Only a child takes a topic emoji.")
    try:
        symbol = family(default_state_path().with_name("voice-families.json"),
                        args.coordinator_id, lookup=args.role == "lookup",
                        title=args.parent_title, avoid=args.avoid)
    except (ValueError, OSError) as error:
        parser.error(str(error))
    result = {"symbol": symbol}
    if args.role == "coordinator":
        result.update(prefix=f"{VOICE}{symbol} Voice | ", suffix="")
    elif args.role == "child":
        result.update(prefix=f"{args.topic}{VOICE}{symbol} ", suffix=" (from voice)")
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()

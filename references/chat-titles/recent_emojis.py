#!/usr/bin/env python3
# Generated from the chat title source. Do not edit this distribution.
"""Keep a small private history of emoji prefixes chosen for Codex task titles."""

import argparse
import fcntl
import json
import os
import tempfile
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator


MAX_ENTRIES = 40
DEFAULT_RECENT = 12


def default_state_path() -> Path:
    codex_home = Path(os.environ.get("CODEX_HOME", Path.home() / ".codex"))
    return codex_home / "state" / "unique-chat-emoji.json"


def read_entries(path: Path) -> list[dict[str, str]]:
    if not path.exists():
        return []
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, list) or not all(isinstance(item, dict) for item in data):
        raise ValueError(f"Invalid emoji history: {path}")
    return data


def write_entries(path: Path, entries: list[dict[str, str]]) -> None:
    with tempfile.NamedTemporaryFile(
        "w", encoding="utf-8", dir=path.parent, prefix=".unique-chat-emoji-", delete=False
    ) as output:
        json.dump(entries, output, ensure_ascii=False, indent=2)
        output.write("\n")
        temporary = Path(output.name)
    try:
        temporary.chmod(0o600)
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


@contextmanager
def locked_entries(path: Path, *, write: bool) -> Iterator[list[dict[str, str]]]:
    """Lock a stable sibling file while the JSON itself is atomically replaced."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.with_suffix(path.suffix + ".lock").open("a+") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX if write else fcntl.LOCK_SH)
        yield read_entries(path)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--state-file", type=Path, default=default_state_path())
    subcommands = parser.add_subparsers(dest="command", required=True)
    recent = subcommands.add_parser("recent", help="show recent choices")
    recent.add_argument("--limit", type=int, default=DEFAULT_RECENT)
    record = subcommands.add_parser("record", help="record a confirmed title choice")
    record.add_argument("--thread-id", required=True)
    record.add_argument("--emoji", required=True)
    record.add_argument("--family", required=True)
    args = parser.parse_args()

    path: Path = args.state_file.expanduser()
    with locked_entries(path, write=args.command == "record") as entries:
        if args.command == "recent":
            if args.limit < 0:
                parser.error("--limit must be nonnegative")
            for item in reversed(entries[-args.limit:]) if args.limit else []:
                print(f"{item['emoji']}\t{item['family']}")
            return

        emoji = args.emoji.strip()
        family = args.family.strip().lower()
        thread_id = args.thread_id.strip()
        if not emoji or not family or not thread_id:
            parser.error("thread ID, emoji and family must be nonempty")
        choice = {"threadId": thread_id, "emoji": emoji, "family": family}
        previous_for_task = next(
            (item for item in reversed(entries) if item.get("threadId") == thread_id), None
        )
        if previous_for_task == choice:
            return
        entries.append(choice)
        write_entries(path, entries[-MAX_ENTRIES:])


if __name__ == "__main__":
    main()

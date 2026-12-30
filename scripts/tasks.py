#!/usr/bin/env python3
"""One private checklist per Codex conversation, linked from chat."""
import argparse
from collections import defaultdict
from datetime import datetime, timezone
import fcntl
import json
import os
from pathlib import Path
import re
import sys
import tempfile
from uuid import UUID

ROOT = Path(__file__).resolve().parent.parent
STATES = ('open', 'working', 'partial', 'pending', 'blocked', 'unverified',
          'done', 'superseded', 'cancelled')


def current_turn(home, thread):
    # Never accept a name supplied in the checklist, or reuse an earlier model.
    paths = list((home / 'sessions').glob(f'*/*/*/rollout-*-{thread}.jsonl'))
    if len(paths) != 1:
        return None, None
    context = {}
    with paths[0].open() as log:
        for line in log:
            if any(tag in line[:180] for tag in ('"turn_context"', '"task_started"')):
                row = json.loads(line)
                if row['type'] == 'event_msg' and row['payload'].get('type') == 'task_started':
                    if row['payload'].get('turn_id') != context.get('turn_id'):
                        context = {}
                if row['type'] == 'turn_context':
                    context = row['payload']
    model = context.get('model', '')
    turn = context.get('turn_id')
    if not turn or not isinstance(model, str) or not re.fullmatch(r'gpt-[0-9]+(?:\.[0-9]+)*(?:-[a-z0-9]+)*', model):
        return turn, None
    name, *suffix = model[4:].split('-')
    return turn, ' '.join(['GPT-' + name, *(part.capitalize() for part in suffix)])


def update(events, changes, turn, model):
    # Each row is a deliberate self-assessment. Ten means full good-faith
    # effort. It never turns a pending check into a success.
    latest = {row['id']: row for row in events}
    seen = set()
    for change in changes:
        if not isinstance(change, list) or len(change) not in (4, 5):
            raise ValueError('Expected [id, state, effort, evidence or next step, optional title]')
        key, state, effort, note = change[:4]
        if not isinstance(key, str) or not re.fullmatch('[a-z0-9-]{1,40}', key) or key in seen:
            raise ValueError('Give each update a different stable ID')
        seen.add(key)
        prior = latest.get(key, {})
        title = change[4] if len(change) == 5 else prior.get('title')
        for value, limit in ((title, 160), (note, 500)):
            if not isinstance(value, str) or not value.strip() or len(value) > limit or not value.isprintable():
                raise ValueError('Use a short title and a single line of evidence or next steps')
        if state not in STATES or type(effort) is not int or not 0 <= effort <= 10:
            raise ValueError('Invalid state or effort')
        if state == 'done' and (not model or not turn or not effort):
            raise ValueError('Completion needs this turn’s verified model and actual effort. Use unverified if unsure.')
        row = dict(id=key, title=title, state=state, effort=effort, note=note, model=model, turn=turn)
        if any(prior.get(k) != v for k, v in row.items()):
            events.append(dict(row, at=datetime.now(timezone.utc).isoformat(timespec='seconds')))
    return events


def atomic(path, data):
    with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=path.parent, delete=False) as file:
        file.write(data)
    os.replace(file.name, path)


def summary(rows):
    counts = {key: sum(r['state'] == key for r in rows) for key in STATES}
    retired = counts['superseded'] + counts['cancelled']
    active = len(rows) - retired
    parts = ['Tasks', f"{counts['done']} of {active} done"]
    if counts['blocked']:
        parts.append(f"{counts['blocked']} blocked")
    elif active > counts['done']:
        parts.append(f"{active - counts['done']} remaining")
    if retired and not active:
        return f'Tasks · {retired} replaced or cancelled'
    return ' · '.join(parts)


def stamp(row):
    if row['state'] == 'done':
        return f"👍 ✅ I, {row['model']}, hereby certify that I completed this task to the best of my abilities."
    return ''


def history(events):
    groups = defaultdict(list)
    for event in events:
        groups[event['id']].append(event)
    return list(groups.values())


def label(row):
    return f"{row['state'].capitalize()} · {row['effort']} out of 10 effort"


def previous(rows):
    return [f"{r['at']} · {r['title']} · {label(r)} · {r['note']} · {r['model'] or 'Model unverified'}"
            for r in reversed(rows[:-1])]


def markdown(groups):
    # Render supplied text literally, including Markdown links and local paths.
    def quote(value):
        return ''.join(('\\' if c in r'\`*_{}[]<>()#+-.!|~$&' else '') + c for c in value)
    lines = ['# ' + summary([g[-1] for g in groups]), 'Latest update · Self-rated effort · Times in UTC']
    for group in groups:
        row = group[-1]
        lines.extend(['## ' + quote(row['title']), '**' + label(row) + '** · ' + row['at'],
                      quote(row['note'])])
        if stamp(row):
            lines.append(stamp(row))
        lines.extend('> ' + quote(line) for line in previous(group))
    return '\n\n'.join(lines) + '\n'


def reply_link(rows, url, model_line=None):
    # The answer may come from a different model than the last task certificate.
    if model_line is not None and (not re.fullmatch(r'Model: [^\r\n]+', model_line)
                                   or not model_line[7:].strip()):
        raise ValueError('Supply the verified model line for this reply.')
    prefix = f'{model_line} · ' if model_line else ''
    return f'{prefix}[{summary(rows)}]({url})'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--update', action='store_true', help='Read a JSON array of changes on stdin')
    parser.add_argument('--link', action='store_true', help='Print a verified Markdown link to the current list')
    parser.add_argument('--model-line', help='Put the verified model, effort and speed before the link')
    args = parser.parse_args()
    if args.model_line is not None and not args.link:
        parser.error('Use --model-line with --link')
    thread = str(UUID(os.environ['CODEX_THREAD_ID']))
    home = Path(os.environ.get('CODEX_HOME', Path.home() / '.codex'))
    folder = home / 'state' / 'response-tasks' / thread
    folder.mkdir(parents=True, exist_ok=True, mode=0o700)
    ledger = folder / 'history.json'
    view = folder / 'Tasks.md'
    with (folder / '.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        events = json.loads(ledger.read_text()) if ledger.exists() else []
        if args.update:
            changes = json.load(sys.stdin)
            if not isinstance(changes, list) or not changes:
                raise ValueError('Supply a nonempty list of updates')
            update(events, changes, *current_turn(home, thread))
            atomic(ledger, json.dumps(events, ensure_ascii=False, indent=2))
        if not events:
            print('No tasks in this chat.')
            return
        groups = history(events)
        atomic(view, markdown(groups))
        print(summary([g[-1] for g in groups]))
        for g in groups:
            print(g[-1]['id'], label(g[-1]), g[-1]['title'])
        if args.link:
            import runpy
            from urllib.request import urlopen
            viewer = runpy.run_path(str(ROOT / 'scripts/live-viewer.py'))
            url = viewer['open_viewer'](view)
            with urlopen(url, timeout=4) as page, urlopen(url.replace('index.html', 'api/document'), timeout=4) as doc:
                document = json.load(doc)
                if (page.status != 200 or document['source'] != view.read_text()
                        or Path(document['path']).resolve() != view.resolve()):
                    raise ValueError('Viewer content does not match the current list')
            print(url)
            print(reply_link([g[-1] for g in groups], url, args.model_line))


if __name__ == '__main__':
    main()

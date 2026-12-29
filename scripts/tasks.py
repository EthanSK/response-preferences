#!/usr/bin/env python3
"""One private history per Codex conversation, with two derived views."""
import argparse
from collections import defaultdict
from datetime import datetime, timezone
import fcntl
import html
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


def fragment(groups, model_line='Model: unverified'):
    # The answer can come from a different model than the last task certificate.
    if not re.fullmatch(r'Model: [^\r\n]+', model_line) or not model_line[7:].strip():
        raise ValueError('Supply the verified model line for this reply.')
    # Keep one full-width summary. Earlier evidence stays behind each row,
    # so a user checking every second or third message can see the changes.
    items = []
    for group in groups:
        row = group[-1]
        state, effort = label(row).split(' · ')
        tone = {'done': 'green', 'blocked': 'orange', 'unverified': 'orange',
                'pending': 'yellow', 'working': 'yellow'}.get(row['state'], 'foreground')
        item = (f'<article><header><strong>{html.escape(row["title"])}</strong>'
                f'<span class="text-small"><span class="state" style="--tone:var(--{tone})">{state}</span>'
                f' · <span class="effort">{effort}</span></span></header>'
                f'<p>{html.escape(row["note"])}</p>')
        if stamp(row):
            item += f'<small>{html.escape(stamp(row))}</small>'
        if len(group) > 1:
            changes = ''.join(f'<li>{html.escape(line)}</li>' for line in previous(group))
            item += (f'<details id="history-{html.escape(row["id"])}" class="text-small">'
                     f'<summary class="cursor-interaction">Earlier updates ({len(group)-1})</summary>'
                     f'<ol>{changes}</ol></details>')
        items.append(item + '</article>')
    template = (ROOT / 'assets/tasks.html').read_text()
    active = [g[-1] for g in groups if g[-1]['state'] not in ('cancelled', 'superseded')]
    done = sum(row['state'] == 'done' for row in active)
    percent = str(round(100 * done / max(1, len(active)), 2))
    counts = summary([g[-1] for g in groups]).split(' · ', 1)[1].replace(' remaining',' left')
    template = template.replace('{{percent}}', percent)
    updated = max(g[-1]['at'] for g in groups)[:19].replace('T', ' ')
    return (template.replace('{{counts}}', counts).replace('{{at}}', updated)
            .replace('{{model}}', html.escape(model_line)).replace('{{items}}', ''.join(items)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--update', action='store_true', help='Read a JSON array of changes on stdin')
    parser.add_argument('--inline', type=Path, help='Write a new final reply fragment in the current visualization directory')
    parser.add_argument('--model-line', help='Verified plain-text Model: line for this answer')
    parser.add_argument('--link', action='store_true', help='Open the current projection in the local viewer')
    args = parser.parse_args()
    if bool(args.inline) != bool(args.model_line):
        parser.error('Use --inline and --model-line together')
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
        if args.inline:
            target = args.inline
            if target.parent.resolve().name != thread or not re.fullmatch(r'[a-z0-9-]+\.html', target.name):
                raise ValueError('Use the current thread’s visualization folder and a lowercase HTML filename')
            content = fragment(groups, args.model_line)
            if len(content.encode()) >= 1_000_000:
                raise ValueError('Use the local viewer for this large history')
            with target.open('x', encoding='utf-8') as output:
                output.write(content)
            print(target)
        if args.link:
            import runpy
            from urllib.request import urlopen
            viewer = runpy.run_path(str(ROOT / 'scripts/live-viewer.py'))
            url = viewer['open_viewer'](view)
            with urlopen(url, timeout=4) as page, urlopen(url.replace('index.html', 'api/document'), timeout=4) as doc:
                if page.status != 200 or json.load(doc)['source'] != view.read_text():
                    raise ValueError('Viewer content does not match the current list')
            print(url)


if __name__ == '__main__':
    main()

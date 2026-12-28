#!/usr/bin/env python3
"""One loopback viewer; registered files remain the only document source."""
import argparse
from contextlib import contextmanager
import hashlib
from http.client import HTTPException
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import importlib.util
import json
import os
from pathlib import Path
import plistlib
import secrets
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from urllib.parse import parse_qs, unquote, urlencode, urlparse
from urllib.error import URLError
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent.parent
STATE = Path(os.environ.get('CODEX_HOME', Path.home() / '.codex')) / 'state/live-viewer'
PORT = 59343
LIMIT = 5 * 1024 * 1024
LABEL = 'com.ethansk.codex-live-viewer'
spec = importlib.util.spec_from_file_location('snapshot_export', ROOT / 'scripts/create-viewer.py')
export = importlib.util.module_from_spec(spec)
spec.loader.exec_module(export)
prompt_spec = importlib.util.spec_from_file_location('agent_flow_prompt', ROOT / 'scripts/agent_flow_prompt.py')
agent_flow_prompt = importlib.util.module_from_spec(prompt_spec)
prompt_spec.loader.exec_module(agent_flow_prompt)


def revision(raw):
    return hashlib.sha256(raw).hexdigest()


def read_text(path):
    raw = export.read_bounded(path, LIMIT, 'This file is larger than 5 MB.')
    if b'\0' in raw:
        raise ValueError('Only UTF-8 text files up to 5 MB are supported.')
    return raw, raw.decode('utf-8')


def atomic_json(path, data):
    fd, tmp = tempfile.mkstemp(dir=path.parent)
    try:
        with os.fdopen(fd, 'w') as out:
            json.dump(data, out); out.flush(); os.fsync(out.fileno())
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp): os.unlink(tmp)


@contextmanager
def state_lock(state, lock_name='registry.lock'):
    state.mkdir(parents=True, exist_ok=True, mode=0o700)
    # Registration is CLI-only. No web endpoint can grant access to another path.
    with (state / lock_name).open('a') as lock:
        import fcntl
        fcntl.flock(lock, fcntl.LOCK_EX)
        yield


def registry(state):
    path = state / 'files.json'
    return json.loads(path.read_text()) if path.exists() else {}


def register(source, state=STATE):
    source = Path(source).expanduser().resolve(strict=True)
    read_text(source)
    with state_lock(state):
        files = registry(state)
        by_path = {v['path']: k for k, v in files.items()}
        def add(path):
            key = by_path.get(str(path)) or secrets.token_urlsafe(32)
            by_path[str(path)] = key
            files.setdefault(key, {'path': str(path), 'links': {}})
            return key
        key = add(source)
        # Resolve only references present at explicit CLI registration. Later web
        # requests/source edits cannot expand this allowlist to arbitrary disk paths.
        links = {}
        for href in export.destinations(read_text(source)[1]):
            parsed = urlparse(href)
            if parsed.scheme not in ('', 'file') or parsed.netloc or href.startswith('#'):
                continue
            candidate = Path(unquote(parsed.path)).expanduser()
            if not candidate.is_absolute(): candidate = source.parent / candidate
            candidate = candidate.resolve()
            if candidate.is_file():
                links[href] = add(candidate)
        files[key]['links'] = links
        atomic_json(state / 'files.json', files)
    return key


class ViewerServer(ThreadingHTTPServer):
    daemon_threads = True
    def __init__(self, address, state=STATE):
        self.state = Path(state)
        self.write_lock = threading.Lock()
        self.started_revision = revision(Path(__file__).read_bytes())
        super().__init__(address, Handler)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args): pass  # Never log capability URLs or file contents.

    def send(self, code, value=b'', content_type='application/json', **headers):
        if not isinstance(value, bytes): value = json.dumps(value).encode()
        self.send_response(code)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(value)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('X-Content-Type-Options', 'nosniff')
        for key, val in headers.items(): self.send_header(key, val)
        self.end_headers(); self.wfile.write(value)

    def context(self, write=False):
        expected = '127.0.0.1:' + str(self.server.server_port)
        if self.headers.get('Host') != expected:
            raise PermissionError('Invalid host.')
        if self.headers.get('Origin') not in (None, 'http://' + expected):
            raise PermissionError('Invalid origin.')
        parsed = urlparse(self.path)
        query = parse_qs(parsed.query)
        prompts = query.get('prompt', [])
        if prompts and (len(prompts) != 1 or 'doc' in query):
            raise PermissionError('Invalid prompt request.')
        key = prompts[0] if prompts else query.get('doc', [''])[0]
        if write and self.headers.get('X-Viewer-Document') != key:
            raise PermissionError('Invalid viewer request.')
        return parsed.path, query, key

    def document(self, key, prompt=False, registered_files=None):
        if prompt:
            return {'links': {}}, agent_flow_prompt.archive_path(key)
        files = registry(self.server.state) if registered_files is None else registered_files
        doc = files.get(key)
        if not doc: raise PermissionError('File access is not registered.')
        path = Path(doc['path'])
        # Registration pins the resolved path; do not follow a later symlink swap.
        if path.resolve() != path or not path.is_file():
            raise FileNotFoundError('Original file is no longer available.')
        return doc, path

    def do_GET(self):
        try:
            route, query, key = self.context()
            if route == '/health':
                return self.send(200, {'service': LABEL, 'root': str(ROOT), 'revision': self.server.started_revision})
            if route in ('/', '/index.html'):
                nonce = secrets.token_urlsafe(24)
                # One app shell, no document bytes or stale fallback embedded in it.
                page = (ROOT / 'assets/viewer.html').read_text().replace('__TITLE__', 'Live file viewer').replace('__NONCE__', nonce).replace('__DOCUMENT__', json.dumps({'source': '', 'live': True}))
                page = page.replace("connect-src 'none'", "connect-src 'self'").replace('img-src data:', "img-src data: 'self'")
                return self.send(200, page.encode(), 'text/html; charset=utf-8')
            is_prompt = 'prompt' in query
            # Resolve a document and all its links from one snapshot: reparsing the
            # shared index per link delayed large skills. Found and fixed by GPT-6.1 Sol.
            registered_files = {} if is_prompt else registry(self.server.state)
            doc, path = self.document(key, is_prompt, registered_files)
            if route == '/api/document':
                raw, text = read_text(path)
                tag = revision(raw)
                if self.headers.get('If-None-Match') == '"' + tag + '"': return self.send(304)
                images, links = {}, {}
                for href, linked_key in doc['links'].items():
                    linked = registered_files.get(linked_key)
                    if not linked: continue
                    suffix = Path(linked['path']).suffix.lower()
                    if suffix in export.MIMES:
                        # Evidence pictures can be embedded or opened through a normal Markdown link.
                        # Found and fixed by GPT-6.1 Sol.
                        images[href] = links[href] = '/api/resource?' + urlencode({'doc': linked_key})
                    else:
                        fragment = urlparse(href).fragment
                        links[href] = '/index.html?' + urlencode({'doc': linked_key}) + ('#' + fragment if fragment else '')
                result = {'name': path.name, 'path': str(path), 'source': text, 'revision': tag,
                          'images': images, 'links': links, 'appearance': export.codex_appearance()}
                if is_prompt:
                    result['prompt'] = agent_flow_prompt.timeline(text)
                return self.send(200, result)
            if route == '/api/prompt-image' and is_prompt:
                events = agent_flow_prompt.timeline(read_text(path)[1])['events']
                index = int(query.get('event', ['-1'])[0])
                if not 0 <= index < len(events) or events[index]['kind'] not in agent_flow_prompt.IMAGES:
                    return self.send(404, {'error': 'Screenshot unavailable.'})
                image = Path(events[index]['attributes'].get('path', ''))
                mime = {'.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg'}.get(image.suffix.lower())
                if not mime or not image.is_absolute() or image.is_symlink() or not image.is_file():
                    return self.send(404, {'error': 'Screenshot unavailable.'})
                raw = export.read_bounded(image, 20 * 1024 * 1024, 'Screenshot is too large.')
                return self.send(200, raw, mime)
            if route == '/api/resource' and path.suffix.lower() in export.MIMES:
                return self.send(200, export.read_bounded(path, 20 * 1024 * 1024, 'Image is too large.'), export.MIMES[path.suffix.lower()])
            self.send(404, {'error': 'Not found.'})
        except PermissionError as error: self.send(403, {'error': str(error)})
        except (OSError, UnicodeError, ValueError) as error: self.send(400, {'error': str(error)})

    def do_POST(self):
        try:
            route, query, key = self.context(write=True)
            is_prompt = 'prompt' in query
            if route == '/api/reveal':
                _, path = self.document(key, is_prompt)
                if sys.platform != 'darwin':
                    return self.send(501, {'error': 'Finder is available on macOS.'})
                subprocess.run(['/usr/bin/open', '-R', str(path)], check=True, timeout=5)
                return self.send(200, {})
            if route != '/api/document' or is_prompt: return self.send(404, {'error': 'Not found.'})
            _, path = self.document(key)
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= LIMIT * 6 + 1024: raise ValueError('Invalid save size.')
            payload = json.loads(self.rfile.read(length))
            if not isinstance(payload, dict) or not isinstance(payload.get('source'), str): raise ValueError('Invalid text file.')
            raw = payload['source'].encode('utf-8')
            if len(raw) > LIMIT or b'\0' in raw: raise ValueError('Invalid text file.')
            with self.server.write_lock:
                before = path.stat()
                if revision(read_text(path)[0]) != payload.get('revision'):
                    return self.send(409, {'error': 'This file changed somewhere else. Download your edits, then reload the file.'})
                fd, tmp = tempfile.mkstemp(dir=path.parent, prefix='.' + path.name + '.')
                try:
                    with os.fdopen(fd, 'wb') as out:
                        out.write(raw); out.flush(); os.fsync(out.fileno())
                    shutil.copystat(path, tmp)
                    # Check again immediately before replacement. This rejects
                    # external edits observed during the write; editors that ignore
                    # file locks still have the filesystem's small rename race.
                    current = path.stat()
                    if (before.st_ino, before.st_mtime_ns, before.st_size) != (current.st_ino, current.st_mtime_ns, current.st_size) or revision(read_text(path)[0]) != payload.get('revision'):
                        return self.send(409, {'error': 'This file changed somewhere else. Your edits have not been saved.'})
                    self.document(key)
                    os.replace(tmp, path)
                finally:
                    if os.path.exists(tmp): os.unlink(tmp)
            self.send(200, {'revision': revision(raw)})
        except PermissionError as error: self.send(403, {'error': str(error)})
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
            self.send(500, {'error': 'Could not reveal the file in Finder.'})
        except (OSError, UnicodeError, ValueError, KeyError, TypeError) as error: self.send(400, {'error': str(error)})


def health(timeout=1):
    try:
        with urlopen('http://127.0.0.1:%d/health' % PORT, timeout=timeout) as response:
            return json.load(response)
    except URLError as error:
        if isinstance(error.reason, ConnectionRefusedError): return None
        raise
    except ConnectionRefusedError: return None


def viewer_plist():
    return Path.home() / 'Library/LaunchAgents' / (LABEL + '.plist')


def start_macos_viewer(command):
    # Agent Flow waits for this HTTP response before its viewer can even run
    # the file-read timeout. This serves interactive opens, not batch work.
    plist = viewer_plist()
    plist.parent.mkdir(exist_ok=True, parents=True)
    config = {'Label': LABEL, 'ProgramArguments': command, 'RunAtLoad': True, 'KeepAlive': True,
              'ProcessType': 'Interactive', 'EnvironmentVariables': {'CODEX_HOME': str(STATE.parent.parent)},
              'StandardOutPath': '/dev/null', 'StandardErrorPath': '/dev/null'}
    domain = 'gui/' + str(os.getuid())
    job = domain + '/' + LABEL
    loaded = subprocess.run(['launchctl', 'print', job], stdout=subprocess.DEVNULL,
                            stderr=subprocess.DEVNULL).returncode == 0
    previous = plist.read_bytes() if plist.exists() else None
    old = plistlib.loads(previous) if previous else {}
    if (loaded or previous) and (old.get('Label') != LABEL or old.get('ProgramArguments', [])[1:] != command[1:]):
        raise RuntimeError('Existing LaunchAgent does not match this viewer.')
    if loaded and old == config:
        subprocess.run(['launchctl', 'kickstart', '-k', job], check=True, stdout=subprocess.DEVNULL)
        return

    # kickstart reuses the loaded job settings. Reload the definition on an
    # upgrade and keep the prior installation recoverable if launchd refuses it.
    def install(contents):
        fd, tmp = tempfile.mkstemp(dir=plist.parent)
        try:
            with os.fdopen(fd, 'wb') as out:
                out.write(contents)
            os.replace(tmp, plist)
        finally:
            if os.path.exists(tmp): os.unlink(tmp)

    install(plistlib.dumps(config))
    removed = False
    try:
        if loaded:
            # A plain bootout returns before removal. An immediate bootstrap
            # can then fail with EIO even for a valid plist.
            subprocess.run(['launchctl', 'bootout', '--wait', job], check=True,
                           stdout=subprocess.DEVNULL, timeout=20)
            removed = True
        subprocess.run(['launchctl', 'bootstrap', domain, str(plist)], check=True, stdout=subprocess.DEVNULL)
    except (OSError, subprocess.SubprocessError) as error:
        if previous:
            install(previous)
            if removed or isinstance(error, subprocess.TimeoutExpired):
                subprocess.run(['launchctl', 'bootstrap', domain, str(plist)], check=True, stdout=subprocess.DEVNULL)
        raise


def ensure_server():
    # A slow response is not proof of a dead service. Serialize startup so concurrent
    # links cannot kill each other's server. Found by GPT-6.1 Sol and Claude Opus 5.5;
    # fixed by GPT-6.1 Sol after the Opus timing consultation.
    with state_lock(STATE, 'server.lock'):
        expected = revision(Path(__file__).read_bytes())
        try:
            running = health()
        except (OSError, ValueError, HTTPException):
            try: running = health(timeout=5)
            except (OSError, ValueError, HTTPException) as error:
                raise RuntimeError('Could not check the viewer. The existing service was left running.') from error
        if running:
            if running.get('service') != LABEL or running.get('root') != str(ROOT):
                raise RuntimeError('Viewer port is owned by another service.')
            if running.get('revision') == expected:
                # A login can start new Python code using the previous launch settings.
                if sys.platform != 'darwin' or not viewer_plist().exists(): return
                if plistlib.loads(viewer_plist().read_bytes()).get('ProcessType') != 'Background': return
        interpreter = sys.executable
        # A user LaunchAgent has no interactive shell/pyenv setup. Prefer a stable
        # Homebrew entrypoint only when it is this exact tested interpreter.
        for candidate in ('/opt/homebrew/bin/python3', '/usr/local/bin/python3'):
            if Path(candidate).exists() and os.path.samefile(candidate, sys.executable):
                interpreter = candidate; break
        command = [interpreter, str(Path(__file__).resolve()), '--serve']
        if sys.platform == 'darwin':
            start_macos_viewer(command)
        else:
            if running: raise RuntimeError('Restart the existing viewer service after updating it.')
            subprocess.Popen(command, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
        deadline = time.monotonic() + 20
        while time.monotonic() < deadline:
            try: running = health(timeout=min(3, max(.1, deadline - time.monotonic())))
            except (OSError, ValueError, HTTPException): running = None
            if running and running.get('service') == LABEL and running.get('root') == str(ROOT) and running.get('revision') == expected: return
            remaining = deadline - time.monotonic()
            if remaining > 0: time.sleep(min(.1, remaining))
        raise RuntimeError('Live viewer did not start.')


def open_viewer(source, line=None, end_line=None):
    source = Path(source).expanduser().resolve(strict=True)
    _, text = read_text(source)
    if line is not None and not 1 <= line <= len(text.splitlines()) + 1: raise ValueError('Line is outside this file.')
    if end_line is not None and (line is None or not line <= end_line <= len(text.splitlines()) + 1): raise ValueError('End line must be within the file and at or after the start line.')
    key = register(source)
    ensure_server()
    fragment = '#L' + str(line) if line is not None else ''
    if end_line is not None: fragment += '-L' + str(end_line)
    return 'http://127.0.0.1:%d/index.html?' % PORT + urlencode({'doc': key}) + fragment


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', nargs='?')
    parser.add_argument('--line', type=int)
    parser.add_argument('--end-line', type=int)
    parser.add_argument('--serve', action='store_true')
    args = parser.parse_args()
    if args.serve: ViewerServer(('127.0.0.1', PORT)).serve_forever()
    elif args.source: print(open_viewer(args.source, args.line, args.end_line))
    else: parser.error('Choose a source file.')

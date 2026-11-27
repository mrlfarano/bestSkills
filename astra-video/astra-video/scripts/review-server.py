"""Local-only direction review: serves report.html and collects per-shot comments.

    python3 review-server.py --root <review dir> [--port 4318] [--self-test]

The review dir holds direction.json (the plan) and report.html (the plan as a page).
Comments append to comments.jsonl in that dir, one JSON object per line, each stamped with
the direction version and a hash of the exact plan the commenter was looking at. A comment
written against a stale plan is refused with 409, so notes never silently attach to a
version the user never saw.

Valid comment scopes are 'general', 'style', 'music', 'references' and every shot id in
direction.json. Kinds are 'comment', 'change' and 'approve'; an 'approve' must be scoped to
'general' and carry confirm: true.
"""
import argparse
import hashlib
import json
import mimetypes
import os
from pathlib import Path
import secrets
import threading
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

KINDS = {'comment', 'change', 'approve'}
BASE_SCOPES = {'general', 'style', 'music', 'references'}


class ReviewServer(ThreadingHTTPServer):
    def __init__(self, address, root):
        self.root = root
        self.token = secrets.token_urlsafe(32)
        self.write_lock = threading.Lock()
        super().__init__(address, Handler)

    def direction(self):
        return json.loads((self.root / 'direction.json').read_text())

    def scopes(self):
        try:
            shots = self.direction().get('shots', [])
        except (OSError, ValueError):
            shots = []
        return BASE_SCOPES | {str(shot.get('id')) for shot in shots if isinstance(shot, dict)}

    def version(self):
        return hashlib.sha256((self.root / 'direction.json').read_bytes() + (self.root / 'report.html').read_bytes()).hexdigest()

    def comments(self):
        path = self.root / 'comments.jsonl'
        if not path.exists():
            return []
        return [json.loads(line) for line in path.read_text().splitlines() if line.strip()]


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def trusted_host(self):
        return self.headers.get('Host') in {f'localhost:{self.server.server_port}', f'127.0.0.1:{self.server.server_port}'}

    def reply(self, status, value):
        data = json.dumps(value, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if not self.trusted_host():
            return self.reply(403, {'error': 'Local review hosts only.'})
        path = urlsplit(self.path).path
        if path == '/api/review':
            with self.server.write_lock:
                return self.reply(200, {'hash': self.server.version(), 'token': self.server.token,
                                        'scopes': sorted(self.server.scopes()), 'comments': self.server.comments()})
        relative = unquote(path).lstrip('/') or 'report.html'
        target = (self.server.root / relative).resolve()
        allowed = relative in {'report.html', 'direction.json', 'DIRECTION.lock.json'} or relative.startswith(('assets/', 'references/', 'stills/'))
        if not allowed or not target.is_relative_to(self.server.root) or not target.is_file():
            return self.reply(404, {'error': 'Not found.'})
        mime = mimetypes.guess_type(target.name)[0] or 'application/octet-stream'
        self.send_response(200)
        self.send_header('Content-Type', mime + ('; charset=utf-8' if mime.startswith('text/') else ''))
        self.send_header('Content-Length', str(target.stat().st_size))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self'; media-src 'self'; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
        self.end_headers()
        try:
            with target.open('rb') as source:
                while chunk := source.read(256 * 1024):
                    self.wfile.write(chunk)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_POST(self):
        origin = self.headers.get('Origin')
        expected = f'http://{self.headers.get("Host")}'
        if not self.trusted_host() or (origin is not None and origin != expected):
            return self.reply(403, {'error': 'Open this form from the local review page.'})
        if self.path != '/api/comments':
            return self.reply(404, {'error': 'Not found.'})
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if size < 1 or size > 16384:
                return self.reply(413, {'error': 'Comment too large.'})
            data = json.loads(self.rfile.read(size))
            if not isinstance(data, dict) or not secrets.compare_digest(str(data.get('token', '')), self.server.token):
                return self.reply(403, {'error': 'Refresh the page before saving.'})
            scope, kind, text = data.get('scope'), data.get('kind'), data.get('text', '')
            if scope not in self.server.scopes() or kind not in KINDS or not isinstance(text, str) or len(text.strip()) > 4000:
                return self.reply(400, {'error': 'Choose a valid section and keep the note below 4,000 characters.'})
            if not text.strip():
                return self.reply(400, {'error': 'Write a note before saving.'})
            if kind == 'approve' and (data.get('confirm') is not True or scope != 'general'):
                return self.reply(400, {'error': 'Confirm approval of the whole direction first.'})
            with self.server.write_lock:
                version = self.server.version()
                if data.get('hash') != version:
                    return self.reply(409, {'error': 'The direction changed. Reload and review the new version before saving. Your note is still in the form.'})
                record = {'id': secrets.token_hex(8), 'at': datetime.now(timezone.utc).isoformat(),
                          'version': self.server.direction()['version'], 'hash': version,
                          'scope': scope, 'kind': kind, 'text': text.strip()}
                with (self.server.root / 'comments.jsonl').open('a', encoding='utf-8') as file:
                    file.write(json.dumps(record, ensure_ascii=False) + '\n')
                    file.flush()
                    os.fsync(file.fileno())
                self.reply(201, record)
            print(f'Review {record["kind"]} saved for {record["version"]}, scope {record["scope"]}, id {record["id"]}.', flush=True)
        except (ValueError, TypeError):
            self.reply(400, {'error': 'Invalid comment data.'})
        except OSError:
            self.reply(500, {'error': 'Could not save to disk. Keep your note and retry.'})


def self_test():
    import tempfile
    import urllib.request
    import urllib.error
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        (root / 'direction.json').write_text('{"version":"TEST","shots":[{"id":"09"}]}')
        (root / 'report.html').write_text('<title>Test fixture</title>')
        server = ReviewServer(('127.0.0.1', 0), root)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        base = f'http://127.0.0.1:{server.server_port}'
        try:
            info = json.load(urllib.request.urlopen(base + '/api/review'))
            assert '09' in info['scopes'] and 'general' in info['scopes'], info['scopes']
            note = {'scope': '09', 'kind': 'comment', 'text': 'Persistence test', 'hash': info['hash'], 'token': info['token']}

            def post(payload, expected, origin=base):
                req = urllib.request.Request(base + '/api/comments', data=json.dumps(payload).encode(),
                                             headers={'Content-Type': 'application/json', 'Origin': origin})
                try:
                    response = urllib.request.urlopen(req)
                except urllib.error.HTTPError as error:
                    response = error
                assert response.code == expected, (response.code, response.read())

            post(note, 201)
            post({**note, 'hash': 'stale'}, 409)
            post(note, 403, 'https://other.example')
            post({**note, 'token': 'bad'}, 403)
            post({**note, 'kind': 'approve'}, 400)
            post({**note, 'scope': '99'}, 400)
            post({**note, 'text': ' '}, 400)
            saved = json.load(urllib.request.urlopen(base + '/api/review'))['comments']
            assert len(saved) == 1 and saved[0]['text'] == 'Persistence test'
            assert json.loads((root / 'comments.jsonl').read_text())['scope'] == '09'
            print('PASS: scopes from direction.json, disk persistence, readback, stale-version guard, '
                  'origin/token checks, explicit approval guard, unknown scope and blank-note validation.')
        finally:
            server.shutdown()
            server.server_close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--root', default=None, help='review directory (holds direction.json and report.html)')
    parser.add_argument('--port', type=int, default=4318)
    parser.add_argument('--self-test', action='store_true')
    args = parser.parse_args()
    if args.self_test:
        self_test()
    else:
        root = Path(args.root or Path(__file__).resolve().parent).resolve()
        for required in ('direction.json', 'report.html'):
            if not (root / required).is_file():
                raise SystemExit(f'{root / required} is missing — write the plan before serving it.')
        server = ReviewServer(('127.0.0.1', args.port), root)
        print(f'Review ready: http://localhost:{args.port} — comments persist to {root / "comments.jsonl"}', flush=True)
        server.serve_forever()

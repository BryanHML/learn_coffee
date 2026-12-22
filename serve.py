# Local server for the café: python serve.py, then open http://localhost:8123
# Same as `python -m http.server`, but the browser checks for newer files on every load.
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1', 8123), partial(Handler, directory=Path(__file__).parent)).serve_forever()

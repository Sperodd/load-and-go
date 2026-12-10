"""Local receiver for __lg.shot(): saves POSTed JPEGs into screenshots/.

Run:  python tools/shot-receiver.py      (listens on 127.0.0.1:8766)
Then, in the game's browser console:  await __lg.shot('thumb.jpg', 1920, 1080)
"""
import os
from http.server import BaseHTTPRequestHandler, HTTPServer

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'screenshots')
MAX = 20 * 1024 * 1024


class Handler(BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')

    def do_OPTIONS(self):
        self.send_response(204); self._cors(); self.end_headers()

    def do_POST(self):
        name = os.path.basename(self.path.split('?')[0]) or 'shot.jpg'
        if not name.lower().endswith(('.jpg', '.jpeg', '.png')):
            name += '.jpg'
        n = int(self.headers.get('Content-Length', 0))
        if n <= 0 or n > MAX:
            self.send_response(413); self._cors(); self.end_headers(); return
        os.makedirs(OUT, exist_ok=True)
        with open(os.path.join(OUT, name), 'wb') as f:
            f.write(self.rfile.read(n))
        self.send_response(200); self._cors(); self.end_headers()
        self.wfile.write(name.encode())


if __name__ == '__main__':
    HTTPServer(('127.0.0.1', 8766), Handler).serve_forever()

#!/usr/bin/env python3
"""Small local server for trying the site: python3 tools/serve.py  ->  http://localhost:8080/maker.html"""
import http.server, functools, pathlib, sys
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(self, *a): pass
print(f'http://localhost:{port}/maker.html')
http.server.ThreadingHTTPServer(('', port), functools.partial(H, directory=str(pathlib.Path(__file__).parent.parent))).serve_forever()

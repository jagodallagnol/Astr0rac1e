import http.server
import socketserver
import urllib.request
from urllib.error import HTTPError
import json
import ssl
import mimetypes

# Explicitly ensure .js is served as application/javascript in case the host OS /etc/mime.types is missing
if not mimetypes.inited: mimetypes.init()
mimetypes.add_type('application/javascript', '.js')

ssl._create_default_https_context = ssl._create_unverified_context

PORT = 8080

class ProxyHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        return super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200, "ok")
        self.end_headers()

    def do_GET(self):
        if self.path.startswith('/api/yahoo/'):
            ticker = self.path.split('/api/yahoo/')[1].split('?')[0]
            query = self.path.split('?')[1] if '?' in self.path else 'interval=1d&range=10y'
            url = f"https://query1.finance.yahoo.com/v8/finance/chart/{ticker}?{query}"
            
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
            try:
                with urllib.request.urlopen(req) as response:
                    data = response.read()
                    self.send_response(200)
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    self.wfile.write(data)
            except HTTPError as e:
                self.send_response(e.code)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(e.read())
            except Exception as e:
                self.send_response(500)
                self.send_header('Content-Type', 'text/plain')
                self.end_headers()
                self.wfile.write(str(e).encode('utf-8'))
        else:
            return super().do_GET()

socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("", PORT), ProxyHTTPRequestHandler) as httpd:
    print(f"Serving at port {PORT}")
    httpd.serve_forever()

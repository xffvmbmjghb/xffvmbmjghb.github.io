#!/usr/bin/env python3
"""Local static server for the game. Run: python serve.py"""
import http.server
import os
import socketserver
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript; charset=utf-8",
        ".mjs": "text/javascript; charset=utf-8",
        ".wasm": "application/wasm",
        ".json": "application/json; charset=utf-8",
        ".webp": "image/webp",
        ".ktx2": "application/octet-stream",
        ".bin": "application/octet-stream",
        ".glb": "model/gltf-binary",
        ".css": "text/css; charset=utf-8",
        ".svg": "image/svg+xml",
        ".jpg": "image/jpeg",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
    # The game loads hundreds of assets in parallel; a larger backlog avoids
    # intermittent "script unavailable" errors on local Windows machines.
    request_queue_size = 256


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8137
    os.chdir(ROOT)
    with Server(("127.0.0.1", port), Handler) as httpd:
        print(f"serving {ROOT} on http://127.0.0.1:{port}", flush=True)
        httpd.serve_forever()

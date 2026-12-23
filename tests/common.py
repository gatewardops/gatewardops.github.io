"""Shared by the tests: where the site is, its pages, and a small web server on this computer only."""
import contextlib
import functools
import http.server
import os
import sys
import threading

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(ROOT, "scripts"), os.path.join(ROOT, "scripts", "images")]
import csp  # noqa: E402

PAGES = sorted(p.replace(os.sep, "/") for p in csp.pages())
FORWARD = "tools/pdf-converter.html"  # only sends old links to the PDF tools


def read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8", newline="") as f:
        return f.read()


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 100

    def handle_error(self, request, client_address):
        pass  # a page that is closed while it still loads is no problem


@contextlib.contextmanager
def site():
    """Serves the site on a free port and gives its address."""
    server = Server(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        yield "http://127.0.0.1:%d/" % server.server_address[1]
    finally:
        server.shutdown()
        server.server_close()

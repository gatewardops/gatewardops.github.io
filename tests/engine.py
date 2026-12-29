"""Which browser the tests use. Without ENGINE: Chromium, on the owner's PC the shared test browser of the gatewardops kit.
ENGINE=firefox or ENGINE=webkit (the engine of Safari): only on GitHub, see tests/github/push.py. On the owner's PC Windows blocks these two."""
import os, sys

NAME = os.environ.get('ENGINE', '')
WAIT = 4 if NAME else 1   # the computers of GitHub are slower


def launch(p):
    if NAME and sys.platform == 'win32': raise SystemExit('Windows (Smart App Control) blocks this browser. Use tests/github/push.py')
    return getattr(p, NAME or 'chromium').launch()


def options(**o):
    """Firefox has no phone mode, only the size and the touch screen."""
    if NAME == 'firefox': o.pop('is_mobile', None)
    return o

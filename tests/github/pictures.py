"""A few pages as pictures, to see with one's own eyes how this browser draws them. They go to out/."""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
import engine
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent; NAME = engine.NAME or 'chromium'; OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'out')
SHOW = """([id, view, set]) => { Game.play(id, true); const S = Game.state, L = Game.level; if (L.sys) { Object.assign(S.ui, L.steps[0].ui, set); Game.show(view); } else { Object.assign(S, set); Game.show(view); } }"""
PAGES = [('cables', 't1', 'room', {}), ('plug', 't2', 'bench', {}), ('router', 't4', 'dev', {'dev': 'router'}), ('switch', 'w1', 'dev', {}), ('help', 'l20', 'help', {}), ('services', 'l12', 'room', {'tool': 'svc'}),
         ('names', 'l31', 'room', {'tool': 'dns'}), ('pc', 'h1', 'room', {}), ('cloud', 'm1', 'room', {}), ('commands', 'k1', 'room', {})]
with sync_playwright() as p:
    b = engine.launch(p)
    for size, w, h, touch in (('pc', 1366, 700, False), ('phone', 375, 740, True), ('turned', 740, 360, True)):
        ctx = b.new_context(**engine.options(viewport={'width': w, 'height': h}, is_mobile=touch, has_touch=touch, reduced_motion='reduce')); page = ctx.new_page(); page.set_default_timeout(15000)
        page.add_init_script(f"localStorage.setItem('ng-talk','off');localStorage.setItem('ng-lang','{'de' if touch else 'en'}');localStorage.setItem('ng-theme','{'day' if touch else 'night'}')")
        page.goto((ROOT / 'index.html').as_uri()); page.evaluate('document.fonts.ready.then(() => 0)'); page.screenshot(path=OUT / f'{NAME}-{size}-menu.png')
        for name, *what in PAGES:
            try: page.evaluate(SHOW, what); page.screenshot(path=OUT / f'{NAME}-{size}-{name}.png')
            except Exception as e: print('no picture of', name, str(e)[:300])
        ctx.close()
    b.close() if engine.NAME else None

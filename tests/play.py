"""Plays the tickets in a real browser.
python <kit>/helpers/browser.py run tests/play.py pc|phone <part>
Parts: t1 t2 (with typical mistakes), hand1 hand2 hand3 project (tickets 3 to 10 and the project by hand, exactly as the solutions say),
net0 to net2 (the 18 network levels from the library by hand), help1 help2 help3 help4 help5 (all network levels only with the help section), modes (saving, exam, sound).
sys0 to sys11 (the company levels by hand with the administrator's tools), do0 to do5 (the same levels with "do it for me"), special (the rules of the special levels), hints (the hint button in every level, for every person), career (menu, random tickets, glossary).
hw0 and hw1 (the ten hardware tickets by hand), inside (the open PC: typical mistakes, clicks on the drawing, beeps, saving).
ms0 and ms1 (the ten cloud tickets by hand), cloud (Microsoft 365: typical mistakes, the written order, choosing people, saving).
nw0 and nw1 (the ten tickets of More networking by hand, with exactly the commands of the solutions), lan (typical mistakes at the switch, with ports, IPv6 and divided networks), help6 (the same tickets only with the help section).
ps0 and ps1 (the ten tickets with commands only), shell (commands only: Tab, buttons, counting, medal, saving, a random ticket).
talk0 to talk3 (the call and the ticket note in all levels), keep (the backup file). In all other parts the call and the note are switched off.
All parts are independent, so tests/all.sh starts them at the same time. The phone runs also cover German and "reduced motion"."""
import pathlib, sys
import engine
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
WHICH, PART = sys.argv[1], sys.argv[2]
A = ['wg', 'g', 'wo', 'b', 'wb', 'o', 'wn', 'n']
B = ['wo', 'o', 'wg', 'b', 'wb', 'g', 'wn', 'n']
faults = []


def check(name, ok, info=''):
    print('ok  ' if ok else 'FAIL', name, '' if ok else str(info)[:600])
    if not ok:
        faults.append(name)


def play(browser):
    touch = WHICH == 'phone'
    size, lang = ((375, 740), 'de') if touch else ((1366, 700), 'en')
    ctx = browser.new_context(**engine.options(viewport={'width': size[0], 'height': size[1]}, has_touch=touch, is_mobile=touch, reduced_motion='reduce' if touch else 'no-preference'))
    try:
        page = ctx.new_page(); page.set_default_timeout(4000 * engine.WAIT)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.add_init_script(f"if (!localStorage.getItem('ng-lang')) localStorage.setItem('ng-lang', '{lang}');" + ('' if PART[:4] in ('talk', 'keep') else " localStorage.setItem('ng-talk', 'off');"))
        page.goto((ROOT / 'index.html').as_uri())
        page.set_default_timeout(3000 * engine.WAIT)
        try:
            Player(page, ctx, touch).run()
        finally:
            check('no script errors', not errors, errors)
    finally:
        ctx.close()


class Player:
    def __init__(self, page, ctx, touch):
        self.page, self.ctx, self.touch = page, ctx, touch
        self.hit = page.tap if touch else page.click

    def run(self): getattr(self, PART)()
    def js(self, code, arg=None): return self.page.evaluate(code, arg)
    def layers(self, pc=None): return self.js("Net.layers(Game.state.w, %s).map(l => l.state[0]).join('')" % (f"'{pc}'" if pc else 'Game.state.host'))
    def tab(self, v):
        if self.touch or v != 'room': self.hit(f'#tabs [data-view={v}]')
    def plug(self, p): self.hit(f'[data-plug="{p}"]')
    def port(self, p): self.hit(f'[data-port="{p}"]')
    def said(self): return self.page.locator('#say').text_content()   # not inner_text: during a call only screen readers get this text, and for WebKit it is empty then
    def ask(self): self.hit('#ask'); self.page.wait_for_function("!document.querySelector('#ask').hasAttribute('aria-busy')", timeout=9000 * engine.WAIT)
    def start(self, t):
        e = f'.tickets [data-play={t}]'
        if not self.page.is_visible(e): self.hit(f'.chapter:has({e}) summary')
        self.hit(e); check(f'{t} starts', self.js('Game.level.id') == t)
    def open(self, pc, app): self.tab('room'); self.hit(f'[data-open={pc}]'); self.hit(f'[data-app={app}]') if self.page.locator('[data-app]').count() > 1 else None
    def done(self): return self.js('Game.level.steps.filter(s => s.done(Game.state.w)).map(s => s.id).join(" ")')
    def step(self, name): check(f'  {name}', name in self.done().split(), self.done())

    def win(self, t):
        self.ask(); check(f'{t} solved by hand', self.page.locator('.win').count() == 1, [self.said(), self.done(), self.js('Kit.gaps(Game.level, Game.state.w)')])
        self.hit('[data-do=menu]')

    # ----- devices
    def dev(self, d): self.tab('dev'); self.hit(f'[data-dev={d}]')
    def field(self, path, value):
        e = f'[data-cfg="{path}"]'
        if self.js(f"document.querySelector('{e}').tagName") == 'SELECT': self.page.select_option(e, value)
        elif self.js(f"document.querySelector('{e}').type") == 'checkbox':
            if self.page.is_checked(e) != value: self.hit(e)
        else: self.page.fill(e, value); self.page.press(e, 'Tab')
        check(f'  field {path}', self.js(f"String(Devices.read(Game.state.w, '{path}'))") == str(value).replace('True', 'true').replace('False', 'false'), self.js(f"String(Devices.read(Game.state.w, '{path}'))"))
    def cell(self, key, want):
        for _ in range(3):
            if self.page.inner_text(f'[data-cell="{key}"]') == want: return
            self.hit(f'[data-cell="{key}"]')
        check(f'  cell {key} {want}', self.page.inner_text(f'[data-cell="{key}"]') == want)
    def rule(self, zones, act, router='router'):
        i = self.js("(z => Game.state.w.hosts['%s'].rules.findIndex(r => [r.from, r.to, r.port].join() === z))('%s')" % (router, zones))
        self.hit(f'[data-rule="{router}|{i}"]'); check(f'  rule {zones} {act}', self.js(f"Game.state.w.hosts['{router}'].rules[{i}].act") == act)

    def cmd(self, text):
        self.page.fill('#cmd', text); self.page.keyboard.press('Enter')
        self.page.wait_for_function("(() => { const t = Game.state.pcs[Game.state.host].term; return t.length > 1 && t.at(-1) === '' })()", timeout=9000)
        return self.page.inner_text('#out').split('C:\\>')[-1]
    def tester(self):
        self.hit('[data-do=test]'); self.page.wait_for_function("document.querySelector('.tester p').textContent"); return self.page.inner_text('.tester p')
    def crimp(self, order):
        self.hit('[data-do=cut]')
        for w in order: self.hit(f'[data-wire={w}]')
        self.hit('[data-do=crimp]')
    def settings(self, pick=(), fill=()):
        self.hit('[data-app=net]')
        for name, value in pick: self.hit(f'[name={name}][value={value}]')
        for k, v in fill: self.page.fill('#f-' + k, v)
        self.hit('.set button.main')
    def web(self, name, good=None):
        self.hit('[data-app=web]'); self.js('Game.state.pcs[Game.state.host].page = null'); self.page.fill('#url', name); self.hit('.url button'); self.page.wait_for_function('Game.state.pcs[Game.state.host].page'); self.page.wait_for_selector('.page')
        if good is not None: check(f'  browser {name}', (self.page.locator('.page.good').count() == 1) == good, self.page.inner_text('.page'))

    # ----- tickets 1 and 2 with mistakes
    # the PC cable in the other wall socket: solution and reason name that one
    def socket(self):
        p = self.page
        for t, step in (('t1', 'patch'), ('n2', 'patch'), ('n5', 'patch')):
            self.start(t); self.tab('help'); self.js(f"(() => {{ const S = Game.state, L = Game.level; S.open = '{step}'; S.help['{step}'] = 2; Game.show('help'); }})()")
            text = lambda: p.inner_text('.help [aria-expanded=true]') + p.inner_text('.help .body'); check(f'{t}: socket 07 at first', '07' in text() and '06' not in text(), text())
            if t == 't1': self.tab('bench'); self.hit('[data-do=take]'); self.crimp(B); self.tab('room'); self.plug('desk.b'); self.port('pc.eth')
            else: self.tab('room')
            self.plug('desk.a'); self.port('wall.06')
            if t == 'n5': self.plug('blue.a')
            else: self.plug('blue.b'); self.port('sw.4'); self.plug('blue.a')
            self.port('panel.06')
            if t == 'n5': self.plug('blue.b'); self.port('sw.4')
            self.tab('help'); check(f'{t}: now both name 06', '06' in text() and '07' not in text(), text()); check(f'{t}: and the step is done', step in self.done().split(), self.done()); self.hit('#tomenu')
        self.start('t1'); self.tab('room'); check('spare cables: the colour does not matter', any(x in p.inner_html('#rack') for x in ('colour doesn’t matter', 'Farbe ist egal')))
    def t1(self):
        p = self.page
        check('menu shows 100 levels, ten tickets in each of the four groups, and the project', p.locator('.tickets [data-play]').count() == 141 == self.js("101 + Object.values(Game.groups).reduce((n, g) => n + g.length, 0)"))
        self.start('t1'); check('starts broken', self.layers() == 'bwwwwww')
        self.ask(); check('reception still complains', self.said().startswith(('“', '„')), self.said())
        self.tab('bench'); self.hit('[data-do=take]')
        self.crimp(['wo', 'o', 'wg', 'g', 'wb', 'b', 'wn', 'n']); r = self.tester(); check('tester finds the wrong order', '4→6' in r, r)
        self.crimp(B); self.tester(); check('tester accepts the right order', p.locator('.tester .good').count() == 16)
        self.tab('room'); self.plug('desk.b'); self.port('pc.eth'); self.plug('desk.a'); self.port('wall.07')
        self.plug('blue.a'); self.port('panel.07'); self.plug('blue.b'); self.port('sw.8'); check('camera port: link, no router', self.layers() == 'obwwwww', self.layers())
        self.plug('blue.b'); self.port('sw.4'); check('office port', self.layers() == 'oobwwww', self.layers())
        self.plug('yellow.a'); self.port('sw.5'); self.plug('yellow.b'); self.port('sw.6'); check('a loop floods the office', self.layers() == 'obwwwww' and p.locator('.led.storm').count() > 4)
        self.plug('yellow.b'); p.keyboard.press('Escape'); self.plug('yellow.a'); p.keyboard.press('Escape')
        self.drags()
        self.hit('[data-open=pc]'); self.hit('[data-app=cmd]')
        r = self.cmd('ping 192.168.10.1'); check('ping fails', '192.168.1.50' in r and 'TTL' not in r, r)
        self.settings([('mode', 'dhcp')]); check('address right, DNS wrong', self.layers() == 'oooooob', self.layers())
        self.hit('[data-app=cmd]'); r = self.cmd('ping 8.8.8.8'); check('ping to an address works', r.count('TTL=56') == 4, r)
        r = self.cmd('nslookup www.example.com'); check('names fail', 'timed out' in r, r)
        self.settings([('dns', 'dhcp')]); check('all seven layers', self.layers() == 'ooooooo', self.layers())
        self.hit('[data-app=cmd]'); r = self.cmd('tracert www.example.com'); check('trace', '198.51.100.9' in r and '203.0.113.10' in r, r)
        r = self.cmd('arp -a'); check('arp', '00-00-5e-00-53-01' in r, r)
        self.web('www.example.com', True); self.web('192.168.10.1', True); check('router page of ticket 1 has nothing to change', p.locator('.fw').count() == 0)
        self.ask(); p.wait_for_selector('.win'); check('result lists all faults', p.locator('.win li').count() == 4)
        after = self.js('Order.path[Game.level.n].id'); self.hit(f'.win [data-play={after}]'); check('next ticket starts', self.js('Game.level.id') == after)

    def drags(self):
        p, touch = self.page, self.touch
        def mid(sel):
            p.locator(sel).scroll_into_view_if_needed(); r = p.locator(sel).bounding_box(); return r['x'] + r['width'] / 2, r['y'] + r['height'] / 2
        def move(sel, to):
            x, y = mid(sel); u, v = to()
            if touch and not engine.NAME:   # only Chromium can move a finger in a test, the others get the mouse
                cdp = self.ctx.new_cdp_session(p); send = lambda kind, pts: cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': pts})
                send('touchStart', [{'x': x, 'y': y}])
                for n in range(1, 9): send('touchMove', [{'x': x + (u - x) * n / 8, 'y': y + (v - y) * n / 8}])
                send('touchEnd', [])
            else:
                p.mouse.move(x, y); p.mouse.down(); p.mouse.move(u, v, steps=8); p.mouse.up()
            p.wait_for_timeout(80)
        blue = lambda: self.js('Game.state.w.cables.blue.b')
        move('[data-plug="blue.b"]', lambda: mid('[data-port="sw.6"]')); check('drag to another port', blue() == 'sw.6', blue())
        move('[data-plug="blue.b"]', lambda: (mid('[data-port="sw.6"]')[0], mid('[data-port="sw.6"]')[1] + 75)); check('drag beside the ports leaves it loose', blue() is None and self.js('Game.state.hand') is None, blue())
        p.focus('[data-plug="blue.b"]'); p.keyboard.press('Enter'); p.focus('[data-port="sw.5"]'); p.keyboard.press('Enter'); check('keyboard', blue() == 'sw.5', blue())
        self.hit('[data-locked=printer]'); check('other cables stay', self.js("Game.state.w.cables['p-printer'].b") == 'sw.3' and len(self.said()) > 10)

    def t2(self):
        p = self.page; self.start('t2')
        check('small switch flashes, cabinet is calm', p.locator('#rack .led.storm').count() == 0 and (self.touch or p.locator('#scene .led.storm').count() >= 5))
        self.tab('room'); self.plug('link.b'); self.port('wall.03'); check('room connected', self.layers('pc2') == 'oobwwww', self.layers('pc2'))
        self.tab('bench'); self.hit('[data-do=take]'); r = self.tester(); check('tester finds the mistake', '4→6' in r, r)
        self.crimp(A); r = self.tester(); check('T568A like the other end is right', p.locator('.tester .good').count() == 16, r)
        self.tab('room'); self.plug('pc1.a'); self.port('ds.1'); self.plug('pc1.b'); self.port('pc1.eth'); check('PC 1 only lacks the firewall', self.layers('pc1') == 'ooobwww', self.layers('pc1'))
        self.ask(); check('PC 1 can print but not browse', 'PC 1' in self.said(), self.said())
        self.open('pc2', 'net'); self.settings(fill=[('gw', '192.168.10.1')]); check('PC 2 reaches the internet', self.layers('pc2') == 'ooobwww', self.layers('pc2'))
        self.hit('[data-host=pc3]'); check('switching the PC keeps the view', self.js('Game.state.host') == 'pc3' and p.locator('#f-ip').input_value() == '192.168.10.20')
        self.hit('[data-app=print]'); self.hit('[data-do=print]'); p.wait_for_selector('.page .no'); check('PC 3 cannot print', True)
        self.settings(fill=[('ip', '192.168.10.20')]); check('double address is reported', p.locator('.set .bad').count() == 1)
        self.settings(fill=[('ip', '192.168.10.33')]); self.hit('[data-app=print]'); self.hit('[data-do=print]'); p.wait_for_selector('.page .yes'); check('PC 3 prints', True)
        self.web('192.168.10.1'); p.wait_for_selector('.fw'); self.rule('office,net,23', 'allow'); self.rule('office,net,443', 'allow')
        self.ask(); check('an open Telnet port keeps the ticket open', '23' in self.said() and p.locator('.win').count() == 0, self.said()); self.rule('office,net,23', 'block')
        self.web('www.example.com', True)
        check('all three PCs work', [self.layers(x) for x in ('pc1', 'pc2', 'pc3')] == ['ooooooo'] * 3 and p.locator('.who .ok').count() == 3)
        self.ask(); p.wait_for_selector('.win'); check('result lists all faults', p.locator('.win li').count() == 6)

    # ----- tickets 3 to 10 exactly as the solutions say
    def hand1(self):
        p = self.page; I = 'intranet.internal'
        self.start('t3'); self.open('pc1', 'web'); self.web(I, False); self.tab('room'); self.plug('red.b'); self.port('sw.5'); self.step('plug')
        self.dev('srv'); self.hit('[data-toggle="hosts|srv|services|0|on"]'); self.step('service'); self.open('pc1', 'web'); self.web('192.168.10.8', False); check('  the browser shows the certificate', 'CERT_DATE' in p.inner_text('.page'))
        self.dev('srv'); self.hit('[data-renew=srv]'); self.step('cert'); self.dev('router'); self.field('hosts|router|names|' + I, '192.168.10.8'); self.step('record')
        self.ask(); check('  PC 2 is next', 'PC 2' in self.said(), self.said()); self.open('pc2', 'net'); self.settings([('dns', 'dhcp')]); self.step('dns'); self.web(I, True); self.win('t3')

        self.start('t4'); self.open('pc1', 'cmd'); r = self.cmd('ipconfig /all'); check('  foreign DHCP server is visible', '192.168.0.1' in r, r)
        self.cmd('ping 192.168.0.1'); r = self.cmd('arp -a'); check('  arp shows the box', '02-00-5e-10-00-77' in r, r)
        r = self.cmd('ipconfig /renew'); check('  renew too early gives a foreign address again', '192.168.0.' in r, r)
        self.dev('sw'); check('  MAC table: port 6', p.locator('.plain-t tr', has_text='02-00-5E-10-00-77').locator('td').first.inner_text() == '6')
        self.tab('room'); self.plug('yellow.b'); self.step('rogue'); check('  PC 1 keeps the foreign address', self.js("Net.conf(Game.state.w,'pc1').ip").startswith('192.168.0.')); p.keyboard.press('Escape')
        self.open('pc1', 'cmd'); r = self.cmd('ipconfig /renew'); check('  PC 1 has an office address', '192.168.10.' in r, r)
        self.open('pc3', 'cmd'); r = self.cmd('ipconfig /renew'); check('  PC 3 gets no address, the pool is full', '192.168.10.' not in r, r); self.step('renew')
        self.open('pc2', 'net'); self.settings(fill=[('mask', '255.255.255.0')]); self.step('mask'); self.dev('router'); self.field('hosts|router|ifs|0|pool|to', '192.168.10.199'); self.step('pool')
        self.open('pc3', 'net'); self.settings([('dns', 'dhcp')]); self.step('dns'); self.win('t4')

        self.start('t5'); self.tab('room'); self.plug('blue.b'); self.port('sw.4'); self.step('poe'); self.open('lap', 'wifi'); p.select_option('#ssid', 'Office'); p.fill('#wkey', 'blue-Canal-42'); self.hit('[data-form=wifi] button'); self.step('key')
        check('  laptop is connected', p.locator('.wifistate .ok').count() == 1); self.ask(); check('  a visitor can still print', p.locator('.win').count() == 0 and len(self.said()) > 10, self.said())
        self.dev('ap'); self.field('aps|ap|nets|1|vlan', '30'); self.step('ssid'); self.dev('sw'); self.cell('ports|sw.4|30', 'T'); self.step('trunk'); self.dev('router'); self.field('hosts|router|ifs|1|pool|on', True); self.step('dhcp'); self.rule('guest,inside,any', 'block'); self.step('wall')
        self.open('guest', 'web'); self.web('www.example.com', True); self.win('t5')

    def hand2(self):
        p = self.page
        self.start('t6'); self.tab('bench'); self.hit('[data-do=take]'); r = self.tester(); check('  tester: upside down', '1→8' in r and '2→7' in r, r); self.crimp(B); self.tester()
        self.tab('room'); self.plug('link.a'); self.port('f2.6'); self.plug('link.b'); self.port('wall.03'); self.step('cable'); self.plug('blue.a'); self.port('panel.03'); self.step('patch')
        self.dev('f2'); self.cell('ports|f2.2|10', 'U'); self.step('access'); self.cell('ports|f2.3|40', 'U'); self.step('phoneport'); self.dev('sw'); self.cell('ports|sw.4|40', 'T'); self.step('trunk')
        self.open('phone', 'info'); check('  telephone shows its gateway', '192.168.40.254' in p.inner_text('.facts'), p.inner_text('.facts'))
        self.dev('router'); self.field('hosts|router|ifs|1|pool|gw', '192.168.40.1'); self.step('gateway'); self.rule('phones,net,5061', 'allow'); self.step('sip'); self.win('t6')

        self.start('t7'); self.dev('router'); self.field('hosts|router|ifs|2|ip', '192.168.60.1'); self.step('iface'); self.field('hosts|router|ifs|2|pool|dns', '192.168.60.1'); self.step('dns'); self.dev('srv'); self.field('hosts|srv|ifs|0|gw', '192.168.50.1'); self.step('back')
        self.dev('router'); [self.hit(f'[data-move="router|{i}|1"]') for i in range(2)]; self.step('order'); self.rule('payroll,office,9100', 'allow'); self.step('print')
        self.ask(); check('  payroll is still open to the office', p.locator('.win').count() == 0 and len(self.said()) > 10, self.said()); self.dev('router'); self.rule('office,payroll,any', 'block'); self.step('secret'); self.win('t7')

        self.start('t8'); self.dev('r2'); self.field('hosts|r2|wan|gw', '203.0.113.65'); self.step('line'); self.field('hosts|r2|ifs|0|ip', '192.168.80.1'); self.step('lan'); check('  the DHCP range follows', p.input_value('[data-cfg="hosts|r2|ifs|0|pool|from"]') == '192.168.80.100')
        self.open('pc2', 'net'); self.settings([('mode', 'dhcp'), ('dns', 'dhcp')]); self.step('fixed'); self.dev('router'); self.field('hosts|router|vpn|peer', '203.0.113.66'); self.step('peer')
        self.dev('r2'); self.field('hosts|r2|vpn|key', 'Seven-Boats-Sail-19'); self.step('key'); check('  the page says that the VPN is up', p.locator('[data-note="vpn r2"].ok').count() == 1); self.dev('router'); self.field('hosts|router|vpn|net', '192.168.80.0'); self.step('net'); self.rule('vpn,office,443', 'allow'); self.step('rule')
        self.open('pc1', 'web'); self.web('192.168.10.5', True); self.web('intranet.internal', False); self.dev('r2'); self.field('hosts|r2|ifs|0|pool|dns', '192.168.10.1'); self.step('names'); self.open('pc1', 'web'); self.web('intranet.internal', True); self.win('t8')

    def hand3(self):
        p = self.page
        self.start('t9'); self.ask(); check('  the report comes first', p.locator('.win').count() == 0 and '3389' in self.said(), self.said())
        self.dev('router'); self.hit('[data-toggle="hosts|router|forwards|0|on"]'); self.step('rdp'); self.field('sets|router|pass', 'Old-Bikes-Ring-46'); self.step('pass'); self.rule('guest,router,443', 'block'); self.step('guest'); self.rule('cams,net,any', 'block'); self.step('cams')
        self.dev('sw'); self.hit('[data-toggle="sets|sw|telnet"]'); self.step('telnet'); self.hit('[data-toggle="ports|sw.6|off"]'); self.step('lobby')
        self.dev('ap'); self.field('aps|ap|nets|0|key', 'Blue-Snow-Falls-31'); self.ask(); check('  the laptop has lost the Wi-Fi', self.js('Game.state.host') == 'lap', self.said())
        self.open('lap', 'wifi'); p.fill('#wkey', 'Blue-Snow-Falls-31'); self.hit('[data-form=wifi] button'); self.step('wifi'); self.win('t9')

        self.start('t10'); self.tab('room'); self.plug('yellow.a'); p.keyboard.press('Escape'); self.step('loop'); self.dev('sw'); self.hit('[data-toggle="ports|sw.4|poe"]'); self.step('poe')
        [self.cell(f'ports|sw.up|{v}', 'T') for v in (20, 40, 50)]; self.step('trunk'); [self.cell(k, 'U') for k in ('ports|sw.5|40', 'ports|sw.6|50', 'ports|sw.7|20')]; self.step('access')
        self.dev('router'); self.field('hosts|router|wan|ip', '198.51.100.2'); self.field('hosts|router|wan|mask', '255.255.255.252'); self.field('hosts|router|wan|gw', '198.51.100.1'); self.step('line')
        self.dev('srv'); self.hit('[name=cfgmode][value=static]'); self.field('hosts|srv|ifs|0|ip', '192.168.50.5'); self.field('hosts|srv|ifs|0|mask', '255.255.255.0'); self.field('hosts|srv|ifs|0|gw', '192.168.50.1'); self.step('server')
        self.open('pc1', 'clock'); self.hit('[data-do=clock]'); self.step('clock'); self.ask(); check('  not saved yet', p.locator('.win').count() == 0 and len(self.said()) > 10, self.said()); self.dev('sw'); self.hit('[data-keep=sw]'); self.step('save'); self.win('t10')

    def project(self):
        p = self.page; self.start('p50'); self.dev('shop'); buy = lambda k, n: [self.hit(f'[data-buy="{k}|1"]') for _ in range(n)]
        buy('sw48', 2); self.hit('[data-order]'); check('  switches without VLANs are refused', len(p.inner_text('.s-shop .note')) > 10); [self.hit('[data-buy="sw48|-1"]') for _ in range(2)]
        buy('sw24', 3); buy('home', 1); self.hit('[data-order]'); check('  a home router is refused', len(p.inner_text('.s-shop .note')) > 10); self.hit('[data-buy="home|-1"]'); buy('router', 1); buy('ap', 2); self.hit('[data-order]'); self.step('buy')
        self.tab('room')
        for c, a, b in (('blue', 'router.lan', 'sa.u1'), ('yellow', 'sa.u2', 'sb.u1'), ('green', 'sb.u2', 'sc.u1')): self.plug(c + '.a'); self.port(a); self.plug(c + '.b'); self.port(b)
        self.step('uplink'); self.dev('panel'); self.field('patch|s1', 'sa'); self.field('patch|s2', 'sa'); check('  a full switch is reported', p.locator('.s-patch .note.bad').count() == 1)
        for b, s in (('s2', 'sb'), ('ac', 'sa'), ('srv', 'sb'), ('ap1', 'sb'), ('ap2', 'sb'), ('su', 'sc')): self.field('patch|' + b, s)
        self.step('patch'); self.dev('sa'); self.cell('groups|ac|30', 'U'); self.dev('sb'); self.cell('groups|srv|40', 'U'); self.dev('sc'); self.cell('groups|su|20', 'U'); self.step('ports')
        for port in ('sa.u1', 'sa.u2', 'sb.u1', 'sb.u2', 'sc.u1'):
            self.dev(port[:2]); [self.cell(f'ports|{port}|{v}', 'T') for v in (20, 30, 40, 50)]
        self.dev('sb'); [self.cell(f'groups|{a}|50', 'T') for a in ('ap1', 'ap2')]; self.step('trunk')
        self.dev('router'); nets = [('0', '1', '192', '2', '62'), ('4', '65', '192', '66', '126'), ('1', '129', '224', '130', '158'), ('2', '161', '240', '162', '174'), ('3', '177', '248', '', '')]; N = '192.168.100.'
        self.field('hosts|router|ifs|0|ip', N + '1'); self.field('hosts|router|ifs|0|mask', '255.255.255.224'); check('  a network that is too small is reported', '35' in p.inner_text('[data-note="net sales"]'), p.inner_text('[data-note="net sales"]'))
        for i, ip, mask, a, b in nets: self.field(f'hosts|router|ifs|{i}|ip', N + ip); self.field(f'hosts|router|ifs|{i}|mask', '255.255.255.' + mask)
        self.step('nets')
        for i, ip, mask, a, b in nets[:4]: self.field(f'hosts|router|ifs|{i}|pool|on', True); self.field(f'hosts|router|ifs|{i}|pool|from', N + a); self.field(f'hosts|router|ifs|{i}|pool|to', N + b)
        self.step('dhcp'); self.field('hosts|router|names|intranet.internal', N + '178'); self.dev('srv')
        for k, v in (('ip', N + '178'), ('mask', '255.255.255.248'), ('gw', N + '177')): self.field('hosts|srv|ifs|0|' + k, v)
        self.step('server'); self.dev('ap1'); self.field('aps|ap1|nets|0|key', 'Green-Tea-At-Nine'); self.field('aps|ap1|nets|1|on', True); self.field('aps|ap1|nets|1|vlan', '50'); self.field('aps|ap1|nets|1|key', 'welcome-2-us'); self.step('wifi')
        self.ask(); check('  the test names a computer', 'PC' in self.said(), self.said()); self.dev('router'); [self.rule(r, 'block') for r in ('guest,inside,any', 'sales,accounts,any', 'support,accounts,any')]; self.rule('any,servers,443', 'allow'); self.step('firewall')
        self.tab('room'); check('  all 50 desks are green', p.locator('.desk.good').count() == 50, p.locator('.desk.good').count()); self.hit('[data-open=p37]'); self.web('intranet.internal', True); self.win('p50')

    # ----- the 18 network levels from the library: one way to repair every kind of fault, with real clicks
    def networks(self, levels):
        p = self.page
        for t in levels:
            self.start(t); self.ask(); check(f'{t}: not solved at the start', p.locator('.win').count() == 0 and len(self.said()) > 10, self.said())
            for s, k, f in self.js('Game.level.steps.map(s => [s.id, s.k, s.f])'):
                if s not in self.done().split(): self.repair(s, k, f)
                self.step(s)
            self.ask(); check(f'{t} solved by hand', p.locator('.win').count() == 1, [self.said(), self.js('Kit.gaps(Game.level, Game.state.w)')]); check(f'{t}: result lists all faults', p.locator('.win li').count() == self.js('Game.level.steps.length')); self.hit('[data-do=menu]')
    def cables(self, goal):
        self.tab('room')
        for c, to in goal['cables'].items():
            now = self.js(f"Game.state.w.cables['{c}']"); ends = [x for x in 'ab' if now.get(x) != to.get(x)]
            for x in ends:
                if now.get(x): self.plug(f'{c}.{x}'); self.page.keyboard.press('Escape')
            for x in ends:
                if to.get(x): self.plug(f'{c}.{x}'); self.port(to[x])
    def fields(self, path, goal, keys):
        """Type every value that differs from the solved network"""
        to = goal
        for x in path.split('|'): to = to[int(x)] if isinstance(to, list) else to[x]
        for k in keys:
            want = to.get(k, ''); have = self.js(f"String(Devices.read(Game.state.w, '{path}|{k}') ?? '')")
            if have != str(want).replace('True', 'true').replace('False', 'false'): self.field(f'{path}|{k}', want if isinstance(want, bool) else str(want))
    def repair(self, s, k, f):
        p = self.page; goal = self.js("id => { const w = JSON.parse(JSON.stringify(Game.state.w)); Game.level.steps.find(s => s.id === id).solve(w); return w; }", s)
        r = f.get('r', 'router'); net = f"hosts|{r}|ifs|{f.get('i', 0)}"; pc = f.get('pc'); toggle = lambda d, x: (self.dev(d), self.hit(f'[data-toggle="{x}"]'))
        if k in ('loose', 'patch', 'srvplug', 'loop'): self.cables(goal)
        elif k == 'crimp': self.tab('bench'); self.hit('[data-do=take]'); self.tester(); check('  the tester finds the mistake', p.locator('.tester .good').count() < 16); self.crimp(goal['cables'][self.js('Game.level.repair')]['ends']['b']['wires']); self.tester(); check('  the new plug is right', p.locator('.tester .good').count() == 16); self.cables(goal)
        elif k in ('poe', 'portoff'): toggle('sw', f"ports|sw.{f['n']}|{'poe' if k == 'poe' else 'off'}")
        elif k in ('vlan', 'trunk', 'blank'):
            d = f.get('d', 'sw'); self.dev(d); want = []; empty = '–'
            for port, x in goal['ports'].items():
                if port.startswith(d + '.'): want += [(f'ports|{port}|{v}', 'U' if v == str(x.get('vlan')) else 'T' if v in map(str, x.get('tagged') or []) else empty) for v in p.eval_on_selector_all(f'[data-cell^="ports|{port}|"]', "l => l.map(e => e.dataset.cell.split('|')[2])")]
            for key, w in sorted(want, key=lambda x: x[1] != 'U'):
                if p.inner_text(f'[data-cell="{key}"]') != w: self.cell(key, w)
        elif k == 'lobby': toggle('sw', 'ports|sw.6|off')
        elif k == 'telnet': toggle('sw', 'sets|sw|telnet')
        elif k == 'save': self.dev('sw'); self.hit('[data-keep=sw]')
        elif k == 'wkey': self.open(pc, 'wifi'); p.select_option('#ssid', f['ssid']); p.fill('#wkey', f['key']); self.hit('[data-form=wifi] button')
        elif k == 'weakkey': self.dev('ap'); self.field('aps|ap|nets|0|key', 'Blue-Snow-Falls-31'); self.open('lap', 'wifi'); p.fill('#wkey', 'Blue-Snow-Falls-31'); self.hit('[data-form=wifi] button')
        elif k in ('ssidoff', 'apvlan'): self.dev('ap'); self.fields(f"aps|ap|nets|{f['i']}", goal, ['on' if k == 'ssidoff' else 'vlan'])
        elif k == 'addr': self.open(pc, 'net'); self.settings([('mode', 'dhcp'), ('dns', 'dhcp')])
        elif k == 'pcdns':
            self.open(pc, 'net')
            if self.js(f"Game.state.w.hosts['{pc}'].ifs[0].mode") == 'dhcp': self.settings([('dns', 'dhcp')])
            else: self.settings(fill=[('dns', goal['hosts'][pc]['ifs'][0]['dns'])])
        elif k in ('released', 'renew'):
            for x in f.get('pcs') or [pc]: self.open(x, 'cmd'); self.cmd('ipconfig /renew')
        elif k == 'clock': self.open(pc, 'clock'); self.hit('[data-do=clock]')
        elif k in ('dhcpoff', 'pool', 'poolgw', 'pooldns'): self.dev(r); self.fields(net + '|pool', goal, {'dhcpoff': ['on'], 'pool': ['from', 'to'], 'poolgw': ['gw'], 'pooldns': ['dns']}[k])
        elif k == 'iface': self.dev(r); self.fields(net, goal, ['ip', 'mask']); self.fields(net + '|pool', goal, ['from', 'to'])
        elif k == 'wan': self.dev(r); self.fields(f'hosts|{r}|wan', goal, ['ip', 'mask', 'gw'])
        elif k == 'rule':
            if f.get('web'): self.open(self.js('Game.level.pcs.find(p => Net.layers(Game.state.w, p)[2].state === "ok")'), 'web'); self.web('192.168.10.1'); p.wait_for_selector('.fw')
            else: self.dev(r)
            self.rule(f"{f['from']},{f['to']},{f['port']}", f['act'], r)
        elif k == 'order':
            self.dev(r); n = self.js(f"Game.state.w.hosts['{r}'].rules.length"); i = self.js("z => Game.state.w.hosts.router.rules.findIndex(r => [r.from, r.to, r.port].join() === z)", f"{f['from']},{f['to']},{f['port']}"); [self.hit(f'[data-move="{r}|{x}|1"]') for x in range(i, n - 1)]
        elif k == 'forward': toggle(r, f'hosts|{r}|forwards|0|on')
        elif k == 'login': self.dev(r); self.field(f'sets|{r}|pass', 'Old-Bikes-Ring-46')
        elif k == 'record': self.dev(r); self.fields('hosts|router|names', goal, ['intranet.internal'])
        elif k in ('peer', 'vkey', 'vnet'): self.dev(r); self.fields(f'hosts|{r}|vpn', goal, {'peer': ['peer'], 'vkey': ['key'], 'vnet': ['net', 'mask']}[k])
        elif k == 'srvip':
            self.dev('srv')
            if self.js("Game.state.w.hosts.srv.ifs[0].mode") != 'static': self.hit('[name=cfgmode][value=static]')
            self.fields('hosts|srv|ifs|0', goal, ['ip', 'mask', 'gw'])
        elif k == 'service': toggle('srv', 'hosts|srv|services|0|on')
        elif k == 'cert': self.dev('srv'); self.hit('[data-renew=srv]')
        elif k.startswith('ios'):
            d = f['d']; self.dev(d); T = "Texts[document.documentElement.lang].tickets[Game.level.id].steps['%s'].solution" % s
            for c in self.js("[...%s.join(' ').matchAll(/<code>(.*?)<.code>/g)].map(m => m[1])" % T): self.line(c)
        elif k == 'fwdnew':
            self.dev(r); self.hit('[data-publish=router]'); i = self.js('Game.state.w.hosts.router.forwards.length') - 1; self.field(f'hosts|router|forwards|{i}|port', '443'); self.field(f'hosts|router|forwards|{i}|to', f['to']); self.field(f'hosts|router|forwards|{i}|inner', '443')
        elif k == 'fwdto': self.dev(r); i = self.js('Game.state.w.hosts.router.forwards.findIndex(x => x.port === 443)'); self.fields(f'hosts|router|forwards|{i}', goal, ['to'])
        elif k == 'fwdout': self.dev(r); i = self.js('Game.state.w.hosts.router.forwards.findIndex(x => x.port === 3389)'); self.hit(f'[data-drop="router|{i}"]')
        elif k in ('ra', 'sixnet'): self.dev(r); self.fields(net + '|v6', goal, ['on' if k == 'ra' else 'net'])
        elif k == 'sixwall': self.dev(r); self.field('hosts|router|wall6', True)
        elif k == 'sixpc': self.open(pc, 'net'); self.hit('#f-six'); self.hit('.set button.main')
        elif k == 'cut': self.dev(r); self.fields(net, goal, ['ip', 'mask']); self.fields(net + '|pool', goal, ['from', 'to'])
        elif k == 'cutpc': self.open(pc, 'net'); self.settings([('mode', 'dhcp'), ('dns', 'dhcp')])
        else: check(f'  no way to repair {k}', False)
    def line(self, text):
        """One command at a switch. Returns what the switch says to it"""
        self.page.fill('#cmd', text); self.page.press('#cmd', 'Enter'); return self.js("(() => { const l = Game.state.ios[Game.state.dev || Object.keys(Game.level.admin)[0]].out, i = l.findLastIndex(x => Array.isArray(x)); return l.slice(i + 1).join('\\n'); })()")

    # ----- More networking: what goes wrong at the first try
    def lan(self):
        p = self.page; N = 'Texts[document.documentElement.lang].nw'; prompt = lambda: p.inner_text('.ios label'); now = lambda: p.input_value('#cmd'); note = lambda n: p.inner_text(f'[data-note="{n}"]')
        self.start('w1'); self.dev('sw'); check('the command line starts without rights', prompt() == 'switch-1>'); said = self.line('configure terminal'); check('it says that enable is missing', '^' in said and 'enable' in said, said); self.hit('[data-ios=enable]'); check('a button types the command', prompt() == 'switch-1#')
        p.fill('#cmd', 'sh vl'); self.hit('[data-iokey=tab]'); check('Tab completes a word', now() == 'sh vlan ', now()); p.focus('#cmd'); p.keyboard.press('End'); p.keyboard.type('br'); p.keyboard.press('Tab'); check('the Tab key as well', now() == 'sh vlan brief ', now()); p.keyboard.press('Enter'); check('the list is there', 'Gi0/7' in p.inner_text('#out') and now() == '')
        p.keyboard.press('ArrowUp'); check('the arrow key brings the last command back', now().strip() == 'sh vlan brief', now()); p.fill('#cmd', ''); self.hit('[data-iokey=up]'); check('the button goes one further back', now().strip() == 'enable', now())
        p.fill('#cmd', 'show '); p.focus('#cmd'); p.keyboard.press('End'); p.keyboard.press('?'); check('the question mark explains, and the text stays', now() == 'show ' and self.js(N + ".ios.help.word['vlan']") in p.inner_text('#out'), now()); p.fill('#cmd', 'show interfaces '); self.hit('[data-ios="?"]'); check('with the button, too', now() == 'show interfaces ' and self.js(N + ".ios.help.word['status']") in p.inner_text('#out'), now())
        p.fill('#cmd', ''); self.line('conf t'); self.hit('[data-ios="interface gi0/"]'); check('a button can also write only the beginning', now() == 'interface gi0/' and p.evaluate("document.activeElement.id") == 'cmd'); p.keyboard.press('End'); p.keyboard.type('7'); p.keyboard.press('Enter'); check('a port is chosen', prompt() == 'switch-1(config-if)#', prompt()); said = self.line('show vlan brief'); check('it says that do is missing', 'do' in said.split('\n')[-1], said)
        self.line('switchport access vlan 10'); check('the PC is in the office network at once', self.layers('pc1') == 'ooooooo', self.layers('pc1')); p.focus('#cmd'); p.keyboard.press('Control+z'); check('Ctrl+Z leads out', prompt() == 'switch-1#', prompt()); self.ask(); check('without saving it is not finished', p.locator('.win').count() == 0 and self.said() == self.js("Texts[document.documentElement.lang].tickets.w1.never.unsaved"), self.said())
        p.wait_for_timeout(600); p.reload(); self.start('w1'); self.dev('sw'); check('the command line survives a reload', prompt() == 'switch-1#' and 'switchport access vlan 10' in p.inner_text('#out')); self.hit('#lang'); check('and a change of language', 'switchport access vlan 10' in p.inner_text('#out')); self.hit('#lang'); check('the lines are at the end', self.js("(o => o.scrollHeight - o.scrollTop - o.clientHeight < 3)(document.querySelector('#out'))"))
        self.line('wr'); self.win('w1')
        self.start('w6'); self.dev('sw'); self.line('en'); p.fill('#cmd', 'half typed'); self.dev('f2'); check('every switch has its own command line', prompt() == 'switch-2>' and now() == '' and p.inner_text('#out').strip() == '', [prompt(), now()]); self.dev('sw'); check('the first one is as it was', prompt() == 'switch-1#'); self.hit('#tomenu')
        F = 'hosts|router|forwards|'; self.start('w2'); check('customers are shown as a problem', p.locator('.who span.bad').count() == 1); self.ask(); check('a customer calls', self.said().endswith(self.js("Texts[document.documentElement.lang].reply.noshop")), self.said()); self.dev('router'); self.hit('[data-publish=router]'); check('a new entry, the first field is ready', p.evaluate("document.activeElement.dataset.cfg") == F + '1|port' and note('publish router 1') == self.js(N + '.fill'))
        p.fill(f'[data-cfg="{F}1|port"]', '99999'); p.press(f'[data-cfg="{F}1|port"]', 'Tab'); check('a wrong port is refused', p.locator('.err:visible').count() == 1 and self.js('Game.state.w.hosts.router.forwards[1].port') == '', p.locator('.err:visible').count()); self.field(F + '1|port', '443'); check('the message is gone', p.locator('.err:visible').count() == 0)
        self.field(F + '1|to', '192.168.10.99'); check('nobody lives there', note('publish router 1') == self.js(N + '.fail.nobody'), note('publish router 1')); self.field(F + '1|to', '192.168.10.30'); check('now it is open', p.locator('.who span.ok').count() == 1 and '443' in note('publish router 1')); self.ask(); check('too much is still open', self.said() == self.js("Texts[document.documentElement.lang].tickets.w2.never.fwdmore"), self.said()); self.hit('[data-drop="router|0"]'); self.win('w2')
        self.start('w3'); self.open('pc1', 'web'); self.web('portal.example.com', False); check('the browser does not find the name', 'ERR_NAME_NOT_RESOLVED' in p.inner_text('.page')); self.hit('[data-app=cmd]'); out = self.cmd('ipconfig'); check('only an fe80 address', 'fe80::' in out and '2001:' not in out, out); check('but nslookup knows the name', '2001:db8:80::80' in self.cmd('nslookup portal.example.com')); self.dev('router'); self.field('hosts|router|ifs|0|v6|on', True); self.open('pc1', 'web'); self.web('portal.example.com', True)
        self.open('pc2', 'net'); check('IPv6 is off here', not p.is_checked('#f-six')); self.hit('#f-six'); self.hit('.set button.main'); check('switched on, the address is there', '2001:db8:10:10:' in p.inner_text('.usage') and p.is_checked('#f-six'), p.inner_text('.usage')); self.win('w3')
        self.start('w8'); self.dev('router'); p.fill('[data-cfg="hosts|router|ifs|0|v6|net"]', '192.168.10.0'); p.press('[data-cfg="hosts|router|ifs|0|v6|net"]', 'Tab'); check('not an IPv6 network', p.locator('.err:visible').count() == 1); p.fill('[data-cfg="hosts|router|ifs|0|v6|net"]', '2001:0db8:10:10::/64'); p.press('[data-cfg="hosts|router|ifs|0|v6|net"]', 'Tab'); check('the long way of writing is understood', self.js('Game.state.w.hosts.router.ifs[0].v6.net') == '2001:db8:10:10::' and p.input_value('[data-cfg="hosts|router|ifs|0|v6|net"]') == '2001:db8:10:10::' and p.locator('.err:visible').count() == 0, p.input_value('[data-cfg="hosts|router|ifs|0|v6|net"]')); self.hit('#tomenu')
        self.start('w5'); self.dev('router'); z = self.js("Game.state.w.hosts.router.ifs.findIndex(f => f.zone === 'servers')"); g = self.js("Game.state.w.hosts.router.ifs.findIndex(f => f.zone === 'guest')"); was = note(f'cut router {g}'); self.field(f'hosts|router|ifs|{z}|ip', '192.168.10.193'); check('the overlap is gone at both networks', was != note(f'cut router {g}') and p.locator(f'[data-note="cut router {g}"].ok').count() == 1 and p.locator(f'[data-note="cut router {z}"].ok').count() == 1, note(f'cut router {g}')); self.hit('#tomenu')

    # ----- only with the help section
    def help1(self): self.guided('t1', 't2', 't3', 't4')
    def help2(self): self.guided('t5', 't6', 't7', 't8')
    def help3(self): self.guided('t9', 't10', 'p50')
    def help4(self): self.guided(*[f'n{n}' for n in range(1, 14)])
    def help5(self): self.guided(*[f'n{n}' for n in range(14, 19)])
    def help6(self): self.guided(*[f'w{n}' for n in range(1, 11)])
    def guided(self, *list):
        p = self.page
        for t in list:
            self.start(t); self.hit('#hint'); n = self.js('Game.level.steps.length'); check(f'{t} hint button opens a step of the chosen person', p.locator('.help > ol > li').count() == self.js('Game.level.steps.filter(s => !s.wave).length') and p.locator('.cur .body p').count() == 1)
            for i in range(n):
                if p.locator('.body [data-reveal="1"]').count(): self.hit('.body [data-reveal="1"]')
                self.hit('.body [data-reveal="2"]'); s = p.locator('.help .cur [data-step]').get_attribute('data-step'); check(f'{t} {s}: says why', p.locator('.help .cur .why').count() == 1 and len(p.inner_text('.help .cur .why')) > 30)
                self.hit('.body [data-go]'); want = self.js(f"Game.level.sys ? 'room' : Game.level.steps.find(s => s.id === '{s}').view"); check(f'{t} {s}: leads to {want}', self.js('Game.state.view') == want); self.tab('help')
                self.hit('.body [data-solve]'); check(f'{t} {s}: done', s in self.done().split() and p.locator('.help > ol > li.done').count() == i + 1, p.locator('.help > ol > li.done').count())
            self.ask(); p.wait_for_selector('.win'); check(f'{t} solved, solutions counted', self.js('[Game.state.hints, Game.state.solutions]') == [n, n], self.js('[Game.state.hints, Game.state.solutions]'))
            self.hit('[data-do=menu]')
        check('menu: all solved', p.locator('.tickets .done').count() == len(list), p.locator('.tickets .done').count())

    # ----- saving, exam, sound, language
    def modes(self):
        p = self.page; self.start('t3'); self.tab('room'); self.plug('red.b'); self.port('sw.5'); self.dev('router'); p.wait_for_timeout(1200); p.reload()
        check('after a reload the ticket can be continued', p.locator('[data-over=t3]').count() == 1 and p.locator('.tickets .done').count() == 0); self.hit('.tickets [data-play=t3]')
        check('cable, page and time are still there', self.js("[Game.state.w.cables.red.b, Game.state.view, Game.state.dev, Game.state.used >= 1]") == ['sw.5', 'dev', 'router', True], self.js("[Game.state.w.cables.red.b, Game.state.view, Game.state.dev, Game.state.used]"))
        self.dev('router'); p.fill('[data-cfg="hosts|router|names|intranet.internal"]', '192.168.10.999'); p.press('[data-cfg="hosts|router|names|intranet.internal"]', 'Tab'); check('a wrong address is refused and explained', p.locator('.wrong').count() == 1 and len(p.inner_text('.f:has(.wrong) .err')) > 5 and self.js("Game.state.w.hosts.router.names['intranet.internal']") == '192.168.10.5')
        self.hit('#tomenu'); used = self.js('Game.state.used'); check('no menu button in the menu', p.locator('#tomenu').is_hidden()); p.wait_for_timeout(1300); now = self.js("() => { document.querySelector('.tickets [data-play=t3]').click(); return Game.state.used; }"); check('the clock stops in the menu', now == used and p.locator('#game').is_visible(), [used, now])
        self.hit('#tomenu'); self.hit('[data-over=t3]'); check('start over', self.js('Game.state.w.cables.red.b') is None); self.hit('#tomenu')
        self.hit('#exam'); self.start('t4'); check('exam: no layers, no hint, no help', p.locator('#osi').is_hidden() and p.locator('#hint').is_hidden() and p.locator('[data-view=help]').count() == 0)
        p.wait_for_timeout(600); p.reload(); check('exam mode is remembered', p.is_checked('#exam')); self.hit('.tickets [data-play=t4]'); check('a running exam stays one', p.locator('#osi').is_hidden())
        self.js('Game.level.steps.forEach(s => s.solve(Game.state.w)); Game.refresh()'); self.ask(); p.wait_for_selector('.win'); check('exam passed', p.locator('.win .note.ok').count() == 1); self.hit('[data-do=menu]'); check('badge in the menu', p.locator('.tickets li', has=p.locator('[data-play=t4]')).inner_text().count('✓') == 1)
        self.hit('#exam'); self.start('t1'); check('normal mode shows the layers again', p.locator('#osi').is_visible())
        self.tab('room'); self.plug('blue.a'); self.port('panel.07'); check('a plug makes a sound', self.js('Sound.last') == 'plug', self.js('Sound.last')); self.hit('#sound'); self.js("Sound.last = ''"); self.plug('blue.a'); check('sound off stays silent', self.js('Sound.last') == ''); p.wait_for_timeout(600); p.reload(); check('sound off is remembered', self.js('Sound.on') is False)
        self.hit('#lang'); check('other language', p.locator('.tickets h4').first.text_content() in ('A loose cable', 'Ein loses Kabel'))
        before = self.js('document.documentElement.dataset.theme'); self.hit('#theme'); check('day and night button', self.js('document.documentElement.dataset.theme') != before)
        self.js("localStorage.setItem('ng-running', '{broken'); localStorage.setItem('ng-solved', '5')"); p.reload(); check('damaged saved data does no harm', p.locator('.tickets [data-play]').count() == self.js("101 + Object.values(Game.groups).reduce((n, g) => n + g.length, 0)"))


    # ----- company levels: every step with real clicks in the administrator's tools
    def __getattr__(self, name):
        kind, n = name.rstrip('0123456789'), name.lstrip('abcdefghijklmnopqrstuvwxyz')
        if n.isdigit() and kind == 'net': return lambda: self.networks(self.share("l.made && l.grade !== 'nw'", 3, int(n)))
        if n.isdigit() and kind == 'nw': return lambda: self.networks(self.share("l.grade === 'nw'", 2, int(n)))
        if n.isdigit() and kind == 'sys': return lambda: self.company(self.share("l.sys && !l.gn && l.id !== 'l30'", 12, int(n)))
        if n.isdigit() and kind == 'ms': return lambda: self.company(self.share("l.grade === 'ms'", 2, int(n)))
        if n.isdigit() and kind == 'hw': return lambda: self.company(self.share("l.grade === 'hw'", 2, int(n)))
        if n.isdigit() and kind == 'ps': return lambda: self.company(self.share("l.grade === 'ps'", 2, int(n)))
        if n.isdigit() and kind == 'day': return lambda: self.tickets(int(n))
        if n.isdigit() and kind == 'do': return lambda: self.guided(*self.share("l.sys", 6, int(n)))
        raise AttributeError(name)
    def share(self, which, parts, n):
        """One of several parts with about the same number of steps"""
        bags = [[0, []] for _ in range(parts)]
        for id, steps in sorted(self.js(f'[...Order.path, ...Object.values(Game.groups).flat()].filter(l => {which}).map(l => [l.id, l.steps.length])'), key=lambda x: -x[1]): b = min(bags, key=lambda x: x[0]); b[0] += steps; b[1].append(id)
        return bags[n][1]
    def solver(self): self.page.add_script_tag(path=str(ROOT / 'tests/solver.js'))
    def beat(self): self.js('new Promise(r => setTimeout(r, 25))')
    def use(self, m):
        p, e = self.page, m['sel']; p.locator(e).first.scroll_into_view_if_needed()
        if m['do'] in ('click', 'tick'): (p.locator(e).first.tap if self.touch else p.locator(e).first.click)()
        elif m['do'] == 'choose': p.select_option(e, str(m['value']))
        elif m['do'] == 'type': p.fill(e, m['value']); p.press(e, 'Tab')
        else:
            for (n, tag), v in zip(m['names'], m['value']):
                f = f'{e} [name={n}]'
                if tag == 'SELECT': p.select_option(f, v)
                elif p.get_attribute(f, 'type') != 'hidden': p.fill(f, v)
            self.hit(f'{e} button')
        self.beat()
    def goto(self, s, alone=False):
        """Open the step in the help section and let it lead to the tool"""
        p = self.page
        if alone:   # without the help section: it would say that another call comes first
            self.js("id => { const S = Game.state, L = Game.level, s = L.steps.find(x => x.id === id); if (s.p.u && L.pcs.includes(s.p.u)) S.host = s.p.u; S.ui = { ...S.ui, group: '', comp: '', gpo: '', ...s.ui, tool: s.tool, msg: null }; Game.show('room'); }", s); return self.beat()
        self.tab('help')
        if not p.locator(f'li:has([data-step="{s}"]) .body').count(): self.hit(f'[data-step="{s}"]')
        if p.locator('.body [data-reveal="2"]').count(): self.hit('.body [data-reveal="2"]')
        self.hit('.body [data-go]'); self.beat()
    def finish(self, s, name):
        """Click until the step is done"""
        for _ in range(14):
            m = self.js(f"Solver.next('{s}')")
            if m == 'done': return True
            if not m: break
            self.use(m)
            if self.page.locator('.msg.bad').count() and self.js('!Game.state.w.bug'): check(f'{name}: {m.get("op") or m["sel"]} accepted', False, self.page.inner_text('.msg'))
        return False
    def type(self, line):
        self.page.fill('#cmd', line); self.page.press('#cmd', 'Enter'); self.beat(); return self.page.inner_text('#out')
    def byhand(self, order=None):
        p, t = self.page, self.js('Game.level.id'); steps = self.js("Game.level.steps.map(s => [s.id, s.tool, s.p.due || 0, s.k === 'svclock' ? Game.state.w.srv[s.p.m].svc[s.p.s].acct : ''])")
        for s, tool, due, locked in sorted(steps, key=lambda x: x[2]) if order else steps:
            if self.js(f"Game.level.steps.find(s => s.id === '{s}').done(Game.state.w)"): continue
            self.goto(s); check(f'{t} {s}: leads to {tool}', self.js('Console.toolNow(Game.level, Game.state.ui)') == tool and p.is_visible('.adm'))
            if locked and tool != 'ps':   # the account of the service first, that is in another tool
                self.hit('[data-tool=ad]'); self.hit('.work [data-ui^="ou|IT;"]'); self.hit(f'.work [data-ui="user|{locked}"]'); self.hit(f'.work [data-op="unlock|{locked}"]'); self.beat(); self.goto(s)
            if tool in ('ps', 'sh'):
                for c in self.js(f"Desk.texts(Texts[document.documentElement.lang], Game.level).steps['{s}'].solution.join(' ').match(/<code>.*?<\\/code>/g).map(x => {{ const d = document.createElement('i'); d.innerHTML = x; return d.textContent; }})"): out = self.type(c)
                check(f'{t} {s}: done by command', s in self.done().split(), out[-300:])
            else: check(f'{t} {s}: done by hand', self.finish(s, f'{t} {s}'), self.js(f"Solver.next('{s}')"))
    def company(self, levels):
        p = self.page; self.solver()
        for t in levels:
            self.start(t); check(f'{t}: somebody has a problem, or there are work orders', p.locator('.calls > li:not(.done), .orders > li:not(.done)').count() > 0)
            self.ask(); check(f'{t}: not solved at the start', p.locator('.win').count() == 0 and len(self.said()) > 10, self.said())
            self.byhand(); self.ask(); check(f'{t} solved by hand', p.locator('.win').count() == 1, [self.said(), self.js('JSON.stringify(SysLevels.gaps(Game.level, Game.state.w))')])
            if t == 'l20': check('l20: whoever follows the help section is on time everywhere', p.locator('.medal.gold1').count() == 1, self.js('Game.state.closed'))
            if t == 'c11': check('c11: few changes give the medal', p.locator('.medal.gold1').count() == 1 and self.js('Game.state.w.n') <= 11, self.js('Game.state.w.n')); print('    changes:', self.js('Game.state.w.n'))
            check(f'{t}: result lists all faults', p.locator('.win li').count() == self.js('Game.level.steps.length')); self.hit('[data-do=menu]')
        check('menu: all solved', p.locator('.tickets .done').count() == len(levels), p.locator('.tickets .done').count())

    # ----- the open PC
    def inside(self):
        p = self.page; self.solver(); H = 'Texts[document.documentElement.lang].sys'; msg = lambda: p.inner_text('.adm .msg'); hw = lambda u: self.js(f'Game.state.w.pcs.{u}.hw')
        op = lambda o: (self.hit(f'.work [data-op="{o}"]'), self.beat()); part = lambda x: (self.hit(f'.hwr [data-ui="part|{x}"]'), self.beat()); err = lambda k: p.locator('.msg.bad').count() == 1 and msg() == self.js(f'{H}.err.{k}')
        self.start('h2'); self.tab('room'); check('the PC of the first caller is open in the tool', self.js('Console.toolNow(Game.level, Game.state.ui)') == 'hw' and p.locator('.pcpic').count() == 1)
        check('closed case: only the parts that can be reached', p.locator('.hwr [data-ui^="part|"]').count() == 4); op('hwopen|eva'); check('not while there is power in it', err('hwlive')); op('hwoff|eva'); op('hwopen|eva'); check('all eight parts', p.locator('.hwr [data-ui^="part|"]').count() == 8)
        part('mem'); op('hwseat|eva|mem|3'); check('bare metal first', err('hwstatic') and not hw('eva')['mem'][3]['seat']); op('hwearth|eva'); check('three ticks', p.locator('.safe .chk.on').count() == 3)
        for kind, k in (('ddr4', 'hwnotch'), ('so', 'hwshort')): p.select_option('[data-pick="hwput|eva|0"]', kind); self.beat(); check(f'memory that does not fit: {kind}', err(k) and hw('eva')['mem'][0] is None)
        op('hwstart|eva'); check('it beeps, on the page and in the speaker', self.js(f'{H}.hw.beep.mem') in msg() and self.js('Sound.last') == 'beepmem', [msg(), self.js('Sound.last')]); check('the lamp on the board says DRAM', p.locator('.pcpic .lamp.on').count() == 1 and 'DRAM' in p.inner_text('.hwstate'))
        op('hwoff|eva'); op('hwseat|eva|mem|3'); check('not done before it was switched on', 'hwmem' not in self.done().split()); op('hwstart|eva'); check('done, and the case is closed again', 'hwmem' in self.done().split() and not hw('eva')['open'], self.done())
        check('one more person can work', self.js(f"{H}.say.works('Eva')") in msg(), msg()); self.hit('.who [data-host=david]'); self.beat(); check('a click on a person shows that PC', 'David' in p.locator('.hw select[data-go=m] option:checked').inner_text())
        p.locator('.pcpic [data-part=screen] .touch').first.dispatch_event('click'); self.beat(); check('a click on the drawing opens the part', self.js('Game.state.ui.part') == 'screen' and p.locator('.pcpic .sel').count() == 1)
        self.hit('[data-tool=pc]'); p.select_option('.work select[data-go=m]', 'david'); self.beat(); check('no answer over the network', self.js(f'{H}.hw.gothere') in p.inner_text('.work')); self.hit('[data-tool=hw]'); self.beat()
        op('hwoff|david'); p.wait_for_timeout(1200); p.reload(); self.solver(); self.hit('.tickets [data-play=h2]' if p.is_visible('.tickets [data-play=h2]') else '.chapter:has([data-play=h2]) summary')
        if self.js('!Game.level'): self.hit('.tickets [data-play=h2]')
        self.tab('room'); check('the open work is saved', hw('david')['pulled'] and 'hwmem' in self.done().split(), hw('david')); p.select_option('.work select[data-go=m]', 'david'); self.beat(); op('hwstart|david'); self.ask(); check('ticket 2 solved', p.locator('.win').count() == 1, self.said())
        self.hit('.win [data-play=h3]'); check('the next ticket of the group comes after it', self.js('Game.level.id') == 'h3'); self.hit('#tomenu')
        self.start('h5'); self.tab('room'); p.select_option('.work select[data-go=m]', 'henry'); self.beat(); part('bat'); op('hwclock|henry'); self.js("Game.level.steps.filter(s => s.k !== 'hwbat').forEach(s => s.solve(Game.state.w)); Game.refresh()"); self.ask(); check('only setting the clock is not enough: the battery is still empty', p.locator('.win').count() == 0 and self.js(f"{H}.excess.hwbat('Henry')")[:20] in self.said(), self.said()); self.hit('#tomenu')
        self.start('h8'); self.tab('room'); p.select_option('.work select[data-go=m]', 'clara'); self.beat(); [op(f'hw{x}|clara') for x in ('off', 'earth', 'open')]; part('disk'); op('hwnew|clara|ssd'); check('no new disk before the documents are saved', err('hwsave') and hw('clara')['ssd']['state'] == 'worn'); self.hit('#tomenu')
        self.start('h7'); self.tab('room'); p.select_option('.work select[data-go=m]', 'anna'); self.beat(); [op(f'hw{x}|anna') for x in ('off', 'earth', 'open')]; part('mem'); op('hwtake|anna|1'); op('hwstart|anna'); self.js("Game.level.steps.filter(s => s.k !== 'hwram').forEach(s => s.solve(Game.state.w)); Game.refresh()"); op('hwmemtest|anna'); check('one module at a time shows the broken one', self.js(f'{H}.hw.memok') in p.inner_text('.onepart'), p.inner_text('.onepart'))
        self.ask(); check('half of the memory is not a repair', p.locator('.win').count() == 0 and len(self.said()) > 20, self.said()); p.select_option('[data-pick="hwput|anna|1"]', 'new'); self.beat(); check('and not while it is running', err('hwlive')); op('hwoff|anna'); p.select_option('[data-pick="hwput|anna|1"]', 'new'); self.beat(); op('hwstart|anna'); self.ask(); check('ticket 7 solved', p.locator('.win').count() == 1, self.said()); self.hit('[data-do=menu]')
        self.start('h10'); self.tab('room'); op('hwearth|greta'); part('cpu'); op('hwcpu|greta'); op('hwcool|greta'); check('paste first', err('hwnopaste')); op('hwstart|greta'); check('never without a cooler', err('hwnocool')); self.hit('#tomenu')
        check('the group in the menu counts', p.locator('[data-chapter=hw] summary i').inner_text() == '2/10', p.locator('[data-chapter=hw] summary i').inner_text())

    # ----- commands only
    def shell(self):
        p = self.page; self.solver(); H = 'Texts[document.documentElement.lang].sys'; box = lambda: p.inner_text('.cmdbox b'); val = lambda: p.input_value('#cmd'); calls = lambda: (self.tab('calls'), self.beat()); room = lambda: self.tab('room') if self.touch else None
        self.start('k1'); calls(); check('the counter stands at 0', box() == '0' and '6' in p.inner_text('.cmdbox p')); room(); check('only PowerShell', p.locator('.apps [data-tool]').count() == 1)
        p.fill('#cmd', 'unl'); p.press('#cmd', 'Tab'); check('Tab completes the command', val() == 'Unlock-ADAccount', val()); check('and the cursor stays in the line', self.js("document.activeElement.id") == 'cmd')
        p.fill('#cmd', 'Search-ADAccount -l'); self.hit('[data-term=tab]'); check('the button does the same', val() == 'Search-ADAccount -LockedOut', val())
        p.press('#cmd', 'Enter'); self.beat(); check('the locked account is found', 'anna' in p.inner_text('#out').lower()); self.hit('[data-term=up]'); check('the last command comes back', val() == 'Search-ADAccount -LockedOut', val()); p.fill('#cmd', '')
        self.hit('[data-quick="Get-Help"]'); self.beat(); self.type('Get-Help Unlock-ADAccount'); check('help with an example', 'Unlock-ADAccount anna' in p.inner_text('#out')); self.type('Get-Command *Spooler*'); self.type('Unlock-ADAcount anna'); check('a mistyped command gets an answer', 'Unlock-ADAcount' in p.inner_text('#out'))
        calls(); check('only one command has counted', box() == '1', box()); room(); self.type('Unlock-ADAccount anna'); check('first fault repaired', 'locked' in self.done().split())
        p.fill('#cmd', ''); p.press('#cmd', 'Tab'); check('Tab in an empty line goes on to the next button', self.js("document.activeElement.id") != 'cmd')
        p.wait_for_timeout(1200); p.reload(); self.solver(); self.js("document.querySelectorAll('details').forEach(d => { d.open = true; })"); self.hit('.tickets [data-play=k1]') if p.is_visible('.tickets [data-play=k1]') else None; calls(); check('the count is saved', box() == '2', box())
        room(); self.type('Invoke-Command FS1 { Set-Service Spooler -StartupType Automatic }'); self.type('Invoke-Command FS1 { Start-Service Spooler }'); self.ask(); check('solved with four commands: the medal', p.locator('.win').count() == 1 and p.locator('.medal.gold1').count() == 1 and '4' in p.inner_text('.medal'), self.said()); self.hit('[data-do=menu]')
        self.js("document.querySelectorAll('details').forEach(d => { d.open = true; })"); check('the medal is in the menu', self.js(f'{H}.only.got') in p.inner_text('li:has([data-play=k1])')); check('the group counts', p.locator('[data-chapter=ps] summary i').inner_text() == '1/10')
        self.start('k1'); self.hit('#hint') if p.locator('#hint').count() else None; self.js("Game.level.steps.forEach(s => s.solve(Game.state.w)); Game.state.hints = 1; Game.refresh()"); self.ask(); check('with a hint there is no medal', p.locator('.medal:not(.gold1)').count() == 1 and self.js(f'{H}.only.helped') in p.inner_text('.medal')); self.hit('.win [data-play=k2]'); check('the next ticket of the group comes after it', self.js('Game.level.id') == 'k2'); self.hit('#tomenu')
        check('an older medal is kept', self.js("JSON.parse(localStorage.getItem('ng-solved')).k1.medal") == 1)
        self.start('k9'); room(); check('Linux and PowerShell side by side', p.locator('.apps [data-tool]').count() == 2); self.hit('#tomenu')
        for _ in range(2):
            self.js("document.querySelectorAll('details').forEach(d => { d.open = true; })"); self.hit('[data-random="4"]'); self.byhand(); self.ask(); check('random ticket with commands only solved', p.locator('.win').count() == 1 and self.js('Game.level.only') and self.js('Game.level.steps.length') == 4, self.said()); self.hit('[data-do=menu]')

    # ----- Microsoft 365
    def cloud(self):
        p = self.page; self.solver(); H = 'Texts[document.documentElement.lang].sys'; msg = lambda: p.inner_text('.adm .msg'); U = lambda u: self.js(f'Game.state.w.users.{u}'); ticks = lambda: p.locator('.msrun .done').count(); done = lambda s: s in self.done().split()
        op = lambda o: (self.hit(f'.work [data-op="{o}"]'), self.beat()); page = lambda x: (self.hit(f'.mspages [data-ui="part|{x}"]'), self.beat()); err = lambda k: p.locator('.msg.bad').count() == 1 and msg() == self.js(f'{H}.err.{k}')
        pick = lambda o, v: (p.select_option(f'.work [data-pick="{o}"]', v), self.beat()); person = lambda u: (p.select_option('.work select[data-go=user]', u), self.beat()); rest = lambda k: self.js(f"Game.level.steps.filter(s => s.k !== '{k}').forEach(s => s.solve(Game.state.w)); Game.refresh()")
        self.start('m1'); self.tab('room'); check('the caller is chosen in the tool', self.js('Console.toolNow(Game.level, Game.state.ui)') == 'ms' and p.locator('.work select[data-go=user]').input_value() == 'henry'); check('five pages, the written order beside it', p.locator('.mspages button').count() == 5 and p.locator('.msrun li').count() == 6 and ticks() == 0)
        op('mstap|henry'); check('no pass before the call back', err('mswho') and not U('henry')['tap']); op('mscall|henry'); check('called back: first tick', ticks() == 1 and p.locator('.msg.ok').count() == 1, msg()); op('msset|henry'); check('no app before the pass', err('msnotap'))
        self.hit('.who [data-host=anna]'); self.beat(); check('a click on a person shows that account', p.locator('.work select[data-go=user]').input_value() == 'anna'); person('henry')
        op('msclose|henry'); op('msdel|henry|0'); check('signed out, lost phone deleted', done('msrevoke') and done('mslost') and ticks() == 3, self.done()); op('mstap|henry'); op('msset|henry'); check('the app is set up, Henry can work', done('msapp') and self.js(f"{H}.say.works('Henry')") in msg(), msg())
        op('mswipe|henry|1'); check('a private phone is never reset completely', err('msprivate') and not done('msretire')); p.wait_for_timeout(1200); p.reload(); self.solver(); self.hit('.tickets [data-play=m1]' if p.is_visible('.tickets [data-play=m1]') else '.chapter:has([data-play=m1]) summary')
        if self.js('!Game.level'): self.hit('.tickets [data-play=m1]')
        self.tab('room'); check('the open work is saved', done('msapp') and not done('msretire') and U('henry')['met'], self.done()); person('henry'); op('msgone|henry|1'); check('every point has a tick', ticks() == 6); self.ask(); check('cloud 1 solved', p.locator('.win').count() == 1, self.said())
        self.hit('.win [data-play=m2]'); check('the next ticket of the group comes after it', self.js('Game.level.id') == 'm2'); self.tab('room'); person('lea'); op('mslic|lea'); check('first the country, then the licence', err('msnoloc')); self.hit('#tomenu')
        self.start('m4'); self.tab('room'); page('mail'); op('msfree|0'); check('a fake mail is not released', err('msphish')); op('mskill|1'); check('a real one is not deleted', err('msgoodmail')); op('msdns|dmarc'); check('DMARC comes last', err('msdkimfirst')); self.hit('#tomenu')
        self.start('m5'); self.tab('room'); page('log'); check('the log names person and number', all(x in p.inner_text('.events') for x in ('Ben Koch', '53003', '53000'))); pick('msrule|place', 'off'); rest('mstrip'); self.ask(); check('switching the rule off is no solution', p.locator('.win').count() == 0 and self.js(H + '.ms.rule.place') in self.said(), self.said())
        pick('msrule|place', 'on'); pick('mstrip', 'ben'); self.ask(); check('cloud 5 solved', p.locator('.win').count() == 1, self.said()); self.hit('[data-do=menu]')
        self.start('m6'); self.tab('room'); page('files'); self.hit('.work [data-ui="team|Support"]'); self.beat(); op('msver|Support|month'); check('not the oldest version', err('mstooold')); self.hit('.work [data-ui="team|Sales"]'); self.beat(); pick('msguest|Sales', 'home'); check('no guest with a private address', err('mshome')); self.hit('#tomenu')
        self.start('m8'); self.tab('room'); person('paul'); op('mslic|paul'); check('the mailbox first, then the licence', err('msfirstbox')); page('firm'); op('msbuy'); check('no new licence while one is unused', err('msunused')); pick('msrole|kim', 'none'); check('the last administrator stays', err('mslast')); self.hit('#tomenu')
        self.start('m9'); self.tab('room'); page('mail'); op('mslimit|greta'); check('no sending while the stranger is still in', err('msdirty') and ticks() == 0); page('firm'); op('msapp|0'); check('an app that the company needs stays', err('msneeded')); self.hit('#tomenu')
        check('the group in the menu counts', p.locator('[data-chapter=ms] summary i').inner_text() == '2/10', p.locator('[data-chapter=ms] summary i').inner_text())

    # ----- the hint button in every level and for every person
    def hints(self):
        self.solver()
        for n in range(8):
            bad = self.js('''n => { const bad = []; let count = 0, all = [...new Set([...Order.path, ...Kit.levels])].filter((l, i) => i % 8 === n);
              for (const l of all) { Game.play(l.id, true); const S = Game.state, L = Game.level, seen = {}, order = ['calls', 'build', 'spread', 'silent'].includes(L.special) || L.run || L.grade === 'hw' || !L.steps[0].k; if (S.talk) S.talk.open = false; if (L.special === 'silent') continue;
                for (const pc of L.pcs) { S.host = pc; const look = w => { const x = (L.sys ? SysLevels.works(L, w) : Kit.works(L, w)).find(x => x.pc === pc); return x.ok ? '' : JSON.stringify([x.bad && x.bad.code, x.tests.map(t => [t.ok, t.r && t.r.code])]); }, now = look(S.w); if (!now) continue;
                  document.querySelector('#hint').click(); count++; const s = L.steps.find(s => s.id === S.open), first = L.steps.find(s => !s.done(S.w)); if (!s) { bad.push(l.id + ' ' + pc + ' no hint'); continue; } if (order && s !== first) bad.push(l.id + ' ' + pc + ' not the first one: ' + s.id);
                  /* it must also be possible right now, with the tools as they are */
                  if (L.sys && !seen[s.id] && !['ps', 'sh', 'hw'].includes(s.tool) && s.k !== 'svclock') { seen[s.id] = 1; Object.assign(S.ui, { group: '', comp: '', gpo: '' }, s.ui, { tool: s.tool, msg: null }); const way = Solver.plan(s.id); if (!way || way === 'done') bad.push(l.id + ' ' + pc + ' ' + s.id + ' is not possible yet'); }
                  const w = JSON.parse(JSON.stringify(S.w)); s.solve(w); if (order || look(w) !== now) continue;
                  if (L.steps.some(s => { if ((s.here && !s.here(S.w)) || (s.kind && s.kind.wait && s.kind.wait(S.w))) return false; const w = JSON.parse(JSON.stringify(S.w)); try { s.solve(w); } catch (e) { return false; } return s.done(w) && look(w) !== now; })) bad.push(l.id + ' ' + pc + ' ' + s.id); } }
              Game.menu(); return [count, bad]; }''', n)
            check(f'hints {n + 1} of 8: about the fault of the chosen person, and possible right now ({bad[0]} people)', bad[0] > 20 and not bad[1], bad[1])

    # ----- the special levels
    def special(self):
        p = self.page; self.solver()
        self.start('l20'); self.byhand(True); self.ask(); p.wait_for_selector('.win'); check('20: every call on time gives the medal', p.locator('.medal.gold1').count() == 1, self.js('Game.state.closed')); self.hit('[data-do=menu]')
        H = 'Texts[document.documentElement.lang].sys'; due = lambda i: p.locator('.dues li').nth(i).inner_text(); calls = lambda: (self.tab('calls'), self.beat()); tool = lambda t: (self.tab('room'), self.hit(f'[data-tool={t}]'), self.beat()); op = lambda o: (self.hit(f'.work [data-op="{o}"]'), self.beat())
        self.start('l20'); self.hit('#hint'); check('20: the first hint is about the most urgent call', self.js('Game.state.open') == 'svcdown', self.js('Game.state.open')); calls(); check('20: the most urgent call is at the top', self.js(f'{H}.due.by(1, 10)') in due(0) and self.js(f'{H}.due.by(10, 10)') in due(9), [due(0), due(9)])
        tool('svc'); op('start|dc1|dhcp'); check('20: the game says that the start type is missing', self.js(f'{H}.say.manual') in p.inner_text('.adm .msg'), p.inner_text('.adm .msg')); calls(); check('20: the network is back, so the call is on time, and the rest is named', self.js(f'{H}.due.ok') in due(0) and self.js(f'{H}.due.rest') in due(0) and p.locator('.dues .done').count() == 0, due(0))
        tool('pr'); p.locator('.work [data-op^="cancel"], .work [data-op^="dequeue"]').first.click(); self.beat(); calls(); check('20: still on time after the next repair', p.locator('.dues .shut').count() == 0 and self.js(f'{H}.due.ok') in due(0) and p.locator('.dues .done').count() == 1, [due(0), due(1)])
        tool('svc'); self.js("Solver") and self.finish('svcdown', 'l20'); calls(); check('20: now it is really done', p.locator('.dues .done').count() == 2 and self.js(f'{H}.due.rest') not in due(0)); self.hit('#tomenu')
        self.js("Game.play('l20', true)"); order = ['locked', 'svcdown', 'queue', 'sharegone', 'disabled', 'nogroup', 'badpw', 'hog', 'trust', 'pcdisk']
        for s in order: self.goto(s, True); check(f'20: {s} by hand', self.finish(s, 'l20 late'), self.js(f"Solver.next('{s}')"))
        self.ask(); p.wait_for_selector('.win'); check('20: the wrong call first costs the medal', p.locator('.medal:not(.gold1)').count() == 1 and self.js('Desk.late(Game.level, Game.state.closed).length') == 5, [p.inner_text('.medal'), self.js('Game.state.closed')]); self.hit('[data-do=menu]')
        # whoever only uses the help section is on time, whichever step is opened: first the steps from the bottom to the top, always as the help section says
        self.start('l20'); self.tab('help'); check('20: the box above names the next call and its deadline, not the chosen person', self.js(f'{H}.due.next') in p.inner_text('.help .now') and self.js(f'{H}.due.by(1, 10)') in p.inner_text('.help .now'), p.inner_text('.help .now'))
        check('20: every step shows its deadline', p.locator('.help .head small').all_inner_texts()[9].endswith(self.js(f'{H}.due.by(10, 10)')), p.locator('.help .head small').all_inner_texts()[9])
        for i in range(10):
            s = p.locator('.help > ol > li:not(.done) .head').last.get_attribute('data-step')
            if p.locator(f'.help .head[data-step="{s}"][aria-expanded=true]').count() == 0: self.hit(f'.help .head[data-step="{s}"]')
            self.hit('.body [data-reveal="2"]') if p.locator('.body [data-reveal="2"]').count() else None
            if i < 7: check(f'20: {s} is not next, so the solution says which call comes first', p.locator('.body .first').count() == 1 and p.locator('.body [data-solve], .body [data-go]').count() == 0 and self.js('Texts[document.documentElement.lang].help.firstWhy.late') in p.inner_text('.body .first'), p.inner_text('.help .body'))
            if p.locator('.body .first').count(): self.hit('.body [data-step]'); self.hit('.body [data-reveal="2"]') if p.locator('.body [data-reveal="2"]').count() else None; b = p.locator('.help .head[aria-expanded=true]').bounding_box(); check('20: the button shows the other step', p.locator('.body .first').count() == 0 and b and 0 <= b['y'] < p.viewport_size['height'], b)
            self.hit('.body [data-solve]')
            if self.js('Game.state.view') != 'help': self.tab('help')
        self.ask(); p.wait_for_selector('.win'); check('20: whoever only follows the solutions has all ten calls on time', p.locator('.medal.gold1').count() == 1, self.js('Game.state.closed')); self.hit('[data-do=menu]')
        self.start('l40'); self.tab('help'); self.hit('.help .head[data-step=restore]'); check('70: first disconnect the infected PC', self.js("Texts[document.documentElement.lang].help.firstWhy.spread") in p.inner_text('.body .first')); self.hit('.body [data-step]'); check('70: the button opens that step', p.locator('.help .head[data-step=isolate][aria-expanded=true]').count() == 1); self.hit('#tomenu')
        self.start('c11'); self.tab('help'); self.hit('.help .head[data-step=certbind]'); check('40: a step that isn’t possible yet names the one it needs', self.js("Texts[document.documentElement.lang].help.firstWhy.needs") in p.inner_text('.body .first')); self.hit('#tomenu')
        self.start('l30'); check('30: no domain yet', self.js('Game.state.w.dom') in (False, None))
        for s in self.js('Game.level.steps.map(s => s.id)'):
            self.goto(s)
            if s == 'b_dhcp': self.hit('[data-tool=sm]'); p.select_option('[data-pick="role|dc1"]', 'dhcp'); self.beat(); self.hit('[data-tool=dhcp]')
            if s == 'b_gpo':
                for team in ('Sales', 'Support'):
                    self.hit(f'.tree [data-ui="ou|{team};gpo|"]'); p.fill('[data-run=gnew] [name=a]', 'Drive ' + team); self.hit('[data-run=gnew] button'); self.beat(); e = '.work [data-cfg$="|set|drive"]'; p.fill(e, '\\\\FS1\\' + team); p.press(e, 'Tab'); self.beat()
                    self.hit(f'.tree [data-ui="ou|{team};gpo|"]'); p.select_option(f'[data-pick="glink|{team}"]', label='Drive ' + team); self.beat()
                check('30 b_gpo: done by hand', s in self.done().split(), self.js('JSON.stringify(Game.state.w.gpo)'))
            else: check(f'30 {s}: done by hand', self.finish(s, s), self.js(f"Solver.next('{s}')"))
        self.ask(); check('30: the new company works', p.locator('.win').count() == 1, self.said()); self.hit('[data-do=menu]')
        self.start('l40'); self.tab('room'); before = self.js("Object.values(Game.state.w.shares).filter(s => s.enc).length"); self.hit('[data-tool=pc]'); p.select_option('.work select[data-go=m]', 'anna'); [self.hit('[data-op="sync|anna"]') for _ in range(2)]
        check('40: waiting costs a folder, and the game says so', self.js("Object.values(Game.state.w.shares).filter(s => s.enc).length") == before + 1 and p.locator('.msg.bad').count() == 1, p.inner_text('.msg'))
        self.goto('isolate'); self.finish('isolate', '40'); n = self.js("Object.values(Game.state.w.shares).filter(s => s.enc).length"); p.select_option('.work select[data-go=m]', 'anna'); [self.hit('[data-op="sync|anna"]') for _ in range(4)]; check('40: once the PC is disconnected, nothing more is lost', self.js("Object.values(Game.state.w.shares).filter(s => s.enc).length") == n); self.hit('#tomenu')
        # rounds, few changes, nobody phones
        self.start('c5'); show = lambda: p.inner_text('.callsview h2 >> nth=0') if self.js("Game.show('calls')") is None else ''; rule = lambda x: self.js(f'Texts[document.documentElement.lang].sys.rule.{x}')
        check('10: round 1 of 3', show() == rule('round(1, 3)'), show()); self.goto('locked'); self.finish('locked', '10'); self.goto('pcoff'); self.finish('pcoff', '10')
        check('10: the phone rings again', rule('fresh(2)') in p.inner_text('.msg') and show() == rule('round(2, 3)'), show()); self.js('Game.level.steps.forEach(s => { if (s.here(Game.state.w)) s.solve(Game.state.w); }); Game.refresh()'); self.ask(); check('10: closing the ticket too early brings the last round', p.locator('.win').count() == 0 and self.said() == rule('fresh(3)') and show() == rule('round(3, 3)'), self.said())
        p.wait_for_timeout(700); p.reload(); self.solver(); self.hit('.tickets [data-play=c5]'); check('10: the round is saved', show() == rule('round(3, 3)'), show()); self.byhand(); self.ask(); check('10: solved', p.locator('.win').count() == 1, self.said()); self.hit('[data-do=menu]')
        self.start('c11'); self.js('Game.level.steps.forEach(s => s.solve(Game.state.w)); Game.state.w.n = 12; Game.refresh()'); check('40: changes are counted', show() == rule('window(12, 11)'), show()); self.ask(); check('40: too many changes, solved without a medal', p.locator('.win .medal:not(.gold1)').count() == 1); self.hit('[data-do=menu]')
        self.start('c18'); check('60: no stages, no reasons', p.locator('#osi').is_hidden() and show() == rule('silent') and p.locator('.calls em').first.inner_text() == rule('silentNo')); self.ask(); check('60: the test names a person, but no reason', rule('silentSay') in self.said(), self.said()); self.hit('#tomenu')
        # too many rights, mistakes, the command line
        self.start('l11'); self.byhand(); self.tab('room'); self.js("Game.state.ui = { tool: 'ad', user: 'anna' }; Game.render()"); p.select_option('[data-pick="join|anna"]', 'Domain Admins'); self.beat(); self.ask(); check('too many rights keep the level open', p.locator('.win').count() == 0 and 'Anna' in self.said(), self.said())
        self.tab('room'); self.hit('[data-op="leave|anna|Domain Admins"]'); self.ask(); check('taken back: solved', p.locator('.win').count() == 1, self.said()); self.hit('[data-do=menu]')
        self.start('l30'); self.tab('room'); e = '[data-cfg="srv|dc1|ip"]'; p.fill(e, '10.0.0.999'); p.press(e, 'Tab'); self.beat(); check('a wrong address is refused and explained', p.locator('.msg.bad').count() == 1 and self.js('Game.state.w.srv.dc1.ip') != '10.0.0.999'); self.hit('#tomenu')
        self.start('l37'); self.tab('room'); r = self.type('help'); check('PowerShell help lists commands', 'Get-ADUser' in r, r[-200:]); r = self.type('Get-Nonsense'); check('unknown command', 'Get-Nonsense' in r.split('> Get-Nonsense')[-1]); p.press('#cmd', 'ArrowUp'); check('arrow key brings the last command back', p.input_value('#cmd') == 'Get-Nonsense'); self.type('cls'); check('cls empties the window', 'Nonsense' not in p.inner_text('#out'))

    # ----- the call and the ticket note
    def talk(self, part):
        p = self.page; levels = self.js("Kit.levels.map(l => l.id)")[part::4]; K = "Texts[document.documentElement.lang].talk"
        # to the middle first: on phones a button can end exactly at the edge of the bar that stays at the bottom, and a tap there is lost
        def hit(e): p.locator(e).first.evaluate("e => e.scrollIntoView({ block: 'center' })"); self.hit(e)
        every = lambda: self.js("document.querySelectorAll('.chapter').forEach(d => { d.open = true; })"); every()
        for i, t in enumerate(levels):
            good = i % 2 == 0; self.start(t); silent = t == 'c18'
            check(f'{t}: the call is there', self.js("!!Game.state.talk") != silent and p.locator('.talk').count() == (0 if silent else 1))
            if not silent:
                job = self.js('Game.state.talk.job || false'); check('  nothing else is on the page', all(p.locator(x).is_hidden() for x in ('#room', '#tool', '#tabs', '#osi', '#hint', '.path')))
                names = [q for q in self.js('Game.state.talk.list') if self.js('q => Talk.helps(Game.state.talk, q)', q) == good][:4]; names += [q for q in self.js('Game.state.talk.list') if q not in names][:4 - len(names)] if not good else []
                for n, q in enumerate(names): hit(f'[data-question={q}]'); check(f'  {q} is answered', p.locator('.chat .you').count() == n + 1 and p.locator('.chat .so').count() == n + 1 and len(self.said()) > 20 and p.locator(f'[data-question={q}]').count() == 0)
                check('  four questions at most', (p.locator('[data-question]').count() == 0) == (len(names) == 4))
                areas = self.js('Game.state.talk.areas'); a = areas if job else areas[0]
                if not good: a = 'restart' if job else next((x for x in 'pnas' if x not in areas), a)
                hit(f'[data-area={a}]'); ok = self.js('Talk.right(Game.state.talk)'); check('  the verdict fits', p.locator('.verdict.ok').count() == int(ok) and p.locator('.verdict.bad').count() == int(not ok) and p.locator('[data-area]:not(:disabled)').count() == 0)
                check('  the clock stands still', self.js('Game.state.since') == 0); self.hit('#ask'); check('  the work starts', p.locator('#talk').is_hidden() and self.js('Game.state.since') > 0 and self.js("document.querySelector('#ask').textContent === Texts[document.documentElement.lang].ask") and p.locator('.tabs').is_visible())
            self.js("for (let n = 0; n < 5; n++) { Game.level.steps.forEach(s => { if ((!s.here || s.here(Game.state.w)) && !s.done(Game.state.w)) s.solve(Game.state.w); }); if (Game.level.next && Game.level.more(Game.state.w)) Game.level.next(Game.state.w, true); } Game.state.closed = Game.level.steps.map(s => s.id); Game.refresh()")
            self.ask(); check('  solved, the note is there', p.locator('#talk .choice').count() >= 2 and self.js(f"!!JSON.parse(localStorage.getItem('ng-solved')).{t}"), self.said())
            if i % 5 == 4: self.hit('#skip'); check('  without a note', p.locator('.win').is_visible() and p.locator('.win .result').count() == int(not silent)); hit('[data-do=menu]'); continue
            parts = self.js('Talk.parts(Game.state.report)'); self.hit('#ask'); check('  every part needs an answer', p.locator('.verdict.bad').inner_text() == self.js(K + '.note.pick') and not self.js('Game.state.report.shown'))
            for x in parts: v = 'good' if x == 'msg' and good else 'tech' if x == 'msg' else '0' if good else '1'; hit(f'.choice label:has([data-reply={x}][value="{v}"])')
            check('  the reminder is gone', p.locator('.talk .verdict').inner_text() == ''); self.hit('#ask'); n = self.js('Talk.score(Game.state.report)'); check('  the note is judged', n == (len(parts) if good else 0) and p.locator('.choice .ok').count() == len(parts) and p.locator('.choice .bad').count() == (0 if good else len(parts)) and p.locator('#skip').is_hidden(), n)
            self.hit('#ask'); b = self.js(f"JSON.parse(localStorage.getItem('ng-solved')).{t}"); check('  result page', p.locator('.win').is_visible() and p.locator('.win .result').count() == (1 if silent else 2) and p.locator('.win .result.ok').count() == ((1 if silent else 2) if good else 0) and (b.get('call') == 1) == (good and not silent) and (b.get('note') == 1) == good, b)
            hit('[data-do=menu]'); check('  the menu shows it', p.locator(f'li:has([data-play={t}]) .state br').count() == int(good) + int(b.get('medal') == 1))
        self.start(levels[0]); p.wait_for_timeout(700); [hit('[data-question] >> nth=0') for _ in range(2)]; p.wait_for_function("JSON.parse(localStorage.getItem('ng-running')).keep[Game.level.id].talk.asked.length === 2"); p.reload(); every(); hit(f'.tickets [data-play={levels[0]}]'); check('a call survives a reload', p.locator('.chat .you').count() == 2)
        old = p.inner_text('.chat'); self.hit('#lang'); check('the call changes its language', p.locator('.chat .you').count() == 2 and p.inner_text('.chat') != old); self.hit('#tomenu')
        every(); self.hit('#exam'); hit(f'.tickets [data-over={levels[0]}]'); hit('[data-question] >> nth=0'); hit('[data-area] >> nth=0'); check('exam: answers, but no explanations and no verdict', p.locator('.chat .so').count() == 0 and p.locator('.verdict.ok, .verdict.bad').count() == 0 and p.locator('.verdict').inner_text() != ''); self.hit('#tomenu'); self.hit('#exam')
        every(); self.hit('#talks'); hit(f'.tickets [data-over={levels[0]}]'); check('switched off: the work starts at once', p.locator('#talk').is_hidden()); self.hit('#tomenu'); p.reload(); check('the switch is remembered', not p.is_checked('#talks')); self.hit('#talks'); check('and on again', p.is_checked('#talks'))
        for r in range(3): hit(f'[data-random="{r}"]'); check(f'random ticket {r} has a call', p.locator('.talk').count() == 1); self.hit('#ask'); self.js('Game.level.steps.forEach(s => s.solve(Game.state.w)); Game.level.steps.forEach(s => { if (!s.done(Game.state.w)) s.solve(Game.state.w); }); Game.refresh()'); self.ask(); check('  and a note', p.locator('#talk .choice').count() >= 2, self.said()); self.hit('#skip'); hit('[data-do=menu]')
    talk0 = lambda self: self.talk(0); talk1 = lambda self: self.talk(1); talk2 = lambda self: self.talk(2); talk3 = lambda self: self.talk(3)

    # ----- the backup file
    def keep(self):
        p = self.page; K = "Texts[document.documentElement.lang].keep"; put = lambda o: (self.js("o => localStorage.setItem('ng-solved', JSON.stringify(o))", o), p.reload()); have = lambda: self.js("JSON.parse(localStorage.getItem('ng-solved'))")
        box = lambda: p.locator('#keep .box b').first.inner_text(); told = lambda: p.inner_text('#keep .told'); load = lambda text, name='x.json': p.set_input_files('#file', {'name': name, 'mimeType': 'application/json', 'buffer': text.encode()})
        put({'n1': {'time': 50, 'hints': 0, 'solutions': 0, 'exam': 90}, 'c1': {'time': 70, 'hints': 2, 'solutions': 0, 'note': 1}, 'p50': {'time': 900, 'hints': 0, 'solutions': 1}})
        check('levels and stars are counted', box() == self.js(K + '.count(2, 100, 6)'), box()); check('no backup yet', self.js(K + '.never') in p.inner_text('#keep'))
        with p.expect_download() as d: self.hit('[data-file=save]')
        f = d.value; text = pathlib.Path(f.path()).read_text(encoding='utf-8'); check('the file has a name with the date', f.suggested_filename.startswith('it-career-20') and f.suggested_filename.endswith('.json'), f.suggested_filename); check('the file holds the results and nothing else', self.js('x => { const o = JSON.parse(x); return Object.keys(o).join() + Object.keys(o.solved).sort().join(); }', text) == 'app,v,date,solved,skill,askc1,n1,p50', text[:300])
        check('the backup is noted', told() == self.js(K + '.saved()') and self.js("!!localStorage.getItem('ng-backup')") and self.js(K + '.never') not in p.inner_text('#keep'))
        put({'n1': {'time': 40, 'hints': 1, 'solutions': 0}, 'c1': {'time': 99, 'hints': 0, 'solutions': 0}, 'c2': {'time': 10, 'hints': 0, 'solutions': 0}}); load(text); p.wait_for_selector('#keep .load')
        check('both sides are shown', self.js(K + '.count(2, 100, 6)') in p.inner_text('#keep .load') and self.js(K + '.count(3, 100, 8)') in p.inner_text('#keep .load'), p.inner_text('#keep .load')); before = have()
        self.hit('[data-file=cancel]'); check('cancel changes nothing', have() == before and p.locator('#keep .load').count() == 0); load(text); p.wait_for_selector('#keep .load'); self.hit('[data-file=merge]'); h = have()
        check('the better result of each level is kept', h == {'n1': {'time': 50, 'hints': 0, 'solutions': 0, 'exam': 90}, 'c1': {'time': 99, 'hints': 0, 'solutions': 0, 'note': 1}, 'c2': before['c2'], 'p50': {'time': 900, 'hints': 0, 'solutions': 1}}, h); check('it says how many are better', told() == self.js(K + '.done(3)') and box() == self.js(K + '.count(3, 100, 10)'), [told(), box()])
        load(text); p.wait_for_selector('#keep .load'); self.hit('[data-file=merge]'); check('loading it twice changes nothing', told() == self.js(K + '.done(0)') and have() == h)
        for name, bad in (('no json', 'hello'), ('another json', '{"a":1}'), ('empty', ''), ('another program', '{"app":"x","v":1,"solved":{}}'), ('a newer version', '{"app":"it-career","v":2,"solved":{}}')): load(bad); p.wait_for_function(f"document.querySelector('#keep .told').textContent === {K}.bad()"); check(f'refused: {name}', have() == h and p.locator('#keep .load').count() == 0); self.hit('#lang'); self.hit('#lang')
        load('{"app":"it-career","v":1,"date":"<img src=x onerror=alert(1)>","solved":{"<b>x</b>":{"time":1,"hints":0,"solutions":0},"n2":{"time":"<b>","hints":0,"solutions":0},"n3":{"time":5,"hints":0,"solutions":0,"x":"<i>"}}}'); p.wait_for_selector('#keep .load'); check('a changed file: only known levels and numbers', self.js(K + '.count(1, 100, 3)') in p.inner_text('#keep .load') and p.locator('#keep .load img, #keep .load i').count() == 0); self.hit('[data-file=merge]'); check('  and nothing else is stored', have().get('n3') == {'time': 5, 'hints': 0, 'solutions': 0} and 'n2' not in have() and len(have()) == 5, have())
        self.start('n1'); check('playing goes on', p.locator('.talk').count() == 1)

    # ----- interview training
    def training(self):
        p = self.page; K = 'Texts[document.documentElement.lang].asking'; say = lambda k: self.js(f'{K}.{k}'); state = lambda: self.js("JSON.parse(localStorage.getItem('ng-ask'))"); q = lambda: self.js("Ask.text(document.documentElement.lang, Ask.now(JSON.parse(localStorage.getItem('ng-ask')).round).id).q.replace(/`/g, '')")
        row = p.locator('.tickets li:has([data-train])'); check('the training is in the menu', row.count() == 1 and say('title') in row.inner_text() and p.locator('#tomenu').is_hidden()); self.hit('[data-train=start]')
        check('the first question', p.inner_text('.where .tag') == say('at(1, 10)') and p.inner_text('.asking h2') == q() and p.locator('.asking ol').count() == 0 and p.locator('#tomenu').is_visible() and p.locator('.tickets').count() == 0, p.inner_text('#menu')[:200]); check('the keyboard is at the question', self.js("document.activeElement === document.querySelector('.asking h2')"))
        self.hit('[data-train=show]'); check('the answer is there, the next question is not', p.locator('.asking ol li').count() >= 3 and p.locator('[data-train=next]').is_disabled() and p.locator('[data-rate]').count() == 3 and self.js("document.activeElement.id") == 'good'); check('the short answer is closed', p.locator('.asking details p').is_hidden()); self.hit('.asking summary'); check('  and opens', p.locator('.asking details p').is_visible())
        self.hit('[data-rate="2"]'); self.hit('[data-rate="0"]'); check('the judgement can be changed', p.locator('.rates [aria-pressed=true]').get_attribute('data-rate') == '0' and p.locator('[data-train=next]').is_enabled() and len(state()['round']['list']) == 11, state()); old = q(); first = p.inner_text('.asking h2')
        self.hit('#lang'); check('the question changes its language, the judgement stays', p.inner_text('.asking h2') == q() != old and p.locator('.rates [aria-pressed=true]').count() == 1); self.hit('#lang')
        p.reload(); check('after closing the page: go on in the menu', p.locator('[data-train=on]').count() == 1 and p.locator('[data-train=start]').count() == 1); self.hit('[data-train=on]'); check('  at the same place', p.inner_text('.asking h2') == old and p.locator('.rates [aria-pressed=true]').count() == 1)
        self.hit('[data-train=next]'); check('question 2', p.inner_text('.where .tag') == say('at(2, 10)') and p.inner_text('.asking h2') != old); self.hit('#tomenu'); check('back to the levels', p.locator('.chapter').count() > 9 and p.locator('#tomenu').is_hidden() and self.js("document.activeElement.dataset.train") == 'on'); self.hit('[data-train=on]')
        for n in range(2, 11): self.hit('[data-train=show]'); self.hit(f'[data-rate="{1 if n < 4 else 2}"]'); check(f'  question {n}', p.inner_text('.where .tag') == say(f'at({n}, 10)')); self.hit('[data-train=next]')
        check('the hard one comes once more', p.inner_text('.where .tag') == say('once') and p.inner_text('.asking h2') == old); self.hit('[data-train=show]'); check('the last button leads to the result', p.inner_text('[data-train=next]') == say('last')); self.hit('[data-rate="2"]'); self.hit('[data-train=next]')
        check('result', say('result(7, 2, 1)') in p.inner_text('.askhead') and p.locator('.asking li').count() == 3 and state()['round'] is None, p.inner_text('#menu')[:300]); self.hit('#lang'); check('result in the other language', say('result(7, 2, 1)') in p.inner_text('.askhead')); self.hit('#lang')
        self.hit('[data-train=start]'); check('the next round starts with other questions, the hard ones are in it', len([x for x in state()['round']['list'] if x in state()['seen']]) == 3 and len(state()['round']['list']) == 10, state()); lv = None
        while lv is None:
            self.hit('[data-train=show]')
            if p.locator('.asking [data-play]').count(): lv = p.locator('.asking [data-play]').get_attribute('data-play')
            else: self.hit('[data-rate="1"]'); self.hit('[data-train=next]')
        self.hit('.asking [data-play]'); check('it leads into the level', self.js('Game.level.id') == lv and p.locator('#game').is_visible() and p.locator('.asking').is_hidden()); self.hit('#tomenu'); check('the level and the training can both go on', p.locator('[data-train=on]').count() == 1 and p.locator(f'[data-play={lv}]').count() >= 1); n = len(state()['seen'])
        self.hit('.tickets [data-train=start]'); check('a new round can be started, the judgements stay', state()['round']['at'] == 0 and len(state()['seen']) == n); self.hit('#tomenu')
        with p.expect_download() as d: self.hit('[data-file=save]')
        text = pathlib.Path(d.value.path()).read_text(encoding='utf-8'); had = state()['seen']; self.js("localStorage.removeItem('ng-ask')"); p.reload(); check('empty again', p.locator('.tickets li:has([data-train]) .state').inner_text() == ''); p.set_input_files('#file', {'name': 'x.json', 'mimeType': 'application/json', 'buffer': text.encode()}); p.wait_for_selector('#keep .load'); self.hit('[data-file=merge]'); check('the backup file brings the training back', state()['seen'] == had and self.js(f"{K}.known(Ask.known(JSON.parse(localStorage.getItem('ng-ask'))), 60)") in p.locator('.tickets li:has([data-train])').inner_text(), state())
        self.js("localStorage.setItem('ng-ask', '{\"seen\":7,\"round\":{\"list\":[\"<b>\"]}}')"); p.reload(); check('nonsense in the browser does no harm', p.locator('[data-train=start]').count() == 1)

    # ----- the list for a phone, opened with #phone at the end of the address
    def device(self):
        p = self.page; K = 'Texts[document.documentElement.lang].check'; say = lambda k: self.js(f'{K}.{k}'); kept = lambda: self.js("JSON.parse(localStorage.getItem('ng-check')) || []"); there = lambda: p.locator('.checks').count() == 1; box = lambda i: p.locator(f'[data-check={i}]')
        check('players don\'t see the list', not there() and say('title') not in p.inner_text('#menu')); self.js("location.hash = '#phone'"); p.wait_for_selector('.checks'); check('the address opens it', p.inner_text('.checks h2') == say('title') and p.locator('.tickets').count() == 0 and p.locator('#tomenu').is_visible())
        self.hit('label:has([data-check=read])'); self.hit('label:has([data-check=cable])'); check('ticks are kept in the order of the list', kept() == ['cable', 'read'] and box('cable').is_checked() and p.inner_text('#checked') == say('count(2, 6)'), kept()); p.focus('[data-check=cable]'); p.keyboard.press('Space'); gone = kept(); p.keyboard.press('Space'); check('the keyboard stays at the box', gone == ['read'] and kept() == ['cable', 'read'] and self.js("document.activeElement.dataset.check") == 'cable', [gone, kept()]); self.hit('label:has([data-check=read])'); check('a tick can be taken back', kept() == ['cable'])
        p.reload(); check('after closing the page it is still there', there() and box('cable').is_checked() and not box('read').is_checked()); old = p.inner_text('.checks h2'); self.hit('#lang'); check('in both languages', p.inner_text('.checks h2') == say('title') != old and box('cable').is_checked()); self.hit('#lang')
        self.js('Sound.last = null'); self.hit('[data-hear]'); check('the sound comes', self.js('Sound.last') == 'win'); self.hit('#sound'); check('sound off is shown', say('off') in p.inner_text('.checks .facts')); self.js('Sound.last = null'); self.hit('[data-hear]'); check('asking for the sound switches it on', self.js('Sound.last') == 'win' and self.js('Sound.on') and say('off') not in p.inner_text('.checks .facts'))
        size = p.viewport_size; check('the size of the window', f"{size['width']} × {size['height']}" in p.inner_text('.checks .facts'), p.inner_text('.checks .facts')); p.set_viewport_size({'width': 844, 'height': 390}); p.wait_for_function("document.querySelector('.checks .facts').innerText.includes('844 × 390')"); check('turned sideways, the ticks stay', box('cable').is_checked()); p.set_viewport_size(size)
        for lv in ('t1', 'k1'): self.hit(f'.checks [data-play={lv}]'); check(f'{lv} opens', self.js('Game.level.id') == lv and p.locator('#game').is_visible() and not p.locator('.checks').is_visible()); self.hit('#tomenu'); check('  and leads back to the list', there() and p.locator('.checks').is_visible())
        [self.hit(f'label:has([data-check={i}])') for i in ('type', 'sound', 'turn', 'read', 'back')]; check('all done', p.inner_text('#checked') == say('all')); self.hit('[data-do=menu]'); check('back to the levels', p.locator('.chapter').count() > 9 and not there() and '#' not in p.url, p.url); p.reload(); check('  and it stays closed', not there())
        self.js("localStorage.setItem('ng-check', '{\"a\":1}'); location.hash = '#phone'"); p.wait_for_selector('.checks'); p.reload(); check('nonsense in the browser does no harm', there() and p.inner_text('#checked') == say('count(0, 6)')); self.hit('#tomenu'); check('the button at the top closes it, too', p.locator('.chapter').count() > 9)
        check('the warning about Safari comes only in Safari', (self.js('Texts[document.documentElement.lang].keep.safari') in p.inner_text('#keep')) == (engine.NAME == 'webkit'))

    # ----- weak spots, practice of today, repetition
    def skill(self):
        p = self.page; K = "Texts[document.documentElement.lang].skill"; box = lambda sel: p.inner_text(f'.skills {sel}'); data = lambda: self.js("JSON.parse(localStorage.getItem('ng-skill'))"); put = lambda k, o: self.js("([k, o]) => localStorage.setItem(k, JSON.stringify(o))", [k, o])
        solve = lambda: (self.js('Game.level.steps.forEach(s => s.solve(Game.state.w)); Game.refresh()'), self.ask(), p.wait_for_selector('.win')); item = lambda: self.js("Game.level.item.join()")
        def later(n): self.js("n => { const s = JSON.parse(localStorage.getItem('ng-skill')), back = d => d && Skill.plus(d, -n); for (const x of Object.values(s.again)) { x.due = back(x.due); x.day = back(x.day); } for (const x of Object.values(s.topics)) x.day = back(x.day); if (s.set) s.set.day = back(s.set.day); localStorage.setItem('ng-skill', JSON.stringify(s)); }", n); p.reload()
        check('nothing to show before the first level', p.locator('.skills li').count() == 0 and p.locator('.skills h3').count() == 0)
        self.start('n1'); self.tab('help'); [self.hit(f'.body [data-reveal="{n}"]') for n in (1, 2)]; solve(); check('the result says when the level comes back', self.js(K + '.back(1)') in p.inner_text('.win'), p.inner_text('.win')); self.hit('[data-do=menu]')
        check('one topic, nothing solved without help', p.locator('.skills .cols > .box li').count() == 1 and '0' in box('li span') and p.locator('.skills li.weak').count() == 1); check('one ticket for one kind of fault', self.js(K + '.number[1]') in box('.today'), box('.today')); check('nothing to repeat today, but tomorrow', self.js(K + ".next(" + K + ".level(1), 1)") in box('.again'), box('.again'))
        self.start('n1'); solve(); check('the same level on the same day does not count', '100' not in p.inner_text('.win') and data()['topics']['cable']['log'] == '0' and p.locator('.win .result').count() == 0, data()); self.hit('[data-do=menu]')
        for days, back in ((1, 3), (3, 7), (7, 0)):
            later(days); check(f'after {days} days it is due', p.locator('.again [data-play=n1]').count() == 1, box('.again')); self.hit('.again [data-play=n1]'); solve(); text = self.js(f'{K}.back({back})' if back else K + '.learnt'); check('  the result says what comes next', text in p.inner_text('.win'), p.inner_text('.win')); self.hit('[data-do=menu]'); check('  and it is off the list', p.locator('.again [data-play]').count() == 0)
        check('repeated three times: finished', data()['again']['n1']['due'] == '' and data()['topics']['cable']['log'] == '0444' and self.js(K + '.nothing') in box('.again'), data())
        # thirty levels solved, two weak topics
        put('ng-solved', self.js("Object.fromEntries(Order.path.slice(0, 30).map((l, i) => [l.id, { time: 60, hints: i % 8 === 3 ? 2 : 0, solutions: i % 8 === 3 ? 1 : 0 }]))")); self.js("localStorage.removeItem('ng-skill')"); p.reload(); n = self.js("Skill.list(Skill.seed(JSON.parse(localStorage.getItem('ng-solved')), '2026-01-01')).length")
        check('progress from before is counted, five topics are shown', p.locator('.skills .cols > .box li').count() == 5 and p.locator('.again [data-play]').count() == 3 and self.js(K + '.others(1)') in box('.again'), box('.again')); self.hit('[data-topics]'); check('all topics', p.locator('.skills .cols > .box li').count() == n and p.locator('[data-topics]').get_attribute('aria-expanded') == 'true'); self.hit('#lang'); check('other language', self.js(K + '.head') == p.inner_text('.skills h3') and p.locator('.skills .cols > .box li').count() == n); self.hit('#lang'); self.hit('[data-topics]')
        s = self.js("Skill.seed(JSON.parse(localStorage.getItem('ng-solved')), Keep.day(new Date()))"); s['topics'].update(dns={'log': '000220', 'day': ''}, acc={'log': '0044', 'day': ''}); put('ng-skill', s); p.reload(); check('the two weakest topics are for today', all(self.js(f'{K}.topic.{t}') in box('.today') for t in ('dns', 'acc')) and self.js(K + '.number[3]') in box('.today'), box('.today')); check('the weakest is on top', self.js(K + '.topic.dns') in p.locator('.skills li').first.inner_text())
        self.hit('.today button'); a = item(); tag = lambda i: self.js(f'{K}.tag({i}, 3)') in p.inner_text('#tt'); check('ticket 1 of 3 about the weakest topic', tag(1) and self.js('Game.level.topic') == 'dns' and self.js('Game.level.steps.length') == 1 and p.locator('.talk').count() == 0, p.inner_text('#tt')); self.ask(); check('  it is really broken', p.locator('.win').count() == 0)
        self.js('Game.save()'); p.reload(); check('after a reload the practice goes on', self.js(K + '.on') == p.inner_text('.today button')); self.hit('.today button'); check('  with the same ticket', item() == a and tag(1)); solve(); check('  solved without help', data()['set']['res'] == '4' and data()['topics']['dns']['log'] == '0002204'); check('the other levels are not touched', 'day' not in self.js("JSON.parse(localStorage.getItem('ng-solved'))"))
        self.hit('#ask'); check('play the same ticket again', item() == a and p.locator('.win').count() == 0 and tag(1)); solve(); check('  it does not count twice', data()['set']['at'] == 1 and len(data()['topics']['dns']['log']) == 7)
        self.hit('.win [data-practice]'); check('ticket 2 of 3 about the other topic', tag(2) and self.js('Game.level.topic') == 'acc' and item() != a); self.hit('#hint'); solve(); check('  a hint counts half', data()['set']['res'] == '42')
        p.reload(); self.hit('.today button'); check('leaving after a ticket: the next one is ready', tag(3) and self.js('Game.level.topic') == 'dns'); self.hit('#hint'); self.hit('.body [data-reveal="2"]'); self.hit('.body [data-solve]'); self.ask(); p.wait_for_selector('.win'); check('  the solution counts as nothing', data()['set']['res'] == '420')
        check('at the end: how it went, before and now', self.js(K + '.finish(1, 3)') in p.inner_text('.win') and self.js(f'{K}.change({K}.topic.acc, 50, 50)') in p.inner_text('.win') and self.js(f'{K}.change({K}.topic.dns, 17, 25)') in p.inner_text('.win') and p.locator('.win [data-practice]').count() == 0, p.inner_text('.win')); self.hit('[data-do=menu]')
        check('done for today', self.js(K + '.done(1, 3)') in box('.today') and p.locator('.today .main').count() == 0, box('.today')); self.hit('.today button'); check('practise again', tag(1) and data()['set']['at'] == 0); self.hit('#tomenu'); self.hit('[data-topics]'); self.hit('[data-practice=prn]'); check('one topic only', self.js('Game.level.topic') == 'prn' and all(self.js('i => Skill.ticket(i).topic', i) == 'prn' for i in data()['set']['list'])); self.hit('#tomenu')
        self.hit('#exam'); self.hit('.today button'); check('practice always has help, also in exam mode', p.locator('#hint').is_visible() and not self.js('Game.state.exam')); self.hit('#tomenu'); self.hit('#exam'); later(1); check('a new day: the open practice waits', self.js(K + '.on') == p.inner_text('.today button')); self.hit('.today button'); solve(); self.hit('#tomenu')
        # the backup file takes the results along
        with p.expect_download() as d: self.hit('[data-file=save]')
        text = pathlib.Path(d.value.path()).read_text(encoding='utf-8'); mine = data(); self.js("localStorage.removeItem('ng-skill'); localStorage.removeItem('ng-solved')"); p.reload(); check('another device: empty', p.locator('.skills li').count() == 0)
        p.set_input_files('#file', {'name': 'x.json', 'mimeType': 'application/json', 'buffer': text.encode()}); p.wait_for_selector('#keep .load'); self.hit('[data-file=merge]'); check('  after loading the file the weak spots are there', data()['topics'] == mine['topics'] and data()['again'] == mine['again'] and p.locator('.skills .cols > .box li').count() == 5)
        for bad in ('x', '{"topics":5}', '{"topics":{"dns":{"log":"<b>","day":""}},"again":{"n1":{"n":"<img>","due":"x","day":""}},"set":{"day":"2026-12-28","topics":["dns"],"list":[["<b>","x",""]],"at":0,"res":""}}'): self.js("x => localStorage.setItem('ng-skill', x)", bad); p.reload(); check('damaged practice data does no harm', p.locator('.next button').count() == 1 and p.locator('.skills b b, .skills img').count() == 0)
    def tickets(self, part):
        """One practice ticket for every kind of fault, solved by hand. Every time for somebody else"""
        p = self.page; self.js("localStorage.setItem('ng-solved', JSON.stringify(Object.fromEntries(Kit.levels.map(l => [l.id, { time: 60, hints: 0, solutions: 0 }]))))")
        items = self.js("""part => { const all = Skill.pool(Object.fromEntries(Kit.levels.map(l => [l.id, {}]))), kinds = new Set(), out = []; for (const t in all) for (const c of all[t]) { if (kinds.has(c.k)) continue; const i = [c.id, c.s, c.vary[(out.length * 3 + 1) % c.vary.length]], L = Skill.ticket(i); if (L) { kinds.add(c.k); out.push([t, i]); } } return out.filter((x, i) => i % 4 === part); }""", part); check('enough kinds of faults', len(items) > 30, len(items))
        for i in range(0, len(items), 3):
            three = items[i:i + 3]; self.js("([t, list]) => localStorage.setItem('ng-skill', JSON.stringify({ topics: { dns: { log: '4', day: '' } }, again: {}, set: { day: '2026-12-28', topics: [...new Set(t)], list, at: 0, res: '', was: {} } }))", [[x[0] for x in three], [x[1] for x in three]]); p.reload(); self.solver(); self.hit('.today button')
            for n, (topic, it) in enumerate(three):
                name = ' '.join(it).strip(); check(f'{name} starts', self.js('Game.level.item.join()') == ','.join(it) and self.js('Game.level.topic') == topic and len(p.inner_text('#story')) > 20, p.inner_text('#story')); self.ask(); check(f'{name}: not solved at the start', p.locator('.win').count() == 0 and len(self.said()) > 10, self.said())
                if self.js('!!Game.level.sys'): self.byhand()
                else:
                    s, k, f = self.js('(s => [s.id, s.k, s.f])(Game.level.steps[0])'); self.repair(s, k, f); self.step(s)
                self.ask(); check(f'{name} solved by hand', p.locator('.win').count() == 1, [self.said(), self.done()])
                if n < len(three) - 1: self.hit('.win [data-practice]')
        check('no level counts as solved again', self.js("Object.keys(JSON.parse(localStorage.getItem('ng-solved'))).length") == self.js('Kit.levels.length'))

    # ----- menu, rank, random tickets, glossary, saving
    def career(self):
        p = self.page; self.solver(); T = "Texts[document.documentElement.lang].sys.menu"
        check('ten chapters and one for each group of its own, the first one is open', p.locator('.chapter').count() == 10 + self.js('Object.keys(Game.groups).length') and p.locator('.chapter[open]').count() == 1); check('ten special levels', p.locator('.tickets .special').count() == 10); check('rank at the start', p.inner_text('.rank b') == self.js(T + '.ranks[0]'))
        self.hit('.next button'); check('next level is level 1', self.js('Game.level.n') == 1); self.hit('#tomenu')
        self.js("localStorage.setItem('ng-solved', JSON.stringify(Object.fromEntries(Order.path.slice(0, 10).map((l, i) => [l.id, { time: 60, hints: i % 2, solutions: 0 }]))))"); p.reload(); self.solver()
        check('ten levels solved: second rank, second chapter is open, level 11 is next', p.inner_text('.rank b') == self.js(T + '.ranks[1]') and p.locator('.chapter[open]').get_attribute('data-chapter') == '1' and p.locator('.next [data-play=' + self.js('Order.path[10].id') + ']').count() == 1, p.inner_text('.rank'))
        check('stars', p.locator('.stars').first.locator('.on').count() == 3 and p.locator('.stars').nth(1).locator('.on').count() == 2)
        self.hit('.words summary'); p.fill('#find', 'kerberos'); n = p.locator('.words dl > div:visible').count(); check('glossary search', 0 < n < 8, n); p.fill('#find', 'xyzxyz'); check('nothing found', p.locator('.words .none').is_visible())
        for r in range(4):
            self.hit(f'[data-random="{r}"]'); check(f'random ticket {r}', self.js('Game.level.id') == 'rnd' and self.js('Game.level.steps.length') >= 3); self.byhand(); self.ask(); check(f'random ticket {r} solved by hand', p.locator('.win').count() == 1, [self.said(), self.js('Game.state.seed')]); check('  another one is offered', p.locator('.win [data-random]').count() == 1); self.hit('[data-do=menu]')
        check('random tickets do not count for the rank', self.js("Object.keys(JSON.parse(localStorage.getItem('ng-solved'))).length") == 10)
        self.hit('[data-random="1"]'); seed = self.js('Game.state.seed'); s = self.js('Game.level.steps[0].id'); self.goto(s); self.js(f"Game.level.steps[0].solve(Game.state.w); Game.refresh()"); p.wait_for_timeout(1200); p.reload(); self.hit('.tickets [data-play=rnd]'); check('a random ticket survives a reload', self.js('Game.state.seed') == seed and s in self.done().split(), [seed, s, self.js('Game.state.seed'), self.done()])
        self.hit('#tomenu'); self.start('l25'); self.tab('plan'); check('handbook with rules and glossary', p.locator('.plan tr').count() > 7 and p.locator('.plan .words').count() == 1)
        self.tab('calls') if self.touch else self.hit('#tabs [data-view=calls]'); self.hit('.calls .head[data-host=clara]'); check('choose a person', self.js('Game.state.host') == 'clara' and p.locator('.calls .chips').count() == 1); b = p.locator('.calls .chips button').nth(1); need = b.get_attribute('data-need'); self.hit(f'[data-need="{need}"]'); check('choose what the person needs', self.js('Game.state.need') == need)
        self.hit('[data-layer="3"]'); check('a stage explains itself', p.locator('.detail:not(.auto)').is_visible()); self.hit('[data-close]')
        self.hit('#tomenu'); self.hit('#exam'); self.start('l12'); check('exam: no stages, no hint, no help', p.locator('#osi').is_hidden() and p.locator('#hint').is_hidden() and p.locator('[data-view=help]').count() == 0); self.js('Game.level.steps.forEach(s => s.solve(Game.state.w)); Game.refresh()'); self.ask(); check('exam passed', p.locator('.win .note.ok').count() == 1)
        self.hit('#lang'); check('other language in a company level', p.locator('.win').count() == 1)


with sync_playwright() as p:
    b = engine.launch(p)
    try:
        play(b)
    except Exception as e:
        check('played to the end', False, e)
print('%d faults' % len(faults), faults or '')
sys.exit(bool(faults))

/* All levels in the company with a domain, put together from the library of faults, and the random tickets.
   [name, size of the company, people, tools, faults, more]. A fault is [kind, parameters]. The name never changes, because the progress of
   the player is stored under it. The number that players see comes from order.js. Special levels:
   calls = with deadlines, build = a domain from nothing, spread = ransomware that spreads, chaos = switches off one server after the other,
   waves = new calls come in when the old ones are done, window = only a few changes allowed, silent = nobody phones, final = waves and chaos. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Kit = node ? require('./kit.js') : root.Kit, Sys = node ? require('./sys.js') : root.Sys, { K, target } = node ? require('./sys-kinds.js') : root.Kinds, HW = node ? require('./hw.js') : root.HW, MS = node ? require('./ms.js') : root.MS, Cmds = node ? require('./cmds.js') : root.Cmds, { PEOPLE, SERVICE } = Sys;
  const T1 = ['ad', 'pc', 'tm', 'svc', 'pr', 'fs', 'ev'], T2 = ['sm', 'ad', 'gp', 'dns', 'dhcp', 'fs', 'pr', 'svc', 'disk', 'tm', 'ev', 'pc', 'ca', 'ps'], T3 = [...T2, 'hv', 'bk', 'up', 'ts'], T4 = [...T3, 'cl', 'rp', 'sh'];
  const fs2 = w => { Sys.server(w, 'fs2', 'FS2', '10.0.0.21', ['files'], ['files'], { alert: true, patched: true }); w.srv.fs2.vol.D = { size: 1500, used: 640, junk: [] }; };
  const strict = { strict: true }, SIX = ['dc1', 'dc2', 'fs1', 'fs2', 'hv1', 'hv2'];

  const LEVELS = [
    ['l11', 1, 'anna ben clara', ['ad'], [['locked', { u: 'anna' }], ['badpw', { u: 'ben' }], ['expired', { u: 'clara' }]]],
    ['l12', 1, 'anna ben eva', ['ad', 'pr', 'svc'], [['queue'], ['svcdown', { m: 'fs1', s: 'spool' }], ['locked', { u: 'eva' }]]],
    ['l13', 1, 'clara david anna', ['pc', 'tm', 'svc', 'pr'], [['pcdisk', { u: 'clara' }], ['hog', { u: 'david' }], ['pcsvc', { u: 'anna' }], ['driver']]],
    ['l14', 1, 'lea david ben', ['ad'], [['newuser', { u: 'lea' }], ['nogroup', { u: 'lea' }], ['leaver', { u: 'paul' }], ['disabled', { u: 'david' }]]],
    ['l15', 1, 'eva finn greta anna', ['ad', 'pc', 'ev'], [['trust', { u: 'eva' }], ['pcclock', { u: 'finn', n: 60 }], ['pcdns', { u: 'greta' }], ['compoff', { u: 'anna' }]]],
    ['l16', 1, 'greta henry ben clara', ['ad', 'pc', 'tm', 'ev'], [['bitlocker', { u: 'greta' }], ['rollback', { u: 'henry' }], ['locked', { u: 'henry' }], ['pcdisk', { u: 'ben' }], ['hog', { u: 'clara', v: 'ToolbarUpdate.exe' }]]],
    ['l17', 1, 'anna ben clara david', ['fs', 'ad', 'ev'], [['lost', { g: 'Sales' }], ['nogroup', { u: 'ben' }], ['sharero', { g: 'Accounts' }], ['ntfsdeny', { u: 'david' }], ['everyone', { g: 'HR' }]]],
    ['l18', 1, 'clara nora david eva', ['ad', 'fs', 'pc', 'ev'], [['ou', { u: 'clara', g: 'HR', v: 'Accounts' }], ['nogroup', { u: 'clara', g: 'HR' }], ['oldgroup', { u: 'clara', g: 'Accounts' }], ['newuser', { u: 'nora' }], ['nogroup', { u: 'nora' }], ['badpw', { u: 'david' }]], { setup(w) { w.dept = { clara: 'HR' }; } }],
    ['l19', 1, 'anna ben greta', ['ad', 'cl', 'pc', 'ev'], [['hacked', { u: 'anna' }], ['session', { u: 'anna' }], ['mailrule', { u: 'anna' }], ['wipe', { u: 'ben' }], ['sender'], ['locked', { u: 'greta' }]]],
    /* in the order of the deadlines, because hints and the help section follow this list */
    ['l20', 1, 'henry clara david anna ben eva finn greta', T1, [['svcdown', { m: 'dc1', s: 'dhcp', due: 1, all: 1 }], ['queue', { due: 2, all: 1 }], ['sharegone', { g: 'Accounts', due: 3 }], ['disabled', { u: 'henry', due: 5 }], ['nogroup', { u: 'david', due: 5 }], ['badpw', { u: 'anna', due: 7 }], ['hog', { u: 'eva', due: 7 }], ['locked', { u: 'finn', due: 10 }], ['trust', { u: 'greta', due: 10 }], ['pcdisk', { u: 'ben', due: 10 }]], { special: 'calls' }],

    ['l21', 2, 'anna eva greta ben', ['gp', 'ad', 'ev', 'ps'], [['locked', { u: 'eva' }], ['gpolink', { g: 'Sales' }], ['gpopath', { g: 'Support' }], ['ou', { u: 'greta' }], ['noprinter'], ['disabled', { u: 'ben' }]]],
    ['l22', 2, 'anna clara eva finn', ['dns', 'pc', 'ad', 'ev', 'ps'], [['badpw', { u: 'clara' }], ['wrongrec', { v: 'fs1', n: 25 }], ['norec', { v: 'intranet' }], ['nofwd'], ['pcdns', { u: 'eva' }], ['nogroup', { u: 'finn' }]]],
    ['l23', 2, 'anna clara eva', ['dhcp', 'dns', 'svc', 'sm', 'pc', 'ev', 'ps'], [['pcdns', { u: 'clara' }], ['svcdown', { m: 'dc1', s: 'dhcp' }], ['dhcpauth'], ['dhcpfull'], ['dhcpdns'], ['gwopt']]],
    ['l24', 2, 'anna ben david eva greta', ['fs', 'ad', 'gp', 'ev', 'ps'], [['sharero', { g: 'Sales' }], ['nogroup', { u: 'ben' }], ['ntfsmiss', { g: 'Support' }], ['ntfsdeny', { u: 'david' }], ['everyone', { g: 'HR' }], ['oldgroup', { u: 'greta', g: 'Accounts' }]]],
    ['l25', 2, 'anna clara eva greta', ['gp', 'ad', 'fs', 'ev', 'ps'], [['gpoforced'], ['gpoorder', { g: 'Sales' }], ['gpofilter', { g: 'Accounts', v: 'HR' }], ['gpooff', { g: 'Support' }], ['gpoblock', { g: 'HR' }], ['macro']]],
    ['l26', 2, 'anna clara henry', ['sm', 'svc', 'ca', 'dns', 'ev', 'disk', 'ad', 'ps'], [['svcpw', { m: 'web1', s: 'iis' }], ['svcdown', { m: 'sql1', s: 'sql' }], ['norec', { v: 'intranet' }], ['fwport', { m: 'web1' }], ['certold'], ['certbind']]],
    ['l27', 2, 'anna clara david eva', ['disk', 'sm', 'svc', 'fs', 'tm', 'ev', 'ad', 'ps'], [['volfull', { m: 'fs1', d: 'D' }], ['grow', { m: 'sql1', d: 'D' }], ['svcdown', { m: 'fs1', s: 'files' }], ['lost', { g: 'Accounts' }], ['hog', { u: 'eva', v: 'PhotoSync.exe' }], ['alert', { m: 'fs1' }]]],
    ['l28', 2, 'anna ben clara eva', ['ad', 'fs', 'gp', 'ev', 'sm', 'ps'], [['nested', { g: 'Sales' }], ['adminuser', { u: 'eva' }], ['delegate'], ['stale', { u: 'paul' }], ['forever', { u: 'ben' }], ['everyone', { g: 'Accounts' }], ['pwpolicy']]],
    ['l29', 2, 'anna clara eva greta', ['sm', 'gp', 'dns', 'fs', 'svc', 'ad', 'pc', 'ev', 'ps'], [['norec', { v: 'fs2' }], ['svcdown', { m: 'fs2', s: 'files' }], ['gpopath', { g: 'Sales', v: 'FS1' }], ['gpopath', { g: 'Accounts', v: 'FS1' }], ['ntfsmiss', { g: 'Accounts' }], ['sharero', { g: 'Support' }], ['trust', { u: 'greta' }]],
      { setup(w) { fs2(w); for (const s in w.shares) { w.shares[s].srv = 'fs2'; w.gpo['d' + s].set.drive = '\\\\FS2\\' + s; } } }],
    ['l30', 1, 'anna ben eva finn', ['sm', 'ad', 'gp', 'dns', 'dhcp', 'fs', 'pc', 'ps'], [['b_name', { m: 'dc1' }], ['b_ip', { m: 'dc1' }], ['b_domain', { m: 'dc1' }], ['nofwd'], ['b_dhcp'], ['b_ous'], ['b_users'], ['b_shares'], ['b_gpo'], ['b_join']], { special: 'build', setup: empty }],

    ['l31', 3, 'anna clara eva henry', T3.filter(t => t !== 'up'), [['raid', { m: 'fs1', n: 2 }], ['srvoff', { m: 'sql1' }], ['grow', { m: 'fs1', d: 'D' }], ['volfull', { m: 'web1', d: 'C' }], ['svcdown', { m: 'fs1', s: 'spool' }], ['queue'], ['alert', { m: 'fs1' }]]],
    ['l32', 3, 'anna ben clara eva', T3, [['lost', { g: 'Sales' }], ['bkfull'], ['svcpw', { m: 'bk1', s: 'backup', ...strict }], ['bksrc', { m: 'sql1' }], ['bkrun'], ['bktest'], ['bkoffline']]],
    ['l33', 3, 'anna clara david eva', T3, [['srvoff', { m: 'hv2', ...strict }], ['snapshot', { m: 'test1', ...strict }], ['vmram'], ['vmvlan', { m: 'sql1' }], ['fwport', { m: 'web1' }], ['trust', { u: 'david' }], ['hog', { u: 'clara' }]]],
    ['l34', 3, 'anna ben clara eva', T3, [['rollback', { u: 'anna' }], ['rollback', { u: 'ben' }], ['decline'], ['srvoff', { m: 'fs1' }], ['svcdown', { m: 'web1', s: 'iis' }], ['fwport', { m: 'web1' }], ['patches']]],
    ['l35', 3, 'anna clara eva greta', T3, [['certold'], ['certbind'], ['fwport', { m: 'web1' }], ['fwoff', { m: 'sql1' }], ['smb1', { m: 'fs1' }], ['rdpopen', { m: 'web1' }], ['pcclock', { u: 'eva', n: -45 }], ['dhcpauth']]],
    ['l36', 4, 'cust anna ida jan', T4, [['wrongrec', { v: 'shop', n: 80 }], ['lxdisk'], ['lxsvc'], ['lxperm'], ['lxcert'], ['svcdown', { m: 'sql1', s: 'sql' }], ['locked', { u: 'ida' }], ['nolic', { u: 'jan' }]]],
    ['l37', 3, 'anna ben eva finn', ['ps', 'ev'], [['spray'], ['import'], ['nogroup', { u: 'anna' }], ['deleted', { u: 'finn' }], ['wrongrec', { v: 'intranet', n: 13 }], ['ou', { u: 'ben' }], ['svcdown', { m: 'fs1', s: 'spool' }], ['stale', { u: 'paul' }]]],
    ['l38', 3, 'anna clara eva david', T3, [['taskacct', { v: 'report' }], ['taskoff', { v: 'cleanup' }], ['svcperson', { m: 'web1', s: 'iis' }], ['svcpw', { m: 'sql1', s: 'sql' }], ['volfull', { m: 'web1', d: 'C' }], ['svcpw', { m: 'bk1', s: 'backup', ...strict }], ['bkrun', { v: 'acct' }], ['forever', { u: 'clara' }]]],
    ['l39', 3, 'anna clara eva finn henry', T3, [['adminuser', { u: 'finn' }], ['stale', { u: 'paul' }], ['everyone', { g: 'Management' }], ['laps'], ['macro'], ['smb1', { m: 'fs1' }], ['rdpopen', { m: 'sql1' }], ['fwoff', { m: 'web1' }], ['bkoffline']]],
    ['l40', 3, 'ben anna clara eva greta henry', T3, [['isolate', { u: 'ben' }], ['hacked', { u: 'ben' }], ['macro'], ['rdpopen', { m: 'fs1' }], ['smb1', { m: 'fs1' }], ['restore', { v: 'Sales Accounts' }], ['wipe', { u: 'ben' }], ['bkoffline'], ['bkrun', { v: 'src' }]], { special: 'spread', spare: ['isolate'], setup(w) { w.bug = true; } }],

    ['l41', 4, 'anna henry ida jan', T4, [['repldns'], ['replink'], ['repltime'], ['timesrc'], ['subnet'], ['gpolink', { g: 'Branch' }], ['sharero', { g: 'Branch' }], ['pcclock', { u: 'jan', n: 90 }], ['locked', { u: 'henry' }]]],
    ['l42', 4, 'anna clara milo ida', T4, [['takedhcp'], ['dhcpdns', { v: '10.0.0.10' }], ['fsmo'], ['metadata'], ['timesrc'], ['newuser', { u: 'milo' }], ['nogroup', { u: 'milo' }], ['certold'], ['certbind']]],
    ['l43', 4, 'anna clara henry ida', T4, [['syncsvc'], ['scope', { g: 'Branch' }], ['nolic', { u: 'anna' }], ['nomfa', { u: 'henry' }], ['hacked', { u: 'clara' }], ['session', { u: 'clara' }], ['mailrule', { u: 'clara' }], ['legacy'], ['spf']]],
    ['l44', 4, 'ida jan greta clara anna', T4, [['deleted', { u: 'ida' }], ['deleted', { u: 'jan' }], ['deleted', { u: 'greta' }], ['gpolink', { g: 'Branch' }], ['gpolink', { g: 'HR' }], ['nested', { g: 'HR' }], ['lost', { g: 'Accounts' }], ['norec', { v: 'intranet' }], ['replink'], ['forever', { u: 'greta' }]]],
    ['l45', 4, 'cust anna clara ida', T4, [['wrongrec', { v: 'shop', n: 80 }], ['lxdisk'], ['lxsvc'], ['lxcert'], ['srvoff', { m: 'hv1' }], ['snapshot', { m: 'sql1' }], ['vmvlan', { m: 'sql1' }], ['svcpw', { m: 'sql1', s: 'sql' }], ['fwport', { m: 'web1' }], ['nofwd']]],
    ['l46', 4, 'anna clara ida eva', T4, [['partner'], ['dns2'], ['dfs'], ['ha', { m: 'web1' }], ['ha', { m: 'sql1' }], ['spareram'], ['repldns'], ['raid', { m: 'fs1', n: 1 }], ['bkoffline'], ['alert', { m: 'fs1' }]], { setup: fs2 }],
    ['l47', 4, 'anna clara eva henry ida', T4, [['eviltask'], ['adminuser', { u: 'eva' }], ['svcperson', { m: 'web1', s: 'iis' }], ['taskacct', { v: 'report' }], ['gpoorder', { g: 'Sales' }], ['ntfsdeny', { u: 'clara' }], ['mailrule', { u: 'henry' }], ['rdpopen', { m: 'fs1' }], ['bksrc', { m: 'fs1' }], ['macro'], ['everyone', { g: 'Management' }]]],
    ['l48', 4, 'ida jan anna eva', T4, [['import'], ['notjoined', { u: 'ida' }], ['notjoined', { u: 'jan' }], ['pcdns', { u: 'jan' }], ['subnet'], ['dhcpfull'], ['sharegone', { g: 'Branch' }], ['ntfsmiss', { g: 'Branch' }], ['gpolink', { g: 'Branch' }], ['scope', { g: 'Branch' }], ['nolic', { u: 'ida' }], ['spf']]],
    ['l49', 4, 'anna clara eva henry ida', T4, [['srvoff', { m: 'dc1' }], ['srvoff', { m: 'dc2', ...strict }], ['srvoff', { m: 'fs1' }], ['srvoff', { m: 'hv1' }], ['srvoff', { m: 'sql1' }], ['srvoff', { m: 'web1' }], ['svcdown', { m: 'sql1', s: 'sql' }], ['repltime'], ['timesrc'], ['dhcpauth'], ['raid', { m: 'fs1', n: 3 }], ['queue'], ['pcclock', { u: 'eva', n: 25 }]]],
    ['l50', 4, 'anna clara eva henry ida', T4, [['promote', { m: 'dc2' }], ['dns2'], ['partner'], ['role2', { m: 'fs2', v: 'files' }], ['dfs'], ['ha', { m: 'web1' }], ['ha', { m: 'sql1' }], ['spareram'], ['gpofilter', { g: 'Support', v: 'HR' }], ['certold'], ['certbind'], ['adminuser', { u: 'finn' }], ['laps'], ['raid', { m: 'fs1', n: 0 }], ['bktest'], ['bkoffline']], { special: 'chaos', setup: fs2, chaos: SIX }],

    /* ----- the second half: easy ones first, really hard ones last. The order that players see comes from order.js ----- */
    ['c1', 1, 'anna ben', ['pc', 'ad'], [['pcoff', { u: 'anna' }], ['locked', { u: 'ben' }]]],
    ['c2', 1, 'clara eva', ['pc', 'ad'], [['unplugged', { u: 'clara' }], ['badpw', { u: 'eva' }]]],
    ['c3', 1, 'finn anna greta', ['ad', 'svc'], [['hours', { u: 'finn' }], ['pcspool', { u: 'anna' }], ['disabled', { u: 'greta' }]]],
    ['c4', 1, 'anna ben', ['pr', 'svc'], [['paused'], ['prnport'], ['driver']]],
    ['c5', 1, 'anna ben clara david eva', ['ad', 'pc', 'pr', 'svc'], [['locked', { u: 'anna' }], ['pcoff', { u: 'ben' }], ['queue'], ['badpw', { u: 'clara' }], ['unplugged', { u: 'david' }], ['hours', { u: 'eva' }], ['prnport']], { special: 'waves', waves: [2, 2, 3] }],
    ['c6', 1, 'david anna eva', ['tm', 'svc', 'ad', 'ev'], [['hog', { u: 'david', v: 'CoinMiner.exe' }], ['avoff', { u: 'david' }], ['expired', { u: 'eva' }], ['guest']]],
    ['c7', 1, 'henry greta ben clara', ['pc', 'fs', 'ad'], [['unplugged', { u: 'henry' }], ['pcoff', { u: 'greta' }], ['pcdisk', { u: 'ben' }], ['sharegone', { g: 'Accounts' }]]],
    ['c8', 1, 'eva clara greta finn', ['ad', 'pr', 'svc', 'tm'], [['pcspool', { u: 'eva' }], ['prnport'], ['nogroup', { u: 'clara' }], ['hog', { u: 'greta' }], ['locked', { u: 'finn' }]]],

    ['c9', 2, 'anna clara eva', ['gp', 'ad', 'ev', 'ps'], [['rootlink', { v: 'printers' }], ['officeoff'], ['gpolink', { g: 'Support' }], ['hours', { u: 'clara' }]]],
    ['c10', 2, 'anna clara eva', ['tm', 'svc', 'sm', 'disk', 'ad', 'ev', 'ps'], [['srvhog', { m: 'web1' }], ['svclock', { m: 'web1', s: 'iis' }], ['volfull', { m: 'fs1', d: 'D' }], ['hours', { u: 'eva' }]]],
    ['c11', 2, 'anna clara eva greta', T2, [['norec', { v: 'intranet' }], ['fwport', { m: 'web1' }], ['certold'], ['certbind'], ['svcpw', { m: 'sql1', s: 'sql' }], ['rootlink', { v: 'printers' }], ['prnport']], { special: 'window', limit: 11 }],
    ['c12', 2, 'anna ben eva', ['ad', 'gp', 'ev', 'ps'], [['locked', { u: 'anna' }], ['locked', { u: 'ben' }], ['lockout', { v: '2' }], ['nestadmin', { g: 'Support' }], ['guest']]],
    ['c13', 2, 'anna clara eva greta', ['sm', 'dns', 'dhcp', 'pr', 'svc', 'pc', 'ev', 'ps'], [['pcoff', { u: 'greta' }], ['dhcpdns'], ['srvip', { m: 'fs1' }], ['svcdown', { m: 'fs1', s: 'spool' }], ['prnport']]],
    ['c14', 2, 'anna clara eva finn', T2, [['srvhog', { m: 'fs1', v: 'BackupTool.exe' }], ['norec', { v: 'intranet' }], ['svclock', { m: 'sql1', s: 'sql' }], ['pcdns', { u: 'eva' }], ['nogroup', { u: 'finn' }], ['officeoff']]],
    ['c15', 2, 'anna clara eva greta', T2, [['officeoff'], ['lockout', { v: '0' }], ['nestadmin', { g: 'Sales' }], ['adminuser', { u: 'eva' }], ['everyone', { g: 'HR' }], ['fwoff', { m: 'web1' }], ['smb1', { m: 'fs1' }], ['guest']]],

    ['c16', 3, 'anna clara eva', T3, [['bkfull'], ['svclock', { m: 'bk1', s: 'backup' }], ['bksrc', { m: 'fs1' }], ['bkoff'], ['taskoff', { v: 'cleanup' }], ['bktest'], ['locked', { u: 'eva' }]]],
    ['c17', 3, 'anna clara david eva', T3, [['unplugged', { u: 'david' }], ['snapshot', { m: 'test1', ...strict }], ['vmvlan', { m: 'web1' }], ['srvhog', { m: 'web1' }], ['fwport', { m: 'web1' }], ['vmtiny', { m: 'sql1' }], ['svcdown', { m: 'sql1', s: 'sql' }], ['alert', { m: 'fs1' }]]],
    ['c18', 3, 'anna ben clara eva greta', T3, [['pcoff', { u: 'ben' }], ['hours', { u: 'greta' }], ['dhcpdns'], ['srvhog', { m: 'fs1' }], ['volfull', { m: 'fs1', d: 'D' }], ['gpopath', { g: 'Support' }], ['rootlink', { v: 'printers' }], ['svclock', { m: 'web1', s: 'iis' }], ['certold'], ['certbind']], { special: 'silent' }],
    ['c19', 3, 'anna ben clara eva finn', T3, [['spray'], ['lockout', { v: '0' }], ['avoff', { u: 'anna' }], ['nestadmin', { g: 'Support' }], ['guest'], ['stale', { u: 'paul' }], ['laps'], ['krbtgt'], ['bkoffline']]],
    ['c20', 3, 'anna clara eva greta', T3, [['srvip', { m: 'web1', n: 140 }], ['fwport', { m: 'web1' }], ['certold'], ['certbind'], ['svcpw', { m: 'sql1', s: 'sql' }], ['vmtiny', { m: 'sql1' }], ['officeoff'], ['macro'], ['bkoff'], ['hours', { u: 'eva' }]]],

    ['c21', 4, 'cust anna ida', T4, [['wrongrec', { v: 'shop', n: 88 }], ['lxport'], ['lxdisk'], ['lxconf'], ['lxperm'], ['lxupd'], ['lxroot'], ['locked', { u: 'ida' }]]],
    ['c22', 4, 'anna clara henry ida', T4, [['mailfull', { u: 'anna' }], ['mailfull', { u: 'henry' }], ['nolic', { u: 'clara' }], ['mailrule', { u: 'clara' }], ['syncsvc'], ['scope', { g: 'Branch' }], ['sender'], ['legacy'], ['spf']]],
    ['c23', 4, 'anna clara henry ida jan', T4, [['srvip', { m: 'fs1' }], ['dhcpfull'], ['repldns'], ['repltime'], ['subnet'], ['gpolink', { g: 'Branch' }], ['hours', { u: 'jan' }], ['unplugged', { u: 'henry' }], ['rootlink', { v: 'base' }], ['krbtgt']]],
    ['c24', 4, 'cust anna clara eva ida', T4, [['svclock', { m: 'sql1', s: 'sql' }], ['srvhog', { m: 'web1' }], ['lxport'], ['volfull', { m: 'fs1', d: 'D' }], ['rootlink', { v: 'printers' }], ['replink'], ['hours', { u: 'ida' }], ['lxconf'], ['certold'], ['certbind'], ['mailfull', { u: 'anna' }], ['spray'], ['guest'], ['krbtgt'], ['bkoff']], { special: 'waves', waves: [3, 4, 4, 4] }],
    ['c25', 4, 'cust anna clara ida jan', T4, [['wrongrec', { v: 'shop', n: 88 }], ['lxport'], ['lxdisk'], ['lxconf'], ['lxcert'], ['lxupd'], ['lxroot'], ['vmtiny', { m: 'sql1' }], ['svclock', { m: 'sql1', s: 'sql' }], ['srvhog', { m: 'web1' }], ['nofwd'], ['mailfull', { u: 'jan' }]]],
    ['c26', 4, 'anna clara eva henry ida', T4, [['spray'], ['hacked', { u: 'clara' }], ['session', { u: 'clara' }], ['mailrule', { u: 'clara' }], ['eviltask'], ['adminuser', { u: 'eva' }], ['nestadmin', { g: 'HR' }], ['guest'], ['avoff', { u: 'henry' }], ['rdpopen', { m: 'fs1' }], ['legacy'], ['krbtgt'], ['bkoffline']]],
    ['c27', 4, 'anna clara eva ida jan', T4, [['srvip', { m: 'fs1' }], ['srvip', { m: 'web1', n: 140 }], ['srvip', { m: 'sql1', n: 141 }], ['dhcpfull'], ['dhcpdns'], ['gwopt'], ['nofwd'], ['prnport'], ['subnet'], ['repldns'], ['notjoined', { u: 'ida' }], ['pcdns', { u: 'jan' }], ['fwport', { m: 'web1' }]]],
    ['c28', 4, 'anna clara eva henry ida', T4, [['srvoff', { m: 'hv1' }], ['raid', { m: 'fs1', n: 2 }], ['snapshot', { m: 'sql1' }], ['vmtiny', { m: 'sql1' }], ['vmvlan', { m: 'web1' }], ['srvhog', { m: 'web1' }], ['volfull', { m: 'fs1', d: 'D' }], ['bkfull'], ['svclock', { m: 'bk1', s: 'backup' }], ['bkoff'], ['bktest'], ['alert', { m: 'fs1' }], ['patches'], ['ha', { m: 'web1' }]]],
    ['c29', 4, 'anna ben clara henry ida jan', T4, [['deleted', { u: 'ida' }], ['hours', { u: 'jan' }], ['lockout', { v: '2' }], ['locked', { u: 'ben' }], ['syncsvc'], ['scope', { g: 'Sales' }], ['nolic', { u: 'anna' }], ['nomfa', { u: 'henry' }], ['mailfull', { u: 'clara' }], ['mailfull', { u: 'henry' }], ['mailrule', { u: 'ben' }], ['sender'], ['legacy'], ['spf']]],
    ['c30', 4, 'anna clara eva greta henry ida', T4, [['gpoforced'], ['gpoorder', { g: 'Sales' }], ['gpofilter', { g: 'Accounts', v: 'HR' }], ['gpooff', { g: 'Support' }], ['gpoblock', { g: 'HR' }], ['gpopath', { g: 'Management' }], ['gpolink', { g: 'Branch' }], ['rootlink', { v: 'printers' }], ['rootlink', { v: 'base' }], ['pwpolicy'], ['officeoff'], ['lockout', { v: '0' }], ['macro'], ['laps'], ['nested', { g: 'Management' }]]],
    ['c31', 4, 'cust anna clara milo ida', T4, [['takedhcp'], ['dhcpdns', { v: '10.0.0.10' }], ['fsmo'], ['metadata'], ['timesrc'], ['newuser', { u: 'milo' }], ['nogroup', { u: 'milo' }], ['srvip', { m: 'web1', n: 140 }], ['srvhog', { m: 'fs1' }], ['svclock', { m: 'sql1', s: 'sql' }], ['certold'], ['certbind'], ['lxport'], ['lxconf'], ['mailfull', { u: 'clara' }], ['bkoff']]],
    ['c32', 4, 'cust anna clara eva henry ida', T4, [['srvhog', { m: 'web1' }], ['svclock', { m: 'sql1', s: 'sql' }], ['lxport'], ['hours', { u: 'clara' }], ['rootlink', { v: 'printers' }], ['volfull', { m: 'fs1', d: 'D' }],
      ['spray'], ['eviltask'], ['nestadmin', { g: 'Support' }], ['guest'], ['krbtgt'], ['mailfull', { u: 'anna' }],
      ['certold'], ['certbind'], ['lxconf'], ['raid', { m: 'fs1', n: 2 }], ['alert', { m: 'fs1' }], ['bkoff'], ['srvip', { m: 'web1', n: 140 }],
      ['promote', { m: 'dc2' }], ['dns2'], ['partner'], ['role2', { m: 'fs2', v: 'files' }], ['dfs'], ['ha', { m: 'web1' }], ['ha', { m: 'sql1' }], ['spareram'], ['bktest'], ['bkoffline']], { special: 'final', waves: [6, 6, 7, 10], setup: fs2, chaos: SIX }]
  ];

  /* PC hardware: ten tickets of their own, next to the path of the 100 levels. now = a PC in pieces that nobody has switched on yet */
  const now = { u: 'greta', now: true, ...strict };
  const HARD = [
    ['h1', 1, 'anna ben', ['hw', 'pc'], [['hwcable', { u: 'anna', v: 'switch' }], ['hwport', { u: 'ben' }]]],
    ['h2', 1, 'eva david', ['hw', 'pc'], [['hwmem', { u: 'eva', n: 4 }], ['hwcable', { u: 'david', v: 'cable' }]]],
    ['h3', 1, 'clara finn', ['hw', 'pc'], [['hwdisk', { u: 'clara' }], ['hwbtn', { u: 'finn' }]]],
    ['h4', 1, 'david greta', ['hw', 'pc', 'ev'], [['hwdust', { u: 'david' }], ['hwfan', { u: 'greta' }]]],
    ['h5', 1, 'henry anna ben', ['hw', 'pc', 'ev'], [['hwbat', { u: 'henry' }], ['hwp8', { u: 'anna' }], ['hwgpu', { u: 'ben', v: 'power' }]]],
    ['h6', 1, 'clara david eva', ['hw', 'pc'], [['hwmore', { u: 'clara' }], ['hwcard', { u: 'david' }], ['hwdata', { u: 'eva' }]]],
    ['h7', 1, 'anna ben clara', ['hw', 'pc', 'tm', 'ev'], [['hwram', { u: 'anna', n: 2 }], ['hwpsu', { u: 'ben' }], ['hog', { u: 'clara' }]]],
    ['h8', 1, 'clara ben eva david', ['hw', 'pc', 'tm', 'ev'], [['hwssd', { u: 'clara' }], ['hwgpu', { u: 'ben', v: 'seat' }], ['hwmem', { u: 'eva', n: 2 }], ['pcdisk', { u: 'david' }]]],
    ['h9', 1, 'anna ben clara david eva', ['hw', 'pc', 'ad', 'tm', 'ev'], [['hwpsu', { u: 'anna' }], ['hwp8', { u: 'ben' }], ['hwgpu', { u: 'ben', v: 'seat' }], ['hwport', { u: 'clara' }], ['bitlocker', { u: 'david' }], ['hwbat', { u: 'eva' }]]],
    ['h10', 1, 'greta henry', ['hw', 'pc'], [['hbcpu', now], ['hbcool', now], ['hbmem', now], ['hbssd', now], ['hwp24', now], ['hwp8', now], ['hwbtn', now], ['hbwin', now]]]
  ];

  /* Microsoft 365: ten tickets of their own in a company without servers. run = the written rule for this emergency, and the person it is about */
  const CLOUD = [
    ['m1', 0, 'henry anna', ['ms'], [['msrevoke', { u: 'henry', v: 'lost' }], ['mslost', { u: 'henry' }], ['msapp', { u: 'henry' }], ['msretire', { u: 'henry' }]], { run: ['lost', 'henry'] }],
    ['m2', 0, 'lea anna', ['ms'], [['msapp', { u: 'lea', v: 'new' }], ['msteam', { u: 'lea' }], ['mslic', { u: 'lea', v: 'loc' }]]],
    ['m3', 0, 'eva finn clara', ['ms'], [['msnobox', { u: 'eva' }], ['msnosend', { u: 'finn' }], ['mspw', { u: 'clara' }], ['mslogin']]],
    ['m4', 0, 'clara ben anna', ['ms'], [['msheld', { u: 'clara' }], ['msfull', { u: 'ben' }], ['msspam', { u: 'anna' }], ['msdmarc']]],
    ['m5', 0, 'ben clara david', ['ms'], [['mstrip', { u: 'ben' }], ['msenc', { u: 'clara' }], ['msupd', { u: 'david' }], ['msreport']]],
    ['m6', 0, 'clara eva anna ben greta', ['ms'], [['msgone', { g: 'Accounts' }], ['msover', { g: 'Support' }], ['msguest', { u: 'anna', g: 'Sales' }], ['msname', { u: 'ben' }], ['msowner', { u: 'greta', g: 'HR' }]]],
    ['m7', 0, 'anna henry', ['ms'], [['msrole', { u: 'finn', v: 'helpdesk' }], ['msrole', { u: 'paul' }], ['mslink'], ['msshare'], ['msallow'], ['msreport']]],
    ['m8', 0, 'nora anna', ['ms'], [['msbye', { u: 'paul' }], ['msconvert', { u: 'paul', v: 'anna' }], ['msdrive', { u: 'paul', v: 'anna' }], ['msretire', { u: 'paul', v: 'left' }], ['msfreelic', { u: 'paul' }], ['mslic', { u: 'nora', n: 0 }]], { run: ['left', 'paul'] }],
    ['m9', 0, 'greta anna', ['ms'], [['msstolen', { u: 'greta' }], ['msrevoke', { u: 'greta', v: 'alien' }], ['msalien', { u: 'greta' }], ['msconsent', { u: 'greta' }], ['msfwd', { u: 'greta' }], ['mslimit', { u: 'greta' }]], { run: ['stolen', 'greta'] }],
    ['m10', 0, 'anna ben clara david eva finn greta henry', ['ms'], [['msdown'], ['msapp', { u: 'henry' }], ['mstrip', { u: 'ben' }], ['msenc', { u: 'david' }], ['msnosend', { u: 'finn' }], ['msheld', { u: 'clara' }], ['msover', { g: 'HR' }], ['mslink'], ['msrole', { u: 'paul' }]]]
  ];

  /* Commands only: ten tickets of their own without the tools with buttons, see cmds.js */
  const P = ['ps'], SHELL = [
    ['k1', 1, 'anna ben', P, [['locked', { u: 'anna' }], ['svcdown', { m: 'fs1', s: 'spool' }]]],
    ['k2', 1, 'ben clara eva', P, [['badpw', { u: 'ben' }], ['disabled', { u: 'clara' }], ['nogroup', { u: 'eva' }]]],
    ['k3', 1, 'finn david greta', P, [['expired', { u: 'finn' }], ['queue'], ['pcspool', { u: 'david' }]]],
    ['k4', 1, 'anna clara henry', P, [['gwopt'], ['wrongrec', { v: 'fs1', n: 77 }], ['nofwd']]],
    ['k5', 1, 'anna clara eva henry', P, [['sharegone', { g: 'Sales' }], ['sharero', { g: 'Accounts' }], ['ntfsdeny', { u: 'eva' }], ['everyone', { g: 'IT' }]]],
    ['k6', 1, 'ben david eva greta', P, [['gpolink', { g: 'Sales' }], ['gpooff', { g: 'Accounts' }], ['gpofilter', { g: 'Support', v: 'HR' }], ['ou', { u: 'greta' }]]],
    ['k7', 2, 'anna ben clara', P, [['fwport', { m: 'web1' }], ['volfull', { m: 'web1', d: 'C' }], ['svclock', { m: 'sql1', s: 'sql' }], ['smb1', { m: 'fs1' }]]],
    ['k8', 3, 'anna david finn', P, [['snapshot', { m: 'test1', ...strict }], ['srvoff', { m: 'sql1' }], ['vmvlan', { m: 'web1' }], ['grow', { m: 'fs1', d: 'D' }], ['taskoff', { v: 'cleanup' }]]],
    ['k9', 4, 'cust anna ida', ['sh', 'ps'], [['lxdisk'], ['lxperm'], ['lxport'], ['lxcert'], ['lxroot'], ['norec', { v: 'intranet' }]]],
    ['k10', 4, 'anna ben clara david eva henry cust', ['ps', 'sh'], [['spray'], ['adminuser', { u: 'paul' }], ['eviltask'], ['guest'], ['krbtgt'], ['dhcpfull'], ['wrongrec', { v: 'intranet', n: 44 }], ['fwport', { m: 'web1' }], ['lxsvc'], ['lxupd']]]
  ];

  /* The level in which a domain is built starts with a new server, a file server and four PCs. No domain, no users, no policies */
  function empty(w) {
    w.srv.dc1 = { name: 'WIN-7K2M9QD', ip: '', auto: true, on: true, joined: false, roles: [], svc: {}, vol: w.srv.dc1.vol, dns1: '', fw: true, web: false, smb1: false, rdp: 'admins', skew: 0 };
    Object.assign(w, { dom: false, users: { 'adm-it': w.users['adm-it'] }, hr: ['anna', 'ben', 'eva', 'finn'], shares: {}, groups: { 'Domain Admins': { in: [] } }, gpo: { base: w.gpo.base }, holder: '', bare: true });
    w.ou = { root: { up: '', block: false, links: [Sys.link('base')] }, New: { up: 'root', block: false, links: [] }, Left: { up: 'root', block: false, links: [] } }; w.dns.rec = { fs1: '10.0.0.20' };
    w.dhcp = { srv: '', from: '10.0.0.100', to: '10.0.0.109', used: 12, gw: '', dns1: '', dns2: '', auth: false, partner: '' }; w.skip = ['print'];
    for (const p in w.pcs) w.pcs[p].joined = w.pcs[p].trust = false;
  }

  /* Names for the texts of a fault: person, PC, server, department */
  function facts(w, k, p) {
    const u = p.u, m = p.m, g = p.g || (u && PEOPLE[u] ? PEOPLE[u][1] : '');
    return { ...p, W: PEOPLE[p.v] ? PEOPLE[p.v][0] : '', U: u && PEOPLE[u] ? PEOPLE[u][0] : u || '', F: u && PEOPLE[u] ? Sys.first(u) : u || '', PC: u && w.pcs[u] ? w.pcs[u].name : '', M: m && w.srv[m] ? w.srv[m].name : (m || '').toUpperCase(), HOST: m && w.vm && w.vm[m] ? w.srv[w.vm[m].host].name : '', S: p.s ? SERVICE[p.s] : '', G: g, IP: p.v ? target(w, p.v) || '' : '', path: g && w.shares[g] ? `\\\\${w.srv[w.shares[g].srv].name}\\${g}` : '', spare: m && p.d && w.srv[m] ? w.srv[m].vol[p.d].size / 2 : 0 };
  }
  function build(id, size, people, tools, faults, more) {
    more = more || {}; people = people.split(' '); const waves = more.waves, waveOf = i => { let n = 0; for (let k = 0; waves && k < waves.length && i >= waves[k]; k++) { i -= waves[k]; n++; } return n; };
    const make = () => { const w = Sys.company(size, people); if (more.setup) more.setup(w); if (waves) w.wave = 0; steps.filter(s => !s.wave).forEach(s => s.kind.make(w, s.p)); return w; };
    /* Levels with waves: the next calls come in as soon as the last ones are done, or at once with now. Returns how many are new */
    const next = (w, now) => { let n = 0; while (waves && w.wave < waves.length - 1 && ((now && !n) || steps.every(s => s.wave > w.wave || s.done(w)))) { w.wave++; const more = steps.filter(s => s.wave === w.wave); more.forEach(s => { try { s.kind.make(w, s.p); } catch (e) { /* the player has deleted it */ } }); n += more.length; } return n; };
    const count = {}, plain = Sys.company(size, people); if (more.setup) more.setup(plain);
    const steps = faults.map(([k, p], i) => {
      p = p || {}; const kind = K[k], c = count[k] = (count[k] || 0) + 1; if (!kind) throw Error(k);
      const wave = waveOf(i), here = w => wave <= (w.wave || 0), done = w => { try { return here(w) && !!kind.done(w, p); } catch (e) { return false; } };
      return { id: k + (c > 1 ? c : ''), k, kind, p, wave, here, layer: kind.stage, strict: !!(kind.strict || p.strict), tool: tools.includes(kind.tool) ? kind.tool : 'ps', ui: kind.ui(p), f: facts(plain, k, p), done, 
        // the player may have broken so much that this step isn't possible yet: then done() stays false
        solve: w => { if (!here(w)) next(w); if (here(w) && !done(w)) try { kind.solve(w, p); } catch (e) { if (!w.srv) throw e; } } };
    });
    /* fsmo: DC1 is gone for good, so DC2 answers for DNS */
    const dns = steps.some(s => s.k === 'fsmo') ? '10.0.1.10' : '10.0.0.10'; steps.forEach(s => { s.f.DNS = dns; });
    /* vmram has moved TEST1 to HV1, and it can't go back before its checkpoint is gone */
    if (steps.some(s => s.k === 'vmram')) steps.filter(s => s.k === 'snapshot').forEach(s => { s.f.HOST = 'HV1'; });
    let goal = null;
    const L = { id, sys: true, size, pcs: people, tools, steps, special: more.special || '', waves, next, more: w => !!waves && w.wave < waves.length - 1, limit: more.limit, only: !!more.only, run: more.run, spare: more.spare || [], chaos: more.chaos, world: make, wrong: w => Sys.excess(w, goal = goal || Sys.posture(solved(L))) };
    if (L.only) L.medal = Cmds.medal(L); return L;
  }
  /* Repairs everything. Some steps need another one first, so it goes round until nothing is left */
  function solved(L, skip, back) { const w = L.world(), list = back ? L.steps.slice().reverse() : L.steps; for (let i = 0; i < 4 + (L.waves || []).length; i++) list.forEach(s => { if (s.id !== skip && !s.done(w)) s.solve(w); }); return w; }

  const works = (L, w) => L.pcs.map(u => { const c = Sys.chain(w, u), tests = c.tests.filter(t => !(w.skip || []).includes(t.need)); return { pc: u, tests: tests.map(t => ({ id: t.need, ok: t.ok, r: t })), ok: tests.every(t => t.ok), bad: tests.filter(t => !t.ok).sort((a, b) => a.stage - b.stage)[0] || null }; });
  /* What somebody would say on the phone if only this one fault were there */
  function call(L, s) { if (!s.heard) { const w = Sys.company(L.size, L.pcs); s.kind.make(w, s.p); s.heard = { u: '', code: '' }; for (const u of L.pcs) { const b = Sys.chain(w, u).bad; if (b) { s.heard = { u, code: b.code }; break; } } } return s.heard; }
  /* One server after the other is switched off, and everybody must be able to go on working */
  function chaos(L, w) {
    for (const m of L.chaos || []) { const x = Sys.clone(w); for (const u in x.users) delete x.users[u].recent; if (!x.srv[m] || x.srv[m].gone) continue; x.srv[m].on = false; for (const u of L.pcs) for (const n of u === 'cust' ? ['shop'] : ['signin', 'share:' + PEOPLE[u][1], 'intranet', 'internet']) { const r = Sys.reach(x, u, n); if (!r.ok) return { m, u, n, r }; } }
    return null;
  }
  function gaps(L, w) {
    const out = L.steps.filter(s => s.here(w) && s.strict && !s.done(w)).map(s => ({ id: s.id, step: s }));
    if (!out.length) L.wrong(w).slice(0, 3).forEach(x => out.push({ id: 'x_' + x.id, x }));
    if (!out.length && L.more(w)) out.push({ id: 'wave', wave: true });
    if (!out.length && L.chaos) { const c = chaos(L, w); if (c) out.push({ id: 'chaos', c }); }
    return out;
  }

  /* ===== Random tickets: faults that don't get in each other's way. The same seed gives the same ticket ===== */
  const A1 = ['anna', 'ben', 'clara', 'david', 'eva', 'finn', 'greta', 'henry'], dep = u => PEOPLE[u][1];
  const person = ['pcoff', 'unplugged', 'hours', 'locked', 'badpw', 'disabled', 'expired', 'nogroup', 'ou', 'deleted', 'compoff', 'pcdisk', 'hog', 'pcsvc', 'trust', 'pcclock', 'pcdns', 'bitlocker', 'rollback', 'wipe', 'ntfsdeny'], folder = ['sharegone', 'sharero', 'ntfsmiss', 'lost', 'gpolink', 'gpooff', 'gpofilter', 'gpopath', 'gpoorder', 'nested'];
  /* Hardware faults for the random tickets of level 1. They only come with the numbers from 10000: a ticket that somebody started before must stay as it was */
  const HARDWARE = [['hwcable', { v: 'cable' }], ['hwcable', { v: 'switch' }], ['hwport'], ['hwmem', { n: 2 }], ['hwmem', { n: 4 }], ['hwram', { n: 4 }], ['hwbtn'], ['hwp8'], ['hwgpu', { v: 'power' }], ['hwgpu', { v: 'seat' }], ['hwfan'], ['hwdust'], ['hwbat'], ['hwdisk'], ['hwpsu'], ['hwssd']].map(([k, p]) => [k, 'person', p]);
  const POOL = [
    [...person.map(k => [k, 'person']), ...folder.map(k => [k, 'folder']), ['queue', 'print'], ['paused', 'print'], ['driver', 'print'], ['svcdown', 'print', { m: 'fs1', s: 'spool' }], ['noprinter', 'print'], ['prnport', 'print'], ['srvhog', 'fs', { m: 'fs1' }], ['guest', 'guest'], ['officeoff', 'audit'], ['lockout', 'audit', { v: '2' }], ['nofwd', 'net'], ['gwopt', 'net'], ['dhcpfull', 'dhcp'], ['dhcpauth', 'dhcp'], ['svcdown', 'dhcp', { m: 'dc1', s: 'dhcp' }], ['dhcpdns', 'dhcp'], ['wrongrec', 'fs', { v: 'fs1', n: 77 }], ['volfull', 'fs', { m: 'fs1', d: 'D' }], ['svcdown', 'fs', { m: 'fs1', s: 'files' }], ['srvoff', 'fs', { m: 'fs1' }], ['stale', 'paul', { u: 'paul' }], ['everyone', 'audit', { g: 'IT' }]],
    [['srvhog', 'web', { m: 'web1' }], ['svclock', 'web', { m: 'web1', s: 'iis' }], ['svclock', 'sql', { m: 'sql1', s: 'sql' }], ['vmtiny', 'sql', { m: 'sql1' }], ['bkoff', 'bk'], ['krbtgt', 'krb'], ['norec', 'web', { v: 'intranet' }], ['wrongrec', 'web', { v: 'intranet', n: 44 }], ['svcpw', 'web', { m: 'web1', s: 'iis' }], ['certbind', 'web'], ['fwport', 'web', { m: 'web1' }], ['volfull', 'web', { m: 'web1', d: 'C' }], ['svcdown', 'sql', { m: 'sql1', s: 'sql' }], ['grow', 'sql', { m: 'sql1', d: 'D' }], ['srvoff', 'sql', { m: 'sql1' }], ['vmvlan', 'sql', { m: 'sql1' }], ['snapshot', 'hv', { m: 'test1', ...strict }], ['raid', 'raid', { m: 'fs1', n: 1 }], ['bkoffline', 'bk'], ['bktest', 'bk'], ['bksrc', 'bk', { m: 'sql1' }], ['taskoff', 'ts', { v: 'cleanup' }], ['smb1', 'audit', { m: 'fs1' }], ['macro', 'audit'], ['laps', 'audit'], ['adminuser', 'paul', { u: 'paul' }]],
    [['replink', 'rp'], ['repldns', 'rp'], ['repltime', 'rp'], ['timesrc', 'time'], ['subnet', 'site'], ['syncsvc', 'cl'], ['scope', 'cl', { g: 'Sales', ...strict }], ['nolic', 'lic', { u: 'anna' }], ['nomfa', 'lic', { u: 'henry' }], ['legacy', 'audit'], ['spf', 'spf'], ['lxsvc', 'lx'], ['lxdisk', 'lx'], ['lxperm', 'lx'], ['lxcert', 'lx'], ['lxport', 'lx'], ['lxconf', 'lx'], ['lxupd', 'lx'], ['lxroot', 'lx'], ['mailfull', 'lic', { u: 'clara' }]]
  ];
  /* Random tickets with commands only. Never change the order: a ticket that somebody has started is built again from its number */
  const SHELLPOOL = [...['locked', 'badpw', 'disabled', 'expired', 'nogroup', 'ou', 'deleted', 'compoff', 'hours', 'hog', 'pcdisk', 'ntfsdeny'].map(k => [k, 'person']), ...['sharegone', 'sharero', 'ntfsmiss', 'gpolink', 'gpooff', 'gpofilter', 'nested'].map(k => [k, 'folder']), ['queue', 'print'], ['driver', 'print'], ['prnport', 'print'], ['svcdown', 'print', { m: 'fs1', s: 'spool' }],
    ['srvhog', 'fs', { m: 'fs1' }], ['wrongrec', 'fs', { v: 'fs1', n: 77 }], ['volfull', 'fs', { m: 'fs1', d: 'D' }], ['svcdown', 'fs', { m: 'fs1', s: 'files' }], ['nofwd', 'net'], ['gwopt', 'net'], ['dhcpfull', 'dhcp'], ['dhcpauth', 'dhcp'], ['svcdown', 'dhcp', { m: 'dc1', s: 'dhcp' }], ['dhcpdns', 'dhcp'],
    ['srvhog', 'web', { m: 'web1' }], ['svclock', 'web', { m: 'web1', s: 'iis' }], ['norec', 'web', { v: 'intranet' }], ['wrongrec', 'web', { v: 'intranet', n: 44 }], ['fwport', 'web', { m: 'web1' }], ['volfull', 'web', { m: 'web1', d: 'C' }], ['svcdown', 'sql', { m: 'sql1', s: 'sql' }], ['svclock', 'sql', { m: 'sql1', s: 'sql' }], ['vmtiny', 'sql', { m: 'sql1' }], ['grow', 'sql', { m: 'sql1', d: 'D' }], ['srvoff', 'sql', { m: 'sql1' }], ['vmvlan', 'sql', { m: 'sql1' }],
    ['snapshot', 'hv', { m: 'test1', ...strict }], ['guest', 'guest'], ['stale', 'paul', { u: 'paul' }], ['adminuser', 'paul', { u: 'paul' }], ['everyone', 'audit', { g: 'IT' }], ['smb1', 'audit', { m: 'fs1' }], ['officeoff', 'audit'], ['taskoff', 'ts', { v: 'cleanup' }], ['krbtgt', 'krb'], ['timesrc', 'time'], ...Object.keys(Cmds.LX).map(k => [k, 'lx'])];
  function random(seed, grade) {
    let s = seed >>> 0 || 1; const rnd = n => { s = (s * 1664525 + 1013904223) >>> 0; return Math.floor(s / 4294967296 * n); };
    const cloud = grade === 3, shell = grade === 4, size = [1, 3, 4, 0, 4][grade], count = [3, 5, 8, 6, 4][grade], hard = seed >= 10000 && grade < 3, pool = cloud ? MS.POOL : shell ? SHELLPOOL : [...POOL.slice(0, grade + 1).flat(), ...(hard ? HARDWARE : [])].filter(([k]) => size !== 1 || !['pcsvc'].includes(k)), taken = new Set(), faults = [], people = new Set(size > 3 ? ['cust', 'ida'] : []);
    for (let i = 0; i < 400 && faults.length < count; i++) {
      /* in the cloud, half of the faults make somebody call */ const from = cloud && faults.length < 3 ? pool.filter(([x]) => !MS.KIND[x][5]) : shell && faults.length < 2 ? pool.filter(([x, , p]) => !K[x].strict && !(p && p.strict)) : pool, [k, key, fixed] = from[rnd(from.length)]; let p = { ...fixed }, keys = [key];
      if (key === 'person') { const u = A1[rnd(A1.length)]; p = { u, ...fixed }; keys = ['p:' + u, 'g:' + dep(u)]; }
      if (key === 'folder') { const g = ['Sales', 'Accounts', 'Support', 'HR'][rnd(4)]; p = { g, ...(k === 'gpofilter' ? { v: g === 'HR' ? 'Sales' : 'HR' } : {}) }; keys = ['g:' + g]; people.add(A1.find(u => dep(u) === g)); }
      if (keys.some(x => taken.has(x)) || faults.some(f => f[0] === k)) continue;
      keys.forEach(x => taken.add(x)); if (p.u && A1.includes(p.u)) people.add(p.u); faults.push([k, p]);
    }
    // first room on the host, then the servers, then everything that runs on them
    const first = f => ({ snapshot: 0, srvoff: 1 })[f[0]] ?? 2; faults.sort((a, b) => first(a) - first(b));
    for (const u of A1) if (people.size < 3) people.add(u);
    const L = build('rnd', size, [...people].join(' '), [T1.concat('gp', 'dns', 'dhcp', 'sm', 'disk'), T3, T4, ['ms'], faults.some(([k]) => Cmds.LX[k]) ? ['ps', 'sh'] : ['ps']][grade].concat(hard ? 'hw' : []), faults, shell ? { only: true } : {}); Object.assign(L, { seed, grade: 'rnd', rank: grade }); return L;
  }

  const hard = HARD.map(x => Object.assign(build(...x), { grade: 'hw' }));
  const cloud = CLOUD.map(x => Object.assign(build(...x), { grade: 'ms' }));
  const shells = SHELL.map(x => Object.assign(build(...x, { only: true }), { grade: 'ps' })), groups = { hw: hard, ms: cloud, ps: shells }; for (const g in groups) groups[g].forEach((l, i) => { l.gn = i + 1; });      // gn = the number inside the group
  const SysLevels = { list: [...LEVELS.map(x => build(...x)), ...hard, ...cloud, ...shells], hard, cloud, shells, groups, build, solved, works, gaps, chaos, call, random, facts, person: [...person, ...Object.keys(HW.FAULT).filter(k => k.startsWith('hw')), ...MS.PERSON], folder: [...folder, ...MS.FOLDER] };
  Kit.levels.push(...SysLevels.list);
  if (node) module.exports = SysLevels; else root.SysLevels = SysLevels;
})(typeof globalThis !== 'undefined' ? globalThis : this);

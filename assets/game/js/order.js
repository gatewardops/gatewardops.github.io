/* Sorts all levels from very easy to really hard and gives them their numbers 1 to 100. Loaded after every file with levels.
   Difficulty = the sum of all faults (1 = one click, 5 = a whole network plan) + half a point for every fault that nobody complains about
   + the size of the place in which one has to search + 3 points if the damage grows while the player works. Every tenth level is a special one with its own rules. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Kit = node ? require('./kit.js') : root.Kit;
  if (node) ['./net-kinds.js', './sys-levels.js'].forEach(f => require(f));
  const points = text => Object.fromEntries(text.trim().split(/\n/).flatMap(l => { const [n, ...list] = l.trim().split(/\s+/); return list.map(k => [k, +n]); }));
  const SYS = points(`
    1 hwcable hwport locked badpw expired disabled pcoff unplugged queue paused pcdisk hog alert
    1.5 hwdisk hwdata hbssd hbcpu hours driver prnport compoff mailfull nolic srvoff guest rollback wipe b_name
    2 hwmem hwbtn hwgpu hwfan hwdust hbmem hbcool svcdown pcspool pcsvc avoff nogroup newuser sharegone leaver stale forever pcclock lost trust bitlocker volfull bkrun bkoff srvhog adminuser fwoff smb1 rdpopen snapshot deleted sharero mailrule session nomfa ou oldgroup b_ip b_ous b_users b_join
    2.5 hwmore hwp24 hwp8 hwbat hbwin pcdns everyone norec wrongrec gpolink rootlink gpooff noprinter grow hacked certbind fwport officeoff macro laps legacy sender raid restore isolate svclock nestadmin notjoined taskoff lockout pwpolicy vmram vmvlan decline b_domain b_dhcp b_shares b_gpo
    3 hwpsu hwcard ntfsdeny ntfsmiss nested gpopath gpofilter gpoorder gpoblock gpoforced nofwd dhcpfull dhcpauth dhcpdns gwopt svcpw certold delegate bkfull bksrc bktest bkoffline vmtiny patches srvip scope syncsvc subnet spray lxdisk lxsvc lxcert
    3.5 hwram hwssd lxperm lxport lxconf lxupd lxroot taskacct svcperson spf replink repldns repltime timesrc krbtgt dns2 ha spareram
    4 import partner dfs takedhcp fsmo metadata eviltask promote role2
    1 msrevoke msretire mslogin msfull msdown msfwd
    1.5 mspw mslost msname msteam msowner msguest msfreelic msdrive mslink
    2 msapp mslic msnobox msnosend msheld msgone msover mstrip msrole msalien msstolen
    2.5 msenc msupd msreport msshare msallow msconsent msbye msdmarc
    3 msspam msconvert mslimit`);
  /* Network faults by kind, and the steps of the first ten tickets by name. What is not in the list has 2.5 */
  const NET = points(`
    1 loose srvplug clock uplink plug
    1.5 rdp pass key released wkey ssidoff portoff renew cert service forward telnet login save iossave fwdout sixwall sixpc
    2 dns address gateway double mask fixed wifi patch addr pcdns poe loop dhcpoff weakkey vkey
    2.5 rule pool poolgw pooldns record srvip apvlan lobby iosshut iospoe iosssh fwdnew fwdto ra cutpc
    3 cable crimp vlan iface wan peer vnet access phoneport back line lan net
    3.5 trunk order iosvlan iosnovlan ioserr sixnet cut
    4 iostrunk iosmode
    5 blank`);
  const score = L => {
    if (L.sys) return L.steps.reduce((n, s) => n + SYS[s.k] + (s.strict ? .5 : 0), 0) + (L.size - 1) * 1.5 + L.tools.length * .15 + (L.special === 'spread' ? 3 : 0);
    return L.steps.reduce((n, s) => n + (L.made ? NET[s.k] : NET[s.id] || 2.5), 0) + (L.pcs.length - 1) * .5 + Object.values(L.admin || {}).flat().length * .2;
  };
  const SPECIAL = ['c5', 'l20', 't10', 'c11', 'l30', 'c18', 'l40', 'c24', 'l50', 'c32'];
  const all = Kit.levels.filter(l => !['project', 'hw', 'ms', 'ps', 'nw'].includes(l.grade)), rest = all.filter(l => !SPECIAL.includes(l.id)).map(l => [score(l), l]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const path = []; SPECIAL.forEach((id, i) => { path.push(...rest.slice(i * 9, i * 9 + 9), all.find(l => l.id === id)); });
  path.forEach((l, i) => { l.n = i + 1; l.grade = Math.floor(i / 10); });
  /* What a level is about: the network, or a company of size 1 to 4. The level that builds a domain starts small, but it is about servers */
  Kit.levels.forEach(l => { l.area = l.ad ? 'both' : !l.sys ? 'net' : ['hw', 'ms', 'ps'].includes(l.grade) ? l.grade : l.special === 'build' ? 2 : l.size; });
  const Order = { path, score, SPECIAL, SYS, NET };
  if (node) module.exports = Order; else root.Order = Order;
})(typeof globalThis !== 'undefined' ? globalThis : this);

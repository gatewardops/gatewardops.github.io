/* Texts for the weak spots, the practice of today and the repetition, in English and German. Loaded after the other texts */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, T = node ? require('./talk-texts.js') : root.Texts;
  T.en.skill = {
    head: 'What you’re good at, and what needs practice', sub: 'Counted from your last 12 faults of every topic. Solved without help counts fully, with a hint half, with the solution not at all.',
    topic: { cable: 'Cables and sockets', ip: 'IP addresses, DHCP', dns: 'Names, DNS', lan: 'Switch, VLAN, Wi-Fi', cli: 'Switch with commands', six: 'IPv6, dividing networks', fw: 'Firewall, internet, VPN', acc: 'Accounts and sign-in', perm: 'Folders and permissions', gpo: 'Group Policy', prn: 'Printing', pc: 'Trouble on the PC', hw: 'PC hardware', srv: 'Servers and services', vm: 'Virtual servers', web: 'Websites and certificates', bk: 'Backup and tasks', cloud: 'Cloud sync and email', ms: 'Microsoft 365: sign-in', msuse: 'Microsoft 365: mail, teams', sec: 'Security', dc: 'Domain controllers', lx: 'Linux' },
    percent: n => n + '%', practise: 'Practise', all: n => `Show all ${n} topics`, less: 'Only the weakest',
    today: 'Today for you', and: 'and', number: ['', 'One short ticket', 'Two short tickets', 'Three short tickets'],
    about: (n, t) => `${n}, only about ${t}.`, good: t => `Nothing is weak right now. A few short tickets to stay in practice: ${t}.`, start: 'Start practice', at: (i, n, t) => `Ticket ${i} of ${n}, about ${t}.`, on: 'Go on with the practice',
    done: (ok, n) => `Done for today: ${ok} of ${n} without help.`, more: 'Practise again', none: 'There are no short tickets for these topics yet. Solve another level first.',
    repeat: 'Repeat', level: n => 'Level ' + n, solution: 'needed the solution', hints: n => n === 1 ? 'one hint' : n + ' hints', help: 'needed help', went: n => n === 1 ? 'went well once' : 'went well twice', again: 'Again', on2: 'Resume', others: n => n === 1 ? 'One more is waiting.' : n + ' more are waiting.',
    next: (l, n) => `Nothing for today. Next: ${l} ${n === 1 ? 'tomorrow' : `in ${n} days`}.`, nothing: 'Nothing for today.', rule: 'What was hard comes back after 1, 3 and 7 days.',
    tag: (i, n) => `Practice ${i} of ${n}`, short: 'Short ticket with one fault', caller: (who, said) => `${who}: ${said}`, order: 'Nobody is complaining. There is a work order for you in the tab “Calls”.', quiet: 'Nobody is complaining, but one thing doesn’t match the plan. Compare the devices with the plan.',
    thanks: '“It works again. Thank you!”', thanksPlan: '“Done, before anybody noticed.”', nextTicket: 'Next ticket', finish: (ok, n) => `Practice done: ${ok} of ${n} without help`, change: (t, a, b) => `${t}: ${a}% before, ${b}% now`,
    back: n => n === 1 ? 'This level comes back tomorrow, so that it sticks.' : `Well done. This level comes back once more in ${n} days.`, learnt: 'Repeated three times without help. This level is done.'
  };
  T.de.skill = {
    head: 'Was Sie gut können und was Übung braucht', sub: 'Gezählt aus Ihren letzten 12 Fehlern je Thema. Ohne Hilfe gelöst zählt ganz, mit Tipp halb, mit Lösung gar nicht.',
    topic: { cable: 'Kabel und Dosen', ip: 'IP-Adressen, DHCP', dns: 'Namen, DNS', lan: 'Switch, VLAN, WLAN', cli: 'Switch mit Befehlen', six: 'IPv6, Netze aufteilen', fw: 'Firewall, Internet, VPN', acc: 'Konten und Anmeldung', perm: 'Ordner und Rechte', gpo: 'Gruppenrichtlinien', prn: 'Drucken', pc: 'Ärger am PC', hw: 'PC-Hardware', srv: 'Server und Dienste', vm: 'Virtuelle Server', web: 'Websites und Zertifikate', bk: 'Sicherung und Aufgaben', cloud: 'Cloud-Abgleich, E-Mail', ms: 'Microsoft 365: Anmeldung', msuse: 'Microsoft 365: Mail, Teams', sec: 'Sicherheit', dc: 'Domänencontroller', lx: 'Linux' },
    percent: n => n + ' %', practise: 'Üben', all: n => `Alle ${n} Themen zeigen`, less: 'Nur die schwächsten',
    today: 'Heute für Sie', and: 'und', number: ['', 'Ein kurzes Ticket', 'Zwei kurze Tickets', 'Drei kurze Tickets'],
    about: (n, t) => `${n}, nur zu ${t}.`, good: t => `Im Moment ist nichts schwach. Ein paar kurze Tickets, um in Übung zu bleiben: ${t}.`, start: 'Übung starten', at: (i, n, t) => `Ticket ${i} von ${n} zu ${t}.`, on: 'Übung fortsetzen',
    done: (ok, n) => `Für heute geschafft: ${ok} von ${n} ohne Hilfe.`, more: 'Noch einmal üben', none: 'Zu diesen Themen gibt es noch keine kurzen Tickets. Lösen Sie zuerst ein weiteres Level.',
    repeat: 'Wiederholen', level: n => 'Level ' + n, solution: 'Lösung gebraucht', hints: n => n === 1 ? 'ein Tipp' : n + ' Tipps', help: 'Hilfe gebraucht', went: n => n === 1 ? 'einmal gut gelaufen' : 'zweimal gut gelaufen', again: 'Noch einmal', on2: 'Fortsetzen', others: n => n === 1 ? 'Eines wartet noch.' : n + ' weitere warten.',
    next: (l, n) => `Heute steht nichts an. Als Nächstes: ${l} ${n === 1 ? 'morgen' : `in ${n} Tagen`}.`, nothing: 'Heute steht nichts an.', rule: 'Was schwer war, kommt nach 1, 3 und 7 Tagen wieder.',
    tag: (i, n) => `Übung ${i} von ${n}`, short: 'Kurzes Ticket mit einem Fehler', caller: (who, said) => `${who}: ${said}`, order: 'Niemand beschwert sich. Im Reiter „Anrufe“ steht ein Auftrag für Sie.', quiet: 'Niemand beschwert sich, aber eine Sache passt nicht zum Plan. Vergleichen Sie die Geräte mit dem Plan.',
    thanks: '„Es geht wieder. Vielen Dank!“', thanksPlan: '„Erledigt, bevor es jemand gemerkt hat.“', nextTicket: 'Nächstes Ticket', finish: (ok, n) => `Übung geschafft: ${ok} von ${n} ohne Hilfe`, change: (t, a, b) => `${t}: vorher ${a} %, jetzt ${b} %`,
    back: n => n === 1 ? 'Dieses Level kommt morgen wieder, damit es sitzt.' : `Gut gemacht. Dieses Level kommt in ${n} Tagen noch einmal.`, learnt: 'Dreimal ohne Hilfe wiederholt. Dieses Level ist abgeschlossen.'
  };
  if (node) module.exports = T;
})(typeof globalThis !== 'undefined' ? globalThis : this);

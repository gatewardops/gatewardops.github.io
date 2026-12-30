/* Every text in both languages. German uses the formal "Sie". */
(function (root) {
  'use strict';
  const T = {};

  T.en = {
    title: 'IT Career',
    ask: 'Test everything', hint: 'Hint', again: 'Play again', lang: 'Deutsch', theme: 'Day or night',
    tabs: { room: 'Room', bench: 'Cable bench', pc: 'Computer', plan: 'Plan' },
    strip: { pc: 'PC', wall: 'Socket', panel: 'Panel', sw: 'Switch', router: 'Router', net: 'Internet' },
    say: {
      start: 'Tap a plug to pull it out. Then tap a free port to plug it in. You can also drag plugs.',
      held: 'Now tap the port where this plug should go.', unplugged: 'Unplugged.', plugged: p => 'Plugged into ' + p + '.',
      busy: 'This port is already in use.', nowhere: 'Pick up a loose plug first.', noplug: 'This end has no plug. Put one on at the cable bench.',
      linkup: s => 'The link light is on: ' + s + '.', short: 'This cable belongs in the cabinet. It is too short for the room.', long: 'This cable belongs to the PC. Use a patch cable from the hook here.',
      locked: { accounts: 'In use by accounts. Leave it plugged in.', boss: 'In use by the manager. Leave it plugged in.', printer: 'In use by the printer. Leave it plugged in.', recorder: 'In use by the camera recorder. Leave it plugged in.', uplink: 'The connection to the router. Leave it plugged in.' },
      wan: 'The line to the internet provider. It works.', storm: 'Accounts is calling: “Suddenly nothing works any more!”'
    },
    port: { pc: 'the PC', wall: n => 'socket ' + n, panel: n => 'patch panel port ' + n, sw: n => 'switch port ' + n },
    room: { desk: 'Reception', rack: 'Network cabinet', toWall: 'Sockets', online: 'Online', offline: 'No internet', open: 'Open', router: 'Router', panel: 'Patch panel', sw: 'Switch', office: 'Office', cams: 'Cameras', spare: 'Spare patch cables, the colour doesn’t matter', net: 'Internet', crushed: 'crushed plug', cut: 'no plug', openPc: 'Open the computer', plug: (c, p) => c + ' plug, ' + (p ? 'in ' + p : 'loose'), cable: { desk: 'Grey PC cable', blue: 'Blue patch cable', yellow: 'Yellow patch cable' }, free: 'free', used: 'in use' },
    bench: {
      takeBtn: 'Take it to the bench',
      old: 'The clip is broken and the contacts are bent. This plug can’t be saved.', oldOk: 'This plug is on. Test it before you use the cable.',
      cut: 'Cut off the plug', sort: 'Tap the wires in the right order for pins 1 to 8. The other end shows how.', full: 'All wires are in. Check them against the other end, then crimp.', crimp: 'Crimp the plug', clear: 'Take all out', test: 'Test the cable', back: 'Back to the room',
      chart: 'Colour order', chartNote: 'Use the same order at both ends. T568B is the most common in offices.', view: 'Seen with the contacts facing you and the clip at the back.',
      none: 'No light on the PC end. The plug has no contact.', good: 'All 8 wires arrive at the right pin. The cable is good.',
      cross: 'T568B at one end, T568A at the other: a crossover cable. Modern ports sort this out themselves, but the normal way is the same order at both ends.',
      wrong: list => 'Wrong order: ' + list + '. Cut off the plug and try again.', wire: { wo: 'White-orange', o: 'Orange', wg: 'White-green', g: 'Green', wb: 'White-blue', b: 'Blue', wn: 'White-brown', n: 'Brown' }, pin: 'Pin', empty: 'empty'
    },
    pc: {
      apps: { web: 'Browser', cmd: 'Command Prompt', net: 'Network settings' }, go: 'Go', address: 'Address', cmdLabel: 'Command', run: 'Enter',
      state: { down: 'Network cable unplugged', none: 'Connected, no internet', ok: s => 'Connected, ' + s },
      auto: 'Obtain an IP address automatically', manual: 'Use the following IP address', ip: 'IP address', mask: 'Subnet mask', gw: 'Default gateway', dnsAuto: 'Obtain DNS server address automatically', dnsManual: 'Use the following DNS server addresses', dns: 'DNS server', dns1: 'Preferred DNS server', saved: 'Saved.', now: 'In use now',
      win: { eth: 'Ethernet Properties', items: 'This connection uses the following items:', v4: 'Internet Protocol Version 4 (TCP/IPv4)', props: 'Internet Protocol Version 4 (TCP/IPv4) Properties', general: 'General', about: 'You can get IP settings assigned automatically if your network supports this capability. Otherwise, you need to ask your network administrator for the appropriate IP settings.', ok: 'OK', cancel: 'Cancel', shut: 'Close', details: 'Network Connection Details', dhcp: 'DHCP Enabled', yes: 'Yes', no: 'No', tab: 'New tab', time: 'Internet Time' },
      err: { ip: 'The IP address is not valid.', mask: 'The subnet mask is not valid.', range: 'This is the first or last address of the network. PCs can’t use it.', gw: 'The default gateway is not a valid address.', dns: 'The DNS server is not a valid address.', gwnet: 'Saved, but the gateway is not in the same network as the IP address.', dup: 'Saved, but another device already uses this address.' },
      page: { title: 'This is the test page', text: name => 'You reached ' + name + '. Name lookup, connection and encryption all work.', router: 'Router', routerText: 'You reached the router. There is nothing to change here for this ticket.', printer: 'Printer', printerText: 'Ready. Paper: full.' },
      fail: {
        down: ['No internet', 'The network cable is unplugged or broken.', 'ERR_INTERNET_DISCONNECTED'], dns: ['This site can’t be reached', 'The address of this name could not be found.', 'ERR_NAME_NOT_RESOLVED'],
        nx: ['This site can’t be reached', 'There is no website with this name. Try www.example.com.', 'DNS_PROBE_FINISHED_NXDOMAIN'], time: ['This site can’t be reached', 'The server took too long to answer.', 'ERR_CONNECTION_TIMED_OUT'], refused: ['This site can’t be reached', 'The connection was refused.', 'ERR_CONNECTION_REFUSED']
      }
    },
    cmd: {
      hello: 'Type help for the list of commands.', help: 'ipconfig            address of this PC\nipconfig /all       with DNS server and MAC address\nipconfig /renew     ask for a new address (DHCP)\nping ADDRESS        does it answer?\ntracert ADDRESS     which way does it go?\nnslookup NAME       which address has this name?\narp -a              MAC addresses that were found\ncls                 empty the window',
      unknown: c => `'${c}' is not recognized as an internal or external command,\noperable program or batch file.`, usage: c => 'Type an address or a name after ' + c + '.',
      ipTitle: 'Windows IP Configuration', adapter: 'Ethernet adapter Ethernet:',
      f: { media: ['Media State . . . . . . . . . . . :', 'Media disconnected'], mac: 'Physical Address. . . . . . . . . :', dhcp: 'DHCP Enabled. . . . . . . . . . . :', auto: 'Autoconfiguration IPv4 Address. . :', ip: 'IPv4 Address. . . . . . . . . . . :', mask: 'Subnet Mask . . . . . . . . . . . :', gw: 'Default Gateway . . . . . . . . . :', server: 'DHCP Server . . . . . . . . . . . :', dns: 'DNS Servers . . . . . . . . . . . :' }, yes: 'Yes', no: 'No',
      noRenew: 'The operation failed as no adapter is in the state permissible for\nthis operation.', noMedia: 'No operation can be performed on Ethernet while it has its media disconnected.', noServer: 'An error occurred while renewing interface Ethernet : unable to contact\nyour DHCP server. Request has timed out.', flushed: 'Successfully flushed the DNS Resolver Cache.',
      ping: d => `Pinging ${d} with 32 bytes of data:`, reply: (ip, ms, ttl) => `Reply from ${ip}: bytes=32 time${ms ? '=' + ms : '<1'}ms TTL=${ttl}`, unreachable: ip => `Reply from ${ip}: Destination host unreachable.`, timeout: 'Request timed out.', general: 'PING: transmit failed. General failure.',
      stats: (ip, got) => `Ping statistics for ${ip}:\n    Packets: Sent = 4, Received = ${got}, Lost = ${4 - got} (${(4 - got) * 25}% loss)`, noHost: n => `Ping request could not find host ${n}. Please check the name and try again.`,
      trace: d => `Tracing route to ${d}\nover a maximum of 30 hops:`, traceNo: n => `Unable to resolve target system name ${n}.`, traceBad: ip => `${ip}  reports: Destination host unreachable.`, traceEnd: 'Trace complete.', traceStop: '(stopped here)', traceFail: 'General failure.',
      server: 'Server', addr: 'Address', name: 'Name', nonAuth: 'Non-authoritative answer:', nsTimeout: 'DNS request timed out.\n    timeout was 2 seconds.\n*** Request to UnKnown timed-out', nsNone: '*** No DNS server is set.', nx: n => `*** UnKnown can't find ${n}: Non-existent domain`,
      arpNone: 'No ARP Entries Found.', arpHead: ip => `Interface: ${ip}\n  Internet Address      Physical Address      Type`, dynamic: 'dynamic'
    },
    plan: {
      title: 'Network plan', how: 'Press a line to put it on your yellow note. Press an address to copy it.', copy: 'Copy', copied: x => `Copied: ${x}`, nocopy: 'This browser doesn’t allow copying. Please type the address.', mine: 'My note', show: 'Show my note', away: 'Put the note away', close: 'Close', move: 'Move, also with the arrow keys'
    },
    osi: {
      title: 'OSI layers', sub: 'Work from 1 upwards.', state: { ok: 'works', warn: 'works, but not well', bad: 'problem', wait: 'waits for the layer below' }, tools: 'Check with', packet: 'In the packet now', none: 'Nothing gets this far yet.', close: 'Close',
      names: ['Physical', 'Data link', 'Network', 'Transport', 'Session', 'Presentation', 'Application'],
      what: [
        'Cables, plugs and electrical signals. The link light shows whether both ends hear each other.',
        'Devices in the same network find each other by MAC address. Switches work here. A VLAN splits one switch into separate networks.',
        'IP addresses and the way between networks. Anything outside the own network goes to the router (default gateway).',
        'TCP and UDP. The port number says which program the data is for: 443 is HTTPS, 53 is DNS.',
        'Keeps a conversation open and tells it apart from others. In practice, TCP and TLS do most of this.',
        'Format and encryption of the data. For websites, TLS encrypts here. In practice it covers layers 5 and 6.',
        'What programs speak: HTTP for websites, DNS for names, DHCP for addresses, SMTP for email.'
      ],
      check: ['Link lights, cable tester', 'Network plan, colours below the switch ports, arp\u00a0\u2011a', 'ipconfig, ping, tracert', 'Browser', 'Browser', 'Browser', 'nslookup, browser'],
      msg: {
        wait: 'Waiting', nolink: 'No link light', link: 'Link at 1 Gbit/s', slow: 'Only 100 Mbit/s', storm: 'Network loop', vlan: 'No router here', segment: 'Router found', ip: 'Internet reached', tcp: 'Port 443 answers', session: 'Session open', tls: 'Encrypted', web: 'Web page loads',
        auto: 'No DHCP answer', released: 'No address', noip: 'No address', dup: 'Double address', arp: 'Gateway silent', noroute: 'No usable gateway', lost: 'Gets lost', noreply: 'No reply', filtered: 'Port 443 blocked', refused: 'Port 443 closed', nodns: 'No DNS server set', dnsdown: 'Names not found', nxdomain: 'Names not found', down: 'No link light'
      },
      now: [d => `Cable run: ${d.len} m of at most 100 m, ${d.speed}`, d => `From MAC ${d.mac}\nto MAC ${d.gwMac}`, d => `From ${d.ip}\nto ${d.dst}`, () => 'From port 51514\nto port 443 (TCP)', () => 'One session for the whole visit', () => 'TLS 1.3, certificate valid', d => `GET / from ${d.name}`]
    },
    reply: { down: '“Still nothing. It says the network cable is unplugged.”', none: '“Still no internet. But the cable sign is gone now.”', dns: '“Hmm. The browser says it can’t find the page.”' },
    win: {
      title: 'Ticket closed', time: 'Time', plugs: 'Plugs used', hints: 'Hints', slow: 'The PC runs at only 100 Mbit/s, because some wires are in the wrong order. A new plug would make it ten times faster.',
      head: 'What was wrong', layer: 'Layer'
    },
    speed: s => s === 1000 ? '1 Gbit/s' : s + ' Mbit/s'
  };

  T.de = {
    title: 'IT-Laufbahn',
    ask: 'Alles testen', hint: 'Tipp', again: 'Noch einmal spielen', lang: 'English', theme: 'Tag oder Nacht',
    tabs: { room: 'Raum', bench: 'Kabelwerkbank', pc: 'Computer', plan: 'Plan' },
    strip: { pc: 'PC', wall: 'Dose', panel: 'Patchfeld', sw: 'Switch', router: 'Router', net: 'Internet' },
    say: {
      start: 'Tippen Sie auf einen Stecker, um ihn herauszuziehen, und dann auf einen freien Anschluss. Verschieben geht auch.',
      held: 'Tippen Sie jetzt auf den Anschluss, in den der Stecker soll.', unplugged: 'Stecker gezogen.', plugged: p => 'Eingesteckt: ' + p + '.',
      busy: 'Dieser Anschluss ist schon belegt.', nowhere: 'Nehmen Sie zuerst einen losen Stecker.', noplug: 'An diesem Ende fehlt der Stecker. Bringen Sie an der Kabelwerkbank einen an.',
      linkup: s => 'Das Verbindungslicht leuchtet: ' + s + '.', short: 'Dieses Kabel gehört in den Schrank. Für den Raum ist es zu kurz.', long: 'Dieses Kabel gehört zum PC. Nehmen Sie hier ein Patchkabel vom Haken.',
      locked: { accounts: 'Wird von der Buchhaltung benutzt. Bitte stecken lassen.', boss: 'Wird von der Geschäftsleitung benutzt. Bitte stecken lassen.', printer: 'Wird vom Drucker benutzt. Bitte stecken lassen.', recorder: 'Wird vom Kamera-Rekorder benutzt. Bitte stecken lassen.', uplink: 'Die Verbindung zum Router. Bitte stecken lassen.' },
      wan: 'Die Leitung zum Internetanbieter. Sie funktioniert.', storm: 'Die Buchhaltung ruft an: „Plötzlich geht gar nichts mehr!“'
    },
    port: { pc: 'PC', wall: n => 'Dose ' + n, panel: n => 'Patchfeld ' + n, sw: n => 'Switch-Port ' + n },
    room: { desk: 'Empfang', rack: 'Netzwerkschrank', toWall: 'Dosen', online: 'Online', offline: 'Kein Internet', open: 'Öffnen', router: 'Router', panel: 'Patchfeld', sw: 'Switch', office: 'Büro', cams: 'Kameras', spare: 'Freie Patchkabel, die Farbe ist egal', net: 'Internet', crushed: 'Stecker kaputt', cut: 'ohne Stecker', openPc: 'Computer öffnen', plug: (c, p) => c + ', Stecker ' + (p ? 'in ' + p : 'lose'), cable: { desk: 'Graues PC-Kabel', blue: 'Blaues Patchkabel', yellow: 'Gelbes Patchkabel' }, free: 'frei', used: 'belegt' },
    bench: {
      takeBtn: 'Zur Werkbank holen',
      old: 'Die Rastnase ist abgebrochen, die Kontakte sind verbogen. Dieser Stecker ist nicht mehr zu retten.', oldOk: 'Der Stecker sitzt. Testen Sie das Kabel, bevor Sie es benutzen.',
      cut: 'Stecker abschneiden', sort: 'Tippen Sie die Adern in der richtigen Reihenfolge für Pin 1 bis 8 an. Das andere Ende zeigt, wie es geht.', full: 'Alle Adern sind drin. Vergleichen Sie mit dem anderen Ende und crimpen Sie dann.', crimp: 'Stecker crimpen', clear: 'Alle herausnehmen', test: 'Kabel testen', back: 'Zurück zum Raum',
      chart: 'Farbreihenfolge', chartNote: 'Beide Enden bekommen dieselbe Reihenfolge. In Büros ist T568B am häufigsten.', view: 'Die Kontakte zeigen zu Ihnen, die Rastnase nach hinten.',
      none: 'Am PC-Ende leuchtet nichts. Der Stecker hat keinen Kontakt.', good: 'Alle 8 Adern kommen am richtigen Pin an. Das Kabel ist in Ordnung.',
      cross: 'Ein Ende T568B, das andere T568A: ein Crossover-Kabel. Heutige Anschlüsse gleichen das selbst aus, üblich ist aber dieselbe Reihenfolge an beiden Enden.',
      wrong: list => 'Falsche Reihenfolge: ' + list + '. Schneiden Sie den Stecker ab und versuchen Sie es noch einmal.', wire: { wo: 'Weiß-Orange', o: 'Orange', wg: 'Weiß-Grün', g: 'Grün', wb: 'Weiß-Blau', b: 'Blau', wn: 'Weiß-Braun', n: 'Braun' }, pin: 'Pin', empty: 'leer'
    },
    pc: {
      apps: { web: 'Browser', cmd: 'Eingabeaufforderung', net: 'Netzwerkeinstellungen' }, go: 'Öffnen', address: 'Adresse', cmdLabel: 'Befehl', run: 'Enter',
      state: { down: 'Netzwerkkabel nicht angeschlossen', none: 'Verbunden, kein Internet', ok: s => 'Verbunden, ' + s },
      auto: 'IP-Adresse automatisch beziehen', manual: 'Folgende IP-Adresse verwenden', ip: 'IP-Adresse', mask: 'Subnetzmaske', gw: 'Standardgateway', dnsAuto: 'DNS-Serveradresse automatisch beziehen', dnsManual: 'Folgende DNS-Serveradressen verwenden', dns: 'DNS-Server', dns1: 'Bevorzugter DNS-Server', saved: 'Gespeichert.', now: 'Zurzeit in Benutzung',
      win: { eth: 'Eigenschaften von Ethernet', items: 'Diese Verbindung verwendet folgende Elemente:', v4: 'Internetprotokoll, Version 4 (TCP/IPv4)', props: 'Eigenschaften von Internetprotokoll, Version 4 (TCP/IPv4)', general: 'Allgemein', about: 'IP-Einstellungen können automatisch zugewiesen werden, wenn das Netzwerk diese Funktion unterstützt. Wenden Sie sich andernfalls an den Netzwerkadministrator, um die geeigneten IP-Einstellungen zu beziehen.', ok: 'OK', cancel: 'Abbrechen', shut: 'Schließen', details: 'Netzwerkverbindungsdetails', dhcp: 'DHCP-aktiviert', yes: 'Ja', no: 'Nein', tab: 'Neuer Tab', time: 'Internetzeit' },
      err: { ip: 'Die IP-Adresse ist ungültig.', mask: 'Die Subnetzmaske ist ungültig.', range: 'Das ist die erste oder letzte Adresse des Netzes. PCs können sie nicht benutzen.', gw: 'Das Standardgateway ist keine gültige Adresse.', dns: 'Der DNS-Server ist keine gültige Adresse.', gwnet: 'Gespeichert, aber das Gateway liegt nicht im selben Netz wie die IP-Adresse.', dup: 'Gespeichert, aber ein anderes Gerät benutzt diese Adresse schon.' },
      page: { title: 'Das ist die Testseite', text: name => 'Sie haben ' + name + ' erreicht. Namensauflösung, Verbindung und Verschlüsselung funktionieren.', router: 'Router', routerText: 'Sie haben den Router erreicht. Für dieses Ticket gibt es hier nichts zu ändern.', printer: 'Drucker', printerText: 'Bereit. Papier: voll.' },
      fail: {
        down: ['Kein Internet', 'Das Netzwerkkabel ist nicht angeschlossen oder defekt.', 'ERR_INTERNET_DISCONNECTED'], dns: ['Die Website ist nicht erreichbar', 'Die Adresse zu diesem Namen wurde nicht gefunden.', 'ERR_NAME_NOT_RESOLVED'],
        nx: ['Die Website ist nicht erreichbar', 'Es gibt keine Website mit diesem Namen. Versuchen Sie www.example.com.', 'DNS_PROBE_FINISHED_NXDOMAIN'], time: ['Die Website ist nicht erreichbar', 'Der Server hat zu lange nicht geantwortet.', 'ERR_CONNECTION_TIMED_OUT'], refused: ['Die Website ist nicht erreichbar', 'Die Verbindung wurde abgelehnt.', 'ERR_CONNECTION_REFUSED']
      }
    },
    cmd: {
      hello: 'Mit help sehen Sie die Liste der Befehle.', help: 'ipconfig            Adresse dieses PCs\nipconfig /all       mit DNS-Server und MAC-Adresse\nipconfig /renew     neue Adresse anfordern (DHCP)\nping ADRESSE        antwortet sie?\ntracert ADRESSE     welchen Weg geht es dorthin?\nnslookup NAME       welche Adresse hat dieser Name?\narp -a              gefundene MAC-Adressen\ncls                 Fenster leeren',
      unknown: c => `Der Befehl "${c}" ist entweder falsch geschrieben oder\nkonnte nicht gefunden werden.`, usage: c => 'Geben Sie nach ' + c + ' eine Adresse oder einen Namen ein.',
      ipTitle: 'Windows-IP-Konfiguration', adapter: 'Ethernet-Adapter Ethernet:',
      f: { media: ['Medienstatus. . . . . . . . . . . :', 'Medium getrennt'], mac: 'Physische Adresse . . . . . . . . :', dhcp: 'DHCP aktiviert. . . . . . . . . . :', auto: 'IPv4-Adresse (Auto. Konfiguration):', ip: 'IPv4-Adresse  . . . . . . . . . . :', mask: 'Subnetzmaske  . . . . . . . . . . :', gw: 'Standardgateway . . . . . . . . . :', server: 'DHCP-Server . . . . . . . . . . . :', dns: 'DNS-Server  . . . . . . . . . . . :' }, yes: 'Ja', no: 'Nein',
      noRenew: 'Der Vorgang ist fehlgeschlagen, da sich kein Adapter in dem für\ndiesen Vorgang zulässigen Zustand befindet.', noMedia: 'Für Ethernet kann kein Vorgang ausgeführt werden, solange dessen Medium getrennt ist.', noServer: 'Beim Aktualisieren der Schnittstelle Ethernet ist ein Fehler aufgetreten:\nEs kann keine Verbindung mit dem DHCP-Server hergestellt werden.', flushed: 'Der DNS-Auflösungscache wurde geleert.',
      ping: d => `Ping wird ausgeführt für ${d} mit 32 Bytes Daten:`, reply: (ip, ms, ttl) => `Antwort von ${ip}: Bytes=32 Zeit${ms ? '=' + ms : '<1'}ms TTL=${ttl}`, unreachable: ip => `Antwort von ${ip}: Zielhost nicht erreichbar.`, timeout: 'Zeitüberschreitung der Anforderung.', general: 'PING: Fehler bei der Übertragung. Allgemeiner Fehler.',
      stats: (ip, got) => `Ping-Statistik für ${ip}:\n    Pakete: Gesendet = 4, Empfangen = ${got}, Verloren = ${4 - got}\n    (${(4 - got) * 25}% Verlust)`, noHost: n => `Ping-Anforderung konnte Host "${n}" nicht finden.\nÜberprüfen Sie den Namen, und versuchen Sie es erneut.`,
      trace: d => `Routenverfolgung zu ${d}\nüber maximal 30 Hops:`, traceNo: n => `Der Zielname ${n} konnte nicht aufgelöst werden.`, traceBad: ip => `${ip}  meldet: Zielhost nicht erreichbar.`, traceEnd: 'Ablaufverfolgung beendet.', traceStop: '(hier abgebrochen)', traceFail: 'Allgemeiner Fehler.',
      server: 'Server', addr: 'Address', name: 'Name', nonAuth: 'Nicht autorisierende Antwort:', nsTimeout: 'DNS request timed out.\n    timeout was 2 seconds.\n*** Zeitüberschreitung bei Anforderung an UnKnown.', nsNone: '*** Es ist kein DNS-Server eingetragen.', nx: n => `*** ${n} wurde von UnKnown nicht gefunden: Non-existent domain.`,
      arpNone: 'Es wurden keine ARP-Einträge gefunden.', arpHead: ip => `Schnittstelle: ${ip}\n  Internetadresse       Physische Adresse     Typ`, dynamic: 'dynamisch'
    },
    plan: {
      title: 'Netzwerkplan', how: 'Drücken Sie auf eine Zeile, dann steht sie auf Ihrem gelben Zettel. Drücken Sie auf eine Adresse, dann ist sie kopiert.', copy: 'Kopieren', copied: x => `Kopiert: ${x}`, nocopy: 'Dieser Browser erlaubt kein Kopieren. Bitte tippen Sie die Adresse ab.', mine: 'Mein Zettel', show: 'Meinen Zettel zeigen', away: 'Zettel weglegen', close: 'Schließen', move: 'Verschieben, auch mit den Pfeiltasten'
    },
    osi: {
      title: 'OSI-Schichten', sub: 'Arbeiten Sie sich von 1 nach oben.', state: { ok: 'funktioniert', warn: 'funktioniert, aber nicht gut', bad: 'Problem', wait: 'wartet auf die Schicht darunter' }, tools: 'Prüfen mit', packet: 'Gerade im Paket', none: 'Bis hierher kommt noch nichts.', close: 'Schließen',
      names: ['Bitübertragung', 'Sicherung', 'Vermittlung', 'Transport', 'Sitzung', 'Darstellung', 'Anwendung'],
      what: [
        'Kabel, Stecker und elektrische Signale. Das Verbindungslicht zeigt, ob sich beide Seiten hören.',
        'Geräte im selben Netz finden sich über ihre MAC-Adresse. Hier arbeiten Switches. Ein VLAN teilt einen Switch in getrennte Netze.',
        'IP-Adressen und der Weg zwischen Netzen. Alles außerhalb des eigenen Netzes geht an den Router (Standardgateway).',
        'TCP und UDP. Die Portnummer sagt, für welches Programm die Daten sind: 443 ist HTTPS, 53 ist DNS.',
        'Hält ein Gespräch offen und unterscheidet es von anderen. In der Praxis erledigen das meist TCP und TLS.',
        'Format und Verschlüsselung der Daten. Bei Websites verschlüsselt hier TLS. In der Praxis deckt es die Schichten 5 und 6 ab.',
        'Was Programme sprechen: HTTP für Websites, DNS für Namen, DHCP für Adressen, SMTP für E-Mail.'
      ],
      check: ['Verbindungslicht, Kabeltester', 'Netzwerkplan, Farben unter den Switch-Ports, arp\u00a0\u2011a', 'ipconfig, ping, tracert', 'Browser', 'Browser', 'Browser', 'nslookup, Browser'],
      msg: {
        wait: 'Wartet', nolink: 'Kein Licht', link: 'Link mit 1 Gbit/s', slow: 'Nur 100 Mbit/s', storm: 'Schleife im Netz', vlan: 'Kein Router hier', segment: 'Router gefunden', ip: 'Internet erreicht', tcp: 'Port 443 offen', session: 'Sitzung offen', tls: 'Verschlüsselt', web: 'Website lädt',
        auto: 'Kein DHCP', released: 'Keine Adresse', noip: 'Keine Adresse', dup: 'Adresse doppelt', arp: 'Gateway stumm', noroute: 'Kein Weg hinaus', lost: 'Geht verloren', noreply: 'Keine Antwort', filtered: 'Port 443 gesperrt', refused: 'Port 443 zu', nodns: 'Kein DNS-Server', dnsdown: 'Name unbekannt', nxdomain: 'Name unbekannt', down: 'Kein Licht'
      },
      now: [d => `Kabelweg: ${d.len} m von höchstens 100 m, ${d.speed}`, d => `Von MAC ${d.mac}\nan MAC ${d.gwMac}`, d => `Von ${d.ip}\nan ${d.dst}`, () => 'Von Port 51514\nan Port 443 (TCP)', () => 'Eine Sitzung für den ganzen Besuch', () => 'TLS 1.3, Zertifikat gültig', d => `GET / von ${d.name}`]
    },
    reply: { down: '„Immer noch nichts. Da steht, das Netzwerkkabel ist nicht angeschlossen.“', none: '„Immer noch kein Internet. Aber das Kabelzeichen ist jetzt weg.“', dns: '„Hm. Der Browser sagt, er findet die Seite nicht.“' },
    win: {
      title: 'Ticket geschlossen', time: 'Zeit', plugs: 'Stecker verbraucht', hints: 'Tipps', slow: 'Der PC läuft nur mit 100 Mbit/s, weil einige Adern falsch sortiert sind. Mit einem neuen Stecker wäre er zehnmal so schnell.',
      head: 'Das war kaputt', layer: 'Schicht'
    },
    speed: s => s === 1000 ? '1 Gbit/s' : s + ' Mbit/s'
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = T; else root.Texts = T;
})(typeof globalThis !== 'undefined' ? globalThis : this);

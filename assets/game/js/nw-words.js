/* The words on the pages of "More networking", and what the shared texts need for it: messages of the layers, of the browser and of the people. English and German.
   ios.word explains the words that the switch lists after a question mark */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Texts = node ? require('./nw-texts.js') : root.Texts;
  /* word | English | German */
  const WORDS = `
    enable|Work as an administrator|Als Administrator arbeiten
    disable|Leave administrator mode|Administratormodus verlassen
    exit|One step back|Einen Schritt zurück
    end|Back to the start, all settings stay active|Zurück zum Anfang, alle Einstellungen bleiben aktiv
    show|Show something, changes nothing|Etwas anzeigen, ändert nichts
    do|Use show or copy without leaving this mode|show oder copy benutzen, ohne diesen Modus zu verlassen
    configure|Change settings|Einstellungen ändern
    terminal|From this keyboard|Von dieser Tastatur aus
    copy|Copy the settings|Einstellungen kopieren
    write|Save the settings (old, short way)|Einstellungen speichern (alte, kurze Schreibweise)
    memory|To the permanent memory|In den dauerhaften Speicher
    running-config|The settings that are active now|Die Einstellungen, die gerade gelten
    startup-config|The settings after a restart|Die Einstellungen nach einem Neustart
    interfaces|The ports of the switch|Die Ports des Switches
    status|All ports at a glance|Alle Ports auf einen Blick
    trunk|Ports that carry several networks|Ports, die mehrere Netze übertragen
    mac|Addresses of the network cards|Adressen der Netzwerkkarten
    address-table|Which device is behind which port|Welches Gerät hinter welchem Port steckt
    power|Power over the network cable (PoE)|Strom über das Netzwerkkabel (PoE)
    inline|Power on the data cable|Strom auf dem Datenkabel
    brief|Short list|Kurze Liste
    interface|Choose a port|Einen Port wählen
    range|Choose several ports at once|Mehrere Ports auf einmal wählen
    gigabitEthernet|Port with 1 Gbit/s|Port mit 1 Gbit/s
    vlan|A network with this number|Ein Netz mit dieser Nummer
    no|Take a command back|Einen Befehl zurücknehmen
    hostname|Name of the switch|Name des Switches
    line|Ways to sign in to the switch|Wege zur Anmeldung am Switch
    vty|Sign-in over the network|Anmeldung über das Netzwerk
    switchport|Which networks the port carries|Welche Netze der Port überträgt
    mode|Kind of port|Art des Ports
    access|For one device, one network|Für ein Gerät, ein Netz
    native|The one network without a number|Das eine Netz ohne Nummer
    allowed|List of the networks that may pass|Liste der Netze, die durchdürfen
    add|Extend the list|Die Liste erweitern
    remove|Take something off the list|Etwas von der Liste nehmen
    all|Everything|Alles
    shutdown|Switch the port off|Den Port ausschalten
    auto|Power for devices that ask for it|Strom für Geräte, die danach fragen
    never|No power|Kein Strom
    description|A note for the port|Eine Notiz für den Port
    name|Name of the network|Name des Netzes
    transport|Which ways are allowed|Welche Wege erlaubt sind
    input|Into the switch|In den Switch hinein
    ssh|Encrypted sign-in|Verschlüsselte Anmeldung
    telnet|Unencrypted sign-in|Unverschlüsselte Anmeldung
    <cr>|Press Enter, the command is complete|Enter genügt, der Befehl ist vollständig`.trim().split('\n').map(l => l.trim().split('|')), word = i => Object.fromEntries(WORDS.map(l => [l[0], l[i]]));

  const en = {
    cli: 'Command line', cliSub: 'This switch has no buttons, only commands. A question mark shows what can follow, the Tab key completes a word.', out: 'Output of the switch', ask: 'What can follow?', tab: 'Complete the word', last: 'Last command',
    publish: 'Port forwarding', publishSub: 'Which port from the internet leads to which device. Everything that isn’t in this list stays closed.', entry: n => `Entry ${n}`, fromPort: 'From the internet: port', to: 'To: address', inner: 'To: port', same: 'the same', add: 'Add a port', remove: 'Remove', closed: 'No port is open.',
    fill: 'Fill in the port and the address.', twice: n => `Entry ${n} already uses this port. Only the first one counts.`, reach: (d, p) => `Open. From the internet, everybody reaches: ${d}, port ${p}.`,
    fail: { noline: 'The internet line is down.', nobody: 'No device answers at this address.', refused: 'The device answers, but nothing listens on this port.', noreply: 'The request arrives, but the device doesn’t find the way back. Check its gateway.', cert: 'It answers, but the certificate has expired.', closed: 'This port is closed.' },
    six: 'IPv6', sixSub: r => `Your range from the provider: ${r}. Each network gets a part of it that ends with /64.`, ra: 'Send router advertisements', sixNet: 'IPv6 network (/64)', raOff: 'The router keeps quiet. The devices only have an fe80 address, and that ends here.', sixOut: 'This isn’t part of the range from the provider. No answer finds its way back.', sixTwice: z => `The network “${z}” already uses these addresses.`, sixOk: n => `The devices get addresses that begin with ${n.replace(/::$/, ':')}`,
    wall: 'Firewall for IPv6', wallOn: 'Block everything from the internet that nobody asked for', wallOk: 'Only answers come in.', wallBad: 'Everybody on the internet can reach the devices directly.',
    span: (a, b, n) => `From ${a} to ${b}, room for ${n} addresses.`, clash: z => `Overlaps with “${z}”.`, poolOut: 'The DHCP addresses lie outside.', proto: 'Internet Protocol Version 6 (TCP/IPv6)',
    ios: {
      tip: { do: 'You are changing settings. Write “do” in front of it, or leave with “end”.', if: 'This belongs to a port. Choose one first, for example: interface gi0/3', enable: 'This needs administrator rights. Type “enable” first.', both: 'Type “enable” and “configure terminal” first.', config: 'This changes settings. Type “configure terminal” first.' },
      help: { word: word(1), value: { PORT: ['0/1', 'Number of the port'], PORTS: ['0/1-4', 'Several ports, for example 0/1-4 or 0/1,0/3'], VLAN: ['<1-4094>', 'Number of the network'], NUMBER: ['<0-15>', 'Number of the connection'], NAME: ['WORD', 'A name without spaces'], LIST: ['10,20', 'Numbers of networks, for example 10,20 or 10-14'], TEXT: ['LINE', 'Any text'] } },
      nohelp: '% Unrecognized command', nopoe: 'This port has no power for devices. Only ports 1 to 4 do.'
    }
  };
  const de = {
    cli: 'Befehlszeile', cliSub: 'Dieser Switch hat keine Knöpfe, nur Befehle. Ein Fragezeichen zeigt, was folgen kann, die Tab-Taste ergänzt ein Wort.', out: 'Ausgabe des Switches', ask: 'Was kann folgen?', tab: 'Wort ergänzen', last: 'Letzter Befehl',
    publish: 'Portweiterleitung', publishSub: 'Welcher Port aus dem Internet zu welchem Gerät führt. Alles, was nicht in dieser Liste steht, bleibt geschlossen.', entry: n => `Eintrag ${n}`, fromPort: 'Aus dem Internet: Port', to: 'Zu: Adresse', inner: 'Zu: Port', same: 'derselbe', add: 'Port hinzufügen', remove: 'Entfernen', closed: 'Kein Port ist offen.',
    fill: 'Tragen Sie Port und Adresse ein.', twice: n => `Eintrag ${n} benutzt diesen Port schon. Nur der erste zählt.`, reach: (d, p) => `Offen. Aus dem Internet erreicht jeder: ${d}, Port ${p}.`,
    fail: { noline: 'Die Internetleitung ist gestört.', nobody: 'An dieser Adresse antwortet kein Gerät.', refused: 'Das Gerät antwortet, aber auf diesem Port läuft kein Programm.', noreply: 'Die Anfrage kommt an, aber das Gerät findet den Rückweg nicht. Prüfen Sie sein Gateway.', cert: 'Es antwortet, aber das Zertifikat ist abgelaufen.', closed: 'Dieser Port ist geschlossen.' },
    six: 'IPv6', sixSub: r => `Ihr Bereich vom Anbieter: ${r}. Jedes Netz bekommt davon einen Teil, der mit /64 endet.`, ra: 'Router Advertisements senden', sixNet: 'IPv6-Netz (/64)', raOff: 'Der Router schweigt. Die Geräte haben nur eine fe80-Adresse, und die endet hier.', sixOut: 'Das gehört nicht zum Bereich vom Anbieter. Keine Antwort findet zurück.', sixTwice: z => `Das Netz „${z}“ benutzt diese Adressen schon.`, sixOk: n => `Die Geräte bekommen Adressen, die so beginnen: ${n.replace(/::$/, ':')}`,
    wall: 'Firewall für IPv6', wallOn: 'Alles aus dem Internet sperren, worum niemand gebeten hat', wallOk: 'Nur Antworten kommen herein.', wallBad: 'Jeder im Internet kann die Geräte direkt erreichen.',
    span: (a, b, n) => `Von ${a} bis ${b}, Platz für ${n} Adressen.`, clash: z => `Überschneidet sich mit „${z}“.`, poolOut: 'Die DHCP-Adressen liegen außerhalb.', proto: 'Internetprotokoll, Version 6 (TCP/IPv6)',
    ios: {
      tip: { do: 'Sie ändern gerade Einstellungen. Schreiben Sie „do“ davor, oder gehen Sie mit „end“ hinaus.', if: 'Das gehört zu einem Port. Wählen Sie zuerst einen, zum Beispiel: interface gi0/3', enable: 'Dafür braucht es Administratorrechte. Geben Sie zuerst „enable“ ein.', both: 'Geben Sie zuerst „enable“ und „configure terminal“ ein.', config: 'Das ändert Einstellungen. Geben Sie zuerst „configure terminal“ ein.' },
      help: { word: word(2), value: { PORT: ['0/1', 'Nummer des Ports'], PORTS: ['0/1-4', 'Mehrere Ports, zum Beispiel 0/1-4 oder 0/1,0/3'], VLAN: ['<1-4094>', 'Nummer des Netzes'], NUMBER: ['<0-15>', 'Nummer der Verbindung'], NAME: ['WORD', 'Ein Name ohne Leerzeichen'], LIST: ['10,20', 'Nummern der Netze, zum Beispiel 10,20 oder 10-14'], TEXT: ['LINE', 'Beliebiger Text'] } },
      nohelp: '% Unrecognized command', nopoe: 'Dieser Port hat keinen Strom für Geräte. Nur die Ports 1 bis 4 haben welchen.'
    }
  };

  /* ===== Additions to the texts that all tickets share ===== */
  const MORE = {
    en: {
      menu: { nwTag: n => 'Net ' + n, nwName: 'Network', nwSub: 'Ten tickets of their own: a switch with commands, port forwarding, IPv6, dividing networks.', grade: 'More networking' },
      room: { nw7: 'Room 7', nws: 'Online shop' }, fail: { six: 'No portal', shop: 'Shop closed' }, cust: 'Customers', err: { port: 'A port is a number from 1 to 65535.', six: 'This is not an IPv6 network. Example: 2001:db8:10:10::' },
      msg: { off6: 'IPv6 is off', only6: 'Only fe80', back6: 'No way back', six: 'Portal loads', shop: 'Shop loads', closed: 'Port is closed' },
      state: { off6: 'IPv6 is switched off on this device, but the portal only has an IPv6 address.', only6: 'This device only has an fe80 address. It counts in its own network and ends at the router. What does the router announce?', back6: 'The request leaves the house, but the answer goes to somebody else. Does the IPv6 network belong to the range from the provider?' },
      shop: { noline: 'Customers can’t reach the shop: the internet line is down.', closed: 'Customers can’t reach the shop: the router doesn’t let port 443 in.', nobody: 'Customers can’t reach the shop: the router sends them to an address where nobody answers.', refused: 'Customers reach a device, but no web server runs there.', noreply: 'The requests of the customers arrive at the server, but it doesn’t find the way back.', cert: 'Customers get a warning: the certificate has expired.' },
      reply: { nosix: '“Everything works, only portal.example.com doesn’t open.”', noshop: '“I’m calling as a customer: your shop doesn’t open.”' },
      cmd: { six: 'IPv6 Address. . . . . . . . . . . :', local: 'Link-local IPv6 Address . . . . . :', reply6: (ip, ms) => `Reply from ${ip}: time${ms ? '=' + ms : '<1'}ms`, unreachable6: 'Destination host unreachable.' },
      words: [['IPv6', 'New, longer addresses, for example 2001:db8:10::25. They exist because the old ones have run out.'], ['fe80 address', 'IPv6 address that only counts in the own network. Every device makes one itself.'], ['Router advertisement', 'The router tells all devices which IPv6 network they are in.'], ['Port forwarding', 'The router hands requests for one port on to one device in the house.'], ['Trunk', 'Connection between switches or to the router that carries several VLANs.'], ['err-disabled', 'The switch has closed a port itself, for example because another switch was plugged in.'], ['running-config', 'The settings of a switch that are active now. Without saving, they are gone after a restart.'], ['Dividing a network', 'A longer mask cuts one network into several smaller ones: /24 becomes four times /26.']]
    },
    de: {
      menu: { nwTag: n => 'Netz ' + n, nwName: 'Netzwerk', nwSub: 'Zehn eigene Tickets: ein Switch mit Befehlen, Portweiterleitung, IPv6, Netze aufteilen.', grade: 'Mehr Netzwerk' },
      room: { nw7: 'Raum 7', nws: 'Onlineshop' }, fail: { six: 'Kein Portal', shop: 'Shop zu' }, cust: 'Kunden', err: { port: 'Ein Port ist eine Zahl von 1 bis 65535.', six: 'Das ist kein IPv6-Netz. Beispiel: 2001:db8:10:10::' },
      msg: { off6: 'IPv6 ist aus', only6: 'Nur fe80', back6: 'Kein Rückweg', six: 'Portal lädt', shop: 'Shop lädt', closed: 'Port ist zu' },
      state: { off6: 'IPv6 ist an diesem Gerät ausgeschaltet, aber das Portal hat nur eine IPv6-Adresse.', only6: 'Dieses Gerät hat nur eine fe80-Adresse. Sie gilt im eigenen Netz und endet am Router. Was kündigt der Router an?', back6: 'Die Anfrage verlässt das Haus, aber die Antwort geht an jemand anderen. Gehört das IPv6-Netz zum Bereich vom Anbieter?' },
      shop: { noline: 'Kunden erreichen den Shop nicht: Die Internetleitung ist gestört.', closed: 'Kunden erreichen den Shop nicht: Der Router lässt Port 443 nicht herein.', nobody: 'Kunden erreichen den Shop nicht: Der Router schickt sie zu einer Adresse, an der niemand antwortet.', refused: 'Kunden erreichen ein Gerät, aber dort läuft kein Webserver.', noreply: 'Die Anfragen der Kunden kommen am Server an, aber er findet den Rückweg nicht.', cert: 'Kunden bekommen eine Warnung: Das Zertifikat ist abgelaufen.' },
      reply: { nosix: '„Alles geht, nur portal.example.com öffnet sich nicht.“', noshop: '„Ich rufe als Kunde an: Ihr Shop öffnet sich nicht.“' },
      cmd: { six: 'IPv6-Adresse. . . . . . . . . . . :', local: 'Verbindungslokale IPv6-Adresse  . :', reply6: (ip, ms) => `Antwort von ${ip}: Zeit${ms ? '=' + ms : '<1'}ms`, unreachable6: 'Zielhost nicht erreichbar.' },
      words: [['IPv6', 'Neue, längere Adressen, zum Beispiel 2001:db8:10::25. Es gibt sie, weil die alten ausgegangen sind.'], ['fe80-Adresse', 'IPv6-Adresse, die nur im eigenen Netz gilt. Jedes Gerät bildet sie selbst.'], ['Router Advertisement', 'Der Router sagt allen Geräten, in welchem IPv6-Netz sie sind.'], ['Portweiterleitung', 'Der Router gibt Anfragen an einen Port an ein bestimmtes Gerät im Haus weiter.'], ['Trunk', 'Verbindung zwischen Switches oder zum Router, die mehrere VLANs überträgt.'], ['err-disabled', 'Der Switch hat einen Port selbst geschlossen, zum Beispiel weil dort ein anderer Switch steckte.'], ['running-config', 'Die Einstellungen eines Switches, die gerade gelten. Ohne Speichern sind sie nach einem Neustart weg.'], ['Netz aufteilen', 'Eine längere Maske schneidet ein Netz in mehrere kleinere: Aus /24 werden viermal /26.']]
    }
  };
  const UI = { en, de };
  for (const lang in MORE) {
    const T = Texts[lang], M = MORE[lang], { grade, ...menu } = M.menu; T.nw = UI[lang]; Object.assign(T.sys.menu, menu); T.sys.menu.grade.nw = grade; T.sys.menu.area.nw = T.sys.menu.area.net;
    Object.assign(T.room, M.room); Object.assign(T.room.fail, M.fail); T.dev.cust = M.cust; Object.assign(T.pc.err, M.err); Object.assign(T.osi.msg, M.msg); Object.assign(T.help.state, M.state); T.help.state.shop = M.shop; Object.assign(T.reply, M.reply); T.sys.words.push(...M.words);
    const { six, local, ...cmd } = M.cmd; Object.assign(T.cmd, cmd); Object.assign(T.cmd.f, { six, local });
  }
  if (node) module.exports = Texts;
})(typeof globalThis !== 'undefined' ? globalThis : this);

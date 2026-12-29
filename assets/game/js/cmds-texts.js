/* Texts for the tickets with commands only: what every command does (for Get-Help), messages of the new commands, and the ten tickets. English and German */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Texts = node ? require('./ms-texts.js') : root.Texts;
  /* name | English | German */
  const CAT = `
    Add-ADGroupMember|Adds a person or a group to a group.|Nimmt eine Person oder Gruppe in eine Gruppe auf.
    Add-DhcpServerInDC|Allows a DHCP server to work in the domain.|Erlaubt einem DHCP-Server, in der Domäne zu arbeiten.
    Add-DnsServerResourceRecordA|Creates a DNS record: this name has this address.|Legt einen DNS-Eintrag an: Dieser Name hat diese Adresse.
    Add-PrinterPort|Creates a port with the address of a printer.|Legt einen Anschluss mit der Adresse eines Druckers an.
    Clear-ADAccountExpiration|Removes the expiry date of an account.|Entfernt das Ablaufdatum eines Kontos.
    Disable-ADAccount|Disables an account. Nothing is deleted.|Deaktiviert ein Konto. Gelöscht wird nichts.
    Disable-ScheduledTask|Switches a scheduled task off.|Schaltet eine geplante Aufgabe aus.
    Enable-ADAccount|Enables a disabled account.|Aktiviert ein deaktiviertes Konto.
    Enable-ScheduledTask|Switches a scheduled task on.|Schaltet eine geplante Aufgabe ein.
    Get-Acl|Shows the NTFS rights of a folder.|Zeigt die NTFS-Rechte eines Ordners.
    Get-ADComputer|Shows computers of the domain and whether their account is enabled.|Zeigt Computer der Domäne und ob ihr Konto aktiv ist.
    Get-ADDefaultDomainPasswordPolicy|Shows the password rules of the domain.|Zeigt die Passwortregeln der Domäne.
    Get-ADGroupMember|Shows who is in a group.|Zeigt, wer in einer Gruppe ist.
    Get-ADObject|Finds objects, also deleted ones.|Findet Objekte, auch gelöschte.
    Get-ADUser|Shows an account. With -Properties * it shows everything.|Zeigt ein Konto. Mit -Properties * zeigt es alles.
    Get-ChildItem|Shows what is in a folder. Short forms: dir, ls.|Zeigt, was in einem Ordner liegt. Kurz: dir, ls.
    Get-Command|Finds commands by name. * stands for anything.|Findet Befehle nach Namen. * steht für alles.
    Get-DhcpServerInDC|Shows which DHCP servers may work in the domain.|Zeigt, welche DHCP-Server in der Domäne arbeiten dürfen.
    Get-DhcpServerv4OptionValue|Shows what DHCP hands out besides the address: router and DNS server.|Zeigt, was DHCP neben der Adresse verteilt: Router und DNS-Server.
    Get-DhcpServerv4Scope|Shows the range of addresses that DHCP hands out.|Zeigt den Bereich der Adressen, die DHCP verteilt.
    Get-DhcpServerv4ScopeStatistics|Shows how many addresses are still free.|Zeigt, wie viele Adressen noch frei sind.
    Get-DnsServerForwarder|Shows whom the DNS server asks about names on the internet.|Zeigt, wen der DNS-Server nach Namen im Internet fragt.
    Get-DnsServerResourceRecord|Shows the records of a DNS zone.|Zeigt die Einträge einer DNS-Zone.
    Get-GPInheritance|Shows which policies apply to a department or the domain.|Zeigt, welche Richtlinien für eine Abteilung oder die Domäne gelten.
    Get-GPO|Shows all group policies and whether they are on.|Zeigt alle Gruppenrichtlinien und ob sie eingeschaltet sind.
    Get-GPPermission|Shows for whom a policy applies.|Zeigt, für wen eine Richtlinie gilt.
    Get-Help|Explains a command and shows an example.|Erklärt einen Befehl und zeigt ein Beispiel.
    Get-NetFirewallProfile|Shows whether the Windows firewall is on.|Zeigt, ob die Windows-Firewall an ist.
    Get-PartitionSupportedSize|Shows how small and how large a partition can be.|Zeigt, wie klein und wie groß eine Partition sein kann.
    Get-Printer|Shows printers with driver, port and state.|Zeigt Drucker mit Treiber, Anschluss und Zustand.
    Get-PrintJob|Shows the queue of a printer.|Zeigt die Warteschlange eines Druckers.
    Get-Process|Shows the running programs.|Zeigt die laufenden Programme.
    Get-ScheduledTask|Shows the scheduled tasks of a computer.|Zeigt die geplanten Aufgaben eines Computers.
    Get-Service|Shows the services of a computer.|Zeigt die Dienste eines Computers.
    Get-SmbServerConfiguration|Shows the settings for file sharing, for example the old SMB1.|Zeigt die Einstellungen der Dateifreigabe, zum Beispiel das alte SMB1.
    Get-SmbShare|Shows the shares of a server.|Zeigt die Freigaben eines Servers.
    Get-SmbShareAccess|Shows who may use a share.|Zeigt, wer eine Freigabe nutzen darf.
    Get-VM|Shows the virtual machines of a host.|Zeigt die virtuellen Maschinen eines Hosts.
    Get-VMNetworkAdapterVlan|Shows in which VLAN the virtual machines are.|Zeigt, in welchem VLAN die virtuellen Maschinen sind.
    Get-VMSnapshot|Shows the checkpoints of virtual machines.|Zeigt die Prüfpunkte virtueller Maschinen.
    Get-Volume|Shows drives and their free space.|Zeigt Laufwerke und ihren freien Platz.
    Get-WinEvent|Shows events from the logs of a computer.|Zeigt Ereignisse aus den Protokollen eines Computers.
    gpresult|Shows which policies a person really gets at a PC.|Zeigt, welche Richtlinien eine Person an einem PC wirklich bekommt.
    Grant-SmbShareAccess|Gives somebody a right on a share.|Gibt jemandem ein Recht auf einer Freigabe.
    icacls|Shows and changes NTFS rights. (OI)(CI) means: also for files and folders inside. M means modify.|Zeigt und ändert NTFS-Rechte. (OI)(CI) heißt: auch für Dateien und Ordner darin. M heißt ändern.
    Import-Csv|Reads a table from a file.|Liest eine Tabelle aus einer Datei.
    Invoke-Command|Runs what is between the braces on another computer.|Führt auf einem anderen Computer aus, was in den geschweiften Klammern steht.
    Measure-Object|Counts and adds up.|Zählt und rechnet zusammen.
    Move-ADDirectoryServerOperationMasterRole|Moves the special roles (FSMO) to another domain controller. -Force is for when the old one is dead.|Verschiebt die Sonderrollen (FSMO) auf einen anderen Domänencontroller. -Force ist für den Fall, dass der alte tot ist.
    Move-ADObject|Moves an account to another department (OU).|Verschiebt ein Konto in eine andere Abteilung (OU).
    net|Shows an account and changes its sign-in hours.|Zeigt ein Konto und ändert seine Anmeldezeiten.
    netdom|Shows which domain controller has the special roles (FSMO).|Zeigt, welcher Domänencontroller die Sonderrollen (FSMO) hat.
    New-ADUser|Creates accounts.|Legt Konten an.
    New-GPLink|Links a policy to a department or the domain.|Verknüpft eine Richtlinie mit einer Abteilung oder der Domäne.
    New-NetFirewallRule|Creates a firewall rule, for example to open a port.|Legt eine Firewallregel an, zum Beispiel um einen Port zu öffnen.
    New-SmbShare|Shares a folder.|Gibt einen Ordner frei.
    nslookup|Asks the DNS server for the address of a name.|Fragt den DNS-Server nach der Adresse zu einem Namen.
    ping|Tests whether a computer answers.|Prüft, ob ein Computer antwortet.
    Remove-ADGroupMember|Takes a person or a group out of a group.|Nimmt eine Person oder Gruppe aus einer Gruppe heraus.
    Remove-DnsServerResourceRecord|Deletes a DNS record.|Löscht einen DNS-Eintrag.
    Remove-Item|Deletes files and folders. There is no recycle bin here.|Löscht Dateien und Ordner. Einen Papierkorb gibt es hier nicht.
    Remove-PrintJob|Deletes print jobs.|Löscht Druckaufträge.
    Remove-VMSnapshot|Deletes checkpoints. The virtual machine keeps its present state.|Löscht Prüfpunkte. Die virtuelle Maschine behält ihren jetzigen Stand.
    repadmin|Shows whether the domain controllers exchange their changes.|Zeigt, ob die Domänencontroller ihre Änderungen austauschen.
    Resize-Partition|Makes a partition larger or smaller.|Macht eine Partition größer oder kleiner.
    Resolve-DnsName|Asks DNS for the address of a name.|Fragt DNS nach der Adresse zu einem Namen.
    Restart-Computer|Restarts a computer.|Startet einen Computer neu.
    Restart-Service|Restarts a service.|Startet einen Dienst neu.
    Restore-ADObject|Brings back a deleted object.|Holt ein gelöschtes Objekt zurück.
    Search-ADAccount|Finds accounts: locked, disabled, expired or not used for a long time.|Findet Konten: gesperrt, deaktiviert, abgelaufen oder lange nicht benutzt.
    Set-ADAccountPassword|Sets a new password.|Setzt ein neues Passwort.
    Set-ADComputer|Changes the account of a computer.|Ändert das Konto eines Computers.
    Set-ADUser|Changes an account.|Ändert ein Konto.
    Set-DhcpServerv4OptionValue|Sets what DHCP hands out besides the address: router and DNS server.|Legt fest, was DHCP neben der Adresse verteilt: Router und DNS-Server.
    Set-DhcpServerv4Scope|Changes the range of addresses that DHCP hands out.|Ändert den Bereich der Adressen, die DHCP verteilt.
    Set-DnsServerForwarder|Sets whom the DNS server asks about names on the internet. Replaces the old list.|Legt fest, wen der DNS-Server nach Namen im Internet fragt. Ersetzt die alte Liste.
    Set-GPPermission|Sets for whom a policy applies.|Legt fest, für wen eine Richtlinie gilt.
    Set-NetFirewallProfile|Switches the Windows firewall on or off.|Schaltet die Windows-Firewall ein oder aus.
    Set-Printer|Changes the port or the driver of a printer.|Ändert den Anschluss oder den Treiber eines Druckers.
    Set-Service|Sets how a service starts.|Legt fest, wie ein Dienst startet.
    Set-SmbServerConfiguration|Changes the settings for file sharing.|Ändert die Einstellungen der Dateifreigabe.
    Set-VMMemory|Sets the memory of a virtual machine. It must be off for this.|Legt den Speicher einer virtuellen Maschine fest. Sie muss dafür aus sein.
    Set-VMNetworkAdapterVlan|Puts a virtual machine into a VLAN.|Setzt eine virtuelle Maschine in ein VLAN.
    Start-Service|Starts a service.|Startet einen Dienst.
    Start-VM|Starts a virtual machine.|Startet eine virtuelle Maschine.
    Stop-Process|Ends a program.|Beendet ein Programm.
    Stop-Service|Stops a service.|Beendet einen Dienst.
    Stop-VM|Shuts down a virtual machine.|Fährt eine virtuelle Maschine herunter.
    Test-ComputerSecureChannel|Tests whether a PC and the domain trust each other.|Prüft, ob ein PC und die Domäne einander vertrauen.
    Test-Connection|Tests whether a computer answers.|Prüft, ob ein Computer antwortet.
    Test-NetConnection|Tests whether a port of a computer is open.|Prüft, ob ein Port eines Computers offen ist.
    Unlock-ADAccount|Unlocks a locked account.|Entsperrt ein gesperrtes Konto.
    Unregister-ScheduledTask|Deletes a scheduled task.|Löscht eine geplante Aufgabe.
    w32tm|Shows and sets where the time comes from.|Zeigt und ändert, woher die Uhrzeit kommt.`.trim().split('\n').map(l => l.trim().split('|'));
  const cat = i => Object.fromEntries(CAT.map(l => [l[0], l[i]]));

  const en = {
    cat: cat(1),
    only: {
      head: 'Your commands', so: max => `so far. The medal needs ${max} or fewer, without hints and solutions.`, rule: 'Get-Help, Get-Command and mistyped commands don’t count.', look: c => `This command shows it: ${c}`, tab: 'Tab', tabSay: 'Complete the name (Tab key)', up: 'Last command', helpBtn: 'Get-Help',
      medal: n => `Only ${n} commands. That is the medal.`, over: (n, max) => `${n} commands. The medal is for ${max} or fewer.`, helped: 'With hints or solutions there is no medal.', got: 'Medal',
      book: ['Find a command', 'Get-Command *DHCP* searches by name. Get-Help NAME shows an example. The Tab key completes names and options, the arrow key up brings back the last command.']
    },
    sh: {
      helpmore: ['Get-Command *DHCP* finds commands by name.', 'Get-Help Unlock-ADAccount explains a command and shows an example.'], eg: c => `Example: ${c}`, nohelp: n => `There is no help for “${n}”. Get-Command *WORD* finds commands by name.`,
      krb1: 'Password reset once. The previous one still counts, so it has to be done a second time. At work, wait at least ten hours before that.', krb2: 'Password reset twice. Old tickets are worthless now.', scope: 'Which range? Add -ScopeId 10.0.0.0.', noprinter: n => `There is no printer ${n} on this computer. Get-Printer -ComputerName FS1 lists them.`,
      nopath2: p => `Cannot find path “${p}”. Get-ChildItem D:\\ shows what is there.`, hasshare: n => `${n} is already shared.`, inherit: 'Without (OI)(CI) the right would only count for the folder itself, not for files and folders inside.', noentry: n => `There is no entry for ${n} here.`, hasport: n => `The port ${n} already exists.`, noport: n => `There is no port ${n}. Create it first with Add-PrinterPort.`,
      nodriver: n => `The driver “${n}” is not installed. The handbook names the right one.`, portneed: (p, m) => `Nobody needs port ${p} on ${m}. Open only what is needed.`, sizes: (a, b) => `The size must be between ${a} GB and ${b} GB.`, timeat: m => `The time of the domain is set on ${m}.`, notask: (n, m) => `There is no task ${n} on ${m}.`, nogpo: n => `There is no policy “${n}”. Get-GPO -All lists them.`
    },
    menu: { psTag: n => 'Shell ' + n, psName: 'Shell', psSub: 'Ten tickets of their own, only with PowerShell and Linux. The tools with buttons are locked.' }, grade: 'Commands only', area: 'Commands',
    level: {
      k1: ['Two calls, no windows', 'Locked account, stopped service', 'Anna can’t sign in, and nobody can print. The tools with buttons are locked today. All you have is PowerShell, and Get-Help.', '“You didn’t even touch the mouse?”'],
      k2: ['Three names, three accounts', 'Password, disabled account, group', 'Ben, Clara and Eva have trouble with their accounts, and each of them a different kind. PowerShell shows you what is wrong, if you ask the right question.', '“That was faster than my coffee.”'],
      k3: ['A jam without paper', 'Print queue, service on a PC, expired account', 'Nothing comes out of the printer. The paper is fine, the queue isn’t. And at one PC even a healthy printer would not help.', '“Thirty pages at once. You have really cleared the jam.”'],
      k4: ['Addresses, typed by hand', 'DHCP options, DNS record, forwarder', 'Somebody has worked on DHCP and DNS and typed quickly. Now the folders are gone, and so is the internet. Three numbers are wrong.', '“The internet is back! Did you have to restart it?”'],
      k5: ['Folders without a mouse', 'Shares, NTFS rights, icacls', 'Three departments, three folders, three different faults. And a fourth folder is open for everybody. Two lists decide: the share and NTFS.', '“I can save again. Thank you, whatever you typed.”'],
      k6: ['Policies from the keyboard', 'Group Policy: link, state, filter, department', 'Four people have lost their drive letters, and every time for another reason. Get-GPInheritance and Get-GPO know more.', '“My drive is back, and I didn’t see you click even once.”'],
      k7: ['The silent intranet', 'Firewall port, full disk, database, old protocol', 'The intranet doesn’t answer. If you repair one thing, the next one shows up behind it. Work your way through, from the port to the database.', '“It’s back. What was it?” “Yes.”'],
      k8: ['The hosts at night', 'Hyper-V: checkpoint, VLAN, volume, task', 'Two virtual machines are missing, and one host has no space left. Nobody can get at the Hyper-V Manager tonight. The command line is enough.', '“I came in at seven, and everything was running.”'],
      k9: ['Black window, white letters', 'Linux: disk, rights, port, certificate, SSH', 'The web shop is down. The server has no screen and no mouse, as is usual with Linux servers. All repairs go through this one window.', '“I’ve just ordered three pairs of socks!”'],
      k10: ['No mouse on this server', 'After an attack: accounts, tasks, Linux, DNS', 'Last night somebody tried passwords, and the clean-up has started. Ten things are open, some of them silent. Only the command line is allowed, so that every step is on record.', '“The log reads like a book. A good one.”']
    }
  };
  const de = {
    cat: cat(2),
    only: {
      head: 'Ihre Befehle', so: max => `bis jetzt. Die Medaille gibt es bis ${max}, ohne Tipps und Lösungen.`, rule: 'Get-Help, Get-Command und vertippte Befehle zählen nicht.', look: c => `Dieser Befehl zeigt es: ${c}`, tab: 'Tab', tabSay: 'Namen ergänzen (Tab-Taste)', up: 'Letzter Befehl', helpBtn: 'Get-Help',
      medal: n => `Nur ${n} Befehle. Das ist die Medaille.`, over: (n, max) => `${n} Befehle. Die Medaille gibt es bis ${max}.`, helped: 'Mit Tipps oder Lösungen gibt es keine Medaille.', got: 'Medaille',
      book: ['Einen Befehl finden', 'Get-Command *DHCP* sucht nach Namen. Get-Help NAME zeigt ein Beispiel. Die Tab-Taste ergänzt Namen und Optionen, die Pfeiltaste nach oben holt den letzten Befehl zurück.']
    },
    sh: {
      helpmore: ['Get-Command *DHCP* findet Befehle nach Namen.', 'Get-Help Unlock-ADAccount erklärt einen Befehl und zeigt ein Beispiel.'], eg: c => `Beispiel: ${c}`, nohelp: n => `Zu „${n}“ gibt es keine Hilfe. Get-Command *WORT* findet Befehle nach Namen.`,
      krb1: 'Passwort einmal zurückgesetzt. Das vorige zählt noch, deshalb braucht es ein zweites Mal. Im Beruf warten Sie davor mindestens zehn Stunden.', krb2: 'Passwort zweimal zurückgesetzt. Alte Tickets sind jetzt wertlos.', scope: 'Welcher Bereich? Ergänzen Sie -ScopeId 10.0.0.0.', noprinter: n => `Auf diesem Computer gibt es keinen Drucker ${n}. Get-Printer -ComputerName FS1 zeigt die Liste.`,
      nopath2: p => `Den Pfad „${p}“ gibt es nicht. Get-ChildItem D:\\ zeigt, was da ist.`, hasshare: n => `${n} ist schon freigegeben.`, inherit: 'Ohne (OI)(CI) würde das Recht nur für den Ordner selbst gelten, nicht für Dateien und Ordner darin.', noentry: n => `Hier gibt es keinen Eintrag für ${n}.`, hasport: n => `Den Anschluss ${n} gibt es schon.`, noport: n => `Den Anschluss ${n} gibt es nicht. Legen Sie ihn zuerst mit Add-PrinterPort an.`,
      nodriver: n => `Der Treiber „${n}“ ist nicht installiert. Den richtigen nennt das Handbuch.`, portneed: (p, m) => `Port ${p} braucht auf ${m} niemand. Öffnen Sie nur, was nötig ist.`, sizes: (a, b) => `Die Größe muss zwischen ${a} GB und ${b} GB liegen.`, timeat: m => `Die Zeit der Domäne wird auf ${m} eingestellt.`, notask: (n, m) => `Auf ${m} gibt es keine Aufgabe ${n}.`, nogpo: n => `Es gibt keine Richtlinie „${n}“. Get-GPO -All zeigt die Liste.`
    },
    menu: { psTag: n => 'Shell ' + n, psName: 'Shell', psSub: 'Zehn eigene Tickets, nur mit PowerShell und Linux. Die Werkzeuge mit Knöpfen sind gesperrt.' }, grade: 'Nur Befehle', area: 'Befehle',
    level: {
      k1: ['Zwei Anrufe, keine Fenster', 'Gesperrtes Konto, gestoppter Dienst', 'Anna kommt nicht hinein, und niemand kann drucken. Die Werkzeuge mit Knöpfen sind heute gesperrt. Sie haben nur PowerShell, und Get-Help.', '„Sie haben die Maus nicht einmal angefasst?“'],
      k2: ['Drei Namen, drei Konten', 'Passwort, deaktiviertes Konto, Gruppe', 'Ben, Clara und Eva haben Ärger mit ihren Konten, und zwar jedes Mal einen anderen. PowerShell zeigt, was los ist, wenn man richtig fragt.', '„Das ging schneller als mein Kaffee.“'],
      k3: ['Stau ohne Papier', 'Warteschlange, Dienst am PC, abgelaufenes Konto', 'Aus dem Drucker kommt nichts. Das Papier ist in Ordnung, die Warteschlange nicht. Und an einem PC würde auch ein gesunder Drucker nichts nützen.', '„Dreißig Seiten auf einmal. Der Stau ist wirklich weg.“'],
      k4: ['Adressen, von Hand getippt', 'DHCP-Optionen, DNS-Eintrag, Weiterleitung', 'Jemand hat an DHCP und DNS gearbeitet und schnell getippt. Jetzt sind die Ordner weg und das Internet auch. Drei Zahlen sind falsch.', '„Das Internet ist wieder da! Mussten Sie es neu starten?“'],
      k5: ['Ordner ohne Maus', 'Freigaben, NTFS-Rechte, icacls', 'Drei Abteilungen, drei Ordner, drei verschiedene Fehler. Und ein vierter Ordner steht allen offen. Zwei Listen entscheiden: die Freigabe und NTFS.', '„Ich kann wieder speichern. Danke, was immer Sie da getippt haben.“'],
      k6: ['Richtlinien von der Tastatur', 'Gruppenrichtlinien: Verknüpfung, Zustand, Filter, Abteilung', 'Vier Personen fehlen die Laufwerke, und jedes Mal aus einem anderen Grund. Get-GPInheritance und Get-GPO wissen mehr.', '„Mein Laufwerk ist wieder da, und ich habe Sie kein einziges Mal klicken sehen.“'],
      k7: ['Das stumme Intranet', 'Firewall-Port, voller Datenträger, Datenbank, altes Protokoll', 'Das Intranet antwortet nicht. Ist eine Sache repariert, taucht dahinter die nächste auf. Arbeiten Sie sich durch, vom Port bis zur Datenbank.', '„Es geht wieder. Was war es denn?“ „Ja.“'],
      k8: ['Die Hosts bei Nacht', 'Hyper-V: Prüfpunkt, VLAN, Volume, Aufgabe', 'Zwei virtuelle Maschinen fehlen, und ein Host hat keinen Platz mehr. An den Hyper-V-Manager kommt heute Nacht niemand heran. Die Befehlszeile genügt.', '„Ich kam um sieben, und alles lief.“'],
      k9: ['Schwarzes Fenster, weiße Schrift', 'Linux: Datenträger, Rechte, Port, Zertifikat, SSH', 'Der Webshop ist weg. Der Server hat keinen Bildschirm und keine Maus, wie bei Linux-Servern üblich. Alle Reparaturen gehen durch dieses eine Fenster.', '„Ich habe gerade drei Paar Socken bestellt!“'],
      k10: ['Keine Maus an diesem Server', 'Nach einem Angriff: Konten, Aufgaben, Linux, DNS', 'Letzte Nacht hat jemand Passwörter probiert, und das Aufräumen hat begonnen. Zehn Dinge sind offen, einige davon still. Erlaubt ist nur die Befehlszeile, damit jeder Schritt im Protokoll steht.', '„Das Protokoll liest sich wie ein Buch. Ein gutes.“']
    }
  };
  for (const [t, x] of [[Texts.en, en], [Texts.de, de]]) {
    const E = t.sys; E.cat = x.cat; E.only = x.only; Object.assign(E.sh, x.sh); Object.assign(E.menu, x.menu); E.menu.grade.ps = x.grade; E.menu.area.ps = x.area; E.menu.randomLevel.push(x.grade); Object.assign(E.level, x.level);
  }
  if (node) module.exports = Texts;
})(typeof globalThis !== 'undefined' ? globalThis : this);

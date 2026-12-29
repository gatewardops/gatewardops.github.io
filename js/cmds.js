/* Commands: the PowerShell command that shows a fault and the ones that repair it, all commands for Get-Help and Get-Command, and what the tickets of the group
   "Commands only" are made of. Loaded after sys-kinds.js, because it adds look (shows the fault) and ps or sh (repairs it) to the kinds of faults there.
   {PC} and {IP} are filled in from the facts of the fault. f = these facts: M server, HOST its host, path of a shared folder, spare size of a volume */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, { K } = node ? require('./sys-kinds.js') : root.Kinds, { PEOPLE } = node ? require('./sys.js') : root.Sys;
  const DC = 'DC=corp,DC=internal', OU = g => `"OU=${g},${DC}"`, dep = p => p.g || PEOPLE[p.u][1], srv = p => p.m.toUpperCase(), files = f => f.path.split('\\')[2], on = (m, c) => `Invoke-Command ${m} { ${c} }`;
  const dns = 'Get-DnsServerResourceRecord -ZoneName corp.internal', tasks = { report: 'SQL1', cleanup: 'WEB1' }, linkName = { office: 'Office security', printers: 'Printers', base: 'Default Domain Policy' }, opt = 'Get-DhcpServerv4OptionValue -ScopeId 10.0.0.0';
  /* kind: [the command that shows it, the commands that repair it]. Without the second one, sys-kinds.js has it already */
  const PS = {
    locked: [() => 'Search-ADAccount -LockedOut'], badpw: [() => 'Get-WinEvent -ComputerName DC1 -LogName Security'], disabled: [() => 'Search-ADAccount -AccountDisabled'], expired: [() => 'Search-ADAccount -AccountExpired'], nogroup: [p => `Get-ADUser ${p.u} -Properties MemberOf`], oldgroup: [p => `Get-ADGroupMember ${p.g}`],
    deleted: [p => `Get-ADObject -Filter 'SamAccountName -eq "${p.u}"' -IncludeDeletedObjects`], leaver: [p => `Get-ADUser ${p.u}`], stale: [() => 'Search-ADAccount -AccountInactive -TimeSpan 90.00:00:00'], adminuser: [() => 'Get-ADGroupMember "Domain Admins"'], ou: [p => `Get-ADUser ${p.u}`], nested: [p => `Get-ADGroupMember DL-${dep(p)}`],
    spray: [() => 'Search-ADAccount -LockedOut'], import: [() => 'Import-Csv C:\\HR\\new.csv'], hacked: [p => `Get-ADUser ${p.u} -Properties *`], hog: [() => 'Get-Process -ComputerName {PC}'], wrongrec: [() => dns], norec: [() => dns], dhcpauth: [() => 'Get-DhcpServerInDC'], gpolink: [p => `Get-GPInheritance -Target ${OU(p.g)}`],
    srvoff: [(p, f) => f.HOST ? 'Get-VM -ComputerName HV1,HV2' : `Test-Connection ${f.M}`], svcdown: [p => `Get-Service -ComputerName ${srv(p)}`], fsmo: [() => 'netdom query fsmo'], guest: [() => 'Get-ADUser guest'], srvhog: [p => `Get-Process -ComputerName ${srv(p)}`], svclock: [p => `Get-WinEvent -ComputerName ${srv(p)} -LogName System`],
    compoff: [() => 'Get-ADComputer -Filter *', () => 'Set-ADComputer {PC} -Enabled $true'], hours: [p => `net user ${p.u} /domain`, p => `net user ${p.u} /times:all /domain`], forever: [() => 'Search-ADAccount -PasswordNeverExpires', p => `Set-ADUser ${p.u} -PasswordNeverExpires $false`],
    nestadmin: [() => 'Get-ADGroupMember "Domain Admins"', p => `Remove-ADGroupMember "Domain Admins" ${p.g}`], krbtgt: [() => 'Get-ADUser krbtgt -Properties PasswordLastSet', () => ['Set-ADAccountPassword krbtgt -Reset', 'Set-ADAccountPassword krbtgt -Reset']],
    nofwd: [() => 'Get-DnsServerForwarder', () => 'Set-DnsServerForwarder -IPAddress 9.9.9.9'], dhcpfull: [() => 'Get-DhcpServerv4ScopeStatistics', () => 'Set-DhcpServerv4Scope -ScopeId 10.0.0.0 -StartRange 10.0.0.100 -EndRange 10.0.0.199'],
    gwopt: [() => opt, () => 'Set-DhcpServerv4OptionValue -ScopeId 10.0.0.0 -Router 10.0.0.1'], dhcpdns: [() => opt, (p, f) => `Set-DhcpServerv4OptionValue -ScopeId 10.0.0.0 -DnsServer ${f.DNS}`],
    sharegone: [(p, f) => `Get-SmbShare -CimSession ${files(f)}`, (p, f) => `New-SmbShare -Name ${p.g} -Path D:\\${p.g} -ChangeAccess Everyone -CimSession ${files(f)}`], sharero: [(p, f) => `Get-SmbShareAccess ${p.g} -CimSession ${files(f)}`, (p, f) => `Grant-SmbShareAccess ${p.g} -AccountName Everyone -AccessRight Change -Force -CimSession ${files(f)}`],
    ntfsmiss: [(p, f) => `Get-Acl ${f.path}`, (p, f) => on(files(f), `icacls D:\\${p.g} /grant "${p.g}:(OI)(CI)M"`)], ntfsdeny: [(p, f) => `Get-Acl ${f.path}`, (p, f) => on(files(f), `icacls D:\\${dep(p)} /remove:d Trainees`)], everyone: [(p, f) => `Get-Acl ${f.path}`, (p, f) => on(files(f), `icacls D:\\${p.g} /remove:g Everyone`)],
    gpooff: [() => 'Get-GPO -All', p => `(Get-GPO "Drive ${p.g}").GpoStatus = "AllSettingsEnabled"`], officeoff: [() => 'Get-GPO -All', () => '(Get-GPO "Office security").GpoStatus = "AllSettingsEnabled"'], gpofilter: [p => `Get-GPPermission "Drive ${p.g}" -All`, p => `Set-GPPermission "Drive ${p.g}" -TargetName "Authenticated Users" -TargetType Group -PermissionLevel GpoApply`],
    rootlink: [() => `Get-GPInheritance -Target "${DC}"`, p => `New-GPLink -Name "${linkName[p.v]}" -Target "${DC}"`], queue: [() => 'Get-PrintJob PR-1 -ComputerName FS1', () => 'Get-PrintJob PR-1 -ComputerName FS1 | Remove-PrintJob'], driver: [() => 'Get-Printer -ComputerName FS1', () => 'Set-Printer PR-1 -DriverName "Office Laser v4" -ComputerName FS1'],
    prnport: [() => 'Get-Printer -ComputerName FS1', () => ['Add-PrinterPort IP_10.0.0.70 -PrinterHostAddress 10.0.0.70 -ComputerName FS1', 'Set-Printer PR-1 -PortName IP_10.0.0.70 -ComputerName FS1']], fwport: [p => `Test-NetConnection ${srv(p)} -Port 443`, p => `New-NetFirewallRule -DisplayName HTTPS -Direction Inbound -Protocol TCP -LocalPort 443 -Action Allow -CimSession ${srv(p)}`],
    fwoff: [p => `Get-NetFirewallProfile -CimSession ${srv(p)}`, p => `Set-NetFirewallProfile -All -Enabled True -CimSession ${srv(p)}`], smb1: [p => `Get-SmbServerConfiguration -CimSession ${srv(p)}`, p => `Set-SmbServerConfiguration -EnableSMB1Protocol $false -Force -CimSession ${srv(p)}`],
    volfull: [p => on(srv(p), `Get-ChildItem ${p.d}:\\`), p => on(srv(p), `Remove-Item ${p.d}:\\Logs\\* -Recurse`)], grow: [p => `Get-PartitionSupportedSize -DriveLetter ${p.d} -CimSession ${srv(p)}`, (p, f) => `Resize-Partition -DriveLetter ${p.d} -Size ${f.spare * 3}GB -CimSession ${srv(p)}`],
    snapshot: [(p, f) => `Get-VMSnapshot * -ComputerName ${f.HOST}`, (p, f) => `Get-VMSnapshot ${f.M} -ComputerName ${f.HOST} | Remove-VMSnapshot`], vmvlan: [(p, f) => `Get-VMNetworkAdapterVlan -ComputerName ${f.HOST}`, (p, f) => `Set-VMNetworkAdapterVlan ${f.M} -Access -VlanId 10 -ComputerName ${f.HOST}`],
    vmtiny: [() => 'Get-VM -ComputerName HV1,HV2', (p, f) => [`Stop-VM ${f.M} -ComputerName ${f.HOST}`, `Set-VMMemory ${f.M} -StartupBytes 32GB -ComputerName ${f.HOST}`, `Start-VM ${f.M} -ComputerName ${f.HOST}`]], taskoff: [p => `Get-ScheduledTask -CimSession ${tasks[p.v]}`, p => `Enable-ScheduledTask ${p.v} -CimSession ${tasks[p.v]}`],
    eviltask: [() => 'Get-ScheduledTask -CimSession FS1', () => 'Unregister-ScheduledTask updater -CimSession FS1'], timesrc: [() => 'w32tm /query /source', () => 'w32tm /config /manualpeerlist:ptbtime1.ptb.de /syncfromflags:manual /update'],
    pcdisk: [() => on('{PC}', 'Get-ChildItem C:\\ -Recurse'), () => on('{PC}', 'Remove-Item C:\\Windows\\Temp\\* -Recurse')], pcspool: [() => 'Get-Service -ComputerName {PC}', () => [on('{PC}', 'Set-Service Spooler -StartupType Automatic'), on('{PC}', 'Start-Service Spooler')]]
  };
  /* The same for the Linux server */
  const CONF = '/etc/nginx/nginx.conf', SSHD = '/etc/ssh/sshd_config', LX = {
    lxsvc: ['systemctl status nginx', 'sudo systemctl enable --now nginx'], lxdisk: ['df -h', 'sudo rm /var/log/shop/debug.log'], lxperm: ['ls -l /var/www/shop', 'sudo chown www-data /var/www/shop/index.html'], lxcert: ['certbot certificates', 'sudo certbot renew'], lxport: ['sudo ufw status', 'sudo ufw allow 443'],
    lxconf: ['sudo nginx -t', `sudo cp ${CONF}.bak ${CONF}`, 'sudo systemctl start nginx'], lxupd: ['apt list --upgradable', 'sudo apt update', 'sudo apt upgrade'], lxroot: [`cat ${SSHD}`, `sudo sed -i 's/PermitRootLogin yes/PermitRootLogin no/' ${SSHD}`, 'sudo systemctl restart ssh']
  };
  for (const k in PS) { K[k].look = PS[k][0]; if (PS[k][1]) K[k].ps = PS[k][1]; }
  for (const k in LX) { K[k].look = () => LX[k][0]; K[k].sh = () => LX[k].slice(1); }

  const fill = (c, f) => c.replace('{PC}', f.PC).replace('{IP}', f.IP), lines = s => [].concat((s.kind.ps || s.kind.sh || (() => []))(s.p, s.f)).map(c => fill(c, s.f)), look = s => s.kind.look ? fill(s.kind.look(s.p, s.f), s.f) : '';
  /* For the medal: every command that repairs something, one to look for each fault, and one more */
  const medal = L => L.steps.reduce((n, s) => n + lines(s).length + 1, 1);
  /* Commands that only help to find other commands, and mistyped ones, don't count */
  const counts = (line, r) => !!line.trim() && !r.bad && !r.clear && !/^\s*(get-help|help|get-command)\b/i.test(line);

  /* All commands with an example that works in the game. The names are written as Microsoft writes them */
  const CAT = Object.fromEntries(`
    Add-ADGroupMember Sales anna
    Add-DhcpServerInDC DC1
    Add-DnsServerResourceRecordA -ZoneName corp.internal -Name fs1 -IPv4Address 10.0.0.20
    Add-PrinterPort IP_10.0.0.70 -PrinterHostAddress 10.0.0.70 -ComputerName FS1
    Clear-ADAccountExpiration anna
    Disable-ADAccount anna
    Disable-ScheduledTask cleanup -CimSession WEB1
    Enable-ADAccount anna
    Enable-ScheduledTask cleanup -CimSession WEB1
    Get-Acl \\\\FS1\\Sales
    Get-ADComputer -Filter *
    Get-ADDefaultDomainPasswordPolicy
    Get-ADGroupMember "Domain Admins"
    Get-ADObject -Filter 'SamAccountName -eq "anna"' -IncludeDeletedObjects
    Get-ADUser anna -Properties *
    Get-ChildItem D:\\
    Get-Command *DHCP*
    Get-DhcpServerInDC
    Get-DhcpServerv4OptionValue -ScopeId 10.0.0.0
    Get-DhcpServerv4Scope
    Get-DhcpServerv4ScopeStatistics
    Get-DnsServerForwarder
    Get-DnsServerResourceRecord -ZoneName corp.internal
    Get-GPInheritance -Target "OU=Sales,DC=corp,DC=internal"
    Get-GPO -All
    Get-GPPermission "Drive Sales" -All
    Get-Help Unlock-ADAccount -Examples
    Get-NetFirewallProfile -CimSession FS1
    Get-PartitionSupportedSize -DriveLetter D -CimSession SQL1
    Get-Printer -ComputerName FS1
    Get-PrintJob PR-1 -ComputerName FS1
    Get-Process -ComputerName PC-01
    Get-ScheduledTask -CimSession WEB1
    Get-Service -ComputerName FS1
    Get-SmbServerConfiguration -CimSession FS1
    Get-SmbShare -CimSession FS1
    Get-SmbShareAccess Sales -CimSession FS1
    Get-VM -ComputerName HV1,HV2
    Get-VMNetworkAdapterVlan -ComputerName HV1
    Get-VMSnapshot * -ComputerName HV2
    Get-Volume -CimSession FS1
    Get-WinEvent -ComputerName DC1 -LogName System,Security
    gpresult /s PC-01 /user anna /r
    Grant-SmbShareAccess Sales -AccountName Everyone -AccessRight Change -Force -CimSession FS1
    icacls D:\\Sales /grant "Sales:(OI)(CI)M"
    Import-Csv C:\\HR\\new.csv
    Invoke-Command FS1 { Start-Service Spooler }
    Measure-Object Length -Sum
    Move-ADDirectoryServerOperationMasterRole DC2 -OperationMasterRole 0,1,2,3,4 -Force
    Move-ADObject -TargetPath "OU=Sales,DC=corp,DC=internal"
    net user anna /domain
    netdom query fsmo
    New-ADUser
    New-GPLink -Name "Drive Sales" -Target "OU=Sales,DC=corp,DC=internal"
    New-NetFirewallRule -DisplayName HTTPS -Direction Inbound -Protocol TCP -LocalPort 443 -Action Allow -CimSession WEB1
    New-SmbShare -Name Sales -Path D:\\Sales -ChangeAccess Everyone -CimSession FS1
    nslookup fs1
    ping FS1
    Remove-ADGroupMember "Domain Admins" paul
    Remove-DnsServerResourceRecord -ZoneName corp.internal -RRType A -Name fs1 -Force
    Remove-Item D:\\Logs\\* -Recurse
    Remove-PrintJob
    Remove-VMSnapshot
    repadmin /showrepl
    Resize-Partition -DriveLetter D -Size 600GB -CimSession SQL1
    Resolve-DnsName fs1
    Restart-Computer FS1
    Restart-Service Spooler
    Restore-ADObject
    Search-ADAccount -LockedOut
    Set-ADAccountPassword anna -Reset
    Set-ADComputer PC-01 -Enabled $true
    Set-ADUser anna -ChangePasswordAtLogon $true
    Set-DhcpServerv4OptionValue -ScopeId 10.0.0.0 -Router 10.0.0.1
    Set-DhcpServerv4Scope -ScopeId 10.0.0.0 -StartRange 10.0.0.100 -EndRange 10.0.0.199
    Set-DnsServerForwarder -IPAddress 9.9.9.9
    Set-GPPermission "Drive Sales" -TargetName "Authenticated Users" -TargetType Group -PermissionLevel GpoApply
    Set-NetFirewallProfile -All -Enabled True -CimSession FS1
    Set-Printer PR-1 -PortName IP_10.0.0.70 -ComputerName FS1
    Set-Service Spooler -StartupType Automatic
    Set-SmbServerConfiguration -EnableSMB1Protocol $false -Force -CimSession FS1
    Set-VMMemory SQL1 -StartupBytes 32GB -ComputerName HV1
    Set-VMNetworkAdapterVlan SQL1 -Access -VlanId 10 -ComputerName HV1
    Start-Service Spooler
    Start-VM WEB1 -ComputerName HV1
    Stop-Process -Name PdfHelper
    Stop-Service Spooler
    Stop-VM WEB1 -ComputerName HV1
    Test-ComputerSecureChannel -Repair
    Test-Connection FS1
    Test-NetConnection WEB1 -Port 443
    Unlock-ADAccount anna
    Unregister-ScheduledTask updater -CimSession FS1
    w32tm /query /source`.trim().split('\n').map(l => [l.trim().split(' ')[0], l.trim()]));
  /* These run on the computer itself or get something from the command before them */
  const WRAP = { 'Get-ChildItem': c => on('FS1', c), icacls: c => on('FS1', c), 'Measure-Object': c => on('FS1', 'Get-ChildItem D:\\ -Recurse | ' + c), 'Remove-Item': c => on('FS1', c), 'Restart-Service': c => on('FS1', c), 'Set-Service': c => on('FS1', c), 'Start-Service': c => on('FS1', c), 'Stop-Service': c => on('FS1', c), 'Stop-Process': c => on('PC-01', c), 'Test-ComputerSecureChannel': c => on('PC-01', c), 'Move-ADObject': c => 'Get-ADUser anna | ' + c, 'New-ADUser': c => 'Import-Csv C:\\HR\\new.csv | ' + c, 'Remove-PrintJob': c => 'Get-PrintJob PR-1 -ComputerName FS1 | ' + c, 'Remove-VMSnapshot': c => 'Get-VMSnapshot TEST1 -ComputerName HV2 | ' + c, 'Restore-ADObject': c => `Get-ADObject -Filter 'SamAccountName -eq "anna"' -IncludeDeletedObjects | ` + c };
  const NAMES = Object.keys(CAT), example = n => WRAP[n] ? WRAP[n](CAT[n]) : CAT[n], find = n => NAMES.find(x => x.toLowerCase() === String(n).toLowerCase());
  /* More options than the example shows */
  const MORE = { 'Search-ADAccount': '-AccountDisabled -AccountExpired -AccountInactive -PasswordNeverExpires -TimeSpan', 'Get-ADUser': '-Filter', 'Set-ADUser': '-PasswordNeverExpires', 'Set-DhcpServerv4OptionValue': '-DnsServer', 'Set-Printer': '-DriverName', 'New-SmbShare': '-ReadAccess -FullAccess', 'Set-NetFirewallProfile': '-Profile', 'Get-ADObject': '', 'Set-ADAccountPassword': '-Identity' };
  const options = n => [...new Set([...(CAT[n] + ' ' + (MORE[n] || '')).matchAll(/\s(-[A-Za-z][A-Za-z0-9]+)/g)].map(m => m[1]).filter(o => o !== '-eq'))];
  /* The Tab key: completes the name of a command or an option. Returns the new line, or nothing. Pressed again, it offers the next one */
  let last = null;
  function complete(line) {
    const again = last && last.line === line, from = again ? last.from : line, m = /^(.*?)([A-Za-z-][A-Za-z0-9-]*)$/s.exec(from); if (!m) return null; const [, head, word] = m;
    const start = /(^|[|{(;]\s*)$/.test(head), name = (head.split(/[|{]/).pop().trim().split(/\s+/) || [''])[0], cmd = find(name), list = start ? NAMES.filter(n => n.toLowerCase().startsWith(word.toLowerCase())) : word[0] === '-' && cmd ? options(cmd).filter(o => o.toLowerCase().startsWith(word.toLowerCase())) : [];
    if (!list.length || (!again && list.length === 1 && list[0] === word)) { last = null; return null; }
    const i = again ? (last.i + 1) % list.length : list[0] === word ? 1 : 0, next = head + list[i]; if (next === line) return null; last = { line: next, from, i }; return next;
  }

  const Cmds = { PS, LX, CAT, NAMES, lines, look, medal, counts, example, find, options, complete };
  if (node) module.exports = Cmds; else root.Cmds = Cmds;
})(typeof globalThis !== 'undefined' ? globalThis : this);

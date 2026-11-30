<#
.SYNOPSIS
    Runs common network checks and saves the results to one text report.

.DESCRIPTION
    Collects the information you usually need when "the internet doesn't work":
    adapters and IP configuration, default gateway, DNS servers, DNS resolution,
    ping, TCP port tests, proxy settings and (optionally) a traceroute.

    The script only reads settings and sends test traffic. It changes nothing
    on the computer and does not need administrator rights.

    Source: https://gatewardops.com

.PARAMETER Targets
    Host names to test. Default: one.one.one.one, www.google.com, www.microsoft.com

.PARAMETER Ports
    TCP ports to test on each target. Default: 443

.PARAMETER OutputPath
    Where to save the report. Default: a timestamped file in your Documents folder.

.PARAMETER Traceroute
    Also run a traceroute to the first target. This can take a minute or two.

.EXAMPLE
    .\network-diagnostics.ps1

.EXAMPLE
    .\network-diagnostics.ps1 -Targets intranet.example.local, www.example.com -Ports 80,443 -Traceroute

.NOTES
    Requires Windows 8.1 / Server 2012 R2 or newer, Windows PowerShell 5.1 or PowerShell 7.
    If scripts are blocked, run it once with:
        powershell -ExecutionPolicy Bypass -File .\network-diagnostics.ps1
#>

[CmdletBinding()]
param(
    [string[]] $Targets = @('one.one.one.one', 'www.google.com', 'www.microsoft.com'),
    [int[]]    $Ports = @(443),
    [string]   $OutputPath = (Join-Path ([Environment]::GetFolderPath('MyDocuments')) ("network-report_{0:yyyy-MM-dd_HHmmss}.txt" -f (Get-Date))),
    [switch]   $Traceroute
)

$ErrorActionPreference = 'Continue'
$ProgressPreference    = 'SilentlyContinue'   # hides the progress bars of Test-NetConnection
$report  = New-Object System.Collections.Generic.List[string]
$summary = New-Object System.Collections.Generic.List[string]

function Add-Section([string] $Title) {
    $report.Add('')
    $report.Add('=' * 70)
    $report.Add(" $Title")
    $report.Add('=' * 70)
    Write-Host "-> $Title" -ForegroundColor Cyan
}

function Add-Text($Value) {
    if ($null -eq $Value) { return }
    ($Value | Out-String -Width 200).TrimEnd() -split "`r?`n" | ForEach-Object { $report.Add($_) }
}

function Add-Result([string] $Check, [bool] $Passed, [string] $Detail) {
    $status = if ($Passed) { 'PASS' } else { 'FAIL' }
    $line = '{0,-4}  {1,-40} {2}' -f $status, $Check, $Detail
    $summary.Add($line)
    $report.Add($line)
    $colour = if ($Passed) { 'Green' } else { 'Yellow' }
    Write-Host "   $line" -ForegroundColor $colour
}

function Get-PingReplies([string] $Target, [int] $Count) {
    # Windows PowerShell 5.1 returns only replies; PowerShell 7 also returns
    # failed attempts with Status = TimedOut, so keep successful ones only.
    $r = Test-Connection -ComputerName $Target -Count $Count -ErrorAction SilentlyContinue
    @($r | Where-Object { -not $_.PSObject.Properties['Status'] -or "$($_.Status)" -eq 'Success' })
}

# ---------------------------------------------------------------------------
Add-Section 'System'
$os = Get-CimInstance Win32_OperatingSystem -ErrorAction SilentlyContinue
Add-Text ([pscustomobject]@{
    'Report time'        = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss zzz')
    'Operating system'   = if ($os) { "$($os.Caption) ($($os.Version))" } else { 'unknown' }
    'PowerShell'         = $PSVersionTable.PSVersion.ToString()
    'Last boot'          = if ($os) { $os.LastBootUpTime } else { 'unknown' }
} | Format-List)

# ---------------------------------------------------------------------------
Add-Section 'Network adapters'
$adapters = Get-NetAdapter -ErrorAction SilentlyContinue | Sort-Object Status, Name
Add-Text ($adapters | Format-Table Name, InterfaceDescription, Status, LinkSpeed, MacAddress -AutoSize)
$up = @($adapters | Where-Object Status -eq 'Up')
Add-Result 'At least one adapter is up' ($up.Count -gt 0) ("{0} up" -f $up.Count)

# ---------------------------------------------------------------------------
Add-Section 'IP configuration'
$configs = @(Get-NetIPConfiguration -ErrorAction SilentlyContinue | Where-Object { $_.NetAdapter.Status -eq 'Up' })
foreach ($c in $configs) {
    Add-Text ([pscustomobject]@{
        'Interface'       = $c.InterfaceAlias
        'IPv4 address'    = ($c.IPv4Address | ForEach-Object { "$($_.IPAddress)/$($_.PrefixLength)" }) -join ', '
        'IPv6 address'    = ($c.IPv6Address | ForEach-Object { $_.IPAddress }) -join ', '
        'Default gateway' = ($c.IPv4DefaultGateway | ForEach-Object { $_.NextHop }) -join ', '
        'DNS servers'     = ($c.DNSServer | Where-Object AddressFamily -eq 2 | ForEach-Object { $_.ServerAddresses }) -join ', '
        'DHCP'            = (Get-NetIPInterface -InterfaceIndex $c.InterfaceIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue).Dhcp
    } | Format-List)
}

$apipa = @($configs | Where-Object { $_.IPv4Address.IPAddress -like '169.254.*' } | ForEach-Object { $_.InterfaceAlias })
$working = @($configs | Where-Object { $_.IPv4DefaultGateway -and -not ($_.IPv4Address.IPAddress -like '169.254.*') })
Add-Result 'Working IPv4 address with a gateway' ($working.Count -gt 0) $(if ($apipa) { "169.254.x.x on: $($apipa -join ', ')" } else { '' })

# ---------------------------------------------------------------------------
Add-Section 'Default gateway'
$gateways = @($configs.IPv4DefaultGateway | ForEach-Object { $_.NextHop } | Where-Object { $_ } | Select-Object -Unique)
if ($gateways.Count -eq 0) {
    Add-Result 'Default gateway configured' $false 'none found'
}
foreach ($gw in $gateways) {
    $ping = Get-PingReplies $gw 4
    $ok = $ping.Count -gt 0
    $avg = if ($ok) { [math]::Round(($ping | ForEach-Object { if ($_.PSObject.Properties['ResponseTime']) { $_.ResponseTime } else { $_.Latency } } | Measure-Object -Average).Average, 1) } else { $null }
    Add-Result "Ping gateway $gw" $ok $(if ($ok) { "$($ping.Count)/4 replies, avg $avg ms" } else { 'no reply (some routers ignore ping)' })
}

# ---------------------------------------------------------------------------
Add-Section 'DNS resolution'
foreach ($t in $Targets) {
    try {
        $r = Resolve-DnsName -Name $t -ErrorAction Stop -DnsOnly |
             Where-Object { $_.Type -in 'A', 'AAAA' } | Select-Object -ExpandProperty IPAddress
        Add-Result "Resolve $t" ($r.Count -gt 0) (($r | Select-Object -First 3) -join ', ')
    } catch {
        Add-Result "Resolve $t" $false $_.Exception.Message
    }
}

# Compare with a public resolver to tell a local DNS problem from a real outage.
try {
    $pub = Resolve-DnsName -Name $Targets[0] -Server 1.1.1.1 -DnsOnly -ErrorAction Stop | Where-Object Type -eq 'A'
    Add-Result "Resolve $($Targets[0]) via 1.1.1.1" ($null -ne $pub) (($pub.IPAddress | Select-Object -First 2) -join ', ')
} catch {
    Add-Result "Resolve $($Targets[0]) via 1.1.1.1" $false 'public DNS not reachable (may be blocked by a firewall)'
}

# ---------------------------------------------------------------------------
Add-Section 'Ping and TCP ports'
foreach ($t in $Targets) {
    $ping = Get-PingReplies $t 2
    Add-Result "Ping $t" ($ping.Count -gt 0) $(if ($ping.Count -eq 0) { 'no reply (ICMP is often blocked)' } else { '' })
    foreach ($p in $Ports) {
        $tcp = Test-NetConnection -ComputerName $t -Port $p -WarningAction SilentlyContinue
        Add-Result "TCP $t`:$p" ([bool]$tcp.TcpTestSucceeded) $(if ($tcp.RemoteAddress) { "$($tcp.RemoteAddress)" } else { '' })
    }
}

# ---------------------------------------------------------------------------
Add-Section 'Proxy settings'
Add-Text (& netsh.exe winhttp show proxy 2>&1)
$ie = Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings' -ErrorAction SilentlyContinue
if ($ie) {
    Add-Text ([pscustomobject]@{
        'User proxy enabled' = [bool]$ie.ProxyEnable
        'User proxy server'  = $ie.ProxyServer
        'Auto-config script' = $ie.AutoConfigURL
    } | Format-List)
}

# ---------------------------------------------------------------------------
if ($Traceroute) {
    Add-Section "Traceroute to $($Targets[0])"
    Add-Text (& tracert.exe -d -w 1000 -h 20 $Targets[0] 2>&1)
}

# ---------------------------------------------------------------------------
$failed = @($summary | Where-Object { $_ -like 'FAIL*' }).Count
$header = @(
    'Network diagnostics report'
    "Computer time: $((Get-Date).ToString('yyyy-MM-dd HH:mm:ss'))"
    "Checks: $($summary.Count), failed: $failed"
    ''
    'SUMMARY'
) + $summary

# The report lists IP and MAC addresses. Check it before you share it.
($header + $report) | Set-Content -Path $OutputPath -Encoding UTF8

Write-Host ''
Write-Host ("{0} checks, {1} failed." -f $summary.Count, $failed) -ForegroundColor $(if ($failed) { 'Yellow' } else { 'Green' })
Write-Host "Report saved to $OutputPath"
Write-Host 'The report contains IP and MAC addresses. Review it before sharing.'

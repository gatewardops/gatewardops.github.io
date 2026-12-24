<#
.SYNOPSIS
    Writes the state of a Windows PC into one readable text file.

.DESCRIPTION
    Collects what you or your IT support usually ask for first: hardware, disk
    space and disk health, battery, Windows updates, security settings, devices
    with problems, recent errors and crashes, and what starts with Windows.
    A summary at the top shows what looks fine (OK) and what needs a look (CHECK).

    The script only reads. It changes nothing on the computer, sends nothing and
    does not need administrator rights. Run as administrator, it also shows the
    wear and temperature of the disks.

    Serial numbers and product keys are left out. Your user name and the name of
    the PC are replaced, so the report can be passed on. Read it through first.

    Source: https://gatewardops.com

.PARAMETER Days
    How many days of errors and crashes to include. Default: 7

.PARAMETER OutputPath
    Where to save the report. Default: a timestamped file in your Documents folder.

.PARAMETER CheckUpdates
    Also ask Windows Update which updates are missing. This can take a few minutes.

.EXAMPLE
    .\pc-report.ps1

.EXAMPLE
    .\pc-report.ps1 -Days 30 -CheckUpdates

.NOTES
    Requires Windows 10 / Server 2016 or newer, Windows PowerShell 5.1 or PowerShell 7.
    If scripts are blocked, run it once with:
        powershell -ExecutionPolicy Bypass -File .\pc-report.ps1
#>

[CmdletBinding()]
param(
    [ValidateRange(1, 365)]
    [int]    $Days = 7,
    [string] $OutputPath = (Join-Path ([Environment]::GetFolderPath('MyDocuments')) ("pc-report_{0:yyyy-MM-dd_HHmmss}.txt" -f (Get-Date))),
    [switch] $CheckUpdates
)

$ErrorActionPreference = 'SilentlyContinue'   # a value that can't be read is left out
$ProgressPreference    = 'SilentlyContinue'
$report  = New-Object System.Collections.Generic.List[string]
$summary = New-Object System.Collections.Generic.List[string]
$since   = (Get-Date).AddDays(-$Days)
$admin   = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

function Add-Section([string] $Title) {
    $report.Add('')
    $report.Add('=' * 70)
    $report.Add(" $Title")
    $report.Add('=' * 70)
    Write-Host "-> $Title" -ForegroundColor Cyan
}

function Add-Text($Value) {
    if ($null -eq $Value) { return }
    ($Value | Out-String -Width 200).Trim("`r", "`n") -split "`r?`n" | ForEach-Object { $report.Add($_.TrimEnd()) }
}

function Add-Result([string] $Check, [bool] $Fine, [string] $Detail) {
    $line = '{0,-5}  {1,-36} {2}' -f $(if ($Fine) { 'OK' } else { 'CHECK' }), $Check, $Detail
    $summary.Add($line)
    Write-Host "   $line" -ForegroundColor $(if ($Fine) { 'Green' } else { 'Yellow' })
}

function Format-Size([double] $Bytes) {
    if ($Bytes -ge 1TB) { '{0:N1} TB' -f ($Bytes / 1TB) } elseif ($Bytes -ge 1GB) { '{0:N0} GB' -f ($Bytes / 1GB) } else { '{0:N0} MB' -f ($Bytes / 1MB) }
}

function Format-Date($Date) {
    if ($Date) { ([datetime] $Date).ToString('yyyy-MM-dd HH:mm') } else { 'unknown' }
}

function Get-FirstLine([string] $Text, [int] $Length = 150) {
    $lines = @($Text -split "`r?`n" | Where-Object { $_.Trim() })
    $line = "$($lines[0])".Trim() -replace '\s+', ' '
    if ($line -like '*:' -and $lines.Count -gt 1) { $line += ' ' + $lines[1].Trim() }   # "... stopped with this error:"
    if ($line.Length -gt $Length) { $line.Substring(0, $Length - 3) + '...' } else { $line }
}

# ---------------------------------------------------------------------------
Add-Section 'Computer'
$os    = Get-CimInstance Win32_OperatingSystem
$pc    = Get-CimInstance Win32_ComputerSystem
$bios  = Get-CimInstance Win32_BIOS
$board = Get-CimInstance Win32_BaseBoard
$build = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'
$up    = (Get-Date) - $os.LastBootUpTime
Add-Text ([pscustomobject]@{
    'Report time'  = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss zzz')
    'PC'           = "$($pc.Manufacturer) $($pc.Model)"
    'Mainboard'    = "$($board.Manufacturer) $($board.Product)"
    'Firmware'     = "$($bios.SMBIOSBIOSVersion), $(if ($bios.ReleaseDate) { $bios.ReleaseDate.ToString('yyyy-MM-dd') })"
    'Processor'    = (Get-CimInstance Win32_Processor | ForEach-Object { "$($_.Name.Trim()) ($($_.NumberOfCores) cores)" }) -join ', '
    'Memory'       = "$(Format-Size $pc.TotalPhysicalMemory) usable, $(Format-Size ($os.FreePhysicalMemory * 1KB)) free"
    'Graphics'     = (Get-CimInstance Win32_VideoController | ForEach-Object { "$($_.Name) (driver $($_.DriverVersion))" }) -join ', '
    'Windows'      = "$($os.Caption) $($build.DisplayVersion), build $($build.CurrentBuild).$($build.UBR), $($os.OSArchitecture)"
    'Installed on' = Format-Date $os.InstallDate
    'Last start'   = "$(Format-Date $os.LastBootUpTime) ($([int] [math]::Floor($up.TotalDays)) days ago)"
    'Run as'       = if ($admin) { 'administrator' } else { 'normal user' }
} | Format-List)
Add-Result 'Last restart' ($up.TotalDays -lt 14) ("{0} days ago" -f [int] [math]::Floor($up.TotalDays))

$modules = Get-CimInstance Win32_PhysicalMemory
Add-Text ''
Add-Text ($modules | Format-Table @{ n = 'Memory slot'; e = { $_.DeviceLocator } }, @{ n = 'Size'; e = { Format-Size $_.Capacity } }, @{ n = 'MHz'; e = { $_.ConfiguredClockSpeed } }, @{ n = 'Maker'; e = { "$($_.Manufacturer)".Trim() } } -AutoSize)

# ---------------------------------------------------------------------------
Add-Section 'Disk space'
$volumes = @(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType = 3' | Where-Object Size)
Add-Text ($volumes | Format-Table @{ n = 'Drive'; e = { $_.DeviceID } }, @{ n = 'Name'; e = { $_.VolumeName } }, @{ n = 'Type'; e = { $_.FileSystem } }, @{ n = 'Size'; e = { Format-Size $_.Size }; a = 'Right' }, @{ n = 'Free'; e = { Format-Size $_.FreeSpace }; a = 'Right' }, @{ n = 'Free %'; e = { [int] ($_.FreeSpace / $_.Size * 100) } } -AutoSize)
foreach ($v in $volumes) {
    Add-Result "Free space on $($v.DeviceID)" ($v.FreeSpace / $v.Size -ge 0.1 -or $v.FreeSpace -ge 100GB) ("{0} of {1} free" -f (Format-Size $v.FreeSpace), (Format-Size $v.Size))
}

# ---------------------------------------------------------------------------
Add-Section 'Disk health'
$disks = @(Get-PhysicalDisk | Sort-Object DeviceId)
Add-Text ($disks | ForEach-Object {
    $c = if ($admin) { $_ | Get-StorageReliabilityCounter }
    [pscustomobject]@{
        Disk = $_.FriendlyName; Type = "$($_.MediaType)"; Connection = "$($_.BusType)"; Size = Format-Size $_.Size; Health = "$($_.HealthStatus)"
        'Wear %' = $c.Wear; 'Temp C' = $c.Temperature; 'Read errors' = $c.ReadErrorsUncorrected
    }
} | Format-Table -AutoSize)
if (-not $admin) { Add-Text ''; Add-Text 'Wear and temperature are only shown when the script runs as administrator.' }
foreach ($d in $disks) { Add-Result "Disk $($d.FriendlyName)" ("$($d.HealthStatus)" -in 'Healthy', '0') "$($d.HealthStatus)" }

# ---------------------------------------------------------------------------
$battery = @(Get-CimInstance Win32_Battery)
if ($battery) {
    Add-Section 'Battery'
    $full   = (Get-CimInstance -Namespace root/wmi -ClassName BatteryFullChargedCapacity | Measure-Object FullChargedCapacity -Sum).Sum
    $design = (Get-CimInstance -Namespace root/wmi -ClassName BatteryStaticData | Measure-Object DesignedCapacity -Sum).Sum
    Add-Text ([pscustomobject]@{
        'Charge'            = "$($battery[0].EstimatedChargeRemaining) %"
        'Capacity when new' = if ($design) { "$design mWh" } else { 'not reported (try: powercfg /batteryreport)' }
        'Capacity now'      = if ($full) { "$full mWh" } else { 'not reported' }
    } | Format-List)
    if ($full -and $design) { Add-Result 'Battery' ($full / $design -ge 0.6) ("{0} % of its capacity when new" -f [int] ($full / $design * 100)) }
}

# ---------------------------------------------------------------------------
Add-Section 'Windows updates'
$last   = (New-Object -ComObject Microsoft.Update.AutoUpdate).Results.LastInstallationSuccessDate
$fixes  = @(Get-HotFix | Where-Object InstalledOn | Sort-Object InstalledOn -Descending)
$newest = @(@($last, $fixes[0].InstalledOn) | Where-Object { $_ -and ([datetime] $_).Year -gt 2000 } | Sort-Object -Descending)[0]
Add-Text ($fixes | Select-Object -First 10 | Format-Table @{ n = 'Installed'; e = { $_.InstalledOn.ToString('yyyy-MM-dd') } }, @{ n = 'Update'; e = { $_.HotFixID } }, @{ n = 'Kind'; e = { $_.Description } } -AutoSize)
if ($newest) { Add-Result 'Last Windows update' (((Get-Date) - [datetime] $newest).TotalDays -le 40) ([datetime] $newest).ToString('yyyy-MM-dd') }
$waiting = (Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired') -or (Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Component Based Servicing\RebootPending')
Add-Result 'Restart needed for updates' (-not $waiting) $(if ($waiting) { 'yes' } else { 'no' })
if ($CheckUpdates) {
    Write-Host '   Asking Windows Update, please wait...'
    try {
        $missing = @((New-Object -ComObject Microsoft.Update.Session).CreateUpdateSearcher().Search('IsInstalled=0 and IsHidden=0').Updates)
        if ($missing) { Add-Text 'Missing updates:'; $missing | ForEach-Object { Add-Text "  $($_.Title)" } }
        Add-Result 'Missing updates' ($missing.Count -eq 0) $(if ($missing) { "$($missing.Count)" } else { 'none' })
    } catch { Add-Text "Windows Update could not be asked: $(Get-FirstLine $_.Exception.Message)" }
}

# ---------------------------------------------------------------------------
Add-Section 'Security'
$antivirus = @(Get-CimInstance -Namespace root/SecurityCenter2 -ClassName AntiVirusProduct)
$defender  = Get-MpComputerStatus
$firewall  = @(Get-NetFirewallProfile -PolicyStore ActiveStore)
$secure    = (Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\SecureBoot\State').UEFISecureBootEnabled
$locked    = (New-Object -ComObject Shell.Application).NameSpace($env:SystemDrive).Self.ExtendedProperty('System.Volume.BitLockerProtection')
Add-Text ([pscustomobject]@{
    'Virus protection'     = if ($antivirus) { ($antivirus.displayName | Select-Object -Unique) -join ', ' } else { 'not reported' }
    'Defender real time'   = if ($null -ne $defender) { if ($defender.RealTimeProtectionEnabled) { 'on' } else { 'off' } } else { 'not reported' }
    'Defender virus lists' = if ($defender.AntivirusSignatureLastUpdated) { Format-Date $defender.AntivirusSignatureLastUpdated } else { 'not reported' }
    'Firewall'             = if ($firewall) { ($firewall | ForEach-Object { "$($_.Name) $(if ("$($_.Enabled)" -eq 'True') { 'on' } else { 'off' })" }) -join ', ' } else { 'not reported' }
    'Secure Boot'          = switch ($secure) { 1 { 'on' } 0 { 'off' } default { 'not reported' } }
    "Encryption of $env:SystemDrive" = switch ($locked) { { $_ -in 1, 3, 5 } { 'on'; break } { $_ -in 2, 4 } { 'off'; break } default { 'unclear (as administrator: manage-bde -status)' } }
} | Format-List)
if ($null -ne $defender) {
    # Defender switches itself off when another virus scanner is installed
    $other = @($antivirus | Where-Object { $_.displayName -notmatch 'Defender' })
    Add-Result 'Virus protection' ($defender.RealTimeProtectionEnabled -or $other.Count -gt 0) $(if ($defender.RealTimeProtectionEnabled) { 'Microsoft Defender' } elseif ($other) { ($other.displayName | Select-Object -Unique) -join ', ' } else { 'off' })
}
$open = @($firewall | Where-Object { "$($_.Enabled)" -ne 'True' })
if ($firewall) { Add-Result 'Firewall' ($open.Count -eq 0) $(if ($open) { "off for: $($open.Name -join ', ')" } else { 'on' }) }

# ---------------------------------------------------------------------------
Add-Section 'Devices with problems'
# 22 = switched off on purpose, 45 = not plugged in at the moment
$devices = @(Get-CimInstance Win32_PnPEntity -Filter 'ConfigManagerErrorCode <> 0' | Where-Object { $_.ConfigManagerErrorCode -notin 22, 45 })
if ($devices) { Add-Text ($devices | Format-Table @{ n = 'Code'; e = { $_.ConfigManagerErrorCode } }, @{ n = 'Device'; e = { if ($_.Name) { $_.Name } else { 'unknown device' } } } -AutoSize) } else { Add-Text 'None.' }
Add-Result 'Devices' ($devices.Count -eq 0) $(if ($devices) { "$($devices.Count) with problems" } else { 'all work' })

# ---------------------------------------------------------------------------
Add-Section "Crashes in the last $Days days"
$blue  = @(Get-WinEvent -FilterHashtable @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-WER-SystemErrorReporting'; Id = 1001; StartTime = $since })
$power = @(Get-WinEvent -FilterHashtable @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-Kernel-Power'; Id = 41; StartTime = $since })
$blue  | ForEach-Object { Add-Text "$(Format-Date $_.TimeCreated)  Blue screen: $(Get-FirstLine $_.Message)" }
$power | ForEach-Object { Add-Text "$(Format-Date $_.TimeCreated)  Windows was not shut down properly (crash, power cut or power button)" }
# The first value of these events is the name of the program, in every language
$apps  = @(Get-WinEvent -FilterHashtable @{ LogName = 'Application'; ProviderName = 'Application Error', 'Application Hang'; Id = 1000, 1002; StartTime = $since })
if ($apps) {
    Add-Text ($apps | Group-Object { "$($_.Properties[0].Value)" } | Sort-Object Count -Descending | Select-Object -First 15 |
        Format-Table Count, @{ n = 'Program'; e = { $_.Name } }, @{ n = 'Last time'; e = { Format-Date $_.Group[0].TimeCreated } } -AutoSize)
}
if (-not ($blue -or $power -or $apps)) { Add-Text 'None.' }
Add-Result 'Windows crashes' ($blue.Count + $power.Count -eq 0) $(if ($blue -or $power) { "$($blue.Count) blue screens, $($power.Count) sudden stops" } else { 'none' })
Add-Result 'Program crashes' ($apps.Count -eq 0) $(if ($apps) { "$($apps.Count)" } else { 'none' })

# ---------------------------------------------------------------------------
Add-Section "Errors in the system log, last $Days days"
$errors = @(Get-WinEvent -FilterHashtable @{ LogName = 'System'; Level = 1, 2; StartTime = $since })
if ($errors) {
    foreach ($g in ($errors | Group-Object ProviderName, Id | Sort-Object Count -Descending | Select-Object -First 20)) {
        $e = $g.Group[0]
        Add-Text ("{0,4} x  {1} (ID {2}), last {3}" -f $g.Count, $e.ProviderName, $e.Id, (Format-Date $e.TimeCreated))
        $message = Get-FirstLine $e.Message
        if ($message) { Add-Text "        $message" }
    }
    Add-Text ''
    Add-Text 'A few errors are normal on every PC. Look for those that appear often or at the time of the problem.'
} else { Add-Text 'None.' }

# ---------------------------------------------------------------------------
Add-Section 'Programs'
Add-Text 'Most memory right now:'
Add-Text (Get-Process | Group-Object ProcessName | ForEach-Object { [pscustomobject]@{ Program = $_.Name; Bytes = ($_.Group | Measure-Object WorkingSet64 -Sum).Sum } } |
    Sort-Object Bytes -Descending | Select-Object -First 8 | Format-Table Program, @{ n = 'Memory'; e = { Format-Size $_.Bytes }; a = 'Right' } -AutoSize)
Add-Text ''
Add-Text 'Starts with Windows:'
Add-Text (Get-CimInstance Win32_StartupCommand | Sort-Object Name -Unique | ForEach-Object { "  $($_.Name)" })

# ---------------------------------------------------------------------------
$checks = @($summary | Where-Object { $_ -like 'CHECK*' }).Count
$head = @('PC report', "Made with pc-report.ps1 from https://gatewardops.com", '', "SUMMARY: $(if ($checks) { "$checks to look at" } else { 'everything looks fine' })", '') + $summary
$text = ($head + $report) -join "`r`n"
$text = [regex]::Replace($text, '(\\Users\\)' + [regex]::Escape($env:USERNAME) + '(?![\w-])', '$1<user>', 'IgnoreCase')
# Elsewhere, names of three letters or fewer stay, because they could be ordinary words
foreach ($name in @($env:USERNAME, $env:COMPUTERNAME)) {
    if ($name -and $name.Length -gt 3) { $text = [regex]::Replace($text, '(?<![\w-])' + [regex]::Escape($name) + '(?![\w-])', $(if ($name -eq $env:USERNAME) { '<user>' } else { '<pc>' }), 'IgnoreCase') }
}

try {
    [IO.File]::WriteAllText($ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputPath), $text + "`r`n", (New-Object Text.UTF8Encoding $true))
    Write-Host ''
    Write-Host "Report saved to: $OutputPath" -ForegroundColor Green
} catch {
    Write-Host "The report could not be saved: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

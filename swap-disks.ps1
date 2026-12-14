# swap-disks.ps1 — swap Wings of Fury side A/B in drive 1 (s6d1) via KEGS F4 menu
$wd = 'C:\Users\heckm\Downloads\retrogames\wings-of-fury'
$gs = Join-Path $wd 'gsplus'
Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices;
public class W32S { [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); }
'@
Add-Type -AssemblyName System.Windows.Forms

$p = Get-Process -Name gsplus -ErrorAction SilentlyContinue
if (-not $p) { Write-Host 'GSplus is not running.'; exit 1 }
[W32S]::SetForegroundWindow($p.MainWindowHandle) | Out-Null
Start-Sleep -Milliseconds 400

# which disk is currently in s6d1?
$cfg = Join-Path $gs 'config.kegs'
$s6d1 = ((Get-Content $cfg) | Select-String '^s6d1' | Select-Object -First 1).ToString()
$isDisk1 = $s6d1 -match 'wingsoffury1'
$target = if ($isDisk1) { 'wingsoffury2.dsk (Side B)' } else { 'wingsoffury1.dsk (Side A)' }

# F4 -> Disk Configuration -> s6d1 (3 downs) -> file selector -> other disk -> mount -> exit
$nav = if ($isDisk1) { '{DOWN}' } else { '{UP}' }
$keys = '{F4}{ENTER}{DOWN}{DOWN}{DOWN}{ENTER}' + $nav + '{ENTER}{F4}'
[System.Windows.Forms.SendKeys]::SendWait($keys)
Write-Host "swapped s6d1 -> $target"

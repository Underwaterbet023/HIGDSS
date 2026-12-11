# HIGDSS Windows Application Registration and Installer
$appName = "HIGDSS"
$appDisplayName = "HIGDSS - Hydrological Decision Support System"
$sourceDir = "C:\1 D drive\Projects\HIGDSS\dist\HIGDSS"
$installDir = Join-Path $env:LOCALAPPDATA "Programs\HIGDSS"
$exePath = Join-Path $installDir "HIGDSS.exe"
$iconPath = Join-Path $installDir "logo.ico"
if (!(Test-Path -Path $iconPath)) {
    $iconPath = Join-Path $installDir "_internal\logo.ico"
}

Write-Host "==============================================================" -ForegroundColor Cyan
Write-Host "           INSTALLING HIGDSS DESKTOP APPLICATION              " -ForegroundColor Cyan
Write-Host "==============================================================" -ForegroundColor Cyan

# 1. Copy Application Files
Write-Host "[1/4] Installing application files to $installDir..." -ForegroundColor Yellow
if (!(Test-Path -Path $installDir)) {
    New-Item -ItemType Directory -Path $installDir -Force | Out-Null
}
Copy-Item -Path ($sourceDir + "\*") -Destination $installDir -Recurse -Force

if (!(Test-Path -Path $iconPath)) {
    Copy-Item -Path "C:\1 D drive\Projects\HIGDSS\logo.ico" -Destination (Join-Path $installDir "logo.ico") -Force
    $iconPath = Join-Path $installDir "logo.ico"
}

# 2. Create Start Menu Shortcut (Indexed by Windows Search)
Write-Host "[2/4] Registering in Windows Start Menu and Search..." -ForegroundColor Yellow
$startMenuPath = [System.Environment]::GetFolderPath('Programs')
$startShortcutPath = Join-Path $startMenuPath ($appName + ".lnk")

$wshShell = New-Object -ComObject WScript.Shell
$shortcut = $wshShell.CreateShortcut($startShortcutPath)
$shortcut.TargetPath = $exePath
$shortcut.WorkingDirectory = $installDir
$shortcut.IconLocation = "$iconPath,0"
$shortcut.Description = $appDisplayName
$shortcut.Save()
Write-Host "  -> Created Start Menu Shortcut: $startShortcutPath" -ForegroundColor Green

# 3. Create Desktop Shortcut
Write-Host "[3/4] Creating Desktop shortcut..." -ForegroundColor Yellow
$desktopPath = [System.Environment]::GetFolderPath('Desktop')
$desktopShortcutPath = Join-Path $desktopPath ($appName + ".lnk")
$desktopShortcut = $wshShell.CreateShortcut($desktopShortcutPath)
$desktopShortcut.TargetPath = $exePath
$desktopShortcut.WorkingDirectory = $installDir
$desktopShortcut.IconLocation = "$iconPath,0"
$desktopShortcut.Description = $appDisplayName
$desktopShortcut.Save()
Write-Host "  -> Created Desktop Shortcut: $desktopShortcutPath" -ForegroundColor Green

# 4. Register in Windows App Paths (for Run dialog and Windows Search)
Write-Host "[4/4] Registering Windows App Path and Shell Integration..." -ForegroundColor Yellow
$appPathReg = "HKCU:\Software\Microsoft\Windows\CurrentVersion\App Paths\HIGDSS.exe"
if (!(Test-Path $appPathReg)) {
    New-Item -Path $appPathReg -Force | Out-Null
}
Set-ItemProperty -Path $appPathReg -Name "(default)" -Value $exePath
Set-ItemProperty -Path $appPathReg -Name "Path" -Value $installDir

Write-Host "==============================================================" -ForegroundColor Green
Write-Host "SUCCESS: HIGDSS is now installed on your laptop!" -ForegroundColor Green
Write-Host "You can now search 'HIGDSS' in your Windows Start Menu to run." -ForegroundColor Green
Write-Host "==============================================================" -ForegroundColor Green

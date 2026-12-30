param(
  [int]$Port = 48673,
  [string]$TaskName = "T3-DSH-Go-Quota",
  [switch]$InstallDshSkill,
  [switch]$Uninstall
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$homeDir = Join-Path $HOME ".t3\dsh-go-quota"

if ($Uninstall) {
  if (Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue) {
    Stop-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue
    Write-Host "Removed scheduled task: $TaskName"
  }
  $conns = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
  foreach ($c in $conns) {
    $proc = Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue
    if ($proc -and $proc.ProcessName -match '^python') {
      Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
      Write-Host "Stopped collector process PID $($proc.Id) on port $Port"
    }
  }
  Write-Host "User data preserved at $homeDir"
  exit 0
}

New-Item -ItemType Directory -Force -Path $homeDir | Out-Null
Copy-Item (Join-Path $root "all_quota_source.py") (Join-Path $homeDir "all_quota_source.py") -Force

$routeFile = Join-Path $homeDir "route"
if (-not (Test-Path $routeFile)) {
  $bytes = New-Object byte[] 36
  [System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
  $token = [Convert]::ToBase64String($bytes).TrimEnd("=").Replace("+", "-").Replace("/", "_")
  Set-Content -LiteralPath $routeFile -Value $token -NoNewline -Encoding ascii
}

if ($InstallDshSkill) {
  $skillTarget = Join-Path $HOME ".dsh\skills\dsh-go-quota"
  New-Item -ItemType Directory -Force -Path (Join-Path $skillTarget "scripts") | Out-Null
  Copy-Item (Join-Path $root "skills\dsh-go-quota\SKILL.md") (Join-Path $skillTarget "SKILL.md") -Force
  Copy-Item (Join-Path $root "skills\dsh-go-quota\scripts\quota.py") (Join-Path $skillTarget "scripts\quota.py") -Force
  Write-Host "Installed DSH skill to $skillTarget"
}

$python = (Get-Command pythonw.exe -ErrorAction SilentlyContinue).Source
if (-not $python) { $python = (Get-Command python.exe -ErrorAction Stop).Source }
$action = "`"$python`" -B `"$homeDir\all_quota_source.py`""
& schtasks.exe /create /tn $TaskName /tr $action /sc ONLOGON /f | Out-Null
& schtasks.exe /run /tn $TaskName | Out-Null

$route = (Get-Content $routeFile -Raw).Trim()
Write-Host ""
Write-Host "Local quota source installed."
Write-Host "URL: http://127.0.0.1:$Port/quota/$route"
Write-Host "Open T3 Code -> Settings -> Usage limit sources -> Add an HTTP quota source,"
Write-Host "label it 'DSH - OpenCode Go' and paste the URL above (leave bearer token empty)."
Write-Host "Status file: $homeDir\status.json"
Write-Host ""
Write-Host "For OpenCode Go quota, set OPENCODE_API_KEY (oc_...) in your user environment,"
Write-Host "or keep DSH credentials in ~/.dsh/.credentials.yaml and pass -InstallDshSkill."

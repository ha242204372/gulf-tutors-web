# Updates the test copy (staging) on this PC to the newest code. The live site keeps running as it is.
#   powershell -ExecutionPolicy Bypass -File scripts\staging.ps1
Set-Location (Split-Path $PSScriptRoot -Parent)
$branch = 'claude/project-thread-q40x2q'
function Stop-Here($text) { Write-Host "STOPPED: $text" -ForegroundColor Red; exit 1 }

if ((git branch --show-current) -ne $branch) { Stop-Here "this folder is not on $branch. Nothing was changed." }
if (-not (Test-Path .env)) { Stop-Here 'there is no .env file here.' }
if (-not (Select-String -Path .env -Pattern '^\s*STAGING_PASSWORD\s*=\s*\S{12,}' -Quiet)) { Stop-Here 'add STAGING_PASSWORD= to .env, at least 12 characters.' }

git pull --ff-only
if ($LASTEXITCODE) { Stop-Here 'git pull did not work. See the message above.' }

# -p keeps the test copy apart from the live site. Never leave it out.
$staging = '-p', 'vizprolms-staging', '-f', 'docker-compose.yml', '-f', 'docker-compose.staging.yml'
docker compose @staging up -d --build
if ($LASTEXITCODE) { Stop-Here 'the test copy did not start. See the message above.' }

foreach ($i in 1..30) {
  try {
    $null = Invoke-WebRequest http://localhost:5174 -UseBasicParsing -TimeoutSec 5
    Write-Host "READY: http://localhost:5174 runs $(git log -1 --format='%h %s')" -ForegroundColor Green
    exit 0
  } catch { Start-Sleep 3 }
}
docker compose @staging logs --tail 30 api
Stop-Here 'the page did not open. The last lines of the log are above.'

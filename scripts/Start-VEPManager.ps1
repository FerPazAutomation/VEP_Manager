#Requires -Version 5.1
<#
.SYNOPSIS
  Levanta Postgres, aplica migraciones y arranca API + web en local.
#>
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host "==> VEP Manager: start" -ForegroundColor Cyan

if (-not (Test-Path (Join-Path $Root ".env"))) {
  Copy-Item (Join-Path $Root ".env.example") (Join-Path $Root ".env")
  Write-Host "Creado .env desde .env.example (sin secretos fiscales)." -ForegroundColor Yellow
}

# Prisma lee .env desde packages/database
Copy-Item (Join-Path $Root ".env") (Join-Path $Root "packages\database\.env") -Force

Write-Host "Levantando PostgreSQL..."
pnpm db:up | Out-Host

$ready = $false
for ($i = 0; $i -lt 30; $i++) {
  try {
    pnpm db:check | Out-Null
    if ($LASTEXITCODE -eq 0) {
      $ready = $true
      break
    }
  } catch {
    # seguir esperando
  }
  Start-Sleep -Seconds 1
}

if (-not $ready) {
  throw "PostgreSQL no aceptó conexiones a tiempo. Revisá Docker Desktop."
}

Write-Host "PostgreSQL OK."
Write-Host "Aplicando migraciones Prisma..."
pnpm db:migrate | Out-Host

$apiLog = Join-Path $Root ".vep-logs\api.log"
$webLog = Join-Path $Root ".vep-logs\web.log"
New-Item -ItemType Directory -Force -Path (Join-Path $Root ".vep-logs") | Out-Null

$pnpmCmd = (Get-Command pnpm).Source

Write-Host "Arrancando API (log: .vep-logs\api.log)..."
$api = Start-Process -FilePath $pnpmCmd -ArgumentList @("dev:api") -WorkingDirectory $Root -RedirectStandardOutput $apiLog -RedirectStandardError $apiLog -PassThru -WindowStyle Hidden

Write-Host "Arrancando web (log: .vep-logs\web.log)..."
$web = Start-Process -FilePath $pnpmCmd -ArgumentList @("dev:web") -WorkingDirectory $Root -RedirectStandardOutput $webLog -RedirectStandardError $webLog -PassThru -WindowStyle Hidden

@{
  apiPid = $api.Id
  webPid = $web.Id
  startedAt = (Get-Date).ToString("o")
} | ConvertTo-Json | Set-Content -Path (Join-Path $Root ".vep-logs\pids.json")

Write-Host ""
Write-Host "Listo." -ForegroundColor Green
Write-Host "  API:  http://127.0.0.1:3001/health"
Write-Host "  Web:  http://localhost:4321/"
Write-Host "Para detener: pnpm stop:local   o   .\scripts\Stop-VEPManager.ps1"

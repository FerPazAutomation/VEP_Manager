#Requires -Version 5.1
<#
.SYNOPSIS
  Actualiza dependencias y aplica migraciones (sin arrancar la UI).
#>
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host "==> VEP Manager: update" -ForegroundColor Cyan

if (-not (Test-Path (Join-Path $Root ".env"))) {
  Copy-Item (Join-Path $Root ".env.example") (Join-Path $Root ".env")
  Write-Host "Creado .env desde .env.example." -ForegroundColor Yellow
}

Copy-Item (Join-Path $Root ".env") (Join-Path $Root "packages\database\.env") -Force

Write-Host "Instalando dependencias (pnpm install)..."
pnpm install | Out-Host

Write-Host "Asegurando PostgreSQL..."
pnpm db:up | Out-Host

for ($i = 0; $i -lt 30; $i++) {
  pnpm db:check | Out-Null
  if ($LASTEXITCODE -eq 0) { break }
  Start-Sleep -Seconds 1
}

Write-Host "Aplicando migraciones..."
pnpm db:migrate | Out-Host

Write-Host "Corriendo tests..."
pnpm test | Out-Host

Write-Host "Update completo." -ForegroundColor Green

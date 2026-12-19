#Requires -Version 5.1
<#
.SYNOPSIS
  Detiene API/web locales iniciados por Start-VEPManager y apaga Postgres del compose.
#>
$ErrorActionPreference = "Continue"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host "==> VEP Manager: stop" -ForegroundColor Cyan

# taskkill /T cierra el árbol completo: pnpm -> tsx/astro -> node. Stop-Process dejaría hijos vivos.
function Stop-Tree([int]$ProcId, [string]$Label) {
  taskkill /PID $ProcId /T /F 2>&1 | Out-Null
  if ($LASTEXITCODE -eq 0) { Write-Host "Detenido PID $ProcId ($Label) y sus hijos" }
  else { Write-Host "PID $ProcId ($Label) ya no estaba activo." }
}

$pidsFile = Join-Path $Root ".vep-logs\pids.json"
if (Test-Path $pidsFile) {
  $pids = Get-Content $pidsFile -Raw | ConvertFrom-Json
  foreach ($name in @("apiPid", "webPid")) {
    if ($pids.$name) { Stop-Tree $pids.$name $name }
  }
  Remove-Item $pidsFile -Force -ErrorAction SilentlyContinue
}

# Respaldo: procesos de este repo arrancados a mano o por un start anterior fallido.
Get-CimInstance Win32_Process |
  Where-Object {
    $_.CommandLine -match "VEP_Manager_Starter_Repo" -and (
      $_.CommandLine -match "tsx.*watch src/server\.ts" -or
      $_.CommandLine -match "astro.*\sdev" -or
      $_.CommandLine -match "pnpm.*dev:(api|web)"
    )
  } |
  ForEach-Object { Stop-Tree $_.ProcessId "residual" }

Write-Host "Apagando Postgres (docker compose down)..."
pnpm db:down | Out-Host
Write-Host "Stop completo." -ForegroundColor Green

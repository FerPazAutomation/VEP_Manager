#Requires -Version 5.1
<#
.SYNOPSIS
  Detiene API/web locales iniciados por Start-VEPManager y apaga Postgres del compose.
#>
$ErrorActionPreference = "Continue"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host "==> VEP Manager: stop" -ForegroundColor Cyan

$pidsFile = Join-Path $Root ".vep-logs\pids.json"
if (Test-Path $pidsFile) {
  $pids = Get-Content $pidsFile -Raw | ConvertFrom-Json
  foreach ($name in @("apiPid", "webPid")) {
    $procId = $pids.$name
    if ($procId) {
      try {
        Stop-Process -Id $procId -Force -ErrorAction Stop
        Write-Host "Detenido PID $procId ($name)"
      } catch {
        Write-Host "PID $procId ($name) ya no estaba activo."
      }
    }
  }
  Remove-Item $pidsFile -Force -ErrorAction SilentlyContinue
} else {
  Write-Host "No hay .vep-logs\pids.json; intentando cerrar procesos pnpm/tsx/astro conocidos..."
  Get-CimInstance Win32_Process |
    Where-Object {
      $_.CommandLine -match "VEP_Manager_Starter_Repo" -and (
        $_.CommandLine -match "tsx watch src/server.ts" -or
        $_.CommandLine -match "astro dev" -or
        $_.CommandLine -match "pnpm.*dev:(api|web)"
      )
    } |
    ForEach-Object {
      try {
        Stop-Process -Id $_.ProcessId -Force -ErrorAction Stop
        Write-Host "Detenido PID $($_.ProcessId)"
      } catch {}
    }
}

Write-Host "Apagando Postgres (docker compose down)..."
pnpm db:down | Out-Host
Write-Host "Stop completo." -ForegroundColor Green

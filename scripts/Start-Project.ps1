#Requires -Version 5.1
<#
.SYNOPSIS
  Actualiza el proyecto y lo deja arrancado en local.

.DESCRIPTION
  Detiene un arranque anterior, instala dependencias, genera Prisma, levanta
  Postgres, aplica migraciones y espera a que API y web respondan.
  No corre tests ni el seed de demo.
#>
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

function Assert-Command([string]$Name, [string]$Hint) {
  if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
    throw "No encontré '$Name'. $Hint"
  }
}

function Invoke-Pnpm([string[]]$PnpmArgs) {
  & pnpm @PnpmArgs
  if ($LASTEXITCODE -ne 0) {
    throw "Falló: pnpm $($PnpmArgs -join ' ')"
  }
}

function Wait-HttpOk([string]$Url, [string]$Label, [int]$Seconds = 45) {
  for ($i = 0; $i -lt $Seconds; $i++) {
    try {
      $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 3
      if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 400) {
        Write-Host "$Label OK ($Url)"
        return
      }
    } catch {
      # seguir esperando
    }
    Start-Sleep -Seconds 1
  }
  throw "$Label no respondió a tiempo en $Url. Revisá .vep-logs\"
}

Write-Host "==> VEP Manager: start-project" -ForegroundColor Cyan

Assert-Command "node" "Instalá Node.js 22 o superior."
Assert-Command "pnpm" "Instalá pnpm."
Assert-Command "docker" "Instalá Docker Desktop y dejalo abierto."

$nodeMajor = [int]((node -p "process.versions.node.split('.')[0]"))
if ($nodeMajor -lt 22) {
  throw "Hace falta Node.js 22 o superior. Versión actual: $(node -v)"
}

try {
  docker info | Out-Null
} catch {
  throw "Docker no está disponible. Abrí Docker Desktop y volvé a intentar."
}
if ($LASTEXITCODE -ne 0) {
  throw "Docker no está disponible. Abrí Docker Desktop y volvé a intentar."
}

Write-Host "Deteniendo un arranque anterior, si había..."
& (Join-Path $PSScriptRoot "Stop-VEPManager.ps1") | Out-Host

if (-not (Test-Path (Join-Path $Root ".env"))) {
  Copy-Item (Join-Path $Root ".env.example") (Join-Path $Root ".env")
  Write-Host "Creado .env desde .env.example (sin secretos fiscales)." -ForegroundColor Yellow
}

Copy-Item (Join-Path $Root ".env") (Join-Path $Root "packages\database\.env") -Force

Write-Host "Instalando dependencias (pnpm install)..."
Invoke-Pnpm @("install")

Write-Host "Generando cliente Prisma..."
Invoke-Pnpm @("db:generate")

Write-Host "Arrancando Postgres, migraciones, API y web..."
& (Join-Path $PSScriptRoot "Start-VEPManager.ps1") | Out-Host
if ($LASTEXITCODE -ne 0) {
  throw "Falló Start-VEPManager.ps1"
}

Write-Host "Esperando a que el panel responda..."
Wait-HttpOk "http://127.0.0.1:3001/health" "API"
Wait-HttpOk "http://localhost:4321/login" "Web"

Write-Host ""
Write-Host "Proyecto actualizado y en marcha." -ForegroundColor Green
Write-Host "  API:  http://127.0.0.1:3001/health"
Write-Host "  Web:  http://localhost:4321/"
Write-Host "Para detener: pnpm stop:local"
Write-Host "Los tests no se corrieron. Para eso: pnpm update:local"

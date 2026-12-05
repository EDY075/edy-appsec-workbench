# Inicia o EDY AppSec Workbench + Ponte Local (Auto-deteccao Codex/Gemini/Ollama + Trilha Forense)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root

Write-Host "Iniciando Ponte Local & Servidor Forense em http://127.0.0.1:4295 ..." -ForegroundColor Cyan
$bridge = Start-Process -FilePath "node" -ArgumentList "server/audit-server.mjs" -WorkingDirectory $Root -PassThru

try {
  $env:VITE_AUDIT_SERVER_URL = "http://127.0.0.1:4295"
  Write-Host "Iniciando EDY AppSec Workbench em http://127.0.0.1:5195 ..." -ForegroundColor Green
  npm run dev
} finally {
  if ($bridge -and !$bridge.HasExited) {
    Stop-Process -Id $bridge.Id -Force -ErrorAction SilentlyContinue
  }
}

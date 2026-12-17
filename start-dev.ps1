# Run from the repository root to start the backend and frontend together.
$ErrorActionPreference = 'Stop'

$backendPath = Join-Path $PSScriptRoot 'backend'
$frontendPath = Join-Path $PSScriptRoot 'frontend'

function Test-ListeningPort {
  param([int]$Port)

  return [bool](Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue |
    Select-Object -First 1)
}

function Test-BackendReady {
  try {
    $health = Invoke-RestMethod -Uri 'http://127.0.0.1:5000/api/health' -TimeoutSec 3
    return $health.status -eq 'ok' -and $health.database -eq 'connected'
  } catch {
    return $false
  }
}

function Test-FrontendReady {
  try {
    $response = Invoke-WebRequest -Uri 'http://127.0.0.1:5173/' -TimeoutSec 3 -UseBasicParsing
    return $response.StatusCode -eq 200 -and $response.Content -match 'id="root"'
  } catch {
    return $false
  }
}

function Start-DevWindow {
  param(
    [string]$Directory,
    [string]$Title,
    [string]$Command
  )

  $windowCommand = '$Host.UI.RawUI.WindowTitle = "' + $Title + '"; ' + $Command
  Start-Process -FilePath 'powershell.exe' `
    -WorkingDirectory $Directory `
    -ArgumentList @('-NoExit', '-Command', $windowCommand) | Out-Null
}

function Wait-ForService {
  param(
    [int]$Port,
    [string]$Service,
    [scriptblock]$ReadyCheck
  )

  for ($attempt = 0; $attempt -lt 30; $attempt += 1) {
    if ((Test-ListeningPort -Port $Port) -and (& $ReadyCheck)) {
      Write-Host "$Service is ready."
      return
    }
    Start-Sleep -Seconds 1
  }

  throw "$Service did not become ready on port $Port. Check its server window and service dependencies."
}

if (!(Test-Path (Join-Path $backendPath 'package.json'))) {
  throw 'Backend package.json was not found.'
}
if (!(Test-Path (Join-Path $frontendPath 'package.json'))) {
  throw 'Frontend package.json was not found.'
}

if (Test-BackendReady) {
  Write-Host 'Backend API and MySQL are already healthy on port 5000.'
} else {
  if (Test-ListeningPort -Port 5000) {
    Write-Host 'Backend port 5000 is already listening; waiting for API and database readiness.'
  } else {
    Start-DevWindow -Directory $backendPath -Title 'Melkam Backend API' -Command 'npm.cmd start'
  }
  Wait-ForService -Port 5000 -Service 'Backend API with MySQL' -ReadyCheck { Test-BackendReady }
}

if (Test-FrontendReady) {
  Write-Host 'Frontend is already serving the Vite app on port 5173.'
} else {
  if (Test-ListeningPort -Port 5173) {
    Write-Host 'Frontend port 5173 is already listening; waiting for Vite readiness.'
  } else {
    Start-DevWindow -Directory $frontendPath -Title 'Melkam Frontend' -Command 'npm.cmd run dev -- --strictPort'
  }
  Wait-ForService -Port 5173 -Service 'Vite frontend' -ReadyCheck { Test-FrontendReady }
}

Write-Host 'Melkam is ready at http://localhost:5173 (API: http://localhost:5000/api).'
Write-Host 'The backend runs without watch mode; Vite uses its default node_modules watcher exclusions.'
Write-Host 'Close the Backend API and Frontend windows to stop servers started by this script.'

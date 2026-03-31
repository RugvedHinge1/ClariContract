# PowerShell script to start the frontend
Write-Host "Starting ClariContract Frontend..." -ForegroundColor Cyan

# Install dependencies if needed
if (-Not (Test-Path "frontend\node_modules")) {
    Write-Host "Installing frontend dependencies..." -ForegroundColor Yellow
    Set-Location frontend
    npm install
    Set-Location ..
}

Write-Host "Starting frontend dev server..." -ForegroundColor Green
Set-Location frontend
npm run dev


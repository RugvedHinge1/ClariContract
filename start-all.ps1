# PowerShell script to start all services in separate windows
Write-Host "🚀 Starting All ClariContract Services..." -ForegroundColor Cyan
Write-Host ""

$currentDir = Get-Location

# Start inference service
Write-Host "1️⃣  Starting Inference Service..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$currentDir'; .\start-inference.ps1"

# Wait a bit for inference service to start
Start-Sleep -Seconds 3

# Start backend
Write-Host "2️⃣  Starting Backend..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$currentDir'; .\start-backend.ps1"

# Wait a bit for backend to start
Start-Sleep -Seconds 2

# Start frontend
Write-Host "3️⃣  Starting Frontend..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$currentDir'; .\start-frontend.ps1"

Write-Host ""
Write-Host "✅ All services starting in separate windows!" -ForegroundColor Green
Write-Host ""
Write-Host "Services will be available at:" -ForegroundColor Cyan
Write-Host "  • Frontend:  http://localhost:5173" -ForegroundColor White
Write-Host "  • Backend:   http://localhost:5000" -ForegroundColor White
Write-Host "  • Inference: http://localhost:8001" -ForegroundColor White
Write-Host ""
Write-Host "Press Ctrl+C in each window to stop the services" -ForegroundColor Yellow


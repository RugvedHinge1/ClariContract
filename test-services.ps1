# Quick service health check script
Write-Host "Testing all services..." -ForegroundColor Cyan
Write-Host ""

# Test Inference Service
Write-Host "1. Testing Inference Service (Port 8001)..." -ForegroundColor Yellow
try {
    $inference = Invoke-RestMethod -Uri "http://localhost:8001/health" -Method GET
    Write-Host "   ✅ Inference: $($inference.status)" -ForegroundColor Green
    Write-Host "   Device: $($inference.device)" -ForegroundColor Gray
    Write-Host "   Models loaded: $($inference.models_loaded)" -ForegroundColor Gray
} catch {
    Write-Host "   ❌ Inference service not responding" -ForegroundColor Red
    Write-Host "   Make sure to run: .\start-inference.ps1" -ForegroundColor Yellow
}

Write-Host ""

# Test Backend
Write-Host "2. Testing Backend (Port 5000)..." -ForegroundColor Yellow
try {
    $backend = Invoke-RestMethod -Uri "http://localhost:5000/health" -Method GET
    Write-Host "   ✅ Backend: $($backend.status)" -ForegroundColor Green
} catch {
    Write-Host "   ❌ Backend not responding" -ForegroundColor Red
    Write-Host "   Make sure to run: .\start-backend.ps1" -ForegroundColor Yellow
}

Write-Host ""

# Test Frontend
Write-Host "3. Testing Frontend (Port 5173)..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:5173" -Method GET -UseBasicParsing
    if ($response.StatusCode -eq 200) {
        Write-Host "   ✅ Frontend is running" -ForegroundColor Green
    }
} catch {
    Write-Host "   ❌ Frontend not responding" -ForegroundColor Red
    Write-Host "   Make sure to run: .\start-frontend.ps1" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "If all services are ✅, open your browser:" -ForegroundColor Green
Write-Host "http://localhost:5173" -ForegroundColor White
Write-Host "========================================" -ForegroundColor Cyan


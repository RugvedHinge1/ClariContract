# PowerShell script to start the backend service
Write-Host "Starting ClariContract Backend..." -ForegroundColor Cyan

# Check if .env exists
if (-Not (Test-Path "backend\.env")) {
    if (Test-Path ".env") {
        Copy-Item ".env" "backend\.env"
        Write-Host "Copied .env to backend directory" -ForegroundColor Green
    } else {
        Write-Host "WARNING: No .env file found. Using defaults..." -ForegroundColor Yellow
        Write-Host "Please create a .env file with your SUPABASE_KEY" -ForegroundColor Yellow
    }
}

# Install dependencies if needed
if (-Not (Test-Path "backend\node_modules")) {
    Write-Host "Installing backend dependencies..." -ForegroundColor Yellow
    Set-Location backend
    npm install
    Set-Location ..
}

Write-Host "Starting backend server on port 5000..." -ForegroundColor Green
Set-Location backend
npm start


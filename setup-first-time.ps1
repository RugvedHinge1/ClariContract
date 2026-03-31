# First-time setup script for ClariContract
Write-Host ""
Write-Host "🚀 ClariContract First-Time Setup" -ForegroundColor Cyan
Write-Host "===================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "This script will set up your ClariContract installation." -ForegroundColor White
Write-Host ""

# 1. Check Python
Write-Host "Checking Python installation..." -ForegroundColor Yellow
try {
    $pythonVersion = python --version 2>&1
    Write-Host "  ✅ Found: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "  ❌ Python not found" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please install Python 3.9+ from: https://www.python.org/downloads/" -ForegroundColor Yellow
    Write-Host "Make sure to check 'Add Python to PATH' during installation" -ForegroundColor Yellow
    exit 1
}

# 2. Check Node.js
Write-Host "Checking Node.js installation..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version 2>&1
    Write-Host "  ✅ Found: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "  ❌ Node.js not found" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please install Node.js 18+ from: https://nodejs.org/" -ForegroundColor Yellow
    exit 1
}

Write-Host ""

# 3. Create Python virtual environment
Write-Host "Setting up Python virtual environment..." -ForegroundColor Yellow
if (-Not (Test-Path "inference\venv")) {
    try {
        cd inference
        python -m venv venv
        Write-Host "  ✅ Virtual environment created" -ForegroundColor Green
        
        # Activate and install dependencies
        Write-Host "  Installing Python dependencies (this may take a few minutes)..." -ForegroundColor Gray
        .\venv\Scripts\Activate.ps1
        python -m pip install --upgrade pip --quiet
        pip install -r requirements.txt --quiet
        Write-Host "  ✅ Python dependencies installed" -ForegroundColor Green
        cd ..
    } catch {
        Write-Host "  ❌ Failed to setup Python environment" -ForegroundColor Red
        Write-Host "  Error: $_" -ForegroundColor Red
        cd ..
        exit 1
    }
} else {
    Write-Host "  ✅ Virtual environment already exists" -ForegroundColor Green
}

Write-Host ""

# 4. Install backend dependencies
Write-Host "Setting up backend..." -ForegroundColor Yellow
if (-Not (Test-Path "backend\node_modules")) {
    try {
        cd backend
        Write-Host "  Installing backend dependencies..." -ForegroundColor Gray
        npm install --silent
        Write-Host "  ✅ Backend dependencies installed" -ForegroundColor Green
        cd ..
    } catch {
        Write-Host "  ❌ Failed to install backend dependencies" -ForegroundColor Red
        Write-Host "  Error: $_" -ForegroundColor Red
        cd ..
        exit 1
    }
} else {
    Write-Host "  ✅ Backend dependencies already installed" -ForegroundColor Green
}

Write-Host ""

# 5. Install frontend dependencies
Write-Host "Setting up frontend..." -ForegroundColor Yellow
if (-Not (Test-Path "frontend\node_modules")) {
    try {
        cd frontend
        Write-Host "  Installing frontend dependencies..." -ForegroundColor Gray
        npm install --silent
        Write-Host "  ✅ Frontend dependencies installed" -ForegroundColor Green
        cd ..
    } catch {
        Write-Host "  ❌ Failed to install frontend dependencies" -ForegroundColor Red
        Write-Host "  Error: $_" -ForegroundColor Red
        cd ..
        exit 1
    }
} else {
    Write-Host "  ✅ Frontend dependencies already installed" -ForegroundColor Green
}

Write-Host ""

# 6. Check/create .env file
Write-Host "Checking environment configuration..." -ForegroundColor Yellow
if (-Not (Test-Path ".env")) {
    Write-Host "  Creating default .env file..." -ForegroundColor Gray
    $envContent = @"
# Backend Configuration
PORT=5000

# Supabase Configuration
# IMPORTANT: Replace with your actual Supabase service role key
SUPABASE_KEY=your_supabase_service_role_key_here

# Inference Service URL
INFERENCE_URL=http://localhost:8001
"@
    $envContent | Out-File -FilePath ".env" -Encoding UTF8
    Write-Host "  ⚠️  .env file created - PLEASE UPDATE SUPABASE_KEY!" -ForegroundColor Yellow
    Write-Host "     Edit .env and add your Supabase key" -ForegroundColor Gray
} else {
    Write-Host "  ✅ .env file exists" -ForegroundColor Green
}

Write-Host ""

# 7. Verify models
Write-Host "Checking ML models..." -ForegroundColor Yellow
$modelsOk = $true
$modelDirs = @(
    "models\clause-seg-longformer-FROZEN-v1",
    "models\debertclassifier", 
    "models\deberta_risk"
)

foreach ($dir in $modelDirs) {
    if (Test-Path "$dir\model.safetensors") {
        Write-Host "  ✅ $dir" -ForegroundColor Green
    } else {
        Write-Host "  ❌ $dir (missing or incomplete)" -ForegroundColor Red
        $modelsOk = $false
    }
}

Write-Host ""
Write-Host "===================================" -ForegroundColor Cyan

if ($modelsOk) {
    Write-Host "✅ Setup Complete!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "1. Update your .env file with your Supabase key" -ForegroundColor White
    Write-Host "   (Edit .env and replace 'your_supabase_service_role_key_here')" -ForegroundColor Gray
    Write-Host ""
    Write-Host "2. Start all services:" -ForegroundColor White
    Write-Host "   .\start-all.ps1" -ForegroundColor Gray
    Write-Host ""
    Write-Host "3. Test the system:" -ForegroundColor White
    Write-Host "   .\test-inference.ps1" -ForegroundColor Gray
    Write-Host ""
    Write-Host "4. Open your browser:" -ForegroundColor White
    Write-Host "   http://localhost:5173" -ForegroundColor Gray
    Write-Host ""
    Write-Host "For more information, see:" -ForegroundColor Cyan
    Write-Host "  • QUICKSTART.md - Quick start guide" -ForegroundColor Gray
    Write-Host "  • README.md - Full documentation" -ForegroundColor Gray
    Write-Host "  • IMPLEMENTATION_SUMMARY.md - Technical details" -ForegroundColor Gray
} else {
    Write-Host "⚠️  Setup incomplete" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Some ML model files are missing or incomplete." -ForegroundColor Yellow
    Write-Host "Please ensure all model files are present in the models/ directory." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Required directories:" -ForegroundColor White
    foreach ($dir in $modelDirs) {
        Write-Host "  - $dir\model.safetensors" -ForegroundColor Gray
        Write-Host "  - $dir\config.json" -ForegroundColor Gray
        Write-Host "  - $dir\label_map.json" -ForegroundColor Gray
    }
}

Write-Host ""


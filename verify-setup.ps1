# PowerShell script to verify complete setup
Write-Host "🔍 ClariContract Setup Verification" -ForegroundColor Cyan
Write-Host "===================================" -ForegroundColor Cyan
Write-Host ""

$allGood = $true

# 1. Check Python
Write-Host "1️⃣  Checking Python..." -ForegroundColor Yellow
try {
    $pythonVersion = python --version 2>&1
    if ($pythonVersion -match "Python (\d+)\.(\d+)") {
        $major = [int]$matches[1]
        $minor = [int]$matches[2]
        if ($major -ge 3 -and $minor -ge 9) {
            Write-Host "   ✅ Python $pythonVersion" -ForegroundColor Green
        } else {
            Write-Host "   ⚠️  Python version should be 3.9+ (found: $pythonVersion)" -ForegroundColor Yellow
            $allGood = $false
        }
    }
} catch {
    Write-Host "   ❌ Python not found" -ForegroundColor Red
    Write-Host "      Install from: https://www.python.org/downloads/" -ForegroundColor Gray
    $allGood = $false
}

# 2. Check Node.js
Write-Host "2️⃣  Checking Node.js..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version 2>&1
    if ($nodeVersion -match "v(\d+)") {
        $major = [int]$matches[1]
        if ($major -ge 18) {
            Write-Host "   ✅ Node.js $nodeVersion" -ForegroundColor Green
        } else {
            Write-Host "   ⚠️  Node.js version should be 18+ (found: $nodeVersion)" -ForegroundColor Yellow
            $allGood = $false
        }
    }
} catch {
    Write-Host "   ❌ Node.js not found" -ForegroundColor Red
    Write-Host "      Install from: https://nodejs.org/" -ForegroundColor Gray
    $allGood = $false
}

# 3. Check models directory
Write-Host "3️⃣  Checking models..." -ForegroundColor Yellow
$modelDirs = @(
    "models\clause-seg-longformer-FROZEN-v1",
    "models\debertclassifier",
    "models\deberta_risk"
)

$modelsOk = $true
foreach ($dir in $modelDirs) {
    if (Test-Path $dir) {
        # Check for model.safetensors
        if (Test-Path "$dir\model.safetensors") {
            Write-Host "   ✅ $dir" -ForegroundColor Green
        } else {
            Write-Host "   ⚠️  $dir (missing model.safetensors)" -ForegroundColor Yellow
            $modelsOk = $false
        }
    } else {
        Write-Host "   ❌ $dir (not found)" -ForegroundColor Red
        $modelsOk = $false
    }
}

if (-not $modelsOk) {
    $allGood = $false
    Write-Host "      Ensure all model directories exist with model files" -ForegroundColor Gray
}

# 4. Check Python dependencies
Write-Host "4️⃣  Checking Python environment..." -ForegroundColor Yellow
if (Test-Path "inference\venv") {
    Write-Host "   ✅ Virtual environment exists" -ForegroundColor Green
    
    # Try to activate and check packages
    try {
        & "inference\venv\Scripts\python.exe" -c "import torch, transformers, fastapi" 2>&1 | Out-Null
        if ($LASTEXITCODE -eq 0) {
            Write-Host "   ✅ Python dependencies installed" -ForegroundColor Green
        } else {
            Write-Host "   ⚠️  Some Python dependencies missing" -ForegroundColor Yellow
            Write-Host "      Run: cd inference && .\venv\Scripts\Activate.ps1 && pip install -r requirements.txt" -ForegroundColor Gray
            $allGood = $false
        }
    } catch {
        Write-Host "   ⚠️  Could not verify Python dependencies" -ForegroundColor Yellow
    }
} else {
    Write-Host "   ⚠️  Virtual environment not created" -ForegroundColor Yellow
    Write-Host "      Will be created automatically on first run" -ForegroundColor Gray
}

# 5. Check Node.js dependencies
Write-Host "5️⃣  Checking Node.js dependencies..." -ForegroundColor Yellow

if (Test-Path "backend\node_modules") {
    Write-Host "   ✅ Backend dependencies installed" -ForegroundColor Green
} else {
    Write-Host "   ⚠️  Backend dependencies not installed" -ForegroundColor Yellow
    Write-Host "      Run: cd backend && npm install" -ForegroundColor Gray
    $allGood = $false
}

if (Test-Path "frontend\node_modules") {
    Write-Host "   ✅ Frontend dependencies installed" -ForegroundColor Green
} else {
    Write-Host "   ⚠️  Frontend dependencies not installed" -ForegroundColor Yellow
    Write-Host "      Run: cd frontend && npm install" -ForegroundColor Gray
    $allGood = $false
}

# 6. Check environment file
Write-Host "6️⃣  Checking environment configuration..." -ForegroundColor Yellow
if (Test-Path ".env" -or Test-Path "backend\.env") {
    Write-Host "   ✅ Environment file exists" -ForegroundColor Green
} else {
    Write-Host "   ⚠️  .env file not found" -ForegroundColor Yellow
    Write-Host "      Create .env with: PORT=5000, SUPABASE_KEY=..., INFERENCE_URL=http://localhost:8001" -ForegroundColor Gray
    $allGood = $false
}

# 7. Summary
Write-Host ""
Write-Host "===================================" -ForegroundColor Cyan

if ($allGood) {
    Write-Host "✅ Setup verification PASSED!" -ForegroundColor Green
    Write-Host ""
    Write-Host "You're ready to start! Run:" -ForegroundColor Cyan
    Write-Host "  .\start-all.ps1" -ForegroundColor White
    Write-Host ""
    Write-Host "Or start services individually:" -ForegroundColor Cyan
    Write-Host "  1. .\start-inference.ps1  (ML models)" -ForegroundColor White
    Write-Host "  2. .\start-backend.ps1    (API server)" -ForegroundColor White
    Write-Host "  3. .\start-frontend.ps1   (Web UI)" -ForegroundColor White
} else {
    Write-Host "⚠️  Setup verification found some issues" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Please address the warnings above before proceeding." -ForegroundColor Yellow
    Write-Host "Most issues will be auto-resolved by running .\start-all.ps1" -ForegroundColor Gray
}

Write-Host ""


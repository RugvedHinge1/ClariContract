# PowerShell script to start the inference service
Write-Host "Starting ClariContract Inference Service..." -ForegroundColor Cyan

# Check if virtual environment exists
if (-Not (Test-Path "inference\venv")) {
    Write-Host "Creating virtual environment..." -ForegroundColor Yellow
    python -m venv inference\venv
}

Write-Host "Activating virtual environment..." -ForegroundColor Yellow
& inference\venv\Scripts\Activate.ps1

Write-Host "Installing/updating dependencies..." -ForegroundColor Yellow
pip install --upgrade pip
pip install -r inference\requirements.txt

# Check if models exist
if (-Not (Test-Path "models\clause-seg-longformer-FROZEN-v1")) {
    Write-Host "ERROR: Models not found in 'models/' directory" -ForegroundColor Red
    Write-Host "Please ensure all model directories are present:" -ForegroundColor Yellow
    Write-Host "  - models/clause-seg-longformer-FROZEN-v1" -ForegroundColor Yellow
    Write-Host "  - models/debertclassifier" -ForegroundColor Yellow
    Write-Host "  - models/deberta_risk" -ForegroundColor Yellow
    exit 1
}

Write-Host "Starting inference server on port 8001..." -ForegroundColor Green
Set-Location inference
python server.py


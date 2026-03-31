# PowerShell script to test the inference service
Write-Host "🧪 Testing ClariContract Inference Service..." -ForegroundColor Cyan
Write-Host ""

# Test contract text
$testContract = @"
EMPLOYMENT AGREEMENT

This Employment Agreement ("Agreement") is entered into as of January 1, 2024, by and between TechCorp Inc. ("Company") and John Doe ("Employee").

1. TERM OF EMPLOYMENT
The Employee's employment shall commence on January 1, 2024, and shall continue until terminated by either party in accordance with the terms of this Agreement.

2. TERMINATION
Either party may terminate this Agreement at any time, with or without cause, by providing thirty (30) days written notice to the other party.

3. COMPENSATION
The Company shall pay the Employee a base salary of $100,000 per year, payable in accordance with the Company's standard payroll practices.

4. CONFIDENTIALITY
The Employee agrees to maintain the confidentiality of all proprietary information and trade secrets of the Company, both during and after the term of employment.

5. INTELLECTUAL PROPERTY
All work product, inventions, and intellectual property created by the Employee during the course of employment shall be the sole property of the Company.

6. LIMITATION OF LIABILITY
In no event shall the Company be liable for any indirect, incidental, special, or consequential damages arising out of this Agreement.

7. GOVERNING LAW
This Agreement shall be governed by and construed in accordance with the laws of the State of California.
"@

# 1. Health Check
Write-Host "1️⃣  Checking inference service health..." -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod -Uri "http://localhost:8001/health" -Method GET
    Write-Host "   ✅ Service is healthy" -ForegroundColor Green
    Write-Host "   Device: $($health.device)" -ForegroundColor Gray
    Write-Host "   Models loaded: $($health.models_loaded)" -ForegroundColor Gray
} catch {
    Write-Host "   ❌ Service not available" -ForegroundColor Red
    Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please start the inference service first:" -ForegroundColor Yellow
    Write-Host "  .\start-inference.ps1" -ForegroundColor White
    exit 1
}

Write-Host ""

# 2. Test Segmentation
Write-Host "2️⃣  Testing clause segmentation..." -ForegroundColor Yellow
try {
    $segmentBody = @{
        text = $testContract
    } | ConvertTo-Json

    $segmentResult = Invoke-RestMethod -Uri "http://localhost:8001/segment" -Method POST -Body $segmentBody -ContentType "application/json"
    
    Write-Host "   ✅ Segmentation successful" -ForegroundColor Green
    Write-Host "   Total clauses found: $($segmentResult.total_clauses)" -ForegroundColor Gray
    
    # Show first 2 clauses
    Write-Host "   Sample clauses:" -ForegroundColor Gray
    for ($i = 0; $i -lt [Math]::Min(2, $segmentResult.clauses.Count); $i++) {
        $clause = $segmentResult.clauses[$i]
        $preview = $clause.text.Substring(0, [Math]::Min(100, $clause.text.Length))
        Write-Host "     [$($clause.id)] $preview..." -ForegroundColor DarkGray
    }
} catch {
    Write-Host "   ❌ Segmentation failed" -ForegroundColor Red
    Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""

# 3. Test Full Analysis
Write-Host "3️⃣  Testing full contract analysis..." -ForegroundColor Yellow
try {
    $analyzeBody = @{
        text = $testContract
    } | ConvertTo-Json

    $startTime = Get-Date
    $analysisResult = Invoke-RestMethod -Uri "http://localhost:8001/analyze" -Method POST -Body $analyzeBody -ContentType "application/json"
    $elapsed = ((Get-Date) - $startTime).TotalSeconds

    Write-Host "   ✅ Analysis successful" -ForegroundColor Green
    Write-Host "   Time taken: $([Math]::Round($elapsed, 2))s" -ForegroundColor Gray
    Write-Host ""
    Write-Host "   📊 Results:" -ForegroundColor Cyan
    Write-Host "   Total clauses: $($analysisResult.total_clauses)" -ForegroundColor White
    Write-Host "   Overall risk score: $($analysisResult.overall_risk_score)/100" -ForegroundColor White
    Write-Host ""
    Write-Host "   Risk Distribution:" -ForegroundColor Cyan
    Write-Host "     🟢 Low:      $($analysisResult.risk_distribution.Low)" -ForegroundColor Green
    Write-Host "     🟡 Medium:   $($analysisResult.risk_distribution.Medium)" -ForegroundColor Yellow
    Write-Host "     🟠 High:     $($analysisResult.risk_distribution.High)" -ForegroundColor DarkYellow
    Write-Host "     🔴 Critical: $($analysisResult.risk_distribution.Critical)" -ForegroundColor Red
    Write-Host ""
    Write-Host "   Sample Clause Analysis:" -ForegroundColor Cyan
    
    # Show first 3 clauses with details
    for ($i = 0; $i -lt [Math]::Min(3, $analysisResult.clauses.Count); $i++) {
        $clause = $analysisResult.clauses[$i]
        $preview = $clause.text.Substring(0, [Math]::Min(80, $clause.text.Length))
        
        Write-Host ""
        Write-Host "   Clause $($clause.id):" -ForegroundColor White
        Write-Host "     Text: $preview..." -ForegroundColor Gray
        Write-Host "     Type: $($clause.clause_type) (confidence: $($clause.clause_type_confidence))" -ForegroundColor Gray
        Write-Host "     Risk: $($clause.risk_level) (confidence: $($clause.risk_confidence))" -ForegroundColor Gray
    }

} catch {
    Write-Host "   ❌ Analysis failed" -ForegroundColor Red
    Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "✅ Testing complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Start backend:  .\start-backend.ps1" -ForegroundColor White
Write-Host "  2. Start frontend: .\start-frontend.ps1" -ForegroundColor White
Write-Host "  3. Open http://localhost:5173 in your browser" -ForegroundColor White


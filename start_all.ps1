Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "          STARTING FOODSENSE MICROSERVICES" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

Write-Host "`n[1/3] Starting Python ML Service (Port 8000)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$PSScriptRoot\ml'; .\venv\Scripts\uvicorn api:app --host 127.0.0.1 --port 8000"

Start-Sleep -Seconds 3

Write-Host "[2/3] Starting Node.js Backend API (Port 5000)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$PSScriptRoot\backend'; node server.js"

Start-Sleep -Seconds 3

Write-Host "[3/3] Starting React Vite Frontend (Port 5173)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$PSScriptRoot\frontend'; npm run dev"

Write-Host "`n============================================================" -ForegroundColor Green
Write-Host "  All services launched successfully in separate terminals!" -ForegroundColor Green
Write-Host "  - Frontend UI:        http://localhost:5173" -ForegroundColor White
Write-Host "  - Backend API:        http://localhost:5000/api" -ForegroundColor White
Write-Host "  - ML Service Docs:    http://127.0.0.1:8000/docs" -ForegroundColor White
Write-Host "============================================================" -ForegroundColor Green

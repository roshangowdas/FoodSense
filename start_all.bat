@echo off
title FoodSense Launcher
echo ============================================================
echo           STARTING FOODSENSE MICROSERVICES
echo ============================================================
echo.

echo [1/3] Launching Python Machine Learning Service (Port 8000)...
start "FoodSense ML Service (Port 8000)" cmd /k "cd /d "%~dp0ml" && .\venv\Scripts\uvicorn api:app --host 127.0.0.1 --port 8000"

timeout /t 3 /nobreak >nul

echo [2/3] Launching Node.js Express Backend API (Port 5000)...
start "FoodSense Backend API (Port 5000)" cmd /k "cd /d "%~dp0backend" && node server.js"

timeout /t 3 /nobreak >nul

echo [3/3] Launching React Vite Frontend UI (Port 5173)...
start "FoodSense Frontend UI (Port 5173)" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo ============================================================
echo   All services have been launched in separate windows!
echo   - Frontend UI:        http://localhost:5173
echo   - Backend API:        http://localhost:5000/api
echo   - ML Service Docs:    http://127.0.0.1:8000/docs
echo ============================================================
pause

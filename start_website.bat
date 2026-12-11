@echo off
title HIGDSS Launcher
echo ==============================================================
echo             STARTING HIGDSS PLATFORM SERVICES
echo ==============================================================

echo [1/2] Starting FastAPI Backend on http://127.0.0.1:8000 ...
start "HIGDSS Backend (FastAPI)" cmd /k "cd /d "%~dp0backend" && py -3.13 -m uvicorn main:app --host 127.0.0.1 --port 8000"

echo [2/2] Starting Next.js Frontend on http://localhost:5002 ...
start "HIGDSS Frontend (Next.js)" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo Waiting 5 seconds for services to initialize...
timeout /t 5 /nobreak >nul

echo Opening browser at http://localhost:5002 ...
start http://localhost:5002

echo ==============================================================
echo HIGDSS services started! Keep the opened terminal windows open.
echo ==============================================================

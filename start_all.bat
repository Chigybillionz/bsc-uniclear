@echo off
title UNICLEAR DEFENSE SYSTEM - STARTUP
cd /d "%~dp0"
echo ========================================================
echo     UNICLEAR DEFENSE SYSTEM: 1-CLICK STARTUP SCRIPT     
echo ========================================================

echo [1/4] Starting PostgreSQL, Mailpit, and Adminer via Docker...
docker compose up -d

echo [2/4] Waiting for PostgreSQL readiness...
set "attempts=0"
:wait_for_db
docker exec uniclear-postgres pg_isready -U uniclear -d uniclear >nul 2>&1
if not errorlevel 1 goto db_ready
set /a attempts+=1
if %attempts% GEQ 60 goto db_failed
timeout /t 1 /nobreak >nul
goto wait_for_db

:db_failed
echo PostgreSQL did not become ready. Check Docker Desktop and container logs.
pause
exit /b 1

:db_ready

echo [3/4] Applying database migrations...
cd uniclear-backend
call npm.cmd run prisma:migrate
if errorlevel 1 (
  echo Database migration failed. Check uniclear-backend\.env and Docker logs.
  pause
  exit /b 1
)
cd ..

echo [4/4] Launching Backend API and Frontend in new windows...
start "UniClear Backend API (Port 5000)" cmd /k "cd /d uniclear-backend && npm.cmd run dev"

start "UniClear Frontend Portal (Port 3000)" cmd /k "cd /d uniclear-frontend && npm.cmd run dev"

echo ========================================================
echo  SYSTEM ACTIVE & READY FOR DEFENSE!
echo  - Frontend Portal:  http://localhost:3000
echo  - Backend API:      http://localhost:5000
echo  - Adminer DB GUI:   http://localhost:8080
echo ========================================================
pause

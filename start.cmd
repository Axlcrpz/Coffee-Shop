@echo off
REM One-click start for BREWfromHOME. Double-click this file (or drop a shortcut
REM to it in your Startup folder) and the app comes up in Docker, then opens.
cd /d "%~dp0"
echo Starting BREWfromHOME (Docker)...
docker compose up -d --build
if errorlevel 1 (
  echo.
  echo Could not start. Is Docker Desktop running?
  pause
  exit /b 1
)
echo Opening http://localhost:3000 ...
start "" http://localhost:3000

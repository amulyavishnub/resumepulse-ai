@echo off
title ResumePulse AI - Resume Tracker
cd /d "%~dp0"

if not exist "backend\node_modules" (
    echo Installing backend dependencies...
    call npm --prefix backend install
)

echo.
echo Starting ResumePulse AI ...
echo Press Ctrl+C in this window to stop the server.
echo.

node backend\server.js --open
pause

@echo off
title RSI Project Launcher
echo Starting RSI Prediction Project...
start "RSI Backend" /D "%~dp0backend" cmd.exe /k run-backend.bat
start "RSI Frontend" /D "%~dp0frontend" cmd.exe /k run-frontend.bat
echo.
echo Backend:  http://localhost:8000
echo Frontend: http://localhost:3000
echo Keep the two opened windows running while using the app.
pause

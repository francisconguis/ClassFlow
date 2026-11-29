@echo off
title Google Classroom Clone - Expo Go
cd /d "%~dp0"

echo ==================================================
echo   Google Classroom Clone (iOS ^& Android - Expo Go)
echo ==================================================
echo.
echo Starting Expo development server...
echo Scan the QR code below with Expo Go on your phone.
echo.

call npx.cmd expo start

if errorlevel 1 (
    echo.
    echo [ERROR] Expo exited with an error.
    pause
)

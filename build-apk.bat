@echo off
title Build Standalone Android APK - Google Classroom Clone
cd /d "%~dp0"

echo ============================================================
echo   Build Standalone Android APK (No Expo Go Needed!)
echo ============================================================
echo.
echo This uses Expo EAS Cloud Build to generate an installable .apk
echo file with your custom Google Classroom app icon.
echo.
echo Note: On first run, EAS will prompt you to log in to a free
echo Expo account (expo.dev) and link this project.
echo.

call npx.cmd eas-cli build --platform android --profile preview

echo.
pause

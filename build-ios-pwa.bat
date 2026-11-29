@echo off
title Build iOS Home-Screen PWA - Google Classroom Clone
cd /d "%~dp0"

echo ============================================================
echo   Build iOS Home-Screen PWA (Free, No Expo Go, No Mac!)
echo ============================================================
echo.
echo Step 1/2: Exporting Expo Web production bundle...
call npx.cmd expo export --platform web
if errorlevel 1 (
    echo [ERROR] Web export failed.
    pause
    exit /b 1
)

echo.
echo Step 2/2: Injecting iOS Safari full-screen ^& home-screen icon tags...
node scripts\inject-pwa-tags.js
if errorlevel 1 (
    echo [ERROR] Failed to inject PWA tags.
    pause
    exit /b 1
)

echo.
echo ============================================================
echo   DONE! Your deployable iOS PWA is ready in the "dist" folder.
echo.
echo   Easiest free deploy (takes 10 seconds):
echo   1. Go to https://app.netlify.com/drop
echo   2. Drag and drop the "dist" folder onto the page
echo   3. Open the HTTPS link in Safari on your iPhone
echo   4. Tap Share -^> "Add to Home Screen"
echo ============================================================
echo.
pause

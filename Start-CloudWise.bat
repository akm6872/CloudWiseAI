@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required to securely run admin sign-in.
  echo Install Node.js, then double-click this file again.
  pause
  exit /b 1
)
if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo Created an optional .env settings file from .env.example.
  echo.
  pause
)
echo CloudWise is starting. Keep this window open.
echo Open http://localhost:3000 in your browser.
echo.
npm start
pause

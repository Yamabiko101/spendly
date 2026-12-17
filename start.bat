@echo off
rem Start Spendly (Windows): prepares everything, then runs the API and the web app.
rem Open http://localhost:5173 and click "Try the demo account". Stop with Ctrl+C.
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get version 22 or newer at https://nodejs.org
  pause
  exit /b 1
)

node scripts\setup.mjs || (pause & exit /b 1)
npm run dev

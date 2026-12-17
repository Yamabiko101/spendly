@echo off
rem Run every test (Windows).
cd /d "%~dp0"
node scripts\setup.mjs || (pause & exit /b 1)
npm test

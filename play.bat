@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is needed: https://nodejs.org & pause & exit /b 1)
echo Trapanotto Downhill Skate is open in your browser. Close this window to stop it.
node server.mjs --open
pause

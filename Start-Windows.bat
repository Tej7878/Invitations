@echo off
cd /d "%~dp0"
where node >nul 2>&1 || set "PATH=C:\Program Files\nodejs;%PATH%"
node server/index.js
pause

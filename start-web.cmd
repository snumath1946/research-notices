@echo off
cd /d "%~dp0"
set PORT=4190
start "" "http://127.0.0.1:%PORT%/"
node server.mjs
pause

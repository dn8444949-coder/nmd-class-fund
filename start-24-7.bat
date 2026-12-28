@echo off
title HYUTE Class Fund 24/7 Server
cd /d "%~dp0"
:loop
echo [%date% %time%] Starting HYUTE Class Fund server on port 3456...
node server.mjs
echo [%date% %time%] Server stopped. Restarting in 3 seconds...
timeout /t 3 /nobreak >nul
goto loop

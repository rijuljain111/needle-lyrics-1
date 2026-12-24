@echo off
title Needle Live Lyrics
cd /d "%~dp0"
start "" /b cmd /c "timeout /t 1 /nobreak >nul & start http://127.0.0.1:4720"
node server.mjs

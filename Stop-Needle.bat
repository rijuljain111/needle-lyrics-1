@echo off
title Stop Needle Live Lyrics
powershell -NoProfile -Command "$me = $PID; Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $me -and $_.Name -eq 'node.exe' -and $_.CommandLine -like '*needle-lyrics*server.mjs*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }; Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $me -and $_.Name -eq 'powershell.exe' -and $_.CommandLine -like '*smtc-watcher.ps1*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }"
echo Needle background watcher stopped.
pause

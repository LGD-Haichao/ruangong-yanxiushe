@echo off
cd /d "%~dp0"
start powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 1; Start-Process 'http://127.0.0.1:8123/'"
python -m http.server 8123 --bind 127.0.0.1

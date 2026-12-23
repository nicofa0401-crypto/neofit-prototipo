@echo off
rem Abre o NeoFit neste computador. A janela minimizada do servidor precisa ficar aberta.
cd /d "%~dp0"
curl -s -f -m 3 -o nul http://localhost:8787/api/health && goto abrir
start "Servidor NeoFit" /min cmd /k node server\index.js
timeout /t 3 /nobreak >nul 2>&1 || ping -n 4 127.0.0.1 >nul
:abrir
start "" http://localhost:8787

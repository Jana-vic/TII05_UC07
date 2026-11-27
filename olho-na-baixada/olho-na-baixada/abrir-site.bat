@echo off
title De Olho na PG - servidor local
cd /d "%~dp0"
echo.
echo Abrindo o site em http://localhost:8000 ...
echo (Deixe esta janela aberta. Para fechar o site, feche esta janela.)
echo.
start "" http://localhost:8000
where python >nul 2>nul && (python -m http.server 8000 & goto :fim)
where py >nul 2>nul && (py -m http.server 8000 & goto :fim)
where npx >nul 2>nul && (npx --yes serve -l 8000 . & goto :fim)
echo Nao achei Python nem Node neste computador.
echo Use o VS Code: botao direito em index.html ^> Open with Live Server.
pause
:fim

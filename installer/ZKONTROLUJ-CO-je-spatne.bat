@echo off
setlocal EnableExtensions
chcp 65001 >nul 2>nul
title Mixer Bridge - kontrola
cd /d "%~dp0"

echo.
echo  ============================================================
echo    KONTROLA - co presne nefunguje
echo  ============================================================
echo.
echo  Nech bezet START-HERE.bat v druhem okne a pak pokracuj.
echo  Az to dobehne, oznac cely vypis mysi, zkopiruj ^(Ctrl+C^)
echo  a posli ho.
echo.
pause
echo.

set "PYCMD="
py -3 -c "import sys" >nul 2>nul && set "PYCMD=py -3"
if not defined PYCMD (
    python -c "import sys" >nul 2>nul && set "PYCMD=python"
)

if not defined PYCMD (
    echo  [FAIL] Python vubec neni nainstalovany.
    echo         Spust nejdriv START-HERE.bat - nabidne instalaci.
    echo.
    pause
    exit /b 1
)

%PYCMD% mixer-bridge.pyz --selftest

echo.
echo  ============================================================
echo   Hotovo. Zkopiruj cely tenhle vypis a posli ho.
echo  ============================================================
echo.
pause

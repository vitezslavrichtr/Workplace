@echo off
setlocal EnableExtensions
chcp 65001 >nul 2>nul
title App Volume Mixer - odinstalace
cd /d "%~dp0"

echo.
echo  ============================================================
echo    ODINSTALOVAT APP VOLUME MIXER
echo  ============================================================
echo.
echo  Zastavi most, zrusi jeho spousteni po prihlaseni a smaze
echo  nainstalovane soubory.
echo.
echo  Widget v iCUE tim nezmizi - ten odeber primo v iCUE.
echo.

choice /c AN /n /m "  Opravdu odinstalovat? [A/N] "
echo.
if errorlevel 2 exit /b 0

set "PYCMD="
py -3 -c "import sys" >nul 2>nul && set "PYCMD=py -3"
if not defined PYCMD (
    python -c "import sys" >nul 2>nul && set "PYCMD=python"
)

if not defined PYCMD (
    echo  Python uz na pocitaci neni, tak rusim aspon ulohu...
    schtasks /End /TN "AppVolumeMixer" >nul 2>nul
    schtasks /Delete /TN "AppVolumeMixer" /F
    echo.
    pause
    exit /b 0
)

%PYCMD% mixer-bridge.pyz --uninstall

echo.
pause
exit /b 0

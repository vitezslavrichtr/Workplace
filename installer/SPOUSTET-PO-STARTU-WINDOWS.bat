@echo off
setlocal EnableExtensions
chcp 65001 >nul 2>nul
title Mixer Bridge - spousteni po startu Windows
cd /d "%~dp0"

echo.
echo  ============================================================
echo    SPOUSTENI PO STARTU WINDOWS
echo  ============================================================
echo.
echo  Zaridi, aby se Mixer Bridge spustil sam po zapnuti pocitace,
echo  a to bez cerneho okna na obrazovce.
echo.
echo   [1] Zapnout
echo   [2] Vypnout
echo   [3] Nic, jen zavrit
echo.

choice /c 123 /n /m "  Vyber 1, 2 nebo 3: "
echo.

if errorlevel 3 exit /b 0
if errorlevel 2 goto :remove
goto :add

:add
set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
set "VBS=%STARTUP%\MixerBridge.vbs"

REM Maly zavadec, ktery spusti most bez okna konzole.
> "%VBS%" echo Set shell = CreateObject("WScript.Shell")
>>"%VBS%" echo shell.CurrentDirectory = "%~dp0"
>>"%VBS%" echo shell.Run "pythonw ""%~dp0mixer-bridge.pyz""", 0, False

if exist "%VBS%" (
    echo  Hotovo. Mixer Bridge se ted spusti sam po startu Windows.
    echo.
    echo  Poznamka: pri uplne prvni instalaci musis jeste jednou
    echo  spustit START-HERE.bat, aby se doinstalovaly soucastky.
) else (
    echo  Nepodarilo se to zapsat do slozky po spusteni.
)
echo.
pause
exit /b 0

:remove
set "VBS=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\MixerBridge.vbs"
if exist "%VBS%" (
    del "%VBS%"
    echo  Vypnuto. Mixer Bridge se uz sam spoustet nebude.
) else (
    echo  Nebylo zapnute, neni co vypinat.
)
echo.
pause
exit /b 0

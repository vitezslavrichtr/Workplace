@echo off
setlocal EnableExtensions
chcp 65001 >nul 2>nul
title App Volume Mixer - instalace
cd /d "%~dp0"

echo.
echo  ============================================================
echo    APP VOLUME MIXER
echo    Jednorazova instalace
echo  ============================================================
echo.
echo  Tohle spustis JEDNOU. Pak uz se o nic starat nemusis -
echo  most se bude spoustet sam pri kazdem prihlaseni do Windows,
echo  na pozadi a bez okna.
echo.

REM ---------------------------------------------------------------
REM  Krok 1 - najit Python
REM ---------------------------------------------------------------
echo  [1/4] Hledam Python...

set "PYCMD="
py -3 -c "import sys" >nul 2>nul && set "PYCMD=py -3"
if not defined PYCMD (
    python -c "import sys" >nul 2>nul && set "PYCMD=python"
)

if defined PYCMD goto :have_python

echo        Python na tomhle pocitaci neni. Zkusim ho nainstalovat.
echo.

where winget >nul 2>nul
if errorlevel 1 goto :python_manual

echo        Instaluji Python pres winget, chvili to potrva...
winget install -e --id Python.Python.3.12 --silent --accept-package-agreements --accept-source-agreements
echo.

py -3 -c "import sys" >nul 2>nul && set "PYCMD=py -3"
if not defined PYCMD (
    python -c "import sys" >nul 2>nul && set "PYCMD=python"
)
REM Putting the folder on PATH (rather than storing the full exe path) keeps
REM this working for user names that contain spaces.
if not defined PYCMD (
    for %%V in (313 312 311 310) do (
        if not defined PYCMD (
            if exist "%LOCALAPPDATA%\Programs\Python\Python%%V\python.exe" (
                set "PATH=%LOCALAPPDATA%\Programs\Python\Python%%V;%PATH%"
                set "PYCMD=python"
            )
        )
    )
)
if defined PYCMD goto :have_python

echo.
echo  ------------------------------------------------------------
echo   Python se nainstaloval, ale Windows ho v tomhle okne jeste
echo   nevidi. Zavri tohle okno a spust START-HERE.bat znovu.
echo  ------------------------------------------------------------
echo.
pause
exit /b 0

:python_manual
echo.
echo  ------------------------------------------------------------
echo   Musis jednou nainstalovat Python. Otevru ti stranku.
echo.
echo   1^) Klikni na zlute tlacitko "Download Python"
echo   2^) Spust stazeny soubor
echo   3^) DULEZITE: dole zaskrtni "Add python.exe to PATH"
echo   4^) Klikni "Install Now" a pockej na konec
echo   5^) Pak spust znovu tenhle START-HERE.bat
echo  ------------------------------------------------------------
echo.
start "" "https://www.python.org/downloads/"
pause
exit /b 0

:have_python
echo        Python nalezen. OK
echo.

REM ---------------------------------------------------------------
REM  Krok 2 - doinstalovat co je potreba
REM ---------------------------------------------------------------
echo  [2/4] Kontroluji potrebne soucastky...

%PYCMD% -c "import pycaw, comtypes, psutil" >nul 2>nul
if not errorlevel 1 goto :deps_ok

echo        Chybi, instaluji ^(jednorazove, chvili to potrva^)...
%PYCMD% -m pip install --upgrade --quiet pip
%PYCMD% -m pip install --quiet pycaw comtypes psutil
if errorlevel 1 goto :deps_failed

REM Volitelne - skutecne ikony aplikaci misto pismenek
%PYCMD% -m pip install --quiet pywin32 Pillow >nul 2>nul

%PYCMD% -c "import pycaw, comtypes, psutil" >nul 2>nul
if errorlevel 1 goto :deps_failed

:deps_ok
echo        Vsechno je pripravene. OK
echo.

REM ---------------------------------------------------------------
REM  Krok 3 - nainstalovat na pozadi natrvalo
REM ---------------------------------------------------------------
echo  [3/4] Instaluji most na pozadi...
echo.

%PYCMD% mixer-bridge.pyz --install
if errorlevel 1 goto :install_failed

echo.

REM ---------------------------------------------------------------
REM  Krok 4 - widget do iCUE
REM ---------------------------------------------------------------
echo  [4/4] Widget do iCUE
echo.

if not exist "app-volume-mixer.icuewidget" goto :done

choice /c AN /n /m "  Pridat widget do iCUE hned ted? [A/N] "
echo.
if errorlevel 2 goto :done
start "" "app-volume-mixer.icuewidget"
echo        iCUE by se melo ozvat a nabidnout pridani widgetu.
echo.

:done
echo  ============================================================
echo   HOTOVO.
echo.
echo   Most bezi na pozadi a nastartuje sam pri kazdem prihlaseni.
echo   Tenhle soubor uz spoustet nemusis. Zadne okno nechavej
echo   otevrene - muzes tohle zavrit.
echo.
echo   V iCUE pretahni widget "App Volume Mixer" na XENEON EDGE.
echo   Behem par sekund se pripoji sam.
echo.
echo   Chces hlasitost jednotlivych panelu prohlizece?
echo   Podivej se do NAVOD.txt na KROK 3 ^(nepovinne^).
echo  ============================================================
echo.
pause
exit /b 0

:deps_failed
echo.
echo  ------------------------------------------------------------
echo   Soucastky se nepodarilo nainstalovat.
echo   Nejcasteji pomuze pripojeni k internetu a spusteni znovu.
echo.
echo   Kdyz to nepujde, spust ZKONTROLUJ-CO-je-spatne.bat
echo   a posli mi cely vypis.
echo  ------------------------------------------------------------
echo.
pause
exit /b 1

:install_failed
echo.
echo  ------------------------------------------------------------
echo   Instalace na pozadi se nepodarila. Duvod je vypsany vyse.
echo.
echo   Spust ZKONTROLUJ-CO-je-spatne.bat a posli mi cely vypis.
echo  ------------------------------------------------------------
echo.
pause
exit /b 1

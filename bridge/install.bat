@echo off
REM Installs the Python packages Mixer Bridge needs.
setlocal
cd /d "%~dp0"

where py >nul 2>nul
if errorlevel 1 (
    echo Python launcher not found. Install Python 3.9 or newer from python.org
    echo and make sure "Add python.exe to PATH" is ticked.
    pause
    exit /b 1
)

echo Installing required packages...
py -3 -m pip install --upgrade pip
py -3 -m pip install -r requirements.txt || goto :failed

echo.
choice /m "Also install optional packages for real application icons"
if errorlevel 2 goto :done
py -3 -m pip install -r requirements-icons.txt

:done
echo.
echo Done. Start the bridge with run.bat
pause
exit /b 0

:failed
echo.
echo Installation failed. See the messages above.
pause
exit /b 1

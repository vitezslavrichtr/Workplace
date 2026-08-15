@echo off
REM Diagnoses why the widget cannot reach Mixer Bridge.
REM Run this while run.bat is going.
setlocal
cd /d "%~dp0"
py -3 selftest.py %*
pause

@echo off
REM Starts Mixer Bridge. Leave this window open while you use the widget.
REM Pass extra options straight through, e.g.:  run.bat --port 51999
setlocal
cd /d "%~dp0"
py -3 mixer_bridge.py %*
if errorlevel 1 pause

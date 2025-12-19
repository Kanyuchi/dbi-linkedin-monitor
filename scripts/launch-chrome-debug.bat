@echo off
REM Launch Chrome with Remote Debugging for Claude Code Integration
REM This enables Chrome DevTools Protocol access on port 9222

echo.
echo ========================================
echo  Chrome DevTools Remote Debugging
echo ========================================
echo.
echo Starting Chrome with remote debugging enabled...
echo Port: 9222
echo.

REM Create user data directory if it doesn't exist
if not exist "%USERPROFILE%\.chrome-debug-profile" mkdir "%USERPROFILE%\.chrome-debug-profile"

REM Launch Chrome with remote debugging
REM Adjust the Chrome path based on your installation
set CHROME_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"

REM Check if Chrome exists at default location
if not exist %CHROME_PATH% (
    set CHROME_PATH="C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
)

if not exist %CHROME_PATH% (
    echo ERROR: Chrome not found at default location
    echo Please update CHROME_PATH in this script
    pause
    exit /b 1
)

REM Launch Chrome
%CHROME_PATH% --remote-debugging-port=9222 --user-data-dir="%USERPROFILE%\.chrome-debug-profile"

echo.
echo Chrome closed. Press any key to exit...
pause > nul

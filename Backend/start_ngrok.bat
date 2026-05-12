@echo off
echo ========================================
echo Starting Ngrok for Backend...
echo ========================================

rem Path to ngrok
set NGROK_PATH=d:\Backend\ngrok\ngrok.exe

if not exist "%NGROK_PATH%" (
    echo Error: ngrok.exe not found at %NGROK_PATH%
    echo Please move the ngrok folder/executable to d:\Backend\ngrok\
    pause
    exit /b
)

echo Starting tunnel on port 8000...
"%NGROK_PATH%" http 8000
pause

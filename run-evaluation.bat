@echo off
setlocal
cd /d "%~dp0"
title Evaluation

if not exist .env (
  echo [ERROR] Run run-example.bat first. It creates the .env file for your key.
  goto end
)
if not exist node_modules call npm ci
echo This takes about 20 to 40 minutes. You can stop it with Ctrl+C and run it again later: finished cases are kept.
echo.
call npm run eval
call npm run -s eval:report
start "" notepad eval\RESULTS.md

:end
pause

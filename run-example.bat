@echo off
setlocal
cd /d "%~dp0"
title Test failure investigator

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js is not installed. Get it from https://nodejs.org
  goto end
)
if not exist node_modules call npm ci
if not exist .env (
  copy .env.example .env >nul
  echo A file named .env was created. Put your key in it, save it, close Notepad, and run this file again.
  start "" notepad .env
  goto end
)
call npm run investigate -- example/results.json
if not errorlevel 1 start "" notepad investigation\report.md

:end
pause

@echo off
title CARDIOGUARD AI Launcher
cd /d "%~dp0"

if not exist "backend\node_modules" (
  echo Installing backend dependencies...
  call npm --prefix backend install
)

if not exist "frontend\node_modules" (
  echo Installing frontend dependencies...
  call npm --prefix frontend install
)

if not exist "frontend\dist" (
  echo Building React frontend...
  call npm --prefix frontend run build
)

echo Starting CARDIOGUARD AI on http://localhost:5050 ...
start "" http://localhost:5050
npm --prefix backend start

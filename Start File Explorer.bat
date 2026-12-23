@echo off
cd /d "%~dp0"
if exist "node_modules\electron\dist\electron.exe" (
  start "" "node_modules\electron\dist\electron.exe" .
) else (
  echo First run: installing Electron. This needs internet for a few minutes...
  call npm install
  if errorlevel 1 (
    echo Install failed. Check that Node.js is installed and the internet works.
    pause
    exit /b 1
  )
  start "" "node_modules\electron\dist\electron.exe" .
)

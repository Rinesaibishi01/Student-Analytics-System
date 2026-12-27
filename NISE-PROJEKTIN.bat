@echo off
title Studentix
cd /d "%~dp0"

netstat -ano | findstr /r /c:":3306 .*LISTENING" >nul
if errorlevel 1 (
  echo MySQL nuk eshte i ndezur. Hape XAMPP, shtyp Start te MySQL dhe provo perseri.
  pause
  exit /b 1
)

if not exist backend\node_modules (
  pushd backend
  call npm install
  popd
)
if not exist frontend\node_modules (
  pushd frontend
  call npm install
  popd
)

echo Po mbyllen serveret e vjeter te Studentix...
for %%P in (5000 5173) do (
  for /f "tokens=5" %%I in ('netstat -ano ^| findstr /r /c:":%%P .*LISTENING"') do (
    tasklist /fi "PID eq %%I" | findstr /i "node.exe" >nul && taskkill /f /pid %%I >nul 2>nul
  )
)
timeout /t 2 /nobreak >nul

pushd backend
call npm run setup
if errorlevel 1 (
  popd
  echo Pergatitja deshtoi. Lexo gabimin me lart.
  pause
  exit /b 1
)
popd
start "Studentix backend" /d "%~dp0backend" cmd /k npm start
start "Studentix frontend" /d "%~dp0frontend" cmd /k npm run dev

echo Po hapet Studentix...
timeout /t 6 /nobreak >nul
start "" http://localhost:5173

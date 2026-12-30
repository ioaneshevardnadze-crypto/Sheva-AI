@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Daayene Node.js: https://nodejs.org & pause & exit /b)
if not exist .env (copy .env.example .env >nul & echo Chaswere API gasagebi, shemdeg SAVE da daxure Notepad & notepad .env)
start "" /b cmd /c "timeout /t 2 >nul & start http://localhost:3000"
node server.js
pause

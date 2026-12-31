@echo off
cd /d "%~dp0"
if not exist dist\server.js (echo Run npm ci and npm run build first. & pause & exit /b 1)
node tools\launch-demo.mjs
if errorlevel 1 pause

@echo off
rem Rapido y Explosiones: cierra lo anterior, levanta servidor y juego, y abre el navegador.
rem   iniciar.bat [--produccion] [--sin-navegador]
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Falta Node.js. Se baja de https://nodejs.org
  pause
  exit /b 1
)
node "%~dp0herramientas\arranque.mjs" %*
if errorlevel 1 pause

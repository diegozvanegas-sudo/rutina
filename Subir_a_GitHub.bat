@echo off
chcp 65001 >nul
title Subir rutina a GitHub
cd /d "%~dp0"

rem El repositorio es publico y cada subida publica la app. Por eso:
rem  - solo sube cambios de archivos que git ya conoce (nunca archivos sueltos nuevos)
rem  - si hay archivos nuevos de la app sin agregar, para
rem  - si una prueba o un tipo falla, para

echo === Cambios que se van a subir ===
git status --short --untracked-files=no
echo.

set "NUEVOS="
for /f "delims=" %%A in ('git ls-files --others --exclude-standard -- src public tests tools supabase .github') do set "NUEVOS=1"
if defined NUEVOS (
  echo *** Hay archivos nuevos de la app sin agregar. Pidale a Claude que suba el cambio: ***
  git ls-files --others --exclude-standard -- src public tests tools supabase .github
  pause
  exit /b 1
)

set "SI="
set /p SI=El repositorio es publico. Subir estos cambios? (S/N): 
if /i not "%SI%"=="S" exit /b 0

echo.
echo === Pruebas ===
call npm test
if errorlevel 1 goto error
call npm run tipos
if errorlevel 1 goto error

set "MSG="
set /p MSG=Describa el cambio (Enter = "Actualizacion"): 
if "%MSG%"=="" set "MSG=Actualizacion"

git add -u
git diff --cached --quiet || git commit -m "%MSG%"
if errorlevel 1 goto error

echo.
echo === Trayendo cambios de GitHub ===
git pull --rebase --autostash origin main
if errorlevel 1 goto error

echo.
echo === Subiendo a GitHub ===
git push origin main
if errorlevel 1 goto error

echo.
echo Listo: codigo subido a github.com/diegozvanegas-sudo/rutina (se publica sola en GitHub Pages)
pause
exit /b 0

:error
echo.
echo *** No se subio. Copie el mensaje de arriba y pidale ayuda a Claude. ***
pause
exit /b 1

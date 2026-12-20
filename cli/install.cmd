@echo off
setlocal
set "VERSION=1.0.3"
set "PACKAGE=neweffects-cli-%VERSION%.tgz"
set "SOURCE=https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/%PACKAGE%"
if /i "%~1"=="--local" set "SOURCE=%~dp0%PACKAGE%"
where node.exe >nul 2>&1 || goto :node
where npm.cmd >nul 2>&1 || goto :node
node.exe -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>20 || (a===20 && b>=3) ? 0 : 1)" || goto :node
echo Installing NewEffects CLI %VERSION% ...
call npm.cmd install -g --allow-remote=root --ignore-scripts "%SOURCE%"
if errorlevel 1 goto :failed
set "CLI_PREFIX="
for /f "delims=" %%I in ('npm.cmd prefix -g') do set "CLI_PREFIX=%%I"
if not defined CLI_PREFIX goto :failed
if not exist "%CLI_PREFIX%\neweffects.cmd" goto :failed
set "PATH=%CLI_PREFIX%;%PATH%"
set "INSTALLED="
for /f "delims=" %%I in ('neweffects.cmd --version') do set "INSTALLED=%%I"
if not "%INSTALLED%"=="%VERSION%" goto :failed
echo NewEffects %VERSION% installed. Run neweffects.cmd to start.
where ffplay.exe >nul 2>&1
if errorlevel 1 echo Playback requires FFplay. Install FFmpeg with ffplay and reopen the terminal.
if not defined CI pause
exit /b 0
:node
echo Install Node.js 20.3 or later with npm from https://nodejs.org/ and try again.
:failed
echo NewEffects installation failed. Check the message above.
if not defined CI pause
exit /b 1

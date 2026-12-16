@echo off
setlocal
cd /d "%~dp0"
echo AI4BD - one-time production connection. See NEON_BN.md first.
call npm ci --no-audit --no-fund --ignore-scripts
if errorlevel 1 goto finish
call npm run setup:neon
:finish
pause

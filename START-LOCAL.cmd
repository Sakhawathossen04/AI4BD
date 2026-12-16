@echo off
setlocal
cd /d "%~dp0"
echo Open http://localhost:3000/portals after the server starts.
echo Sample data only. Stopping this server removes the sample database.
set PORT=3000
node scripts/demo.mjs
pause

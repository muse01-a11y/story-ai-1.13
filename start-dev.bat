@echo off
echo Starting StoryForge AI dev server...
echo.
cd /d %~dp0
call npm.cmd run dev
pause

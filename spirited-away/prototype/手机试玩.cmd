@echo off
chcp 65001 >nul
node "%~dp0phone.cjs" --open
if errorlevel 1 pause

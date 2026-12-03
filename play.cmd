@echo off
setlocal
set "demo=%~dp0output\fox_spring\spring.html"
if not exist "%demo%" (
    python "%~dp0scene\fox_spring\build.py"
    if errorlevel 1 (
        echo Build failed. Please check that Python 3 is installed.
        pause
        exit /b 1
    )
)
start "" "%demo%"

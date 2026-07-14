@echo off

echo Starting FastAPI Backend...
cd /d "%~dp0"
start cmd /k ".venv\Scripts\uvicorn.exe main:app --reload --port 8000"

echo Starting Custom HTML Frontend...
cd /d "%~dp0frontend"
start cmd /k "..\.venv\Scripts\python.exe -m http.server 8501"

echo Servers are starting in new windows.

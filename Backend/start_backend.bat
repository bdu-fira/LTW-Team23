@echo off
echo Starting FastAPI Backend...
rem Check if venv exists, if not create it and install requirements
if not exist venv (
    echo Creating virtual environment...
    python -m venv venv
)
call venv\Scripts\activate
echo Checking and installing requirements...
pip install -r requirements.txt

echo Starting server on http://0.0.0.0:8000
uvicorn main:sio_app --host 0.0.0.0 --port 8000 --reload
pause

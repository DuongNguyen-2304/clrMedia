@echo off
title AI Watermark Remover ^& 4K Upscaler
cd /d "%~dp0"

echo =======================================================
echo    AI WATERMARK REMOVER ^& 4K SUPERSAMPLING (GRADIO)
echo =======================================================
echo.

set COMFY_PYTHON=D:\Comfy-Desktop\ComfyUI-Installs\ComfyUI\ComfyUI\.venv\Scripts\python.exe

if exist "%COMFY_PYTHON%" (
    echo [OK] Phat hien moi truong Python ho tro CUDA NVIDIA tai:
    echo      %COMFY_PYTHON%
    set PY_CMD="%COMFY_PYTHON%"
) else (
    echo [INFO] Su dung Python he thong mac dinh:
    set PY_CMD=python
)

echo.
echo [1/2] Dang kiem tra va cai dat thu vien phu tro (Gradio, OpenCV, Pillow)...
%PY_CMD% -m pip install gradio opencv-python Pillow numpy tqdm

echo.
echo [2/2] Dang khoi chay Web UI...
echo Ung dung se tu dong mo tren trinh duyet tai dia chi: http://127.0.0.1:7860
echo.
%PY_CMD% app.py

pause

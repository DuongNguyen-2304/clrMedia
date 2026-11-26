import time, subprocess, sys, os

python_exe = r"D:\Comfy-Desktop\ComfyUI-Installs\ComfyUI\ComfyUI\.venv\Scripts\python.exe"
cwd = r"C:\Users\Admin\.gemini\antigravity\scratch\watermark-remover-4k"

while True:
    print(f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] Starting ClearMedia backend server daemon...", flush=True)
    proc = subprocess.Popen([python_exe, "app.py"], cwd=cwd)
    code = proc.wait()
    print(f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] Backend process exited with code {code}. Auto-restarting in 2s...", flush=True)
    time.sleep(2)

@echo off
REM PromptForge Python Dependencies Installation Script (Windows)
REM This script helps you install Python dependencies for PromptForge

echo ==========================================
echo PromptForge Python Dependencies Installer
echo ==========================================
echo.

REM Check Python
echo Checking Python version...
python --version >nul 2>&1
if errorlevel 1 (
    echo Error: Python not found!
    echo Please install Python 3.8-3.11 from https://www.python.org/
    pause
    exit /b 1
)

for /f "tokens=2" %%i in ('python --version 2^>^&1') do set PYTHON_VERSION=%%i
echo Found Python %PYTHON_VERSION%

REM Check pip
echo Checking pip...
python -m pip --version >nul 2>&1
if errorlevel 1 (
    echo Error: pip not found!
    echo Please install pip: python -m ensurepip --upgrade
    pause
    exit /b 1
)
echo pip is available
echo.

REM Ask user for installation type
echo Choose installation type:
echo 1) CPU Only (works on any system, slower)
echo 2) CUDA 11.8 (for NVIDIA GPUs)
echo 3) CUDA 12.1 (for newer NVIDIA GPUs)
echo 4) Skip PyTorch (already installed)
echo.
set /p choice="Enter choice [1-4]: "

if "%choice%"=="1" (
    echo.
    echo Installing PyTorch (CPU)...
    python -m pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu
) else if "%choice%"=="2" (
    echo.
    echo Installing PyTorch (CUDA 11.8)...
    python -m pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
) else if "%choice%"=="3" (
    echo.
    echo Installing PyTorch (CUDA 12.1)...
    python -m pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu121
) else if "%choice%"=="4" (
    echo.
    echo Skipping PyTorch installation...
) else (
    echo Invalid choice. Exiting.
    pause
    exit /b 1
)

REM Install other dependencies
echo.
echo Installing other dependencies...
python -m pip install -r requirements.txt

REM Install ComfyUI dependencies
echo.
echo Installing ComfyUI dependencies...
if exist "ComfyUI-master" (
    cd ComfyUI-master
    python -m pip install -r requirements.txt
    cd ..
    echo ComfyUI dependencies installed
) else (
    echo Warning: ComfyUI-master directory not found
    echo   Some features may not work without ComfyUI
)

REM Verify installation
echo.
echo Verifying installation...
python -c "import torch; print('PyTorch:', torch.__version__); print('CUDA available:', torch.cuda.is_available())" 2>nul || echo PyTorch verification failed
python -c "import PIL; print('Pillow installed')" 2>nul || echo Pillow verification failed
python -c "import numpy; print('NumPy installed')" 2>nul || echo NumPy verification failed

echo.
echo ==========================================
echo Installation complete!
echo ==========================================
echo.
echo Next steps:
echo 1. Start the app: npm start
echo 2. Go to Workflow tab
echo 3. Start creating workflows!
echo.
echo If you encounter issues:
echo - Check the console for errors
echo - See INSTALL_PYTHON_DEPENDENCIES.md for troubleshooting
echo - Try: pip install --upgrade -r requirements.txt
echo.
pause

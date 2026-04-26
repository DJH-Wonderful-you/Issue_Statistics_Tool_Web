@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ========================================
echo 研发测试问题统计工具 V1.7
echo 开发者：邓景华
echo ========================================
echo.
echo 正在启动应用...
echo.

if not exist ".venv\Scripts\python.exe" (
    echo 未找到虚拟环境 Python：.venv\Scripts\python.exe
    echo 请先创建虚拟环境并安装依赖：
    echo   python -m venv .venv
    echo   .venv\Scripts\pip.exe install -r requirements.txt
    echo.
    pause
    exit /b 1
)

".venv\Scripts\python.exe" app.py

pause

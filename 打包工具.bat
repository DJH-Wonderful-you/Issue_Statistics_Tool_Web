@echo off
chcp 65001 >nul

echo ========================================
echo   研发测试问题统计工具 V1.6
echo   打包工具
echo ========================================
echo.

REM 检查虚拟环境
if not exist ".venv\Scripts\python.exe" (
    echo ❌ 错误：未找到虚拟环境
    echo.
    echo 请先创建虚拟环境：
    echo   python -m venv .venv
    echo   .venv\Scripts\activate
    echo   pip install -r requirements.txt
    echo.
    pause
    exit /b 1
)

echo 使用虚拟环境中的 Python 进行打包...
echo.

REM 运行打包脚本
.venv\Scripts\python.exe build_exe.py

if errorlevel 1 (
    echo.
    echo ❌ 打包失败
    echo.
    pause
    exit /b 1
)

echo.
echo ========================================
echo   打包完成！
echo ========================================
echo.
echo 发布包位置: dist\研发测试问题统计工具_V1.6_发布包
echo.
echo 可以将该文件夹打包成 ZIP 分发给用户
echo.
pause

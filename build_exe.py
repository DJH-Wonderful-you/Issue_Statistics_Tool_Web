"""
研发测试问题统计工具 V1.7 - 打包脚本
使用虚拟环境中的 PyInstaller 进行打包
"""

import os
import sys
import shutil
import subprocess
from pathlib import Path

# 项目信息
APP_NAME = "研发测试问题统计工具"
VERSION = "V1.7"
RELEASE_DATE = "2026-04-26"

# 路径配置
PROJECT_ROOT = Path(__file__).parent
VENV_PYTHON = PROJECT_ROOT / ".venv" / "Scripts" / "python.exe"
VENV_PYINSTALLER = PROJECT_ROOT / ".venv" / "Scripts" / "pyinstaller.exe"
DIST_DIR = PROJECT_ROOT / "dist"
BUILD_DIR = PROJECT_ROOT / "build"
RELEASE_DIR = DIST_DIR / f"{APP_NAME}_{VERSION}_发布包"

def print_header(text):
    """打印标题"""
    print("\n" + "=" * 60)
    print(f"  {text}")
    print("=" * 60 + "\n")

def check_venv():
    """检查虚拟环境"""
    print_header("检查虚拟环境")
    
    if not VENV_PYTHON.exists():
        print("❌ 错误：未找到虚拟环境")
        print(f"   请确保虚拟环境位于: {PROJECT_ROOT / '.venv'}")
        sys.exit(1)
    
    print(f"✓ 虚拟环境路径: {VENV_PYTHON}")
    
    # 检查 PyInstaller
    result = subprocess.run(
        [str(VENV_PYTHON), "-m", "pip", "show", "pyinstaller"],
        capture_output=True,
        text=True
    )
    
    if result.returncode != 0:
        print("❌ PyInstaller 未安装")
        print("   正在安装 PyInstaller...")
        
        install_result = subprocess.run(
            [str(VENV_PYTHON), "-m", "pip", "install", "pyinstaller", 
             "-i", "https://pypi.tuna.tsinghua.edu.cn/simple"],
            capture_output=True,
            text=True
        )
        
        if install_result.returncode != 0:
            print("❌ PyInstaller 安装失败")
            print(install_result.stderr)
            sys.exit(1)
        
        print("✓ PyInstaller 安装成功")
    else:
        print("✓ PyInstaller 已安装")

def clean_build():
    """清理旧的构建文件"""
    print_header("清理旧的构建文件")
    
    dirs_to_clean = [BUILD_DIR, DIST_DIR]
    
    for dir_path in dirs_to_clean:
        if dir_path.exists():
            print(f"删除: {dir_path}")
            shutil.rmtree(dir_path)
    
    print("✓ 清理完成")

def build_executable():
    """使用 PyInstaller 打包"""
    print_header("开始打包应用")
    
    # PyInstaller 参数
    # 注意：添加 --noupx 和 --bootloader-ignore-signals 可以减少杀毒软件误报
    pyinstaller_args = [
        str(VENV_PYTHON),
        "-m", "PyInstaller",
        "--name", APP_NAME,
        "--onefile",  # 打包成单个文件
        "--console",  # 显示控制台（用于查看日志）
        "--noupx",    # 不使用 UPX 压缩，减少杀毒软件误报
        "--clean",    # 清理临时文件
        "--noconfirm",  # 不询问确认
        "--add-data", f"templates{os.pathsep}templates",
        "--add-data", f"static{os.pathsep}static",
        "--hidden-import", "openpyxl",
        "--hidden-import", "openpyxl.cell._writer",
        "--hidden-import", "pandas",
        "--hidden-import", "xlsxwriter",
        "--collect-all", "openpyxl",
        "--collect-all", "xlsxwriter",
        "app.py"
    ]
    
    print("执行命令:")
    print(" ".join(pyinstaller_args))
    print()
    
    result = subprocess.run(pyinstaller_args)
    
    if result.returncode != 0:
        print("\n❌ 打包失败")
        sys.exit(1)
    
    print("\n✓ 打包成功")

def create_release_package():
    """创建发布包"""
    print_header("创建发布包")
    
    # 创建发布目录
    RELEASE_DIR.mkdir(parents=True, exist_ok=True)
    print(f"创建目录: {RELEASE_DIR}")
    
    # 复制可执行文件
    exe_file = DIST_DIR / f"{APP_NAME}.exe"
    if exe_file.exists():
        shutil.copy2(exe_file, RELEASE_DIR / f"{APP_NAME}.exe")
        print(f"✓ 复制: {APP_NAME}.exe")
    else:
        print(f"❌ 未找到可执行文件: {exe_file}")
        sys.exit(1)
    
    # 创建必要的目录
    (RELEASE_DIR / "output").mkdir(exist_ok=True)
    (RELEASE_DIR / "uploads").mkdir(exist_ok=True)
    print("✓ 创建: output 和 uploads 目录")
    
    # 复制示例文件（如果存在）
    sample_dir = PROJECT_ROOT / "single_Excel_spreadsheet"
    if sample_dir.exists():
        target_sample_dir = RELEASE_DIR / "示例文件"
        shutil.copytree(sample_dir, target_sample_dir, dirs_exist_ok=True)
        print("✓ 复制: 示例文件")
    
    # 创建使用说明
    create_user_manual()
    
    # 创建启动脚本
    create_start_script()
    
    print(f"\n✓ 发布包创建完成: {RELEASE_DIR}")

def create_user_manual():
    """创建使用说明文档"""
    manual_content = f"""# {APP_NAME} {VERSION} - 使用说明

## 版本信息
- **版本号**: {VERSION}
- **发布日期**: {RELEASE_DATE}
- **开发人员**: 邓景华

## 快速开始

### 1. 启动程序
双击 `{APP_NAME}.exe` 或 `启动工具.bat` 启动程序。

程序启动后会：
- 显示控制台窗口（显示运行日志）
- 自动在默认浏览器中打开应用界面（http://127.0.0.1:5000）

### 2. 上传文件
在"文件上传"标签页中：
- 点击"选择文件"或"选择文件夹"按钮
- 或直接拖拽 Excel 文件到上传区域
- 支持同时上传多个文件

### 3. 查看统计
在"数据可视化"标签页中：
- 单项目问题单统计：查看单个项目的问题分布
- 问题单状态统计：查看所有项目的状态统计
- open问题单超期统计：查看超期的open问题
- tracking问题单超期统计：查看超期的tracking问题
- 问题关闭率：按问题级别统计关闭情况

### 4. 导出报告
- 点击"生成状态统计报告"生成 Excel 报告
- 点击"生成超期统计报告"生成超期统计报告
- 在可视化界面中，每个板块都可以单独导出为 PDF 或 PNG

## Excel 文件格式要求

### 必需列
- **问题状态**: open、tracking 或 closed
- **责任人**: 问题负责人姓名
- **提单时间**: 日期格式（如 2025-12-25）

### 可选列
- **问题级别**: 提示、一般、严重或致命（用于问题关闭率统计）

### 文件命名建议
- 格式：`【项目名称】研发测试问题.xlsx`
- 示例：`【AF63R-1】研发测试问题.xlsx`

## 功能说明

### 1. 文件上传
- 支持 .xlsx 和 .xls 格式
- 支持单个或批量上传
- 支持拖拽上传
- 自动识别项目名称
- 上传的文件保存在 `uploads` 目录

### 2. 状态统计
- 统计各项目的 open、tracking、closed 数量
- 生成柱状图和表格
- 导出为 Excel 文件（保存在 `output` 目录）

### 3. 超期统计
- 按责任人统计超期问题
- 支持自定义超期阈值（默认 7、15、30 天）
- 分别统计 open 和 tracking 问题
- 生成柱状图和表格

### 4. 单项目统计
- 查看单个项目的详细统计
- 圆环图显示状态分布
- 堆叠柱状图显示各责任人的问题分布

### 5. 问题关闭率
- 按问题级别统计（提示、一般、严重、致命）
- 圆环图显示各级别的状态分布
- 支持项目选择

### 6. 导出功能
- **Excel 报告**: 包含图表和表格的完整报告
- **PDF 导出**: 高清晰度，适合打印和演示
- **PNG 导出**: 高分辨率图片，适合插入文档

### 7. 设置功能
- 自定义文件名和输出目录
- 自定义图表标题
- 自定义状态颜色
- 自定义超期阈值和颜色
- 支持默认色板、默认配色方案和自定义配色方案
- 支持从可视化页面与设置页面双向跳转
- 支持板块重置和全局重置

## 设置说明

### 输出设置
- **状态统计文件名**: 状态统计报告的文件名（留空使用默认）
- **open超期文件名**: open超期报告的文件名（留空使用默认）
- **tracking超期文件名**: tracking超期报告的文件名（留空使用默认）
- **输出目录**: 报告保存的目录（默认 output）

### 图表设置
每个统计板块都可以自定义：
- 图表标题
- 状态颜色（open、tracking、closed）
- 超期阈值和对应颜色

### 保存设置
- 点击"保存所有设置"按钮保存配置
- 设置保存在浏览器本地存储中
- 下次打开自动加载上次的设置

### 重置设置
- **板块重置**: 重置单个板块的设置
- **重置全部设置**: 恢复所有默认设置

## 注意事项

### 1. 数据安全
- 本工具完全在本地运行
- 不会上传数据到外部服务器
- 所有数据仅保存在本地

### 2. 文件管理
- 上传的文件保存在 `uploads` 目录
- 生成的报告保存在 `output` 目录
- 可以随时清空这些目录

### 3. 浏览器兼容性
- 推荐使用 Chrome、Edge 或 Firefox
- 需要启用 JavaScript
- 建议使用最新版本浏览器

### 4. 离线使用
- 工具支持完全离线运行
- 不需要网络连接
- 所有资源都已内置

### 5. 关闭程序
- 关闭浏览器标签页不会关闭程序
- 需要在控制台窗口中按 Ctrl+C 或直接关闭控制台窗口
- 程序运行期间请勿关闭后台窗口，关闭后网页功能将无法使用

## 常见问题

### Q1: 双击程序后没有反应？
**A**: 
- 检查是否被杀毒软件拦截
- 将程序添加到杀毒软件白名单
- 或临时关闭杀毒软件后再运行

### Q2: 浏览器没有自动打开？
**A**: 
- 手动打开浏览器
- 访问 http://127.0.0.1:5000
- 确保 5000 端口未被占用

### Q3: 上传文件后没有反应？
**A**: 
- 检查 Excel 文件格式是否正确
- 确保包含必需的列（问题状态、责任人、提单时间）
- 查看控制台窗口的错误信息

### Q4: 如何更新到新版本？
**A**: 
- 下载新版本的发布包
- 替换旧的 .exe 文件
- 设置会自动保留（保存在浏览器中）

## 技术支持

如遇到问题，请联系开发人员：邓景华

---

**{APP_NAME} {VERSION}**  
**发布日期**: {RELEASE_DATE}  
**版权所有** © 2026
"""
    
    manual_path = RELEASE_DIR / "使用说明.md"
    with open(manual_path, "w", encoding="utf-8") as f:
        f.write(manual_content)
    
    print("✓ 创建: 使用说明.md")

def create_start_script():
    """创建启动脚本"""
    script_content = f"""@echo off
chcp 65001 >nul
title {APP_NAME} {VERSION}

echo ========================================
echo   {APP_NAME} {VERSION}
echo ========================================
echo.
echo 正在启动程序...
echo.
echo 程序启动后会自动打开浏览器
echo 如果浏览器没有自动打开，请手动访问:
echo http://127.0.0.1:5000
echo.
echo 关闭此窗口将停止程序运行
echo ========================================
echo.

"{APP_NAME}.exe"

pause
"""
    
    script_path = RELEASE_DIR / "启动工具.bat"
    with open(script_path, "w", encoding="utf-8") as f:
        f.write(script_content)
    
    print("✓ 创建: 启动工具.bat")

def main():
    """主函数"""
    print_header(f"{APP_NAME} {VERSION} - 打包脚本")
    
    try:
        # 1. 检查虚拟环境
        check_venv()
        
        # 2. 清理旧文件
        clean_build()
        
        # 3. 打包应用
        build_executable()
        
        # 4. 创建发布包
        create_release_package()
        
        # 完成
        print_header("打包完成")
        print(f"✓ 发布包位置: {RELEASE_DIR}")
        print(f"✓ 可执行文件: {APP_NAME}.exe")
        print(f"✓ 使用说明: 使用说明.md")
        print(f"✓ 启动脚本: 启动工具.bat")
        print()
        print("现在可以将整个发布包文件夹打包成 ZIP 分发给用户")
        
    except KeyboardInterrupt:
        print("\n\n❌ 用户中断打包")
        sys.exit(1)
    except Exception as e:
        print(f"\n\n❌ 打包失败: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    main()

@echo off
chcp 65001 > nul
title 心语倾听 - 启动中...

echo ========================================
echo   心语倾听 - 启动脚本
echo ========================================
echo.

cd /d "%~dp0"

echo [信息] 当前目录: %cd%
echo.

if not exist "package.json" (
    echo [错误] 找不到 package.json！
    echo 请确保在正确的文件夹里运行
    echo.
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [1/2] 首次运行，正在安装依赖...
    echo.
    call npm install
    if %errorlevel% neq 0 (
        echo.
        echo [错误] 安装失败！
        echo.
        pause
        exit /b 1
    )
    echo.
    echo [完成] 依赖安装成功
    echo.
)

echo [2/2] 正在启动服务器...
echo.
echo ========================================
echo   🎉 服务器即将启动！
echo.
echo   请在浏览器中打开:
echo      http://localhost:3000
echo.
echo   提示: 不要关闭此窗口！
echo ========================================
echo.

node server.js

echo.
echo [信息] 服务器已停止
echo.
pause

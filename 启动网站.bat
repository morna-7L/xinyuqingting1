@echo off
chcp 65001 > nul
echo ========================================
echo   心语倾听 - 一键启动脚本
echo ========================================
echo.

cd /d "%~dp0"

echo [1/3] 检查是否已经安装过依赖...
if exist "node_modules" (
    echo   发现已安装的依赖，正在清理...
    rmdir /s /q node_modules
    del /f /q package-lock.json
    echo   ✓ 清理完成
) else (
    echo   ✓ 首次安装
)

echo.
echo [2/3] 正在安装依赖，请稍候...
echo   (这可能需要1-2分钟)
npm install

if %errorlevel% neq 0 (
    echo.
    echo ❌ 安装失败了！
    echo   请检查网络连接，或者按任意键重试...
    pause > nul
    goto :eof
)

echo.
echo [3/3] 启动服务器...
echo.
echo 🎉 服务器启动成功！
echo.
echo 请在浏览器中打开:
echo    http://localhost:3000
echo.
echo 按 Ctrl+C 可以停止服务器
echo ========================================
echo.

npm start

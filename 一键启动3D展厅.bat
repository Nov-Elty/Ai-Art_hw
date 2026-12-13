@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   正在启动《在生命有限的地方》3D 虚拟展厅...
echo   启动后会自动打开浏览器，关闭此窗口即可停止服务
echo ============================================
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://127.0.0.1:5173/"
call npm.cmd run dev
pause

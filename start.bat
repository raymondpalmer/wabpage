@echo off
REM 这个脚本用于 Windows 一键启动本地服务，不依赖 npm。
REM 用法：双击 start.bat，或在命令行执行 start.bat

REM %~dp0 表示当前脚本所在目录，确保总能定位到项目里的脚本文件。
set "SCRIPT_DIR=%~dp0"

REM 优先尝试 py（Windows 常见启动器），然后再尝试 python。
where py >nul 2>nul
if %errorlevel%==0 (
  REM %* 表示透传用户参数，例如：start.bat --port 6600
  py -3 "%SCRIPT_DIR%scripts\serve.py" %*
  goto :eof
)

where python >nul 2>nul
if %errorlevel%==0 (
  REM %* 表示透传用户参数，例如：start.bat --port 6600
  python "%SCRIPT_DIR%scripts\serve.py" %*
  goto :eof
)

echo 未检测到 Python，请先安装 Python 3。
pause

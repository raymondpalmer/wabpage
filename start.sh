#!/usr/bin/env bash

# 这个脚本用于 macOS / Linux 一键启动本地服务，不依赖 npm。
# 用法：在项目根目录执行 ./start.sh

set -e

# 解析当前脚本所在目录，保证从任意位置执行都能找到项目内脚本。
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# 优先使用 python3；如果不存在，再尝试 python。
if command -v python3 >/dev/null 2>&1; then
  # "$@" 表示透传用户输入的参数，例如：./start.sh --port 6600
  python3 "$SCRIPT_DIR/scripts/serve.py" "$@"
elif command -v python >/dev/null 2>&1; then
  # "$@" 表示透传用户输入的参数，例如：./start.sh --port 6600
  python "$SCRIPT_DIR/scripts/serve.py" "$@"
else
  echo "未检测到 Python，请先安装 Python 3。"
  exit 1
fi

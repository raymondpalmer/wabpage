#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
这是一个最小可用的静态文件服务器脚本。
作用：在项目根目录启动本地 HTTP 服务，方便浏览器正确加载前端资源。
"""

from __future__ import annotations

import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

# 项目根目录：当前文件是 scripts/serve.py，所以向上两级就是仓库根目录。
PROJECT_ROOT = Path(__file__).resolve().parent.parent


class ProjectStaticHandler(SimpleHTTPRequestHandler):
    """自定义请求处理器：固定把项目根目录作为静态资源目录。"""

    def __init__(self, *args, **kwargs):
        # 通过 directory 参数告诉服务器：所有文件都从项目根目录读取。
        super().__init__(*args, directory=str(PROJECT_ROOT), **kwargs)


class ReusableThreadingHTTPServer(ThreadingHTTPServer):
    """可复用端口的 HTTP 服务类，避免频繁重启时端口占用问题。"""

    # 在绑定端口前开启复用，减少“Address already in use”错误。
    allow_reuse_address = True


def parse_args() -> argparse.Namespace:
    """解析命令行参数，支持自定义 host/port。"""
    parser = argparse.ArgumentParser(
        description="启动 wabpage 的本地静态服务（默认地址 http://127.0.0.1:5500/index.html）"
    )
    parser.add_argument(
        "--host",
        default="127.0.0.1",
        help="监听地址，默认 127.0.0.1（仅本机可访问）。",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=5500,
        help="监听端口，默认 5500。",
    )
    parser.add_argument(
        "--no-open",
        action="store_true",
        help="不自动打开浏览器（默认会自动尝试打开）。",
    )
    return parser.parse_args()


def main() -> None:
    """程序入口：启动服务并保持运行，直到用户手动停止。"""
    args = parse_args()
    url = f"http://{args.host}:{args.port}/index.html"

    # 创建多线程 HTTP 服务，多个请求可以并发处理，体验更稳定。
    server = ReusableThreadingHTTPServer((args.host, args.port), ProjectStaticHandler)

    print(f"项目目录: {PROJECT_ROOT}")
    print(f"服务地址: {url}")
    print("按 Ctrl + C 可停止服务。")

    if not args.no_open:
        # 尝试自动打开默认浏览器；即使失败，也不影响服务正常启动。
        webbrowser.open(url)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        # 用户按下 Ctrl + C 时，优雅退出并释放端口。
        print("\n已停止本地服务。")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()

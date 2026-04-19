# 业务节点前端系统（前端原型）

这是一个纯前端实现的业务节点系统原型，覆盖以下页面：

- 登录页
- 首页 / 控制台
- 数据产品目录页
- 数据产品详情页
- 新增数据产品页
- 使用申请页
- 申请列表页（含审批进度）
- 审批中心页（卖方审批 / 管理员审批）
- 连接器状态页（预留）
- 日志审计页

## 下载后快速开始

默认不依赖 `npm`，直接使用 Python 启动（避免 `file://` 场景的脚本限制）：

1. 打开终端并进入项目目录：
   `cd wabpage`
2. 启动本地服务（两种方式任选一种）：
   - macOS / Linux：`./start.sh`
   - 通用方式：`python3 scripts/serve.py`
3. 浏览器访问：
   `http://127.0.0.1:5500/index.html`

如需改端口，可传参数，例如：`./start.sh --port 6600` 或 `python3 scripts/serve.py --port 6600`

> 页面默认加载 `data.legacy.js` 和 `app.legacy.js`。

## Windows 启动

Windows 用户可直接双击 `start.bat`，或在命令行执行：

`start.bat`

如需改端口：`start.bat --port 6600`

然后浏览器访问：`http://127.0.0.1:5500/index.html`

## 可选：使用 npm 启动

如果你的电脑安装了 Node.js / npm，也可以使用：

1. `npm install`
2. `npm run start`

## 演示账号

- 数据使用方：`zhangsan / 123456`
- 数据提供方：`lisi / 123456`
- 平台运营方：`admin / admin123`

## 说明

- 当前数据为前端模拟数据，位于 `data.js`。
- 产品、申请和日志记录会存入浏览器 `localStorage`，刷新后仍可保留。
- 申请流程为双阶段：`待卖方审批` -> `待管理员审批` -> `审核通过 / 管理员驳回`。
- 后续可将 `data.js` 替换为真实 API 请求。
- 原始开发脚本是：`data.js` + `app.js`。
- 页面入口脚本是：`data.legacy.js` + `app.legacy.js`（与主脚本保持同步）。

# 业务节点前端系统（前端原型）

这是一个纯前端实现的业务节点系统原型，覆盖以下页面：

- 登录页
- 首页 / 控制台
- 数据产品目录页
- 数据产品详情页
- 使用申请页
- 我的申请页
- 连接器状态页（预留）
- 日志审计页（预留）

## 本地使用

推荐使用本地 HTTP 服务打开（避免 `file://` 场景的脚本限制）：

1. 打开终端，执行：
   `python3 -m http.server 5500 --directory /Users/guyufan/Documents/GitHub/wabpage`
2. 浏览器访问：
   `http://127.0.0.1:5500/index.html`

> 页面已默认加载 `data.legacy.js` 和 `app.legacy.js`，兼容性比原始脚本更高。

## 演示账号

- 数据使用方：`zhangsan / 123456`
- 数据提供方：`lisi / 123456`
- 平台运营方：`admin / admin123`

## 说明

- 当前数据为前端模拟数据，位于 `data.js`。
- 申请记录会存入浏览器 `localStorage`，刷新后仍可保留。
- 后续可将 `data.js` 替换为真实 API 请求。
- 原始开发脚本是：`data.js` + `app.js`。
- 兼容版脚本是：`data.legacy.js` + `app.legacy.js`（由 Babel 转译生成）。
- 如需重新生成兼容脚本：`npm run build:legacy`

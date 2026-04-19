const http = require('http');
const fs = require('fs');
const path = require('path');

// 服务器监听地址，默认只监听本机，避免无意间暴露到局域网。
const host = process.env.HOST || '127.0.0.1';
// 服务器端口，支持通过环境变量 PORT 自定义；不传时默认 5500。
const port = Number(process.env.PORT) || 5500;
// 以当前执行命令的目录作为站点根目录，确保下载后在项目根目录运行即可。
const rootDir = process.cwd();

// 常见静态资源的响应类型，浏览器会根据它决定如何解析文件。
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

// 判断文件路径是否在项目根目录内，防止通过 ../ 访问到项目外文件。
function isPathInsideRoot(absolutePath) {
  const relativePath = path.relative(rootDir, absolutePath);
  return relativePath === '' || (!relativePath.startsWith('..') && !path.isAbsolute(relativePath));
}

// 把浏览器请求路径转换为本地文件路径。
function resolveFilePath(urlPathname) {
  // 解码 URL，像 %20 这样的内容会被还原为空格。
  const decodedPath = decodeURIComponent(urlPathname);
  // 兼容目录访问：访问 / 时自动映射到 /index.html。
  const requestPath = decodedPath === '/' ? '/index.html' : decodedPath;
  // 将请求路径拼接到项目根目录，得到绝对路径。
  const absolutePath = path.resolve(rootDir, `.${requestPath}`);
  return isPathInsideRoot(absolutePath) ? absolutePath : null;
}

const server = http.createServer((req, res) => {
  const requestUrl = new URL(req.url, `http://${req.headers.host || `${host}:${port}`}`);
  const filePath = resolveFilePath(requestUrl.pathname);

  // 如果请求路径越界（尝试访问项目目录外），直接拒绝。
  if (!filePath) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('403 Forbidden');
    return;
  }

  fs.stat(filePath, (statErr, stats) => {
    if (statErr) {
      // 文件不存在时返回 404，便于快速定位资源路径问题。
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }

    // 如果访问的是目录，自动尝试读取目录下的 index.html。
    const targetPath = stats.isDirectory() ? path.join(filePath, 'index.html') : filePath;

    fs.readFile(targetPath, (readErr, fileContent) => {
      if (readErr) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('500 Internal Server Error');
        return;
      }

      const extension = path.extname(targetPath).toLowerCase();
      const contentType = mimeTypes[extension] || 'application/octet-stream';

      res.writeHead(200, { 'Content-Type': contentType });
      res.end(fileContent);
    });
  });
});

server.listen(port, host, () => {
  // 打印访问地址，方便初学者直接复制到浏览器。
  console.log(`本地服务已启动: http://${host}:${port}/index.html`);
});


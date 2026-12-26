// 本机试玩：同时提供网页和联机服务器，允许不登录的访客。只监听 127.0.0.1，不要部署到公网。
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { createRoomServer } from './server.js';

const FILES = ['/index.html', '/app.js', '/style.css'];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const port = Number(process.env.PORT ?? 8790);

const server = createRoomServer({
  allowGuest: true,
  allowedOrigins: [`http://localhost:${port}`, `http://127.0.0.1:${port}`],
  async onRequest(req, res) {
    const { pathname } = new URL(req.url, 'http://localhost');
    const file = pathname === '/' ? '/index.html' : pathname;
    if (!FILES.includes(file)) return res.writeHead(404).end();
    const body = await readFile(new URL(`../toy${file}`, import.meta.url));
    res.writeHead(200, {
      'content-type': `${TYPES[extname(file)]}; charset=utf-8`,
      'cache-control': 'no-store',
    });
    res.end(body);
  },
});
await server.listen(port);
console.log(`打开两个网页就可以对战：http://localhost:${port}`);

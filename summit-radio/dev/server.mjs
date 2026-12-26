// Local play with a real model. The key is read from the user's own file for
// each request, stays on this machine, and never reaches the page.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { pack } from '../build.mjs'
import { ask, spent } from '../qa/deepseek.mjs'
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' }
export async function serve(port = 8791, root = '.cache/dev') {
  await pack(root, { dev: true, sdk: false })
  const server = http.createServer(async (q, r) => {
    const url = new URL(q.url, 'http://x').pathname
    if (url === '/llm' && q.method === 'POST') {
      let b = ''; for await (const c of q) b += c
      try { const o = await ask(JSON.parse(b).messages, { maxTokens: 2048 }); r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)) } catch (e) { console.error('model', e.message); r.writeHead(502); r.end('{}') } return
    }
    if (url === '/') await pack(root, { dev: true, sdk: false })
    const f = path.join(root, url === '/' ? 'index.html' : decodeURIComponent(url)); if (!path.resolve(f).startsWith(path.resolve(root)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end() }
    r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r)
  })
  await new Promise(ok => server.listen(port, '127.0.0.1', ok)); return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close(), spent }
}
if (process.argv[1]?.endsWith('server.mjs')) process.chdir(path.join(import.meta.dirname, '..')), serve(Number(process.env.PORT) || 8791).then(s => console.log(s.url))

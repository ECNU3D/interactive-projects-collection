// Local-only by default. --lan opts into serving the game on one private interface.
'use strict';
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const root = fs.realpathSync.native(path.resolve(__dirname, '..'));
const mime = {
  '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg'
};
const shared = new Set(['assets/logo.png', 'assets/title.woff2',
  'ep01/index.html', 'ep01/game.css', 'ep01/game.js', 'ep01/audio.js', 'ep01/sound.js', 'ep01/lines.js']);
for (const dir of ['ep01/art', 'ep01/voice']) {
  for (const item of fs.readdirSync(path.join(root, dir), {withFileTypes:true})) {
    if (item.isFile() && /\.(?:png|woff2|mp3)$/.test(item.name)) shared.add(dir+'/'+item.name);
  }
}
for (const {file} of require('../ep01/bgm/manifest.json').tracks) {
  if (/^\d{2}-[a-z-]+\.mp3$/.test(file)) shared.add('ep01/bgm/'+file);
}
for (const stem of ['原料/I001','原料/I002','原料/I003','原料/I006','制作中/D01','成品/D01','成品/D02']) {
  shared.add('图库/游戏素材/'+stem+'.png');
}

// Permit new season files as they are generated. Validate each component so Windows
// aliases, junctions, dotfiles, device paths and alternate data streams cannot escape.
function resolveAsset(route) {
  const parts = route.split('/');
  const type = mime[path.posix.extname(route).toLowerCase()];
  if (!type || (parts[0] !== 'season' && !shared.has(route))) return;
  if (parts.at(-1).toLowerCase() === 'engine.md') return;
  let name = root;
  for (const part of parts) {
    if (!part || part.startsWith('.') || /[. ]$|[\x00-\x1f\\:*?"<>|]/.test(part)) return;
    const item = fs.readdirSync(name, {withFileTypes:true}).find(x => x.name === part);
    if (!item || item.isSymbolicLink()) return;
    name = path.join(name,part);
  }
  const file = fs.realpathSync.native(name);
  if (path.relative(root,file).split(path.sep).join('/') !== route) return;
  const stat = fs.statSync(file);
  if (stat.isFile()) return {file,type,size:stat.size};
}
function byteRange(value,size) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(value);
  if (!match || !size || (!match[1]&&!match[2])) return;
  const start = match[1] ? Number(match[1]) : Math.max(0,size-Number(match[2]));
  const end = !match[1] || !match[2] ? size-1 : Math.min(size-1,Number(match[2]));
  if (start <= end && start < size) return {start,end};
}
const server = http.createServer((req,res) => {
  if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405,{Allow:'GET, HEAD'}).end();
  if (!req.url.startsWith('/')) return res.writeHead(400).end();
  let route;
  try { route = decodeURIComponent(req.url.split(/[?#]/)[0].slice(1)); }
  catch { return res.writeHead(400).end(); }
  if (!route || route === 'season') return res.writeHead(302,{Location:'/season/'}).end();
  if (route === 'ep01') return res.writeHead(302,{Location:'/ep01/'}).end();
  if (route === 'season/' || route === 'ep01/') route += 'index.html';
  let info;
  try { info = resolveAsset(route); } catch { /* invalid or removed asset */ }
  if (!info) return res.writeHead(404).end();
  const {file,size,type} = info;
  const headers = {'Content-Type':type,'X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes',
    'Cache-Control':'no-cache','Content-Length':size};
  const requested = req.headers.range !== undefined;
  const range = requested ? byteRange(req.headers.range,size) : undefined;
  if (requested) {
    if (!range) return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
    headers['Content-Range'] = 'bytes '+range.start+'-'+range.end+'/'+size;
    headers['Content-Length'] = range.end-range.start+1;
  }
  res.writeHead(requested?206:200,headers);
  if (req.method === 'HEAD' || !size) return res.end();
  const stream = fs.createReadStream(file,range);
  stream.on('error',()=>res.destroy());
  res.once('close',()=>stream.destroy());
  stream.pipe(res);
});
module.exports = server;
if (require.main === module) {
  const args = process.argv.slice(2);
  const lan = args.includes('--lan');
  const port = Number(args.find(arg => !arg.startsWith('--')) || 19797);
  let host = '127.0.0.1';
  if (lan) {
    const addresses = Object.values(require('node:os').networkInterfaces()).flat()
      .filter(x => !x.internal && x.family === 'IPv4' && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address))
      .map(x => x.address);
    const selected = args.find(x => x.startsWith('--ip='))?.slice(5);
    host = selected || addresses.find(x => x.startsWith('192.168.')) || addresses[0];
    if (!host || !addresses.includes(host)) {
      console.error('请连接到局域网并选择本机的内网 IPv4 地址。');
      process.exit(1);
    }
    console.log('已选择局域网模式。同一网络的设备可访问游戏素材。按 Ctrl+C 停止。');
    if (addresses.length>1) console.log('可用 --ip=地址 选择其他网卡',addresses.join(' / '));
  }
  server.listen(port,host,()=>console.log('http://'+host+':'+server.address().port+'/season/'));
}

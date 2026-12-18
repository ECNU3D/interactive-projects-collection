// Bundle into prototype/phone.cjs so the Windows launcher only needs Node.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {randomBytes}=require('node:crypto'),os=require('node:os')
const qrCode=require('qrcode-generator')
const base=fs.existsSync(path.join(__dirname,'index.html'))?__dirname:path.dirname(__dirname)
const local='127.0.0.1'
function addresses(){
 return Object.entries(os.networkInterfaces())
  .sort(([a],[b])=>Number(/wi-?fi|wlan|无线/i.test(b))-Number(/wi-?fi|wlan|无线/i.test(a)))
  .flatMap(([,group])=>group.filter(i=>!i.internal&&i.family==='IPv4'&&
   /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address)).map(i=>i.address))
}
function welcome(links){
 const port='<p>电脑和手机连入同一 Wi-Fi 后，用手机相机扫码，在浏览器中打开。游玩时请保留命令窗口，关闭窗口即停止连接。下次启动请重新扫码。</p>'
 const cards=links.map(url=>{
  const qr=qrCode(0,'M');qr.addData(url);qr.make()
  return '<figure>'+qr.createSvgTag(6)+'<figcaption><a href="'+url+'">'+url+'</a></figcaption></figure>'
 }).join('')
 return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>千与千寻 · 手机试玩</title>'+
 '<style>body{margin:auto;padding:6vh 25px;max-width:960px;background:linear-gradient(167deg,#183f4a,#102631) fixed;color:#fff4d3;text-align:center;font:16px/1.9 "Microsoft Yahei",sans-serif}h1{font:44px STXingkai,KaiTi,serif;margin:0 0 24px}p{max-width:550px;margin:0 auto;color:#dfebdf}section{display:flex;justify-content:center;flex-wrap:wrap;gap:18px;margin:32px 0}figure{margin:0;background:#fff8e7;border-radius:9px;padding:20px;max-width:88%}svg{display:block;width:100%;height:auto;max-width:310px;margin:auto}a{color:#184342;font:13px Consolas,monospace;overflow-wrap:anywhere}small{color:#f8d99c}</style>'+
 '<h1>千与千寻 · 手机试玩</h1>'+port+'<section>'+cards+'</section><small>有多个地址时，选电脑连接到同一网络的地址。请在可信任的网络内使用，不要转发二维码。</small></html>'
}
function handler(prefix,links){
 const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.jpg':'image/jpeg','.mp3':'audio/mpeg'}
 // Only game files are reachable. Source, other projects and local saves
 // do not form part of the served directory.
 const allowed=new Set(['index.html','game.js',...fs.readdirSync(base).filter(n=>/^[\w-]+\.css$/.test(n))])
 for(const dir of ['audio','assets']){
  for(const name of fs.readdirSync(path.join(base,dir))){
   if(/^[\w-]+\.(jpg|mp3)$/.test(name))allowed.add(dir+'/'+name)
  }
 }
 return (req,res)=>{
  const fail=code=>{res.writeHead(code);res.end()}
  if(!['GET','HEAD'].includes(req.method))return fail(405)
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cache-Control','private, no-cache')
  if(req.url==='/'&&req.socket.localAddress===local&&req.headers.host===local+':'+req.socket.localPort){
   res.setHeader('Content-Type',types['.html']);res.end(welcome(links));return
  }
  if(!req.url.startsWith(prefix))return fail(404)
  const name=req.url.slice(prefix.length)||'index.html'
  if(!allowed.has(name))return fail(404)
  const file=path.join(base,name)
  fs.stat(file,(error,stat)=>{
   if(error||!stat.isFile())return fail(404)
   const size=stat.size,range=req.headers.range
   let start=0,end=size-1
   res.setHeader('Content-Type',types[path.extname(name)])
   res.setHeader('Accept-Ranges','bytes')
   if(range){
    const m=/^bytes=(\d+)-(\d*)$/.exec(range)
    if(m){start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]))}
    if(!m||start>end){res.setHeader('Content-Range','bytes */'+size);return fail(416)}
    res.statusCode=206
    res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
   }
   res.setHeader('Content-Length',end-start+1)
   if(req.method==='HEAD')return res.end()
   const stream=fs.createReadStream(file,{start,end})
   res.on('close',()=>stream.destroy())
   stream.on('error',()=>res.destroy())
   stream.pipe(res)
  })
 }
}
async function start(loopback=false,port=8798){
 const hosts=loopback?[]:addresses()
 if(!loopback&&!hosts.length)throw Error('没有找到局域网 IPv4 地址。请先连接 Wi-Fi。')
 const links=[],servers=[],prefix='/'+randomBytes(12).toString('base64url')+'/'
 const serve=handler(prefix,links)
 const close=()=>servers.forEach(s=>{s.close();s.closeAllConnections?.()})
 try{
  for(const host of [local,...new Set(hosts)]){
   const server=http.createServer(serve)
   await new Promise((resolve,reject)=>server.once('error',reject).listen(port,host,resolve))
   port=server.address().port
   servers.push(server)
   if(host!==local||loopback)links.push('http://'+host+':'+port+prefix)
  }
 }catch(e){close();throw e}
 return {links,close,home:'http://'+local+':'+port+'/'}
}
module.exports={start}
if(require.main===module){
 start(process.argv.includes('--loopback')).then(({home,links})=>{
  console.log('打开以下电脑地址查看二维码\n'+home+'\n\n手机地址\n'+links.join('\n')+'\n\n请保持窗口开启。按 Ctrl+C 结束。')
  if(process.argv.includes('--open')&&process.platform==='win32'){
   const child=require('node:child_process').execFile('rundll32.exe',['url.dll,FileProtocolHandler',home],{windowsHide:true})
   child.on('error',()=>console.log('请手动打开电脑地址。'))
  }
 }).catch(e=>{
  console.error(e.code==='EADDRINUSE'?'端口已被占用。请先关闭已有的试玩窗口。':e.message)
  process.exitCode=1
 })
}

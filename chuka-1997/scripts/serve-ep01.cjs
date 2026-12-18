// Only expose the demonstration and its explicitly used gallery files, on loopback.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),port=Number(process.argv[2]||19772);
const mime={'.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.png':'image/png','.woff2':'font/woff2','.mp3':'audio/mpeg'};
const routes=new Set(['assets/logo.png','assets/title.woff2','ep01/index.html','ep01/game.css','ep01/game.js','ep01/audio.js','ep01/sound.js','ep01/lines.js']);
for(const folder of ['ep01/art','ep01/voice'])for(const f of fs.readdirSync(path.join(root,folder)))if(/\.(?:png|woff2|mp3)$/.test(f))routes.add(folder+'/'+f);
const music=JSON.parse(fs.readFileSync(path.join(root,'ep01/bgm/manifest.json'),'utf8'));
for(const {file} of music.tracks)if(/^\d{2}-[a-z-]+\.mp3$/.test(file))routes.add('ep01/bgm/'+file);
for(const k of ['原料/I001','原料/I002','原料/I003','原料/I006','制作中/D01','成品/D01','成品/D02'])routes.add('图库/游戏素材/'+k+'.png');
const server=http.createServer((req,res)=>{
 if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end();
 let route;
 try{route=decodeURIComponent(req.url.split(/[?#]/)[0].slice(1))}catch{return res.writeHead(400).end()}
 if(!route||route==='ep01')return res.writeHead(302,{location:'/ep01/'}).end();
 if(route==='ep01/')route+='index.html';
 if(!routes.has(route))return res.writeHead(404).end();
 const file=path.join(root,route);if(!fs.existsSync(file))return res.writeHead(404).end();
 const {size}=fs.statSync(file),kind=path.extname(file);
 const headers={'Content-Type':mime[kind],'X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes','Cache-Control':'no-cache'};
 let start=0,end=size-1;const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
 if(range){
  start=Number(range[1]);if(range[2])end=Math.min(end,Number(range[2]));
  if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
  headers['Content-Range']='bytes '+start+'-'+end+'/'+size
 }
 res.writeHead(range?206:200,{...headers,'Content-Length':end-start+1});
 if(req.method==='HEAD')return res.end();
 const stream=fs.createReadStream(file,{start,end});stream.on('error',()=>res.destroy());stream.pipe(res);res.once('close',()=>stream.destroy())
});
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/ep01/'));


// node scripts/check-toy.cjs [toy/chuka-toy.zip]
// The only web servers used are two temporary loopback origins. Test the
// extracted release, never the working tree or a real Bilibili account.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const os=require('node:os');
const http=require('node:http');
const {execFileSync}=require('node:child_process');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const archive=process.argv[2]?path.resolve(process.argv[2]):path.resolve(__dirname,'../toy/chuka-toy.zip');
const sdk='https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
const mount='/toy/release/';
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json',
 '.mp4':'video/mp4','.woff2':'font/woff2','.txt':'text/plain','.md':'text/markdown',
 '.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.data':'application/octet-stream'};

function unpack(dir){
 // Limit extraction to relative regular files in the new directory. Check CRC
 // and case-insensitive collisions before writing anything on Windows.
 const script=String.raw`
import json, re, sys, zipfile
from pathlib import Path
src, dest = map(Path, sys.argv[1:])
with zipfile.ZipFile(src) as z:
    names = z.namelist()
    if len(set(s.casefold() for s in names)) != len(names):
        raise ValueError("ambiguous ZIP paths")
    if sum(i.file_size for i in z.infolist()) > 512*1024**2:
        raise ValueError("extraction safety limit exceeded")
    for name in names:
        if not re.fullmatch(r'[\w./-]+',name,re.ASCII) or any(not p or p.endswith('.') for p in name.split('/')):
            raise ValueError("invalid ZIP path: "+name)
        if not (dest/name).resolve().is_relative_to(dest.resolve()):
            raise ValueError("path outside extraction root")
    if z.getinfo("index.html").file_size > 1_000_000 or src.stat().st_size > 50_000_000:
        raise ValueError("oversized index.html or archive")
    bad=z.testzip()
    if bad: raise ValueError("CRC error: "+bad)
    for name in names:
        data=z.read(name)
        if not data: raise ValueError("empty file: "+name)
        dst=dest/name
        dst.parent.mkdir(exist_ok=True,parents=True)
        dst.write_bytes(data)
    print(json.dumps(names))
`;
 const names=JSON.parse(execFileSync(process.env.PYTHON||'python',['-B','-c',script,archive,dir],{encoding:'utf8',windowsHide:true}));
 for(const name of names)assert(mime[path.extname(name)],'Unknown MIME type for '+name);
 assert.equal(names.filter(n=>n.endsWith('.html')).length,1,'Only index.html may be required for navigation');
 assert.equal(names.filter(n=>n.endsWith('.mp3')&&n.includes('voice/')).length,600,'Voice inventory');
 assert.equal(names.filter(n=>n.endsWith('.mp4')).length,23,'Film inventory');
 assert(names.some(n=>path.basename(n)==='music.mp3'),'Missing soundtrack');
 const release=path.resolve(__dirname,'../toy');
 const dialogue=JSON.parse(fs.readFileSync(path.join(release,'dialogue.json'),'utf8'));
 const scenarios=['a','b','c'].map(part=>fs.readFileSync(path.join(dir,'arc-'+part+'.js'),'utf8')).join('\n');
 for(const [id,line] of Object.entries(dialogue)){
  assert(scenarios.includes(line.replaceAll('阿丘','阿Ｑ')),'Missing revised line '+id);
  const name='voice/'+id+'.mp3';
  assert(fs.readFileSync(path.join(dir,name)).equals(fs.readFileSync(path.join(release,name))),'Wrong retake '+id)
 }
 for(const [file,asset] of [['assets/cover.jpg','cover.jpg'],['assets/logo.png','icon.png'],['media/I032.webp','packet.webp'],['films/19.mp4','platter.mp4'],['films/19.jpg','platter.jpg']]){
  assert(fs.readFileSync(path.join(dir,file)).equals(fs.readFileSync(path.join(release,asset))),'Wrong asset '+file)
 }
 const story=fs.readFileSync(path.join(dir,'book.js'),'utf8')+scenarios;
 assert(!/超级波霸|药物控制|石头扔进锅|赤蛙肉有毒|害死罗歇|楼麟舰！大家|真正害死|真鲷大陆图|同归于尽|人质和地图/.test(story),'Earlier story still in game');
 console.log(Object.keys(dialogue).length,'retakes match new dialogue and dish assets');
 console.log('ZIP OK',fs.statSync(archive).size,'bytes,',names.length,'files');
 return new Set(names)
}

function serve(files,dir){
 return (req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  const name=url.pathname.slice(mount.length);
  if(!url.pathname.startsWith(mount)||!files.has(name)){res.writeHead(404).end();return}
  const file=path.join(dir,name),size=fs.statSync(file).size;
  const headers={'Access-Control-Allow-Origin':'*','Content-Type':mime[path.extname(name)],
   'X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes'};
  let start=0,end=size-1;
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  if(range){
   start=Number(range[1]);
   if(range[2])end=Math.min(Number(range[2]),end);
   if(start>end){res.writeHead(416).end();return}
   headers['Content-Range']='bytes '+start+'-'+end+'/'+size
  }
  headers['Content-Length']=end-start+1;
  res.writeHead(range?206:200,headers);
  fs.createReadStream(file,{start,end}).pipe(res)
 }
}
function host(root){
 return (req,res)=>{
  const permissions=req.url==='/opaque'?'allow-scripts':'allow-scripts allow-same-origin';
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
  res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">'+
   '<style>body{margin:0}iframe{display:block;border:0;width:100vw;height:100dvh}</style>'+
   '<iframe id="toy" sandbox="'+permissions+'" allow="autoplay *" src="'+root+'index.html'+
   (req.url==='/normal'?'':'?preview=1&amp;mobile=1')+'"></iframe>')
 }
}
async function listen(servers,handler){
 const server=http.createServer(handler);
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
 servers.push(server);
 return 'http://127.0.0.1:'+server.address().port
}

const mockSDK=String.raw`
 window.toy={
  isSupport:async key=>['getContainerState','onContainerChange'].includes(key),
  getContainerState:async()=>({safeArea:{top:98,bottom:84,left:0,right:0}}),
  onContainerChange:fn=>{window.resizeToy=fn;return ()=>{window.resizeToy=null}}
 };
`;
async function assets(frame,root,files){
 // Decode every packed recording, including the mutually exclusive replies.
 // Exercise the game's own asset references in addition to the ZIP inventory.
 const counts=await frame.evaluate(async ({root,inventory})=>{
  const images=[...new Set([...Object.values(Book.assets),...Object.values(Book.cast)].map(a=>a.src)
   .concat(inventory.filter(n=>/\.(webp|png|jpg)$/.test(n))))];
  const audio=inventory.filter(n=>n.endsWith('.mp3')),films=inventory.filter(n=>n.endsWith('.mp4'));
  async function batch(items,check){
   for(let i=0;i<items.length;i+=8)await Promise.all(items.slice(i,i+8).map(async item=>{
    try{await check(item)}catch(e){throw Error(item+' · '+e.message)}
   }))
  }
  await batch(images,async name=>{
   const image=new Image();image.src=name;await image.decode();
   if(!image.naturalWidth)throw Error('invalid picture')
  });
  const ctx=new OfflineAudioContext(1,1,16000);
  await batch(audio,async name=>{
   const response=await fetch(root+name);
   if(!response.ok)throw Error('HTTP '+response.status);
   const clip=await ctx.decodeAudioData(await response.arrayBuffer());
   if(!clip.duration||!clip.getChannelData(0).some(x=>Math.abs(x)>.001))throw Error('empty audio')
  });
  for(const file of films){
   const video=document.createElement('video');
   video.muted=true;video.preload='auto';
   await new Promise((resolve,reject)=>{
    const guard=setTimeout(()=>reject(Error('Video timeout '+file)),9000);
    video.onloadeddata=()=>{clearTimeout(guard);resolve()};
    video.onerror=()=>{clearTimeout(guard);reject(Error('Video decode '+file))};
    video.src=root+file;video.load()
   });
   if(!(video.videoWidth>0&&video.duration>0))throw Error('Empty video '+file);
   video.removeAttribute('src');video.load()
  }
  const fonts=await Promise.all([...document.fonts].map(face=>face.load()));
  if(!fonts.length)throw Error('No packaged fonts');
  return {images:images.length,audio:audio.length,films:films.length,fonts:fonts.length}
 },{root,inventory:[...files]});
 console.log('Decoded',counts)
}

async function layout(frame,label){
 const issues=await frame.evaluate(async ()=>{
  await document.fonts.ready;
  await Promise.all([...document.images].filter(i=>i.loading!=='lazy'&&i.getClientRects().length).map(i=>i.decode()));
  const bad=[];
  // A short screen can scroll vertically. Accidental horizontal scrolling
  // instead clips the board, buttons or settings inside the Toy viewport.
  for(const el of document.querySelectorAll('#app,#board,.cup-center,.dialogue')){
   if(el.clientWidth&&el.scrollWidth>el.clientWidth+2)bad.push([el.id||el.className,el.scrollWidth,el.clientWidth])
  }
  for(const a of document.querySelectorAll('a[href]')){
   if(/^https?:/i.test(a.getAttribute('href')))bad.push(a.href)
  }
  for(const b of document.querySelectorAll('.hero-actions .btn,.start-btns .btn,.dialog-actions .btn,.cup-go,.cup-gear,.result-actions .btn,.play-menu .btn')){
   const r=b.getBoundingClientRect();
   if(r.width&&(r.x< -1||r.right>innerWidth+1||b.scrollWidth>b.clientWidth+3))bad.push([b.dataset.op,r.x,r.right,b.scrollWidth,b.clientWidth])
  }
  // EP1 deliberately bleeds the artwork past the edges. Check its interactive
  // controls within the clipped, non-scrolling child document instead.
  for(const b of document.querySelectorAll('#game button,.toy-code select')){
   const r=b.getBoundingClientRect();
   if(r.width&&(r.x< -1||r.right>innerWidth+1||b.closest('#game')&&(r.y< -1||r.bottom>innerHeight+1)))bad.push([b.dataset.do||b.tagName,r.x,r.y,r.right,r.bottom])
  }
  return bad
 });
 assert.deepEqual(issues,[],label)
}
async function solve(frame){
 return frame.evaluate(async ()=>{
  let timer;
  try{return await Promise.race([window.testBoard(),new Promise((_,fail)=>{timer=setTimeout(()=>fail(Error('Board timeout')),25000)})])}
  finally{clearTimeout(timer)}
 })
}

async function verify(browser,files,root,outer,mode){
 const phone=mode==='phone',desktop=mode==='desktop';
 const viewport=phone?{width:390,height:844}:desktop?{width:1366,height:768}:{width:375,height:732};
 const ctx=await browser.newContext({viewport,hasTouch:phone,isMobile:phone,reducedMotion:'reduce'});
 const errors=new Set(),url=outer+(phone?'/opaque':desktop?'/normal':'/preview');
 let sdkSeen=false;
 await ctx.route('**/*',async route=>{
  const u=route.request().url();
  if(u===sdk){
   sdkSeen=true;
   return route.fulfill({contentType:'text/javascript',body:phone?mockSDK:'void 0;'})
  }
  if(u===url||u.startsWith(root)&&files.has(u.slice(root.length).split('?')[0]))return route.continue();
  errors.add('Unexpected URL '+u);
  return route.abort()
 });
 await ctx.addInitScript(()=>{
  window.__SEASON_TEST__=true;
  // Observe actual playback, not just preload traffic.
  window.playedAudio=[];
  const play=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(){
   const promise=play.call(this);
   promise?.then(()=>window.playedAudio.push(this.currentSrc),()=>{});
   return promise
  }
 });
 const page=await ctx.newPage();
 page.setDefaultTimeout(12000);
 page.on('pageerror',e=>errors.add(e.message));
 page.on('response',r=>{if(r.status()>=400)errors.add(r.status()+' '+r.url())});
 page.on('requestfailed',r=>{
  const why=r.failure()?.errorText;
  if(why!=='net::ERR_ABORTED')errors.add(why+' '+r.url())
 });
 const enter=async ()=>{
  await page.goto(url);
  const f=await (await page.waitForSelector('#toy')).contentFrame();
  await f.waitForSelector('.hero-actions');
  return f
 };
 try{
  let f=await enter();
  const hit=button=>phone?button.tap():button.click();
  const button=op=>f.locator('button[data-op="'+op+'"]').first();
  const go=op=>hit(button(op));
  const check=label=>layout(f,mode+' '+label);
  const run=(...ops)=>f.evaluate(ops=>{
   for(const op of ops){
    const button=document.querySelector('button[data-op="'+op+'"]');
    if(!button||button.disabled)throw Error('Unavailable operation: '+op);
    button.click()
   }
  },ops);
  assert(sdkSeen,'Toy SDK tag missing');
  assert.equal(await f.evaluate(()=>{try{localStorage.getItem('test');return true}catch{return false}}),!phone);
  if(phone)await f.waitForFunction(()=>typeof window.resizeToy==='function');
  await check('home');
  assert.equal(await f.title(),'中华一番 · 全五十二集');
  assert.equal(await f.locator('meta[name="apple-mobile-web-app-title"]').getAttribute('content'),'中华一番');
  assert.equal(await f.locator('.hero .crest').textContent()+await f.locator('.hero h1').textContent(),'中华一番');
  assert.equal(await f.locator('.seal').innerText(),'同人');
  await go('settings');await go('about');
  assert.match(await f.locator('#modal').innerText(),/《中华一番》非官方同人游戏/);
  assert.match(await f.locator('#modal').innerText(),/BV1qkCRz5EsE/);
  await go('close');
  if(mode==='preview')assert((await button('profiles').boundingBox()).y>=90,'Preview capsule covers profile');
  if(desktop)assert((await button('profiles').boundingBox()).y<70,'Unexpected desktop inset');
  if(phone){
   const bounds=await f.locator('#app').boundingBox();
   const top=await button('profiles').boundingBox();
   assert(bounds&&top&&top.y>=97,'SDK inset ignored on home')
  }
  await go('profiles');
  assert.equal(await f.locator('#modal input[type=file],#modal [data-op=export],#modal [data-op=import]').count(),0);
  await go('close');
  await go('cinema');await go('watch:1');await f.waitForSelector('[data-view=film]');
  await f.waitForFunction(()=>document.querySelector('video')?.currentTime>.15);
  await go('hold');await check('film');
  assert(await f.locator('video').evaluate(video=>video.paused));
  await go('skipfilm');await go('home');
  await go('settings');await go('set:films');await go('close');
  await go('list:1');await check('episode guide');
  for(const op of ['enter:1','quick:1']){
   await go(op);
   const child=await (await f.waitForSelector('iframe#first')).contentFrame();
   await child.waitForSelector(op==='enter:1'?'[data-do=next]':'.board .basket');
   assert.match(await child.title(),/^中华一番/);
   assert.equal(child.url(),'about:srcdoc');
   await layout(child,mode+' first');
   if(op==='quick:1'){
    const action=name=>hit(child.locator('button[data-do="'+name+'"]').first());
    await action('peek');
    await child.waitForSelector('.basket.up:nth-child(8)');
    const labels=await child.locator('.basket.up').evaluateAll(items=>items.map(el=>el.getAttribute('aria-label')));
    await child.waitForSelector('.basket.up',{state:'hidden'});
    for(const item of ['鸡蛋','白米饭'])for(const [index,label] of labels.entries()){
     if(label.includes(item))await hit(child.locator('button[data-pos="'+index+'"]'));
    }
    await action('toStove');await action('next');
    const step=n=>child.waitForSelector('.cook[data-step="'+n+'"]');
    async function gauge(count,ms){
     for(let i=0;i<count;i++){
      if(i)await new Promise(resolve=>setTimeout(resolve,ms));
      await child.waitForFunction(()=>{
       const needle=document.querySelector('#needle'),zone=document.querySelector('#zone');
       if(!needle||!zone)return false;
       const value=(parseFloat(needle.style.left)-parseFloat(zone.style.left))/parseFloat(zone.style.width);
       if(value>.32&&value<.68){document.querySelector('#hit').click();return true}
       return false
      })
     }
    }
    await step(0);await gauge(2,540);
    await step(1);for(let i=0;i<7;i++)await action('hit');
    await step(2);await action('hit');await step(3);await gauge(3,870);
    await step(4);await action('hit');await action('skip');await action('skipNow');
    await f.waitForSelector('.result .score b');
    assert.equal(await f.locator('.result .score b').innerText(),'98','First episode score after peek');
    console.log(mode,'episode 1 score received by parent: 98');
    await run('list:1');
    continue
   }
   await hit(child.locator('button[data-do=pause]').first());
   await hit(child.locator('button[data-do=home]').first());
   await f.waitForSelector('.chapter-tabs');
   assert.equal(await f.locator('iframe#first').count(),0)
  }
  await go('list:2');await go('enter:2');
  await check('story');
  await f.waitForFunction(()=>window.playedAudio.some(src=>src.includes('music.mp3'))&&window.playedAudio.some(src=>src.includes('voice/02')));
  await go('pause');await go('leave');await go('mute');
  if(desktop)await assets(f,root,files);
  const chapters=await f.evaluate(()=>Book.episodes.map(e=>e.chapter));
  const episodes=desktop?Array.from({length:51},(_,i)=>i+2):phone?[2,8,17,23,32,43,50,52]:[2,52];
  for(const n of episodes){
   if(phone&&n===23){
    await page.setViewportSize({width:844,height:390});
    await f.evaluate(()=>resizeToy({safeArea:{top:48,bottom:32,left:16,right:8}}))
   }
   await run('chap:'+chapters[n-1],'list:'+n,'quick:'+n);
   await check('board '+n);
   assert.equal(await solve(f),100,'episode '+n);
   await f.waitForSelector('.dialogue');
   await run('skip');
   await check('score '+n);
   assert.equal(await f.locator('.result .score b').innerText(),'100');
   await run('list:'+n)
  }
  const count=episodes.length+1;
  assert.equal(await f.evaluate(()=>Object.keys(Journey.player.episodes).length),count);
  console.log(mode,'srcdoc, playback, films,',count,'episodes OK');
  await go('home');await go('cup:lobby');await check('arena');
  assert.equal(await f.title(),'斗味大会 · 中华一番');
  await go('cup:daily');await check('daily');
  await go('cup:duo');await check('duo');
  await go('cup:solo');await go('cup:start');
  for(let i=0;i<3;i++){
   await check('prep '+i);
   assert.equal(await f.locator('.cup-gear:disabled').count(),i);
   await go('cup:gear'+i);await go('cup:cook');await check('competition '+i);
   if(!i){await go('cup:pause');await go('close')}
   assert.equal(await solve(f),100);
   await f.waitForSelector('.cup-hot');
   await check('heat '+i);
   if(!i)for(let k=0;k<3;k++)await go('cup:strike');
   else await go('cup:steady');
   await check('verdict '+i);
   assert.equal(await f.locator('.cup-table .cup-line:not(.cup-sum)').count(),i+1);
   if(i<2)await go('cup:next')
  }
  const stats=()=>f.evaluate(()=>[Journey.player.contest.played,Object.keys(Journey.player.episodes).length]);
  assert.deepEqual(await stats(),[1,count]);
  await go('cup:code0');
  const ticket=await f.locator('.cup-code').innerText();
  assert.match(ticket,/^DW1-[0-7][A-Z0-9]{7}-[A-Z0-9]{6}-[A-Z0-9]{2}$/);
  await go('close');await run('cup:lobby','cup:letter');
  await check('challenge code');
  const fields=f.locator('#cup-code-in select');
  assert.equal(await fields.count(),16);
  assert.equal(await f.locator('.cup-letter input').count(),0);
  await go('cup:start');await f.waitForSelector('.cup-invalid');
  const digits=ticket.replaceAll('-','').slice(3);
  for(let i=0;i<digits.length;i++)await fields.nth(i).selectOption(digits[i]);
  await go('cup:start');await f.waitForSelector('.cup-prep');
  assert.equal(await f.evaluate(()=>Journey.player.contest.active.mode),'letter');
  f=await enter();
  assert.deepEqual(await stats(),phone?[0,0]:[1,count]);
  console.log(mode,'three-round match, reload,',phone?'volatile storage OK':'persistent storage OK');
  assert.deepEqual([...errors],[],mode)
 }catch(err){
  console.error(mode,page.frames().map(frame=>frame.url()),[...errors].slice(0,12));
  throw err
 }finally{await ctx.close()}
}

(async()=>{
 const tmp=fs.realpathSync(os.tmpdir()),dir=fs.mkdtempSync(path.join(tmp,'chuka-toy-'));
 const servers=[];
 let browser;
 try{
  const files=unpack(dir);
  const root=await listen(servers,serve(files,dir))+mount;
  const outer=await listen(servers,host(root));
  browser=await chromium.launch({channel:'chrome'});
  for(const mode of ['phone','preview','desktop'])await verify(browser,files,root,outer,mode);
  console.log('PASS Toy ZIP · nested origins · sandbox · SDK and fallback · all gameplay checks')
 }finally{
  await browser?.close();
  for(const server of servers)server.close();
  if(fs.realpathSync(dir)===dir&&path.dirname(dir)===tmp&&path.basename(dir).startsWith('chuka-toy-')){
   fs.rmSync(dir,{recursive:true,force:true})
  }
 }
})().catch(err=>{console.error(err);process.exitCode=1});

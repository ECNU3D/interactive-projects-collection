// Validate all local files and exercise the audiovisual transitions in a new profile.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const {pathToFileURL}=require('node:url');
process.chdir(__dirname+'/..');
const url=process.env.SEASON_URL||pathToFileURL(path.resolve('season/index.html')).href;
global.window=global;global.Arcs=[];
for(const a of 'abc')require('../season/arc-'+a+'.js');
const voice=require('../season/voice/manifest.json'),clips=require('../ep01/voice/manifest.json').clips;
const titles=new Set(),lines=Object.fromEntries(voice.items.map(x=>[x.id,x]));
let count=0;
for(const ep of Arcs){
 assert(!titles.has(ep.task));titles.add(ep.task);
 for(const [b,rows] of Object.entries({b:ep.before,x:ep.choices[0].lines,y:ep.choices[1].lines,m:ep.mid,a:ep.after})){
  rows.forEach(([speaker,text],i)=>{
   const id=String(ep.n).padStart(2,'0')+b+i,row=lines[id];
   assert.equal(row.text,text);assert.equal(row.role,speaker);assert(row.duration>.5);
   const bytes=fs.readFileSync('season/voice/'+id+'.mp3');
   assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),row.sha256);count++
  })
 }
}
assert.equal(count,572);assert.equal(voice.items.length,count);assert.equal(Object.keys(clips).length,28);
async function test(b){
 const p=await b.newPage({viewport:{width:1366,height:768}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 await p.addInitScript(()=>{
  window.__SEASON_TEST__=true;
  const Native=Audio;window.pool=[];
  window.Audio=function(...args){const a=new Native(...args);pool.push(a);return a}
 });
 await p.goto(url);
 const go=key=>p.locator('[data-op="'+key+'"]').first().click({timeout:4000});
 await go('list:1');await go('list:2');await go('enter:2');
 await p.waitForFunction(()=>document.querySelector('video')?.currentTime>.1);
 await go('skipfilm');await p.waitForFunction(()=>pool.some(x=>x.src.endsWith('02b0.mp3')&&x.currentTime>.1&&!x.paused));
 await p.waitForFunction(()=>pool.some(x=>x.src.endsWith('06-mother.mp3')&&x.volume<.13&&x.currentTime>.7&&!x.paused));
 await go('log');await go('listen:voice/02b0.mp3');
 await p.waitForFunction(()=>pool.at(-1).currentTime>.2&&!pool.at(-1).paused);
 await go('close');await go('auto');
 await p.waitForFunction(()=>pool.at(-1).src.endsWith('02b1.mp3')&&!pool.at(-1).paused);
 await go('auto');await go('skip');await p.waitForFunction(()=>pool.some(x=>x.src.endsWith('03-vow.mp3')&&x.currentTime>.1&&!x.paused));
 await p.evaluate(()=>testBoard());
 await p.waitForFunction(()=>document.querySelector('video')?.src.endsWith('14.mp4')&&document.querySelector('video')?.currentTime>.2);
 await p.waitForFunction(()=>document.body.dataset.view==='talk'&&pool.at(-1).src.endsWith('02a0.mp3')&&!pool.at(-1).paused);
 await go('skip');await go('home');await go('cinema');
 const media=await p.evaluate(async()=>{
  const movie=id=>new Promise((ok,fail)=>{
   const v=document.createElement('video');v.muted=true;v.preload='auto';
   v.onerror=()=>fail(Error('film '+id));v.onloadedmetadata=()=>{v.currentTime=5.9};
   v.onseeked=()=>{const q=[v.duration,v.videoWidth];v.removeAttribute('src');v.load();ok(q)};
   v.src='films/'+String(id).padStart(2,'0')+'.mp4'
  });
  let n=0;
  for(let i=1;i<=23;i++){const [d,w]=await movie(i);if(d<6||w<1440)throw Error(i);n++}
  const media=[...new Set([...Object.values(Book.assets),...Object.values(Book.cast)].map(x=>x.src))];
  for(let i=0;i<media.length;i+=10){
   await Promise.all(media.slice(i,i+10).map(async x=>{const img=new Image();img.src=x;await img.decode()}))
  }
  return [n,media.length]
 });
 assert.deepEqual(media,[23,350]);assert.deepEqual(errors,[]);console.log('OK',count,'season voice digests, 28 ep1, BGM, auto voice, voice log, entry + win transitions, final frames and all art',media);
 await p.close()
}
(async()=>{const b=await chromium.launch({channel:'chrome'});try{await test(b)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})

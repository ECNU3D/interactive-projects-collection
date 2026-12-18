// Run node tests/ep01.cjs from chuka-1997. Uses an isolated Chromium context, never changes user progress.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url'),{chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const root=path.resolve(__dirname,'../ep01'),url=process.env.DEMO_URL||pathToFileURL(root+'/index.html').href;
global.window=global;require(root+'/lines.js');
const clips=require(root+'/voice/manifest.json').clips;
for(const [id,[role,text]] of Object.entries(EPISODE_LINES)){
 const row=clips[id];assert.equal(row.role,role);assert.equal(row.text,text);assert(row.duration>0);
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(root+'/voice/'+row.file)).digest('hex'),row.sha256);
}
console.log('Dialogue and SHA-256 verified for',Object.keys(clips).length,'lines.');
const music=require(root+'/bgm/manifest.json').tracks;
assert.equal(music.length,6);
for(const track of music){
 const path=root+'/bgm/'+track.file;
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex'),track.sha256);
 assert(track.duration>=90&&track.truePeakDb<0);
}
// new Audio() elements live outside the DOM. Observe real playback without stubbing it.
function observeAudio(){
 const seen=new Map(),play=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(...args){
  if(this instanceof HTMLAudioElement&&!seen.has(this)){
   const events={playing:'',volume:this.volume};
   seen.set(this,events);
   this.addEventListener('playing',()=>events.playing=this.currentSrc);
   this.addEventListener('volumechange',()=>events.volume=this.volume);
   this.addEventListener('emptied',()=>events.playing='');
  }
  return play.apply(this,args);
 };
 window.__liveAudio=()=>[...seen].filter(([el])=>!el.paused&&!el.ended).map(([el,events])=>{
  const src=el.currentSrc||el.src;
  const file=src&&new URL(src).pathname.match(/\/ep01\/bgm\/([^/]+)\.mp3$/i)?.[1];
  return {src,file,heard:events.playing===src&&el.currentTime>.08&&!el.muted&&events.volume>0&&el.volume>0};
 });
}
async function play(browser,w){
 const mobile=w<600;
 const p=await browser.newPage({viewport:{width:w,height:mobile?844:840},isMobile:mobile,hasTouch:mobile});
 const errors=[];
 if(url.startsWith('file:'))await p.context().setOffline(true);
 await p.addInitScript(observeAudio);
 const localOnly=r=>{
  const u=new URL(r.url());
  // The imported test MP3s use temporary in-memory blob URLs.
  if(u.protocol!=='file:'&&u.protocol!=='blob:'&&u.hostname!=='127.0.0.1')errors.push('Unexpected external request '+u.href);
 };
 p.on('request',localOnly);p.on('websocket',localOnly);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED'))errors.push(r.url())});
 p.setDefaultTimeout(6500);
 const q=s=>p.locator(s),by=a=>a==="close"?q("#close"):q('[data-do="'+a+'"]'),hit=async a=>mobile?by(a).tap():by(a).click(),wait=s=>q(s).waitFor(),state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('chuka.ep01.game.v1')).state);
 const line=async id=>assert.equal((await state()).line,id);
 let lastCue='';
 const checkMusic=async(label,expected='')=>{
  // Wait for the outgoing player to stop after the crossfade, not just a source change.
  const settleAt=await p.evaluate(()=>performance.now()+760);
  const result=await p.waitForFunction(({previous,expected,settleAt})=>{
   if(performance.now()<settleAt)return false;
   const music=window.__liveAudio().filter(a=>a.file||a.src.startsWith('blob:'));
   const [one]=music;
   return music.length===1&&one.heard&&one.file&&one.file!==previous&&one.file.startsWith(expected)&&one.file;
  },{previous:lastCue,expected,settleAt}).catch(async error=>{
   console.error(w,label,'expected track',expected,'after',lastCue,'live audio',await p.evaluate(()=>window.__liveAudio()));
   throw error;
  });
  lastCue=await result.jsonValue();await result.dispose();
  console.log(w,label,lastCue);return lastCue;
 };
 const foto=async()=>{const missing=await p.evaluate(async()=>{const bad=[];for(const img of document.images){try{await img.decode()}catch{bad.push(img.src)}}return bad});assert.deepEqual(missing,[])};
 await p.goto(url);await wait('#game .coverText');await foto();await hit('help');await wait('#dialog[open]');await hit('close');
 await hit('start');await line('s01');await wait('.talking');await foto();await checkMusic('s01','07');
 if(!mobile){
  await hit('auto');
  await p.waitForFunction(()=>!Sound.speaking);
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('chuka.ep01.game.v1')).state.line==='s02'&&Sound.speaking);
  await hit('auto');
  console.log('PASS first voice ended naturally and second line auto-started.');
 }
 await hit('pause');await hit('close');
 await hit('mute');assert.equal(await q('#mute').getAttribute('aria-label'),'开启声音');
 await p.waitForFunction(()=>window.__liveAudio().length===0);
 await hit('mute');await hit('repeat');
 if(mobile)await hit('next');
 await line('s02');await hit('history');await q('.log button').first().click();await hit('close');
 await hit('next');await hit('next');await line('s04');await checkMusic('s04','03');await hit(mobile?'a01':'a02');await hit('next');await line('s05');
 await hit('next');await line('s06');await hit('inspect');await foto();await hit('close');
 await hit('next');await hit(mobile?'remember':'a03');if(!mobile)await hit('next');
 await line('s08');await checkMusic('s08','06');for(let i=0;i<4;i++)await hit('next');
 await wait('.basket:nth-child(8)');await foto();const marketTrack=await checkMusic('market');
 const seq=(await state()).board;
 const tiles=k=>seq.map((c,i)=>c===k?i:-1).filter(i=>i!==-1);
 const flip=i=>q('[data-pos="'+i+'"]').click();
 await flip(tiles('egg')[0]);await flip(tiles('rice')[0]);
 await p.waitForFunction(()=>document.querySelectorAll('.basket.up').length===0);
 assert.equal((await state()).memoryMiss,1);
 await hit('peek');await p.waitForFunction(()=>document.querySelectorAll('.basket.up').length===8);
 await p.waitForFunction(()=>!document.querySelector('.basket.up'));
 const pair=async n=>{for(const i of tiles(n))await flip(i);await wait('[data-need="'+n+'"].got')};
 await pair('rice');await p.reload();await hit('resume');await wait('[data-need="rice"].got');
 await pair('egg');await hit('toStove');await line('s12');await hit('next');
 const step=i=>wait('.cook[data-step="'+i+'"]');
 await step(0);await checkMusic('kitchen');await hit('pause');const cp=await q('#needle').getAttribute('style');await p.waitForTimeout(190);assert.equal(await q('#needle').getAttribute('style'),cp);await hit('close');
 const timing=async good=>p.waitForFunction(good=>{
  const el=document.querySelector('#needle');if(!el)return false;
  const a=el.getBoundingClientRect(),b=document.querySelector('#zone').getBoundingClientRect();
  if((good&&a.x>b.x+b.width*.3&&a.x<b.x+b.width*.68)||(!good&&a.x<b.x-b.width*.2)){
   document.querySelector('#hit').click();return true
  }return false
 },good);
 await timing(false);assert.equal((await state()).miss,1);await p.waitForTimeout(430);
 await timing(true);await p.waitForTimeout(660);await timing(true);await step(1);await foto();
 if(mobile){for(let i=0;i<7;i++)await hit('hit')}
 else{const b=await q('#hit').boundingBox();await p.mouse.move(b.x+80,b.y+20);await p.mouse.down();await p.waitForTimeout(3030);await p.mouse.up()}
 await step(2);await foto();
 if(mobile)await hit('hit');else await q('#bowl').dragTo(q('#bench'),{targetPosition:{x:260,y:230}});
 await step(3);await foto();for(let i=0;i<3;i++){await timing(true);await p.waitForTimeout(885)}
 await step(4);await foto();await hit('hit');await line('s15');await checkMusic('s15','17');
 await hit('inspect');await foto();await hit('close');
 for(let n=16;n<=23;n++){await hit('next');await line('s'+n);if(n===18)await checkMusic('s18','04')}
 await hit('next');await wait('.grade');await foto();await checkMusic('ending');
 assert((await state()).completed);assert((await state()).perfect>=3);
 console.log(w,'ending score',await q('.grade strong').textContent());
 await hit('again');await step(0);await hit('pause');await hit('home');
 await hit('restart');await q('#dialog [data-do="start"]').click();await line('s01');
 await hit('skip');await hit('skipNow');await wait('.board');
 await hit('sound');await q('[data-key="effects"]').click();assert.equal(await q('[data-key="effects"]').getAttribute('aria-checked'),'false');
 await q('#bgmLevel').fill('48');assert.equal(await q('.bgmLevel output').textContent(),'48%');
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('chuka.ep01.audio.1')).level),48);
 await q('#musicFile').setInputFiles(['07','02','10','21'].map(n=>({name:n+' demo.mp3',mimeType:'audio/mpeg',buffer:fs.readFileSync(root+'/voice/t02.mp3')})));
 await wait('.playlist');assert.equal(await p.evaluate(()=>Sound.index),1);
 assert.deepEqual(await p.evaluate(()=>['story','market','kitchen','ending'].map(s=>{Sound.scene(s);return Sound.index})),[0,1,2,3]);
 await p.evaluate(()=>Sound.scene('market'));
 await p.waitForFunction(()=>window.__liveAudio().some(a=>a.src.startsWith('blob:')&&a.heard));
 await hit('resetMusic');assert.equal(await p.evaluate(()=>Sound.local),false);await hit('close');
 lastCue='';assert.equal(await checkMusic('restored market',marketTrack),marketTrack);
 assert.deepEqual(errors,[]);console.log('PASS',w,'voice, both dialogue branches, matching, resume, timing, completion, options and replay.');
 await p.close();
}
(async()=>{const b=await chromium.launch({channel:'chrome'});try{await Promise.all([1440,390].map(w=>play(b,w)))}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});



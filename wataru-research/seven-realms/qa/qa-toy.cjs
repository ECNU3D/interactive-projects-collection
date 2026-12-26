// Toy 版测试：先运行 node tools/toy.mjs --test。用假的 B 站接口检查触屏操作、云存档和排行榜。
const path=require('path'),assert=require('assert/strict'),{serve,sdk}=require('./toy-host.cjs')
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../../tiangong')]}))
const phone={viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}
const ranks=Array.from({length:60},(_,i)=>({score:6000-i*90,nickname:'玩家'+i,avatar:''}))
;(async()=>{
 const host=await serve(path.resolve(__dirname,'../.cache/toy/test')),browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
 async function open(state={},options=phone,seed){
  const ctx=await browser.newContext(options),p=await ctx.newPage(),errors=[];p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/toy-sdk.js',r=>state.none?r.abort():r.fulfill({contentType:'text/javascript',body:sdk({ranks,...state})}))
  if(seed)await p.addInitScript(s=>{if(!localStorage.getItem('seeded')){localStorage.setItem('seeded','1');for(const k in s)localStorage.setItem(k,JSON.stringify(s[k]))}},seed)
  await p.goto(host.url);await p.waitForSelector('#title:visible')
  return {p,ctx,errors,calls:name=>p.evaluate(n=>calls.filter(c=>c[0]===n),name)}
 }
 const enter=async p=>{await p.tap('#start');await p.waitForFunction(()=>['fly','talk','game'].includes(lab.snapshot.view));await p.evaluate(()=>{if(lab.snapshot.view==='fly')lab.keyOn('space')});await p.waitForTimeout(200);if(await p.isVisible('#talk'))await p.tap('#talk');await p.waitForSelector('#hud:visible')}
 const tests={
  async 触屏按键不重叠且都在屏幕内(){
   for(const [w,h,safe] of [[844,390,{top:0,right:44,bottom:21,left:44}],[667,375,{}],[390,844,{top:59,right:0,bottom:34,left:0}],[360,640,{}]]){
    const {p,ctx,errors}=await open({safe:{top:0,right:0,bottom:0,left:0,...safe}},{...phone,viewport:{width:w,height:h}});await enter(p)
    const bad=await p.evaluate(()=>{
     document.querySelector('[data-key=f]').hidden=false
     const s=[...document.querySelectorAll('#touch button,#pad,#quick button,#meal')].filter(e=>!e.hidden).map(e=>[e.dataset.key||e.id,e.getBoundingClientRect()]),out=[]
     for(const [n,r] of s){if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight)out.push(n+' 出界')
      for(const [m,q] of s)if(n<m){const c=(a,b)=>[(a.left+a.right)/2,(a.top+a.bottom)/2],[x,y]=c(r),[u,v]=c(q);if(Math.hypot(x-u,y-v)<(Math.min(r.width,r.height)+Math.min(q.width,q.height))/2-3)out.push(n+' 和 '+m+' 重叠')}}
     return out})
    assert.deepEqual(bad,[],w+'x'+h);assert.deepEqual(errors,[]);await ctx.close()}
  },
  async 双手操作可以边跑边转视角边出剑(){
   const {p,ctx,errors}=await open();await enter(p);await p.waitForTimeout(300)
   const box=async s=>{const b=await p.locator(s).boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2}},pad=await box('#pad'),sword=await box('[data-key=j]'),cdp=await ctx.newCDPSession(p)
   const from=await p.evaluate(()=>lab.snapshot.p),angle=()=>p.evaluate(()=>{const c=lab.raw.camera,q=c.position,h=lab.raw.player.pos;return Math.atan2(q.x-h.x,q.z-h.z)}),a0=await angle(),t=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts})
   const L={x:pad.x,y:pad.y-48,id:1};await t('touchStart',[{...pad,id:1}]);await t('touchMove',[L])
   await p.waitForTimeout(600);const eye={x:430,y:150,id:2};await t('touchStart',[L,eye]);for(let i=1;i<=8;i++){await t('touchMove',[L,{...eye,x:430+i*14}]);await p.waitForTimeout(25)}
   await t('touchEnd',[L]);await t('touchStart',[L,{...sword,id:3}]);await p.waitForTimeout(120);const motion=await p.evaluate(()=>lab.raw.player.motion);await t('touchEnd',[])
   const to=await p.evaluate(()=>lab.snapshot.p),a1=await angle();assert(Math.hypot(to[0]-from[0],to[1]-from[1])>2.5,'没有走动');assert(Math.abs(a1-a0)>.3,'视角没有转动');assert.equal(motion,'attack')
   // 出剑途中不能起跳，等这一刀收势后再点
   await p.waitForFunction(()=>!lab.raw.player.remaining);await p.waitForTimeout(100);await p.tap('[data-key=r]');await p.waitForFunction(()=>lab.raw.player.jump>.2,null,{timeout:3000});assert.deepEqual(errors,[]);await ctx.close()
  },
  async 提示文字不出现键盘按键(){
   const {p,ctx}=await open();await enter(p)
   const left=await p.evaluate(()=>['靠近石门按 E 进入，按 M 查看地形','按住 Shift 冲刺，沿走廊','靠近按住 J 连击，看到预警就按空格翻滚！','原地长按 K 防御约两秒','按 R 跳起，乘风上升','再按 E 或 J 扔出去'].map(lab.touchText).filter(t=>/[A-Z]\b|Shift|空格/.test(t)))
   assert.deepEqual(left,[]);await p.tap('#pause');await p.locator('#panel button',{hasText:'操作指南'}).tap();assert(!/WASD|W A S D|Shift|Esc/.test(await p.innerText('#panel')));await ctx.close()
  },
  async 云存档换设备后继续(){
   const {p,ctx,calls}=await open();await enter(p)
   await p.evaluate(()=>{const d=lab.snapshot.data;d.jewels['1-0']=d.jewels['1-1']=1;d.won=2;d.unlocked=3;lab.upload(true);dispatchEvent(new Event('x'))})
   await p.evaluate(()=>{const s=JSON.parse(localStorage['seven.realms.s01']);Object.assign(s,{won:2,unlocked:3,jewels:{'1-0':1,'1-1':1},shadows:true,at:Date.now()});localStorage['seven.realms.s01']=JSON.stringify(s);lab.upload(true)})
   await p.waitForFunction(()=>localStorage['mock-cloud'],null,{timeout:45000});await p.waitForTimeout(500)
   const cloud=JSON.parse(await p.evaluate(()=>localStorage['mock-cloud'])),writes=await calls('setCloudStorage');assert(writes.length<=3,'写入太频繁');await ctx.close()
   const two=await open({cloud});await two.p.waitForFunction(()=>localStorage['seven.realms.s01']);const got=JSON.parse(await two.p.evaluate(()=>localStorage['seven.realms.s01']));assert.equal(typeof got.level,'number');assert(!('shadows' in got),'投影开关不应该同步');assert.match(await two.p.innerText('#start'),/继续/);await two.ctx.close()
  },
  async 两份存档取进度多的一份(){
   const mk=(won,at,run)=>({level:1,unlocked:won+1,won,jewels:{},solved:false,defeated:[],checkpoint:false,story:true,explorer:false,at,...(run?{run}:{})})
   const {pieces}=await import('data:text/javascript,'+encodeURIComponent("import z from 'node:zlib';export const pieces=v=>{const t=z.deflateSync(JSON.stringify(v)).toString('base64'),n=Math.ceil(t.length/1000),o={head:JSON.stringify({v:1,n,size:t.length})};for(let i=0;i<n;i++)o['part'+i]=t.slice(i*1000,i*1000+1000);return o}"))
   for(const [cloud,here,want] of [[mk(4,100),mk(1,900),4],[mk(1,900),mk(4,100),4],[mk(5,100),mk(0,900,900),0],[mk(3,900),null,3]]){
    const {p,ctx}=await open({cloud:pieces(cloud)},phone,here?{'seven.realms.s01':here}:null);await p.waitForTimeout(700)
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage['seven.realms.s01']).won),want);await ctx.close()}
  },
  async 读不到云存档时不覆盖(){
   const {p,ctx,calls}=await open({deny:{getCloudStorage:['http_error',307044]}});await enter(p);await p.waitForTimeout(800);assert.equal((await calls('setCloudStorage')).length,0);await ctx.close()
  },
  async 排行榜提交和自动更新(){
   const save={level:1,unlocked:2,won:1,jewels:{'1-0':1},solved:false,defeated:[],checkpoint:false,story:true,explorer:false,at:5}
   const {p,ctx,calls,errors}=await open({},phone,{'seven.realms.s01':save});assert.equal((await calls('submitScore')).length,0,'没点提交就上传了成绩')
   await p.tap('#ranks');await p.waitForSelector('.rank-row');await p.waitForTimeout(400);assert(await p.evaluate(()=>[...document.querySelectorAll('.rank-mine,#panel .actions button')].every(e=>e.getBoundingClientRect().bottom<=innerHeight)),'名次或按钮在屏幕外')
   await p.screenshot({path:path.resolve(__dirname,'../.cache/shots/rank-land.jpg'),type:'jpeg',quality:85});assert.equal(await p.locator('.rank-row').count(),50);assert.match(await p.innerText('.rank-mine'),/还没有上榜.*1,100 分.*共 60 人上榜/)
   await p.locator('#panel button',{hasText:'提交成绩'}).tap();await p.waitForSelector('text=已提交');assert.deepEqual(await calls('submitScore'),[['submitScore',{board:1,score:1100}]]);assert.match(await p.innerText('.rank-mine'),/第 \d+ 名，1,100 分/)
   await p.locator('.rank-tabs button',{hasText:'逐风试炼'}).tap();await p.waitForSelector('text=9.500 秒');assert.equal(await p.locator('#panel button',{hasText:'提交成绩'}).count(),0)
   await p.locator('.rank-tabs button',{hasText:'本周'}).tap();await p.waitForSelector('.rank-row');await p.locator('#panel .actions button',{hasText:'返回'}).tap();await enter(p)
   // 打赢首领后自动提交新的总分
   await p.evaluate(()=>{const {boss}=lab.raw;Object.assign(lab.snapshot.data,{solved:true,defeated:[0,1],checkpoint:true});return lab.load(1)});await p.waitForSelector('#panel:visible');await p.locator('#panel .actions button').first().tap();await p.waitForFunction(()=>['game','reveal'].includes(lab.snapshot.view));await p.evaluate(()=>lab.keyOn('space'))
   await p.waitForFunction(()=>lab.snapshot.view==='game')
   for(let i=0;i<260&&await p.evaluate(()=>lab.snapshot.view==='game');i++)await p.evaluate(()=>{const {player,boss}=lab.raw;player.hp=player.cap;player.st=100;if(boss.hp>30)boss.hp=30;player.pos.set(boss.pos.x,player.pos.y,boss.pos.z+3);lab.keyOn('j');for(let k=0;k<5;k++)lab.tick(.05);lab.up('j')})
   assert.match(await p.innerText('#panel'),/虹光复苏/);assert.equal(await p.locator('#panel button',{hasText:'全站排行榜'}).count(),1);await p.waitForTimeout(300)
   const sent=await calls('submitScore');assert.equal(sent.length,await p.evaluate(()=>lab.journeyScore(lab.snapshot.data))>1100?2:1);assert.deepEqual(errors,[]);await ctx.close()
  },
  async 未登录和接口缺失时照常能玩(){
   for(const [state,text] of [[{login:false},/登录/],[{none:true},/B 站里打开/],[{deny:{getRankInfo:['http_error',307044]}},/过一会儿/]]){
    const {p,ctx,errors}=await open(state);await p.tap('#ranks');await p.waitForFunction(()=>!document.querySelector('.rank-list').innerText.includes('正在读取'),null,{timeout:20000});assert.match(await p.innerText('#panel'),text);await p.locator('#panel .actions button').last().tap();await enter(p);assert.deepEqual(errors,[]);await ctx.close()}
  },
  async 音乐可以播放和关闭(){
   const {p,ctx,errors}=await open();await p.tap('#guide');await p.locator('#panel .actions button').tap();await p.waitForTimeout(2500)
   await enter(p);await p.waitForTimeout(1500);const files=await p.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.mp3')&&r.responseStatus===200).length);assert(files>=1,'没有载入音乐');await p.tap('#sound');assert(await p.evaluate(()=>document.getElementById('sound').classList.contains('muted')));assert.deepEqual(errors,[]);await ctx.close()
  },
  async 七层都能载入并进入首领战(){
   await Promise.all([[1,2],[3,4],[5,6,7]].map(async set=>{const {p,ctx,errors}=await open();await enter(p)
    for(const l of set){await p.evaluate(l=>{lab.snapshot.data.story=true;lab.prepare(l)},l);await p.waitForFunction(l=>lab.snapshot.level===l&&['fly','talk','game'].includes(lab.snapshot.view),l)
     await p.evaluate(l=>{Object.assign(lab.snapshot.data,{solved:true,defeated:[0,1],checkpoint:true,story:true});return lab.load(l)},l);await p.waitForSelector('#panel:visible');assert.match(await p.innerText('#panel'),/超力变身/)}
    assert.deepEqual(errors,[]);await ctx.close()}))
  }
 }
 const list=Object.entries(tests),only=process.argv[2];let bad=0,i=0
 await Promise.all(Array.from({length:4},async()=>{for(;i<list.length;){const [n,f]=list[i++];if(only&&!n.includes(only))continue;const t=Date.now();try{await f();console.log('通过',n,((Date.now()-t)/1000).toFixed(1)+'s')}catch(e){bad++;console.log('失败',n,String(e.stack).slice(0,600))}}}))
 if(host.lost.length){bad++;console.log('缺少文件',host.lost)}
 await browser.close();host.close();process.exitCode=bad?1:0
})()

// Offline recording harness. Play the exact released bundle in an isolated
// test profile. Drive the game clock at 30 Hz and leave game state untouched
// between frames, including the score, guests, physics and camera.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const {chromium}=require('playwright')
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'.cache/launch/shift')
const release=path.join(root,'output/B站Toy/kohaku-journey.zip'),dist=path.join(dir,'dist')
const args=process.argv.slice(2),proof=args.includes('proof'),fps=30
fs.mkdirSync(dir,{recursive:true})
execFileSync('python',['-m','zipfile','-e',release,dist])
const opts=['-hide_banner','-loglevel','error','-y']
const output=name=>['-an','-vf','scale=1920:1080:out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','fast','-crf','14','-threads','5','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',path.join(dir,name+'.mp4')]
async function setup(browser,step){
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5})
 page.on('pageerror',e=>console.error(e))
 await page.route('**/*',async r=>{
  const src=new URL(r.request().url())
  if(src.hostname!=='game.test')return r.abort()
  const file=path.join(dist,src.pathname.slice(1))
  if(!file.startsWith(dist+path.sep)||!fs.existsSync(file))return r.abort()
  await r.fulfill({path:file})
 })
 await page.addInitScript(id=>{
  const save=(k,v)=>localStorage.setItem('kohaku.'+k,JSON.stringify(v))
  save('journey.4',{id,bag:id==='fly'?['紫色发绳']:[],notes:[],pens:[],pos:null})
  save('audio.5',{muted:true})
  localStorage.setItem('kohaku.quality.8','high')
  let now,queue=[]
  window.requestAnimationFrame=fn=>queue.push(fn)
  window.advance=()=>{
   if(now===undefined)now=performance.now()
   now+=1000/30
   const batch=queue;queue=[]
   for(const fn of batch)fn(now)
   return [document.getElementById('rideMeter').textContent,document.getElementById('sub').textContent]
  }
 },step)
 await page.goto('https://game.test/index.html')
 await page.evaluate(()=>document.fonts.ready)
 const w=await page.evaluate(()=>document.querySelector('#view canvas').width)
 assert.equal(w,1920)
 return page
}
async function flight(browser){
 const page=await setup(browser,'fly')
 const file='flight'
 let encoder
 if(!proof)encoder=spawn('ffmpeg',[...opts,'-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0',...output(file)],{stdio:['pipe','ignore','inherit']})
 const changes=[],start=Date.now()
 const keys=[
  [25,483,'Shift'],[27,45,'a'],[29,41,'w'],
  [137,151,'d'],[136,161,'s'],
  [171,190,'a'],[172,191,'w'],
  [236,280,'d'],[241,254,'w'],
  [307,337,'a'],[308,336,'s'],
  [372,387,'a'],[369,394,'w']
 ]
 let last=''
 for(let i=0;i<465;i++){
  for(const [a,b,k] of keys){
   if(i===a)await page.keyboard.down(k)
   if(i===b)await page.keyboard.up(k)
  }
  let info=(await page.evaluate(()=>advance())).join(' / ')
  if(info!==last){
   console.log(i,(i/fps).toFixed(2),info)
   last=info;changes.push([i,info])
  }
  if(i%90===0)console.log('Time elapsed',((Date.now()-start)/1000).toFixed(2))
  if(!proof||i%30===0){
   const data=await page.screenshot({type:'jpeg',quality:97})
   if(i%30===0)fs.writeFileSync(path.join(dir,'fly-'+i+'.jpg'),data)
   if(encoder&&!encoder.stdin.write(data))await once(encoder.stdin,'drain')
  }
 }
 if(encoder){
  encoder.stdin.end()
  assert.equal((await once(encoder,'close'))[0],0)
 }
 fs.writeFileSync(path.join(dir,'flight-timing.json'),JSON.stringify(changes,null,2))
 await page.close()
}
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  if(!args.includes('shift'))await flight(browser)
  if(!args.includes('fly'))await night(browser)
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

// This pointer and the temporary amber rings are editorial overlays only.
// Coordinates are always obtained from the actual guest and inventory DOM.
function cursorLayer(){
 const layer=document.createElement('div')
 layer.setAttribute('popover','manual')
 layer.style='pointer-events:none;position:fixed;top:0;left:0;width:100vw;height:100vh;padding:0;margin:0;overflow:visible;background:none;border:0;'
 layer.innerHTML='<div id="em" style="position:absolute;border:2px solid #e49335;border-radius:9px;box-shadow:inset 0 0 0 1px #fff9bd,0 1px 7px #b2722780;box-sizing:border-box"></div>'+
  '<svg style="position:absolute;left:0;top:0;overflow:visible;width:80px;height:80px" viewBox="0 0 80 80">'+
  '<circle id="rippleBack" cx="0" cy="0" fill="none" stroke="#a45017" stroke-width="5"/>'+
  '<circle id="rippleFront" cx="0" cy="0" fill="none" stroke="#ffe494" stroke-width="3"/>'+
  '<path id="cursor" d="M0 0L3 28L10 21L16 34L23 30L16 18L26 17Z" fill="#ffe4a2" stroke="#192b2d" stroke-width="2" stroke-linejoin="round" style="filter:drop-shadow(1px 1px 1px #fefbf5aa)"/>'+
  '</svg>'
 document.body.appendChild(layer)
 window.indicate=([x,y,press,alpha,target,opacity])=>{
  const host=document.querySelector('dialog[open]')||document.body
  if(layer.parentElement!==host){
   if(layer.matches(':popover-open'))layer.hidePopover()
   host.appendChild(layer)
  }
  if(!layer.matches(':popover-open'))layer.showPopover()
  const svg=layer.querySelector('svg'),em=layer.querySelector('#em')
  svg.style.transform='translate('+x+'px,'+y+'px)'
  svg.style.opacity=alpha
  svg.querySelector('#cursor').setAttribute('transform','scale('+(press<0?1:1-.22*Math.pow(1-Math.min(1,press/5),2))+')')
  for(const c of svg.querySelectorAll('circle')){
   c.setAttribute('r',Math.max(0,7+press*2.2))
   c.style.opacity=press<0?0:Math.max(0,1-press/14)*(c.id==='rippleFront'?1:.71)
  }
  if(!target){em.style.display='none';return}
  const {x:l,y:t,width:w,height:h}=target
  Object.assign(em.style,{left:l-5+'px',top:t-4+'px',width:w+10+'px',height:h+8+'px',opacity,display:'block'})
 }
}
async function night(browser){
 const page=await setup(browser,'breath')
 const file='shift'
 let encoder
 if(!proof)encoder=spawn('ffmpeg',[...opts,'-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0',...output(file)],{stdio:['pipe','ignore','inherit']})
 await page.evaluate(cursorLayer)
 const guest=n=>'[data-turn="'+n+'"]',serve=n=>guest(n)+' .nsServe'
 const items=[
 // End frame, target, click, emphasis selector, cursor position in target.
 [36,'#moreTools',1,null,.58,.62],
 [69,'#shiftBtn',1,'#shiftBtn',.72,.68],
 [109,guest(2)+' strong',0,guest(2)+' strong',1.03,.73],
 [137,guest(0)+' .nsWait',0,guest(0)+' .nsWait',1.08,.96],
 [162,serve(0),1,null,.63,.63],
 [191,guest(0)+' strong',0,guest(0)+' strong',1.05,.85],
 [216,serve(0),1,null,.62,.62],
 [246,'.nsNote',0,'.nsNote',.68,.66],
 [272,'.nsStatus .nsStock',0,'.nsStatus .nsStock',1.08,.72],
 [300,guest(1)+' .nsWait',0,guest(1)+' .nsWait',1.08,.78],
 [324,guest(5),1,null,.66,.57],
 [361,'.nsNote',0,'.nsNote',.73,.65],
 [378,guest(4),1,null,.70,.49],
 [414,serve(0),1,null,.62,.61],
 [442,guest(4),1,null,.67,.47],
 [469,guest(3),1,null,.67,.47],
 [500,serve(2),1,null,.61,.65],
 [525,serve(0),1,null,.61,.62],
 [550,serve(2),1,null,.61,.60],
 [575,serve(0),1,null,.60,.63],
 [598,'.nsNote',0,'.nsNote',.70,.65],
 [615,serve(0),1,null,.60,.64],
 [658,'.nsEnd strong',0,'.nsEnd strong',1.14,.67],
 [696,'[data-retry]',1,'[data-retry]',.73,.55],
 [720,[240,442],0,null]
 ]
 const smooth=t=>t*t*(3-2*t)
 const boardLog=[]
 let x=890,y=253,prev=0,click=-50,img,prevKey
 const start=Date.now()
 for(const [end,sel,tap,ring,ax=.5,ay=.5] of items){
  const bounds=v=>page.evaluate(selector=>document.querySelector(selector).getBoundingClientRect().toJSON(),v)
  const elem=typeof sel==='string'?await bounds(sel):{x:sel[0],y:sel[1],width:0,height:0}
  assert(elem,'Missing '+sel)
  const dx=elem.x+ax*elem.width-x,dy=elem.y+ay*elem.height-y
  const target=ring?await bounds(ring):null
  const travel=Math.min(end-prev-3,Math.floor(8+Math.hypot(dx,dy)/33))
  const time=prev+Math.max(1,Math.floor((end-prev-travel)*(prev===0?.65:.25)))
  for(let i=prev;i<end;i++){
   if(proof&&i<end-6&&i!==prev+4&&prev!==0)continue
   if(i===0)await page.keyboard.down('w')
   if(i===23)await page.keyboard.up('w')
   if(i<36)await page.evaluate(()=>advance())
   const q=smooth(Math.min(1,Math.max((i-time+1)/travel,0)))
   const mx=x+dx*q,my=y+dy*q-0.06*Math.hypot(dx,dy)*Math.sin(q*Math.PI)
   const alpha=Math.min(1,i/10,(720-i)/12)
   const punch=Math.min(1,Math.max(0,(q-.31)/.58), (end-i)/5)
   const fx=[mx,my,i-click<14?i-click:-1,alpha,target,target?punch:0]
   const key=JSON.stringify(fx)
   const shot=i===prev+4||i===end-6||i===end-1
   if((!proof||shot)&&(key!==prevKey||i<=36||shot)){
    await page.mouse.move(mx,my)
    await page.evaluate(arg=>indicate(arg),fx)
    img=await page.screenshot({type:'jpeg',quality:98})
    prevKey=key
   }
   if(shot)fs.writeFileSync(path.join(dir,'desk-'+i+'.jpg'),img)
   if(encoder&&!encoder.stdin.write(img))await once(encoder.stdin,'drain')
  }
  x+=dx;y+=dy
  if(tap){
   if(sel==='[data-retry]')assert.equal(await page.locator('.nsEnd strong').innerText(),'口碑 137')
   await page.mouse.click(x,y)
   click=end
   const detail=await page.evaluate(()=>document.querySelector('.nsBoard')?.innerText)
   boardLog.push({at:end/fps,sel,detail})
   console.log('time',end/fps,'step',sel,'state',detail?.replaceAll('\n',' ').slice(0,65),'elapsed',Math.round((Date.now()-start)/1000))
  }
  prev=end
 }
 if(encoder){
  encoder.stdin.end()
  assert.equal((await once(encoder,'close'))[0],0)
 }
 fs.writeFileSync(path.join(dir,'shift-timing.json'),JSON.stringify(boardLog,null,2))
 await page.close()
}


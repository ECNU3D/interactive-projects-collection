// Compose from the live WebGL surface in an isolated offline profile.
// Without --publish the preview stays in memory. --row=4 previews a single realm.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../../tiangong')]}))
const dir=path.resolve(__dirname,'../验收')
const url=pathToFileURL(path.join(dir,'旷野测试/index.html')).href
const publish=process.argv.includes('--publish')
const row=Number(process.argv.find(x=>x.startsWith('--row='))?.slice(6))||0
if(row&&(publish||row<1||row>7))throw Error('Use --row=1..7 for preview only.')
function layout(single){
  const board=document.createElement('canvas'),ctx=board.getContext('2d')
  const W=board.width=2652,H=board.height=single?502:2675
  const ink='#0a192b',paper='#f5f2e6',gold='#f6d489'
  const colors=['#ffb142','#ff795a','#ffdb6c','#83d9ff','#85efd8','#9cabff','#e6b6ff']
  const names=['岩原游乐城','凤凰树海','水晶圣林','冰雪王国','机械都市','虹之祠','圣龙殿']
  function box(x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
  function font(txt,x,y,sz,col,align='left',weight=700){
    ctx.font=weight+' '+sz+'px "Microsoft YaHei",sans-serif'
    ctx.textBaseline='middle';ctx.textAlign=align;ctx.fillStyle=col;ctx.fillText(txt,x,y)
  }
  const bg=ctx.createLinearGradient(0,0,W,H)
  bg.addColorStop(0,'#142c4b');bg.addColorStop(1,ink)
  box(0,0,W,H,bg)
  colors.forEach((c,i)=>box(i*W/7,0,W/7+.5,7,c))
  font('神龙斗士',35,67,52,gold)
  box(278,44,2,46,'#bb9b60')
  font('创界山七境　街区图鉴',315,67,43,paper)
  font('七个界层　 /　四十二处村镇',W-34,65,28,gold,'right')
  box(32,117,W-64,1,'#6a8197')
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
  window.gallery={board,paint(level,s,source){
    const i=s.i,x=156+i*412,y=132+(single?0:level-1)*361,c=colors[level-1]
    if(!i){
      box(32,y,106,346,'#0c2035')
      box(32,y,106,4,c)
      font('0'+level,85,y+38,39,c,'center')
      box(53,y+68,64,1,'#455b73')
      const name=names[level-1]
      Array.from(name).forEach((letter,k)=>font(letter,85,y+205+(k-(name.length-1)/2)*35,29,paper,'center'))
    }
    box(x,y,400,346,'#203957')
    ctx.drawImage(source,x,y,400,300)
    font('第 '+String(s.ep).padStart(2,'0')+' 话',x+15,y+324,19,c)
    box(x+99,y+312,1,23,'#64778a')
    font(s.place,x+116,y+324,24,paper)
    box(x+386,y+313,4,20,c)
  }}
}
function shoot(level){
  const a=globalThis.lab,{scene,camera,renderer,field,world}=a.raw
  const out=[]
  camera.aspect=4/3
  for(const s of field.posts){
    a.set(s.x-3.6,s.z+6)
    a.tick(.04)
    if(!s.body.root.visible||a.snapshot.view!=='game')throw Error('Missing resident in '+s.place)
    const street=world.townPlans[s.i]
    if(!street||!world.doors.some(d=>d.town===s.i))throw Error('No streets in '+s.place)
    const side=(s.i+level)%2?-1:1
    const angle=street.rot+side*(s.i%2?.298:.19)
    const x=s.x-.31*Math.sin(street.rot),z=s.z-.31*Math.cos(street.rot)
    const span=level===5?63:55
    camera.position.set(x+Math.sin(angle)*span,s.y+(level===5?115:105),z+Math.cos(angle)*span)
    camera.fov=44;camera.updateProjectionMatrix()
    const posts=world.obstacles.filter(o=>o.h>9&&Math.hypot(o.x-s.x,o.z-s.z)<43)
    for(let rise=1;rise<=17;rise+=1){
      camera.lookAt(x,s.y+rise,z);camera.updateMatrixWorld()
      let high=Math.max(...posts.map(o=>s.pos.clone().set(o.x,o.y+o.h,o.z).project(camera).y))
      if(high<.885)break
    }
    world.daylight(1,1.04,0)
    renderer.render(scene,camera)
    gallery.paint(level,s,renderer.domElement)
    out.push(s.place)
  }
  return out
}
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1040,height:780},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(r.url()))
  await page.context().setOffline(true)
  await page.goto(url);await page.click('#start');await page.waitForSelector('#talk:visible')
  await page.evaluate(layout,!!row)
  let all=[]
  for(const level of row?[row]:[1,2,3,4,5,6,7]){
    if(level>1)await page.evaluate(l=>lab.prepare(l),level)
    await page.waitForFunction(l=>lab.snapshot.level===l&&lab.snapshot.view==='talk',level)
    await page.keyboard.press('e')
    const places=await page.evaluate(shoot,level)
    console.log(level,places.join(' / '));all.push(...places)
  }
  if(errors.length||new Set(all).size!==(row?6:42))throw Error('Incomplete gallery '+errors.join(' '))
  const bytes=await page.evaluate(({publish,row})=>{
    let c=gallery.board
    if(!publish&&!row){
      const small=document.createElement('canvas')
      small.width=c.width/2;small.height=c.height/2
      small.getContext('2d').drawImage(c,0,0,small.width,small.height);c=small
    }
    return c.toDataURL('image/jpeg',publish?.962:.91).split(',')[1]
  },{publish,row})
  if(publish){
    const file=path.join(dir,'实机截图与视频','新镇街区图鉴.jpg')
    fs.writeFileSync(file,Buffer.from(bytes,'base64'));console.log(file,fs.statSync(file).size)
  }else console.log('PREVIEW '+bytes)
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})



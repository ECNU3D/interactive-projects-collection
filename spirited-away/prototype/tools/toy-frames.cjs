// Render the game's own scenery, without any stills from the film. No camera
// controls, capture helpers or test saves are included in the release bundle.
const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
const {chromium}=require('playwright')
process.chdir(path.resolve(__dirname,'..'))
const dir='../.cache/toy-frames'
const read=f=>fs.readFileSync(f,'utf8')
const write=(name,data)=>fs.writeFileSync(dir+'/'+name,Buffer.from(data.split(',')[1],'base64'))
fs.mkdirSync(dir,{recursive:true})
// Paint two hedges and a sky strip procedurally. Their coordinates match
// the UVs used by the portrait and rail shaders.
function paint(){
 const c=document.createElement('canvas'),ctx=c.getContext('2d')
 c.width=760;c.height=440
 let seed=103
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const sky=ctx.createLinearGradient(0,0,0,440)
 ;['#535789','#9978a0','#f2a591','#ffd293','#ac7281','#49395f'].forEach((col,i)=>sky.addColorStop([0,.18,.42,.58,.66,1][i],col))
 ctx.fillStyle=sky;ctx.fillRect(0,0,760,440)
 for(let i=0;i<45;i++){
  const x=rnd()*760,y=rnd()*255,w=rnd()*145
  for(let k=0;k<40;k++){
   const a=rnd()-.5
   ctx.fillStyle=k<20?'rgba(135,90,142,.17)':'rgba(255,199,135,.25)'
   ctx.beginPath();ctx.ellipse(x+w*a,y+rnd()*9-6*Math.cos(3*a)-(k<20?5:0),6+rnd()*w*.37,1+rnd()*2.5,-.019,0,Math.PI*2);ctx.fill()
  }
 }
 const textures={sky:c.toDataURL('image/jpeg',.92)}
 for(const n of [23,50]){
  ctx.fillStyle=n===23?'#2a6337':'#1e3930';ctx.fillRect(0,0,760,440)
  const palette=n===23?['#0e4c33','#3d7629','#779337','#efaa85','#bec455']:['#103932','#2f5842','#78954a','#b0af67','#617634']
  for(let i=0;i<1550;i++){
   const x=rnd()*780-10,y=rnd()*455-10,j=Math.floor(rnd()**2.4*4)
   for(let k=0;k<13;k++){
    ctx.fillStyle=palette[j+(rnd()<.25?1:0)]
    ctx.beginPath();ctx.ellipse(x+rnd()*27,y+rnd()*25,3+rnd()*7,2+rnd()*3,rnd()*Math.PI,0,Math.PI*2);ctx.fill()
   }
  }
  textures[n]=c.toDataURL('image/jpeg',.82)
 }
 return textures
}
const views={
 passage:{2:null},market:{3:null,7:null,8:null,9:[0],10:[2,0,49,Math.PI,4],30:[1]},
 bridge:{5:[1,-1,3,.6,2.9],11:null,12:[2],19:null,20:null,21:[0],22:[1],23:null,48:null,49:null,50:null},
 boiler:{13:null,14:null,37:[0],38:[0,1,2.5,.51,2.8]},
 hall:{15:null,18:[0],24:[0,0,7,.48],25:[0,-3,5,-.3],26:[0,-3,1,.23],27:[0,-1,4.6,.37,3.5],
       28:[0,1,1,-.3],29:[0,-5,-3,.34,3],31:[0,0,3,.02,3],33:[0,4,3,.52],39:[0,1,5,.38,3]},
 office:{16:null,17:null,34:[0],35:[0,-3,3,-.6,2.7]},
 boat:{40:[0],41:[1]},seat:{42:[0]},side:{43:[1]},marsh:{44:null,45:[1]},
 flight:{32:[2],36:[2],46:[2]},pen:{6:[0,2,5,-.15,3.4],47:[0]}
}
function capture(place,n,view){
 if(n===9)place='bank'
 popup.close();story.tour();go(place,'',true)
 elapsed=2.43;prevTime=0
 if(view){
  setTime(view[0],true)
  if(view.length>1)relocate(...view.slice(1,4))
  if(view[4])distance=view[4]
  if(n===10){flood=true;tide=1}
  if(n===41)boatTime=11.5
  if(n===42)railTime=4
  if(n===43)railTime=18
  if(n===32||n===46)for(let i=1;i<=n-30;i++)frame(i*150)
  frame(0)
 }else{
  frame(0)
  return framePhoto(n)
 }
 return renderer.domElement.toDataURL('image/jpeg',.87)
}
async function main(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:960,height:540}})
  page.on('pageerror',e=>console.error(e))
  await page.setContent(read('index.html').replace(/<link [^>]*>|<script src="game.js"><\/script>/g,''))
  const textures=await page.evaluate(paint)
  for(const [name,data] of Object.entries(textures))write(name+'.jpg',data)
  const script=esbuild.buildSync({
   define:{GARDEN_STILLS:JSON.stringify({23:textures[23],50:textures[50]}),SUNSET_JPEG:JSON.stringify(textures.sky)},
   stdin:{contents:read('src/main.js').replaceAll('requestAnimationFrame(frame)','void 0')+
    '\nwindow.shoot='+capture.toString(),resolveDir:path.resolve('src')},
   bundle:true,format:'iife',write:false,charset:'utf8'
  }).outputFiles[0].text
  await page.addScriptTag({content:script})
  for(const [place,series] of Object.entries(views)){
   for(const [id,view] of Object.entries(series)){
    const data=await page.evaluate(args=>window.shoot(...args),[place,+id,view])
    write('chihiro'+id.padStart(3,'0')+'.jpg',data)
   }
   console.log(place)
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

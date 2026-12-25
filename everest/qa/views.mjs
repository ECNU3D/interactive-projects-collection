import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {create} from '../src/expedition.js'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:1160,height:710}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))})
p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,600))})
p.on('pageerror',e=>console.error(e))
const snap=async name=>{await p.waitForTimeout(400);await p.screenshot({path:'.cache/'+name+'.jpg',quality:88})}
try{
await p.goto(pathToFileURL(process.cwd()+'/dist/index.html').href)
await snap('prep')
await p.click('[data-action="start"]')
await p.waitForTimeout(1000);await snap('camp')
for(let [side,i,d,name] of [['N',1,19,'glacier'],['N',4,40,'ridge'],['N',8,75.3,'summitN'],['S',1,32,'bridge'],['S',1,39,'span'],['N',2,16,'wall'],['N',6,35,'ladder'],['N',6,43,'climb'],['N',3,29,'storm'],['N',5,4,'night'],['S',7,83,'summit']]){
 let s=create(side,[1,1,2,1,1],2);s.i=i;s.d=d;s.time=15;s.weather=-15*.59+1.57
 await p.reload();await p.evaluate(x=>localStorage.setItem('everest-v01-2',JSON.stringify(x)),s)
 await p.reload();await p.click('#resume');await p.waitForTimeout(500);await snap(name)
 if(name==='glacier'){await p.mouse.move(560,270);await p.mouse.down();await p.mouse.move(556,504,{steps:6});await p.mouse.up();await snap('tips')}
}
await p.setViewportSize({width:844,height:390});await snap('touch')
await p.reload();await snap('mobile')
if(errors.length)throw new Error(errors.join('\n'))
}finally{await browser.close()}

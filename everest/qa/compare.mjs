import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {create} from '../src/expedition.js'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
fs.mkdirSync('preview/ab',{recursive:true})
try{
 for(const [dir,version] of [['.cache/previous08','08'],['dist','09']]){
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>1})
 await p.goto(pathToFileURL(process.cwd()+'/'+dir+'/index.html').href)
 for(const [side,i,d,name] of [['N',3,29,'storm'],['N',6,43,'step'],['N',4,40,'ridge'],['S',1,30,'lip'],['S',1,17,'towers'],['N',1,19,'glacier'],['S',1,39,'bridge'],['N',8,75.3,'summit'],['N',2,18,'wall']]){
 const s=create(side,[1,1,2,1,1],2);Object.assign(s,{i,d,time:15,weather:-15*.59+1.57})
 await p.reload()
 await p.evaluate(x=>localStorage.setItem('everest-v01-2',JSON.stringify(x)),s)
 await p.reload()
 await p.evaluate(()=>document.querySelector('#resume').click())
 await p.waitForFunction(()=>!document.getElementById('hud').hidden&&document.getElementById('cover').hidden,null,{polling:100,timeout:15000})
 const read=await p.innerText('#read')
 if(!read.includes((await import('../src/expedition.js')).seg(s)[0]))throw Error('Wrong station '+read)
 const url=await p.evaluate(()=>document.getElementById('view').toDataURL('image/jpeg',.95))
 fs.writeFileSync('preview/ab/'+name+version+'.jpg',Buffer.from(url.split(',')[1],'base64'))
 }
 if(errors.length)throw Error(errors[0])
 console.log(version,'done')
 await p.close()
 }
}finally{await browser.close()}

// Cover (4:3) and icon for the Toy page, photographed in the game itself.
// node tools/toy-cover.mjs [try]      try: only the scenes, into .cache/toy/cover
import {chromium} from 'playwright'
import fs from 'node:fs'
import {presets} from '../src/gear.js'
import * as C from '../src/campaign.js'
import {approach,push} from '../src/ascent.js'
import {serve} from '../qa/toy-host.mjs'
const out='.cache/toy/cover/';fs.mkdirSync(out,{recursive:true})
const host=await serve(),browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']})
const high=(i,d,more={})=>{const c=C.begin({side:'S',...presets.std},77);Object.assign(c,{camp:5,day:16,acc:7300,stam:85});c.pack=C.suggest(c);const s=push(c,{hour:23,flow:2,bottles:4,going:[...c.crew],turn:14});Object.assign(s,{i,d,hap:[],passed:{},clock:s.clock+520,...more});return {c,s}}
const low=(side,to,i,d)=>{const c=C.begin({side,...presets.std},77);Object.assign(c,{day:12,acc:6500,camp:to>2?to-1:0});c.pack=C.suggest(c);const s=approach(c,to);Object.assign(s,{i,d,hap:[],passed:{}});return {c,s}}
const scenes={ridge:[high(6,30),0,.02],ridge2:[high(6,55),.15,.06],hillary:[high(7,30),0,0],ice:[low('S',2,1,22),0,.05],bowl:[low('S',3,2,25),0,.08],north:[low('N',1,1,25),0,.04]}
async function shoot(name,file,w,h){
 const [run,x,y]=scenes[name],p=await browser.newPage({viewport:{width:w,height:h}});await p.route('**/toy-sdk.js',r=>r.abort())
 await p.addInitScript(v=>localStorage.setItem('everest-v10',v),JSON.stringify(run));await p.goto(host.url+'?quality=high');await p.locator('#resume').click();await p.locator('#cover').waitFor({state:'hidden',timeout:60000})
 await p.mouse.move(w/2,h/2);await p.mouse.down();await p.mouse.move(w/2+x*200,h/2+y*200,{steps:4});await p.mouse.up();await p.waitForTimeout(2500)
 await p.addStyleTag({content:'#hud,#effect{visibility:hidden}'});await p.screenshot({path:file,type:'jpeg',quality:95});await p.close()
}
if(process.argv[2]==='try')await Promise.all(Object.keys(scenes).map(n=>shoot(n,out+n+'.jpg',1200,900)))
else{
 await shoot('ice',out+'cover.jpg',1200,900)
 const data='data:image/jpeg;base64,'+fs.readFileSync(out+'cover.jpg','base64'),font="font-family:'Microsoft YaHei','PingFang SC',sans-serif",p=await browser.newPage({viewport:{width:1200,height:900}})
 await p.setContent(`<body style="margin:0;${font};color:#fff"><div style="width:1200px;height:900px;background:linear-gradient(0deg,#04101ddd,transparent 46%),url(${data}) center/cover;position:relative"><div style="position:absolute;left:70px;bottom:62px"><div style="font-size:40px;font-weight:700;color:#ffae55;text-shadow:0 2px 14px #000a">8,848.86 米</div><div style="font-size:104px;font-weight:900;line-height:1.25;letter-spacing:2px;text-shadow:0 4px 26px #000b">珠峰攀登模拟器</div><div style="font-size:36px;margin-top:8px;text-shadow:0 2px 12px #000">准备物资，等待天气，登顶以后平安回来</div></div></div>`)
 await p.screenshot({path:'toy/cover.jpg',type:'jpeg',quality:90});await p.setViewportSize({width:500,height:500})
 await p.setContent(`<body style="margin:0"><svg width="500" height="500" style="display:block" viewBox="0 0 512 512"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#0d2a4a"/><stop offset="1" stop-color="#e08a4a"/></linearGradient><linearGradient id="r" x2="1" y2="1"><stop stop-color="#53677e"/><stop offset="1" stop-color="#16263a"/></linearGradient></defs><rect width="512" height="512" fill="url(#s)"/><circle cx="378" cy="150" r="40" fill="#ffd9a0"/><path d="M-20 470 150 268l64 66L330 470z" fill="#31465f"/><path d="M60 512 286 122l70 118 44-34 150 306z" fill="url(#r)"/><path d="M286 122 214 246l38-16 22 40 26-46 34 44 22-28z" fill="#f6f9fc"/><path d="M400 206l-34 26 26 30 14-22 24 24z" fill="#e6edf4"/><path d="M0 512V440q130-44 256-6t256-14v92z" fill="#f2f6fa"/><path d="M286 122V48" stroke="#2a2f38" stroke-width="7"/><path d="M289 50q40-14 74 6-30 8-34 34-20-8-40 2z" fill="#ff5a2a"/></svg>`)
 await p.screenshot({path:'toy/icon.png'});await p.close()
}
host.close();await browser.close()

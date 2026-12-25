// Photographs the main screens at phone sizes with touch emulation. The Toy build
// runs behind a pretend host with a notch; three stories run for each size.
// node qa/phone.mjs <dir> [old]      old: the offline page dist/index.html
// SIZE=land,small,port  STORY=menu,games,climb  choose parts
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {presets} from '../src/gear.js'
import * as C from '../src/campaign.js'
import {approach,push} from '../src/ascent.js'
import {serve,sdk} from './toy-host.mjs'
const dir=process.argv[2]||'.cache/phone',old=process.argv[3]==='old',host=old?null:await serve(),url=old?pathToFileURL(process.cwd()+'/dist/index.html').href:host.url
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--allow-file-access-from-files']})
// Width, height and the safe area the Bilibili app would report.
const sizes={land:[844,390,{top:0,right:47,bottom:21,left:47}],small:[667,375,{top:0,right:0,bottom:0,left:0}],port:[390,844,{top:90,right:0,bottom:34,left:0}]}
const start=(side='S',extra={})=>{const c=C.begin({side,...presets.std},77);Object.assign(c,extra);if(c.camp)c.pack=C.suggest(c);return c}
const calm=c=>{while((c.day+1<c.sky.ropes||C.verdict(C.at(c,c.day+1,C.SUMMIT),true)||C.verdict(C.at(c,c.day,C.alt(c))))&&c.day<27)c.day++;return c}
let bad=0
async function open(name){
 const [width,height,safe]=sizes[name],p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:2});p.setDefaultTimeout(9000)
 const say=(...a)=>{bad++;console.log(name,...a)}
 p.on('pageerror',e=>say('ERROR',e.message));p.on('console',m=>m.type()==='error'&&!/favicon/.test(m.location().url)&&say('console',m.text()))
 await p.route('**/toy-sdk.js',r=>r.fulfill({contentType:'text/javascript',body:sdk({safe})}))
 const shot=async(n,wait=300)=>{await p.waitForTimeout(wait);await p.screenshot({path:`${dir}/${n}-${name}.jpg`,type:'jpeg',quality:80,scale:'css'})}
 const go=x=>p.locator('[data-go="'+x+'"]:visible').first().tap(),act=x=>p.locator('[data-action="'+x+'"]:visible').first().tap(),cb=(i=0)=>p.locator('#panel [data-cb="'+i+'"]').tap()
 const step=async(n,f)=>{try{await f()}catch(e){say(n,'FAILED',e.message.split('\n')[0]);await shot('fail-'+n)}}
 const put=async v=>{if(p.url()==='about:blank')await p.goto(url);await p.evaluate(v=>{window.onpagehide=null;localStorage.clear();localStorage.setItem('hold',JSON.stringify(v))},v);await p.goto('about:blank');await p.goto(url);await p.evaluate(()=>{const v=localStorage.getItem('hold');localStorage.clear();localStorage.setItem('everest-v10',v)});await p.reload();await go('resume');await p.locator('#cover').waitFor({state:'hidden',timeout:60000})}
 const desk=async()=>{if(!await p.locator('#side').isVisible())await go('affairs')}
 return {p,shot,go,act,cb,step,put,desk}
}
const stories={
 async menu(name){
  const {p,shot,go,cb,step,put,desk}=await open(name);await p.goto(url)
  await step('hero',async()=>{await shot('01-hero',900);await go('prepare');await shot('02-gear');await go('tab:stock');await shot('03-stock');await go('tab:crew');await shot('04-crew')})
  await step('camp',async()=>{await put({c:start('S',{day:3}),s:null});await shot('05-camp',1200);await desk();await shot('06-affairs');await go('sheet:team');await go('talk:pasang');await shot('07-talk',900);await p.locator('#panel .btn').last().tap();await shot('08-reply');await cb()})
  await step('mess',async()=>{await desk();await go('sheet:do');await go('dine');await shot('09-mess',900);await p.locator('[data-eat="pick:noodle"]').tap();await shot('10-eat',900)})
  await p.close()
 },
 async games(name){
  const {p,shot,go,step,put,desk}=await open(name);await put({c:start('S',{day:3}),s:null})
  for(const k of ['ice','bal','goat','breath','cards'])await step(k,async()=>{await desk();await go('sheet:do');await go('drill:'+k);await shot('11-'+k,800);if(k==='goat'){await p.locator('[data-side="1"]').tap();await shot('11-goat2')}await p.locator('#quit').tap()})
  await step('throw',async()=>{await desk();await go('visit:throw');await shot('12-throw',900)})
  await p.close()
 },
 async climb(name){
  const {p,shot,go,act,cb,step,put}=await open(name)
  await step('climb',async()=>{const c=start('N',{day:13,acc:7000,camp:2}),s=approach(c,3);await put({c,s});await shot('13-wall',900);await act('bag');await shot('14-bag');await cb();await act('pause');await shot('15-pause');await cb(1);await shot('16-help');await cb()})
  await step('glacier',async()=>{const c=start('N',{day:10,acc:6500}),s=approach(c,1);Object.assign(s,{i:1,d:20});await put({c,s});await shot('17-open',1200)})
  await step('summit',async()=>{const c=calm(start('S',{camp:5,day:16,acc:7300,stam:85,slot:1,ice:50}));await put({c,s:null});await shot('18-high');await go('next');await shot('19-plan');await go('summit');await p.locator('#flow .on').waitFor({timeout:30000});await shot('20-push',900);await act('map');await shot('21-map');await cb()})
  await step('top',async()=>{const c=calm(start('S',{camp:5,day:16,acc:7300,stam:85})),s=push(c,{hour:23,flow:2,bottles:4,going:[...c.crew],turn:14});Object.assign(s,{i:7,d:84,hap:[],passed:{},clock:s.clock+560});await put({c,s});await act('auto');await p.locator('#panel h2',{hasText:'登顶'}).waitFor({timeout:45000});await shot('22-top');await cb(1);await shot('23-photo',900)})
  await p.close()
 }
}
const wanted=(env,all)=>process.env[env]?.split(',')||all,jobs=wanted('SIZE',Object.keys(sizes)).flatMap(z=>wanted('STORY',Object.keys(stories)).map(k=>()=>stories[k](z)))
// Five at a time keeps the graphics card responsive.
await Promise.all(Array.from({length:5},async()=>{for(let j;j=jobs.shift();)await j().catch(e=>{bad++;console.log('STORY',e.message.split('\n')[0])})}))
if(host){if(host.lost.length){bad++;console.log('404',[...new Set(host.lost)])}host.close()}
await browser.close();console.log(bad?bad+' problems':'no problems')

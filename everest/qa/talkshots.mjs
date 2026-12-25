// Close-ups of everyone in base camp at talking distance, and the camp screens.
// node qa/talkshots.mjs <outdir>
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {presets} from '../src/gear.js'
import * as C from '../src/campaign.js'
const out=process.argv[2]||'.cache/v11/talk',only=process.argv.slice(3);fs.mkdirSync(out,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']}),errors=[]
const start=(o={})=>{const c=C.begin({side:'S',...presets.full,crew:['mingma','pasang','yangjin','nima']},77);c.kit.cards=true;return Object.assign(c,{day:3},o)}
async function page(c,size={width:1280,height:720}){
 const p=await b.newPage({viewport:size});p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text().slice(0,600)))
 await p.goto(pathToFileURL(process.cwd()+'/dist/index.html').href);await p.evaluate(c=>localStorage.setItem('everest-v10',JSON.stringify({c,s:null})),c);await p.reload();await p.click('#resume');await p.waitForFunction(()=>document.querySelector('#cover').hidden&&!document.querySelector('#camp').hidden)
 p.go=x=>p.locator('[data-go="'+x+'"]:visible').first().click();p.shot=n=>p.screenshot({path:out+'/'+n+'.jpg',type:'jpeg',quality:90});return p}
const jobs={
 async faces(){const p=await page(start());await p.waitForTimeout(700);await p.shot('arrive')
  for(const id of ['mingma','pasang','yangjin','nima','doctor','hans']){await p.keyboard.press('Tab');await p.go('sheet:team');await p.go('talk:'+id);await p.waitForTimeout(1700);await p.shot('talk-'+id);await p.locator('#panel [data-cb="0"]').click();await p.waitForTimeout(900);await p.shot('answer-'+id);await p.locator('#panel [data-cb="0"]').click();await p.keyboard.press('Tab');await p.waitForTimeout(500)}},
 async meal(){const p=await page(start());await p.keyboard.press('Tab');await p.go('dine');await p.waitForTimeout(1200);await p.shot('menu');await p.keyboard.press('Digit1');await p.waitForTimeout(1500);await p.shot('dish');await p.keyboard.press('Space');await p.waitForTimeout(520);await p.shot('bite')
  for(let i=0;i<30&&await p.locator('[data-eat=bite]').count();i++){await p.waitForTimeout(1300);await p.keyboard.press('Space');if(i===5)await p.shot('half')}
  await p.waitForTimeout(1500);await p.shot('done');await p.locator('[data-eat^=talk]').first().click();await p.waitForTimeout(1600);await p.shot('tabletalk')},
 async games(){const p=await page(start());await p.keyboard.press('Tab');await p.go('drill:goat');await p.waitForTimeout(600);await p.shot('goat0');await p.click('[data-side="1"]');for(let i=0;i<5;i++){await p.locator('.board .can').nth(i*3).click();await p.waitForTimeout(1300)}await p.shot('goat1');await p.click('#quit')
  await p.waitForTimeout(400);if(await p.locator('#side').isHidden())await p.keyboard.press('Tab');await p.go('drill:breath');await p.waitForTimeout(3200);await p.keyboard.down('Space');await p.waitForTimeout(1500);await p.shot('breath');await p.keyboard.up('Space');await p.click('#quit')
  await p.waitForTimeout(400);if(await p.locator('#side').isHidden())await p.keyboard.press('Tab');await p.go('visit:throw');await p.waitForTimeout(1500);await p.shot('tins0');for(let i=0;i<6;i++){await p.keyboard.down('Space');await p.waitForTimeout(480+60*i);await p.keyboard.up('Space');await p.waitForTimeout(i===2?700:900);if(i===2)await p.shot('tins1')}await p.waitForTimeout(3000);await p.shot('tins2')},
 async night(){const p=await page(start({slot:2}));await p.keyboard.press('Tab');await p.go('dine');await p.keyboard.press('Digit2');await p.waitForTimeout(1800);await p.shot('nightmeal')
  const q=await page(start({day:9,camp:2,pack:C.suggest(start())}));await q.waitForTimeout(500);await q.shot('upper-tent');await q.go('view');await q.waitForTimeout(800);await q.shot('upper-out')},
 async phone(){const p=await page(start(),{width:844,height:390});await p.waitForTimeout(500);await p.shot('phone-roam');await p.go('affairs');await p.go('dine');await p.waitForTimeout(900);await p.shot('phone-menu');const q=await page(start(),{width:390,height:844});await q.waitForTimeout(500);await q.shot('tall-roam');await q.go('affairs');await q.waitForTimeout(300);await q.shot('tall-side');await q.go('dine');await q.waitForTimeout(900);await q.shot('tall-menu')}
}
const names=only.length?only:Object.keys(jobs)
await Promise.all(names.map(n=>jobs[n]().then(()=>console.log('ok',n),e=>{console.log('FAIL',n,e.message.slice(0,500));process.exitCode=1})))
await b.close();if(errors.length)console.log([...new Set(errors)].join('\n').slice(0,2500))

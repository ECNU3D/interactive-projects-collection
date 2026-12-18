// Check the local gallery, every episode filter and the existing sheet links.
const { chromium }=require(require.resolve('playwright',{paths:[__dirname,require('path').resolve(__dirname,'../../tiangong')]}));
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
const start=pathToFileURL(path.resolve(__dirname,'../图库/人物图库/index.html')).href;
async function check(b,width){
 const p=await b.newPage({viewport:{width,height:width===390?844:900},isMobile:width===390});
 const failure=[];
 p.on('pageerror',e=>failure.push(e.message));
 p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ERR_ABORTED'))failure.push(r.url())});
 p.setDefaultTimeout(5500);
 const counts=async s=>p.locator(s).count();
 const fit=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&(!dialog.open||dialog.scrollWidth<=dialog.clientWidth+1));
 const snap=async k=>{if(process.argv.includes('--preview'))await p.screenshot({path:path.resolve(__dirname,'../.cache/audit/'+k+width+'.jpg'),quality:88})};
 await p.goto(start);
 assert.equal(await counts('.card'),90,JSON.stringify(failure));
 await p.locator('.shot img').first().evaluate(x=>x.decode());await snap('ref');
 assert(await fit());
 await p.click('[data-person="43"]');
 await p.click('[data-idx="1"]');
 await p.locator('#picture .frame img').evaluate(x=>x.decode());
 await snap('duel');
 assert(await fit());
 await p.keyboard.press('ArrowRight');assert.equal(await p.textContent('#name'),'赖贺');
 await p.click('a[data-jump="51"]');
 assert.equal(await counts('.card'),7);
 assert.equal(await counts('[data-person="43"],[data-person="44"]'),2);
 await p.click('#plus');assert.equal(await counts('.card'),8);
 await p.click('#reset');
 await p.fill('#query','彦丽');assert.equal(await counts('.card'),1);
 await p.click('[data-person="21"]');assert.equal(await counts('.thumbs button'),3);
 await p.keyboard.press('Escape');
 await p.click('#reset');
 await p.click('[data-tab="新收录"]');assert.equal(await counts('.card'),53);
 await p.click('[data-tab="全部"]');assert.equal(await counts('.card'),95);
 const checked=await p.evaluate(async ()=>{
  const $=s=>document.querySelector(s);
  const errors=[];
  let total=0;
  for(let i=0;i<CAST.length;i++){
    const x=CAST[i],id=String(i+1).padStart(2,'0');
    $('[data-person="'+id+'"]').click();
    if($('#name').textContent!==x.name)errors.push(id);
    const media=[x,x.alt,...(x.extra||[])].filter(Boolean);
    for(const [j,a] of media.entries()){
     if(j)$('[data-idx="'+j+'"]').click();
     const img=$('.frame img');
     try{await img.decode()}catch{errors.push('decode '+a.image)}
     if(!img.naturalWidth||img.getAttribute('src')!=='../../'+a.image||$('figcaption a:last-child').getAttribute('href')!==a.imageSource||!/^https:/.test(a.imageUrl))errors.push(a.image);
     total++;
    }
    if(dialog.scrollWidth>dialog.clientWidth+1)errors.push('overflow '+id);
    $('#close').click();
  }
  for(const e of [...EP1,...EP2]){
    $('[data-ep="'+e.n+'"]').click();
    const ids=Array.from(document.querySelectorAll('.card'),c=>CAST[+c.dataset.person-1].name).sort();
    if(!ids.length||ids.join()!==e.people.filter(n=>!CAST.slice(0,5).find(a=>a.name===n)).sort().join())errors.push('ep '+e.n);
    if(!$('#current a')||!$('#current').innerText.includes(e.title))errors.push('title '+e.n);
    if(e.n===15&&!$('#current').innerText.includes('リャン'))errors.push('unresolved');
    if(document.documentElement.scrollWidth>innerWidth+1)errors.push('overflow ep '+e.n);
  }
  const known=[...new Set(CAST_SHEETS.map(x=>x.id))];
  for(const s of CAST_SHEETS){
   if(!s.name||s.name!==CAST[Number(s.id)-1].name)errors.push('sheet '+s.id);
   const i=new Image();i.src=s.src;try{await i.decode()}catch{errors.push(s.src)}
  }
  return {errors,total,known:known.length};
 });
 assert.deepEqual(checked.errors,[]);assert.equal(checked.known,72);
 await p.goto(start+'#ep-16');await p.waitForSelector('[data-person="21"]');
 assert.equal(await counts('.card'),3);
 await p.goto(start+'#24');await p.waitForSelector('#name');
 assert.equal(await p.textContent('#name'),'王虎');
 await p.click('.copy a[href*="人物重绘审核"]');await p.waitForSelector('#focus');
 assert.match(await p.textContent('#focus'),/绿头巾、红围巾/);
 await p.goto(new URL('../index.html',start).href);
 for(const [key,n] of Object.entries({people:95,dishes:59,tools:3}))assert.equal(await counts('#'+key+' article'),n);
 assert.deepEqual(failure,[]);
 console.log('PASS',width,'52 episodes, 95 entries,',checked.total,'references,',checked.known,'sheet links');
 await p.close();
}
(async()=>{const b=await chromium.launch({channel:'chrome'});try{for(const w of [1440,390])await check(b,w)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});


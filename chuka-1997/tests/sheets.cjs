// Run from chuka-1997 with Node, Chrome and Playwright.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../图库/人物重绘审核/index.html')).href;
async function check(browser,width){
 const mobile=width<960;
 const p=await browser.newPage({viewport:{width,height:mobile?844:920},hasTouch:mobile,isMobile:mobile,acceptDownloads:true}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ERR_ABORTED'))errors.push(r.url())});
 p.setDefaultTimeout(6500);
 const el=s=>p.locator(s),click=s=>el(s).click(),name=()=>p.textContent('#name');
 const menu=async()=>{if(mobile)await click('#menu')};
 await p.goto(url);
 assert.equal(await name(),'小当家');
 const list=await p.evaluate(()=>CAST_SHEETS);
 assert.equal(list.length,72);
 const byID=id=>list.find(x=>x.id===id),ids=()=>el('.person').evaluateAll(xs=>xs.map(x=>x.dataset.id));
 assert.deepEqual(list.slice(0,6).map(x=>x.id),['01','11','10','47','13','12']);
 assert.deepEqual(list.slice(-4).map(x=>x.id),['41','42','43','44']);
 assert(list.every((a,i)=>a.debut===a.appearances[0]&&a.debut>=a.arc.start&&a.debut<=a.arc.end&&(!i||list[i-1].debut<=a.debut)));
 assert.equal(await el('#cast .storyHead').count(),18);
 assert.equal(await el('#arc option').count(),71);
 assert.deepEqual(await ids(),list.map(a=>a.id));
 assert.deepEqual(byID('20').appearances,[7,8]);
 assert.deepEqual(byID('38').appearances,[26,27]);
 assert.equal(byID('31').debut,16);
 assert.equal(list.filter(a=>a.batch==='新增').length,36);
 assert.equal(new Set(list.map(a=>a.hd)).size,72);
 assert.equal(await el('.person').count(),72);
 const stats=await p.evaluate(async()=>{
  const $=s=>document.querySelector(s);
  let refs=0;
  for(const [i,a] of CAST_SHEETS.entries()){
   if(i)$('#next').click();
   await $('#hd').decode();
   if(!$('#debut').textContent.includes('第 '+a.debut+' 集')||!$('#segment').textContent.includes(a.arc.name))throw Error('Episode '+a.id);
   if($('#name').innerText!==a.name||$('#hd').getAttribute('src')!==a.hd||$('#hd').naturalWidth!==1536||$('#hd').naturalHeight!==1024||$('#file').getAttribute('href')!==a.hd)throw Error('HD '+a.id);
   if(document.body.scrollWidth>innerWidth+1||$('main').scrollWidth>$('main').clientWidth+1)throw Error('Overflow '+a.name+' '+$('main').scrollWidth+' '+$('main').clientWidth);
   if(a.previous){
    const prior=new Image();prior.src=$('#previous').href;await prior.decode();
    if($('#previous').hidden||prior.naturalWidth!==1536)throw Error('previous '+a.name)
   }
   for(const [j,v] of a.references.entries()){
    if(j)$('[data-ref="'+j+'"]').click();
    await $('#src').decode();
    if($('#src').getAttribute('src')!==v.src||$('#source').getAttribute('href')!==v.imageSource||$('#orig').getAttribute('href')!==v.src)throw Error('reference '+a.id+' / '+j);
    refs++;
   }
  }
  return refs
 });
 assert.equal(stats,114);
 assert(await el('#next').isDisabled());
 const screens=await p.evaluate(()=>{
  const picker=document.getElementById('arc');
  return [...picker.options].slice(1).map(option=>{
   picker.value=option.value;picker.dispatchEvent(new Event('change'));
   return [option.value,[...document.querySelectorAll('.person')].map(b=>b.dataset.id)];
  });
 });
 const arcs=await p.evaluate(()=>sheetStory.arcs);
 assert.deepEqual(arcs.flatMap(g=>Array.from({length:g.end-g.start+1},(_,i)=>i+g.start)),Array.from({length:52},(_,i)=>i+1));
 for(const [key,visible] of screens){
  const [kind,n]=key.split('-'),start=+n,end=kind==='ep'?start:arcs.find(g=>g.start===start).end;
  const members=list.filter(a=>a.appearances.some(t=>t>=start&&t<=end));
  assert(visible.length>0);
  assert.deepEqual(visible,members.filter(a=>a.debut>=start).concat(members.filter(a=>a.debut<start)).map(a=>a.id),key);
 }
 await menu();await el('#arc').selectOption('arc-16');
 const guoba=['21','32','31','01','02','03'];
 assert.deepEqual(await ids(),guoba);
 await click('.person[data-id="32"]');await click('#prev');assert.equal(await name(),'颜丽');
 await click('#next');assert.equal(await name(),'连总督');
 await click('#next');assert.equal(await name(),'贾雄大师');assert.match(await p.textContent('#appearanceNote'),/回忆/);
 assert.equal(new URL(p.url()).hash,'#arc-16/31');await p.reload();
 assert.equal(await name(),'贾雄大师');assert.deepEqual(await ids(),guoba);
 await p.goto(url+'#arc-16');await p.waitForFunction(()=>document.querySelector('#name').textContent==='颜丽');
 assert.deepEqual(await ids(),guoba);
 await click('#storyJump');assert.equal(await el('.person').count(),72);
 await click('#storyJump');assert.deepEqual(await ids(),guoba);
 if(mobile)await click('#hide');
 await click('#storyJump');await menu();await el('#query').fill('第 16 集');assert.deepEqual(await ids(),guoba);
 await el('#query').fill('锅巴');assert.deepEqual(await ids(),guoba.slice(0,3));
 await el('#query').fill('#24');await click('.person[data-id="24"]');assert.equal(await name(),'王虎');
 await menu();await click('#batch');assert.equal(await el('.person').count(),39);
 assert.deepEqual(await ids(),list.filter(a=>a.batch).map(a=>a.id));
 await click('.person[data-id="43"]');await click('#next');assert.equal(await name(),'赖贺');
 assert(await el('#next').isDisabled());
 await menu();await click('.person[data-id="24"]');assert.equal(await name(),'王虎');
 await click('[data-ref="1"]');await click('#viewSrc');await el('#big').evaluate(i=>i.decode());
 assert.equal(await el('#big').getAttribute('src'),byID('24').references[1].src);await click('#closeZ');
 await click('[data-mode="face"]');await click('#viewHD');await el('#big').evaluate(i=>i.decode());
 await click('[data-z="1"]');assert.notEqual(await p.textContent('#percent'),'100%');await click('#closeZ');
 await el('#note').fill('绿头巾，红围巾');await click('[data-state="2"]');await click('#pending');assert.equal(await name(),'初试评审长');
 await p.reload();await click('#prev');assert.equal(await el('#note').inputValue(),'绿头巾，红围巾');
 await menu();await el('#query').fill('双尾蝎');assert.equal(await el('.person').count(),1);await click('.person[data-id="44"]');
 await click('[data-state="1"]');await click('#summary');assert.equal(await el('#rlist button').count(),72);
 assert.equal(await el('#rlist .storyHead').count(),18);
 const [file]=await Promise.all([p.waitForEvent('download'),click('#export')]);const payload=JSON.parse(fs.readFileSync(await file.path(),'utf8'));
 assert.equal(payload.entries.length,72);assert.equal(payload.entries.find(a=>a.id==='44').state,1);assert.equal(payload.entries.find(a=>a.id==='24').state,2);
 assert.deepEqual(payload.entries.map(x=>[x.id,x.arc,x.debut,x.appearances]),list.map(x=>[x.id,x.arc.name,x.debut,x.appearances]));
 const [csv]=await Promise.all([p.waitForEvent('download'),click('#csv')]);assert(fs.readFileSync(await csv.path(),'utf8').includes('绿头巾，红围巾'));
 const legacy={...payload,entries:payload.entries.filter(a=>!list.find(b=>b.id===a.id).batch||['21','24','33'].includes(a.id)).map(a=>({...a,name:a.id==='19'?'饺子兄弟':a.name,state:1,note:'旧意见',revision:undefined}))};
 assert.equal(legacy.entries.length,36);
 legacy.entries.reverse();
 async function load(data){
  let warning;
  const dismissed=new Promise(resolve=>p.once('dialog',async d=>{warning=d.type();await d.accept();resolve()}));
  await el('#load').setInputFiles({name:'review.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await dismissed;assert.equal(warning,'confirm');
 }
 await load(legacy);await click('#rlist [data-id="24"]');
 assert.equal(await el('#note').inputValue(),'旧意见');
 assert.equal(await el('[data-state="0"]').getAttribute('aria-pressed'),'true');
 await click('#summary');assert.match(await p.textContent('#rlist [data-id="44"] em'),/已通过/);
 await load(payload);await click('#rlist [data-id="24"]');
 assert.equal(await el('#note').inputValue(),'绿头巾，红围巾');assert.equal(await el('[data-state="2"]').getAttribute('aria-pressed'),'true');
 await p.goto(new URL('../高清人物图库/index.html',url).href);
 assert.equal(await el('#wall .card').count(),72);
 assert.equal(await el('#wall .arcHead').count(),18);
 assert.deepEqual(await el('#wall .card').evaluateAll(xs=>xs.map(x=>x.hash.slice(1))),list.map(a=>a.id));
 await el('#q').fill('神秘锅巴');assert.equal(await el('.card').count(),3);
 await el('#q').fill('第16集');assert.equal(await el('.card').count(),6);
 await el('#q').fill('王虎');assert.equal(await el('.card').count(),1);await click('.card');assert.equal(await name(),'王虎');
 assert.deepEqual(errors,[]);console.log('PASS',width,'72 sheets,',stats,'references, 18 arcs, 52 episodes, zoom, navigation, export, legacy & current import');
 await p.close();
}
(async()=>{const b=await chromium.launch({channel:'chrome'});try{await Promise.all([390,1440].map(w=>check(b,w)))}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})


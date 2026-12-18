// Run from chuka-1997 with node tests/game-assets.cjs
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url'),dir=path.resolve(__dirname,'../图库/游戏素材');
const resolve=name=>require.resolve(name,{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]});
const {chromium}=require(resolve('playwright'));
const {PNG}=require(path.resolve(path.dirname(resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const file=f=>path.join(dir,f),url=f=>pathToFileURL(file(f)).href;
const library=url('index.html'),review=url('../料理厨具审核/index.html');
const data=require(file('manifest.json')), {assets,recipes,episodes,utensils}=data;
const pngs=Object.values(assets);
const codes=r=>[...r.ingredients,r.process,...r.variants,r.result];
function validate(){
 global.window=global;
 require(file('manifest.js'));
 assert.deepEqual(CHUKA_ASSETS,data);
 assert.equal(episodes.length,52);assert.equal(Object.keys(utensils).length,3);
 assert.equal(Object.keys(recipes).length,70);
 assert.deepEqual(['ingredient','process','result','utensil'].map(k=>pngs.filter(a=>a.kind===k).length),[134,70,71,3]);
 assert.equal(new Set(pngs.map(a=>a.src)).size,278);
 assert.equal(new Set(pngs.map(a=>a.sha256)).size,278);
 assert.equal(Object.values(recipes).flatMap(r=>r.ingredients).length,263);
 assert.equal(assets.I032.role,'prop');
 assert.deepEqual(recipes.D09.variants,['F09-flat']);
 for(const r of Object.values(recipes)){
  assert.equal(assets[r.process].kind,'process');
  assert.equal(assets[r.result].kind,'result');
  assert(r.ingredients.every(id=>assets[id]?.kind==='ingredient'));
  assert(codes(r).every(id=>assets[id].related.includes(r.id)));
  assert.deepEqual(episodes.filter(e=>e.items.includes(r.id)).map(e=>e.n),r.episodes);
 }
 const logs=fs.readFileSync(file('生成提示词.md'),'utf8');
 let clear=1,solid=1,margin=1,total=0;
 for(const a of pngs){
  const buf=fs.readFileSync(file(a.src));
  assert.equal(buf.length,a.bytes,a.id);
  assert.equal(crypto.createHash('sha256').update(buf).digest('hex'),a.sha256,a.id);
  assert(logs.includes('### '+a.id+'　'+a.label),a.id);
  const {width:w,height:h,data:pixels}=PNG.sync.read(buf);
  assert.equal(w,a.width);assert.equal(h,a.height);
  let blank=0,filled=0,x0=w,x1=0,y0=h,y1=0;
  for(let y=0,p=3;y<h;y++)for(let x=0;x<w;x++,p+=4){
   const v=pixels[p];
   if(v<=10)blank++;
   if(v>=220)filled++;
   if(v>128){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  }
  const gap=Math.min(x0/w,(w-1-x1)/w,y0/h,(h-1-y1)/h);
  assert(blank>w*h*.05&&filled>w*h*.035,'Invalid transparency '+a.id);
  assert(gap>0,'Check clipped edge '+a.id);
  clear=Math.min(clear,blank/(w*h));solid=Math.min(solid,filled/(w*h));margin=Math.min(margin,gap);
  total+=buf.length;
 }
 console.log('PASS PNG',pngs.length,'bytes',total,'minimum clear, solid and edge fractions',clear,solid,margin)
}
async function check(browser,w){
 const p=await browser.newPage({viewport:{width:w,height:w<800?844:960},acceptDownloads:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ERR_ABORTED'))errors.push(r.url())});
 p.setDefaultTimeout(13000);
 const el=s=>p.locator(s),click=s=>el(s).click(),attr=(s,k)=>el(s).getAttribute(k),decode=s=>el(s).evaluate(e=>e.decode());
 const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page width at '+w);
 const go=async(url,hash,selector)=>{await p.goto(url+'#'+hash);await el(selector).first().waitFor();await fit()};
 const verify=async id=>{
  await el('#pieces [data-asset="'+id+'"][aria-pressed=true]').waitFor();
  await decode('#hd');
  const src='../游戏素材/'+assets[id].src;
  assert.equal(await attr('#file','href'),src);
  assert.equal(await attr('#hd','src'),src);
  assert.equal(await attr('#file','download'),id+'_'+assets[id].label.replace(' · ','_')+'.png');
  assert.equal(await el('#hd').evaluate(e=>getComputedStyle(e).objectFit),'contain');
  await fit()
 };
 await go(library,'D01','.tile');
 assert.deepEqual(await el('.tile').evaluateAll(els=>els.map(b=>b.dataset.id)),codes(recipes.D01));
 await click('.options [data-bg="dark"]');assert.equal(await attr('body','data-tone'),'dark');
 await click('.tile[data-id="I002"]');await decode('#full');
 assert.equal(await attr('#download','href'),assets.I002.src);
 await p.keyboard.press('ArrowRight');await decode('#full');
 assert.equal(await attr('#full','src'),assets.P01.src);
 await click('#uses a:first-child');await verify('P01');
 await click('#pieces [data-asset="I001"]');await verify('I001');
 await click('#viewHD');await decode('#big');
 assert.equal(await el('#big').evaluate(e=>e.src),url('原料/I001.png'));
 await click('#closeZ');await click('.modes [data-mode="3"]');await verify('F01');
 await p.reload();await verify('F01');
 await click('#forDish');assert.equal(await el('.tile').count(),4);
 await click('#reset');assert.equal(await el('.tile').count(),20);
 await click('#next');assert.equal(await attr('.tile:first-of-type >> nth=0','data-id'),'I021');
 await click('[data-kind="utensil"]');assert.equal(await el('.tile').count(),3);
 await el('#q').fill('永灵刀');assert.equal(await el('.tile').count(),1);
 await click('.tile');await click('#uses a');await verify('T01');
 await click('.modes [data-mode="0"]');await decode('#hd');
 assert.match(await attr('#hd','src'),/设定_v2\.png$/);
 assert.match(await attr('#prior','href'),/设定\.png$/);
 await el('#note').fill('新版刀面');await click('[data-state="1"]');await p.reload();
 assert.equal(await attr('[data-state="1"]','aria-pressed'),'true');
 await go(review,'D09/F09-flat','[data-asset="F09-flat"]');await verify('F09-flat');
 await click('#alternate');await verify('F09');
 await go(library,'ep-16','.tile');
 assert.deepEqual(await el('.tile').evaluateAll(els=>els.map(b=>b.dataset.id).sort()),codes(recipes.D24).sort());
 await el('#episode').selectOption('50');assert(await el('#none').isVisible());
 await el('#episode').selectOption('52');await click('[data-kind="utensil"]');assert.equal(await el('.tile').count(),3);
 await click('#reset');await el('#q').fill('神秘锅巴');assert.equal(await el('.tile').count(),codes(recipes.D24).length);
 await go(review,'D02/I003','[data-asset="I003"]');await verify('I003');
 const [tab]=await Promise.all([p.context().waitForEvent('page'),click('#file')]);
 await tab.waitForLoadState();
 assert.equal(tab.url(),url(assets.I003.src));await tab.close();
 if(w>900){
  await p.goto(review+'#D02');await el('[data-asset="I003"]').waitFor();
  const n=await p.evaluate(()=>{
   const $=s=>document.querySelector(s);let count=0;
   for(const a of CULINARY.all){
    $('.person[data-id="'+a.id+'"]').click();
    const r=CHUKA_ASSETS.recipes[a.id];
    const keys=r?[...r.ingredients,r.process,...r.variants,r.result]:[a.id];
    const buttons=Array.from(document.querySelectorAll('#pieces [data-asset]'));
    if(buttons.length!==keys.length)throw Error(a.id);
    for(const [i,b] of buttons.entries()){
     b.click();
     const id=keys[i],src='../游戏素材/'+CHUKA_ASSETS.assets[id].src;
     if(b.dataset.asset!==id||$('#hd').getAttribute('src')!==src||$('#file').getAttribute('href')!==src)throw Error(a.id+' / '+id);
     count++
    }
   }
   return count
  });
  assert.equal(n,407)
 }
 assert.deepEqual(errors,[]);
 console.log('PASS file:// gallery, isolated images and review',w);
 await p.close()
}
(async()=>{
 if(!process.argv.includes('--ui'))validate();
 if(process.argv.includes('--files'))return;
 const browser=await chromium.launch({channel:'chrome'});
 try{for(const width of [1440,390])await check(browser,width)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

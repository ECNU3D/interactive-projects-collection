// 在 chuka-1997 下执行 node tests/culinary.cjs
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const site=path.resolve(__dirname,'../图库/料理厨具审核'),url=require('node:url').pathToFileURL(site+'/index.html').href;
global.window=global;require(site+'/collection.js');
const {arcs,episodes,all}=CULINARY;
assert.equal(all.length,73);assert.equal(new Set(all.map(a=>a.id)).size,73);
assert.equal(all.filter(a=>a.direct).length,65);
assert.deepEqual(all.filter(a=>a.got).map(a=>a.got),[33,45,48]);
assert.equal(arcs.length,18);assert.equal(episodes.length,52);
assert.deepEqual(all.filter(a=>!a.direct).map(a=>a.id),['D33','D40','D41','D56','D66','D67','D68','D70']);
const hashes=new Set();
for(const [i,a] of all.entries()){
 assert(i===0||all[i-1].eps[0]<=a.eps[0]);
 assert(a.eps.length>0&&a.eps.every(n=>n>=1&&n<=52));
 assert.equal(a.stages.length,3);assert(a.stages.every(s=>s.length>2));
 for(const ref of a.refs){assert(fs.existsSync(path.resolve(site,ref.src)));assert.match(ref.source,/^https?:/)}
 for(const file of [a.hd,a.alt].filter(Boolean)){
 const raw=fs.readFileSync(path.resolve(site,file));
 assert.equal(raw.readUInt32BE(16),1536);assert.equal(raw.readUInt32BE(20),1024);
 hashes.add(crypto.createHash('sha256').update(raw).digest('hex'))
 }
}
assert.equal(hashes.size,74);
async function check(browser,w){
 const mobile=w<=960;
 const p=await browser.newPage({viewport:{width:w,height:mobile?844:920},isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
 p.setDefaultTimeout(6000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ERR_ABORTED'))errors.push(r.url())});
 const el=s=>p.locator(s), click=s=>el(s).click(),name=()=>el('#name').textContent(),menu=async()=>{if(mobile)await click('#menu')};
 await p.goto(url);assert.equal(await name(),'海鲜炒饭');
 assert.equal(await el('#cast .storyHead').count(),18);
 assert.equal(await el('#cast .person').count(),73);
 const stats=await p.evaluate(async()=>{
 const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s)),ref=$('#src'),image=$('#hd');
 const fit=(e,a)=>{if(e.scrollWidth>e.clientWidth+2)throw Error(a.name+' overflow '+e.className+' '+e.scrollWidth+'/'+e.clientWidth)};
 let refs=0,stages=0;
 for(const [i,a] of CULINARY.all.entries()){
 if(i)$('#next').click();
 if($('#name').textContent!==a.name||$('#file').getAttribute('href')!==a.hd||!$('#debut').textContent.includes(a.range))throw Error(a.name+' data');
 await image.decode();if(!image.naturalWidth||image.getAttribute('src')!==a.hd)throw Error(a.id+' invalid');
 for(const e of [document.body,$('main'),$('.modes'),$('.sheet .caption'),$('.titleLine'),$('.art')])fit(e,a);
 for(const [j,b] of $$('.modes button').entries()){
 b.click();const v=$('#frame').getBoundingClientRect(),c=image.getBoundingClientRect();
 if(v.width<130||v.height<110||c.width<v.width-1||c.height<v.height-1||Math.abs(c.width/c.height-1.5)>.02||b.getAttribute('aria-pressed')!=='true')throw Error(a.id+' crop '+j+' '+JSON.stringify(v)+' / '+JSON.stringify(c));
 stages++
 }
 $('.modes button').click();
 if(a.alt){$('#alternate').click();await image.decode();if(image.getAttribute('src')!==a.alt)throw Error(a.id+' alternate');$('#alternate').click()}
 for(const [j,r] of a.refs.entries()){
 if(j)$('[data-ref="'+j+'"]').click();
 await ref.decode();
 if(!ref.naturalWidth||ref.getAttribute('src')!==r.src||$('#source').href!==r.source||$('#orig').getAttribute('href')!==r.src)throw Error(a.name+' reference '+j);
 refs++;
 }
 }
 return {refs,stages};
 });
 assert.equal(stats.stages,292);assert.equal(stats.refs,all.reduce((n,a)=>n+a.refs.length,0));
 const result=await p.evaluate(()=>{
 const picker=document.getElementById('arc');
 return [...picker.options].slice(1).map(o=>{picker.value=o.value;picker.dispatchEvent(new Event('change'));return [o.value,[...document.querySelectorAll('.person')].map(x=>x.dataset.id)]});
 });
 assert.equal(result.length,70);
 for(const [key,ids] of result){
 const [kind,n]=key.split('-'),start=+n,end=kind==='ep'?start:arcs.find(g=>g.start===start).end;
 assert.deepEqual(ids,all.filter(a=>a.eps.some(t=>t>=start&&t<=end)).map(a=>a.id),key)
 }
 await menu();await click('[data-kind="tools"]');assert.equal(await el('.person').count(),3);
 await click('[data-id="T01"]');await click('#next');assert.equal(await name(),'转龙壶');
 await p.reload();assert.equal(await name(),'转龙壶');assert.equal(await el('.person').count(),3);
 await click('#breakdown [data-mode="2"]');await click('#viewHD');await el('#big').evaluate(i=>i.decode());await click('[data-z="1"]');
 assert.notEqual(await el('#percent').textContent(),'100%');
 await click('[data-view="src"]');await el('#big').evaluate(i=>i.decode());await click('#closeZ');
 await el('#note').fill('核对盘龙的鳞纹');await click('[data-state="2"]');await p.reload();assert.equal(await el('#note').inputValue(),'核对盘龙的鳞纹');
 await menu();await click('[data-kind="infer"]');assert.equal(await el('.person').count(),8);
 await click('[data-kind=""]');await el('#query').fill('第16集');assert.equal(await el('.person').count(),1);await click('[data-id="D24"]');
 await click('[data-state="1"]');await click('#summary');assert.equal(await el('#rlist button').count(),73);
 const download=async btn=>{const [f]=await Promise.all([p.waitForEvent('download'),click(btn)]);return fs.readFileSync(await f.path(),'utf8')};
 const json=await download('#export'),entries=JSON.parse(json).entries;
 assert.equal(entries.length,73);assert.equal(entries.find(x=>x.id==='T02').state,2);assert.equal(entries.find(x=>x.id==='D24').state,1);
 assert((await download('#csv')).includes('核对盘龙的鳞纹'));
 await click('#closeR');await click('[data-state="0"]');await click('#summary');
 p.once('dialog',async d=>{assert.equal(d.type(),'confirm');await d.accept()});
 await el('#load').setInputFiles({name:'review.json',mimeType:'application/json',buffer:Buffer.from(json)});
 await el('#rlist button[data-id="D24"] .st1').waitFor({state:'attached'});await click('#rlist button[data-id="D24"]');
 assert.equal(await el('[data-state="1"]').getAttribute('aria-pressed'),'true');
 await p.goto(new URL('gallery.html',url).href);
 assert.equal(await el('.gcard').count(),73);assert.equal(await el('.gHead').count(),18);
 await click('nav a[href="#tools"]');await el('nav a[href="#tools"][aria-current="true"]').waitFor();assert.equal(await el('.gcard').count(),3);
 await click('nav a[href="#dishes"]');await el('nav a[href="#dishes"][aria-current="true"]').waitFor();assert.equal(await el('.gcard').count(),70);
 await el('#q').fill('神秘锅巴');await click('.gcard');assert.equal(await name(),'神秘锅巴');
 assert.deepEqual(errors,[]);console.log('PASS '+w+'px, 73 entries, 74 PNGs, '+stats.refs+' references, '+stats.stages+' views, 52 episodes, 18 arcs, notes and export/import');
 await p.close()
}
(async()=>{const b=await chromium.launch({channel:'chrome'});try{await Promise.all([1440,390].map(w=>check(b,w)))}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})

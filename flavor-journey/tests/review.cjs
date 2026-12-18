// node flavor-journey/tests/review.cjs
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.cwd(),require('node:path').resolve(__dirname,'../../tiangong')]}));
const assert=require('node:assert/strict');
const fs=require('node:fs');
const url=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../index.html')).href;
async function test(browser,width){
  const context=await browser.newContext({viewport:{width,height:900},locale:'zh-CN',acceptDownloads:true});
  try{
    const page=await context.newPage(), errors=[];
    const cmd=(key,scope='')=>page.locator(scope+' [data-cmd="'+key+'"]').first().click();
    const count=sel=>page.locator(sel).count();
    const decode=()=>page.locator('img').evaluateAll(list=>Promise.all(list.map(img=>img.decode())));
    const close=async()=>{await cmd('close');await page.locator('#panel #dialog-title').waitFor({state:'detached'})};
    const text=sel=>page.locator(sel).innerText();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('requestfailed',r=>errors.push(r.url()));
    page.setDefaultTimeout(5000);
    await page.goto(url);
    await decode();
    await cmd('outline');
    await cmd('chapter:0','#panel');
    const note='确认节奏 <结局> & "留一碗"';
    await cmd('status:2');
    await page.locator('textarea').fill(note);
    for(let i=1;i<6;i++) await cmd('swap:chapter-'+i);
    await cmd('swap:ending');
    assert.equal(await text('#dialog-title'),'添双筷子');
    await close();
    await cmd('mode:map');
    assert.equal(await count('.map-pin'),6);
    await cmd('chapter:1','.map-view');
    await cmd('art:scene-2','#panel');
    await cmd('zoom:scene-2','#panel');
    await decode();
    await cmd('zoom-size');
    assert.equal(await count('#zoom.native'),1);
    await cmd('unzoom');
    await cmd('status:1');
    await cmd('back');
    assert.equal(await text('#dialog-title'),'江火争鲜');
    await close();
    await page.goto(url+'#gallery');
    await page.locator('.item-grid').first().waitFor();
    assert.equal(await count('.art-card'),38);
    await decode();
    await cmd('filter:厨具');
    assert.equal(await count('.art-card'),6);
    await cmd('art:tool-1');
    await cmd('swap:tool-2');
    assert.equal(await text('#dialog-title'),'长柄铁锅');
    await close();
    await page.reload();
    await cmd('review');
    assert.equal(await count('.review-rows button'),50);
    await cmd('review-filter:2');
    assert.equal(await count('.review-rows button'),1);
    await cmd('entry:chapter-0');
    assert.equal(await page.locator('textarea').inputValue(),note);
    await cmd('back');
    const downloaded=page.waitForEvent('download');
    await cmd('export');
    const file=await downloaded;
    const report=JSON.parse(fs.readFileSync(await file.path(),'utf8'));
    assert.equal(report.entries.length,50);
    assert.equal(report.reviewed,2);
    assert.equal(report.entries[0].note,note);
    assert.equal(report.entries[0].status,'需修改');
    assert.equal(report.entries.find(r=>r.id==='scene-2').status,'已通过');
    await close();
    await page.goto(url+'#original');
    await cmd('refs');
    assert.equal(await count('details[open]'),16);
    assert.equal(await count('.sources a'),11);
    await cmd('refs');
    assert.equal(await count('details[open]'),0);
    for(const w of [320,360,390,610,768,781,980,992,1171,1280,1440]){
      await page.setViewportSize({width:w,height:850});
      for(const p of ['story','play','gallery','original']){
        await page.goto(url+'#'+p);
        await page.locator('nav a[href="#'+p+'"][aria-current]').waitFor();
        const sw=await page.evaluate(()=>document.body.scrollWidth);
        assert(sw<=w,p+' width '+w+' overflow '+sw);
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PASS '+width+'px · 6 chapters, map, fullscreen, 38 images, 50 review items, JSON, 16 arcs, layout 320–1440');
  }finally{await context.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{for(const w of [1440,390]) await test(browser,w)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

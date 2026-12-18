// Run with Playwright and Chrome installed, from the kabutack directory.
const fs = require('node:fs'), path = require('node:path'), url = require('node:url');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const review = url.pathToFileURL(path.resolve('review/all/audit.html')).href;
(async () => {
  const browser = await chromium.launch({channel:'chrome',headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1360,height:940}});
    const faults = [];
    page.setDefaultTimeout(8000);
    page.on('pageerror',e=>faults.push(e.message));
    await page.goto(review);
    const records = page.locator('article');
    assert.equal(await records.count(),20);
    for(const link of await page.locator('a').evaluateAll(ls=>ls.map(el=>el.href)))
      assert.ok(fs.existsSync(url.fileURLToPath(link)),link);
    const shot = name=>page.screenshot({path:'blender/work/audit'+name+'.jpg',quality:87});
    await page.locator('article img').first().evaluate(im=>im.decode());
    await shot('top');
    for(const width of [320,375,600,686,768,1360]) {
      await page.setViewportSize({width,height:850});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      if(width===375)await shot('mobile');
    }
    const video = page.locator('#shot');
    const waitForFrame = f=>page.waitForFunction(f=>{
      const v = document.getElementById('shot');
      return !v.seeking && v.readyState>=2 && Math.floor(v.currentTime*30)+1===f &&
        document.getElementById('seek').valueAsNumber===f;
    },f);
    for (const art of await records.all()){
      const id = await art.getAttribute('id');
      await page.selectOption('#jump',id);
      await page.waitForFunction(()=>document.querySelector('article:target img')?.naturalWidth>0);
      await art.locator('button').click();
      await waitForFrame(1);
      await page.keyboard.press('ArrowRight');
      await waitForFrame(2);
      await page.keyboard.press('Shift+ArrowRight');
      await waitForFrame(17);
      await page.keyboard.press('ArrowLeft');
      await waitForFrame(16);
      await page.locator('#seek').focus();
      await page.keyboard.press('End');
      await waitForFrame(300);
      if(id==='B07')await shot('frame');
      assert.equal(await video.evaluate(v=>v.duration),10);
      await page.click('#play');
      await page.waitForFunction(()=>{const v=document.querySelector('#shot');return !v.paused&&v.currentTime>0&&v.currentTime<2});
      await page.click('#play');
      await page.waitForFunction(()=>document.querySelector('#shot').paused);
      await page.keyboard.press('Escape');
      console.log(id,'player OK');
    }
    assert.deepEqual(faults,[]);
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

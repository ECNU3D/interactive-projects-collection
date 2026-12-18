const assert = require('node:assert/strict');
const path = require('node:path');
const url = require('node:url');
const {chromium} = require('playwright');
const base = url.pathToFileURL(path.resolve('review/all/compare.html')).href;
(async()=>{
  const browser = await chromium.launch({channel:'chrome',headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1390,height:983}});
    const faults=[];
    page.on('pageerror',e=>faults.push(e.message));
    page.on('requestfailed',r=>{if(r.failure().errorText!=='net::ERR_ABORTED')faults.push(r.url())});
    page.setDefaultTimeout(9000);
    await page.goto(base);
    const click=s=>page.locator(s).first().click();
    const sameFrame=async n=>page.waitForFunction(n=>[...document.querySelectorAll('video')].every(
      v=>v.readyState>=2 && !v.seeking && v.paused && Math.floor(v.currentTime*30)===n),n);
    const playing=async id=>page.waitForFunction(id=>document.querySelector('#current').src.includes('/'+id.toLowerCase()+'/motion.mp4')&&
      [...document.querySelectorAll('video')].every(v=>v.readyState>=2&&!v.paused&&v.currentTime>.08),id);
    for(const id of ['B06','B07','B09','DK','TJ']){
      if(id!=='B06')await click('[data-id='+id+']');
      await playing(id);
      await click('#play');
      await page.selectOption('#speed','0.5×');
      await click('#play');
      await playing(id);
      assert.ok(await page.locator('video').evaluateAll(ls=>ls.every(v=>v.playbackRate===.5)));
      await click('#sound');
      assert.ok(await page.locator('#previous').evaluate(v=>v.muted));
      for(const step of await page.locator('#moments button').all()){
        await step.click();
        const n=Number(await step.getAttribute('data-frame'));
        await sameFrame(n);
      }
      await page.keyboard.press('ArrowLeft');
      await sameFrame(297);
      await click('#next');await sameFrame(298);
      await page.screenshot({path:'blender/work/revision2/site-'+id+'.jpg',quality:91});
      assert.equal(await page.locator('#model').getAttribute('href'),'../'+id.toLowerCase()+'/index.html');
      console.log('PASS',id);
    }
    for(const width of [1100,800,650,600,440,375,320]){
      await page.setViewportSize({width,height:815});
      const viewport=await page.evaluate(()=>document.documentElement.scrollWidth);
      assert.equal(viewport,width,'overflow');
      if(width===375)await page.screenshot({path:'blender/work/revision2/mobile.jpg'});
    }
    assert.deepEqual(faults,[]);
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

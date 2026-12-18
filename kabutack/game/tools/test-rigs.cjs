// Exercise the offline WebGL stages in an isolated browser, with all episodes
// unlocked just for this visual pass. test-campaign.cjs tests real progression.
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../../tiangong')]}));
const file=pathToFileURL(path.resolve(__dirname,'../../和平星大作战.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:1120,height:704}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.stack));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    p.setDefaultTimeout(14000);
    const shot=async key=>{
      if(process.env.RIG_SHOTS)await p.screenshot({path:path.join(process.env.RIG_SHOTS,key+'.jpg'),quality:89});
    };
    const time=()=>p.evaluate(()=>document.getElementById('mission').dataset.time);
    const cast=()=>p.locator('#screen').getAttribute('data-cast');
    const menu=async()=>{await p.keyboard.press('Escape');await p.click('#toMap')};
    await p.addInitScript(()=>localStorage.setItem('kabu-peace-v1',JSON.stringify({
      story:Array(51).fill(16000),shards:[false,false,false],mute:true
    })));
    await p.goto(file+'#story');
    await p.waitForSelector('.stPoster #screen[data-cast="B09 B01"]');
    assert(await p.evaluate(()=>!!document.getElementById('screen').getContext('webgl2')));
    await shot('map52');
    await p.click('#castBook');
    await p.waitForFunction(()=>document.querySelector('.stCast #screen')?.dataset.cast.split(' ').length===20);
    const names=(await cast()).split(' ');
    assert.equal(new Set(names).size,20);
    await shot('all');
    for(const id of names){
      await p.locator('[data-preview="'+id+'"]').click();
      await p.waitForSelector('#modelStage #screen');
      assert.equal(await cast(),id);
      if(['B05','SUP'].includes(id))await shot('spot-'+id);
      await p.click('#skipForm');
      await p.waitForSelector('.stCast #screen');
    }
    await p.click('#stClose');
    const choose=async n=>p.evaluate(n=>{
      const first=()=>+document.querySelector('[data-episode]').dataset.episode;
      while(first()>n)document.getElementById('prevChapter').click();
      while(first()+12<n)document.getElementById('nextChapter').click();
      document.querySelector('[data-episode="'+n+'"]').click();
      document.getElementById('storyStart').click();
    },n);
    const layout=async()=>{
      const geom=await p.evaluate(()=>{
        const bounds=id=>document.getElementById(id).getBoundingClientRect();
        const m=bounds('mission'),f=bounds('seriesFoot'),s=bounds('screen');
        return [m.width/m.height,f.bottom-innerHeight,m.bottom-f.top,s.height];
      });
      assert(Math.abs(geom[0]-16/9)<.01&&geom[1]<2&&geom[2]<2&&geom[3]>35,JSON.stringify(geom));
    };
    let count=0;
    for(let i=1;i<=52;i++){
      await choose(i);
      await p.waitForSelector('#playField #screen');
      await p.waitForSelector('#stMorph:enabled');
      assert((await cast()).length>0,'missing cast '+i);
      assert.equal(await p.locator('#seriesPlay img').count(),0);
      await layout();
      if(await p.isVisible('#crew'))count++;
      if(process.env.RIG_SHOTS){await p.waitForTimeout(160);await shot('play'+i)}
      const selected={1:'B01',2:'B01',9:'B01',13:'REF',30:'B01',35:'B01',46:'B01',51:'B01',52:'B01'};
      if(selected[i]){
        const label=await p.textContent('#morphLabel');
        await p.keyboard.press('f');await p.waitForSelector('#modelStage #screen');
        assert.equal(await cast(),selected[i],'active player '+i);
        const stopped=await time();
        if(i===1){
          await p.waitForTimeout(600);await shot('live1');
          await p.mouse.move(583,283);await p.mouse.down();await p.mouse.move(716,315,{steps:4});await p.mouse.up();
          await shot('turn');
        }
        assert.equal(await time(),stopped);
        if(i!==1)await p.click('#skipForm');
        await p.waitForSelector('#closeUp',{state:'hidden'});
        await p.waitForSelector('#playField #screen');
        if(i===1){
          assert.equal(await p.textContent('#morphLabel'),'还原');
          assert(await p.evaluate(()=>JSON.parse(localStorage.getItem('kabu-peace-v1')).badges.includes('transform')));
          await shot('super1');
          await p.click('#stMorph');await p.keyboard.press('Escape');
          assert.equal(await p.textContent('#morphLabel'),label);
        }
      }
      await menu();
      if(i%13===0)console.log('PASS field',i);
    }
    for(const [width,height] of [[390,844],[320,568],[844,390],[768,1024]]){
      await p.setViewportSize({width,height});
      for(const i of [1,13]){
        await choose(i);
        await p.waitForSelector('#playField #screen');
        await layout();await shot('device-'+width+'-'+i);
        await p.click('#stMorph');await shot('morph-'+width+'-'+i);
        await p.click('#skipForm');await menu();
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PASS 20 live previews, 52 episodes including',count,'companion stages, transform, restore, drag, timing and responsive layout');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});


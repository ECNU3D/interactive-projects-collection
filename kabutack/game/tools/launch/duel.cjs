// Off-screen recording of two real local versus rallies. Run with
// node tools/launch/duel.cjs [desktop|phone]. Chrome and ffmpeg are required.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const game = path.resolve(__dirname, '../..');
const out = path.join(game, 'test-results/launch');
const paths = [game, path.resolve(game, '../../tiangong')];
const { chromium } = require(require.resolve('playwright', { paths }));
const esbuild = require(require.resolve('esbuild', { paths }));
const site = 'https://peace-star.test/';
const FPS = 30;
const FRAMES = FPS * 6;

// On each indicated frame change direction and optionally tap a button.
// Directions refer to the screen. No coordinates of game entities, match
// events or outcomes are set by the recording script.
const rallies = {
  desktop: [
    {0:'ur',8:'u ShiftLeft',12:'u KeyF',25:'d',31:'dl',41:'d',50:'r',57:'ur',
      61:'dr',62:'u KeyJ',78:'ul',87:'u KeyJ',91:'ur',100:'r',105:'d',128:'ur',131:'d ShiftLeft',146:'dr Space'},
    {0:'dl',6:'d ShiftRight',25:'l',35:'d',42:'d KeyK',48:'d KeyO',61:'u KeyL',
      89:'ur',91:'dl',99:'d',115:'d ShiftRight',126:'ul',131:'dl',135:'d'},
  ],
  phone: [
    {0:'ur',7:'u ShiftLeft',26:'d KeyE',27:'dr',31:'dr KeyF',33:'d',47:'dl',56:'d',
      62:'ur',85:'u',104:'ur',114:'u ShiftLeft',125:'ur',142:'l',148:'u'},
    {0:'dl',9:'d ShiftRight',26:'dl',27:'d',32:'d KeyO',48:'dr',58:'d KeyK',62:'l',
      76:'u KeyL',111:'dl',114:'ur',122:'u',144:'u ShiftRight',154:'u Enter'},
  ],
};

// Replace the RAF scheduler only in this in-memory bundle. Every captured
// image still goes through the game's full per-frame update and renderer.
function clock() {
  window.readSticks = () => [stick.x,stick.z,blueStick.x,blueStick.z];
  window.stepVideo = () => {
    then = 0;
    frame(1000 / 30);
    return {
      t:m.time, score:m.score, stats:m.stats, owner:m.star.owner, hold,
      super:[m.players[0].super,m.players[2].super],
      dash:[m.players[0].dash,m.players[2].dash],
      sticks:window.readSticks(),
    };
  };
  window.enterVideo = () => {
    document.querySelector('[data-format="versus"]').click();
    document.querySelector('[data-mode="classic"]').click();
    document.querySelector('#primary').click();
    if (!m?.versus) throw Error('Versus mode did not start');
    // Wait out the countdown before the first recorded frame.
    while (countdown > 0) step(.05,.05);
    then = 0;
    frame(0);
    return {
      twins:document.body.classList.contains('twins'),
      quality:screen.dataset.quality,
    };
  };
}
const source = fs.readFileSync(path.join(game, 'src/main.js'), 'utf8');
assert(source.includes('requestAnimationFrame(frame)'));
const bundle = esbuild.buildSync({
  stdin:{
    contents:source.replaceAll('requestAnimationFrame(frame)', 'void 0') + '\n(' + clock + ')();',
    resolveDir:path.join(game,'src'), sourcefile:'main.js',
  },
  bundle:true, write:false, format:'iife', target:'es2020',
  nodePaths:paths.map(dir=>path.join(dir, 'node_modules')),
}).outputFiles[0].text;

async function load(page) {
  await page.addInitScript(() => {
    localStorage.setItem('kabu-peace-v1',JSON.stringify({
      mute:true,shards:[false,false,false],preferences:{quality:'high'},
    }));
  });
  await page.route('**/*', route => {
    const url=new URL(route.request().url());
    if (url.origin+'/'!==site) return route.abort();
    if (url.pathname==='/play.js') return route.fulfill({contentType:'text/javascript',body:bundle});
    const file=path.resolve(game,'.'+url.pathname);
    if(!file.startsWith(game+path.sep)||!fs.existsSync(file))return route.fulfill({status:404});
    return route.fulfill({path:file});
  });
  await page.goto(site+'index.html#match');
  await page.waitForSelector('#loading',{state:'hidden'});
  return page.evaluate(()=>window.enterVideo());
}

function keys(page) {
  const maps=[{l:'a',r:'d',u:'w',d:'s'},{l:'ArrowLeft',r:'ArrowRight',u:'ArrowUp',d:'ArrowDown'}];
  let held=[];
  return async (dirs,buttons)=>{
    const next=dirs.flatMap((dir,i)=>[...dir].map(letter=>maps[i][letter]));
    for(const key of held)if(!next.includes(key))await page.keyboard.up(key);
    for(const key of next)if(!held.includes(key))await page.keyboard.down(key);
    for(const button of buttons)await page.keyboard.press(button);
    held=next;
  };
}

async function fingers(page,client) {
  const {sticks,actions}=await page.evaluate(()=>{
    function point(el){
      const r=el.getBoundingClientRect();
      return {x:r.x+r.width/2,y:r.y+r.height/2,size:r.width};
    }
    const sticks=Array.from(document.querySelectorAll('.duoStick'),point);
    const actions=Object.fromEntries(Array.from(document.querySelectorAll('[data-duo]'),el=>[el.dataset.duo,point(el)]));
    return {sticks,actions};
  });
  const touch=(type,touchPoints=[])=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
  let active=false,release=false;
  return async (dirs,buttons)=>{
    if(release){await touch('touchEnd');active=false}
    if(!active){
      await touch('touchStart',sticks.map(({x,y},i)=>({x,y,id:i+1})));
      active=true;
    }
    const points=sticks.map(({x,y,size},i)=>{
      const d=dirs[i],reach=Math.round(size*.39)/Math.sqrt(d.length);
      return {id:i+1,x:x+reach*(d.includes('r')-d.includes('l')),
        y:y+reach*(d.includes('d')-d.includes('u'))};
    });
    await touch('touchMove',points);
    // Chrome can coalesce consecutive touch moves into the following refresh.
    // Wait for the two native pointer handlers to process this change.
    const expected=dirs.flatMap(d=>[d.includes('r')-d.includes('l'),d.includes('d')-d.includes('u')]
      .map(n=>n/Math.sqrt(d.length)));
    await page.waitForFunction(target=>window.readSticks().every((n,i)=>Math.abs(n-target[i])<.001),
      expected,{timeout:2000});
    if(buttons.length) {
      const taps=buttons.map((key,i)=>({id:i+3,x:actions[key].x,y:actions[key].y}));
      await touch('touchStart',[...points,...taps]);
    }
    release=!!buttons.length;
    return release;
  };
}

function encode(name) {
  const output=path.join(out,'duel-'+name+'.mp4');
  const proc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate',String(FPS),
    '-f','image2pipe','-vcodec','png','-i','pipe:0','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-crf','14',
    '-preset','fast','-threads','6','-movflags','+faststart',output],
    {windowsHide:true,stdio:['pipe','ignore','inherit']});
  const exit=once(proc,'close');
  return {async send(image){if(!proc.stdin.write(image))await once(proc.stdin,'drain')},
    async finish(){proc.stdin.end();const [code]=await exit;assert.equal(code,0)}};
}

async function record(browser,name) {
  const mobile=name==='phone';
  const context=await browser.newContext({
    hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2.5:1.5,
    viewport:mobile?{width:432,height:768}:{width:1280,height:720},
  });
  const page=await context.newPage(),client=await context.newCDPSession(page);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.stack));
  let encoder;
  try {
    assert.deepEqual(await load(page),{twins:mobile,quality:'high'});
    console.log(name,await page.evaluate(()=>[innerWidth,innerHeight,devicePixelRatio,
      document.querySelector('#screen').width,document.querySelector('#screen').height]));
    const send=mobile?await fingers(page,client):keys(page);
    const dirs=['',''],actions=rallies[name],dashed=[false,false];
    let state,last=-1,release=false;
    if(!process.env.DUEL_CHECK)encoder=encode(name);
    const start=Date.now();
    for(let i=0;i<FRAMES;i++) {
      const buttons=[];
      let changed=false;
      actions.forEach((path,j)=>{
        if(path[i]){
          const [dir,key]=path[i].split(' ');
          dirs[j]=dir;
          if(key)buttons.push(key);
          changed=true;
        }
      });
      if(changed||release)release=await send(dirs,buttons);
      state=await page.evaluate(()=>window.stepVideo());
      if(errors.length)throw Error(errors.join('\n'));
      for(let j=0;j<2;j++)if(state.dash[j]>0)dashed[j]=true;
      if(state.owner!==last||buttons.length||i%30===0){
        console.log(name,i,'owner',state.owner,'score',state.score,...buttons,
          mobile?state.sticks.map(n=>n.toFixed(2)).join(' '):'');
        last=state.owner;
      }
      if(encoder||[15,45,95,138,168].includes(i)){
        const png=await page.screenshot({type:'png',scale:'device'});
        assert.equal(png.readUInt32BE(16),mobile?1080:1920);
        assert.equal(png.readUInt32BE(20),mobile?1920:1080);
        if(encoder)await encoder.send(png);
        else fs.writeFileSync(path.join(out,'duel-'+name+'-'+i+'.png'),png);
      }
    }
    console.log(name, Math.round((Date.now()-start)/100)/10+'s',state);
    assert(dashed.every(Boolean)&&state.super.every(Boolean),'both players must dash and transform');
    assert.equal(state.score[0]+state.score[1],1,'a rally should end with a goal');
  } finally {
    if(errors.length)console.error(errors);
    await context.close();
    if(encoder)await encoder.finish();
  }
}

(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true,args:[
    '--enable-gpu','--enable-unsafe-swiftshader','--disable-background-timer-throttling',
  ]});
  try{
    for(const name of process.argv[2]?[process.argv[2]]:['desktop','phone']){
      assert(Object.hasOwn(rallies,name));
      await record(browser,name);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});


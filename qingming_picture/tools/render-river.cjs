// Offline pickup shots for the 138.5 s Bilibili edit. Does not touch the Toy.
const { chromium } = require('playwright-core');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const out = 'test-results/release/stable';
const base = process.env.GAME_URL || 'http://127.0.0.1:8420';
const shots = [
  // Name, number of output frames, time on the matching game clock, HUD.
  ['passage', 213, (219-27)/30, true],
  ['wake', 285, 1.5, false],
  ['arch', 96, 43.5, false],
  ['morning', 174, 49.5, false],
  ['evening', 180, 61.5, false],
];
const sample = process.argv.includes('--sample');
const select = process.argv.slice(2).filter(a => !a.startsWith('--'));
fs.mkdirSync(out,{recursive:true});

async function shoot(browser,[name,frames,clock,hud]) {
  const page = await browser.newPage({
    viewport: hud ? {width:1440,height:810} : {width:1920,height:1080},
    deviceScaleFactor:4/3
  });
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,500))});
  // Only in this capture, solve the river on every 1/90 s exposure sample.
  // Avoid a floating point carry dropping one step on exact tick boundaries.
  await page.route('**/js/current.js',route=>{
    let source=fs.readFileSync('js/current.js','utf8');
    assert(source.includes('debt += elapsed;') && source.includes('1 / 24 : 1 / 36'));
    source=source.replace('level === 0 ? 1 / 24 : 1 / 36','1 / 90')
      .replace('debt += elapsed;', 'debt += elapsed > 0 ? dt : 0;');
    return route.fulfill({contentType:'application/javascript',body:source});
  });
  await page.addInitScript(()=>{
    const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>{
      if(fn.name==='tick'){window.renderStep=fn;return 100}
      return raf(fn);
    };
    let seed=165;
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  });
  await page.goto(base+'/?shot=1&x=424&z=49');
  await page.waitForFunction(()=>window.renderStep,null,{timeout:20000});
  await page.evaluate(async ({name,clock,hud})=>{
    await document.fonts.ready;
    const {journey,controls:c,camera:cam,world,renderer}=APP;
    journey.quality(2);
    world.water.userData.refreshMs=0;
    journey.narrate=false;
    APP.audio.guide=false;
    const period=(name==='arch'||name==='evening')?2:0;
    journey.period=period;
    world.lights.period(period);
    // Lock the shadow-map grid per setup, even when the camera crosses a cell.
    const anchor={passage:[415,48],wake:[440,-9],arch:[465,-30],
      morning:[402,24],evening:[450,-38]}[name];
    const follow=world.lights.follow;
    world.lights.follow=()=>follow(...anchor);
    const canvas=renderer.domElement;
    const plate=document.createElement('canvas');
    plate.width=1920;plate.height=1080;
    if(hud){
      // This cut begins in the middle of a playthrough, after the menu transition.
      document.querySelector('#title-screen').style.setProperty('display','none','important');
      canvas.after(plate);
      canvas.style.opacity='0';
      plate.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;';
    }
    const ctx=plate.getContext('2d',{alpha:false});
    ctx.imageSmoothingQuality='high';
    let time=0,toastEnd=Infinity;
    performance.now=()=>10000+1000*time;
    const delay=window.setTimeout.bind(window);
    window.setTimeout=(fn,ms,...args)=>{
      if(ms===3300){toastEnd=time+3.3;return -1}
      return delay(fn,ms,...args);
    };
    const animations=new WeakMap();
    const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
    const look=(x,y,z,a,b,d)=>{
      c.pos.set(x,y,z);cam.position.copy(c.pos);cam.lookAt(a,b,d);
    };
    const eyeUp=y=>-1+(y+1)*.12;
    let frame=0,sub=0;
    c.update=()=>{
      const t=(frame+sub/3)/30;
      if(hud){
        if(!c.deck){look(415,2,58,425,3,15);return}
        const h=c.deck.position;
        if(!c.chase){
          const a=smooth(t*30/91);
          c.yaw=-.24-.24*a;c.pitch=-.055+.086*a;
          c.pos.set(h.x-.02,eyeUp(h.y)+2.04,h.z+.12);
          c.aim();
        }else{
          const a=smooth((t*30-91)/144),yaw=-.57-.47*a,pitch=-.42+.17*a;
          const r=11.5*Math.cos(pitch),y=eyeUp(h.y);
          look(h.x+r*Math.sin(yaw),y+1.3-11.5*Math.sin(pitch),h.z+r*Math.cos(yaw),h.x,y+1.19,h.z);
        }
      }else if(name==='wake'){
        const b=world.boats.moving[1].g.position;
        const y=eyeUp(b.y);
        if(frame<180)look(b.x-11+.84*t,y+8.1-.35*t,b.z+18.8,b.x,y+1.08,b.z+3.35);
        else look(b.x-10.2,y+3.61,b.z+11.55-(t-6)*1.26,b.x-.7,y+1.24,b.z+2.);
      }else if(name==='arch')look(471-2.4*t,4.85+.62*t,-31+.55*t,433,4.4,4);
      else if(name==='morning')look(398+1.35*t,2.8+.85*t,28-1.7*t,436,4.1,3);
      else look(454-t*1.5,1.12+.29*t,-45+t*2.3,426,3.15,2);
    };
    // Advance all hulls to their original places and give the river at least
    // 4 seconds of continuous wake history after a location cut.
    const warm=Math.min(360,Math.round(clock*90));
    const start=clock-warm/90;
    for(const b of world.boats.moving)if(b.cruise)b.g.position.z+=start*b.cruise*b.dir;
    window.expose=(i,capture)=>{
      frame=i;
      for(sub=0;sub<3;sub++){
        time=clock+(frame*3+sub)/90;
        if(hud && frame===0 && !sub)journey.boat();
        if(hud && frame===91 && !sub)c.toggleFly();
        renderStep(10000+1000*time);
        const u=world.water.material.uniforms;
        if(!u.activeGrid.value||u.mirrorOffset.value.lengthSq()>1e-10||
           u.eye.value.distanceTo(cam.position)>1e-6)throw Error('Stale water at '+frame);
        if(capture){
          // One weighted shutter per output frame. Never cross a cut or blend the HUD.
          ctx.globalAlpha=[1,2/3,.25][sub];
          ctx.drawImage(canvas,0,0,plate.width,plate.height);
        }
      }
      if(!capture)return;
      if(!hud)return plate.toDataURL('image/jpeg',.981).split(',')[1];
      if(time>toastEnd)document.querySelector('#toast').hidden=true;
      for(const a of document.getAnimations()){
        if(!animations.has(a)){a.pause();animations.set(a,time)}
        a.currentTime=(time-animations.get(a))*1000;
      }
      if(!c.deck || c.chase!==(frame>=91))throw Error('Wrong camera at '+frame);
    };
    window.startFrame=-Math.round(warm/3);
  },{name,clock,hud});
  let first=await page.evaluate(()=>startFrame);
  const t0=Date.now();
  let proc,finished;
  if(!sample){
    proc=spawn('ffmpeg',['-nostdin','-loglevel','error','-y','-f','image2pipe','-framerate','30',
      '-vcodec','mjpeg','-i','pipe:0','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1',
      '-c:v','h264_nvenc','-preset','p5','-rc','constqp','-qp','11','-bf','0',
      '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',out+'/'+name+'.mp4'],
      {stdio:['pipe','inherit','inherit'],windowsHide:true});
    finished=once(proc,'exit');
  }
  try{
    for(let i=first;i<frames;i++){
      const snap=[0,1,38,89,90,91,92,118,179,180,frames-1].includes(i);
      const save=i>=0&&(!sample||snap);
      const raw=await page.evaluate(a=>expose(...a),[i,save]);
      if(errors.length)throw Error(errors.join('\n'));
      if(save){
        const buf=hud ? await page.screenshot({type:'jpeg',quality:98,scale:'device'}) : Buffer.from(raw,'base64');
        if(snap)fs.writeFileSync(out+'/'+name+'-'+i+'.jpg',buf);
        if(proc&&!proc.stdin.write(buf))await once(proc.stdin,'drain');
      }
      if(i%60===0)console.log(name,i,((Date.now()-t0)/1000).toFixed(2)+'s');
    }
  }finally{
    if(proc){proc.stdin.end();assert.equal((await finished)[0],0)}
    await page.close();
  }
  console.log('complete',name,frames);
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
  try{
    for(const shot of shots)if(!select.length||select.includes(shot[0]))await shoot(browser,shot);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

// Local recording stage. Rebuild the current game in memory, attach a timeline,
// advance just the game clock and save real browser frames. Never edits the Toy.
const fs = require('node:fs'), path = require('node:path');
const root=path.resolve(__dirname,'../..'), out=path.join(root,'test-results/launch/rushes');
const paths=[root,path.resolve(root,'../../tiangong')],mod=n=>require(require.resolve(n,{paths}));
const {chromium}=mod('playwright'),esbuild=mod('esbuild');
const shots = {gold:104, transform:72, street:94, menu:3, need:90, link:105, run:120, press:120, start:120, tie:120, cup:3, final:136, sunset:240};
function cameraRig(){
  const qs=sel=>document.querySelector(sel);
  let scene;
  window.movie={
    async setup(shot){
      scene=shot==='final'?'gold':shot;
      if (replaying) endReplay();
      town();w.controlled=0;w.home();actors.forEach(a=>a.root.visible=false);
      Object.assign(w.players[0],{super:false,superTime:0,energy:100});
      book=readLeague(spec(scene));format='solo';
      prefs.quality='high';prefs.sky=scene==='sunset'?'sunset':'day';
      Object.assign(cam,{yaw:0,wide:0,lift:0,matchZoom:1});
      time=0;lock=kick=shake=0;then=0;resize();resetCam=true;
      if(scene==='sunset'){book.cups=1;cam.yaw=-.67;cam.lift=.18;}
      if(['transform','street','sunset','menu','cup'].includes(scene)){
        frame(0);
        if(scene==='transform')key('KeyF');
        if(scene==='street') {cam.yaw=-.7;cam.lift=.07}
        if(scene==='cup'||scene==='menu'){
          if(scene==='cup')format='cup';
          open('rules');await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));
        }
      }else{
        if(scene==='gold')format='cup';
        compete();setup(m,scene);countdown=scene==='start'?1.06:0;
        time=m.time;resetCam=true;
      }
      return !!m;
    },
    async take(shot,n){
      let dt=1/30;
      if(scene==='cup'||scene==='menu'){
        if(scene==='cup'){book.stage=n;open('rules')}
        else qs('[data-mode="'+['classic','relay','rush'][n]+'"]').click();
        await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));
      }else if(scene==='street'){
        cam.yaw=-.7+.7*Math.min(1,n/75);
        stick.z=n<24?0:-1;if(n===42)pressed.add('Space');
      }else if(scene==='sunset'){
        cam.yaw=-.67+.67*Math.sin(Math.min(n,115)/115*Math.PI*.5);
        cam.lift=.07;stick.z=n<24||n>144?0:n<113?-.83:.53;
        if(n===42)pressed.add('Space');
        if(n>144)cam.yaw=-(n-144)*.0034;
      }else if(scene==='transform'){
        // Time-compress the existing ten-second transformation into an insert.
        dt=.125;
      }else if(m){
        if(scene==='gold'&&shot==='final'&&n===106){
          if(modal!=='end')throw Error('Expected report');
          await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));
        }
        if(n===6&&(scene==='press'||scene==='run'))nextPlan();
        const i=scene==='start'?n-32:n;
        const cmd=control(m,scene,i);
        stick.x=cmd.x||0;stick.z=cmd.z||0;
        for(const [k,id] of Object.entries({attack:'KeyJ',pass:'KeyE',jump:'Space',dash:'ShiftLeft'}))
          if(cmd[k])pressed.add(id);
      }
      // Pin dt independently of wall-clock screenshot/encoding times.
      then=0;frame(dt*1000);
      return [m?.score.join('-'),m?.remaining,m?.star.owner,m?.relayReady,modal,replaying,hold,qs('#toast').textContent];
    },
    replay(){
      if(modal!=='end'||!clips.goals.length)throw Error('no goal');
      qs('[data-goal="0"]').click();return [replaying,clips.goals[0].frames.length];
    }
  };
}
const js=esbuild.buildSync({stdin:{
  contents:fs.readFileSync(path.join(root,'src/main.js'),'utf8').replaceAll('requestAnimationFrame(frame)','void 0')+
    '\nimport {setup,spec,control} from "../tools/launch/director.mjs";\n('+cameraRig+')();',
  resolveDir:path.join(root,'src'),sourcefile:'main.js'},bundle:true,write:false,format:'iife',
  target:'es2020',nodePaths:paths.map(p=>path.join(p,'node_modules'))}).outputFiles[0].text;
const site='https://launch.test/';
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 try{
  const page=await b.newPage({viewport:{width:1440,height:810},deviceScaleFactor:4/3});
  page.on('pageerror',e=>console.error('Game',e.message));page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())});
  await page.route('**/*',route=>{
    const req=route.request().url();if(!req.startsWith(site))return route.abort();
    const ref=req.slice(site.length).split('?')[0]||'index.html';
    if(ref==='play.js')return route.fulfill({contentType:'application/javascript',body:js});
    if(!/^(?:assets\/|[a-zA-Z]+\.(?:html|css)$)/.test(ref))return route.abort();
    return route.fulfill({path:path.join(root,ref)});
  });
  await page.goto(site);await page.waitForSelector('#loading',{state:'hidden',timeout:60000});
  await page.addStyleTag({content:'*{animation:none!important;transition:none!important}#awardToast{display:none!important}'});
  console.log('ready',await page.evaluate(()=>{let gl=document.querySelector('#screen').getContext('webgl2');let ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'webgl2'}));
  fs.mkdirSync(out,{recursive:true});
  const test=process.argv.includes('--sample');
  const subset=process.argv.slice(2).filter(n=>shots[n]);
  for(let shot of (subset.length?subset:Object.keys(shots))){
    const start=Date.now(),states=[];
    await page.evaluate(s=>movie.setup(s),shot);
    const capture=async (id,n)=>{
      if(!test||shots[id]===3||n%18===0||n===shots[id]-1){
        const buf=await page.screenshot({type:'jpeg',quality:96,scale:'device',timeout:45000});
        fs.writeFileSync(path.join(out,id+'-'+n+'.jpg'),buf);
      }
    };
    for(let n=0;n<shots[shot];n++){
      states.push(await page.evaluate(([s,n])=>movie.take(s,n),[shot,n]));
      await capture(shot,n);
    }
    console.log(shot,states.findIndex(r=>r[6]>0),states.at(-1).slice(0,6),Date.now()-start);
    fs.writeFileSync(path.join(out,shot+'.json'),JSON.stringify(states));
    if(shot==='final'){
      console.log('replay',await page.evaluate(()=>movie.replay()));
      for(let n=0;n<104;n++){
        let r=await page.evaluate(n=>movie.take('replay',n),n);
        if(!r[5]){console.log('Replay over at',n);break}
        await capture('replay',n);
      }
    }
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

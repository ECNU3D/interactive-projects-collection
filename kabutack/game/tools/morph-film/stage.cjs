// Opens the real game in Chrome with its clock under our control. The bundle
// is rebuilt in memory; nothing in the Toy or its source files is modified.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const paths=[root,path.resolve(root,'../../tiangong')],mod=n=>require(require.resolve(n,{paths}));
const {chromium}=mod('playwright'),esbuild=mod('esbuild');

function rig(){
  const $=id=>document.getElementById(id);
  const mount=()=>{
    // Move the figure and its floor ring together. The rays and labels stay put.
    if($('lens'))return;
    const lens=document.createElement('div');lens.id='lens';
    lens.style.cssText='position:absolute;inset:0;transform-origin:0 0';
    $('modelStage').before(lens);lens.append(document.querySelector('.landing'),$('modelStage'));
  };
  // cam is [pixels per metre, sideways metres, height in metres]. That point
  // of the figure is held at (ax,ay) on the page.
  const place=(id,[ppm,mx,my],ax,ay)=>{
    const root=theStage.actor(id).root,w=$('modelStage').clientWidth,h=$('modelStage').clientHeight;
    const s=root.scale.x,zoom=ppm/s,px=root.position.x+mx*s,py=h-(root.position.y+my*s);
    $('lens').style.transform=`translate(${ax-px*zoom}px,${ay-py*zoom}px) scale(${zoom})`;
  };
  window.morph={
    async ready(ids){
      startStory();
      const wait=ms=>new Promise(r=>setTimeout(r,ms));
      for(const id of ids)while(!theStage.meta(id))await wait(30);
    },
    open(id){
      if(theFilm.film)theFilm.finish(false);
      theFilm.start(id);mount();
    },
    // p is the position in the shipped 301-sample transformation.
    pose({p,yaw=null,cam=null,at=[960,540],rays=0,hide=''}){
      const f=theFilm.film,auto=.16+.5*Math.sin(2*Math.PI*p)*Math.sin(Math.PI*p);
      f.turn=yaw===null?0:yaw-auto;f.age=Math.min(.999,p*.91)*f.duration;f.impact=true;
      window.lensFixed=!!cam;
      const b=document.querySelector('.burst');b.style.animation='none';b.style.rotate=rays*10+'deg';
      document.querySelector('.formTitle').style.visibility=hide.includes('t')?'hidden':'';
      document.querySelector('.turnHint').style.visibility=hide.includes('h')?'hidden':'';
      $('skipForm').style.visibility=hide.includes('b')?'hidden':'';
      document.querySelector('.energyTrack').style.visibility=hide.includes('b')?'hidden':'';
      theFilm.movie(0);
      if(cam)place(f.id,cam,...at);else $('lens').style.transform='';
    },
  };
}
const site='https://morph.test/';
async function open({ids=[],width=1920,height=1080,extra='',scale=1}={}){
  const patch={name:'patch',setup(b){
    b.onLoad({filter:/[\\/]src[\\/].*\.js$/},a=>{
      let s=fs.readFileSync(a.path,'utf8');const base=path.basename(a.path);
      const swap=(from,to)=>{if(!s.includes(from))throw Error(base+' has no '+from);s=s.replaceAll(from,to)};
      if(base==='main.js'){swap('requestAnimationFrame(frame)','void 0');s+='\n('+rig+')();\n'+extra}
      if(base==='director.js')swap('return {act,robot,','return window.theFilm={act,robot,');
      if(base==='stage.js')swap('return {board,slots,','return window.theStage={actor:id=>get(id),board,slots,');
      if(base==='stage.js')swap('Math.min(2,Math.max(1.25,devicePixelRatio),Math.sqrt(2000000/(width*height)))','(window.sharp||2)');
      // Hold one scale through the clip. The lens below does the framing.
      if(base==='director.js')swap('zoom:ease(p*8)*ease((1-p)*6)','zoom:window.lensFixed?1:ease(p*8)*ease((1-p)*6)');
      if(base==='devices.js')swap('high?3300000','high?8400000');
      if(base==='devices.js')swap('Math.min(devicePixelRatio,','Math.min(2,');
      return {contents:s,loader:'js',resolveDir:path.dirname(a.path)};
    })}};
  const js=(await esbuild.build({entryPoints:[path.join(root,'src/main.js')],bundle:true,write:false,format:'iife',
    target:'es2020',plugins:[patch],nodePaths:paths.map(p=>path.join(p,'node_modules'))})).outputFiles[0].text;
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:scale});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error('Game',e.message)});
  await page.addInitScript(()=>localStorage.setItem('kabu-peace-v1',JSON.stringify({story:Array(51).fill(18500),
    shards:[true,true,true],wins:3,mute:true,puzzle:{best:[2,4,8]},badges:['swap','transform','pass'],films:[0,1,2],preferences:{quality:'high'}})));
  await page.route('**/*',route=>{
    const req=route.request().url();if(!req.startsWith(site))return route.abort();
    const ref=req.slice(site.length).split(/[?#]/)[0]||'index.html';
    if(ref==='play.js')return route.fulfill({contentType:'application/javascript',body:js});
    if(!/^(?:assets\/|[a-zA-Z]+\.(?:html|css)$)/.test(ref))return route.abort();
    return route.fulfill({path:path.join(root,ref)});
  });
  await page.goto(site);
  await page.waitForFunction(()=>window.morph,null,{timeout:20000});
  await page.waitForSelector('#loading',{state:'hidden',timeout:25000});
  await page.addStyleTag({content:'*{transition:none!important}.formTitle{animation:none!important}#awardToast{display:none!important}'});
  if(ids.length)await page.evaluate(ids=>morph.ready(ids),ids);
  return {page,browser,errors};
}
module.exports={open,root,mod};

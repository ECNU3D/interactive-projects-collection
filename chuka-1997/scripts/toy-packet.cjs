// In-game ingredient tile for the food-grade powder used in episodes 9-11.
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,require('path').resolve(__dirname,'../../tiangong')]}));
const path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:384,height:384},deviceScaleFactor:2});
  await p.setContent(`<!DOCTYPE html><meta charset="utf-8"><style>
  *{box-sizing:border-box}body{margin:0;display:grid;place-items:center;height:100vh}
  main{position:relative;transform:rotate(-10deg);height:300px;width:239px;filter:drop-shadow(4px 8px 1px #54290975)}
  .paper{height:100%;width:100%;background:linear-gradient(90deg,#b18040,#f1c98e 5%,#feecc5 20%,#f5dcae 72%,#dfb876 92%,#a56a34);border:2px solid #87512c;clip-path:polygon(6% 0,94% 0,100% 91%,92% 100%,7% 100%,0 90%)}
  .paper:before{content:'';display:block;position:absolute;top:0;width:100%;height:64px;background:linear-gradient(#d8ab6c,#f9e5bf 16%,#eed3a3 78%,#dfb274 85%,#ab7440 88%,transparent)}
  .paper:after{content:'';position:absolute;bottom:0;width:100%;height:40px;background:linear-gradient(140deg,transparent 46%,#ddad6e 46.5%,#89553266 47%,#efd2a4 48%),linear-gradient(47deg,#e8bf83 49%,#bc864c 51%,transparent 52%);clip-path:polygon(11% 0,90% 0,100% 93%,2% 93%)}
  .tie{position:absolute;left:2%;top:35px;width:96%;height:10px;border-radius:30%;box-shadow:0 3px 3px #4f230b70;background:repeating-linear-gradient(60deg,#802518 0,#cf4730 3px,#ab3220 5px)}
  .label{display:flex;flex-direction:column;align-items:center;justify-content:center;position:absolute;top:75px;left:42px;width:156px;height:164px;background:#fff3cb;box-shadow:0 1px 5px #66330899;outline:2px solid #fff3cb;outline-offset:-6px;border:10px double #a43420;color:#86270d;font:900 49px SimSun,serif;letter-spacing:2px}
  small{font:bold 29px SimSun,serif;letter-spacing:9px;margin:0 -8px 7px 0;padding-bottom:7px;border-bottom:2px solid #c08450}
  svg{position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:multiply;opacity:.12}
  </style><main><div class="paper"><div class="tie"></div><div class="label"><small>食用</small>碱粉</div>
  <svg><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".53" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#grain)"/></svg></div></main>`);
  const input=await p.screenshot({omitBackground:true,scale:'css'});
  const webp=execFileSync('ffmpeg',['-v','error','-i','pipe:0','-c:v','libwebp','-q:v','86','-f','webp','pipe:1'],{input,windowsHide:true});
  fs.writeFileSync(path.resolve(__dirname,'../toy/packet.webp'),webp);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
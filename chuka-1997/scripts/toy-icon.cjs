// Render both Toy title layouts from the game assets, separately from the video.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const root=path.resolve(__dirname,'..');
const data=(file,type)=>'data:'+type+';base64,'+fs.readFileSync(path.join(root,file)).toString('base64');
const shrimp=data('season/media/F09.webp','image/webp');
const brush=data('ep01/art/brush.woff2','font/woff2');

const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const rays=repeat(25,i=>'<path transform="rotate('+i*14.4+')" d="M0 0 L-16 -320 L32 -320Z"/>');
const glints=[[83,136,1.1],[362,123,.8],[383,210,1.3],[319,254,.6],[100,223,.56],[429,298,.6]];
const stars=glints.map(([x,y,s])=>'<use href="#glint" transform="translate('+x+' '+y+') scale('+s+')"/>').join('');
const edges=repeat(4,i=>'<use href="#corner" transform="rotate('+i*90+' 250 250)"/>');
const badge=`<!doctype html><meta charset="utf-8"><style>
 @font-face{font-family:ink;src:url("${brush}") format("woff2")}
 body{margin:0;background:#690e0b}
 svg{display:block}
 text{font:100px ink;text-anchor:middle;stroke-linejoin:round;paint-order:stroke}
</style>
<svg width="500" height="500" viewBox="0 0 500 500" xmlns="http://www.w3.org/2000/svg">
 <defs>
  <radialGradient id="red" cx=".48" cy=".37" r=".65">
   <stop stop-color="#ffac32"/><stop offset=".43" stop-color="#cd3915"/><stop offset=".77" stop-color="#8f150d"/><stop offset="1" stop-color="#47040b"/>
  </radialGradient>
  <linearGradient id="gold" x1=".14" y1="0" x2=".86" y2="1">
   <stop stop-color="#fff5b9"/><stop offset=".21" stop-color="#f4a132"/><stop offset=".42" stop-color="#fff2a1"/>
   <stop offset=".66" stop-color="#c8681b"/><stop offset=".88" stop-color="#ffda67"/><stop offset="1" stop-color="#a0470d"/>
  </linearGradient>
  <linearGradient id="sun" x1="0" y1="0" x2=".1" y2="1">
   <stop stop-color="#fff5b2"/><stop offset=".55" stop-color="#ffc242"/><stop offset="1" stop-color="#f9780e"/>
  </linearGradient>
  <linearGradient id="name" x1="0" y1="0" x2=".2" y2="1">
   <stop stop-color="#fffad1"/><stop offset=".42" stop-color="#ffe586"/><stop offset=".82" stop-color="#ffb12a"/><stop offset="1" stop-color="#f18b0a"/>
  </linearGradient>
  <linearGradient id="silk" x1="0" y1="0" x2="0" y2="1">
   <stop stop-color="#ef5018"/><stop offset=".15" stop-color="#bb1d0f"/><stop offset=".64" stop-color="#8b0609"/><stop offset="1" stop-color="#55040a"/>
  </linearGradient>
  <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
   <stop stop-color="#47040b" stop-opacity="0"/><stop offset="1" stop-color="#47040b" stop-opacity=".67"/>
  </linearGradient>
  <clipPath id="inside"><rect x="11" y="11" width="478" height="478" rx="57"/></clipPath>
  <g id="corner" fill="none" stroke="url(#gold)" stroke-width="3">
   <path d="M32 99 V68 Q32 32 68 32 H99 M44 76 V61 Q44 44 61 44 H76"/>
   <path d="M51 51 L73 55 L63 63 L55 73Z" fill="#f5aa36" stroke="none"/>
  </g>
  <g id="cloud">
   <path d="M-17 249C-7 198 20 189 40 202C41 173 94 167 101 206C141 184 145 241 113 233C99 229 105 214 115 219C111 205 88 222 107 238L162 238Q176 238 187 248L99 248Q64 248 55 280H-17Z" fill="#dc5917" stroke="#ffc351" stroke-width="3"/>
   <path d="M-5 227Q21 210 46 225C14 232 10 263 44 259C84 253 96 195 66 197C45 198 50 221 65 213C71 210 65 205 61 209M89 258H122" fill="none" stroke="#ffba45" stroke-width="3"/>
  </g>
  <path id="glint" d="M0 -19 Q2 -2 14 0 Q2 2 0 19 Q-2 2 -14 0 Q-2 -2 0 -19" fill="#fff9c6"/>
  <path id="plaque" d="M37 375Q250 311 463 375Q456 405 467 438Q250 496 33 438Q44 405 37 375Z"/>
  <text id="word" x="247" y="437" letter-spacing="-9">中华一番</text>
 </defs>
 <rect width="500" height="500" fill="url(#red)"/>
 <g clip-path="url(#inside)">
 <g transform="translate(233 168)" fill="#ffb230" opacity=".1">${rays}</g>
 <circle cx="235" cy="172" r="137" fill="url(#sun)"/>
 <circle cx="235" cy="172" r="144" fill="none" stroke="#ffdf78" stroke-width="3"/>
 <circle cx="235" cy="172" r="150" fill="none" stroke="#ffa13d" stroke-width="2" stroke-dasharray="2 9"/>
 <use href="#cloud"/><use href="#cloud" transform="translate(500 -34) scale(-1.05 1.1)"/>
 ${edges}
 <image x="-29" y="6" width="575" height="575" href="${shrimp}" style="filter:saturate(1.13) contrast(1.03) drop-shadow(0 0 2px #ffef9b) drop-shadow(0 7px 8px #5d1307cc)"/>
 ${stars}
 <rect x="0" y="320" width="500" height="170" fill="url(#shade)"/>
 </g>
 <rect x="8" y="8" width="484" height="484" rx="60" fill="none" stroke="url(#gold)" stroke-width="8"/>
 <rect x="19" y="19" width="462" height="462" rx="49" fill="none" stroke="#ffbe57" stroke-width="2"/>
 <g transform="translate(0 -4)">
  <use href="#plaque" transform="translate(0 6)" fill="#520607" stroke="#520607" stroke-width="10"/>
  <use href="#plaque" fill="url(#silk)" stroke="url(#gold)" stroke-width="7"/>
  <path d="M48 382Q250 325 452 382 M43 432Q250 486 457 432" fill="none" stroke="#ffb136" stroke-width="1.5"/>
  <path d="M54 408L64 392L74 408L64 424Z M426 408L436 392L446 408L436 424Z" fill="url(#gold)" stroke="#6e1507" stroke-width="2"/>
  <use href="#word" fill="#4b0b07" stroke="#500605" stroke-width="16" transform="translate(0 6)"/>
  <use href="#word" fill="url(#name)" stroke="#680906" stroke-width="10"/>
 </g>
</svg>`;

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:500,height:500},deviceScaleFactor:2});
  await page.context().setOffline(true);
  await page.setContent(badge);
  await page.evaluate(async()=>{await document.fonts.load('100px ink','中华一番');await document.fonts.ready});
  const bytes=await page.screenshot({type:'png',scale:'css'});
  if(bytes.readUInt32BE(16)!==500||bytes.readUInt32BE(20)!==500||bytes.length>500000)throw Error('Unexpected dimensions or size');
  fs.mkdirSync(path.join(root,'toy'),{recursive:true});
  fs.writeFileSync(path.join(root,'toy/icon.png'),bytes);
  console.log('toy/icon.png',bytes.length,'bytes');
  await page.setViewportSize({width:1440,height:1080});
  await page.goto(require('node:url').pathToFileURL(path.join(__dirname,'toy-cover.html')).href);
  await page.evaluate(async()=>{
   await Promise.all([document.fonts.ready,document.querySelector('img').decode()]);
   if (!document.fonts.check('100px ink','中华一番')) throw Error('Missing title font');
  });
  const cover=await page.screenshot({type:'jpeg',quality:96,scale:'css'});
  fs.writeFileSync(path.join(root,'toy/cover.jpg'),cover);
  console.log('toy/cover.jpg',cover.length,'bytes');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

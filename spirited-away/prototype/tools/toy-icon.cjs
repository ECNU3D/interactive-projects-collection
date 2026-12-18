// Original lantern emblem, rendered at the platform's 500 px icon size.
const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs')
const output=path.resolve(__dirname,'../../output/B站Toy')
fs.mkdirSync(output,{recursive:true})
const art=`<svg viewBox="0 0 500 500" xmlns="http://www.w3.org/2000/svg">
<defs>
 <radialGradient id="sky" cy="55%" r="65%"><stop stop-color="#73ada2"/><stop offset=".53" stop-color="#245463"/><stop offset="1" stop-color="#102536"/></radialGradient>
 <radialGradient id="glass" cy="45%" r="66%"><stop stop-color="#ffa84a"/><stop offset=".48" stop-color="#ef4930"/><stop offset=".88" stop-color="#95172a"/><stop offset="1" stop-color="#49152a"/></radialGradient>
 <linearGradient id="gold" x2="1" y2="1"><stop stop-color="#fff7bc"/><stop offset="1" stop-color="#ffaf54"/></linearGradient>
 <path id="star" d="M0-22Q2-1 15 0Q2 2 0 22Q-2 2-15 0Q-2-1 0-22" fill="#ffedac"/>
</defs>
<path fill="url(#sky)" d="M0 0h500v500H0z"/>
<g fill="none" stroke="#a6d9c4" opacity=".49" stroke-width="6">
<path d="M-10 135h140m-152 17H82q22 0 22 12t-22 12H41q-22 0-20 18h103M332 258h170m-124-17h64q26 0 22-16t-32-15h-35q-22 0-22-14t22-14h99"/>
</g>
<g stroke="#7f3b2b" fill="url(#gold)" stroke-width="7"><rect x="241" y="-16" width="18" height="90"/><rect x="240" y="355" width="20" height="69"/><path d="M215 459L237 392H263L285 459Z"/></g>
<path fill="url(#glass)" stroke="url(#gold)" stroke-width="8" d="M249 68C125 68 85 116 85 214Q85 366 249 366T415 214C415 116 375 68 249 68Z"/>
<g fill="none" stroke="#781422" opacity=".54" stroke-width="6">
${Array.from({length:7},(_,i)=>{const y=116+i*34,dx=[124,153,162,164,161,151,123][i];return '<path d="M'+(250-dx)+' '+y+' Q250 '+(y+13)+' '+(250+dx)+' '+y+'"/>'}).join('')}
</g>
<g fill="#4d2730" stroke="url(#gold)" stroke-width="6">
<rect x="164" y="48" width="172" height="40" rx="12"/>
<rect x="164" y="342" width="172" height="37" rx="12"/>
</g>
<g fill="#fee294"><circle cx="250" cy="67" r="8"/><circle cx="250" cy="360" r="7"/></g>
<path fill="#fff9cb" d="M296 106l22 14-9 15q-36 14-60 16l16 9-1 39 89-12 15 17-10 10-94 7-3 77-14 31-14-24 1-83-91 11-15-22 106-10 1-46q-38 5-70 0l-8-9q100-19 139-40"/>
<g fill="#2d7f81" stroke="#86cdb9" stroke-width="5"><path d="M-10 375q53-55 115 8t126 29q82-46 95 8q49-95 181-85v208H-10Z"/><path fill="#154055" d="M-10 442q71-63 156-7t155 15q148-89 208-47v109H-10"/></g>
<path fill="#fac774" d="M227 428h85l-14 8h-85zm-11 25h74l-35 10h-56zm52 24h-57l15 8h28z"/>
<use href="#star" x="68" y="89"/><use href="#star" x="438" y="124"/><use href="#star" x="397" y="333"/><use href="#star" x="95" y="313"/>
</svg>`
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:500,height:500}})
  await page.setContent('<style>body{margin:0}</style>'+art)
  await page.screenshot({path:path.join(output,'toy-icon.jpg'),quality:96})
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

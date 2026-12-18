// Encode the reviewed source sheets and transparent game assets for offline playback.
// Run with Node.js and ffmpeg (libwebp). All paths resolve relative to this file.
'use strict';
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const gallery=path.join(root,'图库');
const files=path.join(gallery,'游戏素材');
const actors=path.join(gallery,'人物重绘审核');
const media=path.join(root,'season','media');
const sheets={};
require('node:vm').runInNewContext(fs.readFileSync(path.join(actors,'cast.js'),'utf8'),{window:sheets});
const assets=JSON.parse(fs.readFileSync(path.join(files,'manifest.json'),'utf8').replace(/^\uFEFF/,'')).assets;
const source=[
 ...sheets.CAST_SHEETS.filter(s=>s.hd).map(s=>['C'+String(s.id).padStart(2,'0'),path.resolve(actors,s.hd)]),
 ...Object.entries(assets).map(([id,a])=>[id,path.resolve(files,a.src)])
];
assert.equal(source.length,new Set(source.map(s=>s[0])).size);
fs.mkdirSync(media,{recursive:true});
function readWebP(dest){
 const b=fs.readFileSync(dest),id=b.toString('ascii',12,16);
 assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
 assert.equal(b.readUInt32LE(4)+8,b.length);
 const dims=id==='VP8X'?[1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)]:
  id==='VP8 '?[b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383]:null;
 assert(dims,'unexpected WebP '+id);
 return{dims,alpha:id==='VP8X'&&(b[20]&16)!==0,size:b.length};
}
const verify=process.argv.includes('--check');
let cursor=0,done=0,bytes=0,alpha=0;
async function worker(){
 while(cursor<source.length){
  const [id,src]=source[cursor++];
  assert(/^[CIPFT][0-9]+(?:-[a-z0-9]+)?$/.test(id),id);
  assert(src.startsWith(gallery+path.sep)&&src.endsWith('.png'),src);
  const image=fs.readFileSync(src);
  assert.equal(image.toString('ascii',1,4),'PNG');
  const w=image.readUInt32BE(16),h=image.readUInt32BE(20);
  const ratio=id.startsWith('C')?1:Math.min(1,900/Math.max(w,h));
  const width=Math.round(w*ratio),height=Math.round(h*ratio);
  const dest=path.join(media,id+'.webp');
  if(!verify){
   const args=['-hide_banner','-loglevel','error','-nostdin','-y','-threads','1','-filter_threads','1','-i',src,
    '-frames:v','1','-vf',ratio===1?'format=bgra':'scale='+width+':'+height+':flags=lanczos,format=bgra',
    '-codec:v','libwebp','-q:v','86','-threads','1',dest];
   await new Promise((resolve,reject)=>{
    const proc=spawn('ffmpeg',args,{windowsHide:true,stdio:['ignore','ignore','inherit']});
    proc.once('error',reject);
    proc.once('close',code=>code===0?resolve():reject(Error('ffmpeg '+code+' '+src)));
   });
  }
  const out=readWebP(dest);
  assert.deepEqual(out.dims,[width,height],id);
  if(!id.startsWith('C'))assert(out.alpha,'lost transparency '+id);
  bytes+=out.size; if(out.alpha)alpha++; done++;
  if(done%50===0||id==='C24'||id==='C21'||id==='C33')console.log(done,id,width,height,path.basename(src));
 }
}
Promise.all(Array.from({length:4},worker)).then(()=>{
 console.log('Verified',done,'WebP files,',alpha,'with alpha,',sheets.CAST_SHEETS.length,'full character sheets,',(bytes/1048576).toFixed(1),'MiB');
}).catch(e=>{cursor=source.length;console.error(e);process.exitCode=1});

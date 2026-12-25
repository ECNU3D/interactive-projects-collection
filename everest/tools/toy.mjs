// Builds the Bilibili Toy package: small script, assets as separate files in two
// sizes (computers / phones), Toy SDK, safe relative paths.
//   node tools/toy.mjs          -> .cache/toy/site and toy/everest-toy.zip
import {build} from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {credits} from './credits.mjs'
const site='.cache/toy/site/',media='.cache/toy/media/',SDK='https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js'
execFileSync('python',['tools/toy_pack.py','media',media],{stdio:'inherit'})
for(const d of ['a','voice','']){fs.mkdirSync(site+d,{recursive:true});for(const f of fs.readdirSync(site+d,{withFileTypes:true}))if(f.isFile())fs.unlinkSync(path.join(site,d,f.name))}
const hash=b=>crypto.createHash('sha256').update(b).digest('hex').slice(0,10),report={high:0,low:0}
function put(name,ext,data){const file='a/'+name.replace(/[^\w-]/g,'_')+'-'+hash(data)+ext;fs.writeFileSync(site+file,data);return ['./'+file,data.length]}
const deflate=b=>zlib.deflateSync(b,{level:9,memLevel:9})
// Models are long rows of numbers. Every block is sorted by byte position, as it
// is or as differences, whichever packs best; src/files.js undoes it exactly.
const BLOCK=49152,ways=[[1,0],[2,0],[4,0],[4,1],[8,0],[8,1],[12,0],[12,1]]
function sorted(b,st,delta){
 const n=Math.floor(b.length/st),out=Buffer.alloc(b.length);b.copy(out,n*st,n*st)
 for(let k=0;k<st;k++)for(let i=0;i<n;i++)out[k*n+i]=b[i*st+k]-(delta&&i?b[(i-1)*st+k]:0)
 return out
}
function squeeze(b){
 const n=Math.ceil(b.length/BLOCK),head=Buffer.alloc(8+n),rows=[];head.writeUInt32LE(b.length);head.writeUInt32LE(n,4)
 for(let i=0;i<n;i++){
  const part=b.subarray(i*BLOCK,(i+1)*BLOCK),all=ways.map(([s,d])=>sorted(part,s,d)),size=all.map(x=>zlib.deflateSync(x,{level:6}).length),k=size.indexOf(Math.min(...size))
  head[8+i]=k;rows.push(all[k])
 }
 return deflate(Buffer.concat([head,...rows]))
}
// Needed before the first step into the camp; everything else comes when it is used.
const early=/(world|alpine|basecamp|people|tent)\.js$/,first=(file,from)=>early.test(from)||/mess-(sky|lamp|mask)/.test(file)
const own={name:'assets',setup(b){
 b.onResolve({filter:/\.(glb|bin|webp|jpe?g)$|(daylight|ice-transport)\.json$/},a=>{
  const file=path.resolve(a.resolveDir,a.path);return {path:file,namespace:'asset',pluginData:{first:first(file,a.importer)}}})
 b.onLoad({filter:/.*/,namespace:'asset'},a=>{
  const name=path.parse(a.path).name,ext=path.extname(a.path)
  if(ext==='.json'){
   const all=JSON.parse(fs.readFileSync(a.path,'utf8')),out={}
   for(const [key,m] of Object.entries(all)){
    const index={},streams=[];let at=0
    for(const [k,v] of Object.entries(m))if(typeof v==='string'){const d=squeeze(zlib.inflateSync(Buffer.from(v,'base64')));index[k]=[at,d.length];streams.push(d);at+=d.length}else index[k]=v
    const head=Buffer.from(JSON.stringify(index)),n=Buffer.alloc(4);n.writeUInt32LE(head.length)
    out[key]=put((name==='daylight'?'light-':'ice-')+key,'.bin',Buffer.concat([n,head,...streams]))[0]
   }
   return {contents:'export default '+JSON.stringify(out),loader:'js'}
  }
  let high,low
  if(ext==='.glb'||ext==='.bin')high=low=put(name,'.bin',squeeze(fs.readFileSync(a.path)))
  else{
   const of=tier=>{const f=fs.readdirSync(media+tier).find(f=>path.parse(f).name===name&&!f.endsWith('.key'));if(!f)throw Error('No '+tier+' '+name);return [path.extname(f),fs.readFileSync(media+tier+'/'+f)]}
   const [a1,big]=of('high'),[a2,small]=of('low');high=put(name,a1,big);low=big.equals(small)?high:put(name+'-s',a2,small)
  }
  if(a.pluginData.first){report.high+=high[1];report.low+=low[1]}
  return {contents:`import {pick} from ${JSON.stringify(path.resolve('src/files.js'))};export default pick(${[high[0],low[0],high[1],low[1],+a.pluginData.first].map(x=>JSON.stringify(x)).join()})`,loader:'js',resolveDir:process.cwd()}
 })
}}
const js=(await build({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,target:['es2020','safari14','chrome87'],legalComments:'none',plugins:[own]})).outputFiles[0].contents
const css=(await build({entryPoints:['src/game.css'],minify:true,write:false,target:['safari14','chrome87']})).outputFiles[0].contents
const names={'game.js':'game-'+hash(js)+'.js','game.css':'game-'+hash(css)+'.css'}
fs.writeFileSync(site+names['game.js'],js);fs.writeFileSync(site+names['game.css'],css)
let html=fs.readFileSync('src/index.html','utf8')
for(const [a,b] of Object.entries(names)){if(html.split('./'+a).length!==2)throw Error('index.html changed: '+a);html=html.replace('./'+a,'./'+b)}
html=html.replace('</head>','<script async id="toy-sdk" src="'+SDK+'"></script></head>')
fs.writeFileSync(site+'index.html',html);
// Links out of the platform are not allowed there: names stay, addresses become text.
const thanks=credits().replace(/<a href="(https?:[^"]+)">([^<]*)<\/a>/g,(_,url,name)=>name+'（'+url+'）');if(/href="https?:/.test(thanks))throw Error('credits.html still links outside')
fs.writeFileSync(site+'credits.html',thanks)
for(const f of fs.readdirSync('assets/voice'))if(f.endsWith('.mp3'))fs.copyFileSync('assets/voice/'+f,site+'voice/'+f)
fs.mkdirSync('toy',{recursive:true})
const start=n=>Math.round((js.length+css.length+n)/1e5)/10
console.log('script '+(js.length/1e6).toFixed(2)+' MB; before the first camp: computer '+start(report.high)+' MB, phone '+start(report.low)+' MB, plus one light section')
execFileSync('python',['tools/toy_pack.py','zip',site,'toy/everest-toy.zip',String(start(report.high)),String(start(report.low))],{stdio:'inherit'})

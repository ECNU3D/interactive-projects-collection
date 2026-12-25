// A stand-in for the Toy platform: the package under /toy/<slug>/ and a pretend SDK.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.mp3':'audio/mpeg','.bin':'application/octet-stream'}
export async function serve(root='.cache/toy/site',port=0){
 const base='/toy/everest-test/',lost=[]
 const server=http.createServer((q,r)=>{
  const url=decodeURIComponent(q.url.split('?')[0]),file=path.join(root,url.slice(base.length))
  if(!url.startsWith(base)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){if(!url.endsWith('favicon.ico'))lost.push(url);r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':types[path.extname(file)]||'text/plain','cache-control':'max-age=600'});fs.createReadStream(file).pipe(r)
 }).listen(port,'127.0.0.1')
 await new Promise(ok=>server.on('listening',ok))
 return {url:'http://127.0.0.1:'+server.address().port+base+'index.html',lost,close:()=>server.close()}
}
// Runs in the page instead of toy-sdk.js. window.calls lists what the game asked for.
export const sdk=(state={})=>`(()=>{
 const o=${JSON.stringify({app:true,safe:{top:0,right:0,bottom:0,left:0},cloud:{},ranks:[],deny:[],...state})},calls=window.calls=[]
 let heard=null;const full=()=>({deviceType:'phone',viewport:{width:innerWidth,height:innerHeight},safeArea:o.safe,orientation:innerWidth>innerHeight?'landscape':'portrait',immersive:true,changedFields:[]})
 const fail=(type,code)=>{const e=Error('[ToySDK] '+type);e.type=type;e.code=code;return Promise.reject(e)}
 const appOnly=['saveImageToAlbum','share','onContainerChange','setContainerMode','getContainerState','onPageClose']
 const run=(name,f)=>(...a)=>{calls.push([name,...a.map(x=>typeof x==='function'?'fn':x)]);if(o.deny.includes(name))return fail(name==='setCloudStorage'?'http_error':'not_logged_in',307044);if(!o.app&&appOnly.includes(name))return fail('unsupported');return f(...a)}
 window.toy={isSupport:async n=>n in window.toy&&(o.app||!appOnly.includes(n)),
  onContainerChange:run('onContainerChange',f=>{if(o.strict)throw Error('[ToySDK] unsupported');heard=f;setTimeout(()=>f(full()));return()=>{heard=null}}),
  setContainerMode:run('setContainerMode',async()=>{}),onPageClose:run('onPageClose',f=>{window.shut=f;return()=>{}}),
  getCloudStorage:run('getCloudStorage',async()=>JSON.parse(localStorage.getItem('mock-cloud')||JSON.stringify(o.cloud))),
  setCloudStorage:run('setCloudStorage',async v=>{for(const x of Object.values(v))if(typeof x!=='string'||new Blob([x]).size>1024)throw Error('value');localStorage.setItem('mock-cloud',JSON.stringify({...JSON.parse(localStorage.getItem('mock-cloud')||'{}'),...v}))}),
  submitScore:run('submitScore',async r=>({score:r.score})),getRankList:run('getRankList',async()=>o.ranks),
  saveImageToAlbum:run('saveImageToAlbum',async()=>({localPath:'x'})),share:run('share',async()=>{})}
})()`

// 模拟 Toy 平台：把构建结果放在 /toy/<地址>/ 下，并用假的 SDK 代替 toy-sdk.js。
const http=require('http'),fs=require('fs'),path=require('path')
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.mp3':'audio/mpeg','.bin':'application/octet-stream','.txt':'text/plain'}
exports.serve=async root=>{
 const base='/toy/seven-realms-test/',lost=[]
 const server=http.createServer((q,r)=>{
  const url=decodeURIComponent(q.url.split('?')[0]),f=path.join(root,url.slice(base.length))
  if(!url.startsWith(base)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){if(!url.endsWith('favicon.ico'))lost.push(url);r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream','cache-control':'max-age=600'});fs.createReadStream(f).pipe(r)
 }).listen(0,'127.0.0.1')
 await new Promise(ok=>server.on('listening',ok))
 return {url:'http://127.0.0.1:'+server.address().port+base+'index.html',lost,close:()=>server.close()}
}
// 页面里 window.calls 记录游戏调用过的接口；state.deny 里的接口会被拒绝
exports.sdk=(state={})=>`(()=>{
 const o=${JSON.stringify({app:true,login:true,safe:{top:0,right:0,bottom:0,left:0},cloud:{},ranks:[],deny:{},...state})},calls=window.calls=[]
 window.mock=o;const store=k=>JSON.parse(localStorage.getItem(k)||'null'),put=(k,v)=>localStorage.setItem(k,JSON.stringify(v))
 const fail=(type,code)=>{const e=Error('[ToySDK] '+type);e.type=type;e.code=code;return Promise.reject(e)}
 const only=['share','onContainerChange','setContainerMode','getContainerState','onPageClose']
 const run=(name,f)=>(...a)=>{calls.push([name,...a.map(x=>typeof x==='function'?'fn':x)]);if(o.deny[name])return fail(...o.deny[name]);if(!o.app&&only.includes(name)){if(name.startsWith('on'))throw Error('[ToySDK] unsupported');return fail('unsupported')}return f(...a)}
 const full=()=>({deviceType:'phone',viewport:{width:innerWidth,height:innerHeight},safeArea:o.safe,orientation:innerWidth>innerHeight?'landscape':'portrait',immersive:true,changedFields:[]})
 const board=b=>{const mine=store('mock-score')?.[b];const l=[...o.ranks.map(q=>({...q}))];if(b===2)l.forEach((q,i)=>q.score=990500-i*400);if(mine!=null)l.push({score:mine,nickname:'测试玩家',avatar:'',mine:1});l.sort((x,y)=>y.score-x.score);l.forEach((q,i)=>q.rank=i+1);return l}
 window.toy={isSupport:async n=>n in window.toy&&(o.app||!only.includes(n)),
  onContainerChange:run('onContainerChange',f=>{setTimeout(()=>f(full()));return()=>{}}),setContainerMode:run('setContainerMode',async()=>{}),onPageClose:run('onPageClose',()=>()=>{}),
  getCloudStorage:run('getCloudStorage',async()=>o.login?store('mock-cloud')||o.cloud:fail('not_logged_in')),
  setCloudStorage:run('setCloudStorage',async v=>{if(!o.login)return fail('not_logged_in');if(Object.keys(v).length>128)throw Error('keys');for(const x of Object.values(v))if(typeof x!=='string'||new Blob([x]).size>1024)throw Error('value');put('mock-cloud',{...store('mock-cloud'),...v})}),
  submitScore:run('submitScore',async r=>{if(!o.login)return fail('not_logged_in');if(!Number.isInteger(r.score)||Math.abs(r.score)>16777215)throw Error('score');const s=store('mock-score')||{};s[r.board]=Math.max(s[r.board]??-1e9,r.score);put('mock-score',s);return {score:s[r.board]}}),
  getRankInfo:run('getRankInfo',async r=>{const l=board(r.board);return {total:l.length,list:l.slice(0,r.limit)}}),getRankList:run('getRankList',async r=>board(r.board).slice(0,r.limit)),
  getMyRank:run('getMyRank',async r=>{if(!o.login)return fail('not_logged_in');const m=board(r.board).find(q=>q.mine);return m?{ranked:true,rank:m.rank,score:m.score}:{ranked:false,rank:0,score:0}})}
})()`

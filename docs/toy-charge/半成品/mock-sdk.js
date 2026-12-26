// 测试用的模拟 Toy SDK。window.__mock 控制结果：charge = open / locked / unauthorized / unavailable / throw / unsupported。
(()=>{const m=window.__mock=Object.assign({charge:'locked',calls:[],store:{},scores:[]},window.__mock||{});const subs=[];let base=null
const res=()=>{if(m.charge==='throw')throw Object.assign(Error('[ToySDK] busy'),{type:'http_error',code:307044});return m.charge==='open'||m.charge==='locked'?{status:'ok',data:{unlocked:m.charge==='open'}}:{status:m.charge}}
const log=(n,a)=>m.calls.push([n,a])
window.toy={async isSupport(n){return m.charge==='unsupported'&&/Charge/.test(n)?false:!/Container|onPageClose|Album|share/.test(n)},
async getChargeUnlock(a){log('getChargeUnlock',a);const r=res();base=JSON.stringify(r);return r},
async openChargePanel(a){log('openChargePanel',a);m.gesture=navigator.userActivation?.isActive},
onChargeUnlockChange(f){subs.push(f);return()=>{}},
async setCloudStorage(o){log('setCloudStorage',Object.keys(o));for(const [k,v] of Object.entries(o)){if(new TextEncoder().encode(v).length>1024||!/^[\w-]{1,128}$/.test(k))throw Error('bad item '+k);m.store[k]=v}if(Object.keys(m.store).length>128)throw Error('too many keys')},
async getCloudStorage(k){log('getCloudStorage',k);return k?Object.fromEntries(k.filter(x=>x in m.store).map(x=>[x,m.store[x]])):{...m.store}},
async removeCloudStorage(k){log('removeCloudStorage',k);k.forEach(x=>delete m.store[x])},
async submitScore(a){m.scores.push(a);log('submitScore',a)},async getRankList(){return []},async getMyRank(){return {ranked:false}}}
// 模拟从收银台切回页面
m.back=()=>{const r=res();if(JSON.stringify(r)!==base){base=JSON.stringify(r);subs.forEach(f=>f(r))}}})()

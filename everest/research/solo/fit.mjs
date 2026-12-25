// node research/solo/fit.mjs [seconds] [seed]   Random search over K in model.mjs.
import {K} from './model.mjs'
import {many} from './climber.mjs'
import {check,whole} from './sim.mjs'
let q=(+process.argv[3]||1)*7919;const rnd=()=>{q=(q*16807)%2147483647;return q/2147483647}
const range={cost:[4.6,6],base:[4.5,5.3],able:[1.04,1.25],gap:[.04,.10],tire:[.08,.22],dry:[.015,.035],worn:[150,320],brain:[.010,.022],spiral:[4,14],ease:[.012,.03],push:[.5,1.1],limit:[.62,.69],cold:[1,1.5],steady:[.95,1.12],dark:[.06,.2],gale:[.08,.3],blind:[.05,.2],back:[.08,.24],grip:[.5,3.5],load:[.6,1.1],camp:[.03,.14],rest:[.05,.1],drain:[.75,1.05]}
const n=90,off=(x,a,b,s)=>x<a?(a-x)/s:x>b?(x-b)/s:0
export function judge(){
 const c=check(),h=(k,day,at,w)=>c[k]?Math.max(0,Math.abs((c[k][0]-day)*24+c[k][1]-at)-w):8
 let e=1.0*(h('col',1,9,.7)+h('camp1',1,15,1)+h('camp2',2,15,1)+h('top',3,15,1.2));const got={}
 const see=(name,p,win,dead)=>{const r=many(p,n,5),went=Math.max(1,n-r.wait),w=100*r.win/went,d=100*(r.dead+r.stuck)/went;got[name]=[Math.round(w),Math.round(d)];e+=off(w,...win,8)+off(d,...dead,5)
  if(e>best+30)throw 0}
 see('sound',{},[62,74],[0,5])
 see('late, on',{go:7,back:99},[22,42],[25,45])
 see('late, back',{go:7},[8,30],[0,8])
 see('stubborn',whole['不肯折返'],[12,40],[35,65])
 see('novice',whole['新手常见做法'],[0,10],[30,65])
 see('rush down',{careful:false},[30,52],[16,35])
 see('fast',{pace:.78,summitPace:.78},[8,35],[15,45])
 see('slow',{pace:.5,summitPace:.5},[3,35],[0,10])
 see('acc7000',{acc:7000},[15,40],[0,12])
 see('sick',{acc:7000,heed:9,hands:9},[3,30],[35,70])
 see('drink3',{drink:3},[25,50],[0,13])
 see('gas1',{pack:{gas:1}},[2,25],[5,35])
 see('three',{camps:[7028,7800,8230]},[58,76],[0,6])
 see('expert',whole['高手轻装速攀'],[45,68],[0,9])
 see('no tent',{pack:{tent:0,bag:0,mat:0}},[5,35],[8,40])
 return {e,c,got}
}
let best=1e9,keep={...K},t0=Date.now(),step=.5,last=null
const limit=(+process.argv[2]||50)*1000
for(let i=0;Date.now()-t0<limit;i++){
 const from={...keep};if(i)for(const k in range)if(rnd()<(step>.3?.8:.35)){const [a,b]=range[k];K[k]=Math.min(b,Math.max(a,from[k]+(rnd()-.5)*(b-a)*step))}else K[k]=from[k]
 let r;try{r=judge()}catch(x){if(x)throw x}
 if(r&&r.e<best){best=r.e;keep={...K};last=r}else Object.assign(K,keep)
 const u=(Date.now()-t0)/limit;step=u<.4?.4:u<.75?.2:.08
}
console.log(best.toFixed(2),JSON.stringify(last.c),JSON.stringify(last.got),'\n'+JSON.stringify(Object.fromEntries(Object.entries(keep).map(([k,v])=>[k,+v.toPrecision(3)]))))

import test from 'node:test'
import assert from 'node:assert/strict'
import * as C from '../src/campaign.js'
import {presets,bill,BUDGET,money} from '../src/gear.js'
import {approach,push,unload,home,rescued,bottlesFor} from '../src/ascent.js'
import {tick,seg,key,steer,advance,use,onSpan,gust,pass,routes,altitude} from '../src/expedition.js'
import {haps,chance,teamDay,tired,jobStop,setJob,arrival} from '../src/tactics.js'
import {deal,legal,pick,play,clear,turnOf} from '../src/cards.js'

// A sensible but not perfect climber.
export function walk(s,{sip=true,c,choose=0}={}){
 for(let n=0;n<60000&&!s.done;n++){
  const rest=s.stamina<14&&!s.resting?(s.resting=true):s.resting&&s.stamina<24?true:(s.resting=false)
  // Follows the flags and steps back from falling ice.
  const back=s.drop&&!onSpan(s)&&Math.hypot(s.drop.x-s.x,s.drop.d-s.d)<3
  const e=tick(s,.1,back?-1:gust(s)||rest?0:1,onSpan(s)?-s.x*4:0,false,steer(s))
  if(sip){if(s.warm<34)use(s,s.bag[1]?1:3);if(s.stamina<26&&s.bag[2])use(s,2)}
  if(e==='fail')return 'fail'
  if(e==='end'){
   if(s.dir<0&&s.i===5)return 'back'
   if(!s.push&&s.i+1===s.to)return 'camp'
   advance(s)
  }else if(e?.id==='crevasse'){s.stamina-=14;s.fell=(s.fell||0)+1}else if(haps[e?.id]){s.passed[key(s,e.d)]=true;(c.metIds??=[]).push(e.id);const o=haps[e.id].opts(s,c,chance(s,e.id)),k=o[choose]&&!o[choose][2]?o[choose]:o.find(x=>!x[2]);k[1](m=>pass(s,m));s.stamina=Math.max(0,Math.min(s.cap,s.stamina));C.settle(c)}else if(e?.id){s.passed[key(s,e.d)]=true;if(e.id==='yield'&&s.push&&s.dir>0)pass(s,s.jam*105);if(e.id==='mask')pass(s,18);if(e.id==='detour'||e.id==='shelter')pass(s,12)}
 }
 return s.done||'stuck'
}
export function play1(side,name,seed,{hour=23,flow=2,turn=13,start=5.5,wise=false,avoid=false,choose=0}={}){
 const c=C.begin({side,...presets[name]},seed),L=C.SEASON[side]
 for(let guard=0;guard<200&&c.day<L&&!c.over;guard++){
  if(c.health<=0){c.over='evac';break}
  if(wise)for(const id of c.crew)setJob(c,id,tired(c,id)>45?'rest':!jobStop(c,id,'rope')&&c.day>4?'rope':!jobStop(c,id,'haul')&&c.camp<4?'haul':'rest')
  if(c.camp===0){
   const r=C.rotations[side].slice().reverse().find(r=>!C.rotationCheck(c,r)&&c.acc<r.cap-350&&c.day<13)
   if(c.cough>1&&!C.acts.cure.can(c)){C.act(c,'cure');continue}
   if(r&&c.stam>r.stam+22){C.rotate(c,r);continue}
   const g=C.gate(c),near=c.day>=c.sky.ropes-6
   if(!g.stop.length&&near&&c.stam>70){C.depart(c,C.suggest(c));go(c,start,choose);continue}
   if(c.slot===0&&c.bal<45){C.train(c,'bal',.7);C.spend(c);continue}
   if(c.slot<2&&c.ice<45){C.train(c,'ice',.7);C.spend(c);continue}
  }else if(c.camp<5){
   const g=C.gate(c);if(!g.stop.length&&c.stam>42){C.depart(c);go(c,start,choose);continue}
   if(C.daysLeft(c).gas<.8&&c.slot===2){C.descend(c);continue}
  }else{
   const p=C.summitReady(c);if(!p.stop.length&&c.slot>0&&!(avoid&&C.crowd(c)>.6&&C.daysLeft(c).food>2&&C.daysLeft(c).gas>1.5&&!C.verdict(C.forecast(c,2,C.SUMMIT),true))){
    const going=[...c.crew],bottles=bottlesFor(c,going);if(bottles<1&&flow){c.over='no oxygen';break}
    const s=push(c,{hour,flow,bottles,going,turn}),out=walk(s,{c,choose});c.last={jam:s.jam,out,peak:s.peak,h:(s.clock-hour*60)/60,o2:s.bag[0]+s.oxygen/100,stam:s.stamina,warm:s.warm,wind:s.kmh,d:s.max}
    if(out==='fail'){rescued(c,s);break}
    home(c,s);if(c.over)break;continue}
   if(C.daysLeft(c).food<.7&&c.slot===2){C.descend(c);continue}
  }
  C.act(c,'rest')
 }
 if(!c.over)c.over='season';return c
}
function go(c,start,choose){const to=C.next(c),s=approach(c,to,start),out=walk(s,{c,choose}),late=arrival(s);unload(c,s);(c.hits??=[]).push(s.slips);if(out==='camp')C.reach(c,to,s.stamina,late);else C.hurt(c);(c.legs??=[]).push(out+':'+Math.round(s.stamina)+'/'+Math.round(s.warm))}

test('budgets: the lean plan is cheap, the recommended plan fits',()=>{
 for(const side of ['S','N']){assert.ok(bill({side,...presets.std})<=BUDGET);assert.ok(bill({side,...presets.lean})<bill({side,...presets.std})-10000)}
})
test('a season is reproducible and has weather windows',()=>{
 assert.deepEqual(C.season(12,'S'),C.season(12,'S'))
 let open=0;for(let i=0;i<200;i++){const c=C.begin({side:'S',...presets.std},i);for(let d=c.sky.ropes;d<C.SEASON.S;d++)if(C.verdict(C.at(c,d,C.SUMMIT),true)<2){open++;break}}
 assert.ok(open>190,'seasons with a window '+open)
})
test('forecast improves with service and veteran guide',()=>{
 const err=(kit,crew)=>{let t=0;for(let i=0;i<300;i++){const c=C.begin({side:'S',...presets.std,kit,crew},i);t+=Math.abs(C.forecast(c,4,C.SUMMIT).wind-C.at(c,4,C.SUMMIT).wind)}return t/300}
 assert.ok(err({forecast:true},['mingma'])<err({},[])*.6)
})
test('stores run down every night and never below zero',()=>{
 const c=C.begin({side:'S',...presets.lean},3),f=c.base.food;C.night(c);assert.ok(c.base.food<f);for(let i=0;i<40;i++)C.night(c)
 for(const v of Object.values(c.base))assert.ok(v>=0);assert.ok(c.health>=0&&c.stam>=0)
})
test('five card game always finishes with legal cards',()=>{
 for(let i=0;i<300;i++){const g=deal();while(!g.over){const p=turnOf(g),c=pick(g,p);assert.ok(legal(g,p).includes(c));const w=play(g,p,c);if(w!==null)clear(g,w)}assert.equal(g.won.reduce((a,b)=>a+b),5)}
})
if(process.env.REPORT)for(const side of ['S','N'])for(const [name,opt] of [['std',{}],['lean',{}],['full',{}],['std',{flow:4}],['std',{flow:1}],['std',{flow:0}],['std',{hour:21}],['std',{start:3}],['std',{start:9}],['std',{wise:true}],['std',{avoid:true}],['std',{choose:1}],['std',{choose:2}]].filter((x,i)=>!process.env.PART||i%4==process.env.PART)){
 const n={};let days=0,hurt=0,spent=[],last=[];let legs
 for(let i=0;i<60;i++){const c=play1(side,name,i*7+1,opt);n[c.over]=(n[c.over]||0)+1;if(c.over==='summit'){spent.push(c.spent);last.push(c.last);days+=c.day}hurt+=c.health;legs=c.legs}
 const avg=k=>(last.reduce((t,x)=>t+x[k],0)/last.length||0).toFixed(1);console.log(side,name,JSON.stringify(opt),JSON.stringify(n),'spent',money(spent.reduce((a,b)=>a+b,0)/spent.length||0),'h',avg('h'),'o2',avg('o2'),'stam',avg('stam'),'warm',avg('warm'),'jam',avg('jam'),'days',(days/(last.length||1)).toFixed(1),'health',(hurt/60).toFixed(0),legs?.slice(0,5).join(' '))
}
test('the recommended plan usually succeeds, whatever the season',()=>{
 for(const side of ['S','N']){let ok=0;for(let i=0;i<40;i++)if(play1(side,'std',i*13+2).over==='summit')ok++;assert.ok(ok>=22,side+' '+ok+'/40')}
})

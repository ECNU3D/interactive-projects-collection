import {Battle} from '../src/battle.js'
import {newRun,routes,rand,link,rewardSet} from '../src/rules.js'
import assert from 'node:assert/strict'
// Usage: node tools/balance.mjs [seeds per school] [campaign|collect|elite]
const steps=[0,1,2,4,5,6]
const count=Number(process.argv[2])||12
const scenario=process.argv[3]
const styles=['idle','casual','rush','focused']
function fight(r,style){
 const rng=rand(r.seed+113*r.step)
 const choices=routes(r)
 const b=new Battle(r,scenario==='elite'?choices.at(-1):choices[0])
 for(let i=0;i<3900&&!b.outcome;i++){
  b.tick(1/30)
  if(style===0||i%(style===1?48:23))continue
  let lane=style===1?+(rng()<.5):0
  if(style===3){
   const danger=[0,1].map(l=>b.front(-1,l) - (b.intent===l&&b.nextWave<3?120:0))
   const urgent=+(danger[1]<danger[0])
   lane=danger[urgent]<525?urgent:+(b.theirs[1].hp<b.theirs[0].hp)
  }
  if(style>1||rng()<.6)b.reinforce(lane)
  if(style>1||rng()<.65)b.ultimate()
  let allow=b.hand.map((id,k)=>k).filter(k=>b.cost(b.hand[k])<=b.mana)
  if(!allow.length)continue
  let good=allow.find(k=>b.combo(b.hand[k])>=0)??allow.find(k=>b.hand.some(j=>link(j,b.hand[k])>=0))??allow[0]
  b.cast(style===1?allow[Math.floor(allow.length*rng())]:good,lane)
 }
 assert(b.outcome)
 return b
}
function sim(school,step,seed,style,mode){
 const r=newRun(seed,school,mode)
 r.step=step
 if(step>2){r.charms.push(seed%12);r.plus=r.deck.slice(0,2)}
 if(step>4){r.charms.push((seed+5)%12);r.plus=r.deck.slice(0,3)}
 const b=fight(r,style)
 return [+(b.outcome==='win'),b.t,b.home.hp,b.away.hp,b.links,b.casts]
}
function campaign(school,seed,style,mode){
 const r=newRun(seed,school,mode)
 for(const step of steps){
  r.step=step
  if(step===4){r.max+=100;r.hp=Math.min(r.max,r.hp+300)}
  const b=fight(r,style)
  if(b.outcome==='lose')return r.wins
  r.wins++
  r.hp=Math.min(r.max,b.home.hp+70+(r.charms.includes(7)?100:0))
  // Either take the first reward or skip it. Repair once, then upgrade one card.
  r.stars+=b.route.boss?75:38
  if(scenario==='collect')r.deck.push(rewardSet(r).opts[0])
  else r.stars+=25
  if(b.route.boss)r.charms.push(rewardSet(r).gift)
  if(r.hp<=r.max-150&&r.stars>=35){r.stars-=35;r.hp+=150}
  if(r.stars>=45){r.stars-=45;r.plus.push(r.deck[r.plus.length])}
 }
 return r.wins
}
for(let id=1;id<=52;id++){
 let r=newRun(2084,0,0);r.deck[0]=id
 const b=new Battle(r,routes(r)[0]);assert(b.cast(0,0));b.tick(.03)
 assert(b.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.x)))
}
// Only the announced lane can counter. Sleep, stuns and lane seals interrupt it.
for(const status of ['tutorial','other','sleep','stun','seal','clear']){
 const r=newRun(2084,0,0)
 r.step=status==='tutorial'?0:1
 const events=[]
 const b=new Battle(r,routes(r)[0],(name,l)=>{if(name==='counter')events.push(l)})
 const lane=b.intent
 const lead=b.live(-1,status==='other'?1-lane:lane)[0]
 lead.x=560
 if(status==='sleep'||status==='stun')lead[status]=1
 if(status==='seal')b.locks[lane]=4
 b.enemyWave()
 assert.deepEqual(events,status==='clear'?[lane]:[])
 assert.equal(b.home.hp<r.hp,status==='clear')
}
for(const step of [7,11,13,14]){
 const r=newRun(2084,0,2);r.step=step
 const b=fight(r,0)
 assert.equal(b.level,Math.floor(step/7)*6+steps.indexOf(step%7))
 assert.equal(b.outcome,'lose')
}
for(let style of [0,1,2,3])for(let mode of (style===3?[0,1]:[0])){
 const label=styles[style]+' '+(mode?'expert':'normal')
 if(scenario==='campaign'||scenario==='collect'){
  if(!style)continue
  const runs=Array.from({length:3*count},(_,n)=>campaign(n%3,3731+Math.floor(n/3)*187,style,mode))
  console.log(label,'(% surviving each battle)',steps.map((_,i)=>Math.round(100*runs.filter(w=>w>i).length/runs.length)).join(' / '))
  continue
 }
 console.log(label,'(win% / seconds / HP left / enemy HP / combos / casts)')
 for(let d of steps){
  let out=[]
  for(let school of (style===0?[0]:[0,1,2])){
   let rows=Array.from({length:count},(_,n)=>sim(school,d,3731+n*187,style,mode))
   out.push(rows[0].map((v,k)=>Math.round(rows.reduce((a,b)=>a+b[k],0)/rows.length*(k===0?100:1))).join('/'))
  }
  console.log(d,out.join('  '))
 }
}

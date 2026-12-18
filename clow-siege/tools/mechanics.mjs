import assert from 'node:assert/strict'
import {Battle} from '../src/battle.js'
import {newRun,combos,link,rewardSet,routes,rand,mix,spells} from '../src/rules.js'
function setup(){const r=newRun(59777,0,0);return new Battle(r,routes(r)[0])}
for(let i=0;i<combos.length;i++){
 let [a,b]=combos[i]
 assert.equal(link(a[0],b[0]),i)
 assert.equal(link(b[0],a[0]),i)
 let fight=setup()
 fight.mana=10;fight.hand=[a[0],b[0],4,1]
 assert(fight.cast(0,0));assert(fight.cast(1,1));assert.equal(fight.links,1)
}
for(let k=0;k<4;k++){
 let b=setup();b.partner=k;b.home.hp=450;b.support=7;b.mana=1
 assert(b.call());assert.equal(b.call(),false)
 if(k===0){assert.equal(b.home.hp,605);assert(b.live(1,0)[0].shield>=50)}
 if(k===1){assert.equal(b.mana,5);assert.equal(b.support,0)}
 if(k===2)assert(b.live(-1,1).every(x=>x.stun>0))
 if(k===3)assert.equal(b.mana,3)
}
{
 let b=setup()
 b.live(1,0)[0].x=721
 b.tick(.02);assert.equal(b.found,b.stray)
 b.run.found=b.found
 for(let i=0;i<7;i++){
  b.run.reroll=i
  let set=rewardSet(b.run).opts
  assert.equal(set.length,4);assert.equal(set[3],b.found)
  assert.equal(new Set(set).size,4)
  assert(!set.some(id=>b.run.deck.includes(id)))
 }
 const late=setup();late.t=19;late.live(1,0)[0].x=721;late.tick(.01);assert(!late.found)
}
let cast=new Set()
for(let i=0;i<125;i++){
 let rng=rand(789+7*i), r=newRun(5123*i+1,i%3,i%3)
 r.step=[0,1,2,4,5,6,7,9,11,13][i%10];r.partner=i%4
 r.deck=mix(spells.slice(1,53).map(o=>o.id),rng).slice(0,6+i%11)
 r.plus=r.deck.slice(0,i%6)
 r.charms=mix(Array.from({length:12},(_,n)=>n),rng).slice(0,1+i%8)
 let b=new Battle(r,routes(r).at(-1))
 for(let t=0;t<3000&&!b.outcome;t++){
  b.tick(.04)
  if(t%17===0){
   let l=+(rng()>.5);b.ultimate();b.reinforce(l);if(t>248)b.call()
   const idx=Math.floor(rng()*4),id=b.hand[idx]
   if(b.cast(idx,l))cast.add(id)
   assert(b.mana>=0&&b.mana<=10&&b.charge>=0&&b.charge<=100)
   assert.equal(new Set([...b.hand,...b.queue]).size,r.deck.length)
   assert([...b.units,...b.forts].every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.x)&&u.hp>=0))
  }
 }
 assert(b.outcome)
}
assert.equal(cast.size,52)
console.log('All 52 spells, 8 combos, four support skills, pursuit reward and 125 mixed fights passed.')
{
 const b=setup(),hero=b.hero
 assert.equal(hero.kind,'hero')
 assert.equal(hero.lane,0)
 assert(b.shift(1))
 assert.equal(b.moves,1)
 assert(!b.shift(0))
 assert.equal(hero.lane,1)
 b.hit(hero,100000)
 assert(!b.shift(0))
 b.charge=100
 assert(b.ultimate())
 assert.equal(b.live(1,-1).filter(u=>u.kind==='hero').length,1)
 assert(b.hero.hp>0&&b.hero!==hero)
 console.log('Hero deployment, movement, cooldown, death and revival passed.')
}

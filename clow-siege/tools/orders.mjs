// node tools/orders.mjs [seeds per school] [check|orders|campaign|all]
// Same lanes, card priority and input rates as balance.mjs. No partner or elite route.
import assert from 'node:assert/strict'
import {Battle, army} from '../src/battle.js'
import {newRun, orders, routes, link, rand, rewardSet, spells} from '../src/rules.js'

const steps = [0,1,2,4,5,6]
const count = Number(process.argv[2] ?? 6)
const suite = process.argv[3] ?? 'all'
assert(Number.isInteger(count) && count > 0)
assert(['check','orders','campaign','all'].includes(suite))

function setup(step=2, rank=0, charms=[]) {
  const r = {...newRun(2084,0,0),step,rank,charms}
  const events = []
  const b = new Battle(r,routes(r)[0],(name,...args)=>events.push([name,...args]))
  return {b, events:name=>events.filter(e=>e[0]===name)}
}

// Orders can change while support is on cooldown, but never refresh it.
for (const [i, order] of orders.entries()) for (let rank=0; rank<=3; rank++) {
  const {b,events} = setup(1,rank,rank%2 ? [8] : [])
  assert(!b.order(-1) && !b.order(3))
  assert(b.order(i) && b.reinforce(0))
  const [lead,mate] = b.units.slice(-2)
  assert.deepEqual([lead.kind,mate.kind],[order.leader,order.mate])
  assert(lead.leader && !mate.leader)
  assert.equal(lead.promoted,rank>0)
  assert.equal(lead.max,Math.round(army[lead.kind][0]*(1+.13*rank)))
  assert.equal(lead.dmg,army[lead.kind][1]*(1+.13*rank))
  assert.equal(lead.shield,rank*10)
  assert.equal(mate.hp,army[mate.kind][0])
  assert.equal(mate.dmg,army[mate.kind][1])
  assert.equal(mate.shield,0)
  assert.equal(events('aid')[0][3],lead)
  assert.deepEqual(b.wards,[i===0 ? 4 : 0,0])
  for (const u of [lead,mate]) {
    assert.equal(!!u.siege,i===1)
    assert.equal(u.haste,i===1 ? 3 : 0)
  }
  assert(b.live(-1,0).every(u=>u.slow===(i===2 ? 3 : 0)))
  assert(b.live(-1,1).every(u=>!u.slow))
  b.order((i+1)%3)
  assert(!b.reinforce(1))
  assert.equal(b.support,(rank%2 ? 5 : 7.5)+(i===2 ? 1 : 0))
  assert.equal(events('aid').length,1)
  b.support=.01
  b.tick(.02)
  assert(b.reinforce(1))
  assert.equal(b.units.at(-2).kind,orders[(i+1)%3].leader)
  b.outcome='win'
  assert(!b.order(i))
}

// Exercise real unit attacks. The core has no lane of its own, so it must use
// the attacker's lane. The unprotected road must not benefit from the ward.
for (const core of [false,true]) for (const lane of [0,1]) {
  const {b}=setup(1)
  b.reinforce(0)
  const target=core ? b.home : b.ours[lane]
  if (core) b.ours[lane].hp=0
  const attacker=b.live(-1,lane)[0]
  attacker.x=target.x+40
  attacker.cd=0
  attacker.dmg=100
  b.tick(.02)
  assert.equal(target.max-target.hp,lane===0 ? 55 : 92)
}
for (const state of ['protected','expired','other']) {
  const {b,events}=setup(1)
  const l=b.intent
  b.reinforce(state==='other' ? 1-l : l)
  if (state==='expired') {
    b.nextWave=10
    for(let i=0;i<41;i++) b.tick(.1)
    assert.equal(b.wards[l],0)
  }
  b.live(-1,l)[0].x=560
  b.enemyWave()
  const blocked=state==='protected'
  assert.equal(events('parry').length,+blocked)
  assert.equal(events('counter').length,+!blocked)
  assert.equal(b.home.hp===b.home.max,blocked)
}
for (const siege of [false,true]) {
  const {b}=setup(1)
  b.order(1)
  b.reinforce(0)
  const attacker=b.units.at(-2), tower=b.theirs[0]
  b.units=[attacker]
  attacker.x=tower.x-44
  attacker.siege=siege
  attacker.cd=0
  attacker.dmg=100
  b.tick(.02)
  assert.equal(tower.max-tower.hp,siege ? 99 : 64)
}

// A single on-lane combo, two regular spells, or control plus a spell break it.
for (const step of [2,6]) for (const how of ['combo','pair','control']) {
  const {b,events}=setup(step)
  const lane=b.bossLane
  b.nextBoss=4.56
  b.hand=[2,11,1,12]
  b.mana=10
  assert(b.cast(0,lane))
  b.tick(.04)
  assert(!b.channeling() && !b.seals)
  b.tick(.03)
  assert(b.channeling())
  assert.deepEqual(events('warning'),[['warning',lane]])
  b.mana=0
  assert(!b.cast(1,lane))
  assert.equal(b.seals,0)
  b.mana=10
  if(how==='combo') {
    assert(b.cast(1,lane))
    assert.equal(events('fracture').length,0)
  } else {
    assert(b.cast(1,1-lane))
    assert.equal(b.seals,0)
    if(how==='control') {
      b.order(2)
      assert(b.reinforce(lane))
      assert(!b.reinforce(lane))
    } else assert(b.cast(2,lane))
    assert.equal(b.seals,1)
    assert.equal(events('fracture').length,1)
    const charge=b.charge
    assert(b.cast(3,lane))
    assert.equal(b.charge,charge+14+6)
  }
  assert.deepEqual(events('disrupt'),[['disrupt',lane]])
  assert(!b.seals && !b.channeling() && b.disruptions===1)
  assert.equal(b.nextBoss,12)
  assert.equal(b.bossLane,1-lane)
}
for (const step of [1,2,6]) for (const respawn of [false,true]) {
  const {b,events}=setup(step)
  const boss=b.live(-1,-1).find(u=>u.kind==='boss')
  if (respawn && boss) b.hit(boss,10000)
  b.hit(b.away,b.away.max/2-1)
  assert(!b.enraged)
  b.hit(b.away,1)
  assert.equal(b.enraged,!!b.route.boss)
  if (!b.route.boss) continue
  assert.equal(b.nextBoss,4.5)
  b.hit(b.away,1)
  assert.equal(events('phase').length,1)
  const leaders=b.live(-1,-1).filter(u=>u.kind==='boss')
  assert.equal(leaders.length,1)
  assert.equal(leaders[0]===boss,!respawn)
  assert.equal(leaders[0].speed,army.boss[2]*1.2)
  assert.equal(leaders[0].interval,army.boss[4]*.85)
  b.breakSeal(b.bossLane,2)
  assert.equal(b.nextBoss,9)
}
for (const step of [2,6]) for (const enraged of [false,true]) {
  const {b,events}=setup(step)
  const lane=b.bossLane
  b.nextBoss=.01
  b.breakSeal(lane,1)
  if (enraged) b.hit(b.away,b.away.max/2)
  assert.equal(b.bossLane,lane)
  assert.equal(b.nextBoss,.01)
  assert.equal(b.seals,1)
  const front=b.live(1,lane)[0]
  b.tick(.02)
  assert.deepEqual(events('curse'),[['curse',lane,step===6]])
  assert.equal(b.seals,0)
  assert.equal(b.nextBoss,enraged ? 9 : 14)
  if(step===6) assert.equal(front.hp,front.max-155)
  else assert(front.stun>3)
}
console.log('Passed orders, ranks 0–3, cooldowns, ward lanes, assault, counters, both bosses and interrupts.')

// For static formations, holding the decision logic constant isolates their
// effect. "adapt" changes only support; "aim" also targets the warning with cards.
function fight(r,casual,policy) {
  const rng=rand(r.seed+113*r.step)
  const b=new Battle(r,routes(r)[0])
  if (typeof policy==='number') b.order(policy)
  for (let frame=0;frame<3900 && !b.outcome;frame++) {
    b.tick(1/30)
    if (frame%(casual ? 48 : 23) || b.outcome) continue
    let lane
    if (casual) lane=+(rng()<.5)
    else {
      const danger=[0,1].map(l=>b.front(-1,l)-(b.intent===l && b.nextWave<3 ? 120 : 0))
      const urgent=+(danger[1]<danger[0])
      lane=danger[urgent]<525 ? urgent : +(b.theirs[1].hp<b.theirs[0].hp)
    }
    if ((!casual || rng()<.6) && !b.support) {
      let supportLane=lane
      if (policy==='adapt' || policy==='aim') {
        if (b.channeling()) {
          b.order(2)
          supportLane=b.bossLane
        } else if (b.level && b.nextWave<4 && b.front(-1,b.intent)<720) {
          b.order(0)
          supportLane=b.intent
        } else b.order(1)
      }
      b.reinforce(supportLane)
    }
    if (!casual || rng()<.65) b.ultimate()
    const affordable=b.hand.map((_,k)=>k).filter(k=>b.cost(b.hand[k])<=b.mana)
    if (!affordable.length) continue
    const slot=casual ? affordable[Math.floor(affordable.length*rng())] :
      affordable.find(k=>b.combo(b.hand[k])>=0) ??
      affordable.find(k=>b.hand.some(j=>link(j,b.hand[k])>=0)) ?? affordable[0]
    if (policy==='aim' && b.channeling()) lane=b.bossLane
    b.cast(slot,lane)
  }
  assert(b.outcome)
  return b
}

// Match the economy of the first route. Do not skip a repair to pay for the
// upgrade. Record the reward on the battle just finished, before moving on.
function campaign(r,casual,reward) {
  for (const step of steps) {
    r.step=step
    if (step===4) {r.max+=100;r.hp=Math.min(r.max,r.hp+300)}
    const b=fight(r,casual,0)
    if (b.outcome==='lose') return r.wins
    r.wins++
    if (step===6) break
    r.found=b.found
    r.hp=Math.min(r.max,b.home.hp+70+(r.charms.includes(7) ? 100 : 0))
    r.stars+=(b.route.boss ? 75 : 38)+(b.found && b.found!==53 ? 15 : 0)
    const {opts,gift}=rewardSet(r)
    if (b.route.boss) r.charms.push(gift)
    if (reward==='skip' || (reward==='three' && r.rank===3)) r.stars+=25
    else {
      // Hold the reward pool fixed and vary which card is taken. A cheap card
      // with several links is less likely to stall the hand in later battles.
      if (reward==='value') {
        const quality=id=>r.deck.filter(j=>link(j,id)>=0).length-.85*spells[id].cost
        opts.sort((a,b)=>quality(b)-quality(a))
      }
      r.deck.push(opts[0])
      if (reward!=='unranked') r.rank=Math.min(3,(r.rank??0)+1)
    }
    if (r.hp<=r.max-150 && r.stars>=35) {r.stars-=35;r.hp+=150}
    if (r.stars>=45) {r.stars-=45;r.plus.push(r.deck[r.plus.length])}
  }
  return r.wins
}

const samples=(mode,f)=>Array.from({length:count*3},(_,n)=>
  f(newRun(3731+Math.floor(n/3)*187,n%3,mode)))
const avg=(rows,f)=>rows.reduce((acc,row)=>acc+f(row),0)/rows.length
const percent=(rows,f)=>(100*avg(rows,f)).toFixed(1)+'%'
const bots=[['casual',true,0],['focused',false,0],['expert',false,1]]
if (suite==='all' || suite==='orders') {
  console.log('Last boss, rank 3, +3 deck, two charms, '+count*3+' trials per row')
  console.log('Player / support / wins / seconds / HP left (loss = 0) / breaks / phase reached')
  for (const [bot,casual,mode] of bots) for (const policy of [0,1,2,'adapt','aim']) {
    const rows=samples(mode,r=>{
      r.step=6
      r.rank=3
      r.plus=r.deck.slice(0,3)
      r.charms=[r.seed%12,(r.seed+5)%12]
      const b=fight(r,casual,policy)
      return {won:b.outcome==='win',time:b.t,hp:b.home.hp,breaks:b.disruptions,phase:b.enraged}
    })
    console.log(bot,orders[policy]?.name??policy,percent(rows,r=>r.won),
      avg(rows,r=>r.time).toFixed(1),Math.round(avg(rows,r=>r.hp)),
      avg(rows,r=>r.breaks).toFixed(2),percent(rows,r=>r.phase))
  }
}
if (suite==='all' || suite==='campaign') {
  console.log('Campaign, guard support, '+count*3+' runs per row, surviving through battles 1–6')
  console.log('skip = +25 stars; unranked = take all without ranks; ranked = take all; three = take first 3; value = prefer cheap linked cards')
  for (const [bot,casual,mode] of bots) for (const reward of ['skip','unranked','ranked','three','value']) {
    const rows=samples(mode,r=>campaign(r,casual,reward))
    console.log(bot,reward,...steps.map((_,i)=>percent(rows,n=>n>i)))
  }
}

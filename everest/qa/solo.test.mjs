import test from 'node:test'
import assert from 'node:assert/strict'
import * as M from '../src/solo.js'
import {gust,altitude,routes} from '../src/expedition.js'
import {weather} from '../src/weather.js'
import {climb} from '../research/solo/climber.mjs'
const ready=(seed=70018,over={})=>{const r=M.base(seed);Object.assign(r,{acc:7500,day:18,tire:.1},over);return M.set(r)}
test('the six sections join and use sections the game already has',()=>{
 assert.equal(M.legs[0].from,M.HOME);assert.equal(M.legs.at(-1).to,M.TOP)
 M.legs.forEach((l,i)=>{if(i)assert.equal(l.from,M.legs[i-1].to);assert.ok(routes[l.scene[0]][+l.scene[1]])})
})
test('one seed and one plan give one climb',()=>{const a=climb(900018),b=climb(900018);assert.deepEqual([a.over,a.why,a.hours],[b.over,b.why,b.hours])})
test('a saved climb goes on exactly as it was',()=>{
 const a=ready(),walk=s=>{for(let i=0;i<60;i++)M.step(s,{move:1,pace:.67},3)};walk(a);const b=JSON.parse(JSON.stringify(a));walk(a);walk(b)
 assert.equal(a.h,b.h);assert.equal(a.fatigue,b.fatigue);assert.equal(a.min,b.min)
})
test('small steps and large steps come to the same place',()=>{
 const run=dt=>{const s=ready();for(let t=0;t<360;t+=dt)M.step(s,{move:1,pace:.67},dt);return s},a=run(10),b=run(.5)
 assert.ok(Math.abs(a.h-b.h)<25,a.h+' '+b.h);assert.ok(Math.abs(a.fatigue-b.fatigue)<.03);assert.ok(Math.abs(a.water-b.water)<.05)
})
test('in the game a stumble waits for the player',()=>{
 const s=ready();s.h=8400;s.fatigue=1;s.awake=40;s.live=true;let k=0;while(!s.slip&&k++<200)M.step(s,{move:-1,pace:.67,facing:'out'},5)
 assert.ok(s.slip&&!s.over);const late=JSON.parse(JSON.stringify(s));assert.equal(M.arrest(s,0),'held');assert.equal(s.over,null);assert.equal(M.arrest(late,1),'dead');assert.equal(late.why,'下撤滑坠')
})
test('a rested climber in still weather never stumbles',()=>{
 const s=ready();s.h=8300;const calm={wind:10,fog:0,night:false};assert.ok(M.margin(s,{move:1,pace:.67},calm)>0);assert.ok(M.margin(s,{move:-1,pace:.67,facing:'in'},calm)>M.margin(s,{move:-1,pace:.67,facing:'out'},calm))
 s.fatigue=.9;assert.ok(M.margin(s,{move:-1,pace:.67,facing:'out'},calm)<0);assert.ok(M.allowed(-.1)>M.allowed(-.4))
})
test('snow warns before it slides',()=>{
 let seen=0;for(let i=0;i<400&&seen<3;i++){const s=ready(i*31,{day:8+i%20});s.h=8000;if(M.slab(s)<=1)continue;M.step(s,{move:1,pace:.67},1);if(!s.heard)continue;seen++;assert.equal(s.over,null);for(let k=0;k<200&&!s.over;k++)M.step(s,{move:1,pace:.67},5);assert.ok(s.over==='dead'||M.slab(s)<=1)}
 assert.ok(seen)
})
test('the tent stays where it was left and is found with what was in it',()=>{
 const s=ready();s.h=8230;const kg=M.weigh(s.pack),gas=s.pack.gas;M.leave(s);assert.equal(s.pack.tent,0);assert.equal(s.stash.h,8230);assert.ok(M.weigh(s.pack)<kg-3)
 M.collect(s);assert.ok(Math.abs(M.weigh(s.pack)-kg)<1e-9);assert.equal(s.pack.gas,gas);assert.equal(s.stash,null)
})
test('melting snow costs gas and time, and without gas there is no water',()=>{
 const s=ready();s.h=7800;s.water=2;const g=s.pack.gas,t=s.min,got=M.melt(s,1);assert.ok(got>.9&&got<1.2);assert.ok(s.pack.gas<g&&s.min-t>20&&s.water<2);s.pack.gas=0;assert.equal(M.melt(s,1),0)
})
test('sleeping too high wakes the climber when the brain swells',()=>{
 const s=ready(70018,{acc:6300});s.h=8200;s.brain=.5;s.touch=1.4;assert.equal(M.sleep(s,8),'sick');assert.ok(!s.over)
})
test('the days before the climb always come to an end',()=>{
 const r=M.base(5);let k=0;while(r.day<M.SEASON&&k++<60){assert.equal(M.tripStop(r,'rest'),'');M.goTrip(r,'rest')}assert.ok(k<40)
 const q=M.base(5),a=q.acc;M.goTrip(q,'ridge');assert.ok(q.acc>a+200&&q.day===M.ARRIVED+2&&q.tire>.25);assert.ok(M.tripStop(M.base(5),'high'))
})
test('the normal expedition keeps its wind and its heights',()=>{
 const s={side:'N',i:3,d:47,time:0,weather:0,dir:1,lamps:{},hour:2,air:{wind:0}};let n=0,m=0;for(s.time=0;s.time<60;s.time++){n+=gust(s);m+=gust({...s,solo:true})}
 assert.ok(n>10);assert.equal(m,0);assert.equal(altitude(s),7028+(7790-7028)/2);assert.equal(altitude({...s,solo:true,place:{from:7028,to:7800}}),7414)
 const down={side:'N',i:5,d:10,time:1,weather:0,dir:-1,lamps:{},hour:2,air:{wind:.1}};assert.equal(weather(down,'night',false),1);assert.ok(weather({...down,solo:true},'night',false)<.6)
})
test('facing the slope is steadier and takes twice the time',()=>{
 const go=facing=>{const s=ready();s.h=8500;const t=s.min;let k=0;while(s.h>8400&&!s.over&&k++<900){M.step(s,{move:-1,pace:.67,facing},1);if(s.slip)s.slip=null}return s.min-t}
 const out=go('out'),slow=go('in');assert.ok(slow/out>1.7&&slow/out<2.2,slow+' '+out)
})
test('fast walking shakes the legs, a quarter of an hour of rest settles them',()=>{
 const run=pace=>{const s=ready();s.h=8000;s.live=true;for(let i=0;i<90&&!s.over;i++){M.step(s,{move:1,pace},1);s.slip=null}return s},slow=run(.58),steady=run(.67),fast=run(.80)
 assert.ok(slow.legs<steady.legs&&steady.legs<fast.legs);assert.ok(fast.fatigue>steady.fatigue*1.5)
 const calm={wind:10,fog:0,night:false},a={move:1,pace:.67},was=M.margin(fast,a,calm);for(let i=0;i<5;i++)M.step(fast,{do:'rest'},3);assert.ok(M.margin(fast,a,calm)>was+.08)
})
// It may hope for too much when the weather turns, but must not send a climber back who has time.
test('the watch is not far out from the foot of the couloir or from the traverse',()=>{
 const off=[];for(const h of [8000,8232])for(const seed of [70018,70035,70171,70188,70273,71106,71157,71208]){
  const s=ready(seed);s.h=h;s.min=1440+4*60;s.pack.tent=s.pack.bag=0;const told=M.reckon(s,.67).top;let k=0;while(!s.peak&&!s.over&&k++<4000){M.step(s,{move:1,pace:.67},1);if(s.slip)s.slip=null;s.cracks=0}
  if(s.peak)off.push(told-s.min)}
 off.sort((a,b)=>a-b);assert.ok(off.length>=6);assert.ok(off.at(-1)<60,'too late by '+off.at(-1));assert.ok(off[off.length>>1]>-200,'median '+off[off.length>>1])
})
test('nobody lives without water for ever',()=>{const s=ready();s.h=7000;s.pack.gas=0;for(let i=0;i<24*30&&!s.over;i++)M.step(s,{do:'rest'},60);assert.equal(s.over,'dead')})

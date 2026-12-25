import test from 'node:test'
import assert from 'node:assert/strict'
import {create,routes,tick,gust,seg,key,advance,use,preset,onSpan} from '../src/expedition.js'
import {openRoom} from '../src/room.js'
for(let side of ['S','N']){
 test(side+' summit and return',()=>{
 let s=create(side,preset,2);s.weather=3
 const stages=new Set(),events=[]
 for(let step=0;step<26000&&!s.done;step++){
 stages.add(s.dir+':'+s.i)
 let e=tick(s,.1,gust(s)?0:1,onSpan(s)?-s.x*4:0)
 if(s.warm<37)use(s,s.bag[1]?1:3)
 if(s.stamina<33&&s.bag[2])use(s,2)
 if(e==='end'){advance(s);s=JSON.parse(JSON.stringify(s))}
 else if(e?.id){s.passed[key(s,e.d)]=true;events.push(e.id);if(e.id==='beacon')use(s,4)}
 }
 console.log(side,s.done,s.time/60,'min',s.bag,s.oxygen,events)
 assert.ok(s.peak&&s.done==='登顶并安全返营')
 assert.ok(events.includes('rescue')&&events.includes('clip')&&events.includes(side==='S'?'bridge':'ladder'))
 assert.equal(stages.size,routes[side].length*2-5)
 assert.ok(s.time>=900&&s.time<=1500)
 })
}
test('no equipment loss at zero inventory',()=>{let s=create('S',[0,0,0,0,0]);assert.equal(use(s,0),false)})
test('supplies exhausted',()=>{let s=create('N',[0,0,0,0,0]);s.i=5;s.oxygen=0;s.warm=.01;assert.equal(tick(s,.1,1,0),'fail')})
test('solo room event unsubscribe',async()=>{let r=openRoom();let n=0;await r.join({side:'N'});let off=r.onEvent(()=>n++);await r.request({type:'clip'});off();await r.request({type:'clip'});r.leave();assert.equal(n,1)})

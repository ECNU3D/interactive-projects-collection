import test from 'node:test'
import assert from 'node:assert/strict'
import {terrain,crackAt,snow,step,open,middle} from '../src/roam.js'
import {routes,tick,steer,field,take,nearFind,probe,seg,onSpan} from '../src/expedition.js'
import {begin} from '../src/campaign.js'
import {presets} from '../src/gear.js'
import {approach} from '../src/ascent.js'
const each=f=>{for(const side of ['S','N'])routes[side].forEach((r,i)=>{for(let seed=1;seed<60;seed++)f(terrain(seed*77,side,i,r[6],r[5]),r[6],r[5],side,i,seed*77)})}
const start=(seed,to=1,side='S')=>{const c=begin({side,...presets.std},seed);return approach(c,to)}
test('the flagged route is safe, inside the ground and different every time',()=>{
 const seen=new Set()
 each((g,t,len)=>{let sum='';for(let d=0;d<=len;d+=.5){const x=g.lane(d);assert.ok(Math.abs(x)<=g.reach);if(Math.abs(d-len/2)>6)assert.equal(crackAt(g,x,d,.25),null,t+' crack on the route at '+d);if(d%8===0)sum+=x.toFixed(1)}
  assert.ok(Math.abs(g.lane(0))+Math.abs(g.lane(len))<1e-9);if(t==='bowl')seen.add(sum)})
 assert.ok(seen.size>50)
})
test('finds lie on open ground, clear of crevasses',()=>each((g,t,len)=>{for(const f of g.finds){assert.ok(f.d>0&&f.d<len);assert.ok(Math.abs(f.x)<open[t]);assert.equal(crackAt(g,f.x,f.d,.1),null)}}))
test('walks where the view points, in both directions',()=>{
 const g={open:true,reach:9},o={dt:1,speed:1,forward:1,lateral:0}
 const near=(a,b)=>{assert.ok(Math.abs(a.d-b[0])<1e-9&&Math.abs(a.x-b[1])<1e-9,JSON.stringify(a))}
 near(step({d:10,x:0,dir:1},'bowl',90,g,{...o,yaw:0}),[11,0]);near(step({d:10,x:0,dir:1},'bowl',90,g,{...o,yaw:Math.PI/2}),[10,-1])
 near(step({d:10,x:0,dir:-1},'bowl',90,g,{...o,yaw:0}),[9,0]);near(step({d:10,x:0,dir:-1},'bowl',90,g,{...o,yaw:Math.PI/2}),[10,1])
 near(step({d:10,x:0,dir:1},'bowl',90,g,{...o,yaw:Math.PI}),[9,0])
})
test('leaving the route costs time and strength',()=>{
 const run=side=>{const s=start(5,3);while(seg(s)[6]!=='bowl'){s.i++}s.d=20;s.x=field(s).lane(20)+side*0;const g=field(s),a=s.stamina,d=s.d
  for(let i=0;i<60;i++){s.x=g.lane(s.d)+side;tick(s,.1,1,0)}return [s.d-d,a-s.stamina]}
 const on=run(0),off=run(5);assert.ok(off[0]<on[0]*.75);assert.ok(off[1]>on[1]*1.6)
})
test('a hidden crevasse catches the careless, probing reveals it',()=>{
 let fell=0,found=0
 for(let seed=1;seed<30;seed++){const s=start(seed,3);while(seg(s)[6]!=='bowl')s.i++;const g=field(s),c=g.cracks[2];s.x=c.x+c.s*1.2;s.d=c.d-2.2
  if(probe(s,0))found++;const q=start(seed,3);q.i=s.i;q.x=s.x;q.d=s.d;for(let i=0;i<50;i++){const e=tick(q,.1,1,0);if(e?.id==='crevasse'){fell++;break}}}
 assert.ok(found>24,'found '+found);assert.ok(fell>24,'fell '+fell)
})
test('the wide crevasse is only crossed on the ladder',()=>{
 const s=start(9,2);s.i=1;s.d=30;s.x=4;let edge=0;for(let i=0;i<200;i++)if(tick(s,.1,1,0)==='edge')edge++
 assert.ok(edge>0&&s.d<seg(s)[5]/2-6);assert.ok(!onSpan(s))
})
test('things off the route can be picked up once',()=>{
 const s=start(3,2),f=field(s).finds.find(f=>f.kind==='cache');s.x=f.x;s.d=f.d;const n=s.bag.reduce((a,b)=>a+b);assert.equal(nearFind(s),f);take(s,f);assert.ok(s.bag.reduce((a,b)=>a+b)>n);assert.equal(nearFind(s),null)
})
test('steering follows the flags',()=>{for(const dir of [1,-1]){const s=start(21,3);while(seg(s)[6]!=='bowl')s.i++;s.dir=dir;s.d=dir>0?1:seg(s)[5]-1;let worst=0
 for(let i=0;i<900&&s.d>.5&&s.d<seg(s)[5]-.5;i++){const e=tick(s,.1,1,0,false,steer(s));if(e?.id&&e.d)s.passed[s.i+'/'+s.dir+'/'+e.d]=true;worst=Math.max(worst,Math.abs(s.x-field(s).lane(s.d)))}
 assert.ok(worst<.9,'strayed '+worst)}})

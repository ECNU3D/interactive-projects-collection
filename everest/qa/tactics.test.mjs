import test from 'node:test'
import assert from 'node:assert/strict'
import * as C from '../src/campaign.js'
import * as X from '../src/tactics.js'
import {presets} from '../src/gear.js'
import {approach,push,unload,bottlesFor} from '../src/ascent.js'
import {routes,tick,pass,feature,key} from '../src/expedition.js'
import {terrain} from '../src/roam.js'

const fresh=(seed=5,side='S',plan='std')=>C.begin({side,...presets[plan]},seed)
test('every team has a summit day after the ropes and the crowd follows them',()=>{
 let busy=0,quiet=0,n=0
 for(let i=0;i<80;i++)for(const side of ['S','N']){
  const c=fresh(i,side),d=X.teamDay(c,'firm');for(const t of X.teams)assert.ok(X.teamDay(c,t.id)>=c.sky.ropes)
  busy+=C.crowd(c,d);const free=[];for(let k=c.sky.ropes;k<C.SEASON[side];k++)if(!X.goingOn(c,k).length)free.push(k);if(free.length){quiet+=C.crowd(c,free[0]);n++}
 }
 assert.ok(busy/160>quiet/n+.3,'busy '+(busy/160).toFixed(2)+' quiet '+(quiet/n).toFixed(2))
})
test('a team can be asked to wait once, which costs a Sherpa a day of strength',()=>{
 const c=fresh(9),d=X.teamDay(c,'firm'),before=C.crowd(c,d);assert.equal(X.postponeStop(c,'firm'),'')
 const who=X.postpone(c,'firm');assert.equal(X.teamDay(c,'firm'),d+1);assert.equal(X.tired(c,who),35);assert.ok(C.crowd(c,d)<before);assert.ok(X.postponeStop(c,'firm'))
 c.day=d+3;C.settle(c);assert.ok(c.heard.firm>0);assert.equal(c.log.filter(l=>l[1].startsWith('云杉')).length,1)
})
test('Sherpas get tired from work, carry less then, and recover by resting',()=>{
 const c=fresh(21),cap=C.capacity(c),id=c.crew[0],calm=()=>{for(const d of c.sky.days)Object.assign(d,{wind:20,snow:0})};calm()
 X.setJob(c,id,'haul');C.night(c);assert.ok(c.haulKg>0&&c.hauled===2);assert.ok(X.tired(c,id)>=28);assert.ok(C.capacity(c)<cap)
 for(let i=0;i<5;i++)C.night(c);assert.ok(X.tired(c,id)<=100)
 X.setJob(c,id,'rest');for(let i=0;i<4;i++)C.night(c);assert.equal(X.tired(c,id),0)
})
test('rope work brings the summit rope forward, by two days at most',()=>{
 const c=fresh(33),was=c.sky.ropes,day=X.teamDay(c,'light');for(const d of c.sky.days)Object.assign(d,{wind:20,snow:0})
 for(let i=0;i<9;i++){for(const id of c.crew){X.setJob(c,id,'rope')}C.night(c);c.day=1}
 assert.ok(c.sky.ropes<was&&c.sky.ropes>=was-2,was+' '+c.sky.ropes);assert.equal(X.teamDay(c,'light'),day)
})
test('scouting shows every crevasse of the next leg',()=>{
 const c=fresh(12);c.scouted[2]=true;const s=approach(c,2)
 for(const i of [0,1]){const r=routes.S[i];for(const k of terrain(s.seed,'S',i,r[6],r[5]).cracks)assert.equal(s.passed['crack'+i+'/'+k.k],'seen')}
})
test('departure: cold and quiet before dawn, restless ice at noon, late arrival',()=>{
 const c=fresh(4),early=approach(structuredClone(c),2,3),late=approach(structuredClone(c),2,9);assert.ok(early.stamina<late.stamina)
 assert.ok(X.thaw({clock:4*60})<X.thaw({clock:8*60})&&X.thaw({clock:8*60})<X.thaw({clock:13*60}));assert.equal(X.arrival({clock:14*60}),1);assert.equal(X.arrival({clock:19*60}),2)
})
test('encounters vary, stay clear of the fixed ones and every choice works',()=>{
 const seen=new Set()
 for(let i=0;i<120;i++)for(const side of ['S','N']){
  const c=fresh(i,side);c.day=8;c.camp=[0,2,3,4,1][i%5];if(side==='S'&&c.camp===1)c.camp=2;const s=approach(c,C.next(c))
  for(const h of s.hap){seen.add(h.id);assert.ok(h.d>5&&h.d<routes[side][h.i][5]-5);s.i=h.i;assert.ok(feature(s).some(f=>f[1]===h.id))}
 }
 assert.ok(seen.size>=6,[...seen].join())
 for(const id in X.haps)for(const u of [.1,.6,.9])for(const n of [0,1,2]){
  const c=fresh(2),s=push(Object.assign(c,{camp:5,pack:C.suggest(c)}),{hour:23,flow:2,bottles:4,going:[...c.crew],turn:13});s.to=6;s.bag[3]=2
  const o=X.haps[id].opts(s,c,u)[n];if(!o||o[2])continue;const text=o[1](m=>pass(s,m));assert.equal(typeof text,'string',id+n);for(const v of [s.stamina,s.warm,s.clock,s.load,...s.bag])assert.ok(Number.isFinite(v),id+n);assert.ok(s.bag.every(v=>v>=0),id+n)
 }
})
test('a stored bottle is lighter on the way up and comes back on the way down',()=>{
 const c=fresh(2);c.camp=5;c.pack=C.suggest(c);const s=push(c,{hour:23,flow:2,bottles:bottlesFor(c,c.crew),going:[...c.crew],turn:13}),n=s.bag[0],kg=s.load
 assert.ok(n>=2);X.haps.stash.opts(s,c,0)[0][1](()=>{});assert.equal(s.bag[0],n-1);assert.ok(s.load<kg);s.i=6;s.dir=-1;assert.ok(feature(s).some(f=>f[1]==='fetch'));X.haps.fetch.opts(s,c,0)[0][1](()=>{});assert.equal(s.bag[0],n)
})
test('a cold body gets frostbite, which stays with the climber',()=>{
 const c=fresh(2),s=approach(c,2);let bites=0;for(let i=0;i<3000&&bites<2;i++){s.warm=15;if(tick(s,.1,0,0)==='frost')bites++}
 assert.equal(bites,2);unload(c,s);assert.equal(c.frost,2);const cold=approach(c,2).mod.cold;c.frost=0;assert.ok(cold>approach(c,2).mod.cold)
})
test('things found on the way end up in the stores',()=>{const c=fresh(2);c.pack=C.suggest(c);const s=approach(c,2),n=c.pack.gel;s.bag[2]+=2;unload(c,s);assert.equal(c.pack.gel,n+2);unload(c,s);assert.equal(c.pack.gel,n+2)})
test('readiness names what is missing',()=>{const c=fresh(2),r=X.readiness(c);assert.ok(r.length>=6&&r.some(x=>!x[1]));for(const [n,,t] of r)assert.ok(n&&t&&!/undefined|NaN/.test(t))})

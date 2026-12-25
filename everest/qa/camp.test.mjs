import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as M from '../src/meal.js'
import * as G from '../src/goats.js'
import * as C from '../src/campaign.js'
import {presets} from '../src/gear.js'
import {script} from '../src/lines.js'
const eat=(kind,o,wait)=>{const m=M.sit(kind,o);let luck=0;for(let i=0;i<4000&&!m.over;i++){M.tick(m,.05);if(!m.chew&&(!wait||m.breath>72))M.bite(m,(luck=(luck*7+3)%11)/11)}return m}
test('a patient eater finishes at base camp, a hasty one chokes and stops early',()=>{
 for(const k in M.dishes){const slow=eat(k,{alt:5300},true),fast=eat(k,{alt:5300},false);assert.ok(M.share(slow)>=.8,k+' '+M.share(slow));assert.ok(M.share(fast)<M.share(slow)&&fast.choked>0,k)}
 assert.ok(M.share(eat('dal',{alt:7900},true))<M.share(eat('dal',{alt:5300},true)))
})
test('food gets cold, tea and sauce are limited',()=>{
 const m=M.sit('noodle');for(let i=0;i<3000;i++)M.tick(m,.05);assert.equal(m.heat,0)
 m.breath=20;m.appetite=50;assert.ok(M.tea(m));assert.ok(!M.tea(m));m.chew=0;assert.ok(M.tea(m));m.chew=0;assert.ok(!M.tea(m));assert.ok(M.sauce(m)&&M.sauce(m)&&!M.sauce(m));assert.ok(m.breath>60&&m.appetite>80)
})
test('goats and tigers: legal moves, captures and both endings',()=>{
 let g=G.start();assert.equal(G.moves(g).length,21)
 g=G.play(g,[-1,6]);assert.ok(G.tigerMoves(g).some(m=>m[0]===0&&m[1]===12&&m[2]===6));g=G.play(g,[0,12,6]);assert.equal(g.eaten,1);assert.equal(g.at[6],0);assert.equal(g.hand,19)
 assert.equal(G.winner({...G.start(),eaten:G.LOST}),'tiger')
 const at=Array(25).fill(1);for(const p of [0,4,20,24])at[p]=2;assert.equal(G.winner({at,hand:0,eaten:0,turn:2}),'goat')
 let seed=5;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
 for(let k=0;k<4;k++){let q=G.start(),n=0;while(!G.winner(q)&&n++<160){const m=G.pick(q,2,rnd);assert.ok(G.moves(q).some(x=>x.join()===m.join()));q=G.play(q,m);assert.equal(q.at.filter(v=>v===2).length,4);assert.equal(q.at.filter(v=>v===1).length+q.hand+q.eaten,20)}}
})
test('a meal and the small games count once a day and take no time',()=>{
 const c=C.begin({side:'S',...presets.std},3);c.stam=50;c.morale=50;const food=c.base.food
 C.dine(c,M.dishes.dal,1);assert.ok(c.stam>=61&&c.morale>=55&&c.base.food<food&&c.slot===0);const stam=c.stam;C.dine(c,M.dishes.dal,1);assert.equal(c.stam,stam)
 const m=c.morale;assert.ok(C.fun(c,'goat',8));assert.equal(c.morale,m+8);assert.ok(!C.fun(c,'goat',8));assert.equal(c.morale,m+8)
 C.night(c);assert.ok(!c.done.meal&&C.fun(c,'goat',8))
})
test('every line has its recording and every recording its line',()=>{
 const ids=script().map(l=>l.id),files=fs.readdirSync('assets/voice').filter(f=>f.endsWith('.mp3')).map(f=>f.slice(0,-4))
 assert.equal(new Set(ids).size,ids.length);assert.deepEqual([...files].sort(),[...ids].sort());for(const f of files)assert.ok(fs.statSync('assets/voice/'+f+'.mp3').size>4000,f)
})

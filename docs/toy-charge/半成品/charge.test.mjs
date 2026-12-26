import test from 'node:test';import assert from 'node:assert/strict'
import {createCharge,chargeCopy} from './charge.js'
const sdk=(result,o={})=>{const s={n:0,paid:[],async getChargeUnlock(a){s.n++;s.arg=a;const r=typeof result==='function'?result():result;if(r instanceof Error)throw r;return r},async openChargePanel(a){s.paid.push(a)},onChargeUnlockChange(f){s.fire=f;return()=>{}},...o};return s}
const make=s=>createCharge(async n=>s&&typeof s[n]==='function'?s:null)
const ok=u=>({status:'ok',data:{unlocked:u}})
test('已充电',async()=>{const s=sdk(ok(true)),c=make(s);assert.equal(await c.check(),'open');assert(c.unlocked);assert.equal(c.pay(),false);await c.check();assert.equal(s.n,1);assert.deepEqual(s.arg,{minPrice:600})})
test('没充电，付款后自动解锁',async()=>{const s=sdk(ok(false)),c=make(s),seen=[];c.onChange(x=>seen.push(x));await c.check();assert.equal(c.pay(),true);assert.deepEqual(s.paid,[{minPrice:600}]);assert(!c.unlocked);s.fire(ok(true));assert(c.unlocked);assert.deepEqual(seen,['checking','locked','open'])})
test('没查成时不放行也不催付款',async()=>{for(const [r,e] of [[{status:'unavailable'},'retry'],[{status:'denied'},'retry'],[{status:'unauthorized'},'login'],[{status:'unsupported'},'off'],[Object.assign(Error(),{type:'http_error',code:307044}),'retry'],[undefined,'retry'],[{status:'ok'},'locked']]){const s=sdk(r),c=make(s);assert.equal(await c.check(),e);assert(!c.unlocked);if(e!=='locked'){assert.equal(c.pay(),false);assert.notEqual(chargeCopy(e).action,'pay')}}})
test('解锁后网络抖动不会重新锁上，档位失效会',async()=>{const s=sdk(ok(true)),c=make(s);await c.check();s.fire({status:'unavailable'});assert(c.unlocked);s.fire(ok(false));assert(!c.unlocked)})
test('没有 SDK',async()=>{const c=make(null);assert.equal(await c.check(),'off')})
test('同时查询只发一次',async()=>{const s=sdk(ok(false)),c=make(s);await Promise.all([c.check(),c.check(),c.check()]);assert.equal(s.n,1)})

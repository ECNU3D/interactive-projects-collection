import test from 'node:test'
import assert from 'node:assert/strict'
import {pieces,join,pack,unpack} from '../src/toy.js'
test('an expedition survives being cut into cloud values of at most 1024 bytes',()=>{
 const run={c:{side:'S',day:12,log:Array.from({length:90},(_,i)=>'第 '+i+' 天，风速 '+(i*7919%83)+' 公里/小时')},s:{i:3,d:22.25}}
 assert.deepEqual(unpack(pack(run)),run)
 const all=pieces(run,1234);assert.ok(Object.keys(all).length>1)
 for(const [k,v] of Object.entries(all)){assert.match(k,/^(?!__)[\w-]{1,128}$/);assert.ok(Buffer.byteLength(v)<=1024)}
 assert.deepEqual(join({...all,run99:'old'}),{at:1234,value:run})
})
test('a finished, damaged or foreign cloud copy is never taken for an expedition',()=>{
 assert.deepEqual(join(pieces(null,5)),{at:5,value:null})
 const all=pieces({c:{side:'N',x:'y'.repeat(9)}},5);all.run0=all.run0.slice(4);assert.equal(join(all),null)
 assert.equal(join({}),null);assert.equal(join({head:'{"v":9}'}),null)
})

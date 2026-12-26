// Runs qa/solo-many.mjs in several processes at once and prints one table.
//   node qa/solo-table.mjs [seasons] [processes] [name of one way]
import {spawn} from 'node:child_process'
const n=process.argv[2]||300,parts=+process.argv[3]||6,all={}
await Promise.all(Array.from({length:parts},(_,i)=>new Promise((ok,no)=>{let out='';const c=spawn(process.execPath,['qa/solo-many.mjs',n,(i+1)+'/'+parts,...process.argv.slice(4,5)],{stdio:['ignore','pipe','inherit']});c.stdout.on('data',d=>out+=d);c.on('close',e=>{if(e)return no(Error('part '+i));for(const l of out.trim().split('\n')){const [k,r]=JSON.parse(l);(all[k]??=[]).push(...r)}ok()})})))
for(const [k,r] of Object.entries(all)){
 const went=r.filter(x=>x[0]!=='wait'),pc=f=>(100*went.filter(f).length/(went.length||1)).toFixed(0).padStart(3)+'%',avg=(i,l=went)=>(l.reduce((t,x)=>t+x[i],0)/(l.length||1)),why={};went.filter(x=>x[0]==='dead').forEach(x=>why[x[1]]=(why[x[1]]||0)+1)
 console.log(k.padEnd(14,'　'),'返回'+pc(x=>x[0]==='win'),'折返'+pc(x=>x[0]==='home'),'遇难'+pc(x=>x[0]==='dead'),'登顶'+pc(x=>x[5]),'出发'+went.length+'/'+r.length,'异常'+went.filter(x=>x[0]==='stuck'||x[0]==='?').length,'滑倒'+avg(3).toFixed(1),'走'+(avg(2,went.filter(x=>x[0]==='win'))/60).toFixed(0)+'分',JSON.stringify(why).replace(/"/g,''))
}

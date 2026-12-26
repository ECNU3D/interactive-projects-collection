// Search opening positions for a rally that fits the narration: transform at
// 3.1 s, first super hit about 5.2 s, point scored about 7 s.
const {open}=require('./stage.cjs');const fs=require('fs');
const extra=fs.readFileSync(__dirname+'/play.cjs','utf8').match(/const extra=`([\s\S]*?)`;/)[1];
(async()=>{const {page,browser}=await open({extra:extra+';window.hush=()=>{renderer.render=()=>{}}',width:320,height:180});try{
  await page.evaluate(()=>hush());
  let seed=+process.argv[2]||1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const t0=Date.now(),found=[];let tries=0;
  while(Date.now()-t0<40000){
    const at=[[rnd()*8-4,-4-rnd()*7],[rnd()*20-10,-8-rnd()*8],[rnd()*8-4,-7-rnd()*8],[rnd()*22-11,-14-rnd()*9]].map(a=>a.map(v=>+v.toFixed(2)));
    const own=[-1,0,2][Math.floor(rnd()*3)];tries++;
    const r=await page.evaluate(([at,own])=>{game60.street();game60.matchStart(at,own);let hits=[],last=null;
      for(let n=0;n<500;n++){const s=game60.matchTick(n);if(s.frozen&&!last?.frozen)hits.push(n);if(s.hold>0)return {n,score:s.score,hits};last=s}return null},[at,own]);
    if(r&&r.score==='1-0'&&r.n>390&&r.n<465&&r.hits.some(h=>h>285&&h<350))found.push([JSON.stringify(at),own,r.n,r.hits.join(',')].join(' '));
  }
  console.log(tries,'tries\n'+found.slice(0,12).join('\n'));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});

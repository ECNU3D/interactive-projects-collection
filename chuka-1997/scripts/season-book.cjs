// Compile only the offline story, cast and cookbook fields used by the game.
const fs=require('node:fs');
process.chdir(__dirname+'/..');
global.window=global; global.Arcs=[];
require('../data/first.js');require('../data/last.js');require('../图库/人物重绘审核/cast.js');
for(const a of 'abc') require('../season/arc-'+a+'.js');
const m=require('../图库/游戏素材/manifest.json');
const chapters=[[1,2,'菊下楼'],[3,5,'阳泉酒家'],[6,8,'广州饺子大赛'],[9,14,'特级厨师考试'],[15,20,'修行之旅'],[21,23,'烧卖对决'],[24,27,'异人馆'],[28,33,'神前对决与永灵刀'],[34,39,'楼麟舰 · 汤与点心'],[40,45,'楼麟舰 · 蟹与豆腐'],[46,49,'九华山与迷宫'],[50,52,'北京御前对决']].map(([a,b,name],i)=>({id:i+1,a,b,name}));
const specials=[2,8,17,19,23,31,38,43,48,52];
const cast=Object.fromEntries(CAST_SHEETS.map(({id,name,role,episodes,alias})=>[name,{id,name,role,episodes,alias,src:'media/C'+id+'.webp'}]));
const assets=Object.fromEntries(Object.values(m.assets).map(({id,label,kind})=>[id,{label,kind,src:'media/'+id+'.webp'}]));
const recipes=m.recipes,tools=m.utensils;
for(const r of Object.values(recipes))assets[r.id]={...assets[r.result],label:r.name};
const episodes=[...EP1,...EP2].map(({n,title,summary,people})=>{
 const chapter=chapters.find(c=>c.a<=n&&n<=c.b).id,items=m.episodes.find(e=>e.n===n).items;
 const e=Arcs.find(e=>e.n===n);
 if(n!==1){
  if(!e||!e.task||!e.rule||!e.game||e.choices.length!==2)throw Error(n);
  for(const [s] of [...e.before,...e.choices.flatMap(x=>x.lines),...e.mid,...e.after])if(!cast[s]&&s!=='旁白')throw Error('cast '+s);
 }
 return {n,title,summary,people,chapter,items,film:specials.includes(n)?14+specials.indexOf(n):null}
});
const book={chapters,episodes,cast,assets,recipes,tools,specials};
if(episodes.length!==52||Arcs.length!==51||episodes.some((x,i)=>x.n!==i+1))throw Error('episode order');
for(const x of Object.values({...assets,...cast})) if(!fs.existsSync('season/'+x.src))throw Error(x.src);
for(const r of Object.values(recipes))if(!r.episodes.some(n=>episodes[n-1].items.includes(r.id)))throw Error(r.id);
fs.writeFileSync('season/book.js','window.Book='+JSON.stringify(book)+';\n');
console.log('52 episodes,',Object.keys(cast).length,'portraits,',Object.keys(recipes).length,'recipes,',Object.keys(tools).length,'utensils');

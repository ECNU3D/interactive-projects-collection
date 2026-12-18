// 编号是原图库、审核意见与旧链接的永久键。同集按剧情关系排，不推断镜头先后。
window.sheetStory = (() => {
 'use strict';
 const arcs = [
   [1,2,'菊下楼','麻婆豆腐'],
   [3,5,'初到阳泉酒家','青江菜'],
   [6,8,'广州饺子大赛','饺子兄弟'],
   [9,14,'特级厨师考试','初试 复试 斗味场 国士无双'],
   [15,15,'桂林酸梅炒饭','菜根馆'],
   [16,17,'神秘锅巴','曲青村 曲青菜馆 锅巴料理'],
   [18,18,'翡翠馆红粥','七色彩虹粥'],
   [19,19,'星汉村银河面','千鹤桥'],
   [20,20,'鸡窝镇乌骨鸡','黑鸡 黑羽馆'],
   [21,23,'烧卖对决','大宇宙烧卖'],
   [24,27,'异人馆','面具厨师 龙虾三争霸'],
   [28,33,'永灵刀之争','神前对决 大仙寺 野外料理'],
   [34,34,'上海风云','楼麟舰 宣战'],
   [35,38,'楼麟舰 · 汤与点心','宴席 评审 汤赛 包子'],
   [39,45,'楼麟舰 · 蟹与豆腐','七星刀 熊猫豆腐 长江'],
   [46,46,'黄山面案','面的大风暴'],
   [47,49,'九华山与迷宫','魔圣铜器 彗星炒饭'],
   [50,52,'北京御前决战','最终决战 紫禁城 御前对决 满汉全席']
 ].map(([start,end,name,keywords])=>({start,end,name,keywords,range:start===end?String(start):start+'–'+end}));
 const arcOf=n=>arcs.find(g=>g.start<=n&&n<=g.end);
 const format=nums=>{
   const ranges=[];
   for(const n of nums){
     const last=ranges.at(-1);
     if(last&&n===last[1]+1)last[1]=n;
     else ranges.push([n,n]);
   }
   return ranges.map(([a,b])=>a===b?String(a):a+'–'+b).join('、');
 };
 // episodes 含剧情关联。只在展示出场记录时扣除单纯提及，保留同一角色的回忆和化名。
 const mentions={20:[9],38:[24]};
 const annotations={
   10:'回忆出场',13:'第 34、37 集以神秘男子身份出现',14:'第 24 集以面具厨师身份登场，第 28–29 集为回顾',
   20:'第 9 集提及推荐一事',31:'第 16 集回忆画面，第 17 集有台词',
   38:'第 24 集提及，第 26 集回忆出场',39:'回忆',48:'第 4 集回忆出场',49:'回忆',
   62:'回忆',70:'第 28 集遇袭线索，第 33 集揭晓身份',
   74:'第 34 集按剧情归入，配音署名见第 48、49 集',
   79:'第 36 集起有配音记录',80:'第 38 集起有配音记录'
 };
 const sameEpisode=[
   1,11,10,47,13,12, 2,7,8,9,48,49, 19,45,50,53,20,54,
   6,26,28,24,55,27,25, 3,29,30, 21,32,31, 23,60,61,33,
   22,34,35,36, 37,62,63, 4, 14,69,38, 5,70,71,72,94,
   74,75,15, 17,16,76,77,78,79,80, 81,39,40, 82,86, 18,88, 41,42,43,44
 ];
 const rank=new Map(sameEpisode.map((id,i)=>[id,i]));
 for(const a of window.CAST_SHEETS){
   a.appearances=a.episodes.filter(n=>!mentions[+a.id]?.includes(n));
   a.debut=a.appearances[0];
   a.arc=arcOf(a.debut);
   a.appearanceNote=annotations[+a.id]||'';
 }
 const compare=(a,b)=>a.debut-b.debut||rank.get(+a.id)-rank.get(+b.id);
 window.CAST_SHEETS.sort(compare);
 const inArc=(a,g)=>a.appearances.some(n=>n>=g.start&&n<=g.end);
 function episodeNumber(query){
   const m=query.replace(/\s/g,'').match(/^(?:(?:第|ep)(\d{1,2})(?:集|话)?|(\d{1,2})(?:集|话))$/i);
   return m?Number(m[1]||m[2]):null;
 }
 function matches(a,query){
   const t=query.toLowerCase().trim().replace(/\s/g,'').replaceAll('昂星','昴星');
   if(!t)return true;
   const ep=episodeNumber(t);
   if(ep!==null)return a.appearances.includes(ep);
   if(/^#?\d+$/.test(t))return +a.id===Number(t.replace('#',''));
   return [a.name,a.role,a.alias,a.arc.name,a.arc.keywords].join(' ').toLowerCase().includes(t);
 }
 return {arcs,format,arcOf,inArc,matches,episodeNumber};
})();

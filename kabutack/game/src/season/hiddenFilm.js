// The album numbers for these locations start at 5. Never reorder after release.
// Anchors are on scenery, outside the active controls in every round.
export const episodeFilm=[
  {no:3,name:'咖喱余香',clue:'美味轩的咖喱咕嘟响，看看锅底下压着什么。',x:806,y:429},
  {no:7,name:'神社回音',clue:'铜钱叮当响，赛钱箱右边的红柱上多了一道亮光。',x:800,y:182},
  {no:20,name:'并肩一击',clue:'和蜘蛛侦探合力破板时，左边的球场灯格外亮。',x:64,y:114},
  {no:24,name:'码头来信',clue:'金龟次郎钓大鱼，脚下码头的木板上有件失物。',x:178,y:303},
  {no:28,name:'鲨齿检修',clue:'修理七颗鲨鱼牙时，看右上方的检修灯下。',x:761,y:62},
  {no:36,name:'月光和弦',clue:'钢琴响起，五线谱右上方的月亮里藏着一颗星。',x:765,y:76},
  {no:48,name:'节分巡逻',clue:'撒豆围红鬼，女警机器人右侧的树丛里闪着蓝光。',x:900,y:285},
  {no:51,name:'冰上留影',clue:'冰舞画出的星轨之外，左下角的冰面闪着蓝光。',x:91,y:451}
];

export function drawFilm(g,film,t){
  const {ctx,box,star,disc}=g;
  const phase=(t+film.no*.47)%4.7;
  const shine=phase<.85?Math.sin(phase*Math.PI/.85)**2:0;
  ctx.save();
  ctx.translate(film.x,film.y);
  ctx.rotate((film.no%2?1:-1)*.11);
  ctx.shadowColor='#6df7ff';
  ctx.shadowBlur=7+shine*14;
  box(-24,-20,48,42,'#08274b',7,'#8af7ff',2);
  ctx.shadowBlur=0;
  box(-21,-17,42,35,'#14a2be',4);
  box(-13,-16,26,32,'#114d86',4,'#55eaff',2);
  for(const x of [-20,15])for(let y=-14;y<=10;y+=8)box(x,y,5,5,'#092a4a',1);
  star(0,0,12,'#ffe069');
  box(-17,-20,20,3,'#ffe488',1.5);
  if(shine>0){
    ctx.globalAlpha*=shine;
    disc(18,-16,9,'#fff8b755');
    star(18,-16,12,'#fff8c1');
    disc(-17,13,3,'#fffef8');
  }
  ctx.restore();
}

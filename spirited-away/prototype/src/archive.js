// Chapter seals are stamped at the end of a chapter. A chapter selection is
// never a completion event. Keep this ledger independent of the story cursor.
const slot='kohaku.collection.7'
export const sets=['风穿过隧道','华灯初上','海上的晚霞']
export const relics=[
 ['bell','红绳铜铃','passage','林间隧道',2.41,4.33,'还没进隧道，就有人轻轻摇了一下铃。','从车头面向隧道，走过石像，在右手边的灌木旁找。','我用手指按住铃舌，隧道那头却又响了一声。'],
 ['clover','四叶草','passage','林间隧道',-3.71,-13.95,'走到石墙尽头，找一片晒得到太阳的草地。','穿过隧道走出另一端，沿草地往左走到林边。','第四片叶子只有半片那么大。夹进书里，它就不会被风吹走了。'],
 ['shell','潮声珠贝','bank','河床',3.02,52.1,'水退下去以后，有人把海落在了这里。','在浅滩，从隧道这头往街上走，走到河床一半时靠右。涨水时在漫游按 R。','把它贴在耳边，听见远远的车轮声。一节车厢，又一节车厢。','dry'],
 ['fish','玻璃金鱼','market','饮食街',-3.12,14.3,'日头斜了，风才会吹动鱼尾巴上的纸。','黄昏或夜晚，从饮食街沿左边摊位走向红桥，过了爸爸妈妈的座位再找。漫游按 T 换天色。','风从空空的街上跑过去。小鱼晃了晃，像是忽然游了起来。','dusk'],
 ['lantern','小纸灯','bridge','红桥',-2.31,-13.28,'夜客走过，留了一点红光。','夜晚面向油屋，沿左侧桥栏走过桥顶。剧情屏息时请先过桥，或在漫游按 T 切到夜晚。','灯罩里面画着一道小小的桥。桥上有个女孩，正踮着脚往前走。','night'],
 ['coal','星糖布袋','boiler','锅炉房',-4.94,3.96,'袋口露出几颗星。它们躲得离炉火很远。','站在入口面向锅炉爷爷，不用往前走，沿左手边的墙根找。','袋底破了一个洞。难怪一路上都有小小的脚印跟着我。'],
 ['tag','青边药牌','hall','大浴场',7.15,5.62,'药草的香味飘到了浴场门口。','从浴场正门望向里侧，贴着右手边的墙，回头看看门边的角落。','牌子已经凉了，木纹里还留着一点苦苦的味道。'],
 ['key','铜钥匙','office','汤婆婆的书房',-4.17,-3.52,'书页翻动的地方，金色的齿尖露了出来。','面向办公桌，绕到桌子左侧，沿着书柜往里走。','没有一扇门等着我去开。也许开过门的钥匙，也想歇一会儿。'],
 ['comb','金梅漆梳','office','汤婆婆的书房',-5.49,3.97,'来时急着见她，没顾上回头看。','从书房入口面向办公桌，向左走，靠窗那侧的墙边有微光。','梳齿间卡了一根银色的头发。我把它拈下来，让风带走了。'],
 ['leaf','晚枫','marsh','沼底',3.65,8.45,'木栅栏外，秋天比我早到一步。','从车站往小屋走，还没穿过花园门时就向右转，沿栅栏找。','叶脉像一张小地图。沿着最细的那条路走，会不会也能回家？'],
 ['spool','紫线轴','marsh','沼底',-3.8,-6.26,'织完发绳，还剩下一截线。','走进钱婆婆的小屋，过了门槛往左边靠墙的地方找。','线轴在桌脚打了两个转，停在我的鞋尖。那根线的另一头还暖着。'],
 ['shoe','遗落的小鞋','pen','最后的考验',-6.83,5.35,'等我叫出那条河的名字，它就回到了岸上。','面向三道猪栏，往左侧墙边走，留意靠入口的一角。','这只鞋真小。原来那时的我，一只手就能让人牵着走。']
].map(([id,name,place,where,x,z,riddle,clue,line,condition],i)=>({id,name,place,where,x,z,riddle,clue,line,condition,i,set:i>>2,area:['bank','market','bridge'].includes(place)?'town':place}))
const milestones=['flood','down','pull','depart','train','sky','remember','car']
export const awards=[
 ['gate','门的另一边','第一章 · 亲眼看见河水涨起'],
 ['bridge','油屋新人','第二章 · 签下契约，领到工作'],
 ['spring','河流又清了','第三章 · 帮河神洗去淤泥'],
 ['seal','苦丸的两半','第四章 · 带着印章离开油屋'],
 ['rail','第六站','第五章 · 乘电车抵达沼底'],
 ['teapot','炉边的约定','第六章 · 从钱婆婆家出发'],
 ['moon','想起你的名字','第七章 · 找回河流的名字'],
 ['ribbon','再见了，千','第八章 · 和爸爸妈妈一起离开'],
 ['clover','记性真好','第一章 · 第一次提交就排对座次'],
 ['lantern','一口气','第二章 · 不失误地避开三队夜客'],
 ['tag','一鼓作气','第三章 · 不放慢节奏，连续三次拉准绳子'],
 ['fish','风往哪儿吹','第四章 · 手动控风穿过两个竹环'],
 ['shell','窗里窗外','第五章 · 电车行驶时切换一次内外视角'],
 ['spool','一线到底','第六章 · 不错编、不拆线，编好发绳'],
 ['leaf','御风而行','第七章 · 一趟飞行拾到至少两片顺风羽'],
 ['shoe','一直向前','第八章 · 在一次穿行中走出隧道，途中不被送回'],
 ['bell','拾起微光','找到第一件隐藏藏物'],
 ['comb','林间来信','集齐第一组藏物，收到「风穿过隧道」'],
 ['coal','灯火来信','集齐第二组藏物，收到「华灯初上」'],
 ['key','远方来信','集齐第三组藏物，收到「海上的晚霞」'],
 ['book','旧日片影','收齐手记里的六则旅途拾遗'],
 ['camera','沿途有光','拍下海原电铁的三幅窗景'],
 ['star','满载而归','收齐十二件藏物、六则拾遗与三幅窗景'],
 ['stamp','旅途圆满','获得其余全部二十三枚成就']
].map(([id,name,rule],i)=>({id,name,rule,i}))
const finite=t=>Number.isFinite(t)&&t>0
export function archive(progress){
 let stored=true,dirty=false
 const earned={},found={},queue=[]
 function restore(){
  try{
   const old=JSON.parse(localStorage.getItem(slot))
   for(const {id} of awards)if(finite(old?.earned?.[id]))earned[id]=old.earned[id]
   for(const {id} of relics)if(finite(old?.found?.[id]))found[id]=old.found[id]
  }catch{stored=false}
 }
 const count=()=>Object.keys(earned).length,total=()=>Object.keys(found).length
 const pieces=i=>relics.filter(r=>r.set===i&&found[r.id]).length
 const notes=()=>[0,1,2,3,4,5].filter(i=>progress().notes.includes(i)).length
 const photos=()=>['house','egrets','station'].filter(id=>progress().album?.shots?.includes(id)).length
 function grant(i,silent){
  const a=awards[i]
  if(earned[a.id])return
  earned[a.id]=Date.now();dirty=true
  if(!silent)queue.push(a)
 }
 function sync(silent=false){
  if(total())grant(16,silent)
  sets.forEach((_,i)=>{if(pieces(i)===4)grant(17+i,silent)})
  if(notes()===6)grant(20,silent)
  if(photos()===3)grant(21,silent)
  if(total()+notes()+photos()===21)grant(22,silent)
  if(count()===23)grant(23,silent)
  if(!dirty)return
  try{localStorage.setItem(slot,JSON.stringify({earned,found}));dirty=false;stored=true}catch{stored=false}
 }
 function complete(step,detail={}){
  const key=milestones.indexOf(step)
  if(key>=0)grant(key)
  if(step==='stall'&&detail.solved&&detail.attempts===0)grant(8)
  if(step==='sneak'&&detail.cleared===3&&detail.misses===0)grant(9)
  if(step==='pull'&&detail.clean)grant(10)
  if(step==='paper'&&detail.step===3&&detail.manual)grant(11)
  if(step==='view')grant(12)
  if(step==='weave'&&detail.clean)grant(13)
  if(step==='fly'&&detail.plumes>=2)grant(14)
  if(step==='return'&&detail.clean)grant(15)
  sync()
 }
 function take(r){
  if(found[r.id])return
  found[r.id]=Date.now();dirty=true;sync()
 }
 restore()
 // An old end save proves the final chapter. Older saves don't record
 // skips or perfect attempts, so don't invent those.
 if(progress().id==='end')grant(7,true)
 sync(true)
 return {earned,found,count,total,pieces,photos,notes,queue,complete,take,sync,get stored(){return stored}}
}

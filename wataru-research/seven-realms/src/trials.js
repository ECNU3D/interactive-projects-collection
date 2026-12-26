import {file,wallArt} from './files.js'
import * as T from 'three'
// 试炼之间：每层野外一座，进门后是一处封闭的解谜场所。
// 大厅：一幅壁画讲这一层的古代传说。
// 第一段 光之回廊：转动镜面，把光束引到水晶上，打开第一道石门。
// 第二段 滑石之间：石块被推动后会一直滑到撞上东西才停，把两块石头停在两块压板上，打开第二道石门。
// 祭坛：取得试炼之证，攀爬、奔跑和滑翔更省体力，并读到壁画的后半段。
// 滑石关卡由固定种子生成，并用广度优先搜索确认有解、且至少要走四步。
const PI=Math.PI
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
function prng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// 壁画：游戏改编的古代传说，前半在大厅，后半在祭坛
export const MURALS=[
 ['光之狮子与倾斜的山','很久以前，创界山只有一道彩虹。第一界层的岩台总是向心思沉重的一边倾斜，光之狮子便守在山顶，替人们把心里的重量摆平。','壁画最后一格画着一个背剑的少年，他把石台另一边的重量补上，然后在墙角刻下一行字：留给下一个来的人。'],
 ['凤凰与六朵花','炎之凤凰把火种分给树海里的六朵花。花开的时候，火光会顺着树根流遍整片森林，没有人觉得冷。','刻字的少年说，火是借来的，要还回去。他在祭坛旁种下一棵小树，树下压着第二块石板。'],
 ['等了一万年的剑','古代的圣林里，一位救世主折断了自己的剑，把它埋进流沙。他说，剑要等另一个救世主来取。','少年在这里留下的字最多：我叫炎部渡。我不知道你是谁，但我知道你会来。剑我替你守着。'],
 ['月光与冰镜','冰雪王国的夜很长。月之女神把月光分成六面镜子，挂在雪原上，让迷路的人能看见回家的方向。','壁画上的少年背对镜子站着。旁边写着：镜子照出来的未必是真的，站在你身边的人才是。'],
 ['塔顶的第三个答案','机械都市的高塔只给两个答案。冰牙白虎化作一只小小的白猫，在第三根柱子上等着有人看见它。','少年在墙上画了三根柱子，在第三根上画了一颗心。字迹写着：别只走被指好的路。'],
 ['跟着蓝星走','海上的虹之祠被雾遮住，雷之银狼在雾里点起五颗蓝星。看着星星走的人能到岸，回头的人会迷失。','少年的字被海水泡得发白，只剩一句还看得清：别回头，大家都在前面等你。'],
 ['不挥下去的那一剑','最后的壁画上，铠甲里关着无数颗心。拿剑的人站在铠甲前，剑举起来，却一直没有落下。','七座试炼的最后一行字：真正的力气，是知道什么时候收剑。一万年前的救世主写给一万年后的救世主。'],
]
const DIRS={E:[1,0],W:[-1,0],N:[0,1],S:[0,-1]}
// 镜面关卡：路径上的转折点和干扰镜。行 r 越大越往北（远离入口）
const BEAMS=[
 {turns:[[3,0,'N'],[3,2,'W'],[0,2,'N']],decoy:[[1,1],[4,3]]},
 {turns:[[2,0,'N'],[2,3,'E']],decoy:[[4,1],[0,2],[1,3]]},
 {turns:[[4,0,'N'],[4,1,'W'],[1,1,'N'],[1,3,'E']],decoy:[[3,2],[0,3]]},
]
// 镜面类型 A 把 (dx,dr) 变成 (-dr,-dx)，类型 B 变成 (dr,dx)
const reflect=(t,[dx,dr])=>t==='A'?[-dr,-dx]:[dr,dx]
export function traceBeam(mirrors){
 let c=-1,r=0,d=[1,0];const path=[[c,r]]
 for(let i=0;i<40;i++){
  c+=d[0];r+=d[1]
  if(c<0||c>4||r<0||r>3){path.push([c,r]);return {path,exit:c>4?['E',r]:r>3?['N',c]:c<0?['W',r]:['S',c]}}
  path.push([c,r])
  const m=mirrors.find(m=>m.c===c&&m.r===r);if(m)d=reflect(m.t,d)
 }
 return {path,exit:null}
}
export function beamLevel(level){
 const L=BEAMS[(level-1)%3],mirrors=[]
 let c=-1,r=0,d=[1,0]
 for(const [mc,mr,out] of L.turns){
  const o=DIRS[out],t=reflect('A',d)[0]===o[0]&&reflect('A',d)[1]===o[1]?'A':'B'
  mirrors.push({c:mc,r:mr,t:t==='A'?'B':'A',goal:t});d=o;c=mc;r=mr
 }
 const rnd=prng(91+level*17)
 for(const [mc,mr] of L.decoy)mirrors.push({c:mc,r:mr,t:rnd()<.5?'A':'B'})
 const solved=traceBeam(mirrors.map(m=>({...m,t:m.goal||m.t}))).exit
 return {mirrors,receiver:solved}
}
// 滑石关卡：6×6 格，两块石头、两块压板、若干石柱
export function slideLevel(level){
 const rnd=prng(4409+level*313),N=6
 const key=(c,r)=>c+r*N
 const keep=new Set([key(2,0),key(3,0),key(2,5),key(3,5)])
 let best=null
 for(let tries=0;tries<4000;tries++){
  const cells=[...Array(N*N).keys()].filter(k=>!keep.has(k))
  const take=()=>cells.splice(Math.floor(rnd()*cells.length),1)[0]
  const pillars=new Set(Array.from({length:3+Math.floor(rnd()*3)},take))
  const blocks=[take(),take()],plates=[take(),take()]
  const res=solve(pillars,blocks,plates,N)
  if(!res||res.length>10)continue
  const lay={N,pillars:[...pillars],blocks,plates,moves:res}
  if(res.length>=6)return lay
  if(!best||res.length>best.moves.length)best=lay
 }
 if(best)return best
 throw Error('slide level')
}
export function slide(pillars,blocks,i,d,N){
 let c=blocks[i]%N,r=Math.floor(blocks[i]/N)
 const behind=[c-d[0],r-d[1]]
 if(behind[0]<0||behind[0]>=N||behind[1]<0||behind[1]>=N)return null
 const bk=behind[0]+behind[1]*N;if(pillars.has(bk)||blocks.includes(bk))return null
 let moved=false
 for(;;){
  const nc=c+d[0],nr=r+d[1],k=nc+nr*N
  if(nc<0||nc>=N||nr<0||nr>=N||pillars.has(k)||blocks.some((b,j)=>j!==i&&b===k))break
  c=nc;r=nr;moved=true
 }
 return moved?c+r*N:null
}
function solve(pillars,blocks,plates,N){
 const done=b=>plates.every(p=>b.includes(p))
 if(done(blocks))return null
 const seen=new Map(),q=[[blocks,[]]];seen.set(blocks.join(),1)
 while(q.length){
  const [b,path]=q.shift()
  for(let i=0;i<2;i++)for(const [n,d] of Object.entries(DIRS)){
   const to=slide(pillars,b,i,d,N);if(to==null)continue
   const nb=[...b];nb[i]=to;const k=nb.join();if(seen.has(k))continue
   seen.set(k,1);const np=[...path,[i,n]]
   if(done(nb))return np
   q.push([nb,np])
  }
 }
 return null
}
// ---------- 野外入口 ----------
export function trialGate(scene,o){
 const {world,level,data,field,avoid=[]}=o,land=world.land,ground=world.ground
 const rnd=prng(2207+level*977)
 const ok=(x,z,relax)=>{
  const r=Math.hypot(x,z);if(r<90||r>560)return false
  if(land&&(land.townNear(x,z)[0]<(relax?72:88)||land.road(x,z).d<(relax?4:7)))return false
  const y=ground(x,z);if(y<.3)return false
  for(let a=0;a<8;a++){const yy=ground(x+Math.cos(a*PI/4)*6,z+Math.sin(a*PI/4)*6);if(Math.abs(yy-y)>(relax?2.6:1.6)||yy<.2)return false}
  for(const ob of world.obstacles)if(Math.abs(ob.x-x)<ob.r+7&&Math.abs(ob.z-z)<ob.r+7)return false
  for(const q of avoid)if(dist(q,{x,z})<(relax?40:60))return false
  return true
 }
 let spot=null
 for(let k=0;k<2&&!spot;k++)for(let i=0;i<5000&&!spot;i++){const a=rnd()*PI*2,r=100+rnd()*440,x=Math.cos(a)*r,z=Math.sin(a)*r;if(ok(x,z,k))spot={x,z}}
 for(let i=0;i<5000&&!spot;i++){const a=rnd()*PI*2,r=100+rnd()*440,x=Math.cos(a)*r,z=Math.sin(a)*r;if(ground(x,z)>.3&&(!land||land.townNear(x,z)[0]>72))spot={x,z}}
 const y=ground(spot.x,spot.z),a=Math.atan2(-spot.x,-spot.z)
 const g=new T.Group();g.position.set(spot.x,y,spot.z);g.rotation.y=a;scene.add(g)
 const stone=new T.MeshStandardMaterial({color:0x8a8798,flatShading:true}),dark=new T.MeshStandardMaterial({color:0x4b4960,flatShading:true})
 const done=!!data.trials?.[level]
 const crestMat=new T.MeshStandardMaterial({color:done?0xffd36b:0x7fe6ff,emissive:done?0xffb32a:0x2ab4ff,emissiveIntensity:1.3,flatShading:true})
 const add=(geo,m,x,yy,z)=>{const q=new T.Mesh(geo,m);q.position.set(x,yy,z);g.add(q);return q}
 add(new T.CylinderGeometry(4.2,4.6,.5,8),dark,0,.25,0)
 for(const sx of [-1.9,1.9])add(new T.BoxGeometry(.9,4.4,.9),stone,sx,2.6,0)
 add(new T.BoxGeometry(4.9,.8,1.1),stone,0,5.1,0)
 add(new T.BoxGeometry(2.9,3.6,.25),dark,0,2.3,-.2)
 const crest=add(new T.OctahedronGeometry(.55),crestMat,0,6,0)
 const front=new T.Vector3(Math.sin(a)*3.2,0,Math.cos(a)*3.2)
 const entry={x:spot.x+front.x,z:spot.z+front.z,y:ground(spot.x+front.x,spot.z+front.z),a:a+PI,id:'trial',kind:'trial',name:'试炼之间',town:null}
 world.obstacles.push({x:spot.x,z:spot.z,r:2.6,y,h:6})
 field.entrances.push(entry)
 let t=0,told=false
 return {entry,pos:new T.Vector3(spot.x,y,spot.z),update(dt,p){t+=dt;crest.rotation.y=t;crest.position.y=6+.2*Math.sin(t*2)
   if(!told&&p&&dist(p,entry)<36){told=true;o.say?.('试炼之间　·　走到门前按 E 进入',3)}},
  done(){crestMat.color.set(0xffd36b);crestMat.emissive.set(0xffb32a)},
  dispose(){g.removeFromParent();g.traverse(q=>{q.geometry?.dispose()});stone.dispose();dark.dispose();crestMat.dispose()}}
}
// ---------- 室内 ----------
export function createTrial(scene,level,entry,rec,api){
 const {P,player,say,sound,save,modal,resume,announce,field}=api
 const data=field.data;data.trials??={}
 const root=new T.Group();scene.add(root)
 const M=(c,e=0,ei=0,extra={})=>new T.MeshStandardMaterial({color:c,flatShading:true,emissive:e,emissiveIntensity:ei,...extra})
 // 地板：每 2 米一块石砖，滑石之间的格子和砖缝对齐
 const tile=document.createElement('canvas');tile.width=tile.height=128
 {const g=tile.getContext('2d');g.fillStyle='#8d8496';g.fillRect(0,0,128,128);g.fillStyle='#9c93a6';g.fillRect(4,4,120,120);g.strokeStyle='#5d566a';g.lineWidth=4;g.strokeRect(2,2,124,124)
  for(let i=0;i<60;i++){g.fillStyle='rgba(60,50,70,.08)';g.fillRect(Math.random()*128,Math.random()*128,6,2)}}
 const tileTex=new T.CanvasTexture(tile);tileTex.wrapS=tileTex.wrapT=T.RepeatWrapping;tileTex.repeat.set(10,26);tileTex.colorSpace=T.SRGBColorSpace
 const floorM=new T.MeshStandardMaterial({map:tileTex,roughness:.85}),wallM=M(0xb3a58c),trimM=M(0x5a4f63),glowM=M(0x6fe0ff,0x2aa8ff,1.4),goldM=M(0xffd36b,0xffa020,.8),blockM=M(0x8f8472),plateM=M(0x4a4860),plateOn=M(0x6fe0ff,0x2aa8ff,1.1),mirrorM=M(0xdff6ff,0x6fb8ff,.35,{metalness:.8,roughness:.15}),pedM=M(0x6f6b86)
 const tint=[0,0xc0503a,0xd9792e,0xc9a24a,0x6d8fb0,0x7a6c9c,0x3b8f8a,0xb04a7a][level]
 const runeM=M(0x9fe8ff,0x40c0ff,1.2),bannerM=new T.MeshStandardMaterial({color:tint,side:T.DoubleSide,roughness:.9})
 const box=(w,h,d,m,x,y,z)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);root.add(q);return q}
 scene.add(new T.AmbientLight(0xa0a8d0,1.1))
 for(const z of [6,-9,-24,-34]){const l=new T.PointLight(z>0?0xffd9a0:0xbfe4ff,38,26,1.4);l.position.set(0,7,z);root.add(l)}
 // 地板和外墙。南门 z=12.5，北端祭坛 z=-37
 box(20,.2,52,floorM,0,-.1,-12)
 const walls=[]
 const wall=(x,z,w,d,h=2.6,m=wallM)=>{const o={x,z,w,d};walls.push(o);o.trim=box(w+.08,.18,d+.08,trimM,x,h+.09,z);o.mesh=box(w,h,d,m,x,h/2,z);return o.mesh}
 wall(0,12.7,20.4,.4);wall(-10.2,-12.4,.4,50.4);wall(10.2,-12.4,.4,50.4);wall(0,-37.6,20.4,.4)
 const outer=walls.length
 // 大厅与光之回廊之间敞开，回廊北面是第一道门，第二段北面是第二道门
 wall(-6.1,-17,8.2,.5);wall(6.1,-17,8.2,.5)
 wall(-8.1,-24,4.2,14.4);wall(8.1,-24,4.2,14.4)
 wall(-3.9,-30.7,4.2,.5);wall(3.9,-30.7,4.2,.5)
 const gate1=box(4,2.6,.4,trimM,0,1.3,-17),gate2=box(3.6,2.6,.4,trimM,0,1.3,-30.7)
 let g1=0,g2=0
 // 装饰：两侧墙上的符文石柱和本层颜色的旗帜，大厅四角放火盆
 const flameM=new T.MeshBasicMaterial({color:0xffa040,toneMapped:false,transparent:true,opacity:.9})
 const flameGeo=new T.ConeGeometry(.28,.9,7)
 const flame=(x,y,z,s=1)=>{const f=new T.Mesh(flameGeo,flameM);f.position.set(x,y+.45*s,z);f.scale.setScalar(s);root.add(f);return f}
 const fires=[]
 for(const z of [9,3,-3,-9,-15])for(const sx of [-1,1]){
  if(sx<0&&z>=3)continue
  box(.7,3.4,.7,trimM,sx*9.6,1.7,z);box(.12,2.2,.74,runeM,sx*9.6-sx*.3,1.8,z)
  const bn=new T.Mesh(new T.PlaneGeometry(1.2,2),bannerM);bn.position.set(sx*9.94,2.2,z+1.5);bn.rotation.y=-sx*PI/2;root.add(bn)
 }
 for(const [x,z] of [[-8.6,11.2],[8.6,11.2],[-8.6,-1.5],[8.6,-1.5]]){box(.6,1,.6,pedM,x,.5,z);fires.push(flame(x,1,z,.9));const l=new T.PointLight(0xffa050,12,9,1.6);l.position.set(x,2,z);root.add(l)}
 const objects=[]
 const mark=(x,z,type,label,fn,r=1.9,y=1.2)=>{const q={x,z,y,type,label,fn,r};objects.push(q);return q}
 // 大厅：壁画和出口
 const [title,first,second]=MURALS[level-1]
 // 本地文件打开时，贴图只能用内嵌的剧照，直接读 assets 图片会被浏览器当作跨域
 const ep=[8,15,22,32,38,44,50][level-1]
 const tex=new T.TextureLoader().load(wallArt(ep));tex.colorSpace=T.SRGBColorSpace
 const mural=new T.Mesh(new T.PlaneGeometry(6.4,3.6),new T.MeshStandardMaterial({map:tex,color:0xd8c8a8,emissive:0x2a2418,emissiveIntensity:.3}))
 mural.position.set(-9.85,2.1,6);mural.rotation.y=PI/2;root.add(mural);box(.15,4,7,trimM,-9.95,2.1,6)
 const readMural=(part)=>modal('<small>试炼之间　·　壁画</small><h2>'+title+'</h2><div class="storybook"><img src="'+file('story'+ep+'.jpg')+'" alt=""><div><p>'+part+'</p></div></div>',[['继续',()=>resume(),true]],resume,true)
 mark(-8.4,6,'note','查看壁画',()=>{data.murals??={};data.murals[level]=Math.max(data.murals[level]||0,1);save();readMural(first)},2.2)
 mark(0,11.4,'exit','回到门外',()=>api.exit(),1.8,.4)
 // 光之回廊
 const {mirrors,receiver}=beamLevel(level)
 const gx=c=>-6+3*c,gz=r=>-4-3*r
 for(const m of mirrors){
  const g=new T.Group();g.position.set(gx(m.c),0,gz(m.r));root.add(g)
  const ped=new T.Mesh(new T.CylinderGeometry(.55,.65,.5,8),pedM);ped.position.y=.25;g.add(ped)
  const glass=new T.Mesh(new T.BoxGeometry(1.5,1.5,.12),mirrorM);glass.position.y=1.25;g.add(glass)
  m.g=glass;glass.rotation.y=m.t==='A'?-PI/4:PI/4
  walls.push({x:gx(m.c),z:gz(m.r),w:1.2,d:1.2,mirror:true})
  mark(gx(m.c),gz(m.r),'switch','转动镜面',()=>{m.t=m.t==='A'?'B':'A';sound.sfx('switch');beam()},2)
 }
 box(.6,1.6,.9,trimM,-9.6,.8,gz(0));const eye=box(.25,.35,.35,glowM,-9.25,1.25,gz(0))
 const rx=receiver[0]==='E'?9.4:gx(receiver[1]),rz=receiver[0]==='E'?gz(receiver[1]):-16.4
 const crystalM=M(0x7a8a9a,0x223344,.3)
 const crystal=new T.Mesh(new T.OctahedronGeometry(.6),crystalM);crystal.position.set(rx,1.25,rz);crystal.scale.y=1.5;root.add(crystal)
 const beamMat=new T.MeshBasicMaterial({color:0xbff4ff,toneMapped:false,transparent:true,opacity:.95})
 const beams=[];let lit=!!data.trials[level]
 function beam(){
  for(const b of beams){b.removeFromParent();b.geometry.dispose()}beams.length=0
  const res=traceBeam(mirrors.map(m=>({c:m.c,r:m.r,t:m.t})))
  const pts=res.path.map(([c,r])=>[gx(c),gz(r)])
  pts[0]=[-9.25,gz(0)]
  const ex=res.exit
  if(ex){const [side,i]=ex;pts[pts.length-1]=side==='E'?[9.6,gz(i)]:side==='N'?[gx(i),-16.6]:side==='W'?[-9.6,gz(i)]:[gx(i),-1]}
  for(let i=0;i<pts.length-1;i++){
   const [x0,z0]=pts[i],[x1,z1]=pts[i+1],len=Math.hypot(x1-x0,z1-z0);if(len<.01)continue
   const b=new T.Mesh(new T.BoxGeometry(.1,.1,len),beamMat);b.position.set((x0+x1)/2,1.25,(z0+z1)/2);b.rotation.y=Math.atan2(x1-x0,z1-z0);root.add(b);beams.push(b)
  }
  const hit=ex&&ex[0]===receiver[0]&&ex[1]===receiver[1]
  if(hit&&!lit){lit=true;sound.sfx('solve');announce('光之回廊','第一道石门打开了');api.fx.wave(new T.Vector3(rx,0,rz),0x6fe0ff,4,.6)}
  crystalM.color.set(hit||lit?0xbff4ff:0x7a8a9a);crystalM.emissive.set(hit||lit?0x2aa8ff:0x223344);crystalM.emissiveIntensity=hit||lit?1.6:.3
 }
 beam()
 // 第二段按层轮换：滑石之间、火盆之间、限时之门
 const STAGE2=['slide','torch','slide','timed','torch','slide','timed'][level-1]
 const N=6,cx=c=>-5+2*c,cz=r=>-19-2*r,key=(c,r)=>c+r*N
 let solved2=!!data.trials[level],taken=!!data.trials[level]
 let blocks=[],push=()=>false,stage
 if(STAGE2==='slide'){
  const S=slideLevel(level),pillars=new Set(S.pillars)
  for(const k of pillars){box(1.6,2.2,1.6,trimM,cx(k%N),1.1,cz(Math.floor(k/N)));walls.push({x:cx(k%N),z:cz(Math.floor(k/N)),w:1.6,d:1.6})}
  const plates=S.plates.map(k=>{const q=box(1.7,.12,1.7,plateM,cx(k%N),.06,cz(Math.floor(k/N)));return {k,mesh:q}})
  blocks=S.blocks.map(k=>({k,home:k,mesh:box(1.7,1.7,1.7,blockM,cx(k%N),.85,cz(Math.floor(k/N))),moving:null}))
  if(solved2){blocks.forEach((b,i)=>{b.k=S.plates[i];b.mesh.position.set(cx(b.k%N),.85,cz(Math.floor(b.k/N)))})}
  push=(b,from)=>{
   if(b.moving||solved2)return false
   const bx=cx(b.k%N),bz=cz(Math.floor(b.k/N)),dx=bx-from.x,dz=bz-from.z
   // 世界坐标往北（z 变小）是行号变大
   const d=Math.abs(dx)>Math.abs(dz)?[Math.sign(dx),0]:[0,-Math.sign(dz)]
   const ks=blocks.map(q=>q.k),i=blocks.indexOf(b)
   let c=b.k%N,r=Math.floor(b.k/N),moved=false
   for(;;){const nc=c+d[0],nr=r+d[1],k=key(nc,nr);if(nc<0||nc>=N||nr<0||nr>=N||pillars.has(k)||ks.some((q,j)=>j!==i&&q===k))break;c=nc;r=nr;moved=true}
   if(!moved){sound.sfx('block');return false}
   b.moving={to:key(c,r)};sound.sfx('roll');return true
  }
  const resetBlocks=()=>{if(solved2)return;blocks.forEach(b=>{b.k=b.home;b.moving=null;b.mesh.position.set(cx(b.k%N),.85,cz(Math.floor(b.k/N)))});sound.sfx('switch');say('石块回到了原处',1.4)}
  mark(5.6,-18,'switch','石块复位',resetBlocks,1.6)
  for(const b of blocks)objects.push({get x(){return b.mesh.position.x},get z(){return b.mesh.position.z},y:1,type:'goal',glyph:'■',label:'推动石块',r:2.15,fn:()=>push(b,P()),done:()=>solved2})
  stage={title:'滑石之间',goal:()=>'滑石之间 · 把两块石头停在压板上',
   hint:'石块推出去会一直滑到撞上墙、石柱或另一块石头才停。站在石块一侧出剑或按 E 就能推。先想好让哪一块当挡板。推乱了可以去门边的复位机关。',
   update(dt){
    for(const b of blocks)if(b.moving){
     const tx=cx(b.moving.to%N),tz=cz(Math.floor(b.moving.to/N)),p=b.mesh.position,d=Math.hypot(tx-p.x,tz-p.z),st=dt*9
     if(d<=st){p.x=tx;p.z=tz;b.k=b.moving.to;b.moving=null;sound.sfx('land',.6)}else{p.x+=(tx-p.x)/d*st;p.z+=(tz-p.z)/d*st}
    }
    for(const pl of plates){const on=blocks.some(b=>b.k===pl.k&&!b.moving);pl.mesh.material=on?plateOn:plateM}
    if(!solved2&&plates.every(pl=>blocks.some(b=>b.k===pl.k&&!b.moving)))win()
   },
   open:()=>false,confine(keep){for(const b of blocks)keep({x:b.mesh.position.x,z:b.mesh.position.z,w:1.7,d:1.7})},
   state:()=>({blocks:blocks.map(b=>b.k),plates:S.plates,moves:S.moves,pillars:S.pillars,N})}
 }else if(STAGE2==='torch'){
  // 火盆之间：从门口的长明火种取火，按石碑上的顺序点亮四座火盆，点错就全部熄灭
  const SYM=[['日',0xffa040],['月',0xcfe6ff],['星',0xffe060],['云',0xf4f4f4]]
  const rnd=prng(777+level*31),shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
  const order=shuffle([0,1,2,3]),layout=shuffle([0,1,2,3])
  const spots=[[-3.6,-21.5],[3.6,-21.5],[-3.6,-27.5],[3.6,-27.5]]
  const name=i=>SYM[i][0]
  const clue='第一个点亮的是'+name(order[0])+'。'+name(order[1])+'紧跟在'+name(order[0])+'后面。'+name(order[3])+'要留到最后。'
  let carry=0,stepN=0
  const braziers=spots.map(([x,z],k)=>{
   const sym=layout[k]
   box(.7,1.1,.7,pedM,x,.55,z);box(1.1,.3,1.1,trimM,x,1.25,z);walls.push({x,z,w:1.1,d:1.1})
   const glyphM=M(SYM[sym][1],SYM[sym][1],.9),g=new T.Group();g.position.set(x,2.6,z);root.add(g)
   if(sym===0){g.add(new T.Mesh(new T.SphereGeometry(.26,10,8),glyphM));for(let a=0;a<8;a++){const c=new T.Mesh(new T.ConeGeometry(.07,.22,4),glyphM);c.position.set(Math.cos(a*PI/4)*.4,Math.sin(a*PI/4)*.4,0);c.rotation.z=a*PI/4-PI/2;g.add(c)}}
   else if(sym===1){const m=new T.Mesh(new T.TorusGeometry(.32,.09,6,16,PI*1.2),glyphM);m.rotation.z=.9;g.add(m)}
   else if(sym===2){for(let a=0;a<5;a++){const c=new T.Mesh(new T.ConeGeometry(.12,.4,4),glyphM);c.position.set(Math.cos(a*PI*2/5+PI/2)*.22,Math.sin(a*PI*2/5+PI/2)*.22,0);c.rotation.z=a*PI*2/5;g.add(c)}}
   else for(const [dx,dy,r] of [[-.25,0,.2],[0,.1,.26],[.27,0,.2]]){const b=new T.Mesh(new T.SphereGeometry(r,8,6),glyphM);b.position.set(dx,dy,0);g.add(b)}
   const f=flame(x,1.4,z,1.2);f.visible=solved2
   const br={x,z,sym,lit:solved2,f,g}
   mark(x,z+1.2,'switch','点燃火盆 · '+name(sym),()=>{
    if(solved2||br.lit)return
    if(carry<=0){say('先到门口的长明火种那里取火',1.8);return}
    if(sym===order[stepN]){br.lit=true;f.visible=true;stepN++;sound.sfx('ignite');if(stepN===4)win()}
    else{for(const q of braziers){q.lit=false;q.f.visible=false}stepN=0;sound.sfx('fizz');say('顺序不对，火盆全熄了',1.8)}
   },1.9)
   return br
  })
  box(.8,1,.8,pedM,0,.5,-19.4);const keeper=flame(0,1,-19.4,1);walls.push({x:0,z:-19.4,w:.8,d:.8})
  mark(0,-18.4,'switch','取火种',()=>{carry=16;sound.sfx('ignite');say('火种只能拿十几秒，抓紧',1.6)},1.6)
  box(1.4,1.5,.3,trimM,-5.2,.75,-18.3)
  mark(-5.2,-18.9,'note','读石碑',()=>modal('<small>试炼之间　·　石碑</small><h2>四座火盆</h2><p>'+clue+'</p><p>火盆上方的图案是日、月、星、云。</p>',[['记住了',()=>resume(),true]],resume),1.7)
  const held=flame(0,0,0,.55);held.visible=false
  stage={title:'火盆之间',goal:()=>carry>0?'火盆之间 · 火种还剩 '+Math.ceil(carry)+' 秒':'火盆之间 · 按石碑上的顺序点亮火盆',
   hint:'先读门边的石碑，记住四个图案的顺序。到长明火种旁按 E 取火，火种十几秒就会熄。点错一座，所有火盆都会熄灭。石碑只说了第一、第二和最后一个，剩下那个自然排在第三。',
   update(dt,time){
    if(carry>0){carry-=dt;const p=P(),a=player.face+1.1;held.visible=true;held.position.set(p.x+Math.sin(a)*.45,1.25,p.z+Math.cos(a)*.45);if(carry<=0){held.visible=false;say('火种熄灭了',1.2)}}
    else held.visible=false
    keeper.scale.y=1+.12*Math.sin(time*11)
    for(const b of braziers){b.g.rotation.y=time*.8;if(b.f.visible)b.f.scale.y=1.2+.15*Math.sin(time*12+b.x)}
   },
   open:()=>false,confine(){},state:()=>({order,braziers:braziers.map(b=>({x:b.x,z:b.z,sym:b.sym,lit:b.lit})),carry,clue})}
 }else{
  // 限时之门：踩下开关后石门只开 6 秒，要冲刺穿过折返的走廊，躲开起落的地刺
  wall(-1.5,-23.2,9,.5);wall(1.5,-26.8,9,.5)
  const sw=box(1.6,.12,1.6,plateM,-4.5,.06,-19.4)
  const spikeM=M(0xd8d0c8,0x401010,.4),padM=M(0x5a3a3a)
  const spikes=[[4.5,-23.2,0],[-4.5,-26.8,.9],[0,-29.4,1.6]].map(([x,z,off])=>{
   box(2.8,.05,1.6,padM,x,.03,z)
   const g=new T.Group();g.position.set(x,-.7,z);root.add(g)
   for(let i=0;i<10;i++){const c=new T.Mesh(new T.ConeGeometry(.13,.7,5),spikeM);c.position.set(-1.15+(i%5)*.58,.35,i<5?-.35:.35);g.add(c)}
   return {x,z,off,g,up:false,hitT:0}
  })
  let timer=0,tick=0
  stage={title:'限时之门',goal:()=>timer>0?'限时之门 · 石门还开 '+Math.ceil(timer)+' 秒':'限时之门 · 踩下开关，在石门关上前冲过去',
   hint:'踩下西南角的开关，石门只开 6 秒。按住 Shift 冲刺，沿走廊折返过去。地刺升起时停一下，落下再走。体力不够就先在开关旁歇一会儿。',
   update(dt,time){
    const p=P()
    if(!solved2&&timer<=0&&Math.hypot(p.x+4.5,p.z+19.4)<1.1){timer=6;tick=0;sound.sfx('switch');say('石门打开了，6 秒后关上',1.5)}
    sw.material=timer>0||solved2?plateOn:plateM
    if(timer>0){timer-=dt;tick-=dt;if(tick<=0){tick=1;sound.sfx('telegraph')}if(timer<=0&&!solved2)say('石门关上了，回去重新踩开关',1.6)}
    if(!solved2&&p.z<-31.1){win();timer=0}
    for(const s of spikes){
     const ph=(time+s.off)%2.2,up=ph<.75&&!solved2
     s.g.position.y+=((up?0:-.7)-s.g.position.y)*Math.min(1,dt*14);s.up=up
     s.hitT-=dt
     if(up&&s.hitT<=0&&Math.abs(p.x-s.x)<1.5&&Math.abs(p.z-s.z)<.95&&player.jump<.5){s.hitT=.8;api.damage(8,{x:s.x,z:s.z+.01});p.z+=p.z>s.z?1.2:-1.2}
    }
   },
   open:()=>timer>0,confine(){},state:()=>({timer,spikes:spikes.map(s=>({x:s.x,z:s.z,off:s.off,up:s.up}))})}
 }
 function win(){if(solved2)return;solved2=true;sound.sfx('solve');announce(stage.title,'第二道石门打开了')}
 // 祭坛
 box(2.4,1,2.4,trimM,0,.5,-34.6)
 const orb=new T.Mesh(new T.IcosahedronGeometry(.5,1),goldM);orb.position.set(0,1.6,-34.6);root.add(orb);orb.visible=!taken
 walls.push({x:0,z:-34.6,w:2.4,d:2.4})
 let disposed=false
 mark(0,-32.8,'goal','取得试炼之证',()=>{
  if(taken)return;taken=true;orb.visible=false;data.trials[level]=1
  data.murals??={};data.murals[level]=2;save()
  sound.sfx('treasure');announce('试炼之证','攀爬、奔跑和滑翔更省体力',2.8)
  setTimeout(()=>{if(!disposed&&api.inRoom?.())readMural(second)},1600)
  api.onTrial?.()
 },2.2).done=()=>taken
 mark(0,-36,'note','再看一遍壁画后半段',()=>readMural(second),1.8).done=()=>!taken
 function update(dt,time){
  eye.material.emissiveIntensity=1.2+.3*Math.sin(time*5)
  runeM.emissiveIntensity=1+.35*Math.sin(time*1.7)
  for(const f of fires)f.scale.y=.9+.12*Math.sin(time*11+f.position.x)
  for(const b of beams)b.scale.x=b.scale.y=1+.25*Math.sin(time*14)
  orb.rotation.y=time;orb.position.y=1.6+.12*Math.sin(time*2)
  if(lit&&g1<1){g1=Math.min(1,g1+dt*.8);gate1.position.y=1.3-2.7*g1}
  stage.update(dt,time)
  const want=solved2||stage.open()?1:0;g2+=(want-g2)*Math.min(1,dt*(want?4:3));gate2.position.y=1.3-2.7*g2
 }
 function confine(p,r){
  p.x=Math.max(-10+r,Math.min(10-r,p.x));p.z=Math.max(-37.4+r,Math.min(12.5-r,p.z))
  const keep=o=>{const a=o.w/2+r,b=o.d/2+r,x=p.x-o.x,z=p.z-o.z;if(Math.abs(x)<a&&Math.abs(z)<b){if(a-Math.abs(x)<b-Math.abs(z))p.x=o.x+(x<0?-a:a);else p.z=o.z+(z<0?-b:b)}}
  for(let i=0;i<2;i++){
   for(const o of walls)keep(o)
   if(g1<.9)keep({x:0,z:-17,w:4,d:.4})
   if(g2<.9)keep({x:0,z:-30.7,w:3.6,d:.4})
   stage.confine(keep)
  }
 }
 function strike(pos,face,reach){
  // 只推正前方最近的一块，挨着才推得动
  let best=null,bd=1e9
  for(const b of blocks){const bp=b.mesh.position,d=dist(bp,pos);if(d<Math.min(reach,2.4)+.9&&d<bd&&Math.cos(Math.atan2(bp.x-pos.x,bp.z-pos.z)-face)>.5){best=b;bd=d}}
  if(best)push(best,pos)
 }
 // 镜头和角色之间的内墙、石门临时隐藏，免得挡住视线
 const screens=()=>[...walls.slice(outer).filter(o=>o.mesh),{x:0,z:-17,w:4,d:.4,mesh:gate1},{x:0,z:-30.7,w:3.6,d:.4,mesh:gate2}]
 function camera(look,dest){
  if(dest.z>12)dest.z=12;if(Math.abs(dest.x)>9.6)dest.x=Math.sign(dest.x)*9.6;if(dest.y<3.2)dest.y=3.2
  const p=P()
  for(const o of screens()){
   let show=true
   for(let i=1;i<=16&&show;i++){const t=i/16,x=p.x+(dest.x-p.x)*t,z=p.z+(dest.z-p.z)*t,y=1+(dest.y-1)*t;if(y<3.2&&Math.abs(x-o.x)<o.w/2+.4&&Math.abs(z-o.z)<o.d/2+.4)show=false}
   o.mesh.visible=show;if(o.trim)o.trim.visible=show
  }
 }
 function goal(){return !lit?'光之回廊 · 转动镜面，把光引到水晶上':!solved2?stage.goal():!taken?'祭坛 · 取得试炼之证':'试炼完成 · 从南门离开'}
 function hint(){return !lit?'光从西墙的眼睛里射出来。每面镜子按 E 可以转向，看光束最后照到哪里，再调整挡在路上的镜子。':!solved2?stage.hint:!taken?'祭坛上的光球就是试炼之证。':'按 M 可以回到门外。'}
 const map={minX:-10.2,maxX:10.2,minZ:-37.8,maxZ:12.9,rooms:[{x:0,z:-12.4,w:20.4,d:50.4}],get walls(){return walls},props:[],get markers(){return objects.filter(q=>!q.done?.())}}
 function dispose(){disposed=true;tileTex.dispose();root.removeFromParent();root.traverse(q=>{q.geometry?.dispose();if(q.material&&q.material!==beamMat&&q.material!==flameM)q.material.dispose?.()});beamMat.dispose();tex.dispose();flameM.dispose();flameGeo.dispose()}
 const near=add=>{for(const q of objects)if(!q.done?.())add(q,q.label,q.fn,q.r)}
 return {map,confine,near,update,camera,goal,hint,dispose,strike,objects,start:new T.Vector3(0,0,10),yaw:0,tilt:.62,
  get state(){return {kind:STAGE2,lit,solved2,taken,mirrors,...stage.state()}},push,beam,cell:{cx,cz}}
}

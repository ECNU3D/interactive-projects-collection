import * as T from 'three'
// 野外敌营：每层三处，有篝火、帐篷和三到四名敌人。
// 敌人分三种：普通兵、投石手（保持距离扔石头）、盾牌兵（正面挡住普通斩击）。
// 夜里营地的敌人会睡觉。清空营地第一次可以拿到补给。篝火可以点燃剑身。
const PI=Math.PI,TAU=PI*2
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
function prng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const ROSTER=[['grunt','grunt','thrower'],['shield','thrower','grunt'],['shield','thrower','thrower','grunt']]
export async function createBands(scene,o){
 const {world,field,level,data,spawn,fire,avoid=[]}=o
 const land=world.land,ground=world.ground
 const root=new T.Group();scene.add(root)
 const geos=[],mats=[]
 const G=g=>{geos.push(g);return g},Mt=(c)=>{const m=new T.MeshStandardMaterial({color:c,flatShading:true});mats.push(m);return m}
 const cloth=Mt([0,0xb0543a,0x5d7b9c,0xc9a24a,0x6d8fb0,0x7a5c8c,0x3b8f8a,0x8e4a6a][level]),pole=Mt(0x6a4a2c),stone=Mt(0x77707c),log=Mt(0x5b3b22)
 const rnd=prng(5531+level*1931),spots=[]
 const ok=(x,z)=>{
  const r=Math.hypot(x,z);if(r<120||r>560)return false
  if(land&&(land.townNear(x,z)[0]<85||land.road(x,z).d<12))return false
  const y=ground(x,z);if(y<.3)return false
  for(let a=0;a<8;a++){const yy=ground(x+Math.cos(a*PI/4)*10,z+Math.sin(a*PI/4)*10);if(Math.abs(yy-y)>1.8||yy<.2)return false}
  for(const ob of world.obstacles)if(Math.abs(ob.x-x)<ob.r+12&&Math.abs(ob.z-z)<ob.r+12)return false
  for(const q of [...avoid,...spots])if(dist(q,{x,z})<95)return false
  return true
 }
 for(let i=0;spots.length<3&&i<5000;i++){const a=rnd()*TAU,r=130+rnd()*420,x=Math.cos(a)*r,z=Math.sin(a)*r;if(ok(x,z))spots.push({x,z})}
 data.bands??={}
 const bands=[]
 for(const [n,s] of spots.entries()){
  const y=ground(s.x,s.z),pos=new T.Vector3(s.x,y,s.z),id=level+'-'+n
  const g=new T.Group();g.position.copy(pos);root.add(g)
  // 篝火：一圈石头和交叉的木柴，火焰由火焰系统画
  for(let k=0;k<7;k++){const m=new T.Mesh(G(new T.DodecahedronGeometry(.28)),stone);m.position.set(Math.cos(k*TAU/7)*.85,.12,Math.sin(k*TAU/7)*.85);g.add(m)}
  for(let k=0;k<3;k++){const m=new T.Mesh(G(new T.CylinderGeometry(.09,.11,1.3,5)),log);m.rotation.set(PI/2,k*PI/3,0);m.position.y=.18;g.add(m)}
  fire?.addTorch(new T.Vector3(s.x,y,s.z),.5)
  // 两顶帐篷
  for(const a of [.9,2.6]){
   const tx=Math.cos(a+n)*6,tz=Math.sin(a+n)*6
   const tent=new T.Mesh(G(new T.ConeGeometry(2,2.6,4)),cloth);tent.position.set(tx,1.3,tz);tent.rotation.y=a;g.add(tent)
   const p=new T.Mesh(G(new T.CylinderGeometry(.06,.06,3.1,4)),pole);p.position.set(tx,1.55,tz);g.add(p)
   world.obstacles.push({x:s.x+tx,z:s.z+tz,r:1.6,y,h:2.6})
  }
  const kinds=ROSTER[n%3],members=[]
  for(const [k,kind] of kinds.entries()){
   const a=k*TAU/kinds.length+.4,r=kind==='thrower'?4.6:3
   const f=await spawn(new T.Vector3(s.x+Math.cos(a)*r,0,s.z+Math.sin(a)*r),40+n*5+k,true,kind)
   f.band=null;f.angle=a+PI;members.push(f)
  }
  const band={id,n,pos,members,cleared:false,rewarded:!!data.bands[id],group:g}
  for(const f of members)f.band=band
  bands.push(band)
 }
 function update(dt){
  const night=(data.hour??12)<5.4||(data.hour??12)>20.2
  for(const b of bands){
   for(const f of b.members)f.sleep=night&&!f.alert&&f.hp>0
   if(!b.cleared&&b.members.every(f=>f.hp<=0)){
    b.cleared=true
    if(!b.rewarded){b.rewarded=true;data.bands[b.id]=1;o.reward?.(b)}
   }
  }
 }
 function dispose(){root.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose())}
 return {bands,update,dispose,hide(v){root.visible=!v}}
}

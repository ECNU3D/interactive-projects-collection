import * as T from 'three'
import {scorch,SCORCH_SPAN} from './scorch.js'
// 火焰系统：剑可以在营火和火把旁点燃，燃剑能引燃草地、火盆、荆棘和草垛。
// 草地按约 2.4 米的格子燃烧、蔓延、熄灭，烧过的草约四分钟后长回。
// 燃烧处会形成上升热气流，可以借此滑翔。雨天火势难以蔓延，剑火也熄得更快。
// 每层另有三处火焰谜题：火盆阵、荆棘封印、暖流石柱。
const N=512,CELL=SCORCH_SPAN/N,HALF=SCORCH_SPAN/2,PI=Math.PI,TAU=PI*2
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const clamp=(n,l=0,h=1)=>Math.max(l,Math.min(h,n))
function prng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const flameVert=`attribute float seed;attribute float life;varying vec2 vUv;varying float vSeed;varying float vLife;
void main(){vUv=uv;vSeed=seed;vLife=life;
 vec3 c=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
 float sx=length(instanceMatrix[0].xyz),sy=length(instanceMatrix[1].xyz);
 vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
 vec3 wp=c+r*position.x*sx+vec3(0.,1.,0.)*position.y*sy;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`
const flameFrag=`uniform float time;varying vec2 vUv;varying float vSeed;varying float vLife;
void main(){vec2 p=vUv;float t=time*3.1+vSeed*17.;
 float n=.5+.5*sin(p.y*11.-t*5.+vSeed*3.);
 float bend=(.12*sin(p.y*4.+t*2.1)+.05*sin(p.y*12.-t*4.7))*p.y;
 float x=abs((p.x-.5-bend)*2.);
 float width=sqrt(clamp(p.y*1.6,0.,1.))*(1.-p.y)*1.25*(.85+.15*n);
 float body=1.-smoothstep(width*.45,width,x);
 float core=1.-smoothstep(width*.1,width*.55,x);
 body*=smoothstep(0.,.06,p.y);
 vec3 col=mix(vec3(1.,.55,.12),vec3(1.,.92,.6),core*(1.-p.y));
 col=mix(col,vec3(.8,.12,.02),smoothstep(.45,.95,p.y));
 float a=body*vLife;gl_FragColor=vec4(col*1.25*a,a*.85);}`
const smokeFrag=`varying vec2 vUv;varying float vLife;varying float vSeed;
void main(){vec2 d=vUv-vec2(.5,.5);float r=length(d);float a=(1.-smoothstep(.2,.5,r))*vLife*.32;
 gl_FragColor=vec4(mix(vec3(.24,.22,.22),vec3(.55,.53,.52),vLife)*1.,a);}`
function pool(scene,cap,frag,additive,uniforms){
 const g=new T.PlaneGeometry(1,1);g.translate(0,.5,0)
 const seed=new Float32Array(cap),life=new Float32Array(cap)
 for(let i=0;i<cap;i++)seed[i]=Math.random()
 g.setAttribute('seed',new T.InstancedBufferAttribute(seed,1))
 const lifeAttr=new T.InstancedBufferAttribute(life,1);lifeAttr.setUsage(T.DynamicDrawUsage);g.setAttribute('life',lifeAttr)
 const m=new T.ShaderMaterial({uniforms,vertexShader:flameVert,fragmentShader:frag,transparent:true,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending,toneMapped:false,side:T.DoubleSide})
 const mesh=new T.InstancedMesh(g,m,cap);mesh.frustumCulled=false;mesh.count=0;mesh.renderOrder=6;scene.add(mesh)
 const mat=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),v=new T.Vector3()
 let n=0
 return {mesh,begin(){n=0},put(x,y,z,w,h,l=1){if(n>=cap)return;mat.compose(v.set(x,y,z),q,s.set(w,h,1));mesh.setMatrixAt(n,mat);life[n++]=l},
  end(){mesh.count=n;mesh.instanceMatrix.needsUpdate=true;lifeAttr.needsUpdate=true},dispose(){mesh.removeFromParent();g.dispose();m.dispose()}}
}
export function createFire(scene,o){
 const {world,field,level,data,P,player,sound,say,announce,save,effects}=o
 const land=world.land,ground=world.ground
 const root=new T.Group();scene.add(root)
 const tex=new Uint8Array(N*N*2),map=new T.DataTexture(tex,N,N,T.RGFormat);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 scorch.map.value=map
 const fuel=new Int8Array(N*N).fill(-1),burnt=new Map(),burning=new Map()
 const time={value:0}
 const flames=pool(root,420,flameFrag,true,{time}),smoke=pool(root,140,smokeFrag,false,{time})
 const puffs=[]
 let dirty=false,upload=0,step=0,clock=0,heatNear=0,emberT=0
 const cell=(x,z)=>[Math.floor((x+HALF)/CELL),Math.floor((z+HALF)/CELL)]
 const center=(i,j)=>[(i+.5)*CELL-HALF,(j+.5)*CELL-HALF]
 function flammable(i,j){
  if(i<0||j<0||i>=N||j>=N)return false
  const k=j*N+i
  if(fuel[k]<0){
   const [x,z]=center(i,j),r=Math.hypot(x,z),y=ground(x,z)
   let ok=level!==4&&r>22&&r<615&&y>-.25&&Math.abs(ground(x+1,z)-y)+Math.abs(ground(x,z+1)-y)<1.1
   if(ok&&land){ok=land.road(x,z).d>.7&&land.townNear(x,z)[0]>46}
   fuel[k]=ok?1:0
  }
  return fuel[k]===1
 }
 function paint(k,r,g){tex[k*2]=r;tex[k*2+1]=g;dirty=true}
 // 一次起火最多烧掉约 220 个格子，避免整张地图烧光，也控制开销。
 function ignite(x,z,budget=150){
  const [i,j]=cell(x,z),k=j*N+i
  if(!flammable(i,j)||burning.has(k)||burnt.has(k))return false
  const [cx,cz]=center(i,j)
  burning.set(k,{i,j,x:cx,z:cz,y:ground(cx,cz),t:0,life:4.2+Math.random()*2.4,src:{budget}})
  return true
 }
 function spreadFrom(b,wet){
  const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]
  const wx=Math.sin(clock*.05+level),wz=Math.cos(clock*.05+level)
  for(const [di,dj] of dirs){
   if(b.src.budget<=0||burning.size>=360)return
   const i=b.i+di,j=b.j+dj,k=j*N+i
   if(!flammable(i,j)||burning.has(k)||burnt.has(k))continue
   const diag=di&&dj?.55:1,wind=1+.6*(di*wx+dj*wz)/(diag<1?1.41:1)
   const chance=(level===3?.16:.12)*diag*wind*(wet>.3?.12:1)
   if(Math.random()<chance){
    const [cx,cz]=center(i,j)
    burning.set(k,{i,j,x:cx,z:cz,y:ground(cx,cz),t:0,life:4+Math.random()*2.6,src:b.src});b.src.budget--
   }
  }
 }
 // ---------- 谜题场景 ----------
 const std=(c,e=0,ei=0)=>new T.MeshStandardMaterial({color:c,flatShading:true,emissive:e,emissiveIntensity:ei})
 const M={stone:std(0x8f8a99),dark:std(0x5b566a),wood:std(0x8a5a33),gold:std(0xffcf52,0x7a4a00,.35),hay:std(0xe8c36a),rope:std(0x7a5530),thorn:std(0x3d4a37),thornTip:std(0x8a3a52),ash:std(0x2c2725),seal:std(0xff8a3a,0xff5a10,.9),chest:std(0x9b5a2c)}
 const geos=[]
 const G=g=>{geos.push(g);return g}
 const mesh=(g,m,x=0,y=0,z=0,parent=root)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);parent.add(q);return q}
 function chestModel(parent){
  const c=new T.Group();parent.add(c)
  mesh(G(new T.BoxGeometry(1.25,.7,.85)),M.chest,0,.35,0,c)
  mesh(G(new T.BoxGeometry(1.31,.12,.91)),M.gold,0,.7,0,c)
  const lid=new T.Group();lid.position.set(0,.72,-.43);c.add(lid)
  mesh(G(new T.CylinderGeometry(.43,.43,1.27,8,1,false,0,PI)),M.chest,0,0,.43,lid).rotation.set(0,0,PI/2)
  mesh(G(new T.BoxGeometry(.22,.3,.1)),M.gold,0,.05,.88,lid)
  c.userData.lid=lid;return c
 }
 function torchModel(x,z){
  const y=ground(x,z),g=new T.Group();g.position.set(x,y,z);root.add(g)
  mesh(G(new T.CylinderGeometry(.13,.18,2.1,6)),M.wood,0,1.05,0,g)
  mesh(G(new T.CylinderGeometry(.42,.22,.38,7)),M.dark,0,2.2,0,g)
  return {pos:new T.Vector3(x,y,z),top:y+2.4}
 }
 // 在开阔、平缓、远离村镇与道路的位置放谜题。种子固定，所以每次进入位置一致。
 const rnd=prng(9173+level*7919),spots=[]
 const camps=field.posts.map(s=>s.camp).filter(Boolean)
 // 第一轮条件严格；找不够三处时放宽距离和坡度再找一轮（城市层空地少）
 const clear=(x,z,rad,k=0)=>{
  const r=Math.hypot(x,z);if(r<(k?70:95)||r>(k?585:540))return false
  if(land&&(land.townNear(x,z)[0]<(k?55:72)||land.road(x,z).d<(k?4:7)))return false
  const y=ground(x,z);if(y<.3)return false
  for(let a=0;a<8;a++){const yy=ground(x+Math.cos(a*PI/4)*rad,z+Math.sin(a*PI/4)*rad);if(Math.abs(yy-y)>(k?2.4:1.4)||yy<.2)return false}
  for(const ob of world.obstacles)if(Math.abs(ob.x-x)<rad+ob.r+(k?1:3)&&Math.abs(ob.z-z)<rad+ob.r+(k?1:3))return false
  for(const q of [...(field.peaks||[]).map(p=>p.pos),...(field.vents||[])])if(q&&dist(q,{x,z})<(k?25:40))return false
  for(const s of spots)if(dist(s,{x,z})<(k?75:110))return false
  return true
 }
 for(let k=0;k<3&&spots.length<3;k++)for(let tries=0;spots.length<3&&tries<5000;tries++){
  const a=rnd()*TAU,r=80+rnd()*500,x=Math.cos(a)*r,z=Math.sin(a)*r
  if(clear(x,z,k===2?9:12,k))spots.push({x,z})
 }
 data.fire??={}
 const sites=[],kinds=['brazier','thorn','pillar']
 const solids=[]
 spots.forEach((s,n)=>{
  const id=level+'-'+n,done=!!data.fire[id],kind=kinds[n],y=ground(s.x,s.z)
  const site={id,n,kind,done,pos:new T.Vector3(s.x,y,s.z),seen:false,chestOpen:done}
  sites.push(site)
  if(kind==='brazier'){
   const g=new T.Group();g.position.copy(site.pos);root.add(g)
   mesh(G(new T.CylinderGeometry(2.4,2.7,.35,8)),M.stone,0,.17,0,g)
   const seal=mesh(G(new T.TorusGeometry(1.15,.08,6,24)),M.seal,0,.9,0,g);seal.rotation.x=PI/2
   site.seal=seal;site.chest=chestModel(g);site.chest.position.y=.35
   site.braziers=[0,1,2].map(b=>{
    const a=b*TAU/3+.4,x=s.x+Math.cos(a)*6.2,z=s.z+Math.sin(a)*6.2,yy=ground(x,z)
    const bg=new T.Group();bg.position.set(x,yy,z);root.add(bg)
    mesh(G(new T.CylinderGeometry(.32,.48,1.3,7)),M.stone,0,.65,0,bg)
    mesh(G(new T.CylinderGeometry(.75,.36,.45,8)),M.dark,0,1.45,0,bg)
    solids.push({x,z,r:.75,h:1.7})
    return {pos:new T.Vector3(x,yy,z),top:yy+1.6,lit:done?1e9:0}
   })
   const t=torchModel(s.x+Math.cos(.4+PI)*22,s.z+Math.sin(.4+PI)*22);site.torch=t;solids.push({x:t.pos.x,z:t.pos.z,r:.35,h:2.4})
   solids.push({x:s.x,z:s.z,r:.95,h:1.2,chest:site})
   site.hint='三座火盆要在短时间内全部点燃。先对着旁边的长明火把挥剑，让剑身着火，再去点火盆。火盆只能烧四十秒左右，下雨时更短。'
   site.title='火盆阵'
  }else if(kind==='thorn'){
   const g=new T.Group();g.position.copy(site.pos);root.add(g)
   site.chest=chestModel(g)
   site.thorns=[]
   for(let b=0;b<9;b++){
    const a=b*TAU/9,x=s.x+Math.cos(a)*2.9,z=s.z+Math.sin(a)*2.9,yy=ground(x,z)
    const tg=new T.Group();tg.position.set(x,yy,z);root.add(tg)
    for(let c=0;c<7;c++){
     const cone=mesh(G(new T.ConeGeometry(.16,1.5+rnd()*.9,4)),c%3?M.thorn:M.thornTip,(rnd()-.5)*.9,.7,(rnd()-.5)*.9,tg)
     cone.rotation.set((rnd()-.5)*1.1,rnd()*TAU,(rnd()-.5)*1.1)
    }
    const th={g:tg,pos:new T.Vector3(x,yy,z),burn:done?99:0,gone:done}
    if(done)tg.visible=false
    site.thorns.push(th);solids.push({x,z,r:1.05,h:2.2,thorn:th})
   }
   solids.push({x:s.x,z:s.z,r:.95,h:1.2,chest:site})
   const t=torchModel(s.x+18,s.z+6);site.torch=t;solids.push({x:t.pos.x,z:t.pos.z,r:.35,h:2.4})
   site.hint='荆棘挡住了宝箱，剑砍不断。用燃着的剑去碰荆棘，或者点燃附近的草，让火烧过去。'
   site.title='荆棘封印'
  }else{
   const H=14.5,g=new T.Group();g.position.copy(site.pos);root.add(g)
   mesh(G(new T.CylinderGeometry(2.1,2.5,H,6)),M.stone,0,H/2,0,g)
   for(const h of [2.2,6.5,10.8])mesh(G(new T.CylinderGeometry(2.25,2.25,.4,6)),M.dark,0,h,0,g)
   mesh(G(new T.CylinderGeometry(3.7,2.2,.6,6)),M.dark,0,H+.2,0,g)
   site.top=site.pos.y+H+.5;site.chest=chestModel(g);site.chest.position.y=H+.5
   solids.push({x:s.x,z:s.z,r:2.45,h:H+.4,pillar:site})
   site.hay=[0,1,2,3].map(b=>{
    const a=b*TAU/4+.7,x=s.x+Math.cos(a)*5.4,z=s.z+Math.sin(a)*5.4,yy=ground(x,z)
    const hg=new T.Group();hg.position.set(x,yy,z);root.add(hg)
    const body=mesh(G(new T.CylinderGeometry(.75,.85,1.3,9)),M.hay,0,.65,0,hg)
    mesh(G(new T.CylinderGeometry(.79,.79,.12,9)),M.rope,0,.75,0,hg)
    solids.push({x,z,r:.85,h:1.3})
    return {g:hg,body,pos:new T.Vector3(x,yy,z),burn:0,ash:false}
   })
   const t=torchModel(s.x-16,s.z+9);site.torch=t;solids.push({x:t.pos.x,z:t.pos.z,r:.35,h:2.4})
   site.hint='石柱太高，爬不上去。点燃柱脚的草垛，热气流会往上冲。站在火边跳起来，风翼会自动展开。升到最高处时转向石柱，飞到柱顶上方后按 R 收起风翼落下。'
   site.title='暖流石柱'
  }
  if(done){site.chest.userData.lid.rotation.x=-1.9;if(site.seal)site.seal.visible=false}
 })
 const torches=sites.map(s=>s.torch).filter(Boolean)
 // ---------- 对外接口 ----------
 function isWet(){return world.sun?.().wet||0}
 function sources(){
  const out=torches.map(t=>({pos:t.pos,r:2.6}))
  for(const s of logs)out.push({pos:s.pos,r:2.6})
  for(const c of camps)out.push({pos:c,r:3.2})
  for(const s of sites){
   for(const b of s.braziers||[])if(b.lit>0)out.push({pos:b.pos,r:2.2})
   for(const h of s.hay||[])if(h.burn>0&&!h.ash)out.push({pos:h.pos,r:2.4})
  }
  return out
 }
 function nearBurning(x,z,rad){
  const [i,j]=cell(x,z),R=Math.ceil(rad/CELL)
  for(let dj=-R;dj<=R;dj++)for(let di=-R;di<=R;di++){
   const b=burning.get((j+dj)*N+i+di);if(b&&Math.hypot(b.x-x,b.z-z)<rad)return b
  }
  return null
 }
 function lightSword(){
  if(player.flame>0){player.flame=Math.max(player.flame,32);return}
  player.flame=32;sound.sfx('ignite');effects.burst(P().clone().add(new T.Vector3(0,1.3,0)),0xff9a3a,16,1.1)
  say(data.fire.tip?'剑身着火了':'剑身着火了。燃剑可以点燃草地、火盆和荆棘，火焰在雨中和水里会熄灭',data.fire.tip?1.4:4.2);data.fire.tip=1
 }
 // 每次挥剑都会调用。返回附加伤害，供主循环加到敌人身上。
 function strike(pos,face,reach){
  const front=new T.Vector3(pos.x+Math.sin(face)*1.7,pos.y,pos.z+Math.cos(face)*1.7)
  for(const s of sources())if(dist(s.pos,front)<s.r+1||dist(s.pos,pos)<s.r){lightSword();break}
  if(!player.flame&&nearBurning(front.x,front.z,2.2))lightSword()
  if(!(player.flame>0))return 0
  let lit=false
  for(let a=-1;a<=1;a++){
   const x=pos.x+Math.sin(face+a*.5)*Math.min(reach,2.6),z=pos.z+Math.cos(face+a*.5)*Math.min(reach,2.6)
   if(ignite(x,z))lit=true
  }
  touch(front,1.9)
  if(lit&&!data.fire.grass){data.fire.grass=1;say('草地烧起来了。火会顺风蔓延，站在火边起跳能乘热气上升',4)}
  return 9
 }
 // 火碰到机关：点火盆、烧荆棘、点草垛。
 function touch(p,rad){
  for(const s of sites){
   if(dist(s.pos,p)>14)continue
   for(const b of s.braziers||[])if(!s.done&&b.lit<=0&&dist(b.pos,p)<rad+.8){b.lit=isWet()>.3?24:40;sound.sfx('ignite');effects.burst(new T.Vector3(b.pos.x,b.top,b.pos.z),0xffb050,18,1.2);checkBraziers(s)}
   for(const t of s.thorns||[])if(!t.gone&&!t.burn&&dist(t.pos,p)<rad+1){t.burn=.01;sound.sfx('ignite')}
   for(const h of s.hay||[])if(!h.ash&&!h.burn&&dist(h.pos,p)<rad+1){h.burn=.01;sound.sfx('ignite');if(!s.seenHay){s.seenHay=1;say('草垛烧起来了，热气流正往上冲。跳起来展开风翼',3.5)}}
  }
 }
 function checkBraziers(s){
  if(s.braziers.every(b=>b.lit>0)&&!s.done){
   s.done=true;s.seal.visible=false;sound.sfx('solve');announce(s.title+' 已解开','打开宝箱');effects.wave(s.pos,0xffb04a,7,.7)
  }else{
   const n=s.braziers.filter(b=>b.lit>0).length;say('火盆 '+n+' / 3',1.4)
  }
 }
 function openChest(s){
  if(s.chestOpen)return
  s.chestOpen=true;s.done=true;data.fire[s.id]=1;save()
  player.cap+=3;player.hp=player.cap;field.bag.meal+=2
  sound.sfx('treasure');effects.burst(s.chest.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,1,0)),0xffd25a,30,1.6)
  announce('火纹宝箱','生命上限 +3　·　饭团 +2',2.6)
 }
 function near(add){
  for(const s of sites){
   if(s.chestOpen||dist(s.pos,P())>8)continue
   const cp=s.chest.getWorldPosition(new T.Vector3())
   if(Math.abs(P().y-cp.y)>2)continue
   if(s.kind==='brazier'&&!s.done)add(cp,'宝箱被火纹封住了',()=>say('先点燃周围三座火盆',1.8),2.2)
   else if(s.kind==='thorn'&&s.thorns.some(t=>!t.gone))continue
   else add(cp,'打开火纹宝箱',()=>openChest(s),2.3)
  }
 }
 // 支持站在石柱顶上：只有从上方落下时才算地面。
 function floor(x,z,y){
  if(y==null)return -1e9
  for(const s of sites)if(s.kind==='pillar'&&Math.hypot(x-s.pos.x,z-s.pos.z)<3.6&&y>=s.top-.9)return s.top
  return -1e9
 }
 function confine(p){
  for(const o of solids){
   if(o.thorn?.gone)continue
   if(Math.abs(o.x-p.x)>o.r+.6||Math.abs(o.z-p.z)>o.r+.6)continue
   const base=ground(o.x,o.z);if(p.y>base+o.h-.3)continue
   const d=Math.hypot(p.x-o.x,p.z-o.z),r=o.r+.48
   if(d<r){const k=d>1e-4?r/d:1;p.x=o.x+(p.x-o.x)*k;p.z=o.z+(p.z-o.z)*k}
  }
 }
 function draft(p){
  const b=nearBurning(p.x,p.z,3.6);if(b&&p.y<b.y+26)return true
  for(const s of sites)for(const h of s.hay||[])if(h.burn>0&&!h.ash&&dist(h.pos,p)<4.2&&p.y<s.top+5)return true
  for(const s of logs)if(dist(s.pos,p)<3.4&&p.y<s.pos.y+24)return true
  return false
 }
 function hint(){
  for(const s of sites)if(!s.chestOpen&&dist(s.pos,P())<30){o.talk?.(s.title,s.hint);return true}
  return false
 }
 // ---------- 每帧更新 ----------
 function update(dt,t){
  clock+=dt;time.value=t;const wet=isWet(),p=P()
  scorch.player.value.set(p.x,p.y,p.z)
  // 剑火：时间、雨、水都会让它熄灭
  if(player.flame>0){
   player.flame-=dt*(1+wet*3.5)
   if(ground(p.x,p.z)<-.19&&p.y<.2){player.flame=0;say('剑火被水浇灭了',1.4);sound.sfx('fizz')}
   if(player.flame<=0){player.flame=0}
  }
  step+=dt
  if(step>.4){
   const dtStep=step;step=0
   for(const [k,b] of burning){
    b.t+=dtStep*(wet>.3?1.8:1)
    if(b.t<b.life*.7)spreadFrom(b,wet)
    const f=clamp(b.t/b.life)
    paint(k,Math.round(255*clamp(f*1.3)),Math.round(255*clamp(1-f)*(f<.1?f*10:1)))
    if(b.t>=b.life){burning.delete(k);burnt.set(k,clock+200+Math.random()*80);paint(k,255,0)}
    // 草火碰到谜题物件
    if(Math.random()<.3)touch(b,1.6)
   }
   for(const [k,until] of burnt)if(clock>until){burnt.delete(k);paint(k,0,0)}
  }
  upload-=dt;if(dirty&&upload<=0){map.needsUpdate=true;dirty=false;upload=.12}
  // 谜题物件的计时
  for(const s of sites){
   for(const b of s.braziers||[])if(b.lit>0&&!s.done){b.lit-=dt*(1+wet*1.5);if(b.lit<=0){b.lit=0;say('一座火盆熄灭了',1.3);sound.sfx('fizz')}}
   for(const th of s.thorns||[])if(th.burn>0&&!th.gone){
    th.burn+=dt
    th.g.scale.setScalar(Math.max(.05,1-th.burn/2.6));th.g.traverse(m=>{if(m.material&&th.burn>.6)m.material=M.ash})
    if(th.burn>2.6){th.gone=true;th.g.visible=false;for(const x of s.thorns)if(!x.burn&&!x.gone&&dist(x.pos,th.pos)<2.4)x.burn=.01
     if(s.thorns.every(x=>x.gone)&&!s.done){s.done=true;sound.sfx('solve');announce(s.title+' 已解开','打开宝箱')}}
   }
   for(const h of s.hay||[])if(h.burn>0&&!h.ash){
    h.burn+=dt;if(h.burn>28){h.ash=true;h.body.material=M.ash;h.g.scale.y=.35}
   }
   if(!s.seen&&!s.chestOpen&&dist(s.pos,p)<34){s.seen=true;say(s.title+'　·　按 H 查看线索',3)}
  }
  // 站在火里会受伤，敌人也一样
  heatNear=0
  const under=nearBurning(p.x,p.z,1.5)
  if(under&&player.jump<.6){o.harm?.(4,{x:under.x,z:under.z});}
  for(const f of o.foes()){
   if(f.hp<=0||f.dormant||f.big)continue
   if(nearBurning(f.pos.x,f.pos.z,1.6)&&!(f.burn>0)){f.burn=3}
   if(f.burn>0){f.burn-=dt;f.burnTick=(f.burnTick||0)-dt;if(f.burnTick<=0){f.burnTick=.5;o.hit(f,4,false,true)}}
  }
  // 画火焰和烟
  flames.begin();smoke.begin()
  let count=0
  for(const b of burning.values()){
   const d=dist(b,p);if(d<12)heatNear=Math.max(heatNear,1-d/12)
   if(d>140)continue
   const f=clamp(b.t/b.life),s=Math.sin(Math.min(1,f*1.6)*PI*.5)*(1-Math.max(0,f-.75)*4)
   const jx=Math.sin(b.i*12.9+b.j*4.1)*.7,jz=Math.cos(b.i*3.7+b.j*9.3)*.7
   flames.put(b.x+jx,b.y-.1,b.z+jz,.7+s*.5,(.8+s*1.3)*(1+.15*Math.sin(t*9+b.i)),s)
   if(s>.5)flames.put(b.x-jx,b.y-.1,b.z-jz,.5+s*.3,(.5+s*.9)*(1+.2*Math.sin(t*7+b.j)),s*.8)
   if(count++%3===0&&Math.random()<dt*3)puffs.push({x:b.x+(Math.random()-.5),y:b.y+1.4,z:b.z+(Math.random()-.5),age:0})
  }
  for(const tch of torches)if(dist(tch.pos,p)<160)flames.put(tch.pos.x,tch.top-.15,tch.pos.z,.7,1.1+.1*Math.sin(t*11+tch.pos.x))
  for(let i=logs.length-1;i>=0;i--){const s=logs[i];s.t-=dt*(1+wet*2);if(s.t<=0){logs.splice(i,1);continue}
   const k=Math.min(1,s.t/4);for(let j=0;j<3;j++)flames.put(s.pos.x+Math.sin(j*2.1)*.7,s.pos.y,s.pos.z+Math.cos(j*2.1)*.7,1.3,2.2*k+.3*Math.sin(t*9+j),k)
   if(Math.random()<dt*3)puffs.push({x:s.pos.x,y:s.pos.y+2.5,z:s.pos.z,age:0});const d=dist(s.pos,p);if(d<10)heatNear=Math.max(heatNear,1-d/10)}
  for(const s of sites){
   if(dist(s.pos,p)>160)continue
   for(const b of s.braziers||[])if(b.lit>0)flames.put(b.pos.x,b.top-.1,b.pos.z,1.1,1.5+.15*Math.sin(t*10+b.pos.z),s.done?1:clamp(b.lit/6))
   for(const th of s.thorns||[])if(th.burn>0&&!th.gone)flames.put(th.pos.x,th.pos.y,th.pos.z,1.6,2.2*(1-th.burn/3))
   for(const h of s.hay||[])if(h.burn>0&&!h.ash){const k=clamp(h.burn*2)*(h.burn>24?(28-h.burn)/4:1);flames.put(h.pos.x,h.pos.y+.6,h.pos.z,2.2,3.4*k+.4*Math.sin(t*8+h.pos.x),k);if(Math.random()<dt*4)puffs.push({x:h.pos.x,y:h.pos.y+3,z:h.pos.z,age:0})
    if(dist(h.pos,p)<10)heatNear=Math.max(heatNear,1-dist(h.pos,p)/10)}
  }
  // 燃剑：在角色右手附近画三团小火
  if(player.flame>0&&player.body?.root.visible){
   const a=player.face,root=player.body.root.position,k=clamp(player.flame/6)
   const hx=root.x+Math.sin(a+1.2)*.42,hz=root.z+Math.cos(a+1.2)*.42
   for(let i=0;i<3;i++)flames.put(hx+Math.sin(a)*(.25+i*.28),root.y+.85+i*.1,hz+Math.cos(a)*(.25+i*.28),.42,.65+.12*Math.sin(t*14+i),k)
   emberT-=dt;if(emberT<0){emberT=.18;puffs.push({x:hx,y:root.y+1.4,z:hz,age:.5})}
  }
  for(let i=puffs.length-1;i>=0;i--){
   const q=puffs[i];q.age+=dt;q.y+=dt*(2.2+q.age);q.x+=dt*.6
   if(q.age>3.2){puffs.splice(i,1);continue}
   smoke.put(q.x,q.y,q.z,1+q.age*1.4,1+q.age*1.4,clamp(1-q.age/3.2)*clamp(q.age*3))
  }
  while(puffs.length>160)puffs.shift()
  flames.end();smoke.end()
 }
 function pause(){scorch.player.value.set(0,-99,0)}
 function dispose(){
  scorch.map.value.dispose?.();root.removeFromParent();flames.dispose();smoke.dispose();for(const g of geos)g.dispose();for(const m of Object.values(M))m.dispose()
  const blank=new T.DataTexture(new Uint8Array([0,0]),1,1,T.RGFormat);blank.needsUpdate=true;scorch.map.value=blank
 }
 function addTorch(pos,h=2.4){torches.push({pos:pos.clone(),top:pos.y+h})}
 // 临时火堆：被点着的倒树树干，烧一阵就灭，期间能取暖、点剑、形成热气流
 const logs=[]
 function burnSpot(pos,secs=45){logs.push({pos:pos.clone(),t:secs});sound.sfx('ignite')}
 function warmAt(p,r){
  for(const s of sources())if(dist(s.pos,p)<r)return true
  return !!nearBurning(p.x,p.z,r)
 }
 return {burnSpot,get logs(){return logs},update,strike,ignite,touch,draft,floor,confine,near,hint,pause,dispose,sites,addTorch,warmAt,burningAt:(x,z,r)=>!!nearBurning(x,z,r),
  get heat(){return heatNear},get burning(){return burning.size},
  extinguish(){player.flame=0},
  hide(v){root.visible=!v}}
}

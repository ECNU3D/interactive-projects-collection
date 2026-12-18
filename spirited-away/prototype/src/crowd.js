// Cheering oil-house staff on the playable bridge.
import * as T from '../lib/three.module.js'
import {createResident} from './people.js'
import {deck} from './world.js'
import {group,oval,shadow,line,batch,paint,plane,rng,obj,cyl} from './art.js'

const skin='#ffd1a9',red='#ed5751',ink='#433036',brown='#9e6756',rice='#fff6db'
const sides=[-1,1]
function arc(g,c,r,points,n=7){
 const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 return obj(g,new T.TubeGeometry(path,n,r,5),c)
}
function round(g,c,x,y,z,w,h,d){
 const m=obj(g,new T.SphereGeometry(1,22,14),c,x,y,z)
 m.scale.set(w,h,d)
 return m
}
function wavingBaby(root,g,x=-.713,z=-14.32,animate){
 const baby=group(g,x,deck(z)+.012,z)
 baby.scale.setScalar(.897)
 baby.rotation.y=.236
 baby.rotation.z=.097
 const head=group(baby,0,.843,.012)
 head.rotation.z=-.064
 round(head,skin,0,.007,0,.263,.282,.25)
 // A baby-round jaw, dotted blush and creased laughing eyes.
 round(head,skin,0,-.115,.038,.252,.151,.227)
 round(head,skin,0,-.218,.104,.154,.063,.116)
 for(const s of sides){
   oval(head,skin,s*.247,-.066,0,.043,.065,.026)
   oval(head,'#dd8a74',s*.261,-.063,.024,.016,.031,.005)
   arc(head,ink,.006,[[s*.065,-.027,.246],[s*.09,-.015,.238],[s*.119,-.02,.225]])
   arc(head,brown,.0036,[[s*.083,.044,.231],[s*.124,.054,.214],[s*.153,.051,.196]])
   oval(head,'#f3977d',s*.122,-.062,.229,.036,.014,.008).rotation.y=s*.43
   for(let i=0;i<4;i++)line(head,brown,[s*(.102+i*.012),-.054,.247-i*.006],[s*(.105+i*.012),-.072,.246-i*.006],.0014)
   arc(head,brown,.0025,[[s*.052,-.194,.235],[s*.089,-.181,.236],[s*.103,-.16,.234]])
 }
 oval(head,skin,0,-.069,.256,.018,.012,.011)
 oval(head,ink,0,-.123,.263,.071,.026,.008)
 oval(head,'#e97b6b',0,-.133,.269,.055,.014,.005)
 arc(head,brown,.0026,[[-.028,-.171,.25],[0,-.177,.25],[.029,-.17,.25]])
 round(baby,skin,0,.423,0,.302,.299,.252)
 round(baby,red,0,.42,.047,.289,.312,.25)
 const motif=paint(256,256,(c,w,h)=>{
  c.font='bold 230px KaiTi, SimSun, serif';c.textAlign='center';c.lineWidth=8;c.lineJoin='round'
  c.strokeStyle=c.fillStyle='#fff6df';c.strokeText('坊',128,195,224);c.fillText('坊',128,195,224)
 })
 plane(baby,new T.MeshLambertMaterial({map:motif,transparent:true,alphaTest:.36}),0,.47,.304,.341,.325)
 for(const s of sides){
  line(baby,red,[s*.094,.717,.07],[s*.164,.608,.15],.042)
  const waving=s<0
  const elbow=[s*.308,waving?.655:.397,waving?.096:.029],wrist=[s*.385,waving?.834:.375,.174]
  line(baby,skin,[s*.207,.594,.005],elbow,.096,.086)
  oval(baby,skin,...elbow,.09,.091,.088)
  line(baby,skin,elbow,wrist,.082,.054)
  const hand=group(baby,...wrist)
  if(waving&&animate)animate(hand,baby)
  hand.rotation.z=waving?.36:-1.534
  oval(hand,skin,0,.022,.012,.069,.073,.05)
  for(let i=-2;i<=2;i++){
   const tip=[i*.044,.16-.014*i*i,.017]
   line(hand,skin,[i*.024,.05,.019],tip,.018,.012)
   oval(hand,skin,...tip,.013,.014,.013)
  }
  const y=s<0?.067:.087,Z=s<0?.065:-.102
  line(baby,skin,[s*.118,.288,0],[s*.145,y,Z],.123,.083)
  oval(baby,skin,s*.144,y,Z+.037,.088,.069,.114)
  for(let j=-2;j<=2;j++)oval(baby,skin,s*.144+j*.026,y-.008,Z+.131,.019,.027,.026)
 }
 shadow(root,x,deck(z),z,1.29,.76)
 return baby
}

// Playable version of the send-off. Keep the bridge centre clear and set
// each pair of feet on the actual arc of the deck. 047 provides the closer
// view of the smiling staff, 048 the costumes and little Boh's wave.
const confetti=new T.MeshLambertMaterial({vertexColors:true})
function compact(node){
 node.traverse(m=>{
  if(!m.isMesh||m.material.map||m.material.vertexColors)return
  m.geometry=m.geometry.clone()
  const n=m.geometry.attributes.normal,c=m.material.color,v=new Float32Array(3*n.count)
  for(let j=0;j<n.count;j++){
   const shade=.93+.11*n.getY(j)+.04*n.getZ(j)
   v[3*j]=shade*c.r;v[3*j+1]=shade*c.g;v[3*j+2]=shade*c.b
  }
  m.geometry.setAttribute('color',new T.BufferAttribute(v,3))
  m.material=confetti
 })
 return batch(node,false)
}
function bead(node,tint,x,y,z,a,b=a,c=a,n=8){
 const m=obj(node,new T.SphereGeometry(1,n,Math.max(4,n>>1)),tint,x,y,z)
 m.scale.set(a,b,c)
 return m
}
function palm(p,c,x,y,z,s,open=true){
 bead(p,c,x,y,z,.053,.061,.043)
 if(open){
  for(let i=-2;i<=2;i++){
   const f=i===-s*2?.065:.09-.009*i*i
   line(p,c,[x+i*.016,y+.013,z],[x+i*.04,y+f+.03,z+.013],.015,.011,5)
  }
 }else{
  for(let i=-1;i<=1;i++)bead(p,c,x+i*.023,y+.026,z+.021,.024,.036,.024,6)
  bead(p,c,x-s*.026,y+.012,z+.041,.028,.014,.019,6)
 }
}
function innWorker(a,kind,r){
 const v=group(a),elbow=group(a)
 const woman=kind==='woman',frog=kind==='frog',boss=kind==='host'
 const flesh=woman||boss?skin:frog?'#78bd42':r()<.6?'#aea176':'#91855b'
 const coat=woman?['#ef8270','#ffdb66','#86bdd7','#e39d82'][Math.floor(r()*4)]:frog?'#75b8e3':boss?'#f4bd41':rice
 const sash=woman?'#415583':frog?'#cd4756':boss?'#764383':r()<.5?'#856948':'#493536'
 const torso=woman?.178:boss?.319:frog?.204:.282
 const top=woman?.856:.679
 const waving=r()<.5?-1:1
 for(const s of sides){
  bead(v,flesh,.114*s,.122,.004,.081,.114,.078)
  bead(v,sash,.114*s,.052,.034,.098,.049,.137)
  bead(v,0xf4d6a5,.114*s,.019,.035,.104,.017,.142)
 }
 cyl(v,woman?sash:coat,0,.299,0,torso*.86,.28,torso*1.041,14).scale.z=.78
 bead(v,coat,0,top-.134,0,torso*1.074,top-.362,torso*.91,12)
 cyl(v,sash,0,.42,0,torso+.002,.068,torso+.007,14).scale.z=.844
 for(const s of sides){
  line(v,woman?rice:frog?'#d2f4f1':boss?'#d75331':'#d8bfa1',[s*torso*.6,top+.058,.092],[-s*.073,top-.17,torso*.893],.017,.012)
  const z=.044+r()*.054,raised=s===waving||r()>.39,height=top+(raised?.167:.039)+r()*.06
  const x=s*(torso+.113)
  line(v,coat,[s*torso*.66,top-.092,0],[x,height,z],.108,.076)
  line(v,boss?red:rice,[x-s*.007,height-.026,z],[x,height,z],.079,.076)
  const arm=s===waving?elbow:group(v)
  arm.position.set(x,height,z)
  const h=raised?.215:.131
  line(arm,flesh,[0,-.014,0],[s*.036,h,.063],.042,.03,7)
  palm(arm,flesh,s*.04,h+.034,.069,s,r()>.31)
 }
 const head=group(v,0,top+.183,.025)
 if(woman){
  bead(head,'#382129',0,.025,-.054,.162,.203,.151,12)
  bead(head,'#382129',0,.175,-.105,.086,.108,.096)
  bead(head,flesh,0,0,.03,.133,.155,.123,14)
  bead(head,'#402630',0,.13,.048,.132,.047,.087)
  for(const s of sides){
   bead(head,'#45292b',s*.122,.028,.074,.022,.112,.03).rotation.z=s*.12
   arc(head,ink,.005,[[s*.024,.009,.155],[s*.053,.018,.148],[s*.078,.009,.132]],4)
   bead(head,'#f59575',s*.079,-.03,.127,.026,.011,.008)
  }
  bead(head,'#873f38',0,-.049,.143,.046,.026,.009)
  bead(head,red,0,-.058,.151,.031,.014,.007)
  bead(head,rice,0,-.039,.153,.033,.006,.003)
 }else{
  const h=boss?1.15:frog?.84:1
  head.scale.setScalar(h)
  bead(head,flesh,0,.004,0,.269,.192,.22,14)
  bead(head,flesh,0,-.059,.083,.285,.151,.147,14)
  bead(head,frog?'#eac767':'#e1c898',0,-.123,.083,.245,.091,.144,12)
  bead(head,'#452733',0,-.074,.218,.201,.072,.033,12)
  bead(head,rice,0,-.047,.241,.173,.026,.019,12)
  bead(head,'#e17b74',0,-.102,.247,.115,.029,.014,10)
  for(const s of sides){
   bead(head,flesh,s*.161,.093,.095,.088,.083,.092)
   bead(head,rice,s*.155,.086,.17,.049,.05,.026,10)
   bead(head,boss?'#b15f35':ink,s*.151,.085,.194,.022,.024,.011)
   bead(head,rice,s*.151-.006,.094,.204,.007)
   bead(head,brown,s*.031,.024,.218,.008,.006,.004)
   if(boss)arc(head,'#ad5930',.009,[[s*.068,.018,.22],[s*.144,.032,.202],[s*.197,.01,.172]],5)
  }
  if(!frog){
   const cap=boss?'#387f59':r()<.5?'#383549':'#292f43'
   cyl(head,boss?'#72a4be':cap,0,.158,-.017,.162,.047,.182,12)
   obj(head,new T.ConeGeometry(.171,.329,12),cap,.016,.326,-.043).rotation.z=boss?0:(r()-.5)*.72
  }else for(let s of sides)arc(head,'#efcb55',.017,[[s*.02,.134,.156],[s*.061,.164,.094],[s*.126,.156,.036]],5)
 }
 compact(v);compact(elbow)
 return t=>{elbow.rotation.z=.54*Math.sin(t*5.21)*waving;elbow.rotation.x=.266+.18*Math.cos(t*4.07)}
}
function oldMan(a){
 const v=group(a),cloth=0x4d4956,amber=0xecaf79
 for(const s of sides){
  line(v,cloth,[s*.143,.694,0],[s*.227,.082,.011],.102,.071,9)
  bead(v,0x362a32,s*.222,.071,.054,.117,.071,.156)
 }
 bead(v,cloth,0,.817,0,.32,.456,.245,16)
 bead(v,cloth,0,1.09,-.039,.379,.262,.254,14)
 for(let j=0;j<3;j++)bead(v,ink,.011,1.02-.089*j,.236,.018)
 const h=group(v,0,1.386,.079)
 bead(h,amber,0,0,0,.212,.237,.199,16)
 bead(h,amber,0,-.166,.072,.151,.148,.132,14)
 bead(h,ink,0,-.177,.185,.117,.096,.047,12)
 bead(h,red,0,-.21,.224,.088,.035,.018)
 bead(h,rice,0,-.245,.209,.076,.016,.017)
 line(h,ink,[-.081,.065,.192],[.081,.065,.192],.008)
 for(const s of sides){
  bead(h,amber,s*.204,.01,0,.051,.083,.044)
  bead(h,0x252032,s*.106,.063,.169,.074,.068,.035,12)
  bead(h,0xad9fcc,s*.106-.013,.086,.202,.026,.018,.009)
  line(h,ink,[s*.136,.057,.187],[s*.211,.038,.021],.008)
  bead(h,0x65554d,s*.124,-.084,.189,.173,.054,.077,10).rotation.z=-s*.19
  for(let j=0;j<17;j++){
   const f=j/16
   line(h,[0x76685e,0x584c48,0x86766a][j%3],[s*(.031+f*.102),-.056,.234],[s*(.059+f*.274),-.156-.058*Math.sin(f*3.4)+.119*f*f,.26-.133*f*f],.032,.001,6)
  }
 }
 bead(h,amber,0,.01,.222,.081,.082,.081,12)
 const hands=[]
 for(const s of sides)for(let j=0;j<3;j++){
  const e=group(a,s*(.427+j*.037),.619+j*.346,.03)
  line(v,cloth,[s*.209,.679+j*.219,0],e.position.toArray(),.092,.065)
  bead(v,cloth,...e.position.toArray(),.068)
  const h=[.019,.245,.49][j],x=s*(.31-.104*j)
  line(e,cloth,[0,0,0],[x,h,.091],.065,.047)
  palm(e,amber,x,h+.037,.103,s,j===2)
  compact(e);hands.push([e,j,s])
 }
 compact(v)
 return t=>{for(const [e,j,s] of hands)e.rotation.z=s*(.178+.233*Math.sin(4.84*t+1.3*j+2*s))}
}
export function createFarewell(){
 const root=group(),r=rng(47048),moves=[],shade=group(root)
 root.name='油屋の見送り'
 const babyGroup=group(root)
 let hand
 const baby=wavingBaby(shade,babyGroup,-2.46,-13.18,h=>{hand=h})
 baby.rotation.y=1.409
 baby.remove(hand);compact(baby);baby.add(compact(hand))
 moves.push(t=>{
  hand.rotation.z=.37+.52*Math.sin(6.09*t)
  baby.rotation.z=.055+.047*Math.sin(t*3.13)
  baby.rotation.y=1.409+.229*Math.cos(2.7*t)
 })
 const lin=createResident(2)
 root.add(lin.root)
 lin.root.position.set(-2.49,deck(-14.53),-14.53)
 lin.root.rotation.y=1.414
 const arms=lin.root.getObjectByName('上身').children.filter(j=>j.name==='肩')
 moves.push(t=>{
  lin.update(t)
  for(let arm of arms){
   const s=Math.sign(arm.position.x)
   arm.rotation.set(.102,0,s*(2.34+.234*Math.sin(t*4.23+s)))
   arm.getObjectByName('肘').rotation.set(-.307,0,s*(.47+.384*Math.sin(t*6.4+1.4*s)))
  }
 })
 shadow(shade,-2.49,deck(-14.53),-14.53,1,.76)
 const left=[['kamaji',-16,1],['woman',-17.37,1.16],['staff',-18.54,1.08],['staff',-19.76,.97]]
 const right=[['frog',-13.27,.85],['woman',-14.26,1.13],['host',-15.49,1.21],['staff',-16.78,1.01],['woman',-17.8,1.14],['staff',-18.99,1.12],['staff',-20.02,.96]]
 for(const s of sides)for(const [kind,z,k] of s<0?left:right){
  const x=s*(2.503+.063*r()),y=deck(z),a=group(root,x,y,z)
  a.name=kind==='kamaji'?'釜爺':kind==='frog'?'青蛙':'油屋'
  const angle=-s*(1.25+.516*r()),phase=r()*6.28,rate=2.65+r()*1.49
  const move=kind==='kamaji'?oldMan(a):innWorker(a,kind,r)
  shadow(shade,x,y,z,1.29,.75)
  moves.push(t=>{
   a.rotation.y=angle+.087*Math.sin(2.218*t+phase)
   a.rotation.z=.041*Math.sin(rate*t+phase)
   a.scale.set(k,k*(1+.018*Math.sin(rate*t+phase)),k)
   a.position.y=y+.048*Math.max(0,Math.sin(t*rate+phase))**3
   move(t+phase)
  })
 }
 batch(shade,false)
 function update(t){for(const move of moves)move(t)}
 update(0)
 return {root,update}
}

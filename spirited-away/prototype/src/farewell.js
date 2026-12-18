// Closing bridge tableau, composed from chihiro048.jpg, isolated from play.
import * as T from '../lib/three.module.js'
import {createTraveler} from './people.js'
import {deck} from './world.js'
import {group,oval,shadow,line,batch,paint,plane,rng,obj} from './art.js'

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
function runningChild(root){
 const actor=createTraveler(true),child=actor.root
 root.add(child)
 actor.update(.084,1)
 const x=.602,z=-13.467
 child.position.set(x,deck(z)+.003,z)
 child.rotation.y=-.201
 const hips=child.getObjectByName('重心')
 hips.rotation.set(0,-.14,.012)
 hips.position.set(.015,.671,0)
 const body=child.getObjectByName('上身')
 body.rotation.set(.205,.231,-.314)
 const head=child.getObjectByName('头部')
 head.rotation.set(.028,-.216,.197)
 // Wind and the lifted thigh push the loose hem up at the leading hip.
 const folds=body.children.find(m=>m.isMesh).geometry
 const p=folds.attributes.position
 for(let i=0;i<72;i++){
   const lift=Math.max(0,Math.min(1,.65-p.getX(i)*5))*Math.max(0,.48+p.getZ(i)*4)
   const falloff=i<48?1:.55
   p.setY(i,p.getY(i)+falloff*.032*lift)
   p.setX(i,p.getX(i)-falloff*.032*lift)
   p.setZ(i,p.getZ(i)+falloff*.025*lift)
 }
 folds.computeVertexNormals()
 const ribbon=child.getObjectByName('马尾')
 ribbon.rotation.set(.691,.11,-1.01)
 ribbon.scale.set(1.08,1.19,1.18)
 // Balance on the leading heel, with the trailing knee folded backwards.
 for(const limb of hips.children.filter(o=>o.name==='髋')){
   const lead=limb.position.x<0
   limb.rotation.set(lead?-.437:.347,lead?.33:-.15,lead?-.016:-.32)
   const knee=limb.getObjectByName('膝')
   knee.rotation.set(lead?.075:1.17,0,lead?.04:-.097)
   const shoe=knee.getObjectByName('踝')
   shoe.rotation.set(lead?-.399:.31,lead?.184:.05,0)
 }
 for(const arm of body.children.filter(o=>o.name==='肩')){
   const raised=arm.position.x>0
   arm.rotation.set(raised?-1.017:.318,0,raised?.751:-.836)
   const elbow=arm.getObjectByName('肘')
   // Orient the forearms in world space so the raised fist clears her cheek.
   const up=raised?new T.Vector3(-.106,.99,.06):new T.Vector3(-.82,-.418,-.25)
   const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),up.normalize())
   elbow.quaternion.copy(arm.getWorldQuaternion(new T.Quaternion()).invert().multiply(q))
   elbow.scale.y=raised?.938:1
   if(raised){
     elbow.position.y=-.249
     const cuff=group(elbow)
     oval(cuff,skin,0,-.005,0,.037,.041,.036)
     batch(cuff)
     const fist=group(elbow,0,-.183,0)
     oval(fist,skin,0,0,0,.034,.039,.039)
     for(let k=0;k<4;k++)oval(fist,skin,.015*k-.023,-.012,-.022,.011,.021,.013)
     batch(fist)
   }
 }
 shadow(root,x+.086,deck(z),z,1.37,.58)
}
function wavingBaby(root,g){
 const z=-14.32,x=-.713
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
}

export function farewell(){
 const root=group(),g=group(root),r=rng(48)
 runningChild(root)
 wavingBaby(root,g)
 function worker(x,y,z,s,human=false){
  const a=group(g,x,y,z)
  a.scale.setScalar(s)
  a.rotation.z=(r()-.5)*.28
  a.rotation.y=-Math.sign(x)*r()*.47
  if(human){
    const cloth=['#ef8d71','#e3ce68','#93a7b9','#b94b43'][(r()*4)|0]
    oval(a,'#394860',0,.358,0,.212,.371,.157)
    oval(a,cloth,0,.709,0,.183,.249,.152)
    line(a,rice,[-.137,.883,.077],[.073,.656,.151],.02)
    line(a,rice,[.137,.883,.077],[-.061,.635,.151],.02)
    oval(a,ink,0,1.043,-.058,.167,.227,.17)
    oval(a,skin,0,1.006,.047,.126,.151,.132)
    oval(a,ink,0,1.119,.05,.144,.079,.109)
    oval(a,brown,0,.949,.169,.051,.04,.009)
    oval(a,'#f68a78',0,.934,.178,.038,.019,.008)
    for(const k of sides){
      arc(a,ink,.006,[[k*.021,1.016,.175],[k*.054,1.026,.172],[k*.081,1.014,.157]],4)
      const v=1.21+r()*.242
      line(a,cloth,[k*.13,.818,0],[k*.284,1.021,.029],.098,.072)
      line(a,skin,[k*.284,1.021,.029],[k*.385,v,.1],.039,.03)
      oval(a,skin,k*.39,v,.104,.041,.059,.036)
      for(let j=-1;j<=1;j++)line(a,skin,[k*.39+j*.023,v,.103],[k*.4+j*.043,v+.101,.107],.012,.005)
    }
    return
  }
  const olive=r()<.55?'#94896a':'#666342',coat=r()<.3?'#40557b':'#514540'
  oval(a,coat,0,.448,0,.305,.346,.227)
  oval(a,'#f2e4c7',0,.436,.127,.229,.287,.16)
  oval(a,rice,0,.501,.132,.225,.178,.17)
  oval(a,olive,0,.856,.015,.274,.179,.217)
  oval(a,'#e6d7b2',0,.76,.116,.257,.102,.138)
  oval(a,ink,0,.782,.241,.168,.052,.028)
  if(r()<.37){
    oval(a,rice,0,.787,.261,.143,.032,.012)
    for(let tooth=-2;tooth<3;tooth++)line(a,brown,[tooth*.044,.763,.272],[tooth*.044,.809,.272],.0029)
  } else {
    oval(a,'#e8957d',0,.76,.267,.101,.019,.009)
    oval(a,rice,0,.803,.267,.128,.013,.007)
  }
  obj(a,new T.ConeGeometry(.174,.317,10),coat,0,1.095,-.064).rotation.z=(r()-.5)*.4
  for(const k of sides){
    oval(a,olive,k*.158,.934,.103,.076,.075,.088)
    oval(a,rice,k*.156,.937,.178,.039,.041,.026)
    oval(a,ink,k*.151,.939,.201,.016,.019,.009)
    oval(a,ink,k*.031,.865,.223,.009,.009,.007)
    const v=.74+r()*.546
    line(a,coat,[k*.205,.637,.006],[k*.372,v,.018],.118,.062)
    oval(a,olive,k*.374,v,.018,.062,.076,.058)
    for(let i=-1;i<=1;i++)line(a,olive,[k*.379+i*.027,v,.014],[k*.401+i*.067,v+.115,.019],.018,.009)
    oval(a,olive,k*.14,.092,.065,.108,.072,.127)
  }
 }
 for(let k=0;k<9;k++)worker(-2.49+.625*k,.04,-21.46-r()*.37,.92+r()*.42,k===1||k===6)
 for(const s of sides)for(let k=0;k<8;k++){
   const x=3.88+.638*k
   worker(s*x,2.615,-23.09-r()*.442,1.095+r()*.36,k===2||k===5)
 }
 batch(g)
 return root
}


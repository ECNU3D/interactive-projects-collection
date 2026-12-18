import * as T from '../lib/three.module.js'
import {V,group,box,oval,cyl,plane,line,PI,mat,obj,shadow,halo,paint,patina,batch,rng,plaque,fadeTex} from './art.js'
const iron='#4a4440', frame='#76513a', wood='#56352e', yellow=new T.MeshLambertMaterial({color:'#edbd6c',emissive:'#f7bb66',emissiveIntensity:.46})
function makeTrain(parent){
 const outer=group(parent),cab=group(parent)
 const panes=new T.MeshLambertMaterial({color:'#525467',emissive:0xc6b1bf,emissiveIntensity:.2})
 const brass='#d7ac6b',apron=new T.MeshLambertMaterial({color:'#ce7556',emissive:'#e07554',emissiveIntensity:.32})
 for(let sign of [1,-1]){
  let wagon=group(outer,7.5*sign,0,0)
  if(sign===-1)wagon.rotation.y=PI
  box(wagon,iron,0,.43,0,14.72,.26,3.07)
  box(wagon,apron,-.04,.97,0,14.58,1.05,3)
  box(wagon,yellow,-.08,1.96,0,14.54,1.67,2.992)
  box(wagon,wood,-.06,2.826,0,14.7,.115,3.08)
  box(wagon,'#ba6044',-.06,2.92,0,14.3,.164,2.89)
  line(wagon,'#ac654b',[-7,2.924,-1.35],[7,2.924,-1.35],.09)
  for(let x=-6;x<=6;x+=2.4)box(wagon,iron,x,3.05,0,1.3,.12,1.08)
  // Rounded sloping ends of the coupled electric cars.
  box(wagon,apron,7.26,.89,0,.42,.78,2.87).rotation.z=.09
  box(wagon,yellow,7.14,1.93,0,.39,1.63,2.91).rotation.z=.2
  for(const s of [-1,1]){
   let wall=group(wagon,0,0,s*1.504)
   for(let j=0;j<15;j++){
    let x=-6.69+j*.932
    if(j===1||j===13){
     box(wall,wood,x,1.56,s*.009,.91,2.08,.03)
     box(wall,yellow,x,1.57,s*.027,.83,2.02,.03)
     box(wall,frame,x,2.03,s*.047,.63,.85,.021)
     box(wall,panes,x,2.03,s*.065,.55,.76,.018)
     box(wall,frame,x,1.05,s*.071,.68,.78,.02)
     box(wall,yellow,x,1.05,s*.088,.61,.704,.018)
     box(wall,iron,x+.24,1.28,s*.11,.072,.16,.058)
    }else{
     box(wall,wood,x,2.043,s*.008,.83,.952,.041)
     box(wall,brass,x,2.044,s*.03,.768,.896,.023)
     box(wall,panes,x,2.043,s*.045,.706,.835,.018)
     for(let k=-2;k<3;k++)box(wall,'#8d412e',x+k*.168,.88,s*.014,.017,.68,.019)
    }
   }
   for(let y of [.5,1.42,2.62])box(wall,frame,0,y,s*.037,14.6,.045,.062)
   for(const x of [-5,-3.98,4,5.02]){
    let wheel=cyl(wagon,iron,x,.345,s*1.16,.329,.18,.329,20);wheel.rotation.x=PI/2
    cyl(wagon,wood,x,.345,s*1.27,.158,.058).rotation.x=PI/2
   }
   box(wagon,panes,7.338,2.092,s*.68,.04,.918,1.14).rotation.z=.2
   box(wagon,frame,7.488,1.224,s*.64,.07,.062,1.258)
   oval(wagon,'#fff6c4',7.541,.975,s*.874,.09,.125,.125)
  }
 }
 box(outer,iron,0,1.43,0,.3,2.12,2.68)
 batch(outer,false)
 // Interior in real scale. The passenger-side wall remains behind the camera.
 const ox=-7.5
 box(cab,'#4a3631',ox,.45,0,14.9,.14,3.3)
 for(let x=-14.94;x<-.12;x+=.265)box(cab,'#342521',x,.526,0,.012,.011,3.24)
 box(cab,'#e9c896',ox,2.99,0,14.96,.12,3.25)
 const leather=paint(1024,256,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h)
  for(const [y,v] of [[0,'#6b292c'],[.025,'#bd6a6a'],[.06,'#9a444b'],[.56,'#8c343c'],[.87,'#752e33'],[.99,'#4d2226'],[1,'#391d20']])grad.addColorStop(y,v)
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  const r=rng(368)
  for(let j=0;j<4900;j++){c.fillStyle=j%2?'#50283312':'#ffc0970e';c.fillRect(r()*w,r()*h,r()*6,.9+r()*1.5)}
 })
 leather.wrapS=T.RepeatWrapping;leather.repeat.x=6
 const cushions=mat(leather),oak=patina('#504031','wood',158),cord='#42232d'
 for(const side of [-1,1]){
  const wz=1.566*side,sz=1.228*side
  box(cab,wood,ox,1.023,wz,14.94,1.076,.129)
  box(cab,wood,ox,2.71,wz,14.96,.5,.16)
  box(cab,oak,ox,1.572,wz,14.94,.09,.203)
  box(cab,'#382d2a',ox,.733,sz,12.6,.41,.493)
  for(let i=0;i<20;i++){
   const x=-13.48+i*.63
   box(cab,frame,x,.72,sz-.25*side,.608,.275,.014)
   box(cab,'#463229',x,.72,sz-.26*side,.589,.256,.019)
   box(cab,'#887053',x,.616,sz-.272*side,.546,.006,.003)
  }
  box(cab,cushions,ox,.923,sz,12.64,.137,.516)
  line(cab,'#873d42',[-13.82,.933,sz-side*.258],[-1.18,.933,sz-side*.258],.057,.057,18)
  box(cab,cushions,ox,1.244,side*1.38,12.64,.555,.16).rotation.x=side*.128
  line(cab,'#894147',[-13.82,1.502,side*1.415],[-1.18,1.502,side*1.415],.081)
  for(const [y,z] of [[.967,.924],[.864,.954],[1.006,1.238],[1.566,1.363]]){
   line(cab,cord,[-13.82,y,side*z],[-1.18,y,side*z],.006)
  }
  for(let i=0;i<13;i++){
   let x=-14.746+i*1.15
   box(cab,oak,x,2.014,wz,.137,1.026,.17)
   box(cab,iron,x,2.055,wz-side*.096,.092,1.01,.015)
   for(const s of [-1,1]){
    box(cab,'#998466',x+s*.055,2.02,wz-side*.092,.007,.875,.036)
    box(cab,'#342825',x+s*.079,2.02,wz-side*.02,.019,.875,.052)
   }
   box(cab,iron,x+.576,1.613,wz-.062*side,1.035,.032,.084)
   box(cab,'#b9a076',x+.576,1.63,wz-.105*side,.999,.007,.008)
   box(cab,'#3a3029',x+.576,1.618,wz-.14*side,.09,.022,.056)
  }
  const ringZ=side*.79
  for(let x=-14.50;x<-.28;x+=.369){
   box(cab,'#574439',x,2.548,ringZ,.044,.352,.028)
   box(cab,'#80654c',x,2.378,ringZ,.061,.059,.047)
   cyl(cab,iron,x,2.369,ringZ,.038,.011)
   obj(cab,new T.TorusGeometry(.068,.011,8,28),'#c9b99e',x,2.288,ringZ)
  }
  line(cab,iron,[-14.9,2.66,side*.79],[-.1,2.66,side*.79],.022)
 }
 for(const x of [-14.94,-.06]){
  box(cab,wood,x,1.73,0,.089,2.5,3.18)
  box(cab,'#ab7754',x+(x<-1?.06:-.06),1.61,0,.082,2.17,1.28)
  box(cab,'#293b3f',x+(x<-1?.11:-.11),2,0,.04,.92,1)
 }
 const spirit=new T.MeshBasicMaterial({transparent:true,opacity:.773,color:'#121722',depthWrite:false})
 const jacket=new T.MeshBasicMaterial({transparent:true,opacity:.769,color:'#1e1f2e',depthWrite:false})
 const pen='#201c25'
 for(const x of [-11.61,-9.01,-5.455,-2.83]){
  const person=group(cab,x,0,-1.072)
  person.scale.set(.94,1.024,.94)
  const stripe=(c,r,pts)=>obj(person,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),9,r,4),c)
  oval(person,spirit,0,1.358,0,.31,.447,.208)
  oval(person,spirit,0,1.896,.028,.177,.205,.161)
  cyl(person,spirit,0,1.95,.029,.279,.023,.279,32).scale.z=.87
  cyl(person,spirit,0,2.046,.037,.13,.18,.18,18)
  cyl(person,spirit,0,1.994,.037,.169,.051,.185,18)
  for(let s of [-1,1]){
   const arm=oval(person,jacket,s*.278,1.376,.062,.117,.339,.133)
   arm.rotation.z=s*.159
   line(person,jacket,[s*.324,1.134,.059],[s*.239,1.112,.327],.111,.082)
   oval(person,spirit,s*.218,1.076,.348,.087,.081,.056)
   line(person,jacket,[s*.114,1.064,-.011],[s*.221,1.038,.396],.132,.12,16)
   line(person,jacket,[s*.221,1.038,.395],[s*.194,.607,.42],.12,.089,16)
   oval(person,spirit,s*.187,.581,.493,.096,.067,.155)
   stripe(pen,.005,[[.064*s,1.733,.133],[.169*s,1.59,.162],[.11*s,1.557,.197],[.154*s,1.481,.19],[s*.012,1.301,.222]])
   stripe(pen,.004,[[.18*s,1.086,.51],[.25*s,1.039,.511],[.223*s,.992,.511]])
  }
  for(const h of [1.405,1.31,1.214])oval(person,spirit,0,h,.208,.015,.017,.009)
 }
 // Near shoulder of a passenger in the opposite row.
 const foreground=group(cab,-7.499,0,.157)
 const wrap=new T.MeshBasicMaterial({color:'#151419',transparent:true,opacity:.85,depthWrite:false})
 oval(foreground,wrap,0,1.136,0,.406,.512,.279).rotation.z=.46
 oval(foreground,wrap,-.078,1.531,-.063,.352,.215,.238)
 oval(foreground,wrap,.229,1.045,-.083,.419,.213,.19).rotation.z=-.47
 // The mouse faces the sea with its tail curled over the window frame.
 const mouse=group(cab,-7.345,1.619,-1.429)
 oval(mouse,'#b5a6ac',0,.090,0,.073,.094,.063)
 oval(mouse,'#cec2c0',0,.16,-.009,.06,.057,.051)
 for(let s of [-1,1]){
  oval(mouse,'#ac858c',s*.048,.199,-.009,.019,.024,.012)
  oval(mouse,'#eac4b0',s*.066,.093,0,.016,.021,.012)
  oval(mouse,'#aa939a',s*.04,.012,.015,.027,.014,.017)
 }
 obj(mouse,new T.TubeGeometry(new T.CatmullRomCurve3([V(.018,.056,.055),V(.038,.027,.062),V(.083,.064,.054),V(.067,.109,.055)]),13,.0055,5),'#b57675')
 oval(cab,iron,-7.224,1.875,-1.435,.023,.037,.026)
 for(const s of [-1,1]){
  oval(cab,iron,-7.224+s*.028,1.914,-1.44,.012,.037,.008).rotation.z=-s*.59
  line(cab,iron,[-7.224,1.874,-1.43],[-7.224+s*.047,1.86,-1.43],.004)
  line(cab,iron,[-7.224,1.848,-1.43],[-7.224+s*.018,1.826,-1.43],.003)
 }
 batch(cab,false)
 return {cab,outer,panes}
}
function boatModel(parent){
 const g=group(parent),tub=group(g)
 cyl(tub,'#94663e',0,.11,0,1.45,.14,1.431,36)
 box(tub,'#a67d4c',.51,.503,-.34,1.488,.089,.46)
 for(const limb of [0,.916])box(tub,'#6d553a',limb,.271,-.34,.083,.46,.361)
 const planks=[patina('#b89a69','wood',9),patina('#bfab7a','wood',153),patina('#ba9d6e','wood',23)]
 for(let j=0;j<42;j++){
  const a=j*2*PI/42
  let b=group(tub,1.45*Math.sin(a),.42,1.45*Math.cos(a));b.rotation.y=a
  box(b,planks[j%3],0,0,0,.212,.74,.071).rotation.x=.119
 }
 for(let h of [.14,.484,.51])obj(tub,new T.TorusGeometry(1.467+(h-.42)*.119,.032,6,48),'#796040',0,h,0).rotation.x=PI/2
 batch(tub)
 const oar=group(g,-.8,1.26,.52)
 cyl(oar,frame,0,0,0,.017,3.1,.022)
 box(oar,'#997446',0,-1.28,0,.155,.657,.044)
 oar.rotation.z=-.65
 return {g,oar}
}
export function createJourney(){
 const root=group(),coach=group(root),train=makeTrain(coach),boat=boatModel(root)
 const staticBits=group(root)
 const cliff=patina('#978573','stone'),r=rng(6874)
 const moss=patina('#686e54','stone'),oxide=patina('#675a54','stone')
 const metal=patina('#534e51','stone')
 // The waterway is only visible on the approach. Its far walls clear the rail line.
 const canal=group(root)
 for(const s of [-1,1]){
  for(let j=0;j<18;j++){
   const z=17+j*1.71
   const h=7.3+r()*.4
   box(canal,cliff,s*(9+r()*.21),h/2-.48,z,1.4,h,1.73)
   for(let k=0;k<10;k++){
    let height=h*(.21+r()*.78)
    box(canal,k%5===0?moss:k%2?cliff:oxide,s*(8.3+r()*.27),h-.48-height*.5,z+.17*k-.8,.31+r()*.16,height,.154+r()*.06)
   }
   if(s<0&&j>3){
    box(canal,'#756054',s*8.97,6.05,z,1.94,11.44,1.72)
    for(let i=0;i<3;i++){
     box(canal,'#423734',-7.95,2.45+3.54*i,z,.15,1.8,1.41)
     box(canal,'#536467',-7.858,2.45+3.54*i,z,.054,1.5,1.21)
     for(const off of [-.378,0,.378])box(canal,'#3e3433',-7.813,2.45+3.54*i,z+off,.054,1.52,.037)
     box(canal,'#664f44',-7.77,3.59+3.54*i,z,.86,.19,1.705)
    }
    if(j%3===0)cyl(canal,'#584341',-7.57,5.08,z-.75,.167,11.85)
   }
   box(canal,'#568654',s*9.1,h-.43,z,2.29,.157,1.73)
   oval(canal,j%2?'#547649':'#679356',s*9.31,h-.25,z,.8+r(),.5+r()*.8,1.86)
  }
  for(let z of [23,37]){
   cyl(canal,'#74736c',s*6.37,2.27,z,.75,5,.95)
   cyl(canal,'#82817c',s*6.37,5.026,z,.55,3.6,.75)
   oval(canal,'#777873',s*6.37,6.77,z,.55,.324,.55)
   for(let j=0;j<3;j++)box(canal,'#45433c',s*6.37+(j-1)*.274,5.9,z+.507,.089,.515,.121)
  }
 }
 for(let z of [23,37]){
  line(canal,metal,[-8.8,4.04,z],[8.8,4.04,z],.528,.528,24)
  line(canal,iron,[-6.2,3.21,z],[6.2,3.21,z],.055)
  for(const s of [-1,1]){
   line(canal,iron,[s*6.39,1.1,z],[s*4.75,3.675,z],.09)
   for(const y of [1.2,2.01,3.3,3.45,4.75])cyl(canal,'#665f58',s*6.37,y,z,.931-y*.04,.067)
   for(let i=0;i<5;i++)cyl(canal,'#4a4544',s*(6.37-.495),3.75+i*.56,z+.63,.05,.44)
  }
  for(let j=-6;j<=6;j++)line(canal,'#403c35',[j-.04,4.04,z],[j+.04,4.04,z],.582,.582,24)
 }
 // Flanged joints and multiple runs of pipework in 040.
 const duct=patina('#625851','stone',74)
 for(let z of [23,37]){
  for(const y of [3.35,3.47]){
   line(canal,iron,[-6.45,y,z-.32],[6.45,y,z-.32],.042,.042,8)
   line(canal,'#302a2c',[-6.45,y,z+.23],[6.45,y,z+.23],.038,.038,8)
  }
  for(let j=-6;j<=6;j++){
   for(let n=0;n<12;n++){
    let angle=n*PI/6
    line(canal,duct,[j-.074,4.04+.553*Math.sin(angle),z+.553*Math.cos(angle)],[j+.069,4.04+.553*Math.sin(angle),z+.553*Math.cos(angle)],.031,.031,6)
   }
  }
 }
 for(let x=1;x<15;x++){
  let h=6.9+r()*.57
  box(canal,cliff,x+1.68,h/2-.55,15,1.08,h,2.19+r())
  for(let i=0;i<7;i++)box(canal,i%2?oxide:cliff,x+1.26+i*.156,h-.6-r()*.94,16.37+r()*.17,.132,.31+r()*1.33,.25)
  oval(canal,'#568953',x+1.6,h-.543,15,.92,.197,1.62)
  oval(canal,x%2?'#4e8151':'#356a4b',x+1.92,h-.31,14.87,.86,.637+r()*.46,1.04)
 }
 batch(canal)
 const steam=[]
 const whiff=paint(128,128,(c,w)=>{
  const r2=rng(40)
  for(let j=0;j<32;j++){
   const x=35+r2()*56,y=31+r2()*62
   const h=c.createRadialGradient(x,y,0,x,y,26)
   h.addColorStop(0,'#fffaf778');h.addColorStop(1,'#f2ede300');c.fillStyle=h
   c.fillRect(x-26,y-26,52,52)
  }
 })
 for(const x of [-4.7,4.12])for(let i=0;i<6;i++){
  const puff=new T.Sprite(new T.SpriteMaterial({map:whiff,depthWrite:false,transparent:true,color:'#efe8df'}))
  root.add(puff);steam.push({x,puff,i})
 }
 for(const sx of [0,111]){
  const w=sx?17:25
  box(staticBits,'#7f5d42',sx,.129,3.55,w,.228,3.46)
  for(let j=0;j<w*2;j++)box(staticBits,j%2?'#b48a5c':'#b99463',sx-w/2+j*.5+.25,.26,3.55,.485,.082,3.46)
  for(let s of [-1,1]){
   for(let j=1;j<w/2;j+=1.75)box(staticBits,frame,sx+j*s,.52,5.105,.079,1.12,.077)
   for(let y of [.64,.99])box(staticBits,frame,sx+s*(w/4+.5),y,5.105,w/2-1,.042,.056)
  }
  box(staticBits,frame,sx+4,1.28,4.93,.12,2.42,.14)
  plaque(staticBits,sx?'沼の底':'油　屋',sx+4,2.1,5.02,1.61,.662,'#ffedc9','#484339')
  plaque(staticBits,sx?'沼の底':'油　屋',sx+4,2.1,4.85,1.61,.662,'#ffedc9','#484339').rotation.y=PI
 }
 box(staticBits,'#476776',60,-.12,0,335,.116,2.65)
 for(const s of [-1,1])box(staticBits,'#7d8b87',60,.027,s*.74,337,.081,.098)
 for(let i=0;i<370;i++)box(staticBits,'#566667',-89+i*.83,.011,0,.163,.045,2.39)
 const islands=group(root)
 for(let i=0;i<11;i++){
  const sign=-1
  const x=i*19-34,z=(67+r()*24)*sign
  oval(islands,'#4e7465',x,-1.2,z,3+r()*5,1.51,4.3)
  for(let k=0;k<9;k++){oval(islands,k%2?'#527363':'#73894e',x+r()*6-3,.61,z+r()*3,1.4,.81+r()*1.31,1.61)}
  if(i%3===0){
    box(islands,'#86452e',x,1.63,z,3.4,2,2.27)
    box(islands,'#414854',x,2.74,z,4.3,.435,3.2)
  }
 }
 batch(staticBits,false);batch(islands,false)
 const reflection=train.outer.clone()
 reflection.scale.y=-1;reflection.position.y=-.055
 reflection.traverse(m=>{if(!m.isMesh)return; m.material=m.material.clone();m.material.transparent=true;m.material.opacity=.36;m.material.depthWrite=false;m.material.depthTest=false;m.material.fog=true;m.material.color.lerp(new T.Color('#69689a'),.64);m.material.emissiveIntensity=.035})
 coach.add(reflection)
 const wakes=[]
 for(let k=0;k<4;k++){
  let m=obj(root,new T.RingGeometry(.979,1,62),new T.MeshBasicMaterial({color:'#e5fff8',transparent:true,opacity:.45,side:T.DoubleSide,depthWrite:false}));m.rotation.x=-PI/2;wakes.push(m)
 }
 const railPosts=group(root)
 for(const sx of [0,111]){
  for(let j=-18;j<=18;j++)box(railPosts,'#edd094',sx+j,.562,-2.59,.064,1.241,.064)
  for(const h of [.272,.55,1.03])box(railPosts,'#efdba5',sx,h,-2.59,36.1,.061,.061)
 }
 for(let i=0;i<5;i++){
  let x=i*48-36
  line(railPosts,'#b2a078',[x,.03,-2.62],[x,6.65,-2.62],.063,.043)
  line(railPosts,frame,[x-.58,6.16,-2.62],[x+.58,6.16,-2.62],.045)
  for(const s of [-1,1])cyl(railPosts,'#534849',x+s*.403,6.233,-2.62,.058,.167)
 }
 batch(railPosts,false)
 const interiorLight=new T.PointLight('#fff8ee',.38,4)
 interiorLight.position.set(-6.55,2.32,.34);coach.add(interiorLight)
 const bulbs=[-1,1].map(s=>halo(coach,15.092,.964,s*.93,1.61,'#ffe1a3'))
 function update(t,mode,x,z,n){
  coach.position.x=x
  canal.visible=boat.g.visible=mode==='boat'
  railPosts.visible=mode==='side'
  train.cab.visible=interiorLight.visible=mode==='seat'
  train.outer.visible=mode!=='seat'
  reflection.visible=mode==='side';islands.visible=mode!=='side'
  train.panes.emissiveIntensity=n*.159+.025
  boat.g.position.set(0,-.025+.035*Math.sin(t*2),z)
  boat.g.rotation.z=Math.sin(1.64*t)*.018
  for(const {x,puff,i} of steam){
   const p=(t*.53+i*.167)%1
   puff.visible=mode==='boat';puff.material.opacity=.51*(1.-p)
   puff.position.set(x+.36*Math.sin(p*3.93+x),4.23+p*2.05,37.44+.47*p)
   puff.scale.setScalar(.53+p*1.91)
  }
  wakes.forEach((m,j)=>{let s=(j*.25+t*.39)%1;m.visible=boat.g.visible;m.scale.setScalar(1.5+s*1.78);m.position.set(0,.029,z+s*2.4);m.material.opacity=(1-s)*.53})
  bulbs.forEach(b=>{b.visible=mode!=='seat';b.material.opacity=n*.81+.16})
 }
 return {root,update,oar:boat.oar}
}

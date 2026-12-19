import {buildDistrict} from './town-district.js'
import * as T from 'three';
const {abs,sin,cos,atan2,min,max,hypot,PI,floor}=Math, TAU=2*PI;
const white='#ffffea',wood='#934d31',oak='#56344b',navy='#233052',ink='#161e37',rose='#fb64a0',aqua='#4af6ed',lime='#c9ee4b';
const colors=['#f3513d','#2fb8b0',rose,'#7962cf','#ffc933','#459bea','#a6ce35'];
const accents=[
 ['#f45631','#4288ce','#69429c','#f05c99','#dc3429','#248cc4'],
 ['#76d23a','#ff6291','#20a59f','#645ecb','#e9672d','#ce3226'],
 ['#de412c','#3893d6','#628991','#27828c','#b64e2c','#34b8ac'],
 ['#ebcd37','#56aad5','#d9396d','#7074b4','#8bbbe3','#f63996'],
 ['#e59136','#3baead','#65b3ed','#345b96','#c05c32','#744889'],
 ['#dc71b2','#2695c9','#ffa535','#466cc1','#ed7166','#435177'],
 ['#642772','#ad395a','#416083','#b13940','#293669','#229a86']
];
export function settle(g){
 const {land,L,pal,obstacles,add,texture,PRNG,at,tri,box,bulb,ball,gem,cone,beam,hoop,batch,tree,pine,hut,palm,mill,wheel,bloom,pagoda,crystals,skyline,factory,butte,island,falls,balloon,torch,motion}=g;
 const {towns,ground,road,stream,canal,townNear,shadow,peaks}=land;
 const [,,,grass,shade,light,sand,soil,rock,teal,red,gold,cream]=pal;
 const rng=PRNG(L*4017),pick=a=>a[floor(rng()*a.length)],sides=[-1,1];
 function clear(x,z,r,pad=.16){
  if(hypot(x,z)<18.2+r||abs(x)<5+r&&z<-119||road(x,z).d<r+pad||townNear(x,z)[0]<10.62+r)return false;
  for(let o of obstacles)if((x-o.x)**2+(z-o.z)**2<(r+o.r+pad)**2)return false;
  return true
 }
 function block(x,z,r,h,y=ground(x,z),blob=1.4){
  obstacles.push({x,z,r,y,h});shadow(x,z,r*blob)
 }
 const chunks=[];
 function section(name,x,z,limit,fn){
  const mesh=batch(name,0,0,0,fn);
  chunks.push({mesh,x,z,limit})
 }
 function floors(s,n,kind){
   if(L===5)return (s.theme==='factory'?1:2)+(n*3+s.i*5)%4
   if(L===7)return n%4===0?2:1
   if(s.theme==='ghost'||s.theme==='fashion'||s.theme==='phone')return n%4===1?2:1
   if(s.theme==='firefly')return n%3===1?2:1
   return n%3===0||kind==='inn'||kind==='hall'?1:0
 }
 // Street buildings are positioned by their neighbourhood plan.
 function shop(s,n,k,detail,kind){
  const v=(n+2*s.i)%6,style=s.theme;
  const color=accents[L-1][s.i],sheet=n%2?color:n%3===0?teal:red;
  const extra=floors(s,n,kind),h=3.33+2.34*extra,snow=L===4;
  const levels=Array.from({length:extra},(_,i)=>4.326+2.34*i)
  const family=kind==='home',publicHall=kind==='hall'||kind==='temple';
  const wall=L===5?(v%2?'#596680':'#414c64'):style==='ghost'?n%2?'#7766a3':'#544168':L===7?(v%2?'#ffdac2':'#faedcd'):L===3?(n%2?'#edb879':'#ffe2aa'):L===6?(v%2?'#fff1cd':'#c0eff4'):n%3===1?'#fbd69a':cream;
  const glass=L===5?aqua:style==='ghost'?'#ffaa3c':L===2?'#1f6148':navy;
  const posts=L===5||L===4||L===6?teal:L===7?red:L===3?'#ae532c':wood;
  const gable=!(L===3||L===5||L===7||['racing','shop','phone','shell','palace','spring'].includes(style));
  if(!detail){
   box(0,h/2,0,4.35,h,3.64,wall);box(0,.283,0,4.58,.714,3.78,snow?white:soil);
   for(let side of sides){
    for(let f of sides)box(side*2.108,h*.48,1.777*f,.235,h,.213,posts);
    box(side*2.189,1.71,.214,.098,1.26,1.592,glass);
    for(let level of levels){
      box(0,level,side*1.824,3.505,1.536,.16,glass)
      box(side*2.186,level,.023,.074,1.416,2.428,glass)
      box(side*2.232,level,0,.067,1.498,.12,posts)
      if(L===5||L===7)box(0,level-.831,0,4.729,.183,3.984,sheet)
    }
   }
   box(-.993,1.12,1.88,1.215,2.227,.185,posts);box(.918,1.54,1.87,1.858,1.461,.147,glass);
   box(0,h-.08,0,4.727,.336,4.014,posts);
   if(L===5&&extra>=2){
     for(let f of sides)box(f*1.913,h/2,1.91,.218,h+.16,.212,f===1?sheet:teal)
     for(let f of sides)box(1.877*f,h+1.223,1.614,.273,2.142,.255,teal)
     box(0,h+1.939,1.54,4.153,1.192,.36,'#2e3648')
     for(let j=0;j<6;j++)box(-1.381+j*.546,h+1.967,1.754,.173,.77,.093,j%2?gold:aqua,-.321)
   }
   if(style==='racing'){
     // EP 06. Teal cab, arched window and eye-catching road chassis.
     for(let f of sides)for(let j of sides){
       let p=1.479*j
       beam([1.979*f,.538,p],[2.373*f,.538,p],.612,ink,10)
       beam([2.354*f,.538,p],[2.454*f,.538,p],.373,'#a1dbe5',8)
       box(j*1.62,.463,1.971,.927,.185,.137,gold)
     }
     box(0,.25,-1.946,3.947,.436,.335,teal)
     box(0,.78,-1.891,3.087,.196,.248,red)
   }
   if(style==='computer'){
     box(0,h+.364,0,5.3,.254,4.96,navy)
     for(let f of sides)box(f*2.446,h+.688,0,.13,.936,4.19,'#789ae0')
     gem(1.38,h+2.926,0,.339,.835,.339,aqua)
   }
   if(L===3||style==='shell'||style==='palace'){
    if(L===3&&(style==='ancient'||style==='heat'||v===4)){
     cone(0,h+.163,0,3.239,.68,3.31,4===v?sheet:soil,4,0,PI/4);
     for(let j of sides)for(let f of sides)box(j*1.928,h+.692,1.864*f,.53,.627,.597,cream);
     cone(0,h+.871,0,1.334,.931,.958,sheet,8);
     gem(0,h+1.649,0,.459,.626,.45,gold)
    }else{
     bulb(0,h+.26,0,2.302,1.756,2.21,sheet);cone(0,h+2.161,0,.506,1.221,.016,gold)
    }
   }else if(L===5||style==='racing'||style==='shop'||style==='phone'){
    box(0,h+.25,0,4.91,.341,4.561,sheet);box(.592,h+.861,-.78,2.81,.891,1.97,teal);
    for(let i=0;i<3;i++)box(.624,h+.585+i*.229,.228,2.146,.091,.088,gold);
    box(-1.49,h+1.066,0,.158,1.849,.153,glass);
    if(L===5){
     cone(-1.49,h+1,0,.437,1.881,.327,soil,6);
     cone(-1.49,h+1.954,0,.56,.315,.588,gold,6);
     box(0,h+.596,1.218,3.411,.458,.482,navy)
    }
   }else if(L===7||style==='spring'){
    for(let i=0;i<2;i++)cone(0,h+i*.316,0,4.063-i*.37,.389,3.879-i*.79,i?sheet:gold,4,0,PI*.25);
    cone(0,h+1.097,0,3.22,1.31,.995,teal,4,0,PI*.25);
    if(v%3===0)cone(0,h+1.686,0,1.572,.599,.629,sheet,4,0,PI*.25);
    gem(0,h+1.94,0,.362,.691,.362,gold);
    for(let f of sides)for(let j of sides){
     let peak=[j*2.892,h+.856,f*2.824];
     tri([j*1.517,h+.56,f*2.282],[j*2.601,h+.073,f*2.617],peak,teal);
     tri([j*2.282,h+.56,f*1.517],[j*2.601,h+.073,f*2.617],peak,teal);
     gem(...peak,.135,.282,.149,gold)
    }
   }else if(L===2||style==='funfair'||style==='bungee'&&v%2===0){
    // Folded leaf roofs and striped festival tents, both with raised seams.
    let leaf=L===2;
    for(let j=0;j<12;j++){
     let a=j*TAU/12,b=a+TAU/12,m=(a+b)/2;
     let p=[0,h+1.95,0],q=[2.977*sin(a),h+.348,2.678*cos(a)],r=[2.977*sin(b),h+.348,2.678*cos(b)];
     let tip=[3.108*sin(m),h-.22,2.873*cos(m)],ridge=[1.995*sin(m),h+1.448,1.844*cos(m)];
     let tint=leaf?[teal,'#68b842','#96d13a'][j%3]:j%2?sheet:cream;
     tri(p,q,ridge,tint,1.014);tri(ridge,r,p,tint,.848);
     tri(q,tip,ridge,tint,.796);tri(ridge,tip,r,tint,.694)
    }
    gem(0,h+1.974,0,.503,.614,.496,leaf?color:gold)
   }else{
    for(let f of sides){
     box(f*1.253,h+.646,0,3.169,.337,4.944,snow?white:sheet,-.519*f);
     box(f*1.096,h+.482,0,2.459,.279,4.119,sheet,-.519*f);
     tri([-2.36,h,1.826*f],[0,h+1.419,1.826*f],[2.36,h,1.826*f],wall);
    }
    box(0,h+1.378,0,.288,.31,5.036,snow?white:posts);
    if(L===6){
     box(0,h+1.288,0,.152,2.668,.15,wood);
     tri([.11,h+2.628,0],[.11,h+1.385,.05],[1.943,h+.622,.287],white);
     tri([-.09,h+2.173,0],[-.09,h+1.368,0],[-1.427,h+.866,.233],gold)
    }else{
     box(1.493,h+1.005,-1.21,.639,2.107,.61,rock);box(1.49,h+2.01,-1.21,.746,.289,.758,white)
    }
   }
   return
  }
  for(let f of sides){
   box(f*2.252,1.71,.214,.067,1.26,.117,gold);box(f*2.252,1.71,.214,.067,.118,1.661,gold);
   for(let [ix,y] of levels.entries()){
    if(f>0)box(0,y-.913,0,4.635,.249,3.886,posts);
    for(let j=-2;j<=2;j++)box(j*.683,y,f*1.943,.118,1.45,.073,gold);
    box(0,y+.076,f*1.927,3.64,.115,.075,gold);
    if(L!==5&&L!==7&&f>0&&ix===0){
      box(0,y-.825,2.13,3.521,.132,.721,posts)
      box(0,y-.292,2.426,3.404,.085,.151,gold)
      for(let q of [-1.642,-.789,0,.789,1.642])box(q,y-.536,2.41,.114,.569,.116,posts)
    }
   }
  }
  // The only door faces the street and has its own interaction point.
  box(0,1.583,-1.861,1.722,1.326,.093,glass);
  box(0,1.583,-1.927,.081,1.33,.085,gold);
  box(0,1.583,-1.927,1.737,.091,.085,gold);
  for(let j of sides)box(-.993+j*.667,1.139,2.012,.115,2.368,.147,gold);
  box(-.993,2.297,2.012,1.491,.137,.147,gold);
  box(-.993,1.589,1.997,.852,.721,.096,'#ffe494');
  box(-.993,1.589,2.062,.074,.733,.066,posts);
  box(.925,1.61,1.988,1.847,.094,.083,gold);box(.925,1.61,1.988,.091,1.411,.083,gold);
  ball(-.605,1.083,2.016,.097,.102,.093,gold);
  for(let i=0;i<2;i++)box(-.993,.079+.12*i,2.34-i*.245,1.535,.18,.636,soil);
  // Replace scalloped awnings with region-specific silhouettes. No changes
  // to the shop footprint or the sequence used for siting later buildings.
  if(L===3){
   for(let i of [-1,1]){
    let x=i<0?-.993:.918,w=i<0?.612:.951,y=i<0?2.12:2.037;
    for(let j=0;j<8;j++){
     let a=PI*j/8,b=a+PI/8;
     const p=t=>[x+w*cos(t),y+w*.798*sin(t),2.013];
     tri([x,y,2.013],p(a),p(b),i<0?posts:glass);
     box(x+1.07*w*cos((a+b)/2),y+w*.872*sin((a+b)/2),2.034,.186,.419*w,.148,j%2?sand:cream,(a+b)/2)
    }
   }
   for(let j of sides)box(j*1.926,h-.364,1.933,.377,.317,.25,soil)
  }else if(L===5){
   for(let j of sides){
    const x=j*2.023;
    cone(x,(h-.644)*.5,2.082,.153,h-.572,.151,'#dd8153',6);
    for(let y of [.77,h-.637])cone(x,y,2.082,.227,.228,.214,gold,6)
   }
   box(0,2.823,2.121,4.351,.459,.362,navy);
   for(let j=-4;j<=4;j++)box(j*.446,2.822,2.325,.249,.174,.101,j<v?gold:aqua,-.55)
  }else{
   for(let i=-3;i<=3;i++){
    const c=L===7?i%2?red:sheet:i%2===0?white:sheet;
    box(i*.62,2.814,2.504,.624,.137,1.46,c,0,0,.37);
    if(L===1&&style!=='racing'){
     box(i*.62,2.417,3.157,.621,.337,.109,c);
     ball(i*.62,2.267,3.157,.343,.195,.123,c)
    }else if(L===7){
     box(i*.62,2.249,3.157,.551,.606,.092,c);
     gem(i*.62,2.301,3.218,.119,.183,.061,gold)
    }else tri([i*.62-.31,2.577,3.172],[i*.62+.31,2.577,3.172],[i*.62,2.048,3.19],c)
   }
   if(L===2){
    for(let j=0;j<6;j++){
     let a=j*PI/3;
     gem(.913+.32*sin(a),1.734+.33*cos(a),2.096,.148,.274,.081,j%2?cream:color,-a)
    }
    ball(.913,1.734,2.159,.193,.198,.113,gold);
    for(let j of sides)ball(1.936*j,2.696,2.812,.184,.488,.129,'#6bc539',.591*j)
   }else if(snow){
    for(let j=-5;j<=5;j++){
     let x=j*.421,y=h+(gable?1.37-.565*abs(x):.377),f=(j+v)%3;
     let z=gable?2.486:2.293;
     tri([x-.17,y,z],[x+.172,y,z],[x+.02,y-.499-.125*f,z+.036],'#bcf2ff');
     tri([x-.14,y,z+.04],[x,y,z+.04],[x+.02,y-.499-.125*f,z+.056],white)
    }
    box(.921,2.339,2.078,1.972,.178,.179,white)
   }else if(L===6){
    beam([-.35,3.826,1.772],[-.35,3.826,2.107],.414,gold,9);
    beam([-.35,3.826,2.101],[-.35,3.826,2.156],.336,teal,9);
    for(let j of sides)box(-.34,3.826,2.176,.057,.647,.069,cream,j*.785)
   }else if(L===7){
    for(let j of sides){
     box(j*2.293,2.794,2.293,.052,.836,.059,wood);
     ball(j*2.293,2.413,2.293,.289,.408,.289,red);
     gem(j*2.293,1.937,2.293,.091,.317,.078,gold)
    }
   }else if(style==='baseball'||style==='fashion'||style==='ghost'){
    const y=h+.534;
    if(style==='baseball'){
     beam([-.539,y-.379,1.873],[.589,y+.429,1.873],.047,soil,4,2.8);
     beam([.539,y-.379,1.873],[-.589,y+.429,1.873],.047,soil,4,2.8);
     ball(0,y,1.989,.358,.358,.176,white)
    }else if(style==='fashion'){
     for(let j of sides)gem(j*.361,y,1.932,.436,.387,.171,rose,j*.371);
     gem(0,y,2.041,.144,.238,.097,gold)
    }else{
     for(let j of sides){
      gem(j*.317,y,1.927,.244,.26,.171,gold,j*.427);
      gem(j*.317,y,2.087,.062,.172,.059,ink)
     }
    }
   }else if(style==='racing'){
    for(let j=-3;j<=3;j++)for(let z=0;z<2;z++)box(j*.546,h+.229+.22*z,2.32,.54,.218,.091,(j+z)%2?white:ink)
   }
  }
  if(kind==='workshop'){
    for(let j of sides){
       hoop(1.221+j*.406,1.879+j*.223,2.105,.421,.093,teal,.016,0,8)
       for(let f=0;f<6;f++)gem(1.221+j*.406+.491*cos(f*PI/3),1.879+j*.223+.491*sin(f*PI/3),2.101,.123,.129,.082,gold)
    }
  }
  if(kind==='inn'){
     box(.926,1.728,2.124,.388,.877,.123,cream)
     ball(.929,1.802,2.256,.326,.166,.098,sheet)
  }
  if(publicHall)for(let f of sides){
      cone(f*1.992,1.392,2.382,.146,2.923,.127,posts)
      cone(f*1.992,.215,2.382,.245,.433,.226,gold)
      gem(f*1.992,2.475,2.591,.189,.462,.174,gold)
  }
  box(.88,.805,2.198,1.794,.723,.64,posts);
  for(let i=-2;i<=2;i++)ball(.88+.344*i,1.298,2.209,.241,.247,.242,s.theme==='fruit'?pick([lime,red,gold]):i%2?sheet:gold);
  beam([-1.838,2.59,2],[-1.838,1.933,2.208],.07,posts,4);
  ball(-1.837,1.921,2.23,.218,.345,.216,gold)
 }
 function cart(n,c){
  const fill=n%3===0?greenFruit:colors;
  for(let s of sides){
   for(let q of sides)box(s*1.32,1.35,q*.542,.116,2.687,.122,wood);
   beam([s*1.34,.477,0],[s*1.478,.477,0],.453,oak,10);
   beam([s*1.47,.477,0],[s*1.54,.477,0],.292,gold,8)
  }
  box(0,.731,0,2.972,.454,1.363,wood);box(0,.956,0,3.03,.135,1.41,sand);
  for(let i=-3;i<=3;i++){
   let cloth=i%2?c:cream;
   box(i*.479,2.585,0,.488,.121,1.994,cloth,0,0,.204);
   tri([i*.479-.24,2.445,.988],[i*.479+.24,2.445,.988],[i*.479,2.042,.988],cloth);
   for(let j=0;j<2;j++)ball(i*.412,1.18,.39-.449*j,.231,.219,.223,fill[(i+3+j)%fill.length])
  }
 }
 const greenFruit=[lime,'#f5412b',gold,red];

 for(let j=0;j<30;j++){
  let a=j*2.4,r=23.55+rng()*2.8,x=sin(a)*r,z=cos(a)*r;
  if(abs(x)<5||!clear(x,z,1.93,1.395))continue;
  if(L===4){if(j%2)pine(x,z,1.789);else crystals(x,z,1.634,true);block(x,z,1.04,5.414)}
  else if(L===5){crystals(x,z,1.61,false);block(x,z,.88,5.29)}
  else if(L===6||L===3){palm(x,z,1.347);block(x,z,.73,5.337)}
  else{
   tree(x,z,L===2?1.815:1.132);
   if(L===2)bloom(x,7.07,z,1.89);
   block(x,z,.891,L===2?8.94:5.32,0,2.91)
  }
 }
 if(L===1){balloon(-20,20.67,-42,1.57);balloon(35,25,-95,1.85);balloon(-60,25,43,1.65)}
 // The travelling fair towers above the horizon; its supports have independent
 // collisions, leaving the space under the wheel open.
 if(L===1){
  let w={value:-Infinity};
  for(let u=0;u<42;u++){
    let x=14+u*.556,z=-36+sin(u*.37)*3.3,d=min(road(x-5,z).d,road(x+5,z).d)-abs(x-23)*.12;
    if(d>w.value)w={value:d,x,z}
  }
  let {x,z}=w,y=max(ground(x-5,z),ground(x+5,z));
  wheel(x,y+9.82,z,7.32);
  for(let i of sides){
   let u=x+5.292*i;
   box(u,(y+ground(u,z))*.5,z,1.329,y-ground(u,z)+.5,1.48,wood);
   block(u,z,.8,y+3.26-ground(u,z))
  }
 }
 const doors=[],townPlans=[]
 for(let s of towns)buildDistrict(g,s,{shop,monument,cart,sapling,floors,section,doors,townPlans,block,chunks,color:accents[L-1][s.i]})
 function sapling(i){
  if(L===4){pine(0,0,1.379);return}
  if(L===6||L===3&&i%3){palm(0,0,.957);return}
  if(L===5){
   box(0,1.679,0,.53,3.482,.543,navy);box(0,3.294,0,1.897,.226,.397,gold);
   for(let j of sides)box(.756*j,3.595,0,.46,.514,.378,aqua);
   return
  }
  const pink=L===7||L===2&&i===1;
  cone(0,.88,0,.32,3.028,.173,wood,6);
  if(L===3){
   for(let j of sides){beam([0,1.249,0],[.78*j,1.98,0],.196,'#438771',5);cone(.78*j,2.072,0,.223,1.461,.123,'#54a576',5)}
   cone(0,1.396,0,.392,3.173,.297,'#61bc66',7);ball(0,3,0,.337,.263,.32,rose);return
  }
  for(let j=0;j<4;j++){
   let f=2.399*j+i,y=2+j*.64;
   ball(.782*sin(f),y,.782*cos(f),1.469,1.359,1.35,pink?['#a53b73','#df6386','#f785a2','#ffabc6'][j]:['#257c58','#499939','#86c831','#b6dc48'][j],f)
  }
 }
 return {doors,townPlans,update(t,p){
  const x=p?.x??0,z=p?.z??18;
  for(let c of chunks)c.mesh.visible=(x-c.x)**2+(z-c.z)**2<=c.limit**2
 }};
 // Original prop silhouettes echo the local stories. Their geometry is
 // batched per monument, including the faces hidden from the main avenue.
 function monument(s,c){
  const amber='#ff732a',blue='#326dcd',green='#68c44a',fog='#d5ddff',dark='#382347',cold='#97f2ff';
  const disk=(y,r,h,color,n=12)=>cone(0,y,0,r,h,r,color,n);
  function poles(height,dist,material=teal){
   for(let f of sides){
    const x=dist*f;
    cone(x,height/2,0,.389,height,.317,material);
    for(let j of [.272,height-.32])cone(x,j,0,.487,.438,.488,gold)
   }
  }
  function eyes(x,y,z,r,wide=1.7){
   for(let a of sides){
    bulb(x+a*r*wide,y,z,r*.852,r*1.261,r*.437,ink);
    ball(x+a*r*wide-.14*r,y+r*.442,z+.426*r,r*.284,r*.379,r*.133,white)
   }
  }
  function jewel(x,y,z,r,skin,inner=gold){
   for(let j=0;j<5;j++){
    let a=j*TAU/5;
    gem(x+.51*r*sin(a),y+.51*r*cos(a),z,.272*r,.594*r,.204*r,skin,-a)
   }
   gem(x,y,z,.501*r,.509*r,.528*r,inner,PI/4)
  }
  function spring(height,wide,col){
   disk(.25,3.148,.534,teal,16);
   disk(.52,2.91,.143,col,16);
   for(let a=0;a<8;a++){
    let p=[0,.56,0],f=TAU*a/8;
    for(let i=1;i<=7;i++){
     const t=i/7,q=[wide*t*sin(f),.572+height*4*(t-t*t),wide*t*cos(f)];
     beam(p,q,.123,col,5,.9);p=q
    }
   }
  }
  function fish(color,whale=false){
   const tip=whale?3.985:3.669;
   for(let i=0;i<6;i++){
    let a=i*TAU/6;
    ball(1.76*sin(a),.564,1.671*cos(a),1.671,.854,1.133,i%2===0?aqua:blue,a)
   }
   bulb(.603,2.67,.133,tip,2.36,2.259,color);
   bulb(1,1.601,.209,3.419,1.482,2.119,white);
   beam([-1.442,2.623,0],[-4.568,4.647,0],1.794,color,8,.292);
   for(let f of sides){
    ball(-4.566+1.002*f,5.067,.079,1.557,.535,.98,color,f*.508);
    ball(-.955,1.599,2.21*f,1.44,.507,.859,color,.47);
    bulb(2.084,2.809,2.124*f,.236,.316,.207,ink)
   }
   if(whale){
    for(let i of sides)for(let j=0;j<6;j++){
     let t=j/5;
     ball(-.47+i*t*t*1.785,5.046+sin(2.2*t)*2.1,0,.214,.463,.199,cold,i*t*1.711)
    }
   }else{
    tri([-.932,4.391,.344],[1.288,4.611,.36],[-1.625,6.592,0],color);
    for(let i=0;i<6;i++){
     let y=2.013+.35*(i-3)**2*.08;
     gem(.84+i*.422,y,2.35-i*.112,.278,.434,.202,white,i*.027)
    }
   }
  }
  switch(s.theme){
   case 'bungee':{
    // Four lattice pylons, lit diving deck and a suspended launch harness.
    for(let f of sides)for(let q of sides){
     let z=f*1.293,x=q*2.233;
     box(x,7.52,z,.412,15.043,.463,c);
     for(let i=0;i<5;i++){
      const y=3*i;
      beam([x,y,z],[x,y+3,-z],.106,cream,5);
      box(x,y+.1,0,.431,.209,2.922,gold)
     }
     box(x,15.824,z,.152,1.92,.169,teal);
     tri([x,17,z],[x,16.37,z],[x+1.199,16.712,z+.29],q===1?rose:gold)
    }
    for(let j=0;j<17;j++)box(0,1+ .807*j,-1.287,1.193,.127,.163,wood);
    for(let i of sides)box(.556*i,7.408,-1.287,.187,14.58,.188,teal);
    box(0,14.947,0,5.462,.494,3.538,teal);
    box(-.481,15.178,1.763,2.052,.24,3.46,gold);
    for(let j=0;j<5;j++)box(0,2.751+3*j,-1.423,4.39,.143,.198,c);
    beam([-.382,15.212,3.417],[.213,8.161,2.72],.086,navy);
    hoop(.215,7.563,2.711,.767,.225,red,0,0,16);
    for(let f of sides)box(.231+.611*f,7.586,2.742,.343,.403,.512,white,f*.698);
    return 17
   }
   case 'baseball':{
    for(let f of sides){
     const p=[-2.345*f,.072,0],q=[3.421*f,8.411,.27];
     beam(p,q,.238,wood,10,2.51);ball(...q,.63,.684,.631,sand);
     beam(p,[p[0]+1.116*f,1.69,.049],.313,navy,8,1.073)
    }
    disk(.312,2.512,.629,c);disk(.745,1.81,.291,gold);
    bulb(0,4.294,1.257,2.88,2.88,2.88,white);
    for(let f of sides)for(let j=-5;j<=5;j++){
     const t=.216*j,x=f*(1.057+.735*t*t),y=2.353*sin(t),z=Math.sqrt(8.24-x*x-y*y);
     if(Number.isFinite(z))box(x,4.294+y,1.252+z,.463,.118,.137,red,f*(.412-t*.4))
    }
    return 8.99
   }
   case 'ghost':{
    for(let j=-1;j<=1;j++){
     const h=j===0?7.042:4.331;
     cone(2.053*j,h/2,0,1.277,h,1.114,dark,7);
     cone(2.053*j,h+1.35,0,1.834,3.726,.02,c,7,.231*j);
     for(let q=0;q<3;q++)box(2.053*j,h*.76-q*1.151,1.087,.478,.73,.178,gold,.103*j)
    }
    bulb(-1.826,8.485,2.167,1.362,1.458,1.08,white);
    for(let j=-1;j<2;j++)ball(-1.82+.798*j,7.641,2.165,.611,.799,.589,white,j*.2);
    eyes(-1.826,8.673,3.172,.239);
    ball(-1.793,8.164,3.234,.298,.24,.106,navy);
    return 9.986
   }
   case 'fashion':{
    disk(.251,2.441,.48,oak);disk(.946,.429,1.45,gold);
    cone(0,3.501,0,3.574,3.628,1.103,c,16);
    disk(1.698,3.61,.36,cream,16);
    for(let j=0;j<14;j++){
     let a=TAU*j/14;beam([1.01*sin(a),5.23,1.01*cos(a)],[3.56*sin(a),1.628,3.56*cos(a)],.161,cream,5,.771)
    }
    cone(0,6.431,0,.932,2.526,1.847,c,10);disk(5.388,1.333,.389,gold);
    for(let j of sides)ball(j*1.873,7.388,0,.807,.744,1,white);
    bulb(0,8.252,0,.716,1.134,.724,cream);
    for(let j of sides)ball(j*.731,5.622,1.324,.966,.62,.439,rose,j*.363);
    gem(0,5.554,1.656,.371,.54,.286,gold);hoop(0,8.785,0,1.592,.121,gold,.289,0,16);
    return 9.33
   }
   case 'racing':{
    poles(6.37,2.532,red);
    for(let j=0;j<12;j++)for(let k=0;k<3;k++)box((j-5.5)*.592,6.133+.59*k,0,.591,.591,.453,(j+k)%2?white:ink);
    box(0,7.677,0,7.445,.267,.697,gold);
    box(0,1.622,.177,5.032,1.17,2.748,red);
    box(.024,2.612,-.24,3.076,1.247,1.823,navy);box(0,3.192,-.19,3.076,.24,1.922,red);
    box(0,1.049,1.453,4.932,.363,.451,gold);
    for(let f of sides){
     ball(1.709*f,1.874,1.51,.532,.32,.211,white);
     for(let j of sides)beam([f*2.211,1.091,j*1.044],[f*2.985,1.091,j*1.044],.979,ink,12)
    }
    return 7.852
   }
   case 'funfair':{
    disk(.302,3.673,.612,c);disk(.683,3.79,.18,gold);disk(3.289,.412,5.683,oak);
    for(let i=0;i<12;i++){
     let a=i*TAU/12,w=a+TAU/12;
     tri([0,9.116,0],[4.29*sin(a),5.53,4.29*cos(a)],[4.29*sin(w),5.53,4.29*cos(w)],i%2?red:cream);
     ball(4.143*sin(a),5.46,4.143*cos(a),1.188,.544,.764,i%2?red:white,0,a);
     if(i%2===0)at(0,0,0,1,()=>{
      cone(0,3.176,2.737,.106,5.489,.112,gold);
      ball(0,2.775,2.737,1.133,.551,.497,white);
      ball(.884,3.247,2.737,.62,.373,.342,white,.386);
      for(let j of sides)box(.671*j,2.166,2.737,.202,.936,.276,c,.51*j);
      ball(0,3.188,2.737,.639,.289,.524,colors[i%7])
     },a)
    }
    jewel(0,9.544,0,.993,gold);return 10.58
   }
   case 'firefly':{
    tree(0,0,2.365);
    for(let j=0;j<21;j++){
     let a=j*2.143,d=j%2?4.46:3.89,h=2.818+(j%7)*1.061;
     const x=d*sin(a),z=d*cos(a);
     ball(x,h,z,.41,.491,.384,j%3?aqua:gold);
     for(let i of sides)ball(x+.361*i,h+.397,z,.168,.453,.223,white,-i*.466)
    }
    return 11.714
   }
   case 'rose':{
    bulb(0,3.278,0,3.211,3.327,2.856,c);disk(.32,2.032,.655,rose);
    for(let h of [5.91,6.931])disk(h,1.467,.179,gold);
    disk(6.449,1.256,.851,cream);
    for(let j=0;j<9;j++){
     let a=j*2.4;ball(1.117*sin(a),7.878+j*.097,1.121*cos(a),1.303,1.282,.653,j%3===1?rose:red,.17,a,.614)
    }
    jewel(0,3.321,2.825,1.439,cream);
    return 10
   }
   case 'spring':{
    spring(1.39,2.303,aqua);
    for(let j of sides){
      box(3.057*j,3.603,-1.065,.54,7.332,.54,red);
      box(j*1.623,5.443,-1.056,2.592,2.45,.23,c);
      ball(1.67*j,5.611,-.893,.646,.644,.082,white);
      for(let k=0;k<4;k++)ball(1.6*j+.367*sin(k),1.526+k*.519,1,.462+k*.078,.661,.58,cold)
    }
    box(0,7.022,-1.355,7.992,.59,1.158,teal);return 7.31
   }
   case 'wish':case 'star':{
    disk(.465,2.511,.892,gold);disk(1.519,s.theme==='wish'?.858:1.215,1.453,c);
    gem(0,2.046,0,1.635,1.645,1.635,teal);
    hoop(0,6.183,0,3.743,.209,c,.417,.236,28);
    hoop(0,6.183,0,3.734,.107,cream,-.313,-.495,24);
    if(s.theme==='wish')jewel(0,6.151,0,2.719,gold,white);
    else{
     bulb(0,6.12,0,2.726,2.727,2.727,blue);
     for(let j=0;j<11;j++){
      let a=j*2.4;gem(2.65*sin(a),6.12+sin(j*5.8),2.645*cos(a),.518,1.121,.631,cold,a)
     }
    }
    jewel(-3.697,6.853,0,.767,white);jewel(2.231,8.886,0,.615,aqua);
    return 10.103
   }
   case 'fruit':{
    cone(0,1.162,0,2.753,2.493,3.716,wood,16);
    for(let j=0;j<3;j++)disk(.443+j*.981,3.061+j*.362,.187,sand);
    for(let j=0;j<8;j++){
     let a=2.399*j,d=j>4?1.353:2.223,x=d*sin(a),z=d*cos(a),h=2.666+.398*j;
     bulb(x,h,z,1.693,1.561,1.672,[c,lime,gold,red][j%4]);ball(x+.482,h+1.552,z,.877,.286,.329,green,.572)
    }
    return 7.469
   }
   case 'phoenix':{
    cone(0,2.713,0,2.59,5.471,.739,c,10);
    for(let i of sides)for(let j=0;j<6;j++){
     let a=.182+j*.158;
     gem(i*(1.4+2.014*sin(a)),4.091+1.223*cos(a)-.358*j,0,.752,4.39-j*.258,.678,j%2?amber:gold,-a*i)
    }
    bulb(0,4.79,0,1.284,2.473,1.657,red);
    ball(0,6.723,.749,1.316,1.25,1.104,gold);eyes(0,6.88,1.751,.206,2.433);
    gem(0,6.448,1.976,.587,.421,.81,amber);gem(0,8.247,.406,.495,1.421,.479,c,-.34);
    return 9.67
   }
   case 'heat':{
    poles(3.777,1.721,c);
    bulb(0,5.985,0,2.792,2.839,2.727,gold);
    for(let j=0;j<16;j++){
     let a=j*PI/8;gem(3.355*sin(a),5.985+3.355*cos(a),0,.497,j%2?1.283:1.741,.345,j%2?red:amber,-a)
    }
    eyes(0,6.322,2.522,.409,2);return 11.13
   }
   case 'bowling':{
    for(let i=-1;i<=1;i++){
     let u=i*2.139;
     bulb(u,2.361,-1.113,1.116,2.451,1.129,white);
     cone(u,4.19,-1.113,.728,2.611,.423,white);
     bulb(u,5.391,-1.113,.79,.961,.789,white);
     for(let j of [4.073,4.546])cone(u,j,-1.113,.679,.284,.641,red)
    }
    bulb(.526,1.93,1.847,1.946,1.948,1.946,c);
    for(let j=0;j<3;j++)ball(.53+.626*sin(j*2.1),2.213+.48*cos(j*2.1),3.656,.29,.274,.208,ink);
    return 6.39
   }
   case 'sumo':{
    disk(.291,3.444,.564,sand,16);hoop(0,.565,0,2.749,.195,cream,PI*.5,0,22);
    for(let f of sides){
     cone(f*.819,1.603,0,.294,2.089,.224,wood);
     for(let j of sides)gem(f*.928,4.72,0,.914,2.449,.658,j===1?red:navy,.483*f*j);
    }
    box(0,3.579,.65,1.522,.243,.381,cream);
    cone(0,7.633,0,5.739,1.761,2.434,teal,4,0,PI/4);disk(8.491,1.941,.291,gold);
    for(let j of sides)for(let k of sides){box(j*2.791,3.414,k*2.746,.308,6.821,.331,c);gem(j*3.143,6.27,k*3.126,.378,1.128,.311,red)}
    return 8.7
   }
   case 'ancient':case 'castle':{
    const emperor=s.theme==='castle';
    pagoda(0,0,emperor?1.39:1.16,emperor?5:3);
    for(let j of sides){
     let x=j*2.773;
     cone(x,2.752,1.794,.838,5.763,.629,c);
     cone(x,6.072,1.794,1.117,1.966,.019,teal);
     for(let t=1;t<4;t++)cone(x,t*1.356,1.794,.864,.177,.834,gold);
     if(emperor)gem(x,7.025,1.794,.443,1.376,.479,red)
    }
    return emperor?19.279:10.422
   }
   case 'railway':case 'train':{
    let shade=s.theme==='train'?ink:teal;
    box(0,1.049,0,6.179,.479,3.474,red);
    box(-1.888,3.311,0,2.402,4.129,3.228,c);
    box(-1.821,5.497,0,3.071,.434,3.93,shade);
    beam([-.974,2.613,0],[2.884,2.613,0],1.424,shade,12);
    beam([2.873,2.613,0],[3.098,2.613,0],.886,gold,10);
    cone(1.561,4.795,0,.546,2.016,.734,shade);cone(1.56,5.844,0,.981,.372,1.083,gold);
    for(let j of sides){
     box(-1.889,4.017,1.649*j,1.53,1.429,.159,cold);
     for(let i=-1;i<2;i++){
      beam([i*1.971,1,1.618*j],[i*1.971,1,2.021*j],.983,oak,12);
      beam([i*1.971,1,2.021*j],[i*1.971,1,2.164*j],.664,gold,12)
     }
     box(-.073,.895,2.247*j,4.549,.231,.186,cream,.14)
    }
    for(let j=0;j<4;j++)ball(1.39-j*.663,6.189+.873*j,0,.631+j*.285,.621+j*.286,.65+j*.26,fog);
    return 10.36
   }
   case 'oasis':{
    spring(1.461,2.379,cold);
    palm(-2.481,-1.493,1.546);palm(1.889,-1.786,1.98);
    for(let i=0;i<5;i++)ball(-1.567+i*.817,.692,-2.314,1.077,.816,.844,soil);
    return 9.65
   }
   case 'phone':{
    box(0,2.893,0,5.64,5.786,3.914,c);
    for(let i of sides){
     box(1.603*i,3.186,2.001,2.224,4.74,.099,teal);
     for(let a=-1;a<2;a++)box(1.603*i,3.096+a*1.514,2.086,1.916,1.281,.122,cold);
     box(i*2.884,3.262,0,.126,4.229,3.488,teal);
     ball(i*2.161,8.045,.118,1.237,.722,.942,navy,.261*i)
    }
    box(0,6.086,0,6.148,.571,4.537,white);box(0,7.081,0,3.475,1.562,2.479,c);
    hoop(0,7.032,1.199,.719,.204,navy,0,0,12);
    box(0,8.741,0,5.831,.749,1.137,navy);
    return 9.183
   }
   case 'shop':{
    box(0,2.173,0,5.975,4.375,3.983,cream);
    box(0,2.114,2.001,5.326,3.646,.16,navy);
    for(let i=0;i<4;i++)box((i-1.5)*1.283,2.112,2.136,1.153,3.263,.198,cold);
    for(let i=0;i<3;i++)box(0,4.453+.43*i,0,6.893,.451,4.976,[c,white,red][i]);
    for(let i of sides)box(i*2.654,5.926,0,.199,1.472,.189,teal);
    box(0,6.899,0,5.675,1.903,1.728,c);
    for(let i=-2;i<3;i++)gem(i*.98,6.883,.922,.382,.739,.211,i%2?gold:white);
    return 7.869
   }
   case 'dream':{
    crystals(0,0,2,true);
    bulb(0,6.598,0,2.54,2.517,2.37,c);
    hoop(0,6.492,0,3.72,.291,rose,1.158,.57,24);
    for(let i=0;i<9;i++)ball(3.237*sin(i*2.4),4.785+1.019*sin(i*3.465),3.261*cos(i*2.4),.937,.627,.937,i%2?rose:'#b5436a');
    jewel(.384,6.514,2.364,1.608,gold);return 9.49
   }
   case 'photo':{
    for(let j of sides)for(let i of sides)beam([2.159*i,.071,j*2.226],[0,3.755,0],.185,navy);
    box(0,4.836,0,6.61,3.831,3.41,c);
    box(0,5.14,0,6.929,2.766,3.794,ink);box(-1.59,7.195,0,2.116,1.186,1.773,teal);
    box(-1.595,7.231,.938,1.925,.869,.183,white);ball(2.374,6.76,0,.575,.276,.551,red);
    for(let i=0;i<3;i++)beam([0,4.978,1.781+i*.576],[0,4.978,2.388+i*.576],1.994-i*.256,i===1?gold:navy,16);
    bulb(0,4.977,3.554,1.194,1.194,.657,blue);ball(-.386,5.476,4.202,.337,.411,.267,white);return 7.832
   }
   case 'ice':{
    crystals(0,0,3.81,true);
    for(let i=0;i<6;i++){
     let a=TAU*i/6;
     beam([0,5.116,2.157],[3.127*sin(a),5.116+3.127*cos(a),2.157],.154,white,5);
     for(let q of sides)beam([1.939*sin(a),5.116+1.939*cos(a),2.157],[2.557*sin(a+q*.309),5.116+2.557*cos(a+q*.309),2.157],.126,white,5)
    }
    return 13.461
   }
   case 'doll':{
    for(let i of sides){
     ball(1.344*i,.801,.475,1.341,.863,1.349,wood);
     ball(i*2.223,3.691,.463,.815,1.73,.956,sand,.592*i);
     bulb(i*1.975,7.837,0,1.091,1.134,1.021,wood);
     ball(i*1.928,7.932,.683,.66,.654,.46,rose)
    }
    bulb(0,3.048,0,2.327,2.563,1.897,c);
    bulb(0,6.217,0,2.875,2.449,2.214,sand);eyes(0,6.503,2.043,.313,3.712);
    bulb(0,5.75,1.941,1.294,.889,.729,white);ball(0,5.991,2.684,.436,.242,.191,ink);
    jewel(0,3.237,1.883,1.091,cream);return 9
   }
   case 'dino':{
    bulb(.176,2.617,0,2.762,2.31,1.927,green);
    for(let side of sides){
     ball(-.741,.882,1.078*side,1.31,.933,1.206,teal);
     ball(1.731,2.899,side*1.581,1.643,.54,.626,teal,-.421);
     for(let i=0;i<3;i++)gem(.377,.467,side*(.497+i*.589),.673,.557,.284,cream)
    }
    beam([1.332,3.004,0],[2.583,6.935,0],1.28,green,10,.727);
    beam([-1.904,2.457,0],[-4.991,4.557,0],1.266,green,9,.126);
    for(let j=0;j<5;j++)gem(-2.871+j*.917,4.062+.42*sin(j),0,.772,1.29,.532,c,.38);
    bulb(2.81,7.332,0,2.047,1.426,1.711,green);
    for(let j of sides)ball(2.906,7.515,1.587*j,.329,.381,.209,ink);
    for(let j=0;j<4;j++)gem(2.723+.411*j,6.558,1.29-j*.11,.221,.47,.143,white);
    return 8.825
   }
   case 'fountain':{
    spring(3.801,2.801,aqua);disk(2.135,.381,4.26,gold);
    cone(0,4.381,0,.439,1.231,2.112,teal,16);disk(5.066,2.117,.14,cold);
    for(let j=0;j<10;j++){
      let a=j*TAU/10;
      gem(2.026*sin(a),3.09,2.026*cos(a),.244,2.342,.224,cold)
    }
    gem(0,6.087,0,1.028,1.48,1.028,aqua);return 7.645
   }
   case 'computer':{
    box(0,1.277,0,4.714,2.461,3.751,navy);
    box(0,5.072,0,6.927,5.24,3.916,cream);
    box(0,5.309,2.001,6.268,4.267,.189,c);
    box(0,5.312,2.129,5.887,3.784,.241,ink);
    for(let i=0;i<5;i++)box(-.864,6.587-i*.537,2.259,2.614+sin(i),.264,.114,aqua);
    for(let j=-1;j<2;j++)box(1.575+j*.434,4.884,2.241,.244,.453+j*.179,.121,gold);
    for(let i=0;i<2;i++)box(0,1.735-i*.842,1.898,4.113,.539,.161,teal);
    for(let j=0;j<9;j++)box((j-4)*.596,2.501,2.631,.503,.329,1.053,white);
    return 7.755
   }
   case 'shark':fish('#598eb9');return 6.69;
   case 'factory':{
    factory(0,0,1.842);
    for(let j=0;j<12;j++){
     let a=j*PI/6;
     box(1.985*sin(a),4.533+1.985*cos(a),2.711,.48,.786,.55,gold,-a)
    }
    return 8.753
   }
   case 'tower':{
    for(let j=0;j<8;j++){
     const r=3.253-j*.218;
     cone(0,1.037+j*2.046,0,r,2.154,r*.814,j%2?navy:dark,7);
     disk(1.748+j*2.046,r,.286,j%2?c:red,7)
    }
    jewel(0,16.644,0,2.707,red,ink);return 19.66
   }
   case 'shell':{
    for(let j=0;j<12;j++){
     const a=j*.653,r=3.124-j*.214;
     bulb(r*sin(a),4.061+r*cos(a),j*.103,r*.468,r*.713,1.52,j%2?c:cream,-a)
    }
    disk(.326,3.081,.539,gold);bulb(-1.82,2.238,1.102,1.624,1.635,1.624,white);return 9.432
   }
   case 'water':{
    disk(.261,3.524,.558,blue);disk(.608,3.294,.214,cold);disk(4.534,.439,9.069,c);
    let p=[0,.742,2.713];
    for(let j=1;j<=45;j++){
     let a=j*.295,q=[2.713*sin(a),.744+j*.179,2.713*cos(a)];
     beam(p,q,.766,j%6===0?gold:aqua,8);p=q
    }
    cone(0,9.144,0,3.655,.798,3.724,teal,12);cone(0,10.904,0,3.834,3.248,.112,red,12);
    return 12.567
   }
   case 'whale':fish('#ffb633',true);return 7.684;
   case 'palace':{
    for(let i=-1;i<=1;i++){
     let x=2.423*i,y=i===0?8.461:5.574;
     cone(x,y/2,0,1.366,y,1.147,cream);
     for(let j=1;j<5;j++)cone(x,y*j/5,0,1.366,.276,1.372,c);
     bulb(x,y+.798,0,1.835,1.822,1.734,teal);gem(x,y+2.625,0,.462,1.418,.44,gold);
    }
    for(let f of sides)crystals(2.55*f,1.984,1.122);return 12.519
   }
   case 'prison':{
    poles(9.52,2.671,dark);
    for(let j=-4;j<=4;j++)box(j*.553,4.211,0,.128,8.373,.156,navy);
    for(let j of [1.124,6.884,8.581])box(0,j,0,6.823,.423,.421,c);
    for(let j of sides)box(0,3.557,.421,.33,7.571,.296,amber,.811*j);
    hoop(0,4.522,.691,.693,.216,gold,0,0,14);box(0,3.598,.631,1.89,1.596,.746,oak);gem(0,3.367,.964,.278,.653,.264,gold);
    return 9.58
   }
   case 'ruins':{
    for(let j=-3;j<=3;j++){
     let h=5.611+2.267*cos(j*2.889)+1.277*sin(j);
     let x=2.967*sin(j*.721),z=-2.821*cos(j*.721);
     cone(x,h*.497,z,.764,h,.576,c,8);
     cone(x,h,z,.94,.511,.981,cream,8,.132*j);
     for(let i=0;i<3;i++)cone(x,1.176+i*.621,z,.762,.191,.769,gold);
    }
    box(0,.497,.122,3.668,.92,2.612,rock);
    box(0,2.246,-.679,2.714,3.612,1.211,red);
    for(let j of sides)box(1.553*j,1.498,.773,.515,1.851,1.835,gold);
    jewel(0,3.928,.116,1.316,gold);return 9.263
   }
   case 'vault':{
    box(0,1.932,0,5.832,3.861,4.48,red);
    beam([-2.914,3.917,0],[2.914,3.917,0],2.19,c,14);
    for(let f of sides){
     box(0,3.156,f*2.283,5.932,.472,.277,gold);
     for(let i of sides)box(2.312*i,2.147,2.288*f,.331,4.307,.26,gold);
     beam([2.393*f,3.873,0],[2.786*f,3.873,0],2.286,gold,14)
    }
    gem(0,3.147,2.557,1.037,1.213,.386,aqua);jewel(0,8.023,0,1.984,gold,cream);return 10.126
   }
   case 'sandglass':{
    poles(10.767,2.919,wood);
    for(let i of sides){
     disk(5.388+i*5.144,3.369,.568,gold);
     let p=[0,5.387,0],q=[0,5.381+i*4.926,0];
     beam(p,q,.148,fog,12,15);
     for(let j=0;j<6;j++){
      let a=j*TAU/6;
      beam([.139*sin(a),5.388,.139*cos(a)],[2.23*sin(a),q[1],2.23*cos(a)],.073,teal,4)
     }
    }
    cone(0,1.379,0,2.613,1.699,.146,sand,12);
    cone(0,6.979,0,.136,3.213,1.784,gold,12);disk(3.987,.092,3.873,amber);
    return 10.837
   }
   case 'jade':{
    poles(8.481,2.837,red);box(0,7.94,0,7.756,.477,.69,gold);box(0,8.763,0,8.169,.729,1.078,c);
    for(let f of sides){
     beam([3.635*f,8.807,0],[4.827*f,9.794,0],.381,teal,6,.26);
     let m=f===1?'#5cfbb1':cream;
     for(let i=0;i<8;i++){
      const r=1.266-.118*i,a=i*.27;
      ball(f*1.537*cos(a),4.466+f*1.924*sin(a-.691),.118,r,r,r,m)
     }
     ball(f*1.536,4.44-f*1.184,1.223,.363,.361,.328,teal)
    }
    hoop(0,4.392,0,3.299,.127,gold,0,0,21);return 9.883
   }
   default:return 0
  }
 }
}


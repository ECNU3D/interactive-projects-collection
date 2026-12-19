import * as T from 'three'
const {sin,cos,PI}=Math
export function paintDistrict(g,d){
 const {L,texture,add,pal,PRNG}=g
 const {s,rot,houses,drives,incoming,lines}=d
 const [ctx,map]=texture(1024)
 ctx.scale(1024/110,1024/110);ctx.translate(55,55);ctx.rotate(-rot)
 const [base,border,mark]=[
   ['#efc680','#9d6646','#fff3b5'],['#c58e59','#78492f','#ebc079'],['#edbf7a','#b26c45','#ffda97'],
   ['#9fb9d4','#557497','#d3f5ff'],['#656980','#2a364b','#dfb060'],['#d39561','#875033','#ffdd9f'],['#c7846c','#763735','#f3c584']
 ][L-1]
 const rand=PRNG(590*s.ep)
 const path=(line,w,c,pattern=[])=>{
   ctx.beginPath();ctx.lineJoin='round';ctx.lineCap='butt'
   for(let a of line)ctx.lineTo(...a)
   ctx.setLineDash(pattern);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();ctx.setLineDash([])
 }

 const theme=s.theme,check=(...names)=>names.includes(theme)
 const disk=(x,z,w,h,c)=>{
   ctx.beginPath();ctx.fillStyle=c;ctx.ellipse(x,z,w,h,0,0,2*PI);ctx.fill()
 }
 const rect=(x,z,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x-w/2,z-h/2,w,h)}
 const tile=(x,z,w,h,c,grout,step)=>{
    rect(x,z,w,h,c)
    let n=0
    for(let u=z-h/2;u<z+h/2;u+=step){
      path([[x-w/2,u],[x+w/2,u]],.076,grout)
      for(let i=x-w/2+(n%2)*step;i<x+w/2;i+=2*step)path([[i,u],[i,Math.min(z+h/2,u+step)]],.064,grout)
      n++
    }
 }
 // Some towns are cut into rock, some sit on piers or snow. The large
 // ground fields belong to specific streets, never to a common plaza.
 if(L===5||L===7){
   for(let [ix,h] of houses.entries()){
     ctx.save();ctx.translate(h.x,h.z);ctx.rotate(-h.a)
     tile(0,0,11.5,12.5,L===7?'#d9ad8d':'#515c6f',L===7?'#b8896d':'#353949',1.63)
     ctx.restore()
   }
 }
 if(check('firefly','wish','spring','oasis','fountain','shark','shell','water','whale','palace')){
   const deep=check('shark','shell','water','whale','palace')
   const lake=deep?'#1686ae':check('spring')?'#84dcec':'#44b6b6'
   const z0=-30,w=deep?24:16
   for(let i=0;i<3;i++){
     ctx.beginPath();ctx.fillStyle=[check('oasis')?'#cb9255':'#9ff2de','#80dcd9',lake][i]
     for(let k=0;k<97;k++){
       const a=k*PI/48,t=1.05+.12*sin(3*a)+.1*sin(7*a-.3)
       ctx.lineTo((w-i)*t*cos(a),z0+(12-i)*t*sin(a))
     }
     ctx.fill()
   }
   for(let j=0;j<83;j++){
      const x=(rand()-.5)*w*1.37,z=z0+(rand()-.5)*13
      path([[x,z],[x+1,z+.11],[x+1.92,z]],.117,'#bce6e4a7')
   }
 }
 if(check('star','dream','ghost')){
   const night=check('star')?'#182444':check('dream')?'#ab5373':'#583964'
   for(let [x,z,w] of [[-8,-26,19],[0,-31,16],[6,-29,17],[1,-18,9]]){
      disk(x,z,w,11,night)
   }
   for(let i=0;i<126;i++)disk(rand()*27-14,rand()*15-37,.17,.13,rand()<.6?'#ffc067':'#75f8ff')
 }
 if(check('dino','computer','shop','phone','racing')){
    for(let [q,i] of lines.map((q,i)=>[q,i]))path(q,i?6.8:9.36,L===5?'#acbaca':'#e9edc8')
 }
 const roads=drives.map((q,i)=>[q,incoming[i].w]).concat(lines.map((q,i)=>[q,i?4.3:6.5]))
 const highway=L===5||check('racing','phone','shop')
 const beach=L===6||check('firefly','spring')
 const stone=L===7||check('ancient','sumo','ghost')
 const surface=highway?'#515772':check('ghost')?'#9d829c':check('fashion')?'#ffd1a0':check('star')?'#46446f':base
 for(let [q,w] of roads){path(q,w+.79,border);path(q,w+.44,mark)}
 for(let [q,w] of roads)path(q,w,surface)
 for(let [q,w] of roads){
   if(highway)path(q,.158,mark,[1.132,1.899])
   else if(stone){
     path(q,w,'#46282c47',[.097,1.131])
     path(q,.109,'#6146556b')
   }
   else path(q,w,'#543b303d',[.086,beach?.61:1.892])
 }
 for(let q of lines.slice(0,highway?4:1)){
   if(highway){
      for(let [a,b] of q.slice(1).map((p,i)=>[q[i],p])){
         const az=Math.atan2(b[0]-a[0],b[1]-a[1])
         if(Math.hypot(...a)>32)continue
         ctx.save();ctx.translate(...a);ctx.rotate(-az)
         for(let i=0;i<5;i++)rect(-1.454+.728*i,2.465,.382,1.713,'#f2edd795')
         ctx.restore()
      }
   }
 }
 if(check('racing','fruit')){
   let track=[[-11,40],[-29,24],[-35,-8],[-22,-34],[12,-40],[36,-18],[37,5],[19,34],[-11,40]]
   if(check('racing'))track=[[-22,37],[-40,13],[-39,-21],[-20,-34],[14,-38],[28,-25],[30,5],[19,15],[19,26],[7,39],[-22,37]]
   path(track,6.82,'#fff6da')
   path(track,6.84,'#d4373c',[2.02,2.01])
   path(track,5.31,check('racing')?'#433e55':'#ca7833')
   path(track,.19,'#f8de78',[2.139,1.919])
 }
 if(check('bungee')){
   const valley=[[-19,-36],[-13,-30],[-8,-27],[5,-23],[13,-25],[21,-21]]
   for(let [w,c] of [[10.32,'#91504a'],[8.9,'#643738'],[6.4,'#462b40'],[3.9,'#2b253e']])path(valley,w,c)
   for(let x of [-8,7]){
      path([[x,-36],[x,-16]],3.46,'#5c372b')
      path([[x,-36],[x,-16]],3.31,'#d48846',[.64,.091])
   }
 }
 if(check('baseball')){
   disk(0,-25,16.26,15.97,'#3f9653')
   const diamond=[[0,-9.6],[12,-21.6],[0,-33.6],[-12,-21.6],[0,-9.6]]
   path(diamond,3.47,'#d68d55')
   path(diamond,.232,'#ffffe5')
   for(let [x,z] of diamond){ctx.save();ctx.translate(x,z);ctx.rotate(PI/4);rect(0,0,1.49,1.49,'#fff9d7');ctx.restore()}
   path([[-17,-26],[0,-9],[17,-26]],.224,'#fff6db')
 }
 if(check('fashion')){
   rect(0,-7,5.79,31.7,'#fae7c6');rect(0,-7,5.513,31.7,'#bc355f');rect(0,-7,4.683,31.7,'#f86590')
   for(let i=-4;i<=3;i++)for(let j of [-1,1])disk(j*2.12,4*i-5,.221,.221,'#fff3bf')
 }
 if(check('bowling')){
   for(let j of [-1,1]){
     rect(8*j,-12,5.8,35,'#794327');rect(8*j,-12,5.45,35,'#e9b364')
     for(let i=-2;i<=2;i++)rect(8*j+i,-12,.05,35,'#c9894c')
     for(let i=-2;i<=2;i++)disk(8*j+i,-9.6+Math.abs(i)*.4,.21,.312,'#892f39')
   }
 }
 if(check('railway','train')){
    for(let j of [0,-8.6]){
      const rail=[[-36,-28+j],[35,-28+j]]
      path(rail,4.92,'#9a7363')
      path(rail,4.53,'#6f473a',[.621,.532])
      for(let f of [-1,1]){
        const track=[[-36,-28+j+f*1.5],[35,-28+j+f*1.5]]
        path(track,.436,'#344053');path(track,.215,'#a0b7c8')
      }
    }
    tile(0,-19,34,8,'#ab8a72','#725f54',1.94)
    path([[-17,-22],[17,-22]],.38,'#fff4b2')
 }
 if(check('star')){
    for(let i=0;i<12;i++){
      let z=-21+i*3.7,x=sin(i*.5)*3.4
      ctx.beginPath();ctx.fillStyle='#75f9ff'
      for(let j=0;j<10;j++){let a=j*PI/5,t=j%2?.424:1.273;ctx.lineTo(x+t*sin(a),z-t*cos(a))}
      ctx.closePath();ctx.fill()
    }
 }
 if(check('fountain','spring','oasis')){
    for(let j of [-1,1]){
      let pts=[[j*2,-29],[j*12,-16],[j*9,-7],[j*9,-3]]
      path(pts,2.12,'#fbe4c5');path(pts,1.76,'#5ab7de')
    }
 }
 if(check('heat','rose','fruit')){
   for(let j of [-1,1])for(let q=0;q<4;q++){
      const z=-34+3*q
      path([[j*6,z],[j*14,z]],2.46,'#9a7145')
      path([[j*6,z],[j*14,z]],1.638,check('heat')?'#fbdf88':'#5b8237')
   }
 }
 if(L===7||check('ancient','toy','sumo','doll')){
   tile(0,-27,22,22,'#9a5453','#823c46',2)
   rect(0,-18,5.43,25,'#f7c971');rect(0,-18,4.922,25,'#a62331')
   for(let j of [-1,1])for(let q=-4;q<5;q++){
     ctx.save();ctx.translate(j*1.874,q*2.57-17.5);ctx.rotate(.7854);rect(0,0,.515,.515,'#f7cd7d');ctx.restore()
   }
 }
 if(check('photo')){
   for(let j of [-1,1]){
    rect(j*8.8,-25,4.91,24,'#32364c')
    for(let i=0;i<6;i++)rect(j*8.8,-15.2-i*4,3.34,3.35,'#8599bd')
    for(let i=0;i<21;i++)for(let f of [-1,1])rect(j*8.8+f*2.113,-14-i*1.12,.34,.648,'#fff0b1')
   }
 }
 if(check('prison','factory','computer','tower')){
    tile(0,-27,26,20,'#383f51','#536276',2.56)
    for(let j of [-1,1]){path([[j*10,-37],[j*10,-17]],.693,'#ecc94a',[1.2,.7]);path([[j*8,-37],[j*8,-17]],.163,'#8be5fa')}
 }
 for(let x of houses){
   const {x:u,z,a,k,dx,dz}=x
   const end=[dx+sin(a)*3.68,dz+cos(a)*3.68]
   path([[dx-sin(a)*3,dz-cos(a)*3],end],2.917,base)
   path([[dx-sin(a)*3,dz-cos(a)*3],end],2.917,'#663d2a53',[.094,.844])
   ctx.save();ctx.translate(u,z);ctx.rotate(-a)
   rect(0,0,6*k,5.38*k,border);rect(0,0,5.76*k,5.11*k,base)
   ctx.restore()
 }
 for(let {x,z,k} of d.trees)disk(x+.306*k,z-.266*k,1.47*k,1.019*k,'#32274453')
 for(let {x,z} of d.stalls)disk(x+.389,z-.46,1.91,1.159,'#32274452')
 for(let {x,z} of d.lights)disk(x+.282,z-.326,.779,.483,'#32274469')
 disk(0,-28,4.89,3.81,'#32274452')
 ctx.globalCompositeOperation='source-atop'
 for(let i=0;i<5000;i++){
   let u=rand()*104-52,v=rand()*104-52
   rect(u,v,.074+.366*rand(),.136,i%2?'#6534271e':'#fff4ba39')
 }
 const mat=new T.MeshBasicMaterial({map,alphaTest:.47,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 const ground=add(new T.PlaneGeometry(110,110),mat,'Lanes • '+s.name)
 ground.rotation.x=-PI/2;ground.position.set(s.x,s.y+.012,s.z)
 return ctx.canvas
}
// The prop area sits outside the travel lanes. Long exhibits use actual
// supports or separate collision blocks at each end, not a solid enclosure.
export function stage(g,d,kit){
 const {s,mx,mz,rot,on,color,radius}=d
 const {at,box,cone,beam,gem,ball,bulb,tri,hoop,PRNG,L,pal,obstacles,land,tree,palm,pine,bloom,crystals,batch}=g
 const {section,chunks}=kit
 const [,,,grass,shade,light,sand,brown,rock,teal,red,gold,cream]=pal
 const navy='#283452',ink='#231f36',white='#fffbea',iron='#667697',cyan='#61f2ef',pink='#fb73a2',amber='#ff7537',oak='#854331'
 const pair=[-1,1],T=2*PI,rand=PRNG(s.ep*17+649)
 const check=(...names)=>names.includes(s.theme)
 const under=(x,z,r=1,h=3,depth=r,a=0)=>{
   const [u,v]=on(x,z-28)
   if(kit.doors.some(q=>q.town===s.i&&Math.hypot(u-q.x,v-q.z)<Math.hypot(r,depth)+1.65))return false
   if(land.road(u,v).d<Math.hypot(r,depth)+.21||Math.hypot(x,z-28)<11+Math.hypot(r,depth))return false
   const door=d.radius*(check('ghost','shop','phone','railway','train')?2.14:3.42)+2.97
   if(Math.abs(x)<r+2.9&&z>=door-depth-2)return false
   obstacles.push({x:u,y:s.y,z:v,r:Math.hypot(r,depth),h,a:rot+a,halfW:r,halfD:depth})
   return true
 }
 const named=(name,fn)=>{
   const m=batch(name,mx,s.y,mz,fn);m.rotation.y=rot
   chunks.push({mesh:m,x:mx,z:mz,limit:189});return m
 }
 const pole=(x,z,h,c,r=.21)=>cone(x,h/2,z,r,h,r,c,7)
 const flag=(x,z,h,c)=>{
    pole(x,z,h,iron,.122)
    tri([x,h,z],[x,h-1.37,z],[x+2.55,h-.56,z+.52],c)
    gem(x,h+.1,z,.219,.267,.218,gold)
 }
 const fence=(x,z,w,c)=>{
    for(let f of pair)box(x+f*w*.44,1,z,.193,2,.201,oak)
    for(let h of [.54,1.48])box(x,h,z,w,.232,.125,c)
 }
 const arch=(x,z,h,w,c)=>{
   for(let f of pair){
      if(!under(x+f*w*.5,z,.527,h))continue
      pole(x+f*w*.5,z,h,c,.407)
      for(let t of [.178,h-.681,h+.1])cone(x+f*w*.5,t,z,.621,.343,.599,gold,8)
   }
   box(x,h,z,w+2,.545,.664,c)
   box(x,h+.362,z,w+2.38,.22,.92,gold)
 }
 const lantern=(x,y,z,c)=>{
   ball(x,y,z,.429,.592,.416,c)
   for(let j of pair)cone(x,y+j*.512,z,.241,.153,.239,gold,7)
   gem(x,y-.93,z,.115,.363,.114,c)
 }
 const beamline=(left,right,n,c,lights=false)=>{
   const point=t=>left.map((q,i)=>q+t*(right[i]-q)-(i===1?4.96*t*(1-t):0))
   for(let i=0;i<n;i++){
     const a=point(i/n),b=point((i+1)/n),p=point((i+.5)/n)
     beam(a,b,.039,oak,4)
     if(lights)lantern(p[0],p[1]-.62,p[2],i%2?c:gold)
     else tri(a,b,[p[0],p[1]-.84,p[2]+.114],i%2?cream:c)
   }
 }
 const stands=(x,z,a,c)=>{
    if(!under(x,z,4.83,4.21,1.96,a))return
    at(x,0,z,1,()=>{
      for(let j=0;j<4;j++){
        const h=.64+.814*j
        box(0,h/2,1.48-j,9.54,h,1,j%2?brown:oak)
        box(0,h+.035,1.48-j,9.653,.134,1.059,cream)
        for(let i=-3;i<=3;i++)box(i*1.27,h+.239,1.48-j,1.11,.373,.69,(j+i)%2?c:gold)
      }
      for(let i of pair)flag(i*4.331,-1.4,5.716,c)
    },a)
 }
 named('Monument • '+s.name+' • landscape',()=>{
  switch(s.theme){
   case 'bungee':
    for(let j of pair){
      let x=j*8.041
      for(let k of pair){
        if(!under(x,k*5,.478,11))continue
        pole(x,k*5,11,red,.354)
        box(x,10.26,k*5,1.497,.271,1.384,teal)
      }
      beam([x,10.81,-5],[x,10.81,5],.205,gold)
      beam([x,10.684,.5],[x,4.13,.5],.114,white)
      hoop(x,3.411,.5,.775,.147,navy)
      for(let k of pair)box(x+.65*k,3.36,.5,.634,.629,.336,red)
    }
    if(under(-2,-9,6,7.3,.75)){
      for(let x of [-6.9,2.9])pole(x,-9,9,ink)
      box(-2,6.371,-9,13.19,6.35,.972,gold)
      box(-2,6.371,-8.43,11.98,5.24,.33,teal)
      for(let j=0;j<3;j++){const x=-5.35+j*3.393;ball(x,6.477,-8.223,.83,1,.312,[cream,red,cream][j]);gem(x,6.49,-7.95,.343,.557,.133,navy)}
    }
    break
   case 'baseball':
    for(let f of pair){stands(f*10,-5,-.91*f,color);flag(f*11.267,2,8,red)}
    if(under(0,-10,7,11,.655)){
      for(let x of [-5,5])pole(x,-10,8.79,teal)
      box(0,8.16,-10,14.94,7.71,.71,navy)
      for(let i=0;i<10;i++)box(-6+i*1.34,8.231,-9.588,.041,5.87,.07,cream)
      for(let i=0;i<4;i++)box(0,5.29+i*1.912,-9.588,12.052,.068,.07,cream)
      for(let i=0;i<9;i++)for(let j of pair)gem(-5.34+i*1.34,7.23+j*.93,-9.45,.254,.416,.071,(i+2*j)%3?gold:red)
    }
    break
   case 'ghost':
    for(let f of pair)for(let j=0;j<5;j++){
      let x=f*(7.7+rand()*2.4),z=j*3.62-5
      if(!under(x,z,.862,2.776,.476))continue
      box(x,.165,z,1.785,.331,1.082,rock)
      box(x,1.511,z,.451,2.568,.378,navy,.099*f)
      box(x,1.91,z,1.419,.439,.334,navy,.099*f)
      gem(x,2.96,z,.317,.833,.33,cyan)
    }
    break
   case 'fashion':
    for(let f of pair)for(let j=0;j<5;j++){
      let x=f*(4.05+.8*(4-j)),z=3+j*2.053
      if(!under(x,z,.41,3.22))continue
      pole(x,z,2.53,cream,.195)
      gem(x,2.743,z,.492,.637,.471,pink)
      if(j<4)beam([x,1.89,z],[x-.8*f,1.89,z+2.065],.091,color,6)
    }
    for(let f of pair)stands(f*10,6,-f*1.37,pink)
    break
   case 'racing':
    for(let f of pair){
      stands(f*8.274,1.213,-f*1.297,color)
      for(let k=0;k<4;k++){
        let x=f*(5.44+(k%2)*2.437),z=7.47+3*Math.floor(k/2)
        if(!under(x,z,.978,1.55))continue
        for(let i=0;i<=k%3;i++){cone(x,.21+.49*i,z,.938,.496,.927,ink,10);cone(x,.21+.49*i,z,.942,.126,.934,cream,10)}
      }
    }
    break
   case 'funfair':{
     let prev
     for(let j=0;j<=56;j++){
       let a=T*j/56,x=10.552*sin(a),z=8.354*cos(a),y=6.381+3.068*sin(a*2.13)+1.538*cos(a*3.111)
       let p=[x,y,z]
       if(prev){beam(prev,p,.216,red);beam([prev[0],prev[1]-.612,prev[2]],[x,y-.612,z],.141,gold)}
       if(j%4===0&&under(x,z,.272,y))pole(x,z,y,teal,.191)
       if(j%2===0)beam([x,y-.612,z],p,.136,red)
       if(j>=44&&j<=48&&j%2===0){box(x,y+.619,z,2.37,.965,1.44,j===46?gold:teal,.39,-a);box(x,y+1.148,z,1.44,.271,1.437,cream,.39,-a)}
       prev=p
     }
     break
   }
   case 'firefly':case 'wish':case 'phoenix':
    for(let f of pair){
      if(!under(8.37*f,-4,1.22,18))continue
      tree(8.37*f,-4,3.83)
      for(let i=0;i<17;i++){
        let a=T*i/17,y=4.65+i*.542,x=f*8.37+4.36*sin(a),z=-4+4.36*cos(a)
        gem(x,y,z,.361,.735,.369,check('phoenix')?amber:check('wish')?gold:cyan,.371)
      }
    }
    beamline([-8.37,8.35,-4],[8.37,9.843,-4],15,gold,true)
    break
   case 'rose':case 'heat':case 'fruit':
    for(let f of pair)for(let i=0;i<5;i++){
       let x=f*(6.835+rand()*4.75),z=-5.649+3.55*i
       if(!under(x,z,1,5.44))continue
       if(check('heat')){
         pole(x,z,3.184,oak);cone(x,3.851,z,2.535,1.377,.136,i%2?gold:color,8)
       }else if(check('fruit')){
         tree(x,z,1.535)
         for(let j=0;j<7;j++)ball(x+2.472*sin(j),4.054+j*.342,z+2.477*cos(j),.657,.66,.612,j%2?amber:red)
       }else{
         pole(x,z,2.674,teal)
         for(let j=0;j<7;j++)ball(x+.793*cos(j),2.422+.178*j,z+.79*sin(j),.812,.814,.451,i%2?pink:red,.37,j)
       }
    }
    break
   case 'spring':case 'fountain':case 'oasis':
    for(let i=0;i<20;i++){
      let a=i*2.399,x=(9+rand()*2)*sin(a),z=7.332*cos(a)
      if(z>4&&Math.abs(x)<4||!under(x,z,.921,1.781))continue
      if(check('spring')&&i%4===1)crystals(x,z,1.452,true)
      else ball(x,.413,z,1.081,.893+rand(),.841,check('spring')?white:rock,.351)
    }
    for(let i of pair){
      let x=i*7,z=-7
      if(under(x,z,.712,8.527))check('oasis')?palm(x,z,1.958):pine(x,z,1.502)
    }
    break
   case 'bowling':case 'sumo':
    for(let f of pair){
      if(check('sumo'))stands(f*8.774,1.313,-1.57*f,red)
      else for(let j=0;j<4;j++)for(let i=0;i<=j;i++){
        const x=f*8+(i-j*.5),z=6-j*1.713
        if(!under(x,z,.441,1.878))continue
        cone(x,.604,z,.392,1.197,.197,white,8)
        cone(x,1.19,z,.218,.153,.218,red)
        ball(x,1.448,z,.274,.382,.274,white)
      }
    }
    if(check('sumo'))beamline([-9,7,-5],[9,7,-5],13,red)
    break
   case 'railway':case 'train':
     for(let i=0;i<4;i++){
       const x=-10.41+6.948*i,z=-8.553
       if(!under(x,z,3.167,3.264,1.41))continue
       box(x,1.263,z,6.071,1.133,2.941,navy)
       for(let j of pair)for(let f of pair)beam([x+1.835*j,.743,z+1.358*f],[x+1.835*j,.743,z+1.661*f],.691,ink,8)
       if(check('railway')){box(x,2.664,z,5.765,2.331,2.626,color)
         for(let f of pair)for(let j=-1;j<2;j++)box(x+1.658*j,2.987,z+1.356*f,1.219,.974,.126,cream)
       }else{beam([x-2.72,2.985,z],[x+2.72,2.985,z],1.605,iron,10)
         for(let j of pair)beam([x+1.731*j,2.985,z],[x+1.973*j,2.985,z],1.663,red,10)}
     }
     arch(0,10.29,5.68,12.154,teal)
     break
   case 'phone':
     for(let j of pair){
       for(let i of pair){
         const x=9*j,z=i*9
         if(!under(x,z,.363,9.263))continue
         pole(x,z,9.263,oak)
         box(x,8.523,z,2.173,.28,.319,oak)
         for(let f of pair)cone(x+f*.872,8.852,z,.145,.616,.135,teal)
       }
       beamline([9*j,8.81,-9],[9*j,8.81,9],9,color,true)
     }
     break
   case 'shop':case 'doll':case 'photo':case 'dino':
     for(let j of pair)for(let i of pair){
        let x=j*8.781,z=i*6.174
        if(!under(x,z,1.46,4.431))continue
        if(check('photo')){
          for(let f of pair)box(x+1.54*f,2.417,z,.263,4.926,.432,color)
          for(let y of [.526,4.534])box(x,y,z,3.267,.288,.428,white)
          continue
        }
        at(x,0,z,check('doll')?1:.832,()=>{
          for(let f of pair){box(.42*f,.76,0,.422,1.442,.42,navy);ball(f*.511,.217,.183,.355,.265,.612,ink)}
          box(0,1.965,0,1.692,1.484,1.334,color,.041)
          bulb(0,3.277,0,1.18,1.072,1.012,check('dino')?light:cream)
          for(let f of pair)gem(f*.432,3.327,.96,.156,.267,.074,ink)
          cone(0,4.276,0,1.347,.623,.77,check('shop')?red:gold,8)
        })
     }
     break
   case 'dream':case 'ice':case 'star':
     for(let i=0;i<12;i++){
        let t=i*T/12,x=10.788*sin(t),z=9.311*cos(t)
        if(z>5&&Math.abs(x)<4||!under(x,z,.862,8))continue
        let h=rand()*5+3
        pole(x,z,h,check('ice')?'#c9fbff':navy,.31)
        gem(x,h,z,.87,1.412,.858,check('dream')?pink:cyan)
        if(check('ice'))for(let j=0;j<3;j++)for(let f of pair)beam([x,h*.46+j*.201*h,z],[x+f*2.375,h*.536+j*.201*h,z],.141,white,5,.29)
     }
     break
   case 'shark':case 'whale':case 'water':case 'shell':
    for(let f of pair){
      let x=9*f
      for(let i=0;i<4;i++){
         let z=i*2.41+3.55
         box(x,.054,z,3.126,.116,2.373,brown)
         if(under(x+f*1.52,z,.28,1.25))pole(x+f*1.52,z,1.23,oak,.214)
      }
      if(check('water')||!under(x,-4,2.14,11,3.894))continue
      at(x,0,-4,1,()=>{
        box(0,1.15,0,3.885,2.188,6.939,oak)
        box(0,2.196,0,4.077,.465,7.389,cream)
        for(let i=0;i<4;i++)box(0,.493*i+.886,3.778,2.445+i*.386,.593,1.073+i*.61,brown)
        pole(0,0,12,oak)
        for(let i=0;i<3;i++){
           let w=2.693-i*.483,y=4.237+2.496*i
           box(0,y+1.14,0,w*2,.163,.217,gold)
           box(0,y,.165,w*1.873,2.079,.136,i%2?white:cream,0,0,.248)
        }
        tri([0,12,0],[0,10.853,0],[2.802,11.414,0],red)
        if(check('whale')){
          bulb(0,1.943,5.467,1.31,1.34,.94,'#ebdbe7')
          for(let i of pair)ball(.47*i,1.99,6.319,.301,.365,.109,ink)
        }
      },-.43*f)
    }
    break
   case 'computer':case 'factory':case 'tower':
    for(let f of pair){
      const x=f*8.46
      for(let j of pair){
         const z=7.323*j
         if(!under(x,z,1.572,14.213))continue
         const h=10.572+3.38*j
         pole(x,z,h,iron,1.412)
         for(let k=0;k<6;k++)cone(x,h*.161*k+1.133,z,1.526,.311,1.548,k%2?gold:teal,8)
         box(x,h,z,3.163,.883,3.164,navy)
         gem(x,h+1.084,z,.594,.837,.576,cyan)
         beam([x,5.133,z],[x,6.832,z],.47,amber)
      }
      beam([x,6.54,-7],[x,6.54,7],.467,amber,8)
    }
    beam([-8,6.717,7],[8,6.717,7],.427,iron)
    for(let i=-5;i<=5;i++)box(i*1.347,6.725,7,.34,.988,.976,gold)
    break
   default:
    for(let f of pair){
       const x=f*9.079
       for(let j=-2;j<=2;j++){
          const z=4*j,h=check('ruins')?2.27+rand()*4:6.576
          if(!under(x,z,.794,h))continue
          pole(x,z,h,check('palace','ancient')?cream:check('prison')?ink:red,.597)
          for(let y of [.339,h])cone(x,y,z,.859,.669,.849,gold,8)
          if(!check('ruins')){box(x,h+.635,z,3.871,.597,4.041,teal);box(x,h+1.184,z,1.669,.657,4.048,brown)}
          lantern(x-f*1.161,h-.724,z,check('palace')?cyan:color)
       }
    }
    if(!check('ruins'))arch(0,10.522,6.157,11.458,teal)
  }
 })
}



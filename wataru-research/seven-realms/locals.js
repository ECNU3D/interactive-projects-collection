import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const tau=2*Math.PI
const hues=[0xf16a4f,0xf8c957,0x32948b,0x78b9ff,0x7974cc,0xe297ac,0xf79942]
export function locals(scene,level,indoor=false){
 const R=new T.Group(),vents=[],walkers=[],moves=[],sparks=[],near=[]
 scene.add(R)
 function solid(fn){
   const arr=[]
   function part(type,c,x,y,z,w,h=w,d=w,rz=0,rx=0){
     let g=type===0?new T.BoxGeometry():type===1?new T.SphereGeometry(.5,10,8):type===2?new T.CylinderGeometry(.46,.5,1,10):new T.ConeGeometry(.5,1,9)
     g.scale(w,h,d);g.rotateZ(rz);g.rotateX(rx);g.translate(x,y,z);g.deleteAttribute('uv')
     let color=new T.Color(c),cols=new Float32Array(g.attributes.position.count*3)
     for(let i=0;i<cols.length;i+=3)color.toArray(cols,i)
     g.setAttribute('color',new T.BufferAttribute(cols,3));arr.push(g)
   }
   fn(part)
   const o=new T.Mesh(mergeGeometries(arr,false),new T.MeshLambertMaterial({vertexColors:true}))
   arr.forEach(g=>g.dispose());return o
 }
 function add(o,p,limit=52){o.position.copy(p);R.add(o);near.push([o,limit]);return o}
 function resident(s){
   const i=s.i,L=hues[(i+level)%7],skin=i%2?0xf9ba88:0xffd4a0,hair=[0x59291b,0x372731,0x6e4333,0x56372f][i%4]
   const person=solid(f=>{
    for(const side of [-1,1]){
      f(1,0x5f3a32,.136*side,.118,.06,.235,.2,.34);f(2,0x254462,.136*side,.308,0,.192,.325,.2)
      f(2,L,.293*side,.777,0,.21,.424,.22,side*.27);f(1,skin,.348*side,.565,.014,.17)
    }
    f(2,L,0,.68,0,.551,.608,.39);f(2,0x60333b,0,.59,0,.57,.121,.42)
    f(1,0xffdc72,0,.61,.216,.125,.098,.032);f(2,0xffecb5,0,.99,0,.53,.093,.4)
    f(1,skin,0,1.286,0,.711,.66,.681);f(1,hair,0,1.315,-.096,.748,.735,.596)
    f(1,hair,0,1.521,.007,.757,.303,.685)
    for(let k of [-1,1]){
      f(1,skin,k*.34,1.244,0,.127,.164,.106)
      f(1,0x28232b,k*.136,1.294,.316,.064,.118,.034)
      f(1,0xfffbe7,k*.135,1.318,.335,.021)
      f(1,0xf28b75,k*.187,1.222,.279,.098,.043,.026)
    }
    f(1,0x863d31,0,1.176,.319,.077,.026,.025)
    if(i%2===0){f(2,0xf7c25f,0,1.54,0,.98,.073,.94);f(3,0xe7a547,0,1.712,0,.926,.305,.88);f(1,L,0,1.862,0,.09)}
    else{f(1,L,0,1.626,0,.762,.34,.66);f(2,0xffe8a7,0,1.534,0,.766,.1,.683);f(1,0xffffff,0,1.836,0,.153)}
    f(0,0x9c5936,0,.799,-.29,.552,.51,.244)
    f(0,0xf0c688,0,.963,-.303,.59,.061,.26)
    f(0,0xf0c688,0,.659,-.303,.59,.061,.26)
   })
   add(person,{x:s.x+6.95,y:s.y,z:s.z+3.2})
   person.rotation.y=-.8
   walkers.push([person,s])
   return person
 }
 function sign(s){
   let x=s.x-7.3,z=s.z+8.35
   let o=solid(p=>{
    for(let d of [-1,1]){
     p(2,0x9e5634,d*1.35,1.33,0,.145,2.66,.15)
     p(1,0xeabe60,d*1.35,2.66,0,.232)
    }
    p(0,0x371f19,0,1.826,0,3.76,1.206,.173)
    p(0,0xdeaa54,0,2.392,0,3.91,.107,.272)
    p(0,0xdeaa54,0,1.241,0,3.91,.107,.272)
   })
   const canvas=document.createElement('canvas');canvas.width=768;canvas.height=220
   const pen=canvas.getContext('2d');pen.fillStyle='#16383d';pen.fillRect(0,0,768,220);pen.fillStyle='#ffe4a0';pen.textAlign='center'
   pen.font='bold 84px KaiTi,serif';pen.fillText(s.place,384,114,695);pen.font='bold 37px Microsoft YaHei';pen.fillText('第 '+s.ep+' 话   ·   '+s.episode.name,384,187,692)
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
   for(let d of [-1,1]){
    let m=new T.Mesh(new T.PlaneGeometry(3.68,1.04),new T.MeshBasicMaterial({map}))
    m.position.set(0,1.826,d*.092);m.rotation.y=d<0?Math.PI:0;o.add(m)
   }
   add(o,{x,y:s.y,z},40)
 }
 function bush(pos,herb){
   const o=solid(f=>{
    for(let i=0;i<8;i++){const a=tau*i/8;f(1,i%2?0x249465:0x7cbd4e,.37*Math.cos(a),.328,.37*Math.sin(a),.56,.73,.48,Math.cos(a)*-.6)}
    for(let i=0;i<4;i++){let a=i*1.57;f(1,herb?0x74f2ff:0xff3930,.315*Math.sin(a),.684,.32*Math.cos(a),.25,.28,.25);f(1,0xffed91,.315*Math.sin(a),.799,.32*Math.cos(a),.11)}
   })
   o.position.copy(pos);R.add(o);return o
 }
 function camp(pos){
   const o=solid(f=>{for(let i=0;i<10;i++)f(1,i%2?0x71625f:0x4f4952,.66*Math.sin(.628*i),.109,.66*Math.cos(.628*i),.5,.29,.473)
    f(2,0x854325,0,.26,0,.198,1.262,.22,-1.3)
    f(2,0x854325,0,.257,0,.198,1.26,.22,0,1.3)
    for(let d of [-1,1])f(2,0x6a4235,d*.64,.883,0,.095,1.71,.102,d*.18)
    f(2,0x704937,0,1.655,0,.083,2,.082,1.57);f(2,0x3b4650,0,1.39,0,.05,.54,.05)
    f(1,0x283745,0,1.09,0,.69,.48,.669);f(2,0x535551,0,1.239,0,.72,.079,.72)
   })
   const fire=new T.Mesh(new T.ConeGeometry(.41,.869,7),new T.MeshBasicMaterial({color:0xff9926}))
   fire.position.y=.621;o.add(fire);moves.push(t=>{fire.scale.y=1+.1*Math.cos(t*12)+.09*Math.sin(t*19)})
   add(o,pos)
 }
 function jar(pos){
   const vessel=solid(f=>{
     f(2,0xa94632,0,.56,0,1.12,.88,1.12)
     f(2,0x49647a,0,1.05,0,.91,.2,.91)
     f(1,0xab4235,0,1.19,0,.57,.32,.57)
     for(let y of [.08,.24,.86,1.09])f(2,0xffcc71,0,y,0,1.15,.081,1.15)
     for(let i of [-1,1]){
       f(0,0x9cfafa,0,.54,i*.519,.29,.29,.08,Math.PI/4)
       f(0,0x9cfafa,i*.519,.54,0,.08,.29,.29,0,Math.PI/4)
     }
   })
   const marker=solid(f=>{
     f(2,0x5a352d,0,1.95,0,.12,4,.12)
     f(1,0xffc268,0,4,0,.31)
     f(0,0x832b39,.53,3.04,0,1.03,1.68,.043)
     f(0,0xffc268,.53,3.12,0,.54,.54,.063,Math.PI/4)
     f(0,0x832b39,.53,3.12,0,.3,.3,.098,Math.PI/4)
     f(0,0xffc268,.53,2.34,0,1.03,.071,.075)
   })
   add(marker,pos.clone().add(new T.Vector3(-1.23,0,-.51)),85)
   R.add(vessel);vessel.position.copy(pos)
   const wind=current(pos,true)
   return {vessel,wind,marker}
 }
 function current(pos,temp=false){
   const parent=new T.Group();if(temp){R.add(parent);parent.position.copy(pos);parent.visible=false}else{add(parent,pos,136);vents.push(pos)}
   const g=new T.BufferGeometry(),coords=[]
   for(let i=0;i<42;i++){
     let a=i/42*4.6,r=1.1+.83*i/42;coords.push(Math.cos(a)*r,.61*i/42,Math.sin(a)*r)
   }
   g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
   for(let j=0;j<8;j++){
     let o=new T.Line(g,new T.LineBasicMaterial({color:0xe0ffff,transparent:true,opacity:.69,depthWrite:false}));parent.add(o)
     moves.push(t=>{const u=(j*.125+t*.36)%1;o.position.y=.14+u*11;o.rotation.y=-t*3.4+j*4;o.scale.setScalar(.87+u*.42);o.material.opacity=.91*(1-u)})
   }
   for(let k=0;k<2;k++){
     const r=new T.Mesh(new T.RingGeometry(2.2+k*.33,2.27+k*.33,60),new T.MeshBasicMaterial({color:0x89fffa,transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false}))
     parent.add(r);r.rotation.x=-Math.PI*.5;r.position.y=.1+k*.08
   }
   if(temp)return parent
   const flag=solid(f=>{
     f(2,0x82583e,0,2.32,0,.136,4.64,.136)
     f(1,0xffdf84,0,4.67,0,.24)
     f(0,0x24c2ba,.86,4.16,0,1.78,.725,.05);f(0,0xfff5cf,.89,4.16,0,.42,.42,.073,.785)
   });flag.position.set(-2.9,0,0);parent.add(flag)
 }
 if(!indoor)current(new T.Vector3(8.3,0,13.8))
 function update(dt,t,p,time){
    for(let fn of moves)fn(t)
    for(let [o,d]of near)o.visible=o.position.distanceToSquared(p)<d*d
    for(let [o,s]of walkers){
       if(!o.visible)continue
       const d=o.position.distanceTo(p)
       if(d<4){o.rotation.y=Math.atan2(p.x-o.position.x,p.z-o.position.z);continue}
       o.position.x=s.x+6.6+.96*Math.sin(t*.45+s.i)
       o.position.z=s.z+4.8+3.1*Math.sin(t*.53)
       o.rotation.y=Math.atan2(.432*Math.cos(t*.45+s.i),1.643*Math.cos(t*.53))
       o.position.y=s.y+.056*Math.abs(Math.sin(t*4))
    }
 }
 function dispose(){R.removeFromParent();R.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()})}
 return {resident,sign,camp,bush,current,jar,vents,update,dispose}
}


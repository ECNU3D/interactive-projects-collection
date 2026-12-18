import * as T from 'three';
import {buildShops,buildHouse} from './shops.js';
import {PI,TAU,random,mesh,group,box,ball,rod,link,batch,canvasMap,panel,words,star,makePad,makeBox} from './art.js';
export const booths=[[-5.48,25.5],[5.49,6.9]],mail=[5.05,24];
export const boxes=[{x:14,z:16,w:1.85,d:1.85,h:1.52}];
export const pad={x:-13,z:16,r:1.13};
export const shards=[{x:-1.68,y:.96,z:23.5},{x:14,y:1.32,z:16},{x:-13,y:3.02,z:16}];
export const polePoints=[];
export const gateZ=2.5;
export const observatory=[4.93,28.98];
const seed=random(792048);
function floor(p,map,x,z,w,d,y){
  const o=mesh(p,new T.PlaneGeometry(w,d),new T.MeshLambertMaterial({map}),x,y,z);
  o.rotation.x=-PI/2;o.receiveShadow=true;return o;
}
function streetSurface(p){
  const asphalt=canvasMap(768,768,(c,w,h)=>{
    const img=c.createImageData(w,h),data=img.data;
    for(let i=0;i<data.length;i+=4){
      const a=seed()*21+seed()*13;
      data[i]=97+a;data[i+1]=111+a;data[i+2]=126+a;data[i+3]=255;
    }
    c.putImageData(img,0,0);
    for(let i=0;i<8300;i++){
      c.fillStyle=seed()<.55?'#d5ceab26':'#34435a26';
      c.fillRect(seed()*w,seed()*h,seed()*2+.4,seed()*2+.4);
    }
    for(let i=0;i<27;i++){
      let x=seed()*w,y=seed()*h;
      c.beginPath();c.moveTo(x,y);
      for(let j=0;j<7;j++){x+=seed()*11-3;y+=seed()*6-2;c.lineTo(x,y)}
      c.strokeStyle='#2b34451e';c.lineWidth=seed()*1.7;c.stroke();
    }
  },10);
  floor(p,asphalt,0,8,82,82,-.015);
  const marks=group(p),white=0xfff5d8;
  const side=canvasMap(512,512,(c,w,h)=>{
    c.fillStyle='#aa9c8b';c.fillRect(0,0,w,h);
    for(let i=0;i<8;i++)for(let j=0;j<12;j++){
      const tone=['#e7c0a1','#e9c5ad','#deb499','#e2b99c','#e1b69c','#d4aa91'][(seed()*6)|0];
      for(let k=-1;k<1;k++){
        const x=64*i+32*(j%2)+k*512,y=512*j/12;
        c.fillStyle=tone;c.fillRect(x+1,y+1,62,41);
        c.fillStyle='#f5dac5bb';c.fillRect(x+1,y+1,62,1.5);
      }
    }
  });
  function path(x,z,w,d,wide){
    const m=side.clone();m.repeat.set(w/3.55,d/3.55);m.needsUpdate=true;
    floor(p,m,x,z,w,d,.102);
    const l=wide?w:d,length=l/Math.round(l/.89);
    for(let i=0;i<Math.round(l/.89);i++){
      const offset=(i+.5)*length-l/2;
      box(marks,0xd3d0be,wide?length-.015:.24,.119,wide?.24:length-.015,wide?x+offset:Math.sign(x)*4.40,.046,wide?z+Math.sign(16-z)*(d/2-.02):z+offset);
    }
  }
  for (const s of [-1,1]){
    for(const [z,len] of [[32,24],[6,12]]){
      path(s*6.85,z,4.9,len,false);
      box(marks,white,.112,.01,len,s*3.91,-.006,z);
      box(marks,0x657680,.36,.009,len,s*4.12,-.009,z);
      for(let k=0;k<len/5;k++){
        const dz=z-len/2+1.5+k*5;
        box(marks,0x2b3d53,.252,.012,.64,s*4.13,-.003,dz);
        for(let j=-4;j<=4;j++)box(marks,0x849499,.245,.016,.026,s*4.13,.005,dz+j*.068);
      }
      for(let dz=z-len/2+.3;dz<z+len/2;dz+=1.49){
        box(marks,0xdb9938,.29,.009,1.44,s*5.2,.106,dz);
        for(let j=-1;j<=1;j++)box(marks,0xf6bc49,.046,.016,1.415,s*5.2+.082*j,.11,dz);
      }
    }
    for(const t of [-1,1]){
      path(s*14,16+t*4.82,16,1.64,true);
      box(marks,white,16,.01,.11,s*13,-.006,16+t*3.52);
    }
    for(let i=-5;i<=5;i++){
      box(marks,white,.40,.011,2.18,i*.694,-.005,16+s*4.90);
      box(marks,white,1.52,.011,.388,s*5.7,-.005,16+i*.617);
    }
    box(marks,white,3.50,.013,.19,s*1.88,-.005,16+s*6.56);
  }
  for(let z=25;z<44;z+=4.5)box(marks,0xe4dcbe,.085,.009,1.47,0,-.007,z);
  for(let i=0;i<3;i++)box(marks,0xeed096,.078,.009,1.26,0,-.007,4.5+i*1.48);
  const cover=canvasMap(256,256,c=>{
    c.translate(128,128);c.fillStyle='#344457';c.beginPath();c.arc(0,0,127,0,TAU);c.fill();
    c.strokeStyle='#667888';
    for(let i=0;i<6;i++){
      c.lineWidth=i===0?8:5;c.beginPath();c.arc(0,0,116-i*17,0,TAU);c.stroke();
    }
    for(let i=0;i<20;i++){c.rotate(PI/10);c.fillStyle='#75818b';c.fillRect(32,-2,75,4)}
    words(c,'星',0,1,38,'#a9b0ad');
  });
  for(let i=0;i<5;i++)panel(p,cover,.75,.75,(i%2?1:-1)*2.38,.001,5.83+7.7*i,-PI/2);
  batch(marks,false,true);
}
function tree(p,x,z,scale=1){
  const t=group(p,x,.08,z);t.scale.setScalar(scale);
  rod(t,0x775b44,.102,2.36,0,1.18,0,9,.16);
  for(let i=0;i<5;i++){
    const a=i*TAU/5;
    link(t,0x77533e,.052,[0,1.33,0],[Math.cos(a)*.68,2.3,Math.sin(a)*.68]);
  }
  for(let i=0;i<17;i++){
    const a=i*2.4,s=seed(),w=1.13*Math.sqrt(1-s);
    const x=Math.cos(a)*w,z=Math.sin(a)*w,h=2.45+s*1.46;
    const tint=(x<0?.27:0)+s+.25*seed();
    const r=.49+.31*seed();
    ball(t,tint<.39?0x27794d:tint<.77?0x43a643:tint<1.04?0x76bc37:0x9ccf40,x,h,z,r,r*.99,r);
  }
}
function garden(p,x,z,w,h){
  box(p,0xb8aea1,w,.30,h,x,.15,z);
  for(let i=0;i<Math.floor(6*w*h);i++){
    const k=seed(),a=x+(seed()-.5)*w,b=z+(seed()-.5)*h;
    ball(p,k<.32?0x427e3d:k<.68?0x76b943:0x5aab39,a,.34+k*.16,b,.28,.21,.25);
    if(k>.41)ball(p,[0xffe280,0xf45c65,0xf8f5ee][i%3],a+.03,.64,b+.03,.058);
  }
}
function vending(p,x,z){
  const g=group(p,x,.10,z,x>0?-PI/2:PI/2);
  box(g,x<0?0xe73830:0x279aba,1.18,1.95,.72,0,1.02,0);
  box(g,0x731f2a,1.02,.26,.04,0,.36,.38);
  box(g,0x232c39,.95,.18,.055,0,.37,.383);
  box(g,0xfff6dc,1.059,.87,.06,0,1.46,.367);
  for(let i=-3;i<=3;i++)for(let j=0;j<3;j++){
    const y=1.16+j*.26,tint=[0x3974b3,0xffbe35,0xe34328,0x63ba6c][(i+3+j)%4];
    rod(g,tint,.048,.158,i*.135,y,.433);
    rod(g,0xfaffa8,.049,.046,i*.135,y+.012,.433);
    rod(g,0xdfebf2,.041,.022,i*.135,y+.081,.433);
    box(g,0x294762,.096,.033,.021,i*.135,y-.107,.427);
  }
  box(g,0x273248,.31,.23,.04,.302,.828,.374);
  box(g,0x85efc6,.12,.054,.04,.26,.88,.401);
  box(g,0xced7e2,.10,.061,.04,.38,.79,.401);
  panel(g,canvasMap(512,210,c=>{c.rotate(-.075);words(c,'SODA!',246,137,124,'white','#781221',8)}),.675,.30,-.204,.794,.39,0,true);
  for(const i of [-1,1])box(g,0x30414e,.19,.18,.61,i*.41,.08,0);
}
function cables(p){
  for(const s of [-1,1]){
    const x=s*4.97,offset=s===-1?0:.55;
    const zs=[1,10.82,21.45,32.18,42.3].map(z=>z+offset);
    for(const [i,z] of zs.entries()){
      polePoints.push([x,z]);
      rod(p,0x879293,.087,8.1,x,4.05,z,10,.143);
      for(const y of [7.7,6.83,5.54]){
        box(p,0x404e56,1.47,.084,.104,x,y,z);
        for(const d of [-1,1]){
          rod(p,0xc9e4e4,.076,.143,x+.58*d,y+.1,z,8);
          rod(p,0x524d4b,.07,.098,x,y+.13,z,8);
        }
      }
      for(let j=0;j<7;j++)rod(p,j%2?0x313539:0xfed140,.144,.11,x,.58+j*.11,z);
      if(i%2){
        rod(p,0x426074,.218,.67,x+.29*s,6.2,z);
        link(p,0x405769,.048,[x,4.05,z],[x-s*.72,4.18,z]);
        ball(p,0xebe6c9,x-s*.86,4.14,z,.316,.128,.175);
      }
      if(i){
        const l=zs[i-1];
        for(const [d,y] of [[-.58,7.88],[.58,7.88],[0,7.88],[-.58,6.99],[.58,5.70],[.5,5.57]]){
          const point=t=>[x+d,y-(.38+d*.19)*Math.sin(t*PI),l+(z-l)*t];
          for(let j=0;j<7;j++)link(p,0x24324b,.012,point(j/7),point((j+1)/7),4);
        }
      }
    }
  }
}
function flags(p,z,h){
  for(let i=0;i<22;i++){
    const point=u=>[-6.38+u*12.76,h-Math.sin(u*PI)*1.19,z];
    const a=point(i/22),b=point((i+1)/22);
    link(p,0x514649,.014,a,b,5);
    const [x,y]=point((i+.5)/22),o=mesh(p,new T.ConeGeometry(.269,.597,4),
      new T.MeshLambertMaterial({color:[0xff4d3b,0xffcd31,0x33bedb,0xeff8df][i%4]}),x,y-.302,z);
    o.rotation.z=PI;o.scale.z=.074;o.rotation.x=.13+seed()*.2;
  }
}
function arch(p){
  const g=group(p,0,0,18.92),dark=0x086675,teal=0x1eb7bf;
  for(const s of [-1,1]){
    const x=s*4.22;polePoints.push([x,18.92]);
    box(g,dark,.23,5.56,.29,x,2.78,0);
    box(g,teal,.14,5.56,.08,x,2.78,.165);
    box(g,0xcad8da,.43,.49,.49,x,.21,0);
    for(let i=0;i<3;i++)box(g,0xffb224,.274,.082,.345,x,.73+i*.26,0);
    link(g,teal,.092,[x,3.14,0],[s*3,4.71,0]);
    box(g,0xf2f4e6,.423,.21,.4,x,5.49,0);
    ball(g,0xffc92b,x,5.79,0,.245);
  }
  for(const [r,y,col] of [[.15,4.55,dark],[.084,4.34,teal],[.081,5.19,dark]]){
    const pt=u=>[-4.31+8.62*u,y+.73*Math.sin(PI*u),0];
    for(let i=0;i<25;i++)link(g,col,r,pt(i/25),pt((i+1)/25));
  }
  const sign=canvasMap(1536,284,(c,w,h)=>{
    const rect=(o,r,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(o,o,w-2*o,h-2*o,r);c.fill()};
    rect(1,111,'#183b57');rect(10,109,'#fff7cd');rect(22,96,'#e94827');rect(30,85,'#ff6036');
    c.fillStyle='#ec472a';c.fillRect(110,153,w-220,99);
    for(const s of [-1,1])for(let i=0;i<3;i++){
      c.fillStyle='#ffe98d';c.fillRect(w/2+s*(547+i*36)-14,124-12*i,24,45+24*i);
    }
    for(const [i,ch] of [...'星光商店街'].entries()){
      const x=w/2+215*(i-2);
      words(c,ch,x,153,179,'#a82e13','#9e2a18',14);
      words(c,ch,x,142,179,'#fffbdf','#fffadd',4);
    }
  });
  for(const s of [-1,1]){
    const panelGroup=group(g,0,5.52,s*.195,s<0?PI:0);
    panel(panelGroup,sign,6.09,1.12,0,0,.02,0,true);
    for(const k of [-1,1])star(panelGroup,.379,k*3.68,-.464,.047);
  }
  for(let j=-13;j<=13;j++)ball(g,0xffec97,j*.31,4.31+.73*Math.cos(j*PI/28),.086,.052);
}
function mailbox(p){
  const o=group(p,mail[0],.103,mail[1],-.76);
  rod(o,0x41505a,.082,.69,0,.34,0);
  box(o,0xdb392c,.67,.83,.555,0,1.,0);
  box(o,0xf6442e,.73,.093,.611,0,1.422,0);
  box(o,0x752924,.497,.092,.056,0,1.282,.277);
  box(o,0xff6542,.54,.038,.137,0,1.337,.305);
  panel(o,canvasMap(256,256,c=>{words(c,'〒',128,77,129,'white');words(c,'POST',128,178,54,'#fff8d7')}),.43,.43,0,1,.289,0,true);
}

// Rooftop lift. Its mirror and star match the devices on the rooftop.
function lift(p){
  const g=group(p,observatory[0],.11,observatory[1],-.77);
  g.scale.setScalar(.90);
  const indigo=0x372a76;
  box(g,0x1a2549,1.23,.21,.88,0,.105,0);
  box(g,indigo,1.11,1.62,.73,0,.98,0);
  box(g,0x5745b3,1.03,1.21,.16,0,.94,.357);
  for(const s of [-1,1]){
    box(g,0xffb534,.071,1.64,.067,.515*s,1,.397);
    box(g,0x71ecff,.046,.45,.056,.487*s,1.34,.412);
  }
  box(g,0x151937,1.12,.188,.86,0,.853,.117);
  for(let i=0;i<3;i++)rod(g,i===0?0xff745d:0xffe163,.067,.092,(i-1)*.215,.968,.45);
  box(g,0x182141,.813,.641,.095,0,1.34,.437);
  box(g,0x91f6ff,.648,.125,.08,0,1.35,.493).rotation.z=.72;
  box(g,0x6d54be,1.23,.15,.856,0,1.75,0);
  const sign=canvasMap(512,152,c=>{
    c.fillStyle='#251d60';c.beginPath();c.roundRect(5,5,502,142,32);c.fill();
    c.strokeStyle='#c5fdff';c.lineWidth=10;c.stroke();
    words(c,'星光解谜',258,79,93,'#fff598');
  });
  panel(g,sign,1.59,.47,0,2.04,.1,0,true);
  star(g,.286,0,2.59,.096);
}
// Buildings sit behind the playable boundary. The cross street contains the
// spring and the cargo crate, so each side has a distinct play opportunity.
export function street(scene) {
  const town=group(scene),park=group(scene),props=group(town),leaves=group(town),parkTrees=group(park);
  buildShops(town);streetSurface(town);arch(props);cables(props);lift(props);
  flags(props,25.2,6.76);flags(props,10,6.03);flags(props,34.9,5.6);
  booths.forEach(([x,z])=>vending(props,x,z));mailbox(props);
  for(const s of [-1,1]){
    for(const z of [3.6,10,21.05,27.77,37,42.44]){
      const x=s*5.83;
      tree(leaves,x,z,.9+seed()*.22);garden(leaves,x,z,1.16,1.54);polePoints.push([x,z]);
    }
    for(const z of [10.25,21.75]){
      for(let i=0;i<2;i++)buildHouse(town,s*(16.4+i*7),z,z<16?0:PI,(s+1)*2+i+(z<16?0:2));
      for(let i=0;i<4;i++)tree(leaves,s*(10.7+i*3.4),z<16?11.19:20.81,.86+seed()*.61);
    }
    for(let i=0;i<2;i++) buildHouse(town,s*22.4,12.53+i*7,-s*PI/2,3+i);
    garden(leaves,s*20.31,16,1.62,8.12);
    for(let i=0;i<4;i++)tree(leaves,s*(20.54+seed()),12.6+i*2.4,1.14+seed()*.58);
    for(let i=0;i<5;i++){
      const z=-28+6.8*i;
      buildHouse(park,s*23.5,z,-s*PI/2,13+i);
      tree(parkTrees,s*18.7,z,1.3+seed()*.6);
      tree(parkTrees,s*(19+seed()),z+3,1+seed()*.7);
    }
    for(let j=0;j<3;j++){
      buildHouse(park,s*(3.5+j*7.11),-35.7,0,j+(s>0?4:0));
      buildHouse(town,s*(3.55+j*7.11),45.9,PI,j);
    }
    for(let j=0;j<10;j++){
      tree(parkTrees,s*(.8+j*1.98),-30.9-1.7*seed(),1.1+seed()*.55);
      if(j<5)tree(leaves,s*(.8+j*1.97),43.5,.73+seed()*.41);
    }
    garden(leaves,s*4.5,43.2,8.9,1.43);
  }
  // Railings keep people out of the yards, leaving the street open.
  for(const s of [-1,1]){
    for(const z of [-.2,11.91,20.1]){
      for(const h of [.36,.77])link(props,0xe6e0d7,.036,[s*8,h,z],[s*20,h,z]);
      for(let i=0;i<9;i++)rod(props,0xe1ede8,.059,.86,s*(8+i*1.5),.42,z);
    }
  }
  batch(leaves);batch(props);batch(parkTrees);
  const arenaBase=box(park,0x80be62,57,.14,39,0,-.131,-12.4);
  arenaBase.receiveShadow=true;
  const crate=makeBox(town,...[boxes[0].x,boxes[0].z,boxes[0].w,boxes[0].d,boxes[0].h]);
  makePad(town,pad.x,0,pad.z,pad.r);
  return {town,park,crate};
}
export function walkable(x,z){
  return (Math.abs(x)<6.04 && z>=.44 && z<41.95) ||
         (z>12.64 && z<19.36 && Math.abs(x)<18.79);
}
export function floorHeight(x,z){
  return Math.abs(x)>4.27 && (z<12.04||z>19.96)?.108:0;
}
export function solid(x,z,hasBox){
  for(const [a,b] of booths)if(Math.abs(a-x)<.87&&Math.abs(b-z)<1.04)return true;
  if(Math.hypot(mail[0]-x,mail[1]-z)<.75)return true;
  if(Math.hypot(observatory[0]-x,observatory[1]-z)<1.08)return true;
  if(hasBox&&Math.abs(14-x)<1.35&&Math.abs(16-z)<1.35)return true;
  return polePoints.some(([a,b])=>Math.abs(x-a)<.65&&Math.abs(z-b)<.65);
}



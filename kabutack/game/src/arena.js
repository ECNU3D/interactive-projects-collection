import * as T from 'three';
import { PI,TAU,random,canvasMap,mesh,group,box,ball,rod,batch,paint,starShape,words,clamp } from './art.js';
import { boxes,pads } from './match.js';
import { modes } from './league.js';

const cream=0xfff4cf, navy=0x112c50, red=0xe52637, blue=0x155dca, gold=0xffb41d;
const ivory='#fff8df', trim='#184869';
const sides=[-1,1];

function poly(c,points,col){
  c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.closePath();c.fillStyle=col;c.fill();
}
function ring(c,x,y,r,color,w=0){
  c.beginPath();c.arc(x,y,r,0,TAU);
  if(w){c.lineWidth=w;c.strokeStyle=color;c.stroke();}
  else {c.fillStyle=color;c.fill();}
}
function insignia(c,x,y,r,turf=false){
  const points=[];
  for(let i=0;i<10;i++){
    const a=PI*i/5,scale=r*(i%2?.51:1);
    points.push([x+Math.sin(a)*scale,y-Math.cos(a)*scale]);
  }
  poly(c,points,turf?'#104564':'#ffbd30');c.lineJoin='round';
  c.lineWidth=r*.14;c.strokeStyle=turf?'#d4f2de':ivory;c.stroke();
  for(let i=0;i<10;i++){
    poly(c,[[x,y],points[i],points[(i+1)%10]],turf?(i%2?'#096065':'#3ba899'):(i%2?'#ffb322':'#ffe367'));
  }
}

// Stripes meet at the midline. Soft shadows along the boundary and under
// the bumper blocks keep the field legible at low shadow resolutions.
function turf(c,k){
  const grass=c.createLinearGradient(0,-13,0,13);
  grass.addColorStop(0,'#065572');grass.addColorStop(.30,'#0b917e');
  grass.addColorStop(.60,'#15957a');grass.addColorStop(1,'#076154');
  c.fillStyle=grass;c.fillRect(-13,-13,26,26);
  for(const s of sides){
    c.save();c.scale(s,1);
    for(let i=-4;i<=3;i++){
      const y=i*4.4;
      poly(c,[[0,y],[13,y-3.85],[13,y-1.65],[0,y+2.2]],'#ffffd213');
      poly(c,[[0,y],[13,y-3.85],[13,y-3.8],[0,y+.05]],'#ffffff09');
    }
    const shadow=c.createLinearGradient(9.6,0,13,0);
    shadow.addColorStop(0,'#02295500');shadow.addColorStop(1,'#0c29536b');
    c.fillStyle=shadow;c.fillRect(9.6,-13,3.4,26);
    c.fillStyle='#03345480';c.fillRect(12.12,-13,.9,26);
    // The goal areas use a restrained honeycomb print.
    c.rotate(PI/2);c.scale(s,1);
    c.globalAlpha=.064;c.lineWidth=.022;c.strokeStyle='#b6ffff';
    c.beginPath();
    for(let col=0;col<7;col++)for(let row=-16;row<=16;row++){
      const x=9.2+.636*col,y=(row+.5*(col%2))*.734;
      c.moveTo(x+.424,y);c.lineTo(x+.212,y+.367);c.lineTo(x-.212,y+.367);
      c.lineTo(x-.424,y);
    }
    c.stroke();c.restore();
  }
  for(const {x,z,w,d} of boxes){
    c.save();c.shadowBlur=.3*k;c.shadowColor='#082747';
    c.shadowOffsetY=.12*k;c.fillStyle='#0a3346';c.fillRect(x-w/2,z+13-d/2,w,d);
    c.restore();
  }
}

// Artwork is in metres, centred on the centre circle. Canvas Y maps to world +Z.
function pitch(c,w,h){
  const rng=random(262), k=w/26;
  c.translate(w*.5,h*.5);c.scale(k,k);
  turf(c,k);
  const chalk='#d6f0db';
  c.strokeStyle=chalk;c.lineWidth=.10;
  c.strokeRect(-12.12,-12.53,24.24,25.06);
  c.fillStyle=chalk;c.fillRect(-12.12,-.055,24.24,.11);
  for(const s of sides){
    for(const t of sides){
      c.save();c.translate(12.12*t,12.53*s);c.scale(-t,-s);
      c.beginPath();c.arc(0,0,1.02,0,PI/2);c.strokeStyle=chalk;c.stroke();
      c.restore();
      c.fillStyle=t===1?'#e1263c':'#1461d9';
      c.fillRect(s*12.56-.18,t*.9,.36,t*11.19);
      for(let j=0;j<3;j++){
        const y=t*(1.16+j*.34);
        poly(c,[[12.38*s,y],[12.74*s,y-.23*t],[12.74*s,y-.03*t],[12.38*s,y+.20*t]],chalk);
      }
    }
    // Short sideline hashes to judge distances during a dash.
    c.fillStyle=chalk;
    for(let i=-10;i<=10;i++){
      const len=i%5?.19:.48;
      c.fillRect(s*12.12-(s===1?len:0),i-.041,len,.082);
      if(i&&!(i%5))words(c,String(Math.abs(i)).padStart(2,'0'),s*11.08,i,.47,'#dbffd277');
    }
  }
  for(const {x,r} of pads){
    ring(c,x,0,r+.26,'#07354c');
    ring(c,x,0,r+.23,chalk,.058);
    c.setLineDash([.28,.224]);ring(c,x,0,r+.115,'#ffb828',.103);c.setLineDash([]);
  }
  for(const s of sides){
    const color=s>0?'#e1263c':'#145ee0', shade=s>0?'#820d31':'#072b7e';
    c.save();c.scale(1,s);
    // The coloured tail follows the baseline. Only the white-bordered disc scores.
    const band=c.createLinearGradient(0,10.5,0,13);
    band.addColorStop(0,color);band.addColorStop(1,shade);
    poly(c,[[-10.4,13],[-8.4,11.08],[-3.56,11.08],[-2.02,9.52],[2.02,9.52],[3.56,11.08],[8.4,11.08],[10.4,13]],band);
    for(const t of sides){
      c.save();c.scale(t,1);
      poly(c,[[3.7,10.81],[8.1,10.81],[7.97,10.68],[3.85,10.68]],color);
      for(let i=0;i<3;i++){
        const x=i*.59+6.65;
        poly(c,[[x,11.32],[x+.28,11.32],[x+1.84,12.89],[x+1.56,12.89]],'#fff1b890');
      }
      for(let i=0;i<3;i++){
        const x=3.8+i*.6;
        poly(c,[[x,11.7],[x+.34,11.7],[x-.05,12.08],[x+.34,12.46],[x,12.46],[x-.4,12.08]],ivory);
      }
      c.restore();
    }
    c.strokeStyle='#d3f4dabe';c.lineWidth=.075;c.setLineDash([.29,.155]);
    for(const t of sides){
      c.save();c.scale(t,1);
      c.beginPath();c.arc(0,11,4.11,PI+.14,PI*1.5-.26);c.stroke();c.restore();
    }
    c.setLineDash([]);
    for(let i=0;i<2;i++){
      const y=6.39+i*.56;
      poly(c,[[-.76,y],[0,y+.34],[.76,y],[.76,y+.29],[0,y+.66],[-.76,y+.29]],i?ivory:'#fffce5ab');
    }
    const y=11;
    const plate=c.createLinearGradient(0,y-2.2,0,y+2.2);
    plate.addColorStop(0,shade);plate.addColorStop(.6,color);plate.addColorStop(1,shade);
    ring(c,0,y,2.58,'#102849');ring(c,0,y,2.46,shade);
    ring(c,0,y,2.34,ivory);ring(c,0,y,2.17,plate);ring(c,0,y,2.02,'#ffffff85',.041);
    c.setLineDash([.23,.41]);ring(c,0,y,2.465,'#ffe4bdbe',.06);c.setLineDash([]);
    c.save();c.beginPath();c.arc(0,y,2.15,0,TAU);c.clip();
    for(let i=-6;i<=6;i++){
      let x=i*.64;
      poly(c,[[x-1.2,y-2.2],[x-.9,y-2.2],[x+1.74,y+2.2],[x+1.44,y+2.2]],'#ffffff12');
    }
    c.restore();
    poly(c,[[-.77,y+.46],[0,y+.84],[.77,y+.46],[.77,y+.88],[0,y+1.31],[-.77,y+.88]],'#ffe476');
    c.restore();
    const label=s===1?'红队':'蓝队';
    words(c,label,0,10.86*s+.086,1.12,shade,shade,.15);
    words(c,label,0,10.86*s,1.12,ivory,ivory,.02);
  }
  ring(c,0,0,3.34,'#0b5360');ring(c,0,0,3.26,chalk);
  ring(c,0,0,3.15,'#0a5064');ring(c,0,0,2.75,'#0b776b');
  ring(c,0,0,2.69,'#105866');
  for(let i=0;i<60;i++){
    const a=TAU*i/60;
    if(i%5)ring(c,Math.sin(a)*2.94,Math.cos(a)*2.94,.039,'#b2dbce');
    else{
      c.beginPath();c.arc(0,0,2.94,a-.078,a+.078);
      c.lineWidth=.13;c.strokeStyle=i%15?'#c6eed9':'#fbe061';c.stroke();
    }
  }
  for(const s of sides){
    c.save();c.scale(s,1);
    for(let i=0;i<3;i++){
      const y=-.56+i*.42;
      poly(c,[[.53,y],[2.4-i*.19,y],[2.25-i*.2,y+.24],[.53,y+.24]],'#b2e7ce');
    }
    c.restore();
  }
  insignia(c,0,.075,1.91,true);
  // Fine two-tone flecks in the rubber playing surface.
  for(let i=0;i<61000;i++){
    c.fillStyle=i%2?'#08345433':'#fffdd926';
    c.fillRect(rng()*26-13,rng()*26-13,rng()*.034+.009,.019);
  }
}
function bigSign(c,w,h){
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#0ea7bf');g.addColorStop(.63,'#0b759d');g.addColorStop(1,'#124e86');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  // Sunburst and a race-day chequered trim.
  for(let i=0;i<22;i++){
    const a=TAU*i/22;
    poly(c,[[w/2,h*.7],[w/2+w*Math.cos(a),h*.7+w*Math.sin(a)],[w/2+w*Math.cos(a+.139),h*.7+w*Math.sin(a+.139)]],'#ffffff19');
  }
  for(let i=0;i<64;i++)for(const s of sides){
    c.fillStyle=ivory;c.fillRect(i*32,s<0?0:h-15,32,15);
    if(i%2)c.fillRect(i*32,s<0?15:h-37,32,22);
  }
  for(let i=0;i<6;i++){
    const x=w/2+(i-2.5)*253,ch='和平星争夺赛'[i],color=i<3?'#ffdc58':ivory;
    words(c,ch,x,178,212,trim,trim,32);
    words(c,ch,x,159,212,color,trim,20);
    words(c,ch,x,159,212,color,color,4);
  }
  for(const s of sides)insignia(c,w/2+874*s,h/2,103);
}
function scoreboard(c,m){
  c.fillStyle='#0b213d';c.fillRect(0,0,1024,160);
  for(const s of sides){
    c.save();c.translate(512,0);c.scale(s,1);
    const color=s<0?'#ea2535':'#096ef0';
    const strip=c.createLinearGradient(0,0,0,160);
    strip.addColorStop(0,color);strip.addColorStop(1,s<0?'#9c0d3c':'#063caa');
    poly(c,[[540,0],[198,0],[257,160],[540,160]],strip);
    for(let j=0;j<3;j++){
      const x=434+j*37;
      poly(c,[[x,0],[x+19,0],[x+78,160],[x+59,160]],'#ffffff45');
    }
    poly(c,[[190,0],[203,0],[262,160],[249,160]],ivory);
    insignia(c,120,111,27);c.restore();
    words(c,String(m.score[s<0?0:1]),512+s*345,88,142,ivory,'#142348ad',12);
  }
  const clock=m.overtime?'加时':m.mode==='rush'?Math.ceil(m.remaining)+'s':'抢 3';
  words(c,modes[m.mode][0],512,43,70,ivory);
  words(c,clock,512,118,66,'#ffdb4a');
}
function billboard(p){
  const g=group(p,0,4.35,-28.9);
  for(const s of sides){
    box(g,navy,.29,4.48,.31,s*4.68,-2.15,0);
    box(g,gold,.15,1.48,.48,s*5.97,0,0);
    for(let j=0;j<3;j++)box(g,cream,.15,.128,.53,s*5.97,(j-1)*.46,0);
  }
  box(g,navy,11.96,1.95,.42,0,0,0);
  box(g,gold,11.79,1.86,.455,0,.015,0);
  const sign=canvasMap(1024,160,(c,w,h)=>{c.save();c.scale(.5,.5);bigSign(c,w*2,h*2);c.restore()});
  const ctx=sign.image.getContext('2d');
  mesh(g,new T.PlaneGeometry(11.61,1.72),new T.MeshBasicMaterial({map:sign,fog:false}),0,.015,.237);
  let key='';
  return m=>{
    const next=m?[m.mode,...m.score,m.mode==='rush'?Math.ceil(m.remaining):0,m.overtime].join('/'):'';
    if(key===next)return;
    key=next;
    ctx.save();
    if(m)scoreboard(ctx,m);
    else{ctx.scale(.5,.5);bigSign(ctx,2048,320)}
    ctx.restore();sign.needsUpdate=true;
  };
}

function fence(p,x,z,yaw,len,h,color){
  const g=group(p,x,0,z,yaw),n=Math.round(len/2.45);
  // Forward face points inwards. The near edge is below the players' knees.
  box(g,navy,len,h,.42,0,h*.5,-.225);
  box(g,color,len,.114,.49,0,h+.015,-.219);
  box(g,cream,len,.045,.465,0,h-.072,-.218);
  for(let i=0;i<n;i++){
    const cx=len*((i+.5)/n-.5);
    // Chevrons on the rails point towards that half's goal.
    box(g,i%2?navy:color,len/n-.06,h-.184,.44,cx,h*.477,-.212);
    const ink=i%2?gold:cream;
    if(h<.4)continue;
    const direction=x===0?-Math.sign(cx||1):Math.sign(x*(z+13));
    for(let j=-1;j<=1;j++){
      for(const s of sides){
        const bar=box(g,ink,.27,.083,.06,cx+.41*j,h*.477+s*.077,.021);
        bar.rotation.z=-s*.64*direction;
      }
    }
  }
}

// Solid competition bumpers share their exact footprints with match physics.
// Distinct steel corners make them easy to tell apart from breakable crates.
function bumper(p,{x,z,w,d,h}){
  const g=group(p,x,0,z),rubber=0x102a42,steel=0x415371,orange=0xe47514;
  box(g,rubber,w,h-.1,d,0,h*.5,0);
  box(g,0xf6971c,w-.16,.14,d-.16,0,h-.07,0);
  box(g,0xe07611,w-.42,.016,d-.42,0,h-.007,0);
  box(g,0xf59418,w-.48,.016,d-.48,0,h-.005,0);
  for(const s of sides){
    for(const t of sides){
      const x=(w*.5-.145)*s,z=(d*.5-.145)*t;
      box(g,steel,.285,h-.065,.285,x,h*.5,z);
      box(g,rubber,.27,.07,.27,x,h-.035,z);
      rod(g,0xa3abb9,.058,.032,x,h,z,6);
    }
  }
  for(let i=0;i<4;i++){
    const a=group(g,0,0,0,i*PI/2),sx=i%2?d:w,sz=i%2?w:d;
    box(a,0x923819,sx-.55,.63,.027,0,h*.51,sz*.5);
    box(a,orange,sx-.61,.53,.038,0,h*.49,sz*.5);
    for(const sign of sides){
      box(a,0xffbf3c,.1,.31,.043,sign*(sx*.5-.455),h*.5,sz*.5);
      box(a,0x76381d,.44,.072,.046,0,h*.5+sign*.085,sz*.5);
    }
  }
  for(let j=-1;j<=1;j++){
    box(g,0x9f4611,.152,.022,.5,j*.293,h,0).rotation.y=-.45;
  }
}
function trampoline(p,{x,z,r}){
  const pad=group(p,x,0,z);
  rod(pad,navy,r,.14,0,.07,0,36);
  rod(pad,0x7994ba,r*.96,.1,0,.13,0,36,r);
  rod(pad,0x102949,r*.88,.08,0,.18,0,36);
  rod(pad,0x17dace,r*.8,.035,0,.208,0,36);
  rod(pad,0x008d9e,r*.74,.032,0,.217,0,36);
  for(const k of [-.22,.17])for(const s of sides){
    const o=box(pad,0xeaffdf,.50*r,.025,.134*r,.20*r*s,.243,k*r);
    o.rotation.y=-s*.53;
  }
}

function festivalFlag(p,x,y,z,color,yaw){
  const g=group(p,x,y,z,yaw);
  rod(g,cream,.049,2.74,0,1.37,0,7);
  ball(g,gold,0,2.77,0,.095);
  const pts=[],l=1.47;
  for(let i=0;i<5;i++){
    const at=(j,k)=>[l*j/5,2.59-k*.839+.093*Math.sin(j*1.22)-.054*j,.133*Math.sin(j*1.26)];
    const a=at(i,1),b=at(i+1,1),c=at(i+1,0),d=at(i,0);
    pts.push(...a,...b,...c,...a,...c,...d,...c,...b,...a,...d,...c,...a);
  }
  const cloth=new T.BufferGeometry();
  cloth.setAttribute('position',new T.Float32BufferAttribute(pts,3));cloth.computeVertexNormals();
  cloth.setAttribute('uv',new T.BufferAttribute(new Float32Array(pts.length/3*2),2));
  mesh(g,cloth,paint(color));
  const badge=mesh(g,new T.ShapeGeometry(starShape(.288)),paint(cream),.65,2.095,.053);
  badge.rotation.y=.435;
}

// Two batches of supporters per team let the stands react to play without
// updating individual spectator rigs, geometry or colours every frame.
function grandstands(p){
  const rng=random(126);
  const crowd=Array.from({length:4},()=>group(p));
  const seats=group(p);
  const faceGeo=new T.SphereGeometry(1,6,4);
  const hairGeo=new T.SphereGeometry(1,6,3,0,TAU,0,1.51);
  const bodyGeo=new T.CylinderGeometry(.177,.264,.51,6,1,true);
  const handGeo=new T.OctahedronGeometry(.087);
  const eyeGeo=new T.PlaneGeometry(.041,.060);
  const torso=(p,x,y,z,color)=>{
    const s=group(p,x,y,z,rng()*.53-.265);
    const scale=.87+rng()*.25;s.scale.setScalar(scale);s.rotation.x=-.177;
    const skin=[0xfac28f,0xf4af72,0xffd7a6,0xd68d5c][Math.floor(4*rng())];
    const hair=[0x482e2d,0x413030,0x243a53,0xa35834,0x693823][Math.floor(5*rng())];
    const shirt=rng()<.32?[0xffbe37,0x45cda8,0xfffaf0,0xf07555,0x66c8ee][Math.floor(rng()*5)]:color;
    mesh(s,bodyGeo,paint(shirt),0,.27,0);
    mesh(s,faceGeo,paint(skin),0,.697,.023).scale.set(.239,.237,.228);
    const cap=rng()<.36;
    mesh(s,hairGeo,paint(cap?color:hair),0,.743,0).scale.set(.262,.237,.26);
    if(cap)box(s,color,.372,.043,.233,0,.774,.209);
    else box(s,hair,.164,.109,.127,-.14,.78,.142).rotation.z=.37;
    for(const a of sides){
      mesh(s,eyeGeo,paint(0x3c2735),.081*a,.686,.245);
      const waving=rng()<.66,lift=waving?.14+rng()*.092:-.13;
      box(s,shirt,.137,.378,.133,.23*a,.325+lift/2,.06).rotation.z=waving?-.61*a:.63*a;
      mesh(s,handGeo,paint(skin),.337*a,.325+1.13*lift,.068);
    }
    if(rng()<.085){
      box(s,cream,.028,.65,.028,.343,.766,.097);
      box(s,color,.365,.22,.041,.513,.978,.097);
    }
  };
  function stand(x,z,yaw,color,side){
    const g=group(seats,x,0,z,yaw);
    const team=color===red?0:1;
    const zones=[0,1].map(i=>group(crowd[2*team+i],x,0,z,yaw));
    const width=10.42;
    for(let k=0;k<3;k++){
      const y=.55+.475*k,d=-.73-.868*k;
      box(g,navy,width,y,.914,0,y*.5,d);
      box(g,0x7e99ac,width,.092,.919,0,y,d);
      box(g,color,width-.184,.115,.51,0,y+.096,d-.108);
      for(let j=0;j<13;j++){
        const xx=(j-6)*.762+.138*(k%2);
        if(rng()>.113)torso(zones[(j+k)%2],xx,y+.141,d,k===1&&rng()>.66?gold:color);
      }
    }
    box(g,navy,width,.26,.21,0,1.57,-2.93);
    box(g,cream,width,.062,.082,0,2.28,-2.96);
    for(let j=-4;j<=4;j++)box(g,cream,.055,.72,.057,j*1.27,1.92,-2.96);
    for(const a of sides){
      for(let j=0;j<6;j++)box(g,0xc2cabe,.434,(j+1)*.257,.449,a*5.427,(j+1)*.1285,-.55-j*.423);
      if(side||a===Math.sign(x))festivalFlag(g,a*4.91,1.644,-2.81,a===1?color:gold,-.36);
    }
    if(!side)festivalFlag(g,Math.sign(x)*1.98,1.644,-2.82,color,-.36);
  }
  for(const s of sides){
    for(const t of sides)stand(13.36*s,-13+6.05*t,-s*PI/2,t<0?blue:red,true);
    stand(5.92*s,-26.35,0,s===1?blue:red,false);
  }
  batch(seats,false);
  for(const fans of crowd){
    batch(fans,false,false);
    fans.children[0].material.color.setHex(0xdee4ef);
  }
  return (m,t,cheering,power)=>{
    for(let i=0;i<4;i++){
      const fans=crowd[i],side=i>>1,phase=i*2.37;
      const groupJump=power*(side===cheering ? .32 : .035);
      const chant=m&&(m.star.owner>>1)===side ? .055 : .021;
      fans.position.y=m?chant*Math.sin(t*5+phase)+groupJump*Math.abs(Math.sin(t*8+phase)):0;
    }
  };
}
function lights(p,x,z){
  const g=group(p,x,0,z,-Math.sign(x)*.61);
  rod(g,navy,.139,5.93,0,2.95,0,10,.235);
  box(g,navy,2.27,1.11,.259,0,5.89,0);
  for(let i=-2;i<=2;i++)for(const s of sides){
    rod(g,cream,.179,.167,.433*i,5.89+s*.236,.17,9,.209).rotation.x=PI/2;
  }
}

// Match-only runoff strip across the entrance. In town the same gap opens
// onto the real street and must stay clear.
function apron(p){
  const g=group(p,0,-.046,0);
  // The all-pitch view can see over the shops. Carry the street and its
  // sidewalks beyond the park, including ultrawide and portrait windows.
  box(g,0x5eaf62,220,.06,220,0,-.24,-13);
  const asphalt=0x42576c,walk=0xaebbb7;
  box(g,walk,57,.04,5.44,0,-.145,-35);
  for(const s of sides){
    const road=group(g,32*s,0,-13);
    box(road,walk,10,.04,144,0,-.145,0);
    box(road,asphalt,6.4,.04,144,0,-.11,0);
    for(let j=-10;j<=10;j++)box(road,cream,.13,.02,1.86,0,-.08,j*3.28);
    for(let i=0;i<10;i++){
      const x=(16.1+i*.65)*s;
      box(g,0xb1ce7b,.72,.074,1.76,x,0,3.3);
      ball(g,i%2?0x51a567:0x287763,x,.32,3.3,.66,.61,.75);
    }
  }
  for(const z of [-42,11]){
    box(g,walk,55,.04,10,0,-.15,z);
    box(g,asphalt,59,.04,6.4,0,-.105,z);
    for(let j=-8;j<=8;j++)box(g,cream,1.86,.02,.13,j*3.28,-.078,z);
  }
  box(g,navy,26,.04,6.95,0,0,3.475);
  for(let j=0;j<3;j++){
    box(g,j%2?0x861433:0xa21936,26,.03,.676,0,.027,j*.72+.73);
    box(g,cream,26,.03,.042,0,.027,j*.72+.38);
  }
  for(const s of sides){
    for(let j=0;j<12;j++)box(g,0x799fba,.21,.03,.73,s*(1.7+j*.47),.03,3.16).rotation.y=-s*.51;
    for(let j=0;j<12;j++){
      box(g,j%2?red:cream,.11,.05,2.1,s*(8+j*.23),.03,1.41);
    }
    box(g,0x244a6d,11,.03,1.93,s*6.39,.03,5.05);
  }
  return batch(g,false);
}

// Transparent decals sit just above the paint, underneath the players' rings.
// Only the scoring team's goal lights up. A closed relay goal uses stripes
// and a dark centre so the distinction works without relying on colour.
function goalDecal(locked,blueEnd=false){
  return canvasMap(512,384,c=>{
    c.translate(256,256);c.scale(64,64);
    if(locked){
      c.save();c.beginPath();c.arc(0,0,2.35,0,TAU);c.clip();
      c.fillStyle='#081a39ef';c.fillRect(-3,-3,6,6);
      for(let j=-6;j<6;j++){
        const x=j*.52;
        poly(c,[[x-1.53,-3],[x-1.36,-3],[x+1.64,3],[x+1.47,3]],'#09152750');
      }
      c.restore();
      c.setLineDash([.4,.18]);ring(c,0,0,2.25,'#ffc337',.167);
      if(blueEnd)c.rotate(PI);
      words(c,'先传星',0,0,.93,'#ffdc55','#07162c',.08);
      return;
    }
    const g=c.createRadialGradient(0,0,1.67,0,0,3.07);
    g.addColorStop(0,'#ffde3400');g.addColorStop(.44,'#ffab16e3');g.addColorStop(1,'#ffdf2000');
    c.fillStyle=g;c.fillRect(-3.13,-3.13,6.26,6.26);
    ring(c,0,0,2.23,'#ffdb2f',.31);ring(c,0,0,2.26,'#fffbdc',.084);
    for(let i=-2;i<=2;i++){
      c.save();c.rotate(i*PI/4);
      poly(c,[[-.4,-3.01],[0,-2.82],[.4,-3.01],[.4,-2.75],[0,-2.5],[-.4,-2.75]],'#ffda26');
      c.lineWidth=.055;c.strokeStyle='#fff7c8';c.stroke();c.restore();
    }
  });
}

function indicators(p){
  const decal=(parent,map,w,h,z=0)=>{
    const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,fog:false});
    const plane=mesh(parent,new T.PlaneGeometry(w,h),mat,0,.015,z);
    plane.rotation.x=-PI/2;
    return plane;
  };
  const open=goalDecal(false),closed=[goalDecal(true),goalDecal(true,true)];
  const goal=group(p),surface=decal(goal,open,8,6,-1);
  const arrows=canvasMap(64,96,c=>{
    poly(c,[[3,14],[32,35],[61,14],[61,44],[32,68],[3,44]],'#ffdc26');
    c.lineWidth=6;c.strokeStyle='#513118';c.stroke();
    poly(c,[[6,18],[32,37],[58,18],[58,26],[32,47],[6,26]],ivory);
  });
  const ribbon=group(p),line=decal(ribbon,arrows,.52,1);
  line.position.y=.026;
  const receiver=decal(p,canvasMap(256,256,c=>{
    c.translate(128,128);
    for(let i=0;i<4;i++){
      poly(c,[[-24,-119],[24,-119],[0,-94]],'#ffdf29');
      c.strokeStyle='#462b13';c.lineWidth=4;c.stroke();
      c.rotate(PI/2);
    }
  }),2.96,2.96);
  // Three segments per second. Updating the draw range keeps the rush clock
  // in sync with the rules without redrawing or uploading the turf texture.
  const clock=mesh(p,new T.RingGeometry(3.32,3.46,180,1,PI/2,TAU),
    new T.MeshBasicMaterial({fog:false,depthWrite:false}),0,.012,-13);
  clock.rotation.x=-PI/2;
  clock.visible=goal.visible=receiver.visible=ribbon.visible=false;
  return (m,t,reduced,scored)=>{
    clock.visible=m?.mode==='rush';
    if(clock.visible){
      const sectors=m.overtime?180:Math.ceil(m.remaining*3);
      clock.geometry.setDrawRange(0,6*sectors);
      clock.material.color.setHex(m.overtime?0xffd031:m.remaining<=10?0xff8a2d:0x5cfff7);
    }
    const owner=m?.star.owner??-1,team=owner>>1;
    const locked=m?.mode==='relay'&&!m.relayReady;
    const end=scored>=0?scored:team;
    goal.visible=end>=0;
    if(goal.visible){
      goal.position.z=end?-24:-2;
      goal.rotation.y=end?PI:0;
      surface.material.map=locked&&scored<0?closed[end]:open;
      surface.material.opacity=reduced||locked?1:.84+.16*Math.sin(6*t);
    }
    // Chevrons join the current positions for a required link or a teammate
    // running ahead. Passing itself can still lead the receiver or be stolen.
    ribbon.visible=receiver.visible=false;
    if(!m||scored>=0)return;
    const target=owner<0?m.star.receiver:(owner^1);
    if(target<0||(!m.versus&&target>1))return;
    if(m.claw.phase==='carry'&&m.claw.target===target)return;
    const tactic=team?m.rivalTactic:m.tactic;
    if(owner>=0&&!locked&&(m.mode==='relay'||tactic!=='relay'))return;
    const b=m.players[target];
    receiver.visible=true;
    receiver.position.set(b.x,(b.air?0:b.y)+.027,b.z);
    if(owner<0)return;
    const a=m.players[owner],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    if(d<2.94)return;
    const len=d-2.46;
    ribbon.visible=true;
    ribbon.position.set(a.x,0,a.z);
    ribbon.rotation.y=Math.atan2(dx,dz);
    line.position.z=d*.5-.14;line.scale.y=len;
    arrows.repeat.y=Math.max(1,len/.78);
    arrows.offset.y=reduced?0:(t*1.8)%1;
  };
}

function confetti(p){
  const rng=random(59),count=106;
  const streamers=new T.InstancedMesh(new T.BoxGeometry(1,1,.075),new T.MeshBasicMaterial(),count);
  streamers.frustumCulled=false;streamers.visible=false;p.add(streamers);
  const dummy=new T.Object3D(),bits=Array.from({length:count},(_,i)=>({
    side:i%2?1:-1,x:6.1+rng()*4.6,z:(rng()-.5)*5,
    vx:rng()*6.7+1.6,vy:5.6+rng()*5.62,vz:1.2+rng()*5,
    jitter:rng()*6,spin:rng()*11+5,width:.052+rng()*.062
  }));
  const palettes=[[0xff2227,0xff8940],[0x188bff,0x2afbee]].map(pair=>
    [...pair,0xffdd2e,0xfffeea].map(v=>new T.Color(v)));
  let lastTeam=-1;
  return (team,t)=>{
    streamers.visible=team>=0&&t>=0&&t<1.35;
    if(!streamers.visible)return;
    const z=team?-20:-6;
    for(let i=0;i<count;i++){
      const b=bits[i],a=b.jitter+b.spin*t;
      const y=.42+b.vy*t-7.17*t*t;
      const size=b.width*clamp((1.35-t)*4)*clamp(y*3);
      dummy.rotation.set(a,.46*a,b.jitter-t*5);
      dummy.position.set(b.side*(b.x-b.vx*t)+.17*Math.sin(a),y,z+b.z+(team?1:-1)*b.vz*t);
      dummy.scale.set(size,size*2.47,size);
      dummy.updateMatrix();streamers.setMatrixAt(i,dummy.matrix);
      if(lastTeam!==team)streamers.setColorAt(i,palettes[team][i%4]);
    }
    streamers.instanceMatrix.needsUpdate=true;
    if(lastTeam!==team)streamers.instanceColor.needsUpdate=true;
    lastTeam=team;
  };
}

export function arena(scene){
  const stadium=group(scene);stadium.name='和平星争夺赛';
  const floor=mesh(stadium,new T.PlaneGeometry(26,26),new T.MeshLambertMaterial({
    map:canvasMap(2048,2048,pitch),color:0xe8edf6,fog:false
  }),0,.004,-13);
  floor.rotation.x=-PI/2;floor.receiveShadow=true;
  const set=group(stadium);
  for(const s of sides){
    for(const end of sides)fence(set,13*s,-13+end*6.5,-s*PI/2,13,.705,end<0?blue:red);
    fence(set,8*s,0,PI,10,.365,red);
    lights(set,s*12.28,-29.36);
  }
  fence(set,0,-26,0,26,.682,blue);
  const board=billboard(set);
  pads.forEach(pad=>trampoline(set,pad));
  boxes.forEach(b=>bumper(set,b));
  batch(set);
  const crowd=grandstands(stadium),strip=apron(stadium);
  const guide=indicators(stadium),celebrate=confetti(stadium);
  strip.visible=false;
  let lastTime=-1,home=0,away=0,cheering=-1,at=-Infinity;
  stadium.update=(m,t,reduced)=>{
    strip.visible=!!m;
    board(m);
    // Replays interpolate between snapshots. Detect score changes by game
    // clock rather than object identity, and discard effects on a seek.
    if(!m||lastTime<0||m.time<lastTime||m.score[0]<home||m.score[1]<away){
      at=-Infinity;
    }else if(m.score[0]>home||m.score[1]>away){
      cheering=m.score[0]>home?0:1;
      at=t;
    }
    lastTime=m?.time??-1;
    home=m?.score[0]??0;away=m?.score[1]??0;
    const age=t-at;
    crowd(reduced?null:m,t,cheering,clamp(1-age/1.5));
    guide(m,t,reduced,age>=0&&age<1.23?cheering:-1);
    celebrate(reduced?-1:cheering,age);
  };
  return stadium;
}

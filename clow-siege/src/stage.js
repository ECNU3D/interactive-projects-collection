// The open spans and the sky are transparent. The scenery behind them lives in CSS.
const W=1200, H=440, lanes=[162,360];
const colors=['#ffe4a8','#d5e3ff','#a8ffda','#fff4c2','#ffcb89','#8defff','#97eeff','#ff8cdb'];
const stonework=[
  ['#56588e','#b5a5d1','#9489b9','#7775aa'],
  ['#434a86','#96a2d5','#747cb1','#5e6394'],
  ['#2c6467','#8ebdb6','#78a799','#477983'],
  ['#596f97','#c5bad0','#a098bd','#787da9'],
  ['#756078','#d4aa93','#ba8f93','#885c78'],
  ['#3f719c','#9bc6de','#7aabce','#5381b4'],
  ['#325b9d','#9cdcff','#71acdd','#4777b5'],
  ['#311843','#80528e','#633d7f','#432760']
];
const ink='#201e50', bronze='#8b5560', gold='#ebbd80', pearl='#fff0c4';
let layer;

function sheet(w,h) {
  if (typeof OffscreenCanvas!=='undefined') return new OffscreenCanvas(w,h);
  if (typeof document==='undefined') return null;
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  return canvas;
}
function gradient(c,x,y,u,v,...colors) {
  const g=c.createLinearGradient(x,y,u,v);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
  return g;
}
function fill(c,x,y,w,h,color) {
  c.fillStyle=color; c.fillRect(x,y,w,h);
}
function paint(c,path,color,stroke,width=1) {
  if(color){ c.fillStyle=color; c.fill(path); }
  if(stroke){ c.lineWidth=width; c.strokeStyle=stroke; c.stroke(path); }
}
function path(c,data,...style) {paint(c,new Path2D(data),...style);}
function oval(c,x,y,w,h,...style) {
  const p=new Path2D();
  p.ellipse(x,y,w,h,0,0,Math.PI*2); paint(c,p,...style);
}
function diamond(c,x,y,w,h,...style) {
  const p=new Path2D();
  p.moveTo(x-w,y); p.lineTo(x,y-h); p.lineTo(x+w,y); p.lineTo(x,y+h);
  p.closePath(); paint(c,p,...style);
}
function shine(c,x,y,r,color,aspect=1) {
  c.save(); c.translate(x,y); c.scale(1,aspect);
  const glow=c.createRadialGradient(0,0,0,0,0,r);
  glow.addColorStop(0,color); glow.addColorStop(.37,color+'88'); glow.addColorStop(1,color+'00');
  fill(c,-r,-r,2*r,2*r,glow);
  c.restore();
}
function glint(c,x,y,r,color) {
  c.beginPath();
  c.moveTo(x-r,y);
  c.quadraticCurveTo(x,y-.12*r,x,y-1.5*r);
  c.quadraticCurveTo(x,y-.12*r,x+r,y);
  c.quadraticCurveTo(x,y+.12*r,x,y+1.5*r);
  c.quadraticCurveTo(x,y+.12*r,x-r,y);
  c.fillStyle=color; c.fill();
}

// Each half-span carries a pointed arch and an outer gilded brace.
function corbel(c,x,color,mid) {
  c.save(); c.translate(x,20);
  for(const direction of [-1,1]) {
    c.save(); c.scale(direction,1);
    path(c,'M-1 4H66V12Q23 19 9 36L-1 32Z',
      gradient(c,0,7,0,36,'#22214a','#524881','#33285a'),ink,1.6);
    path(c,'M3 29Q20 13 66 10L66 13Q28 17 6 34Z','#9483af','#25204c',1);
    path(c,'M8 31Q30 16 66 13',null,gold,.95);
    path(c,'M14 14Q17 21 29 14M21 15L21 19',null,'#dfb77d',1);
    path(c,'M0 26Q22 35 37 22Q50 29 66 17',null,'#624359',1.8);
    path(c,'M0 25Q22 34 37 21Q50 28 66 16',null,'#fed08e',.85);
    diamond(c,37,22,1.9,2.8,pearl,bronze,.6);
    c.restore();
  }
  const edge=gradient(c,-14,0,14,0,bronze,gold,pearl,gold,bronze);
  path(c,'M-17 6L-12 18L-9 30L0 42L9 30L12 18L17 6Z',
    gradient(c,-14,0,14,0,'#24214b','#6e689b','#363270','#211c49'),ink,1.7);
  path(c,'M-13 11L-9 20L0 28L9 20L13 11L0 17Z',edge,bronze,.9);
  path(c,'M-8 18L-6 30L0 40L6 30L8 18L0 24Z',edge,ink,1.2);
  diamond(c,0,28,5,8,ink);
  diamond(c,0,28,3,6,color);
  diamond(c,-.6,26.5,1,2.9,'#fffbe9');
  if(mid){
    path(c,'M0 34V45',null,bronze,1.8);
    diamond(c,0,45,3.6,6.5,color,ink,1);
    diamond(c,0,44,1.1,3.5,pearl);
  }
  shine(c,0,28,14,color,1.24);
  c.restore();
}

function lantern(c,x,y,color,tall) {
  c.save(); c.translate(x,y); if(!tall)c.scale(.66,.66);
  const trim=gradient(c,-5,0,5,0,bronze,gold,pearl,bronze);
  path(c,'M-6 0L-4 -4L-3 -15H3L4 -4L6 0Z','#494779',ink,1.3);
  fill(c,-5,-4,10,2,trim);
  path(c,'M-7 -25L0 -34L7 -25L5 -15L0 -12L-5 -15Z',trim,ink,1.3);
  path(c,'M-5 -24L0 -27L5 -24L3 -16L0 -15L-3 -16Z',color,bronze,.9);
  path(c,'M-8 -25L0 -32L8 -25L0 -27Z','#484677',ink,1);
  diamond(c,0,-33,1.6,3.5,gold,bronze,.65);
  diamond(c,0,-21,1.9,5,pearl);
  shine(c,0,-21,18,color);
  c.restore();
}

function parapet(c,color) {
  // Shallow ironwork keeps the fighting area clear above the far curb.
  for(let i=-4;i<=4;i++){
    const x=600+132*i;
    c.save(); c.translate(x,-20);
    path(c,'M-66 -2V-12Q-33 -2 0 -12Q33 -2 66 -12V-2Z','#45376e61');
    path(c,'M-66 -12Q-33 -1 0 -12Q33 -1 66 -12',null,ink,2.4);
    path(c,'M-66 -12.5Q-33 -1.5 0 -12.5Q33 -1.5 66 -12.5',null,'#ffd196',1.1);
    for(let j=-3;j<=3;j++){
      const v=j*16.5;
      if(!j)continue;
      path(c,`M${v} -2V${j%2?-8:-6}`,null,'#483a68',2.3);
      if(j%2===0)diamond(c,v,-6.5,2,3,gold,bronze,.7);
    }
    path(c,'M-5 -2L-2 -15L0 -18L2 -15L5 -2Z',gold,ink,1.2);
    c.restore();
  }
  for(let i=0;i<=9;i++){
    const x=6+132*i;
    if([2,4,5,7].includes(i))lantern(c,x,-22,color,i===2||i===7);
    else diamond(c,x,-30,3,8,gold,ink,1);
  }
  fill(c,0,-25,W,5,'#27264f');
  fill(c,0,-24.5,W,1.6,gold);
  fill(c,0,-22.5,W,1,'#a68b9d');
}

function paving(c,twist) {
  const rear=-20, front=21;
  const cast=stonework[twist];
  fill(c,0,rear,W,front-rear,gradient(c,0,rear,0,front,...cast));
  // Three staggered courses. Projecting every joint from the same vanishing
  // point keeps the two roads readable without leaning the sprites.
  function project(x,y) {return 600+(x-600)*(1+.00069*y);}
  const row=[rear,-9,7,front];
  for(let j=0;j<3;j++){
    const a=row[j],b=row[j+1];
    for(let i=-12;i<=12;i++){
      const sx=600+(i+(j%2?.5:0))*57, v=Math.sin(i*6.972+j*12.27);
      const x0=project(sx,a), x1=project(sx+57,a), x2=project(sx+57,b), x3=project(sx,b);
      path(c,`M${x0} ${a}H${x1}L${x2} ${b}H${x3}Z`,
        v>0?`rgba(244,224,255,${v*.12})`:`rgba(43,40,102,${-v*.13})`,'#37346699',1.1);
      path(c,`M${x3+1} ${b-1.3}L${x0+1} ${a+1}H${x1-2}`,null,'#e6e8ff86',.8);
      if (v>.25) {
        path(c,`M${x3+9} ${b-1}l5 -3 -2 -2 5 -2`,null,'#3e366b47',.8);
        fill(c,x0+23,a+3,11,1,'#ffffff2a');
      }
    }
  }
  const tint=gradient(c,0,0,W,0,'#ff737c55','#f9b8c328','#c8ceff05','#9ca0ff38','#8243eb65');
  fill(c,0,rear,W,front-rear,tint);
  // Cast shadows beneath the rear finials and reflections tapering toward the viewer.
  fill(c,0,rear,W,9,gradient(c,0,rear,0,rear+9,'#24154280','#28274a00'));
  for(let i=0;i<9;i++){
    const x=72+i*132;
    path(c,`M${x-5} -20l8 0 9 8 -6 0Z`,'#2c204126');
    if(i%2===1) {
      const rays=gradient(c,0,-18,0,12,colors[twist]+'53',colors[twist]+'00');
      path(c,`M${x-25} -18H${x+18}L${x-9} 15H${x-48}Z`,rays);
    }
  }
  for(const y of [-17,16]) {
    fill(c,0,y,W,1.7,'#51467d');
    fill(c,0,y+.1,W,.9,'#ffdeb9ca');
    for(let i=0;i<37;i++)diamond(c,6+i*33,y+.2,4,1.9,'#f3cc9c','#85618d',.6);
  }
}

function glyph(c,x,y,scale,accent) {
  c.save(); c.translate(x,y); c.scale(scale,scale*.31);
  oval(c,0,0,61,61,'#54458366','#574576',3);
  oval(c,0,0,60,60,null,gold,2);
  oval(c,0,0,50,50,null,accent,1.6);
  for(let i=0;i<16;i++){
    c.rotate(Math.PI/8);
    if(i%4===0)diamond(c,0,54,4,6,pearl);
    else diamond(c,0,55,1.4,2.3,accent);
  }
  path(c,'M0 -47L11 -12L45 0L11 12L0 47L-11 12L-45 0L-11 -12Z',
    '#fff2c955',gold,2.2);
  diamond(c,0,0,10,20,accent,'#fff4ce',1.2);
  c.restore();
}

function bridge(c,y,color,twist) {
  c.save(); c.translate(0,y);
  for(let j=-4;j<=4;j++)corbel(c,600+j*132,color,j===0);
  parapet(c,color);
  paving(c,twist);
  glyph(c,204,0,.89,'#ffd2dc');
  glyph(c,996,0,.89,'#bbd9ff');
  glyph(c,600,0,.83,color);
  const trim=gradient(c,0,20,0,32,twist===6?'#d8ffff':'#fff1d1',
    twist===6?'#90cde8':'#d4a485','#50326a','#2b2655','#bf82a3');
  fill(c,0,20,W,12,trim);
  fill(c,0,19,W,1,'#fff3dd');
  fill(c,0,31,W,1.5,ink);
  fill(c,0,29.2,W,1,gold);
  for(let i=0;i<55;i++){
    const x=6+i*22;
    diamond(c,x,26,4,2.6,i%3?'#666197':color,bronze,.8);
  }
  for(let j=-4;j<=4;j++){
    const x=600+j*132;
    c.save(); c.translate(x,26);
    path(c,'M-23 -4L-13 4L0 8L13 4L23 -4L10 -1L0 -7L-10 -1Z',gold,bronze,1.1);
    diamond(c,0,0,10,8,'#484177',ink,1);
    diamond(c,0,0,6.5,5.5,color,gold,1);
    glint(c,-1,-1,2.8,pearl);
    c.restore();
  }
  // A thin light under the ledge makes the projecting course read as solid stone.
  fill(c,0,31,W,5,gradient(c,0,31,0,36,'#140e324f','#140e3200'));
  if(twist===2 || twist===4 || twist>=6) for(let j=-3;j<=3;j++){
    c.save(); c.translate(600+j*132,31);
    for(const side of [-1,1]){
      c.save(); c.scale(side,1);
      if(twist===2){
        path(c,'M4 3Q42 9 35 28Q28 34 26 25Q25 20 29 20M14 4Q45 12 64 3',null,'#034953',2.2);
        for(let k=0;k<6;k++){
          c.save(); c.translate(18+7*k,6+4*Math.sin(k*.7)); c.rotate(k%2===0?.42:-.76);
          path(c,'M0 0Q7 3 1 14Q-5 8 0 0','#238477','#123954',.85);
          path(c,'M0 0L1 11Q-4 8 0 0','#9fe6ac'); c.restore();
        }
      } else if(twist===4){
        path(c,'M34 7V21',null,gold,1.6);
        diamond(c,34,24,3.8,7,gold,bronze,1);
        diamond(c,34,23,1.3,4,pearl);
      } else {
        const ice=twist===6;
        for(let k=0;k<5;k++){
          const length=9+(4-k)*2+7*Math.sin(j*4+k*11);
          c.save(); c.translate(16+k*9,7-k*1.55); if(!ice)c.rotate(.30);
          path(c,`M-6 -3L-4 4L0 ${length}L5 0L7 -4L1 -1Z`,
            ice?'#6fb5deb8':'#2e154a',ice?'#ddffffcb':'#c777f4',.75);
          path(c,`M-5 -2L0 ${length-2}L-1 2Z`,ice?'#c7ffffeb':'#a04cbc');
          c.restore();
        }
      }
      c.restore();
    }
    c.restore();
  }
  c.restore();
}

function terrace(c,x,enemy) {
  c.save(); c.translate(x,280);
  const trim=gradient(c,-78,0,78,0,bronze,gold,pearl,bronze,gold,bronze);
  const wall=gradient(c,-78,0,78,0,'#242052','#6d6a9a','#453978','#211d4e');
  const light=enemy?'#a3baff':'#ffb7c5';
  // Project the cantilever over the road below it.
  path(c,'M-73 4L-61 24Q-42 38 0 43Q42 38 61 24L73 4Z',wall,ink,2.3);
  for(let i=-3;i<=3;i++){
    const u=i*16, v=23-11*(u/60)**2;
    path(c,`M${u-6} ${v}l6 13 6 -13`,trim,ink,1.05);
  }
  path(c,'M-78 0V10A78 22 0 0 0 78 10V0Z',wall,ink,2);
  path(c,'M-76 9A76 21 0 0 0 76 9',null,trim,3);
  oval(c,0,0,78,23,trim,ink,1.9);
  oval(c,0,-.4,74,21,'#7566a0',pearl,1.2);
  oval(c,0,-1,68,18,gradient(c,-66,-12,64,8,'#9b89ac','#7871aa','#4c4b7a'));
  oval(c,0,3,59,14,'#22124277');
  path(c,'M-72 6Q-54 23 -7 22M-54 26L-39 29',null,pearl,1.35);
  glyph(c,0,0,1.09,light);
  for(const d of [-1,1]){
    c.save(); c.scale(d,1);
    path(c,'M4 31Q33 31 51 19L45 29L37 28L33 34L13 37L0 43Z',trim,ink,1.35);
    path(c,'M6 33L37 28L12 35Z',pearl);
    c.restore();
  }
  diamond(c,0,34,15,14,trim,ink,1.4);
  diamond(c,0,34,10,10,'#392659');
  diamond(c,0,33,6.5,8,light);
  glint(c,-1,32,3.5,pearl);
  shine(c,0,34,14,light);
  c.restore();
}

const TAU=Math.PI*2;
const skies=[
  ['#26094425','#73296504','#6b27501b'],['#0714478e','#41559955','#14135746'],
  ['#023f4775','#339e6c1d','#1e8a644b'],['#38688d23','#ffe5bf1b','#4824430f'],
  ['#4c204373','#dd646124','#59274249'],['#13447c73','#7fdcfd3d','#0e549462'],
  ['#06184f14','#0265b507','#14265c1b'],['#10082f0c','#4e0e6406','#260b4616']
];

function clockFace(c,x) {
  c.save(); c.translate(x,37);
  const brass=gradient(c,-31,0,31,0,'#be804e',pearl,gold,'#88504b');
  for(const side of [-1,1]){
    c.save(); c.scale(side,1);
    path(c,'M25 -4Q87 -50 141 -45M23 8Q62 6 99 -43',null,'#ffcf8680',1.3);
    for(let i=0;i<5;i++)diamond(c,32+11*i,6-i*i*1.47,2.4,3.8,gold,bronze,.55);
    c.restore();
  }
  for(let i=0;i<24;i++){
    c.rotate(TAU/24);
    fill(c,-2.3,27,4.6,6,brass);
  }
  oval(c,0,0,29,29,'#2a203de3',brass,2.6);
  oval(c,0,0,24,24,'#81405155','#ffdb95cc',.9);
  oval(c,0,0,18,18,null,'#ffbe8077',.85);
  for(let i=0;i<12;i++){
    c.rotate(TAU/12);
    diamond(c,0,21,1.7,3.3,pearl);
  }
  c.restore();
}

function skyline(c,twist) {
  fill(c,0,0,W,H,gradient(c,0,0,0,H,...skies[twist]));
  // The boss backgrounds contain their own moon and eclipse.
  if(twist===4) {
    clockFace(c,410); clockFace(c,790);
  } else if(twist===1) {
    c.save(); c.translate(600,44);
    shine(c,0,0,58,'#70b8ff');
    // A bow drawn into the night sky, with the existing background moon above it.
    c.save(); c.rotate(-.64);
    path(c,'M-27 16Q0 -24 27 16Q0 -12 -27 16Z','#ffe3a0',pearl,1);
    path(c,'M-27 16L0 22L27 16M0 24V-26',null,pearl,1.3);
    diamond(c,0,-21,4,7,'#f4ffff',gold,.65);
    diamond(c,0,-1,3,5,'#b4d7ff',pearl,.85);
    c.restore();
    oval(c,0,0,34,34,null,'#b0d8ff8b',.8);
    glint(c,-16,-21,4,'#e5feff');
    for(let i=0;i<2;i++){
      c.scale(-1,1);
      path(c,'M39 0L102 -14L171 5L215 -22L282 1',null,'#bad9ff87',1.1);
      for(const [x,y] of [[39,0],[102,-14],[171,5],[215,-22],[282,1]])glint(c,x,y,3,pearl);
    }
    c.restore();
  } else if(twist===3) {
    c.save(); c.translate(600,28);
    for(const side of [-1,1]){
      c.save(); c.scale(side,1);
      const silk=gradient(c,0,0,361,0,'#fff7f756','#fff7e991','#ecfffc00');
      path(c,'M24 8C57 1 77 -19 71 -23C90 0 46 10 24 8M17 16C123 36 92 -49 192 -9S350 46 433 -5Q316 66 173 -11Q125 -28 91 7Q68 29 17 16',silk);
      path(c,'M53 9C150 7 125 -32 180 2S319 36 405 14M29 11C86 0 94 -10 86 -17C79 -22 76 -15 80 -13',null,silk,1.4);
      path(c,'M0 10Q13 -13 36 -11Q37 2 10 10Q29 2 51 6Q36 17 8 15L29 19L0 18Z',silk);
      c.restore();
    }
    diamond(c,0,11,7,20,'#c1fff7c7',pearl,1);
    glint(c,0,9,6,'#fcffff');
    c.restore();
  } else if(twist===5) {
    for(const y of lanes) {
      fill(c,0,y-118,W,169,gradient(c,0,y-118,0,y+51,'#b8faff00','#adefff60','#81d2ff12'));
      for(let j=0;j<12;j++){
        c.save(); c.globalAlpha*=.39;
        shine(c,j*115,y-48+17*Math.sin(j*11),160,'#a4d7ff',.19);
        c.restore();
      }
    }
  } else if(twist===2) {
    for(let i=0;i<6;i++){
      c.save(); c.translate(126+i*182+42*Math.sin(i*8),-24);
      c.rotate(.58);
      c.globalAlpha*=.32;
      shine(c,0,0,86,'#c3ffcc',2.7);
      shine(c,35,26,11,'#f5ffb4',16);
      c.restore();
    }
  }
}

function atmosphere(c,t,key) {
  c.save();
  const a=c.globalAlpha, tint=colors[key];
  if(key===4) {
    for(const x of [410,790]){
      c.save(); c.translate(x,37); c.rotate(t*(x===410?.53:-.53));
      path(c,'M0 4V-19M0 0L13 6',null,pearl,1.45);
      diamond(c,0,0,3,3,gold); c.restore();
    }
  }
  // Keep particles off the deck and evenly spaced. Only the bosses have
  // full-height weather, behind the actors and all targeting effects.
  const n=key>=6?27:16;
  for(let i=0;i<n;i++){
    const f=(t*(.07+(i%7)*.008)+i*.618)%1;
    const x=(i*119.71+90+f*55)%1200;
    const yy=(i%2?205:-12)+f*112;
    const r=1.5+(i%4)*.55;
    c.globalAlpha=a*(.38+.38*Math.sin(i*7.33+f*Math.PI))*Math.sin(f*Math.PI);
    if(key===7){
      c.save(); c.translate(x+(600-x)*f*.38,yy-24*f);
      c.rotate(i+t); diamond(c,0,0,r,2.5*r,'#18062c','#fc86fa',.75); c.restore();
    } else if(key===6){
      c.save(); c.translate(x,yy); c.rotate(i+t*.28);
      c.strokeStyle='#e8ffff'; c.lineWidth=.95; c.beginPath();
      for(let j=0;j<3;j++) {
        c.rotate(TAU/6); c.moveTo(0,-r*1.8); c.lineTo(0,r*1.8);
      }
      c.stroke(); c.restore();
    } else if(key===2 || key===0) {
      c.save(); c.translate(x,yy); c.rotate(i+t*.76);
      c.scale(r,r); path(c,'M0 -2Q2 0 .3 1.4L0 1L-.3 1.4Q-2 0 0 -2',key?'#a9ffbd':'#ffb7d5');
      c.restore();
    } else if(key===3) {
      c.save(); c.translate((x+55*t)%1280-80,yy);
      path(c,'M0 0Q26 -7 78 0Q26 -4 0 0',tint); c.restore();
    } else if(key===5) {
      c.save();
      c.translate((x+t*12)%1450-220,(i%2===0?228:409)+14*Math.sin(t*.42+i));
      c.globalAlpha*=.42;
      path(c,'M0 0Q76 -16 156 -8T282 -16Q190 12 102 0T0 0',tint); c.restore();
    } else glint(c,x,yy,r,tint);
  }
  c.restore();
}

function scenery(c,twist) {
  c.save();
  c.lineJoin='round'; c.lineCap='round';
  skyline(c,twist);
  for(const y of lanes)bridge(c,y,colors[twist],twist);
  terrace(c,76,false); terrace(c,1124,true);
  c.restore();
}

function cached(twist) {
  if(layer?.twist===twist)return layer;
  const atlas=sheet(W*2,H*2);
  if(!atlas)return null;
  const c=atlas.getContext('2d');
  c.scale(2,2);
  scenery(c,twist);
  layer={atlas,twist};
  return layer;
}

export function drawStage(ctx,time=0,twist=0) {
  const key=Math.max(0,Math.min(7,twist|0)), scene=cached(key);
  ctx.save();
  if(scene)ctx.drawImage(scene.atlas,0,0,W,H);
  else scenery(ctx,key);
  atmosphere(ctx,time,key);
  const alpha=ctx.globalAlpha;
  for(const y of lanes) {
    for(let i=1;i<8;i++){
      const x=72+132*i, t=time*2.8+i*3.7+y;
      ctx.globalAlpha=alpha*(.68+.27*Math.sin(t));
      glint(ctx,x,y+48,2.5+Math.cos(t*.75),pearl);
    }
    for(let i=0;i<14;i++) {
      const phase=(time*(.17+.025*(i%4))+i*.618+y*.07)%1;
      const x=145+i*70+Math.sin(i*2.19+phase*5)*10;
      ctx.globalAlpha=alpha*.9*Math.sin(phase*Math.PI);
      glint(ctx,x,y-20-45*phase,1.4+i%3*.65,i%2?pearl:colors[key]);
    }
  }
  ctx.restore();
}

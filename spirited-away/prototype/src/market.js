// Food street. Architectural details follow the supplied stills 003, 004, 007, 008 and 049.
// Windows, stucco, tiles and lettering are drawn locally at startup. Meter-scale geometry.
import * as T from '../lib/three.module.js';

const PI = Math.PI, tau = PI * 2, {cos, sin, abs} = Math;
function canvas(w, h, draw) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new T.CanvasTexture(cv);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function paint(c,x,y,w,h,col) { c.fillStyle=col; c.fillRect(x,y,w,h); }
function path(c,p,fill,stroke,lw=2) {
  const s = typeof p==='string'?new Path2D(p):p;
  if (fill) { c.fillStyle=fill; c.fill(s); }
  if (stroke) { c.lineWidth=lw;c.strokeStyle=stroke;c.stroke(s); }
}
function ink(c,t,x,y,size,col,stroke=null){
  c.textAlign='center'; c.textBaseline='middle';
  c.font='900 '+size+'px "STKaiti","KaiTi","Yu Mincho","SimSun",serif';
  if(stroke){c.lineWidth=size*.088;c.strokeStyle=stroke;c.strokeText(t,x,y);}
  c.fillStyle=col;c.fillText(t,x,y);
}
function glaze(c,w,h,rand,amount=1) {
  c.save();
  const grad=c.createLinearGradient(0,0,w,h);
  grad.addColorStop(0,'#ffe29624'); grad.addColorStop(.65,'#fff9ea01');grad.addColorStop(1,'#36122231');
  paint(c,0,0,w,h,grad);
  for(let i=0;i<180*amount;i++){
    const x=rand()*w,y=rand()*h,r=4+rand()*w*.07,a=rand();
    c.fillStyle=['#fff9d3','#ffd3af','#756049','#5e544a','#414658','#fffce9','#e9e9c1'][Math.floor(rand()*7)];
    c.globalAlpha=(.022+a**5*.092)*amount;
    c.beginPath();
    for(let j=0;j<13;j++){
      const th=j*tau/13;
      c.lineTo(x+cos(th)*r*(.3+rand()*.5),y+sin(th)*r*(.6+rand()));
    }
    c.fill();
    c.globalAlpha*=1.2;
    c.fillRect(x-2,y,r*.08,r*rand());
  }
  c.globalAlpha=.14;
  for(let i=0;i<80*amount;i++) paint(c,rand()*w,rand()*h,.8+rand()*3,4+rand()*35,rand()<.55?'#eca':'#774943');
  c.restore();
}
// Thin dragged colour and flakes of peeling limewash on the outer walls.
function flake(c,w,h,r,pale='#f4ddb9'){
  c.save();
  for(let i=0;i<3500;i++){
    const x=r()*w,y=r()*h,d=2+31*r()**3;
    c.fillStyle=i%3===0?'#422746':i%3===1?pale:'#fffacf';
    c.globalAlpha=.02+.095*r();
    c.beginPath();c.moveTo(x,y);c.lineTo(x+2+r()*5,y-d*.33);
    c.lineTo(x+.8,y+d);c.lineTo(x-1.5,y+d*.36);c.fill();
  }
  for(let i=0;i<36;i++){
    const x=r()*w,y=r()*h,b=.3+r()**3*2;
    c.save();c.translate(x,y);c.rotate((r()-.5)*2);
    for(let j=0;j<15;j++){
      const a=r()*tau,s=r()*11*b,p=Math.cos(a)*s,q=Math.sin(a)*s;
      c.fillStyle=j%3?pale:'#eee7d9';c.globalAlpha=.18+r()*.23;
      c.beginPath();c.moveTo(p,q);c.lineTo(p+b*5,q-b*5);
      c.lineTo(p+b*5,q+b*4);c.lineTo(p+b,q+b*6);c.fill();
    }
    c.restore();
  }
  c.restore();
}
const gold='#efca61', dark='#573932', ridge='#574035';
const shops={
  comet:['#70c69e','#438773','#f7d567','陽',7.45],
  meat:['#edc85f','#b56d3e','#af473c','肉',7.85],
  rose:['#d39199','#924354','#645655','茶',6.55],
  hall:['#e8cc91','#a58958','#577c77','市場',7.9],
  blue:['#699fac','#3d716d','#cc6742','魚',6.4],
  red:['#d56959','#a73934','#d65038','め',6.65],
  tea:['#e3a17b','#ad5d42','#384b47','茶',6.35],
  white:['#f2e5c6','#b89666','#475d59','正',6.9]
};
function switchGlass(c,x,y,w,h,type) {
  const arch = new Path2D();
  const r=Math.min(w/2,h*.32);
  arch.moveTo(x,y+h);arch.lineTo(x,y+r);arch.quadraticCurveTo(x,y,x+w/2,y);
  arch.quadraticCurveTo(x+w,y,x+w,y+r);arch.lineTo(x+w,y+h);arch.closePath();
  c.save();
  c.shadowColor='#3415226e';c.shadowOffsetX=6;c.shadowOffsetY=9;c.shadowBlur=6;
  path(c,arch,'#284051','#977354',13);
  c.shadowColor='transparent';
  c.clip(arch);
  const sky=c.createLinearGradient(x,y,x+w*.6,y+h);
  sky.addColorStop(0,'#899899');sky.addColorStop(.2,'#5c828a');sky.addColorStop(.3,'#6f8984');sky.addColorStop(.7,'#385465');sky.addColorStop(1,'#97a0a8');
  paint(c,x,y,w,h,sky);
  const dark='#433638',gold='#e9c984';
  if(type==='plain'){
    for(let i=0;i<4;i++)for(let j=0;j<5;j++){
      paint(c,x+i*w/4,y+j*h/5,w/4,h/5,['#d4eeef29','#211a4031','#dee0c74d','#461e3139'][(i*3+j*5+i*j)%4]);
      paint(c,x+i*w/4+5,y+j*h/5+4,3,h/7,'#fef1cb50');
    }
    for(let i=1;i<4;i++)paint(c,x+w*i/4-2,y,3.5,h,dark);
    for(let i=1;i<5;i++)paint(c,x,y+h*i/5-2,w,3.5,dark);
    paint(c,x,y+h*.24,w,10,dark);paint(c,x,y+h*.245,w,2,'#ffe2ae98');
    for(let i=1;i<5;i++)paint(c,x+w*.79,y+h*(i*.174)+4,6,h*.125,'#fff8cf4a');
  }else{
    c.translate(x,y);c.scale(w/100,h/200);
    path(c,'M50 0V52L0 21 0 62H100V28L50 52Z','#912738',dark,3);
    path(c,'M0 60 50 66 0 125 0 100Z M100 60 50 66 100 125 100 80Z','#deb853',dark,3);
    if(type==='meat'){
      path(c,'M-25 128 50 40 125 128 50 213Z','#a8c474',dark,5);
      path(c,'M0 38 100 146 0 255M100 38 0 146 100 255 M0 74H100M0 161H100',null,dark,5);
    }else{
      path(c,'M50 57 91 127 50 191 9 127Z','#bd5f47','#e4bd8b',6);
      path(c,'M50 57 91 127 50 191 9 127Z M0 201 99 51M0 51 99 201M0 51H100',null,dark,3);
    }
  }
  c.restore();
  path(c,arch,null,'#463832',5);paint(c,x-9,y+h+1,w+18,6,'#614737');paint(c,x-7,y+h,w+15,3,'#ffe2ac');
}
function facade(c,w,h,r,k) {
  const [col,trim,sign,name]=shops[k];
  c.save(); c.scale(w/640,h/512);
  paint(c,0,0,640,512,col);
  if(k==='blue'||k==='rose')for(let j=0;j<640;j+=22){
    paint(c,j,0,2,512,'#56334660');paint(c,j+3,0,2,512,'#fff2bd55');
  }
  for(let i=0;i<3;i++){
    let x=i*205+38;
    paint(c,x,0,2,512,'#f5f4db44');
    paint(c,x+1,0,5,512,'#6a292a21');
  }
  const top=c.createLinearGradient(0,260,0,512);
  top.addColorStop(0,'#3f241900');top.addColorStop(1,'#29161260');
  paint(c,0,260,640,252,top);
  const arch=()=>{c.strokeStyle=trim;c.lineWidth=6;c.strokeRect(11,3,618,499)};
  if(k==='comet'){
    switchGlass(c,200,154,239,288,'plain');
    path(c,'M207 286V228Q212 156 319 156Q419 156 434 228V286Z','#344b63',dark,5);
    path(c,'M206 279V234Q210 168 318 153Q429 154 440 228V281Z','#37404d','#dfc899',8);
    for(let j=0;j<3;j++){
      const y=222+j*28;
      path(c,'M215 '+y+' Q307 '+(y-43)+' 427 '+(y-47)+' V'+(y-23)+' Q340 '+(y-20)+' 215 '+(y+24)+' Z',j%2?'#3f6279':'#833e43','#c69b50',3);
    }
    path(c,'M219 283H438 M320 153V438 M207 281V205Q296 215 287 281Z','#6f4a43','#cfa757',5);
    path(c,'M204 281V229Q250 233 246 281Z','#564b3e','#d7af51',3);
    paint(c,199,282,241,10,'#edd9ab');paint(c,204,291,233,9,'#47382d');
    paint(c,314,292,12,149,'#3e3937');paint(c,317,296,3,143,'#f9d79588');
    for(const x of [83,556])path(c,'M'+x+' 301l36 60-36 60-36-60Z','#814336',trim,8);
    path(c,'M455 220Q526 248 466 313Q559 290 498 208Z','#ebc167','#876434',3);
    path(c,'M110 263C43 216 80 185 129 206C178 225 174 270 110 263Z','#dfb953','#836c3e',5);
    path(c,'M75 208Q16 207 74 239Q183 287 192 267Q200 255 161 243',null,'#f3d076',8);
    for(let j=0;j<4;j++){
      const p='M158 '+(50+j*36)+' Q262 '+(36+j*27)+' 380 94';
      path(c,p,null,'#396e5b',15);path(c,p,null,j===2?'#369482':'#e6c367',10);
    }
    for(const x of [0,521]){
      paint(c,x,101,122,60,'#466e60');paint(c,x,151,122,5,'#ace3b8');
      for(let j=0;j<6;j++){
        paint(c,x+4+21*j,96,8,56,'#77bea2');paint(c,x+4+21*j,103,2,41,'#f3ebc0');
      }
    }
  }else if(k==='meat'){
    switchGlass(c,138,190,100,256,'meat');switchGlass(c,265,190,100,256,'meat');
    for(const y of [110]) {
      c.beginPath();c.arc(319,y,42,0,tau);c.fillStyle='#566749';c.fill();c.strokeStyle=dark;c.lineWidth=5;c.stroke();
      path(c,'M319 68L352 88L349 126L319 152L288 131L290 88Z M290 88L349 126M352 88L288 131M319 69V152','#a55346',dark,3);
    }
    ink(c,'肉',496,282,155,'#a53130','#fed9ab');
    c.globalAlpha=.5;ink(c,'湯',70,366,98,'#6e392c'); c.globalAlpha=1;
  }else if(k==='hall'){
    switchGlass(c,177,127,72,145,'plain');switchGlass(c,285,99,72,173,'plain');switchGlass(c,392,127,72,145,'plain');
    ink(c,'自',246,61,48,dark);ink(c,'由',389,61,48,dark);
    for(let j=0;j<3;j++)switchGlass(c,26+j*203,j===1?305:342,183,j===1?198:161,'plain');
    ink(c,'場',125,273,66,dark);ink(c,'市',513,273,66,dark);
  }else{
    for(let j=0;j<3;j++)switchGlass(c,57+j*190,164+((k==='red'&&j!==1)?46:0),145,(k==='red'&&j!==1)?204:251,['red','rose'].includes(k)?'diamond':'plain');
    ink(c,name,320,88,81,trim,'#ffdda688');
    paint(c,0,449,640,12,trim);paint(c,0,451,640,3,'#ffdeb1');
    if(k==='rose')arch();
  }
  glaze(c,640,512,r,1.5);
  flake(c,640,512,r);
  c.restore();
}
function nightGlass(c,w,h,r,k){
  paint(c,0,0,w,h,'#050306');
  c.scale(w/640,h/512); c.globalCompositeOperation='source-over';
  function a(x,y,b,l){
    const g=c.createLinearGradient(0,y,0,y+l);g.addColorStop(0,'#914a33');g.addColorStop(1,'#ffc965');
    c.fillStyle=g;c.beginPath();c.roundRect(x,y,b,l,[b*.37,b*.37,0,0]);c.fill();
    for(let j=1;j<4;j++)paint(c,x+b*j*.25-2,y,4,l,'#140e17');
    for(let j=1;j<5;j++)paint(c,x,y+l*j*.2,b,5,'#140e17');
  }
  if(k==='comet')a(203,157,232,280);
  else if(k==='meat'){a(139,190,97,255);a(266,190,97,255);}
  else if(k==='hall'){
    a(177,127,72,145); a(285,99,72,173); a(392,127,72,145);
    for(let j=0;j<3;j++)a(26+j*203,j===1?305:342,183,j===1?198:161);
  }else for(let j=0;j<3;j++)a(57+j*190,164+((k==='red'&&j!==1)?46:0),145,(k==='red'&&j!==1)?204:251);
}
function lanternTexture(c,w,h,label,striped){
  paint(c,0,0,w,h,label?'#e02535':'#f53932');
  if(striped)for(let j=0;j<4;j++)paint(c,j*w/4,0,w/8,h,'#ffefd8');
  const rad=c.createLinearGradient(0,0,0,h);rad.addColorStop(0,'#511507e8');rad.addColorStop(.5,'#fff5b811');rad.addColorStop(1,'#511507cb');paint(c,0,0,w,h,rad);
  for(let j=0;j<h;j+=5){paint(c,0,j,w,1,'#39152244');paint(c,0,j+2,w,1,'#ffc38822');}
  if(label)for(let j=0;j<2;j++)ink(c,label,w*(.25+j*.5),h*.51,h*.53,'#491c1d','#f36d57');
}
function stained(c,w,h,r){
  c.scale(w/220,h/360);paint(c,0,0,220,360,'#3d7481');
  for(let i=0;i<3;i++)for(let j=0;j<6;j++)paint(c,i*73,j*60,73,60,['#863441','#a26d2a','#592d46','#316465','#365474','#823f5c'][(i*4+j*5)%6]);
  for(let i=0;i<4;i++)paint(c,i*73,0,4,360,'#452d2b');
  for(let j=0;j<7;j++)paint(c,0,j*60,220,5,'#452d2b');
  path(c,'M-5 0Q159 64 178 325Q151 137-5 71Z','#cb8641',dark,7);
  path(c,'M-5 41 71 13 149 98 95 147Z','#b94d5b',dark,5);
  path(c,'M95 146L149 99L179 162L132 188Z M132 188L179 162L194 213L155 231Z','#a86235','#35232a',5);
  path(c,'M-5 71L62 124L24 205L60 151L121 195L76 218L7 202Z','#327278','#35232a',5);
  path(c,'M113 207 196 313 105 336 181 243 191 352 80 295Z','#efb050',dark,5);
  c.beginPath();c.arc(162,304,21,0,tau);c.fillStyle='#e6b84d';c.fill();c.lineWidth=5;c.strokeStyle=dark;c.stroke();
  glaze(c,220,360,r,.66);
}
export function createMarket(){
  const root=new T.Group();root.name='飲食街';
  let seed=31907;
  const rand=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const arrays=new Map(), lamps=[], glow=[];
  function surface(map=null,lit=null,strength=0,opts={}){
    const m=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,...opts});
    if(lit){m.emissiveMap=lit;m.emissive.set(0xffffff);m.emissiveIntensity=0;lamps.push([m,strength]);}
    return m;
  }
  const mat=surface(),white='#ffffff',grain=canvas(256,256,(c,w,h)=>{paint(c,0,0,w,h,'#fffde9');glaze(c,w,h,rand,.95);});
  const plaster=surface(grain);
  const roof=surface(canvas(768,384,(c,w,h)=>{
    for(let j=0;j<7;j++)for(let i=-1;i<20;i++){
      const x=i*40+(j%2)*4,y=j*55,l=166+rand()*74;
      paint(c,x,y,40,55,'rgb('+l+','+l+','+(l+6)+')');
      paint(c,x,y,40,5,'#292434a6');paint(c,x,y,4,55,'#242939a1');paint(c,x+4,y,3,55,'#ffffff9e');paint(c,x+2,y+49,38,4,'#ffffff93');
      paint(c,x+23,y+4,9,45,'#4b464949');
      for(let s=0;s<8;s++)paint(c,x+rand()*33,y+rand()*38,2,14,s%2?'#fff8c847':'#43303e33');
    }glaze(c,w,h,rand,1.1);
  }));
  const tile=surface(canvas(512,96,(c,w,h)=>{
    paint(c,0,0,w,h,'#d4c09c');
    for(let j=0;j<5;j++) for(let i=0;i<26;i++){
      const x=i*20,y=j*20;paint(c,x,y,19,19,j<2&&(i+j)%2?'#963d40':['#5c929b','#4d7b87','#709c9c'][Math.floor(rand()*3)]);
      paint(c,x+1,y+1,16,1,'#fff6b5a1');paint(c,x+1,y+1,1,15,'#fff6b57d');paint(c,x+3,y+17,16,1,'#2d221298');
    }glaze(c,w,h,rand,.5);
  }));
  const pane=canvas(192,384,(c,w,h)=>stained(c,w,h,rand)),stain=surface(pane,pane,.74);
  const lanternM=['お','で','い','','stripe'].map(s=>{
    const a=canvas(256,128,(c,w,h)=>lanternTexture(c,w,h,s==='stripe'?null:s,s==='stripe'));
    return surface(a,a,s==='stripe'?1.1:s?1.14:1.42);
  });
  const hot=canvas(128,128,(c,w,h)=>{
    const h1=c.createRadialGradient(64,64,1,64,64,64);
    h1.addColorStop(0,'#ffad69cc');h1.addColorStop(.22,'#ff72418f'); h1.addColorStop(.58,'#e24b2541');h1.addColorStop(1,'#eb381300');paint(c,0,0,w,h,h1);
  });
  function overlay(map,alpha){
    const m=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
    glow.push([m,alpha]);return m;
  }
  const halo=overlay(hot,.72),haze=overlay(hot,.4);
  const steamTexture=canvas(512,240,(c,w,h)=>{
    const grad=c.createRadialGradient(220,178,4,220,130,266);
    grad.addColorStop(0,'#fbc986ca');grad.addColorStop(.6,'#f4c47367');grad.addColorStop(1,'#eb873000');paint(c,0,0,w,h,grad);
    c.save();c.filter='blur(2px)';
    const shadow='#292138c7';
    path(c,'M211 240Q221 142 194 131 Q172 127 174 101 L167 87 Q163 82 156 102 L153 94 Q152 104 144 105 Q147 76 160 78 Q157 68 144 85 Q153 55 174 68 Q181 70 190 92 Q211 116 222 91 C238 11 312 14 330 90 Q372 154 381 243Z',shadow);
    path(c,'M24 240Q58 203 68 138 C77 60 147 96 141 168L160 240Z',shadow);
    for(let j=0;j<2;j++){
      const x=j?275:105, y=j?77:125;
      for(let d of [-1,1]){c.beginPath();c.ellipse(x+16*d,y,5,8,0,0,tau);c.fillStyle='#f7ead4';c.fill();}
    }
    c.restore();
    const fog=c.createRadialGradient(160,206,31,160,206,259);
    fog.addColorStop(0,'#ffc7784e');fog.addColorStop(1,'#ffe29000');paint(c,0,0,w,h,fog);
  });
  const spirits=new T.MeshBasicMaterial({map:steamTexture,transparent:true,side:T.DoubleSide,depthWrite:false,opacity:0});glow.push([spirits,.92]);
  const menu=surface(canvas(660,210,(c,w,h)=>{
    ['豆腐','鳥もろみ','大もつ煮','椎づつみ','おこのみ','肝煮','岩魚','麺そば'].forEach((s,j)=>{
      const x=82*j+3;
      paint(c,x,3,72,204,j%3===0?'#b75145':'#933433');
      [...s].forEach((a,n)=>ink(c,a,x+36,33+45*n,44,'#f1c884'));
      paint(c,x+4,0,62,5,'#eac27f');
    });
    glaze(c,w,h,rand,.63);
  }),null,0,{alphaTest:.42});
  const pottery=canvas(512,80,(c,w,h)=>{
    paint(c,0,0,w,h,'#f2e4bd');
    for(let j=0;j<32;j++){
      const x=j*16;
      paint(c,x,14,14,53,j%2?'#b3392e':'#296482');
      paint(c,x+3,19,8,39,j%2?'#38846d':'#f2cb7c');
      paint(c,x+5,28,4,20,j%2?'#f2cb7c':'#a44942');
    }
    paint(c,0,7,512,4,'#b9322f');paint(c,0,68,512,5,'#963f3c');
  });
  const dishes=surface(pottery,pottery,.34),bowl=new T.CylinderGeometry(1,.52,1,14,1,true);
  const foodTex=canvas(128,128,(c,w,h)=>{
    paint(c,0,0,w,h,'#fff6da');glaze(c,w,h,rand,1.62);
    for(let j=0;j<55;j++)paint(c,rand()*128,rand()*128,4,2,j%2?'#712d1e56':'#fffede6e');
  });
  const feast=surface(foodTex,foodTex,.48);
  feast.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance*=vColor.rgb;');
  };
  const aoTex=canvas(128,128,c=>{
    const a=c.createRadialGradient(64,64,5,64,64,64);
    a.addColorStop(0,'#1c0e1f9f');a.addColorStop(.68,'#2f212452');a.addColorStop(1,'#20132300');
    paint(c,0,0,128,128,a);
  });
  const ao=new T.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false});
  const sides=Object.fromEntries(['茶','正','魚','肉'].map(s=>[s,surface(canvas(384,320,(c,w,h)=>{
    paint(c,0,0,w,h,'#efdebd');ink(c,s,192,180,252,'#6b6547');glaze(c,w,h,rand,1.9);
  }))]));
  const fronts={};
  function wall(type){
    if(!fronts[type]){
      const tex=canvas(640,512,(c,w,h)=>facade(c,w,h,rand,type));
      const gl=canvas(320,256,(c,w,h)=>nightGlass(c,w,h,rand,type));
      fronts[type]=surface(tex,gl,.72);
    }
    return fronts[type];
  }
  const boxGeo=new T.BoxGeometry(),sphereGeo=new T.SphereGeometry(1,8,5),smallGeo=new T.SphereGeometry(1,6,4);
  const lampGeo=new T.SphereGeometry(1,12,7),cylGeo=new T.CylinderGeometry(1,1,1,9),wireGeo=new T.CylinderGeometry(1,1,1,5,1,true),planeGeo=new T.PlaneGeometry();
  const position=new T.Vector3(),sc=new T.Vector3(),normal=new T.Vector3(),matrix=new T.Matrix4(),local=new T.Matrix4(),nm=new T.Matrix3(),frame=new T.Matrix4(),q=new T.Quaternion(),rgb=new T.Color();
  function place(g,x,y,z,sx,sy,sz,clr,m=mat,rx=0,ry=0,rz=0,rot=null){
    if(!arrays.has(m))arrays.set(m,{p:[],u:[],c:[],n:[],i:[]});
    const b=arrays.get(m),base=b.p.length/3,a=g.attributes,vert=a.position;
    if(!rot) q.setFromEuler(new T.Euler(rx,ry,rz));
    local.compose(position.set(x,y,z),rot||q,sc.set(sx,sy,sz));matrix.multiplyMatrices(frame,local);
    nm.getNormalMatrix(matrix);rgb.set(clr);
    for(let j=0;j<vert.count;j++){
      position.fromBufferAttribute(vert,j).applyMatrix4(matrix);
      normal.fromBufferAttribute(a.normal,j).applyMatrix3(nm).normalize();
      b.p.push(position.x,position.y,position.z);b.n.push(normal.x,normal.y,normal.z);
      b.u.push(a.uv.getX(j),a.uv.getY(j));b.c.push(rgb.r,rgb.g,rgb.b);
    }
    const idx=g.index;
    if(idx)for(let j=0;j<idx.count;j++)b.i.push(base+idx.getX(j));
    else for(let j=0;j<vert.count;j++)b.i.push(base+j);
  }
  const box=(x,y,z,w,h,d,c,m,rx,ry,rz)=>place(boxGeo,x,y,z,w,h,d,c,m,rx,ry,rz);
  const panel=(x,y,z,w,h,m,ry=0,rx=0,c=white)=>place(planeGeo,x,y,z,w,h,1,c,m,rx,ry);
  const ell=(x,y,z,w,h,d,c,m,g=smallGeo)=>place(g,x,y,z,w,h,d,c,m);
  const cylinder=(x,y,z,r,h,c,m)=>place(cylGeo,x,y,z,r,h,r,c,m);
  const yAxis=new T.Vector3(0,1,0),direction=new T.Vector3(),rot=new T.Quaternion();
  function line(x,y,z,a,b,c,r,color){
    direction.set(a-x,b-y,c-z);
    const d=direction.length();
    if(d<.0001)return;
    rot.setFromUnitVectors(yAxis,direction.normalize());
    place(wireGeo,(x+a)/2,(y+b)/2,(z+c)/2,r,d,r,color,mat,0,0,0,rot);
  }
  function custom(verts,idx,uv,x,y,z,color,m){
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(idx);geom.computeVertexNormals();
    place(geom,x,y,z,1,1,1,color,m);geom.dispose();
  }
  function star(x,y,z,r){
    const verts=[0,0,.08],idx=[],uv=[0,0];
    for(let i=0;i<10;i++){
      const angle=i*PI/5,rr=r*(i%2?.46:1);
      verts.push(sin(angle)*rr,cos(angle)*rr,0);uv.push(0,0);idx.push(0,(i+1)%10+1,i+1);
    }custom(verts,idx,uv,x,y,z,gold,mat);
  }
  const signs={};
  function sign(x,y,z,w,h,txt,bg,fg,side=0,v=false){
    const id=txt+bg;
    if(!signs[id]){
      const t=canvas(v?144:512,v?512:160,(c,a,b)=>{
        paint(c,0,0,a,b,bg);c.strokeStyle=fg;c.lineWidth=5;c.strokeRect(8,8,a-16,b-16);
        if(v)Array.from(txt).forEach((s,j)=>ink(c,s,a/2,b*(j+.52)/txt.length,Math.min(a*.73,b/txt.length*.86),fg));
        else ink(c,txt,a/2,b*.55,Math.min(121,a*.88/txt.length),fg);
        glaze(c,a,b,rand,.7);
      });
      signs[id]=surface(t,t,.27);
    }
    box(x,y,z,w,h,.085,'#684337',mat,0,side);
    panel(x+.048*sin(side),y,z+.048*cos(side),w*.976,h*.969,signs[id],side);
    if(side)panel(x-.048*sin(side),y,z-.048*cos(side),w*.976,h*.969,signs[id],side+PI);
  }
  function lantern(x,y,z,r,k){
    ell(x,y,z,r,r*1.04,r,white,lanternM[k],lampGeo);
    for(const d of [-1,1])cylinder(x,y+d*r,z,r*.39,r*.22,'#422e2a');
    panel(x,y,z+r*.97,r*5.2,r*5.2,halo);
  }
  function marquee(comet){
    const fascia=canvas(384,224,(c,w,h)=>{
      const outline='M5 219Q4 10 192 7Q379 10 379 219Z';
      path(c,outline,comet?'#253e45':'#984836','#353833',9);
      path(c,'M23 201Q23 27 192 23Q360 27 361 201Z',comet?'#38667b':'#a94238','#dbaf5b',10);
      if(comet){
        path(c,'M194 34L213 71L265 39L249 85L318 91L261 115L325 158L245 146L250 196H122L131 154L59 158L120 115L62 91L139 90L118 54L173 76Z','#e9bd51','#564537',6);
        ink(c,'陽',192,138,91,'#794431');
      }else ink(c,'肉',192,126,116,'#4e3029','#cd8755');
      c.save();c.clip(new Path2D(outline));glaze(c,w,h,rand,.9);c.restore();
    });
    const badge=surface(fascia,fascia,.28,{alphaTest:.4});
    const w=comet?1.55:2.88,h=comet?.91:.88;
    const z=comet?1.51:.19,y=comet?2.86:3.48;
    panel(0,y+h*.5,z,w,h,badge);
    for(let j=0;j<12;j++){
      const a=PI*j/12,b=PI*(j+1)/12;
      const p=cos(a)*w*.5,q=cos(b)*w*.5,r=sin(a)*h,s=sin(b)*h;
      custom([p,r,0,q,s,0,q,s,-z,p,r,-z],[0,1,2,2,3,0],[0,1,1,1,1,0,0,0],0,y,z,j%3?'#ac6753':'#cc8362',plaster);
      line(p,y+r,z,q,y+s,z,.033,'#dbb575');
    }
  }
  function crimson(w) {
    // Small arched door and jewel panes on the narrow red frontage (008).
    const tex=canvas(600,340,(c,a,b)=>{
      paint(c,0,0,a,b,'#c66551');
      for(let j=0;j<2;j++)switchGlass(c,344+93*j,94,88,157,'diamond');
      path(c,'M113 340V162C113 81 240 77 240 162V340Z','#efab4b','#563c34',13);
      path(c,'M108 340V160C108 87 169 72 196 145L189 340Z','#65763d','#464333',6);
      c.beginPath();c.arc(149,164,17,0,tau);c.fillStyle='#f6d68c';c.fill();
      glaze(c,600,340,rand,1.2);
    });
    const emiss=canvas(300,170,(c,a,b)=>{
      paint(c,0,0,a,b,'#130906');paint(c,173,58,88,65,'#803e18');
      paint(c,96,77,18,91,'#ed8a39');
    });
    box(0,1.5,.16,w,3,.55,'#ad5049',plaster);
    panel(0,1.52,.45,w-.05,2.97,surface(tex,emiss,.62));
    for(let j=0;j<5;j++) {
      const a=j*tau/5;
      ell(-2.04+sin(a)*.246,1.13+cos(a)*.265,.465,.142,.176,.095,'#d55f47',mat,sphereGeo);
    }
    ell(-2.04,1.13,.519,.11,.11,.11,'#d88159');
    line(-2.04,.13,.46,-2.04,.93,.46,.045,'#7c6043');
    for(let j=0;j<2;j++)ell(-2.04+(j?1:-1)*.15,.498,.47,.146,.109,.041,'#60914a');
    ell(-1.086,.96,.50,.072,.075,.083,'#edb64b');
    for(const x of [-2.18,-.07,2.17]){
      box(x,2.13,.55,.057,.116,.268,ridge);
      cylinder(x,2.31,.71,.128,.28,white,lanternM[3]);
      cylinder(x,2.474,.71,.173,.052,ridge);
      cylinder(x,2.521,.71,.107,.05,ridge);
      panel(x,2.31,.87,2.2,2.2,halo);
    }
    panel(-.8,1.18,.56,1.5,3.1,haze);
  }
  function stand(w,k,special,i){
    if(k==='red')return crimson(w);
    const [col,trim]=shops[k],isTile=special||k==='meat'||k==='hall',shade='#42372d';
    const half=w*.5;
    box(0,.04,-.98,w,.12,3.46,'#977362',plaster);
    box(0,1.5,-2.6,w,3,.14,'#514031',plaster);
    box(0,2.92,-1.1,w,.13,3,shade);
    for(const d of [-1,1]){
      box(d*(half-.1),1.48,-1,.21,2.96,2.82,trim,plaster);
      box(d*(half-.13),1.47,.36,.24,2.91,.28,k==='comet'?'#406d58':trim,plaster);
      box(d*(half-.13),.17,.36,.32,.31,.36,'#b3aea0');
      if(special||k==='rose'){
        const ww=special?w*.165:w*.12,cx=d*(half-.16-ww/2);
        box(cx,1.38,.43,ww,2.65,.15,'#4a362c');
        panel(cx,1.52,.508,ww-.1,1.98,stain,d===1?PI:0);
      }
    }
    for(let j=0;j<2;j++){
      box(0,1.45+j*.69,-2.22,w-.16,.092,.48,'#795640');
      for(let a=0;a<9;a++){
        const x=(a-4)*w*.091,rad=.118+rand()*.052;
        if(rand()<.54)ell(x,1.62+j*.69,-2.27,rad,rad*1.5,rad,['#b5834f','#594737','#884838'][a%3]);
        else{
          cylinder(x,1.58+j*.69,-2.27,rad,.17,'#eee1c6');
          cylinder(x,1.67+j*.69,-2.27,rad*1.1,.019,'#9a9c93');
        }
      }
    }
    panel(-w*.176,2.195,-1.03,w*.39,.71,menu);
    line(-w*.4,2.581,-1.03,w*.4,2.581,-1.03,.031,ridge);
    if(special||k==='meat'||k==='rose'){
      for(let a=0;a<4;a++){
        const x=w*(.06+a*.077),y=1.82+(a%2)*.12,r=.184+a*.038;
        line(x,y,-1.02,x,2.59,-1.02,.023,'#775b36');
        ell(x,y,-1.02,r,r,.08,'#755339',mat,sphereGeo);
        ell(x,y,-.998,r*.95,r*.94,.09,'#382f29',mat,sphereGeo);
      }
    }
    if(special)panel(0,1.656,-.66,w-.72,2.13,spirits);
    // Tiled counters and the few dark stools in front of each stall.
    const cw=w-(special?1.68:.47);
    box(0,.515,-.1,cw,.9,.94,isTile?'#647f7d':'#775337',plaster);
    if(isTile)panel(0,.52,.374,cw,.84,tile);
    else for(let j=0;j<15;j++)box((j-7)*cw/15,.5,.376,.019,.79,.015,'#583c2b');
    box(0,.986,-.1,cw+.075,.116,1.05,isTile?'#bdad80':'#ad7552',plaster);
    box(0,.92,.415,cw+.044,.048,.07,'#543629');
    if(isTile){
      box(0,1.146,-.28,cw,.202,.619,'#997653',plaster);
      panel(0,1.141,.033,cw,.209,tile);
      box(0,1.266,-.28,cw+.04,.064,.662,'#e0c394',plaster);
    }
    const elevated=isTile?.254:0;
    panel(0,.107,.68,cw*1.42,1.26,ao,0,-PI/2);
    const seats=special?5:Math.max(3,Math.round(cw/1.07));
    for(let j=0;j<seats;j++){
      const x=((j+.5)/seats-.5)*cw;
      panel(x,.013,.94,.72,.83,ao,0,-PI/2);
      cylinder(x,.534,.79,.194,.052,'#755433');cylinder(x,.568,.79,.182,.035,'#b18854');
      for(let a=0;a<3;a++){
        let b=a*tau/3;
        line(x+cos(b)*.2,.07,.79+sin(b)*.2,x+cos(b)*.117,.52,.79+sin(b)*.117,.027,'#372e29');
        if(isTile){
          const k=b+tau/3;
          line(x+cos(b)*.169,.244,.79+sin(b)*.169,x+cos(k)*.169,.244,.79+sin(k)*.169,.014,'#665341');
        }
      }
      if(j%3===0){
        cylinder(x-.17,1.151,.14,.07,.22,'#82513b');
        for(let a=0;a<5;a++)line(x-.17+(a-2)*.015,1.24,.14,x-.17+(a-2)*.032,1.4+rand()*.04,.14,.009,'#eac181');
      }else{
        const count=special&&j===1?4:1;
        for(let k=0;k<count;k++)place(bowl,x+.13,1.065+k*.043,.208,.132,.05,.132,'#efe3c7');
        cylinder(x+.13,1.082+(count-1)*.043,.208,.119,.011,'#b8a29c');
        if(special&&j===2)line(x+.11,1.12,.17,x-.08,1.19,.19,.01,'#eee1c6');
      }
      if((k==='comet'&&j%3!==1)||(k==='hall'&&j%2===0))continue;
      if(special&&(j===0||j===2))continue;
      const plateX=special?(j===1?-.78:j===3?.718:1.73):x+.04;
      const offset=frame.clone();
      frame.elements[13]+=elevated;
      if(special){
        const zoom=j===3?1.47:j===4?.68:.83;
        frame.multiply(new T.Matrix4().makeTranslation((1-zoom)*plateX,0,(1-zoom)*-.24));
        frame.scale(new T.Vector3(zoom,1,zoom));
      }
      place(bowl,plateX,1.095,-.24,.375,.113,.375,white,dishes);
      cylinder(plateX,1.138,-.24,.374,.019,'#f8edca');
      cylinder(plateX,1.147,-.24,.316,.014,'#812b1f');
      panel(plateX,1.048,-.24,.891,.752,ao,0,-PI/2);
      if(special&&j===4){
        const roll=new T.CylinderGeometry(.17,.17,.36,14);
        place(roll,plateX,1.291,-.24,1,1,1,'#c25632',feast,0,.92,-PI*.5);
        for(let l=0;l<4;l++)place(roll,plateX-.114-.005*l,1.294,-.09+.007*l,.9-.2*l,.033,.9-.2*l,l%2?'#efac64':'#962d1f',feast,0,.92,-PI*.5);
        roll.dispose();
      }else if((i+j)%3===0&&!special) {
        ell(plateX,1.257,-.26,.266,.153,.185,'#d47a3c',feast,sphereGeo);
        ell(plateX-.16,1.24,-.135,.165,.097,.106,'#aa4b27',feast);
        line(plateX-.24,1.271,-.13,plateX-.36,1.335,-.13,.033,'#ffe5b2');
        ell(plateX-.363,1.34,-.13,.039,.047,.043,'#ffe5b2');
      } else {
        const cold=special?j===1:(i+j)%3===1;
        for(let a=0;a<7;a++){
          const angle=a*2.39,rr=a*.041;
          ell(plateX+cos(angle)*rr,1.297-a*.017,-.26+sin(angle)*rr,.105,.094,.101,cold?['#fff1b8','#eecf86','#f3deb5'][a%3]:['#a45330','#e58937','#c34222','#809743'][a%4],feast);
        }
      }
      for(let a=0;a<(special?(j===3?33:j===1?12:0):6);a++){
        const angle=a*2.39,rr=.09+rand()*.193;
        const x=plateX+cos(angle)*rr,z=-.244+sin(angle)*rr;
        box(x,1.395-rr*.72+rand()*.043,z,.075,.042,.047,['#538631','#d53a1c','#ef9b35','#a3bf4c'][a%4],feast,.3,angle,.6);
      }
      if(!special||j!==4)for(let a=0;a<3;a++)ell(plateX+a*.022,1.383-a*.008,-.224+a*.008,.019,.009,.014,'#ffde8b',feast);
      frame.copy(offset);
    }
    panel(0,1.73,.02,w,3.6,haze);
    if(k==='meat')for(const d of [-1,1]){
      cylinder(d*(half-.29),1.5,.51,.294,2.79,col,plaster);
      cylinder(d*(half-.29),.55,.51,.32,.97,'#64868b',tile);
      cylinder(d*(half-.29),2.63,.51,.346,.105,'#bd8b53');
    }
    if(k==='comet'||k==='white'||k==='tea'){
      const x=half-.34;
      for(let j=0;j<2;j++){
        const z=.94+j*.465,y=j?.21:.27;
        cylinder(x,y,z,.249,y*2,'#bb8051',plaster);
        for(const h of [.11,2*y-.06])cylinder(x,h,z,.257,.036,'#554840');
        cylinder(x,2*y,z,.207,.012,j?'#76452f':'#502f28');
        if(j)for(let a=0;a<8;a++)ell(x+sin(a*2.39)*.12,.449+a*.009,z+cos(a*2.39)*.13,.09,.078,.085,a%2?'#c85123':'#d88f35',feast);
        else for(let a=0;a<6;a++){
          const d=cos(a*2.1),s=sin(a*2.1);
          line(x+d*.14,.53,z+s*.13,x+d*.16,.95+rand()*.23,z+s*.18,.04,'#c7ad56');
        }
      }
      panel(x,.012,1.19,1.14,1.71,ao,0,-PI/2);
    }
  }
  function building(side,z,w,k,j){
    frame.makeRotationY(-side*PI*.5); frame.setPosition(side*5.6,0,z);
    const [col,trim,roofCol,label,h]=shops[k],special=side===1&&k==='blue',half=w/2;
    const bottom=2.91,rise=h-bottom;
    stand(w,k,special,j);
    const fixed=(k==='rose'||k==='blue');
    function top(p){
      const a=abs(p);
      if(k==='meat')return h-1.18*(1-Math.exp(-(p**4)*10));
      if(k==='comet')return h-(a<.62?.43*a*a:1.17+.41*(a-.62));
      if(k==='hall')return h-(a<.47?1.05*a*a:1.36+.83*(a-.47));
      if(fixed)return h;
      return h-1.42*a;
    }
    const eaves=top(1)-.055;
    box(0,(bottom+eaves)/2,-3.06,w-.05,eaves-bottom,5.94,col,plaster);
    box(0,(bottom+eaves)/2,-.062,w-.01,eaves-bottom,.109,trim);
    // Front parapet with per-shop molded crown and stepped outline.
    let verts=[],uv=[],idx=[];
    const cut=[-1,-.89,-.79,-.68,-.62,-.618,-.56,-.48,-.47,-.468,-.38,-.28,-.2,-.1,0,.1,.2,.28,.38,.468,.47,.48,.56,.618,.62,.68,.79,.89,1];
    for(let a=0;a<cut.length;a++){
      const s=cut[a],x=s*half,y=top(s);
      verts.push(x,bottom,0,x,y,0);uv.push((s+1)/2,0,(s+1)/2,(y-bottom)/rise);
      if(a){
        const prev=cut[a-1],px=prev*half,py=top(prev),v=2*a;
        idx.push(v-2,v,v+1,v-2,v+1,v-1);
        line(px,py,.025,x,y,.025,.081,trim);
        line(px,py+.05,.043,x,y+.05,.043,.04,'#ffe6a7');
      }
    }
    custom(verts,idx,uv,0,0,.004,white,wall(k));
    for(const d of [-1,1]){
      box(d*(half-.048),(bottom+eaves)/2,.034,.095,eaves-bottom,.09,trim);
      if(k==='comet'){
        for(const [a,b,s]of [[.39,4.15,.21],[.28,6.89,.28],[.36,5.28,.14]])star(d*half*2*a,b,.065,s);
        cylinder(d*(half-.08),eaves+.16,.015,.061,.32,trim);
        ell(d*(half-.08),eaves+.35,.03,.163,.155,.151,col,mat,sphereGeo);
      }
      if(k==='hall'){
        const xx=d*.238*w;
        box(xx,1.51,.295,.13,3.0,.19,col);
        box(xx,.25,.315,.2,.48,.214,'#918a76');
      }
    }
    if(k==='comet'){
      star(.735,h-.85,.113,.41);star(-2.28,4.21,.1,.3);
      for(let d of [-1,1]){
        for(let i=0;i<5;i++){
          const x=(.66+i*.078)*half*d,y=top(x/half);
          cylinder(x,y+.21,.018,.048,.445,trim);
          ell(x,y+.33,.023,.073,.097,.068,col);
          if(i<4)line(x,y+.43,.02,x+.078*half*d,y+.4,.02,.052,col);
        }
        box(d*w*.188,4.713,.043,.072,1.408,.08,'#cebd99');
      }
      box(0,3.54,.09,w*.413,.12,.215,'#dec28d');
    }
    if(k==='meat'){
      for(let d of [-1,1])for(let a of [.215,.013]){
        const x=d<0?-w*a-.275:-w*a+.383;
        box(x,4.463,.025,.046,1.91,.083,'#986942');
      }
      for(let i=0;i<2;i++)box(-1.073+i*1.013,3.55,.11,.89,.129,.25,'#bb9064');
    }
    const rcol=(k==='meat'||k==='tea')?'#a04f37':(k==='red'||k==='rose')?'#53897b':'#5a656d';
    for(const p of [-1,1]){
      const angle=.39;
      box(0,eaves+.28,-3.23+p*1.49,w+.2,.126,3.36,'#5e4840',mat,p*angle);
      panel(0,eaves+.36,-3.23+p*1.49,w+.23,3.4,roof,0,p*angle-PI/2,rcol);
    }
    line(-half-.2,eaves+1.02,-3.23,half+.2,eaves+1.02,-3.23,.11,rcol);
    // Eave and sign fascia. The meat shop has a curved red projecting canopy.
    const awning=k==='meat'||k==='red',angle=awning?.46:.31;
    if(k!=='hall'){
    box(0,3.12,.65,w+.12,.116,1.65,trim,mat,angle);
    panel(0,3.2,.65,w+.125,1.67,roof,0,angle-PI/2,awning?'#d77c52':k==='comet'?'#a6aeb4':rcol);
    for(let a=0;a<21;a++){
      const x=(a-10)*(w-.078)/20;
      const t=awning?'#d08259':k==='comet'?'#89939a':rcol;
      const b=3.198+sin(angle)*.805,e=3.198-sin(angle)*.805;
      const z0=.65-cos(angle)*.805,z1=.65+cos(angle)*.805;
      line(x,b,z0,x,e,z1,.049,t);
      for(let j=1;j<=5;j++){
        const y=b+(e-b)*j*.2,z=z0+(z1-z0)*j*.2;
        line(x,y+.007,z,x,y-.009,z+.034,.056,t);
      }
      ell(x,e,z1+.025,.054,.049,.031,t);
    }
    box(0,2.74,1.415,w+.105,.245,.135,trim);
    box(0,2.747,1.5,w+.08,.094,.015,k==='comet'?'#e0ae54':'#cb9565');
    box(0,2.618,1.47,w+.11,.046,.061,dark);
    }else{
      for(let i=-1;i<=1;i++){
        const x=2.54*i;
        for(let s of [-1,1])box(x+s*1.27,1.45,.28,.12,2.9,.13,'#ab8354');
        box(x,2.9,.24,2.42,.102,.14,'#8a634a');
        for(let d of [-1,1])line(x+.98*d,2.87,.22,x+1.27*d,2.58,.22,.086,'#b69a68');
      }
    }
    const lampCount=k==='red'||k==='hall'?0:special?9:Math.max(4,Math.floor(w*1.35));
    for(let a=0;a<lampCount;a++){
      const x=(a-(lampCount-1)/2)*(w-.5)/lampCount;
      const r=special?.198:(k==='comet'?.116:.147),y=special?2.397:2.497-r;
      line(x,2.68,1.217,x,y+r,1.217,.012,ridge);lantern(x,y,1.217,r,special?a%3:3);
      if(special&&a<lampCount-1){
        const dx=(w-.5)/lampCount;
        line(x,2.646,1.54,x+dx*.54,2.591,1.542,.01,'#302429');
        line(x+dx*.54,2.591,1.542,x+dx,2.646,1.54,.01,'#302429');
      }
    }
    if(k==='comet'||k==='meat'){
      marquee(k==='comet');
      if(k==='comet')for(let d of [-1,1]){
        star(.337*d,2.738,1.55,.161);
        line(d*.53,2.744,1.528,d*1.04,2.744,1.525,.018,gold);
      }
    }
    else if(k!=='hall'&&!special)sign(0,2.79,1.51,1.86,.46,k==='tea'?'御 茶':k==='rose'?'お で い':k==='white'?'烏 魚':'め め',k==='rose'?'#903c39':'#234645','#ffdc89');
    if((j%2===0&&k!=='hall')||k==='meat'){
      const x=.44*w;
      box(x,5.39,.755,.089,.095,1.59,'#483e32');
      sign(x,4.53,1.12,.62,1.67,k==='meat'?'肉':k==='blue'?'烏魚子':k==='tea'?'御茶':'生あります','#d8af6b','#5a3024',PI/2,true);
    }
    // The two exposed row ends have tiled gables and the hand-painted wall characters in 049.
    if(j===0||j===5){
      const d=j===0?side:-side;
      const l=half+.013;
      box(d*(l-.055),eaves*.5,-3,.12,eaves,6,trim);
      panel(d*(l+.012),eaves*.51,-3,eaves*1.03,eaves*.95,sides[j===0?(side===1?'茶':'正'):(side===1?'魚':'肉')],d*PI/2);
      for(const p of [1,-1])line(d*(l+.021),eaves-.17,-3+p*3.02,d*(l+.021),eaves+1.,-3,.09,'#fff0cc');
      custom([0,eaves-.38,-6,0,eaves-.38,0,0,eaves+1.0,-3],[0,1,2],[0,0,1,0,.5,1],d*l,0,0,col,plaster);
    }
  }
  const L=[['hall',8],['rose',5.2],['meat',5.1],['comet',6.6],['blue',5.9],['tea',5.2]];
  const R=[['tea',5.55],['red',5.2],['blue',6.4],['white',5.35],['rose',5.8],['comet',7.7]];
  for(const [side,list] of [[-1,L],[1,R]]){
    let z=6;
    list.forEach(([k,w],j)=>{building(side,z+.5*w,w,k,j);z+=w;});
  }
  frame.identity();
  for(const [z,delta,n] of [[15.1,.8,13],[23.9,-1.8,14],[34,.72,13],[40.1,.2,12]]){
    let prev;
    const point=p=>[p*5.6,5.74+.85*p*p,z+p*delta];
    for(let j=0;j<=n+1;j++){
      const p=2*j/(n+1)-1;
      const v=point(p);
      if(prev)line(...prev,...v,.022,'#42392c');
      if(j!==0&&j!==n+1)lantern(v[0],v[1]-.228,v[2],.194,z===15.1||z===34?3:4);
      prev=v;
    }
  }
  // Opaque surfaces are packed by material. No per-plate, per-window or per-lantern draw calls.
  for(const [m,b] of arrays) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));
    g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.setIndex(b.i);
    g.computeBoundingSphere();
    const mesh=new T.Mesh(g,m);
    mesh.castShadow=!m.transparent;mesh.receiveShadow=!m.transparent;
    mesh.name=m.transparent?'市場・灯火':'市場・建築';
    root.add(mesh);
  }
  arrays.clear();
  for(const g of [boxGeo,sphereGeo,smallGeo,lampGeo,cylGeo,wireGeo,planeGeo,bowl])g.dispose();
  let prevNight=-1;
  function update(t,night){
    if(night===prevNight)return;
    prevNight=night;
    for(const [m,s] of lamps)m.emissiveIntensity=s*night;
    for(const [m,s] of glow){m.opacity=s*night;m.visible=m.opacity>.01;}
  }
  update(0,0);
  return {root,update};
}


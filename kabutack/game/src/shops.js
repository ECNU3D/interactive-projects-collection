// A pair of shōtengai blocks. Each shop has a street sign, its own shopfront,
// windows, upper storeys and sun shades. Units in metres, local +Z faces the road.
import * as T from 'three';

const PI = Math.PI, ivory='#fff8dc', dark='#303f57', iron='#3d535e';
const stores = [
  // shop sign, projecting sign, name, icon, marketing copy, wall, trim, fabric, sign, letters
  ['麦香面包','面包屋','KOMUGI', 'bread','每日鲜烤','#ffdf9b','#a44c2c','#ed4933','#f54430',ivory],
  ['青空果铺','青果','AOZORA', 'orange','时令鲜果','#f9c684','#8b4837','#ef7b21','#388352',ivory],
  ['海风唱片','唱片','UMIKAZE', 'record','新品到店','#8ed0db','#284b64','#7db8bc','#155697','#ffe373'],
  ['一番拉面','拉面','ICHIBAN','noodle','招牌豚骨','#ecbc89','#773325','#d42d28','#fcda8c','#b22025'],
  ['樱町食堂','食堂','SAKURAMACHI','noodle','今日定食','#faead9','#5c473d','#274781','#cc323d',ivory],
  ['星野洗衣','洗衣店','HOSHINO','star','当日可取','#bad5c3','#405e75','#6eb7ca','#2862a1',ivory],
  ['夏日冰室','冰果','NATSU','ice','手作刨冰','#b8e6d7','#12637b','#10bcba','#108eab',ivory],
  ['流星玩具','玩具','RYUSEI','star','限定发售','#ffd981','#34737b','#248fce','#2967c4','#fff078'],
  ['小森花店','生花','KOMORI','flower','夏季花束','#edbea4','#526d50','#66a245','#689c50',ivory],
  ['光影写真','写真馆','HIKARI','photo','彩色冲印','#ffefd7','#693d3d','#db5d52','#ce3d28',ivory],
  ['风铃书屋','书店','FURIN','book','夏日特刊','#f3d7a5','#62413b','#eca533','#206d72',ivory],
  ['火花游戏厅','游戏厅','SPARK','star','挑战高分','#a8ccde','#354666','#cd4362','#e62a56','#fff38b']
];
function random(seed) {
  let a=(seed+111)|0;
  return () => ((a=(Math.imul(a,1664525)+1013904223)|0)>>>0)/4294967296;
}

// All lettering, shop illustrations and window reflections share one local atlas.
let atlas, ink, sheets;
function initMaterials(){
  if (atlas) return;
  const paper=document.createElement('canvas');
  paper.width=paper.height=2048;
  const c=paper.getContext('2d');
  const rect=(x,y,w,h,color)=>{ c.fillStyle=color; c.fillRect(x,y,w,h); };
  function circle(x,y,r,color){
    c.beginPath(); c.arc(x,y,r,0,PI*2); c.fillStyle=color;c.fill();
  }
  function poly(p,color){
    c.beginPath(); p.forEach(([x,y])=>c.lineTo(x,y)); c.closePath();c.fillStyle=color;c.fill();
  }
  function stroke(p,col,width) {
    c.beginPath(); p.forEach(([x,y])=>c.lineTo(x,y));
    c.strokeStyle=col;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke();
  }
  function text(x,y,font,color,label,max){
    c.textAlign='center';c.textBaseline='middle';c.font='900 '+font+'px "Microsoft YaHei", "PingFang SC", Arial, sans-serif';
    c.fillStyle=color;c.fillText(label,x,y,max);
  }
  function badge(icon,x,y,r,bg){
    c.save();c.translate(x,y);c.scale(r/50,r/50);
    circle(0,0,49,bg);
    if(icon==='star'){
      const p=[];
      for(let i=0;i<10;i++){const a=PI*i/5-PI*.47;p.push([Math.cos(a)*(i%2?19:42),Math.sin(a)*(i%2?19:42)]);}
      poly(p,'#e94929');c.scale(.84,.84);poly(p,'#ffca22');
      circle(-7,0,3.5,dark);circle(7,0,3.5,dark);
    }else if(icon==='bread'){
      c.rotate(-.32);c.fillStyle='#c76524';c.beginPath();c.ellipse(0,2,40,25,0,0,PI*2);c.fill();
      c.fillStyle='#f6a428';c.beginPath();c.ellipse(0,-2,38,23,0,0,PI*2);c.fill();
      for (let i=-1;i<=1;i++) stroke([[i*16-4,-18+3*Math.abs(i)],[i*16+2,-11],[i*16+5,-4]],'#fff7c1',5);
    }else if(icon==='ice'){
      poly([[-21,0],[21,0],[0,41]],'#eb9433');
      stroke([[-18,1],[9,16]],'#ffdb8d',3);
      stroke([[16,1],[-9,16]],'#ffdb8d',3);
      circle(-11,-10,15,'#16b7c9');circle(9,-10,16,'#f17f82');circle(0,-23,14,'#ffd048');
      circle(5,-36,5,'#dd3426');
    }else if(icon==='noodle'){
      c.fillStyle='#df4126';c.beginPath();c.arc(0,2,35,0,PI);c.fill();
      rect(-15,29,30,7,'#df4126');rect(-33,6,66,4,ivory);
      for(let i=-1;i<=1;i++) stroke([[12*i,-5],[12*i-3,-14],[12*i+1,-24],[12*i-1,-32]],'#db7f2e',4);
    }else if(icon==='orange'){
      circle(0,5,31,'#ff8624');
      poly([[-3,-21],[7,-34],[27,-38],[22,-26],[10,-21]],'#509846');
      circle(-12,-8,5,ivory);
    }else if(icon==='flower'){
      for(let a=0;a<6;a++)circle(Math.cos(a*PI/3)*22,Math.sin(a*PI/3)*22,15,'#fa6d83');circle(0,0,16,'#ffc41d');
    }else if(icon==='book'){
      for(const s of [-1,1])poly([[s,24],[s*33,15],[s*33,-23],[s*22,-23],[s*5,-17],[s,-11]],'#276688');
    }else if(icon==='photo'){
      rect(-35,-19,70,43,'#355376');rect(-14,-27,28,9,'#355376');circle(0,2,16,ivory);circle(0,2,12,dark);circle(24,-11,4,'#ef4e21');
    }else{
      circle(0,0,38,dark);circle(0,0,17,'#fd6131');circle(0,0,6,'#ffda68');
    }
    c.restore();
  }
  sheets={};
  function panel(id,x,y,w,h,draw){
    sheets[id]=[x+2,y+2,w-4,h-4];
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();draw();c.restore();
  }
  stores.forEach(([name,blade,brand,icon,ad,wall,trim,awning,bg,fg],i)=>{
    panel('name'+i,i%3*512,Math.floor(i/3)*120,512,120,()=>{
      rect(0,0,512,120,bg);
      rect(9,8,494,2,fg+'91');rect(9,110,494,2,fg+'91');
      c.save();c.translate(63,60);c.scale(.62,1);badge(icon,0,0,44,ivory);c.restore();
      const n=name.length;
      for(let j=0;j<n;j++)text(116+(j+.5)*382/n,52,68,fg,name[j],48);
      text(307,94,17,fg,[...brand].join(' '),260);
      rect(133,93,63,2,fg);rect(417,93,63,2,fg);
    });
    panel('blade'+i,i*128,480,128,384,()=>{
      rect(0,0,128,384,bg);
      c.strokeStyle=fg;c.lineWidth=4;c.strokeRect(8,9,112,366);
      badge(icon,64,67,44,ivory);
      for(let j=0;j<blade.length;j++)text(64,115+(j+.5)*253/blade.length,78,fg,blade[j],91);
    });
    panel('poster'+i,i*128,864,128,256,()=>{
      rect(0,0,128,256,ivory);
      rect(6,6,116,244,bg);rect(6,6,116,4,fg);
      for(let a=0;a<6;a++)poly([[64,93],[64+140*Math.cos(a*PI/3),93+140*Math.sin(a*PI/3)],[64+140*Math.cos(a*PI/3+.41),93+140*Math.sin(a*PI/3+.41)]],'#ffffff26');
      text(64,39,18,fg,brand,93);badge(icon,64,104,46,ivory);
      text(64,181,25,fg,ad,103);
      rect(24,201,80,2,fg);text(64,224,15,fg,'OPEN   9–18',100);
    });
  });
  for(let i=0;i<8;i++){
    const rng=random(i);
    panel('glass'+i,i%4*384,1120+Math.floor(i/4)*448,384,448,()=>{
      const g=c.createLinearGradient(0,0,50,448);
      const shop=i<4;
      g.addColorStop(0,shop?'#1c3045':'#477996');g.addColorStop(.67,shop?'#346074':'#90bcc3');g.addColorStop(1,shop?'#1f4659':'#b3dade');
      rect(0,0,384,448,g);
      if(shop){
        for(let j=0;j<2;j++){
          rect(46+j*185,30,128,8,'#fdf6b6');rect(50+j*185,38,121,9,'#ffdc7655');
        }
        for(let row=0;row<3;row++){
          const y=255+77*row;
          for(let x=6;x<362;){
            const w=12+rng()*38,h=17+rng()*36;
            const color=['#e79438','#93b795','#bec88e','#be6658','#fbd69c','#958582','#ffa13e'][(rng()*7)|0];
            if(i===1){
              circle(x+w/2,y-12,w*.5,color);
            }else{
              rect(x,y-h,w,h,color);rect(x+2,y-h+6,w-4,7,'#fcfbe9b3');
              rect(x+w*.77,y-h,w*.23,h,'#21394a33');
            }
            x+=w+3;
          }
          rect(0,y-1,384,9,'#e6b889');rect(0,y+8,384,8,'#122c4599');
        }
      }else if(i===4||i===6){
        for(const s of [-1,1]){
          c.save();if(s===-1){c.translate(384,0);c.scale(-1,1);}
          poly([[0,0],[144,0],[60,258],[98,448],[0,448]],'#f8eee1cc');
          for(let j=0;j<4;j++)stroke([[j*32,0],[j*12,258],[j*20,448]],'#acc1c38a',14);
          c.restore();
        }
      }else if(i===7){
        for(let j=0;j<13;j++)rect(0,j*21,384,17,'#e6f6e995');
      }
      const fade=c.createLinearGradient(0,0,0,448);
      fade.addColorStop(0,shop?'#668eb875':'#22538229');fade.addColorStop(.6,'#bcf3fe22');fade.addColorStop(1,shop?'#16425daf':'#1659824f');
      rect(0,0,384,448,fade);
      for(let j=0;j<2;j++){
        const x=290+j*89-96*(i%2);
        poly([[x,0],[x+(j?24:73),0],[x-248+(j?24:73),448],[x-248,448]],'#d0edff25');
      }
      rect(0,0,384,13,'#00254260');rect(0,0,10,448,'#00254234');
    });
  }
  panel('air',1536,0,512,352,()=>{
    rect(0,0,512,352,'#e2dfcc');rect(353,26,3,307,'#a0a197');
    rect(383,37,90,28,'#61829c');rect(385,78,66,8,'#96aba7');
    circle(175,176,148,'#687983');
    for(let a=0;a<7;a++){
      c.save();c.translate(175,176);c.rotate(PI*a*2/7);
      poly([[0,0],[0,-132],[64,-120],[68,-88],[19,0]],'#3a4c62');c.restore();
    }
    for(let r=21;r<149;r+=12){c.beginPath();c.arc(175,176,r,0,2*PI);c.strokeStyle='#c4c3b9';c.lineWidth=5;c.stroke();}
    for(let a=0;a<12;a++)stroke([[175,176],[175+144*Math.cos(a*PI/6),176+144*Math.sin(a*PI/6)]],'#bdbbb2',6);
    circle(175,176,27,'#d2d0c4');
    for(let j=0;j<7;j++)rect(384,215+12*j,90,6,'#778b90');
  });
  panel('brick',1536,352,512,512,()=>{
    rect(0,0,512,512,'#cdb8a6');const rng=random(3);
    for(let j=0;j<14;j++)for(let i=-1;i<6;i++)rect((i+(j%2)*.5)*86,j*37,83,34,['#c37554','#c4714c','#b0654a','#c48260'][(rng()*4)|0]);
  });
  panel('menu',1536,864,256,384,()=>{
    rect(0,0,256,384,'#205752');text(128,52,37,ivory,'M E N U',215);rect(30,85,196,3,ivory);
    for(let i=0;i<4;i++){
      badge(['bread','orange','ice','noodle'][i],60,131+i*65,25,'#ffedb2');
      rect(103,119+i*65,106,5,ivory);rect(103,136+i*65,66,4,'#c3d6b2');
    }
  });
  panel('iceBanner',1792,864,256,384,()=>{
    rect(0,0,256,384,ivory);
    rect(0,0,256,31,'#2375aa');
    for(let j=0;j<3;j++)circle(41+j*84,15,6,ivory);
    text(128,155,202,'#ee4334','\u51b0',210);
    for(let j=0;j<6;j++){
      for(let k=0;k<4;k++){
        circle(j*56-14,298+k*9,37,k%2?'#2375aa':ivory);
      }
    }
    rect(0,324,256,60,'#2375aa');
    text(128,351,27,ivory,'N A T S U',176);
  });
  // Solid colours sample white, so each entire house is one mesh.
  rect(1536,1248,512,800,'#ffffff');
  atlas=new T.CanvasTexture(paper);
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  ink=new T.MeshLambertMaterial({vertexColors:true,map:atlas});
}

const cube=new T.BoxGeometry(), panel=new T.PlaneGeometry();
const pot=new T.CylinderGeometry(1,.73,1,9), ball=new T.IcosahedronGeometry(1,0);
const colors=new Map();
const rot=new T.Euler(), q=new T.Quaternion(), m=new T.Matrix4(), normal=new T.Matrix3(), v=new T.Vector3();
function buffer(){return {position:[],normal:[],uv:[],color:[],index:[]};}
function batch(){
  initMaterials();
  const b=buffer();
  function add(g,col,x,y,z,w,h,d,rx=0,ry=0,rz=0,id=null){
    if(!colors.has(col)) colors.set(col,new T.Color(col));
    const color=colors.get(col);
    q.setFromEuler(rot.set(rx,ry,rz,'YXZ'));
    m.makeRotationFromQuaternion(q);normal.setFromMatrix4(m);
    const off=b.position.length/3, attrs=g.attributes;
    for(let j=0;j<attrs.position.count;j++){
      v.fromBufferAttribute(attrs.position,j);v.set(v.x*w,v.y*h,v.z*d).applyMatrix3(normal);
      b.position.push(v.x+x,v.y+y,v.z+z);
      v.fromBufferAttribute(attrs.normal,j);
      if(g!==cube&&g!==panel)v.set(v.x/w,v.y/h,v.z/d).normalize();
      v.applyMatrix3(normal);b.normal.push(v.x,v.y,v.z);
      const shade=.948+.052*v.y;
      b.color.push(color.r*shade,color.g*shade,color.b*shade);
      if(id){
        const [X,Y,W,H]=sheets[id];
        b.uv.push((X+attrs.uv.getX(j)*W)/2048,1-(Y+(1-attrs.uv.getY(j))*H)/2048);
      }else b.uv.push(.875,.1875);
    }
    if(g.index){for(let i=0;i<g.index.count;i++)b.index.push(off+g.index.getX(i));}
    else for(let i=0;i<attrs.position.count;i++)b.index.push(off+i);
  }
  const box=(x,y,z,w,h,d,color,rx,ry,rz)=>add(cube,color,x,y,z,w,h,d,rx,ry,rz);
  const image=(id,x,y,z,w,h,ry=0,rx=0,col='#ffffff')=>add(panel,col,x,y,z,w,h,1,rx,ry,0,id);
  function plant(x,y,z,r,flower=false){
    add(pot,'#b46141',x,y+r*.64,z,r,1.28*r,r);
    box(x,y+r*1.28,z,2*r,.045,1.82*r,'#dd8952');
    for(let j=0;j<5;j++){
      const a=j*PI*.4;
      const px=x+Math.cos(a)*r*.68,pz=z+Math.sin(a)*r*.68,py=y+r*(2+j%3*.14);
      add(ball,['#58a24d','#477f4a','#8bc948'][j%3],px,py,pz,r*.77,r*1.27,r*.7,Math.sin(a)*.6,0,-Math.cos(a)*.6);
      if(flower)add(ball,j%2?'#ff5863':'#ffde48',px,py+r,pz,r*.49,r*.49,r*.49);
    }
  }
  function finish(scene,x,z,yaw,name){
    const group=new T.Group();
    group.position.set(x,0,z);group.rotation.y=yaw;group.name=name;
    const g=new T.BufferGeometry();
    for(const key of ['position','normal','color','uv'])
      g.setAttribute(key,new T.Float32BufferAttribute(b[key],key==='uv'?2:3));
    g.setIndex(b.index);g.computeBoundingSphere();
    const mesh=new T.Mesh(g,ink);
    mesh.castShadow=true;mesh.receiveShadow=true;
    group.add(mesh);
    scene.add(group);return group;
  }
  return {box,image,add,plant,finish};
}

function windowUnit(b,x,y,z,w,h,index,wall,side=0){
  const {box,image}=b;
  const block=(a,v,d,s,t,f,col)=>side?box(x+side*d,y+v,z+a,f,t,s,col):box(x+a,y+v,z+d,s,t,f,col);
  block(0,0,.035,w+.17,h+.18,.093,wall);
  block(0,0,.082,w+.052,h+.055,.063,dark);
  image('glass'+index,x+side*.118,y,z+(side?0:.118),w,h,side*PI/2);
  for(const i of [-1,1]) block(w*.49*i,0,.132,.067,h+.03,.066,ivory);
  block(.001,0,.137,.063,h,.072,'#f0e9cd');
  block(0,-h*.5-.036,.138,w+.26,.12,.27,wall);
  block(0,h*.5+.086,.135,w+.30,.10,.34,wall);
  if(index%2) block(0,h*.21,.149,w,.05,.057,'#edeede');
}
function railing({box},x,y,z,w,color,h=.82){
  for(const v of [.08,h])box(x,y+v,z,w,.052,.061,color);
  const n=Math.ceil(w/.225);
  for(let i=0;i<=n;i++)box(x-w*.5+i*w/n,y+h*.5,z,.034,h,.034,color);
}
function ac({box,image},x,y,z) {
  box(x,y,z+.2,.95,.65,.37,'#d4cebf');
  image('air',x,y,z+.39,.945,.65);
  for(const i of [-1,1]) box(x+i*.35,y-.34,z+.24,.065,.09,.51,iron);
  box(x+.54,y-.24,z+.11,.1,.62,.13,'#e5dec7');
}

function roof({box},w,d,h,sloped,color){
  if(sloped){
    const pitch=.295, half=d*.5+.44;
    for(const s of [-1,1]){
      box(0,h+half*.15,-d/2+half*.5*s,w+.2,.165,half*1.05,color,pitch*s);
      box(0,h+.002,-d/2+s*half,w+.23,.17,.12,dark);
      for(let i=1;i<9;i++)box(0,h+.10+half*.30*(1-i/9),-d/2+i*half/9*s,w+.214,.057,.089,dark,pitch*s);
    }
    box(0,h+half*.30+.08,-d/2,w+.22,.22,.22,color);
    for(let i=0;i<6;i++)box(0,h+.11+i*half*.05,-d/2,w-.06,half*.051,(6-i)*d/6-.17,'#c3b6a2');
  }else{
    box(0,h,-d*.5,w+.045,.19,d+.56,color);
    box(0,h+.085,-d*.5,w+.075,.092,d+.43,'#eee5cd');
    box(-w*.25,h+.62,-d*.60,w*.4,1.12,2.50,'#ded5bb');
    box(-w*.25,h+1.18,-d*.60,w*.4+.16,.11,2.74,color);
    railing({box},0,h+.13,-.09,w-.28,iron,.73);
    for(const s of [-1,1])box(s*(w*.5-.21),h+.35,-d*.5,.16,.59,d-.04,'#eee5d5');
  }
}

// Each block has two exposed end walls. The others are shared by neighbours.
const endWall=[1,0,0,-1,-1,1,-1,0,0,1,1,-1];
function upper(b,w,base,floors,wall,trim,i,house=false){
  const {box,plant}=b, depth=house?6:7;
  const h=base+floors*2.80;
  box(0,(base+h)/2,-depth*.5,w,h-base,depth,wall);
  box(0,base+.03,-depth*.5,w+.015,.2,depth+.19,trim);
  for(const s of [-1,1])box(s*(w*.5-.066),.5*(base+h),.019,.115,h-base,.135,trim);
  for(let j=0;j<floors;j++){
    const y=base+j*2.8;
    const balcony=(i+j)%3!==2;
    if(j)box(0,y,-depth*.5,w+.03,.113,depth+.16,trim);
    for(const s of [-1,1]){
      const centre=s*w*.218;
      windowUnit(b,centre,y+1.42,.01,w*.33,balcony?1.67:1.42,4+(i+j+(s>0?2:0))%4,trim);
      if(balcony&&!house){
        box(centre,y+.45,.28,w*.365,.122,.62,trim);
        railing(b,centre,y+.50,.596,w*.35,iron);
        for(const k of [-1,1])box(centre+k*w*.17,y+1.315,.27,.048,.043,.66,iron);
      }
    }
    for(const s of [-1,1]){
      if(!house&&endWall[i]!==s)continue;
      windowUnit(b,s*w*.5,y+1.42,-1.74,1.55,1.30,4+i%4,trim,s);
      windowUnit(b,s*w*.5,y+1.42,-4.91,1.24,1.3,4+(i+j)%4,trim,s);
    }
    if(house){
      box(0,y+.445,.43,w*.83,.14,.94,trim);
      box(0,y+.783,.85,w*.818,.57,.09,wall);
      box(0,y+1.085,.85,w*.825,.053,.13,trim);
      box(0,y+1.30,.86,w*.825,.055,.082,iron);
      for(let k=-2;k<=2;k++)box(k*1.35,y+1.18,.86,.052,.24,.052,iron);
    }else if(!balcony){
      ac(b,-w*.238,y+.333,.02);
      box(w*.198,y+.64,.276,1.7,.21,.31,'#bb6447');
      for(let k=-2;k<=2;k++)b.add(ball,k%2?'#78ac4d':'#4a9247',w*.198+k*.29,y+.814,.28,.27,.23,.22);
    }else if(i%2){
      plant(.58,y+.52,.36,.15,true);
    }
  }
  const roofColor= i%4===2?'#b05338':i%3===0?'#26677a':'#445a68';
  roof(b,w,depth,h,house?i%4!==0:i%3===0||i%4===1,roofColor);
  // Lead downpipe, box joints and a small TV antenna.
  const px=(w*.5-.19)*(i%2===0?1:-1);
  box(px,h*.5,.096,.062,h,.08,'#9b917e');
  for(let j=1;j<h;j+=1.85)box(px,j,.098,.086,.075,.107,iron);
  if(i%3===1){
    box(1.4,h+1.32,-2,.043,2.47,.043,iron);
    box(1.4,h+2.42,-2,.035,.044,1.54,iron);
    for(let n=0;n<6;n++)box(1.4,h+2.42,-1.29-n*.293,1.24-.155*n,.032,.034,iron);
  }
}

function awning(b,w,i,color,trim){
  const {box}=b;
  const n=i===0||i===6?15:11;
  const striped= ![3,4,10,11].includes(i);
  const lr=i%2?-1:1, depth=1.19, slope=.305;
  if(striped) {
    for(let j=0;j<n;j++){
      const x=-w*.5+w*(j+.5)/n;
      const fabric=(j%2===0?color:ivory);
      box(x,2.84,depth*.47,w/n,.068,depth*1.054,fabric,slope);
      box(x,2.556,depth*.96,w/n,.225,.074,fabric);
      if(i===0||i===6){
        // Scalloped valance panels along the edge of the canvas.
        for(let k=-1;k<=1;k++)box(x+k*w/(3*n),2.396+(k?.025:0),depth*.96,w/(3*n),.125,.071,fabric);
      }
    }
    box(0,2.47,depth*.896,w,.056,.048,trim);
    for(const s of [-1,1])box(s*(w*.5-.13),2.59,.55,.045,.052,1.19,iron,.10);
  }else{
    box(0,2.906,.53,w,.144,1.234,trim,.112);
    box(0,2.873,1.12,w,.135,.11,color);
    for(let k=0;k<5;k++)box(-w/2+w*(k+.5)/5,2.74,.535,.093,.22,1.12,trim,.112);
    for(let j=0;j<5;j++){
      const x=lr*(-1.03+.04+j*.514);
      box(x,2.424,.478,.497,.692,.043,color);
      box(x,2.16,.50,.47,.026,.01,ivory);
      box(x,2.65,.50,.47,.019,.01,ivory);
    }
  }
}
function signs(b,w,i,trim,bg){
  const {box,image}=b;
  box(0,3.49,.153,w-.05,.92,.35,trim);
  box(0,3.526,.334,w-.116,.813,.13,bg);
  image('name'+i,0,3.526,.408,w-.164,.798);
  box(0,3.993,.216,w-.02,.095,.529,ivory);
  // Perpendicular lightboxes read from either end of the arcade.
  if(i!==2&&i!==9){
    const side=[1,1,-1,-1,-1,-1,-1,1,1,1,1,1][i];
    const x=side*(w*.5-.397), h=4.66+(i%4)*.22, d=1.048;
    for (const s of [-1,1])box(x,h+s*.825,.437,.122,.084,.90,iron);
    box(x,h,d,.28,2.135,.812,trim);
    box(x,h,d,.313,2.063,.741,ivory);
    for(const s of [-1,1])image('blade'+i,x+s*.161,h,d,.699,2.016,s*PI*.5);
  }
}
function displays(b,w,i,trim){
  const {box,plant,add,image}=b;
  const rng=random(i);
  const side=i%2?-1:1;
  const x=side*(w*.5-1.186);
  if(i===1||i===0||i===8||i===6){
    box(x,.38,.635,1.78,.56,.66,trim);
    for(let row=0;row<2;row++){
      const z=.828-row*.357,y=.646+row*.267;
      box(x,y,z,1.87,.14,.368,'#d39851');
      for(let k=0;k<=4;k++)box(x-.905+k*.452,y+.107,z,.024,.155,.35,'#ffca7a');
      for(let j=0;j<12;j++){
        const px=x-.82+.149*j;
        let color=['#ff5831','#fcc139','#93c23c','#e98423'][Math.floor(j/3)];
        if(i===6)color=['#80f3e5','#ffc6a4','#fff2b8','#f48c6e'][Math.floor(j/3)];
        if(i===0)color=row?'#ec9732':'#ffc367';
        add(ball,color,px,y+.103+rng()*.041,z+.036,.091,.10,i===0?.156:.104);
        if(i===1)add(ball,color,px,y+.118+rng()*.024,z-.090,.086,.097,.102);
      }
      box(x,y+.053,z+.17,1.86,.09,.024,'#efbf77');
      for(let j=0;j<4;j++)box(x-.68+j*.452,y-.009,z+.192,.19,.087,.015,ivory);
    }
    if(i===8)for(let j=-2;j<=2;j++)plant(x+.332*j,1.04,.558,.14,true);
  }else{
    for(let j=0;j<2;j++)plant(x+(.545*j-.27),.117,.57,.224-.015*j,i%3!==0);
  }
  const signX=-x*1.15;
  if(i%3!==2){
    for(const s of [-1,1])for(const t of [-1,1])
      box(signX+s*.329,.649,.661+t*.130,.058,1.16,.055,'#824e37',-t*.228);
    for(const t of [-1,1])box(signX,.773,.661+t*.104,.723,.924,.044,trim,-t*.22);
    image(i%3===0?'menu':'poster'+i,signX,.779,.795,.61,.83,0,-.22);
  }else plant(signX,.115,.561,.263,true);
  if([3,4,6,10].includes(i)){
    for (const s of [-1,1]){
      const h=i===10?2.33:2.20, px=s*(w/2-.39);
      box(px,h+.372,.785,.035,.71,.035,dark);
      box(px,h+.705,.437,.058,.078,.872,trim);
      if(i===6&&s<0){
        box(px,h+.241,.785,.048,.044,.712,trim);
        for(const t of [-1,1])image('iceBanner',px+.01*t,h-.181,.785,.557,.84,t*PI/2);
        continue;
      }
      add(new T.SphereGeometry(1,10,7),i===6?ivory:'#fe431d',px,h,.785,.208,.297,.208);
      for(const v of [-1,1]) box(px,h+.271*v,.785,.19,.061,.19,dark);
    }
  }
}
function shop(scene,x,z,yaw,i,w){
  w-=.072;
  const b=batch(), {box,image}=b;
  const [name,,,,,wall,trim,fabric,bg]=stores[i];
  const timber=[0,3,4,8,10].includes(i);
  upper(b,w,3.93,[1,2,6,9,10].includes(i)?2:1,wall,trim,i);
  box(0,1.968,-3.57,w,3.937,6.823,wall);
  box(0,.246,-.112,w,.344,.48,'#8d897c');
  box(0,.17,.114,w,.132,.406,'#cbba9f');
  const frame=timber?trim:iron;
  for (const s of [-1,1]){
    box(s*(w/2-.165),1.71,.017,.339,3.10,.376,trim);
    box(s*(w/2-.178),1.70,.194,.235,3.035,.06,wall);
    box(s*(w/2-.114),.312,.19,.34,.433,.119,'#b3ab99');
    const w0=w*.5-1.229;
    const cx=s*(.914+w0/2);
    box(cx,1.558,-.031,w0,2.741,.232,frame);
    image('glass'+(i+Number(s>0))%4,cx,1.579,.091,w0-.052,2.158);
    box(cx,.477,.117,w0,.102,.221,wall);
    box(cx,1.579,.134,.049,2.16,.06,frame);
    box(cx,2.28,.134,w0,.056,.078,frame);
    for(const dx of [-1,1])box(cx+dx*w0*.49,1.579,.134,.053,2.22,.062,frame);
    if((i+s)%3!==0)image('poster'+i,cx+s*w0*.234,1.655,.133,.48,.787);
    box(.451*s,1.501,-.059,.892,2.652,.147,frame);
    image('glass'+(i+1)%4,.45*s,1.483,.021,.805,2.345);
    box(.45*s,1.166,.034,.886,.095,.09,frame);
    box(.105*s,1.30,.134,.041,.386,.043,ivory);
    box(.105*s,1.468,.08,.035,.041,.101,ivory);
    box(.105*s,1.126,.08,.035,.041,.101,ivory);
    box(.45*s,.416,.056,.888,.255,.084,frame);
    if(endWall[i]===s){
      windowUnit(b,s*w*.5,1.795,-1.73,1.50,1.6,i%4,trim,s);
      image('poster'+i,s*(w*.5+.017),1.77,-3.431,.95,1.65,s*PI/2);
      box(s*w*.5,.352,-3.68,.11,.495,6.627,'#9d9e99');
      box(s*w*.5,1.269,-5.845,.116,2.43,1.14,trim);
      image('glass5',s*(w*.5+.069),1.767,-5.845,.82,.986,s*PI/2);
      for(const y of [.36,2.68])box(s*(w*.5+.063),y,-4.77,.132,.073,.122,iron);
      box(s*(w*.5+.055),1.944,-4.77,.097,3.888,.087,'#c4b6a2');
      box(s*(w*.5+.176),3.12,-4.057,.351,.61,.92,'#cac3b3');
      for(const j of [-1,1])box(s*(w*.5+.205),2.793,-4.057+j*.31,.445,.064,.059,iron);
      image('air',s*(w*.5+.356),3.12,-4.057,.92,.61,s*PI/2);
      if(timber){
        for(let j=0;j<3;j++)image('brick',s*(w*.5+.065),.484,-1.093-1.636*j,1.636,.74,s*PI/2);
      }
    }
  }
  box(0,.108,.57,1.588,.015,.712,i%2?'#647b78':'#a85036');
  box(0,2.74,.009,w,.295,.328,frame);
  awning(b,w+.016,i,fabric,trim);
  signs(b,w,i,trim,bg);
  displays(b,w,i,trim);
  return b.finish(scene,x,z,yaw,name);
}

export function buildShops(scene){
  for(const side of [-1,1]){
    const place=(i,z,w)=>shop(scene,side*7.2,z,-side*PI/2,i+(side>0?6:0),w);
    for(let i=0;i<4;i++)place(i,23+6*i,6);
    place(4,8.75,6.5);place(5,2.25,6.5);
  }
}

export function buildHouse(scene,x,z,yaw,seed=0){
  const i=Math.abs(seed|0), b=batch(), {box,image}=b;
  const wall=['#ffe4b7','#edece1','#cfdaa9','#ebbd96','#d6e0de','#bad3d1'][i%6];
  const trim=['#635548','#54596b','#936142','#547687'][i%4];
  upper(b,6.90,3.15,1,wall,trim,i,true);
  box(0,1.557,-3,6.90,3.172,6,wall);
  box(0,.227,-3,6.96,.454,6.08,'#afaaa0');
  windowUnit(b,-1.45,1.684,.01,2.651,1.51,4+i%4,trim);
  for(let j=0;j<5;j++)box(1.84,.422+j*.147,.145,1.31,.113,.045,'#8f674d');
  box(1.84,1.343,.082,1.50,2.38,.115,trim);
  image('glass7',1.764,1.714,.152,.951,1.164);
  box(2.483,1.322,.20,.049,.41,.064,'#d0ba91');
  box(1.841,2.702,.42,2.21,.169,1.105,trim,.164);
  box(1.841,.118,.318,1.785,.205,.676,'#978e84');
  box(.63,1.61,.082,.287,.143,.153,ivory);
  box(.63,1.125,.092,.367,.311,.213,'#b24231');
  box(.63,1.184,.202,.271,.043,.019,iron);
  return b.finish(scene,x,z,yaw,'住宅 '+i);
}

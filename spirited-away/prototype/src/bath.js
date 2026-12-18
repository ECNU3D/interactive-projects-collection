import * as THREE from '../lib/three.module.js';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';

// Reference views in research/stills: 011 for galleries, 047–048 for the gate,
// 034 and 040 for the mottled plaster, timber panels and service ducts below.
export function createBath() {
  const root = new THREE.Group();
  root.name = '油屋';
  let seed = 4271;
  const rand = () => ((seed = (1664525*seed + 1013904223) >>> 0) / 4294967296);
  const pi = Math.PI, V = THREE.Vector3, C = THREE.Color;
  const range = (n, fn) => { for(let i=0;i<n;i++) fn(i, n===1?.5:i/(n-1)); };
  const sides = fn => {fn(-1);fn(1)};
  const groups = new Map();
  const colors = new Map();
  const cacheColor = c => {
    if(!colors.has(c)) colors.set(c, new C(c));
    return colors.get(c);
  };
  const clay = 0xff7967, lacquer = 0xba333e, red = 0xeb4948, darkRed = 0x78282b,
        wood = 0x573530, shade = 0x37242c, eaves = 0x4a2830, ochre = 0xd38544,
        brass = 0xe9b746, gold = 0xffce62, ivory = 0xffedc2, jade = 0x347461,
        teal = 0x438971, seam = 0x233e40;
  function texture(w,h,fn) {
    const canvas = document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    const g=canvas.getContext('2d');
    fn(g,w,h);
    const t=new THREE.CanvasTexture(canvas);
    t.colorSpace=THREE.SRGBColorSpace;
    t.anisotropy=4;
    return t;
  }
  function weather(g,w,h,amount) {
    for(let i=0;i<amount;i++) {
      g.fillStyle=rand()<.45?'#ffffea24':'#38293d18';
      const x=rand()*w,y=rand()*h,a=w*(.005+rand()*.07),b=h*(.003+rand()*.023);
      g.beginPath(); g.moveTo(x-a,y);
      g.lineTo(x-a*.6,y-b);g.lineTo(x+a,y-b*.5);g.lineTo(x+a*.8,y+b*.8);g.fill();
    }
  }
  const plaster=texture(512,512,(g,w,h)=>{
    const fill=g.createLinearGradient(0,0,0,h);
    fill.addColorStop(0,'#80738c'); fill.addColorStop(.18,'#e2cace');
    fill.addColorStop(.47,'#fff6fa');fill.addColorStop(1,'#e9ced8');
    g.fillStyle=fill;g.fillRect(0,0,w,h);weather(g,w,h,785);
    range(590,()=>{
      const x=rand()*w,y=rand()*h;
      g.fillStyle=rand()<.56?'#fff9ed23':'#44274912';
      const a=1+rand()**2*34,b=rand()**2*19;
      g.fillRect(x,y,a,b);g.fillRect(x+a*.75,y-b*.41,2+a*.51,b);
    });
    range(250,()=>{g.fillStyle='#6b44471a';g.fillRect(rand()*w,rand()*h,1+rand()*2,rand()*37)});
  });
  const timber=texture(512,256,(g,w,h)=>{
    g.fillStyle='#f5e6db';g.fillRect(0,0,w,h);
    range(260,()=>{
      g.strokeStyle=rand()<.5?'#fff0b666':'#57354025';
      g.lineWidth=rand()*1.6;
      const x=rand()*w*.87,y=rand()*h;
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+91,y+rand()*16-8,x+rand()*343,y+1);g.stroke();
    });
  });
  function framedWindow(style) {
    return texture(512,256,(g,w,h)=>{
      const cols=style?9:10,rows=style?4:6,cw=w/cols,ch=h/rows;
      const fill=g.createLinearGradient(0,0,0,h);
      fill.addColorStop(0,'#796574');fill.addColorStop(.25,'#d8b493');fill.addColorStop(.68,'#ffeaba');fill.addColorStop(1,'#ae846f');
      g.fillStyle=fill;g.fillRect(0,0,w,h);
      range(cols,i=>range(rows,j=>{
        g.fillStyle=style ? ((i+j)%2?'#dd644e':'#ffeab2'):(rand()<.27?'#fff4b67a':'#613a5320');
        g.fillRect(i*cw,j*ch,cw,ch);
      }));
      if(!style){
        for(let i=0;i<7;i++){
          const x=rand()*w,y=h*(.27+rand()*.47),s=5+rand()**2*24;
          const glow=g.createRadialGradient(x,y,s*.18,x,y,s*2.8);
          glow.addColorStop(0,'#fffffc');glow.addColorStop(.28,'#ffefafc7');glow.addColorStop(1,'#ffdeb300');
          g.fillStyle=glow;g.fillRect(x-s*3,y-s*3,s*6,s*6);
          g.fillStyle='#fff9d9d5';g.beginPath();g.ellipse(x,y,s*.51,s*.69,rand()*.4,0,2*pi);g.fill();
        }
        const shade=g.createLinearGradient(0,0,w,0);
        shade.addColorStop(0,'#42344570');shade.addColorStop(.32,'#34243500');shade.addColorStop(.92,'#86353a18');shade.addColorStop(1,'#49253246');
        g.fillStyle=shade;g.fillRect(0,0,w,h);
      }
      weather(g,w,h,490);
      range(cols+1,i=>{
        g.fillStyle=style?'#a84a40':'#553333';g.fillRect(cw*i-3,0,6,h);
        g.fillStyle='#987247';g.fillRect(cw*i+2,0,1.45,h);
      });
      range(rows+1,i=>{
        g.fillStyle=style?'#a84833':'#573639';g.fillRect(0,ch*i-2.5,w,5);
        g.fillStyle='#885b3b';g.fillRect(0,ch*i+2,w,1.4);
      });
    });
  }
  const m = (map, options={})=> new THREE.MeshLambertMaterial({map,vertexColors:true,...options});
  const solid=m(null),plasterMat=m(plaster),woodMat=m(timber),tileMat=m(timber,{side:THREE.DoubleSide});
  const shoji=[0,1,2,3].map(()=>{const t=framedWindow(false);return m(t,{emissiveMap:t})});
  const roseMap=framedWindow(true),rose=m(roseMap,{emissiveMap:roseMap});
  const silk=texture(512,256,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#685074');grad.addColorStop(.58,'#eccbe6');grad.addColorStop(1,'#a580ba');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    for(let j=0;j<22;j++){
      const y=rand()*231;g.beginPath();g.moveTo(0,y-55);
      g.quadraticCurveTo(w*.52,y+75,w,y-57);g.quadraticCurveTo(w*.49,y+39,0,y-55);
      g.fillStyle=rand()<.44?'#fcb7d933':'#33224530';g.fill();
    }
    weather(g,w,h,112);
  });
  const lit=m(null), goldMat=m(null),drapeMat=m(silk,{side:THREE.DoubleSide});
  const warmPearl=m(plaster),dormer=m(timber),bronzeMat=m(timber);
  // The three projecting storeys in 011 have different depths. Adjust their
  // proportions as units, keeping the threshold and entrance clear at y=0.
  let section='base';
  function add(geo,c,mat=solid,vary=.08) {
    if(section==='wing'){
      geo.scale(.85,1,1);
      const pos=geo.attributes.position;
      for(let i=0;i<pos.count;i++){
        const y=pos.getY(i);
        if(y>9.6)pos.setY(i,1.36+y+(y-10)*.028);
      }
    }else if(section==='loft'){
      geo.scale(.85,1,1).translate(0,1.09,-1.056);
    }else if(section==='stage'){
      geo.scale(1.214,.928,1).translate(0,.413,.21);
    }else if(section==='parlor'){
      geo.scale(1,1.091,1).translate(0,-1.115,0);
    }
    if (!groups.has(mat))groups.set(mat,[]);
    const attr=geo.attributes.position, a=new Float32Array(3*attr.count);
    const tint=cacheColor(c).clone().multiplyScalar(1+vary*(rand()-.5));
    for(let j=0;j<a.length;j+=3){a[j]=tint.r;a[j+1]=tint.g;a[j+2]=tint.b}
    geo.setAttribute('color',new THREE.BufferAttribute(a,3));
    if (!geo.index) geo.setIndex(Array.from({length:attr.count},(_,i)=>i));
    groups.get(mat).push(geo);
  }
  function box(x,y,z,w,h,d,c,mat,tilt=0,spin=0) {
    const geo=new THREE.BoxGeometry(w,h,d);
    if(tilt)geo.rotateX(tilt);
    if(spin)geo.rotateY(spin);
    add(geo.translate(x,y,z),c,mat);
  }
  function pipe(a,b,r,c,mat=solid,steps=7,r2=r){
    const start=new V(...a),end=new V(...b),axis=end.clone().sub(start);
    const geo=new THREE.CylinderGeometry(r2,r,axis.length(),steps,1,true);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),axis.normalize()));
    add(geo.translate(...start.lerp(end,.5).toArray()),c,mat);
  }
  function disk(x,y,z,r,c,mat=goldMat,spin=0) {
    add(new THREE.CircleGeometry(r,10).rotateY(spin).translate(x,y,z),c,mat);
  }
  function panel(x,y,z,w,h,c,mat,spin=0){
    add(new THREE.PlaneGeometry(w,h).rotateY(spin).translate(x,y,z),c,mat);
  }
  function surface(nx,ny,coord,col,mat=tileMat) {
    const geo=new THREE.PlaneGeometry(1,1,nx,ny),verts=geo.attributes.position;
    for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++)
      verts.setXYZ(y*(nx+1)+x,...coord(x/nx,y/ny));
    geo.computeVertexNormals();
    add(geo,col,mat);
  }
  function trim(fn,n,r,c,mat=solid){
    let from=fn(0);
    for(let i=1;i<=n;i++){
      const to=fn(i/n);
      pipe(from,to,r,c,mat,5);
      from=to;
    }
  }
  function ridgeTip(x,y,z,dir,scale){
    const tip=[x+dir*.21*scale,y+.42*scale,z];
    pipe([x,y,z],tip,.16*scale,ochre,goldMat,6,.05*scale);
    pipe([x+.11*dir*scale,y+.16*scale,z],[x+.43*dir*scale,y+.29*scale,z],.1*scale,brass,goldMat,5,.015);
    disk(x,y,z+.085*scale,.11*scale,gold);
  }
  // Four curved roof skirts. Swept ridges, exposed timber tails and gilt end caps.
  function roof(x,y,z,w,d,h,inset,col=jade,detail=1) {
    const rise=Math.min(.85,w*.033,h*.57);
    for(let face=0;face<4;face++){
      const side=face%2,sign=face<2?1:-1;
      const half=(side?d:w)/2,deep=(side?w:d)/2;
      const point=(s,t,up=0)=>{
        const a=(half-inset*t)*s, b=deep-inset*t;
        return [x+sign*(side?b:a),y+h*(.25*t+.75*t*t)+rise*(s**8)*(1-t)+up,z+sign*(side?-a:b)];
      };
      const nx=detail?24:12;
      surface(nx,4,(s,t)=>point(s*2-1,t),col);
      surface(nx,1,(s,t)=>point(s*2-1,0,-.16*t),seam);
      surface(nx,2,(s,t)=>point(s*2-1,t,-.16),eaves);
      trim(s=>point(2*s-1,0,.025),nx,.044,0x8b9863);
      const step=detail===2?.32:detail?.46:.66;
      const num=Math.round(2*half/step);
      range(num,(i,f)=>{
        const s=(f*2-1)*.98;
        if(detail)trim(t=>point(s,t,.031),detail===2?4:3,.043,
                              i%3?0x558a67:0x366a56);
        if(face===0||detail===2){
          const [p,q,r]=point(s,0,-.193);
          box(p,q,r,side?.38:.12,.105,side?.12:.38,i%2?wood:darkRed);
          if(face===0)box(p,q,r+.196,.105,.097,.02,i%3?ochre:brass,goldMat);
        }
      });
      trim(t=>point(1,t,.05),5,.106,seam);
      trim(t=>point(1,t,.127),5,.053,teal);
    }
    box(x,y+h-.06,z,w-inset*2+.04,.1,d-inset*2+.04,jade);
    sides(s=>ridgeTip(x+s*w/2,y+rise,z+d/2,s,Math.min(1.25,h)));
  }
  // Gridded shoji galleries. Normal points out of the building.
  function panes(x,y,z,width,height,count,angle=0,base=wood) {
    const mul=Math.cos(angle),minus=-Math.sin(angle);
    const frame=(a,b,out,w,h,d,c,mat=solid)=>{
      box(x+mul*a-minus*out,y+b,z+minus*a+mul*out,w,h,d,c,mat,0,angle);
    };
    range(count,i=>{
      const a=(i+.5)*width/count-width/2;
      const style=y>17?2:y>13?3:y>8?(i%3?1:2):i%2;
      panel(x+mul*a,y,z+minus*a,width/count,height,0xffffff,shoji[style],angle);
      frame(a,0,.018,.034,height,.052,wood);
    });
    range(count+1,i=>frame(i*width/count-width/2,0,.05,.105,height+.23,.13,base));
    sides(s=>{
      frame(0,s*(height/2+.03),.04,width+.16,.147,.14,base,woodMat);
      frame(0,s*(height/2-.04),.062,width+.16,.035,.09,ochre);
    });
  }
  function balustrade(x,y,z,w,h,angle=0,tone=lacquer,fancy=false){
    const f=(a,b,l,k,c,mat=solid)=>box(x+Math.cos(angle)*a,y+b,z-Math.sin(angle)*a,l,k,.085,c,mat,0,angle);
    f(0,h,w,.092,tone,woodMat);f(0,.09,w,.12,tone);
    const n=Math.floor(w/(fancy?1.1:.26));
    range(n+1,(i,p)=>{
      const u=w*(p-.5); f(u,h/2,.055,h,tone);
      if(fancy||i%7===0)f(u,h+.035,.105,.095,brass,goldMat);
      if(fancy&&i<n){
        f(u+w/n/2,h*.52,w/n,.062,tone);
        f(u+w/n/2,h*.52,w/n*.46,.18,darkRed);
      }
    });
  }
  function canopy(x,y,z,w,d,h,depthColor,hoopColor) {
    // A karahafu curves back upward at the tips, unlike a circular arch.
    const curve=p=>h*(Math.pow((1+Math.cos(pi*p))*.5,1.42)+.104*(p**10));
    const point=(p,t,up=0)=>[x+w*.5*p,y+curve(p)+up+.16*t,z-d*t];
    surface(48,1,(p,t)=>point(2*p-1,t),depthColor);
    surface(48,1,(p,t)=>point(2*p-1,t,-.21),0xeeb451,tileMat);
    surface(48,1,(p,t)=>point(2*p-1,0,-t*.39),hoopColor);
    for(const [u,r,c] of [[.048,.079,0x39725d],[-.119,.085,0x244338],[-.38,.055,brass]]){
      trim(p=>point(p*2-1,0,u),40,r,c);
    }
    range(Math.ceil(w/.22),(i,t)=>{
      let p=2*t-1;
      pipe(point(p,0,.043),point(p,1,.043),.057,i%2?0x4e845c:0x42684d,solid,6);
      const [a,b,c]=point(p,0,-.045);
      disk(a,b,c+.074,.065,i%4?teal:brass);
      if(i%2===1)box(a,b-.28,c-.2,.095,.1,.39,ochre);
    });
    range(14,(_,k)=>trim(p=>point(p*2-1,k,-.264),24,.044,0xb47941,bronzeMat));
    sides(s=>{
      ridgeTip(x+s*w/2,y+curve(1),z,s,1);
      const end=point(s,0,-.22);
      box(end[0],end[1],end[2],.32,.32,.22,brass,goldMat);
      disk(end[0],end[1],end[2]+.12,.11,wood);
    });
    // Gilt crest and three hanging leaves at the apex.
    disk(x,y+h-.02,z+.116,.326,ochre);
    disk(x,y+h-.006,z+.123,.23,wood);
    disk(x,y+h-.006,z+.13,.13,gold);
    range(7,(_,k)=>{
      const a=k*pi;
      disk(x+Math.cos(a)*.28,y+h+.28*Math.sin(a),z+.15,.077,brass);
    });
    for(const side of [-1,0,1]){
      const p=[x+side*.22,y+h-.35,z],q=[x+side*.47,y+h-(side?.77:1),z];
      const mid=p.map((v,i)=>(v+q[i])*.5);
      pipe(p,mid,.044,brass,goldMat,6,.132);
      pipe(mid,q,.132,gold,goldMat,6,.012);
    }
  }

  // Retaining walls, timber sheds and drains below the bridge level.
  box(0,-4,-11.5,22.5,8.04,14.5,0xbba587,plasterMat);
  range(17,(i,t)=>{
    const x=22*(t-.5);
    box(x,-4,-4.193,.21,8,.21,0x92816f,plasterMat);
    if(i%3===1) {
      box(x,-1.97,-4.07,.73,1.07,.13,shade);
      box(x,-1.94,-4.037,.53,.78,.13,0x594d47);
    }
  });
  sides(s=>{
    range(5,(i,t)=>{
      const z=-17.5+12*t;
      const y=i%2?-3.3:-1.2, x=s*11.72;
      box(x,y,z,1.24,2.49,2.35,0x908673,woodMat);
      box(x+s*.08,y+1.3,z,1.66,.12,2.6,0x98584a,woodMat,0,0);
      range(9,(_,f)=>box(x+.63*s,y,z+(f-.5)*2.3,.039,2.48,.04,0x6a6057));
      panes(x+.66*s,y+.2,z,1.67,1.06,1,s*pi/2);
      pipe([x,-8,z],[x,y-1.15,z],.115,0x746353);
      if(i%2)pipe([x,-6,z+.5],[x+.64*s,-3,z+.5],.16,0x56454a);
    });
    range(4,(i,t)=>{
      const x=s*(5.35+t*5.12),z=-3.53;
      pipe([x,-7.88,z],[x,.5,z],i?.092:.162,0x725b56);
      range(3,(_,p)=>pipe([x,-7+p*6,z],[x,-6.85+p*6,z],i?.124:.2,0x48383b));
    });
  });

  // Warm earthen tower, inset galleries and wrapped veranda.
  section='wing';
  box(0,5.24,-11.65,22.48,10.5,14.3,clay,plasterMat);
  box(0,11.88,-11.55,22.6,3.5,14.6,wood,woodMat);
  box(0,14.72,-11.59,21.24,3.47,13.68,0xc7926a,plasterMat);
  box(0,10.03,-11.43,23.98,.36,15.47,shade);
  box(0,10.26,-11.43,23.85,.18,15.47,wood);
  box(0,12.66,-11.43,23.91,.22,15.47,wood);
  box(0,13.19,-11.47,23.78,.41,15.46,wood);
  box(0,13.39,-11.47,23.83,.14,15.46,darkRed);
  box(0,16.38,-11.47,24.19,.25,15.92,wood);
  roof(0,12.67,-11.45,24.93,16.7,.57,1.38,jade,1);
  roof(0,16.76,-11.45,26.63,18.48,2.78,3.7,0x3d775c,2);
  box(0,16.57,-11.43,25.8,.22,17.9,darkRed);
  // Rafter tails and thin strips of reflected light under the deep eaves.
  range(79,(i,t)=>{
    const x=(t-.5)*25.57;
    box(x,16.446,-3.59,.106,.079,2.195,i%4?darkRed:0xa84938,woodMat);
  });
  range(57,(i,t)=>{
    const x=(t-.5)*23.61;
    box(x,9.83,-4.202,.093,.096,1.064,wood,woodMat);
  });
  sides(s=>range(45,(i,t)=>{
    box(s*11.669,16.444,-11.384+(t-.5)*16.57,2.34,.081,.132,i%4?darkRed:0xa84938,woodMat);
  }));
  panes(0,11.41,-3.636,23.54,1.98,10);
  panes(0,14.82,-4.713,21.1,2.14,9);
  balustrade(0,13.44,-3.74,23.72,.92);
  range(13,(_,t)=>{
    const x=(t-.5)*23.42;
    box(x,14.98,-3.74,.131,3.01,.151,red);
    box(x,16.24,-3.74,.24,.14,.237,ochre,goldMat);
    box(x,13.64,-3.74,.166,.24,.187,brass,goldMat);
    box(x,9.79,-4.03,.2,.27,1.25,wood,woodMat);
    box(x,9.79,-3.39,.197,.251,.069,ochre,goldMat);
  });
  sides(s=>{
    panes(s*11.97,11.41,-11.44,15.32,1.97,7,s*pi/2);
    panes(s*10.68,14.82,-11.51,13.53,2.14,6,s*pi/2);
    balustrade(s*11.79,13.45,-11.52,15.66,.9,s*pi/2);
    range(9,(_,t)=>{
      box(s*11.79,14.96,-19.04+15.19*t,.16,3.03,.16,red);
      box(s*11.79,16.14,-19.04+15.19*t,.28,.19,.28,brass,goldMat);
    });
    // Offset bay windows.
    const x=s*8.11;
    box(x,6.2,-4.03,5.41,2.4,1.48,wood,woodMat);
    panes(x,6.39,-3.244,5.24,1.613,3);
    panes(x+s*2.73,6.39,-3.967,1.39,1.613,1,s*pi/2);
    roof(x,7.49,-3.99,6.22,2.12,.62,.74,jade,1);
    range(5,(_,t)=>{
      const a=x+(t-.5)*4.72;
      box(a,4.94,-3.896,.141,.225,1.64,wood);
      box(a,4.512,-3.964,.143,.18,1.305,wood,woodMat,-.628);
      box(a,4.94,-3.055,.137,.142,.081,brass);
      box(a,8.769,-4.455,.314,.589,.132,shade);
      box(a,8.769,-4.368,.162,.386,.059,0xffd286,lit);
    });
    range(3,(i,t)=>{
      const z=-7-4.41*i;
      box(s*11.63,5.67,z,1.24,2.04,3.21,wood,woodMat);
      panes(s*12.277,5.82,z,3.11,1.377,2,s*pi/2);
      roof(s*11.62,6.81,z,1.873,3.78,.462,.61,jade,0);
      for(let j=-1;j<=1;j++)box(s*11.622,4.14,z+j*1.102,.176,.18,1.405,wood,woodMat,-.732,pi/2*s);
    });
    pipe([s*11,0,-4.326],[s*11,9.8,-4.326],.108,wood);
  });
  // Set-back lantern loft with an arched dormer above the large roof.
  section='loft';
  box(0,19.94,-11.46,15.55,1.67,10.1,0xb56c48,plasterMat);
  panes(0,20.16,-6.349,15.35,1.069,7);
  roof(0,20.78,-11.43,17.3,11.93,1.23,2.19,0x39745b,1);
  box(0,19.31,-5.02,6.27,1.87,3.04,ivory,plasterMat);
  canopy(0,19.91,-3.2,7.45,3.94,1.97,jade,wood);
  box(0,20.33,-3.575,3.5,1.44,.46,0xe9b773);
  panes(0,19.39,-3.42,5.95,1.14,3,0,darkRed);
  range(15,(_,t)=>{
    const x=(t-.5)*4.22,h=1.49*Math.cos(x*pi/4.8);
    box(x,19.89+h/2,-3.314,.18,h,.07,0xf6b662,dormer);
  });

  section='base';
  // Central front: deep doorway, stained signboard and processional balcony.
  box(0,6.87,-4.08,7.94,13.73,3.08,clay,plasterMat);
  box(0,7.06,-2.224,7.43,6.62,1.09,0xc9513d,plasterMat);
  // The actual interior is a different scene; this shallow vestibule gives the
  // lintel and curtains real depth even when the player approaches the doors.
  box(0,.018,-1.279,5.33,.036,2.63,0x976244,woodMat);
  box(0,.049,-1.273,2.15,.028,2.59,0x962e38);
  sides(s=>box(1.03*s,.065,-1.273,.049,.015,2.59,ochre));
  box(0,1.954,-2.498,5.317,3.902,.163,0x391e24);
  panes(0,1.83,-2.352,3.63,2.676,3,0,wood);
  sides(s=>{
    box(s*2.71,1.928,-1.34,.219,3.851,2.339,darkRed,woodMat);
    for(let i=0;i<3;i++){
      const z=-2.245+.784*i;
      box(s*2.411,1.861,z,.218,3.713,.222,lacquer,woodMat);
      box(s*2.411,.342,z,.245,.657,.269,shade);
      box(s*2.411,.671,z,.25,.087,.274,brass,goldMat);
      box(s*2.411,2.446,z,.25,.083,.274,ochre,goldMat);
    }
    box(s*1.925,1.862,-2.274,.222,3.726,.191,red,woodMat);
    box(s*1.925,.25,-2.237,.269,.516,.237,wood);
    box(s*1.925,.52,-2.237,.284,.102,.249,brass,goldMat);
    box(s*2.399,1.91,-1.035,.327,.56,.357,ivory,lit);
    for(const y of [1.61,1.815,2.211])box(s*2.399,y,-1.035,.36,.048,.378,ochre);
  });
  range(8,(i,t)=>box(0,3.516,-2.393+2.12*t,5.396,.15,.142,wood,woodMat));
  range(5,(i,t)=>{
    const x=(t-.5)*4.28;
    box(x,2.993,-.138,1.031,1.32,.061,0x654358,drapeMat);
    box(x,3.586,-.099,1.03,.058,.045,brass);
    disk(x,2.99,-.093,.235,0xe9bc87);
    disk(x,2.99,-.087,.194,0x623d50);
  });
  sides(s=>{
    const x=3.2*s;
    box(x,2.04,-.338,1.12,4.083,.45,clay,plasterMat);
    box(s*2.582,1.96,-.014,.235,3.96,.24,wood,woodMat);
    box(s*2.582,.218,-.014,.31,.436,.32,0x776462);
    box(s*2.582,3.64,.014,.29,.21,.31,ochre,goldMat);
  });
  box(0,4.806,-.541,7.63,2.039,1.023,clay,plasterMat);
  box(0,3.734,-.027,7.32,.24,.443,wood,woodMat);
  roof(0,3.937,-.461,8.08,1.947,.44,.73,0x4b585d,2);
  const plaque=texture(768,288,(g,w,h)=>{
    const gradient=g.createLinearGradient(0,0,w*.2,h);
    gradient.addColorStop(0,'#d99754');gradient.addColorStop(.52,'#ca7e42');gradient.addColorStop(1,'#9d5738');
    g.beginPath();g.moveTo(40,31);g.bezierCurveTo(210,-31,543,35,724,90);
    g.quadraticCurveTo(768,86,750,231);g.quadraticCurveTo(740,289,667,274);
    g.bezierCurveTo(467,283,229,255,71,269);g.quadraticCurveTo(0,267,12,83);g.quadraticCurveTo(8,46,40,31);g.closePath();
    g.fillStyle=gradient;g.fill();g.lineWidth=12;g.strokeStyle='#603420';g.stroke();g.clip();
    weather(g,w,h,128);
    range(94,()=>{const x=rand()*w,y=rand()*h;g.strokeStyle='#552f2220';g.lineWidth=rand()*4;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+50,y+40,x+97,y-56,x+255,y+4);g.stroke()});
    g.textAlign='center';g.textBaseline='middle';
    function brush(x,y,letter,angle){
      g.save();g.translate(x,y);g.rotate(angle);
      g.font='bold 194px "KaiTi","STKaiti",serif';
      g.fillStyle='#ffce7b';g.fillText(letter,2,4);g.fillStyle='#452415';g.fillText(letter,0,0);g.restore();
    }
    brush(200,144,'屋',-.12);brush(555,181,'油',.059);
    g.font='bold 46px "KaiTi",serif';g.fillText('◆',379,81);
  });
  const sign=m(plaque,{alphaTest:.4});
  panel(0,4.974,.202,3.874,1.751,0xffffff,sign);
  sides(s=>{
    disk(1.129*s,4.323,.237,.144,brass);
    disk(1.129*s,4.323,.244,.096,wood);
    disk(1.129*s,4.323,.252,.072,gold);
  });
  section='stage';
  box(0,5.974,-1.428,7.642,.396,3.73,wood,woodMat);
  box(0,6.17,-1.428,7.712,.083,3.816,ochre,goldMat);
  range(13,(_,t)=>disk(7*(t-.5),5.96,.454,.062,brass));
  sides(s=>{
    box(3.317*s,7.784,-.075,.281,3.49,.345,wood,woodMat);
    for(const y of [6.25,6.68,9.36])box(3.317*s,y,-.075,.358,.149,.421,brass,goldMat);
    balustrade(s*2.525,6.174,.309,2.017,.784,0,red,true);
    balustrade(s*3.565,6.174,-.874,2.342,.784,pi/2*s,red,true);
    for(let k=0;k<5;k++){
      const x=s*(1.514+k*.51);
      box(x,6.568,.322,.044,.805,.084,wood,woodMat);
      for(const y of [6.305,6.587,6.931]){
        box(x,y,.334,.141,.075,.124,brass,goldMat);
        disk(x,y,.399,.031,wood);
      }
    }
    box(s*3.621,5.972,.449,.303,.355,.094,brass,goldMat);
    disk(s*3.621,5.972,.503,.129,wood);
    disk(s*3.621,5.972,.511,.065,gold);
  });
  box(0,9.536,-.071,6.96,.26,.353,wood,woodMat);
  // The recess under the canopy follows the curve all the way to its underside.
  surface(34,1,(u,t)=>[(u-.5)*8.23,9.444+(1-t)*(3.251*Math.pow(Math.sin(u*pi),2.84)),-1.713],0x986638,tileMat);
  // Shadowed lattice just above the entrance plaque in frame 048.
  box(0,6.933,-1.621,4.716,1.411,.169,0x705459,woodMat);
  for(const s of [-1,1]){
    box(s*2.389,6.965,-1.531,.186,1.48,.154,brass,goldMat);
    box(s*2.389,6.965,-1.441,.089,.911,.041,shade);
    box(0,6.964+.689*s,-1.531,4.816,.143,.163,brass,goldMat);
    for(const u of [-1,1])box(u*1.089,6.964+.689*s,-1.434,1.472,.081,.042,wood);
  }
  range(21,(i,t)=>box((t-.5)*4.398,6.972,-1.499,i===10?.189:.061,1.211,.119,i===10?red:shade,woodMat));
  range(17,(_,t)=>{
    const x=(t-.5)*5.87;
    box(x,9.426,-.811,.115,.096,1.731,ochre,bronzeMat);
    box(x,9.438,.066,.104,.079,.034,gold,goldMat);
  });
  for(let j=-1;j<=1;j++){
    surface(20,5,(t,v)=>[(j*2+t*2-1)*.99,9.454-v*(1.262+.336*Math.sin(t*pi)),-1.154+.152*Math.sin(t*pi)+.052*Math.sin((v+t)*pi*4)],0x794363,drapeMat);
    box(j*1.98+.965,9.028,-1.082,.058,.94,.068,brass,goldMat);
  }
  canopy(0,9.49,.961,9.761,4.947,3.306,jade,wood);
  section='parlor';
  // Smaller white viewing room behind the arched porch.
  box(0,13.519,-3.532,5.84,2.23,2.64,0xffd99f,warmPearl);
  box(0,12.387,-3.565,6.27,.234,3.463,wood);
  box(0,12.826,-2.025,6.02,.686,.172,0xffdb92,warmPearl);
  sides(s=>{
    box(s*2.941,12.826,-3.317,.121,.671,2.547,0xffdb92,warmPearl);
    box(s*2.898,13.851,-2.196,.052,1.695,.061,brass,goldMat);
  });
  range(13,(_,t)=>box((t-.5)*6.03,12.209,-2.228,.127,.122,.832,wood,woodMat));
  balustrade(0,12.508,-1.85,6.22,.555,0,red,true);
  sides(s=>balustrade(3.067*s,12.508,-3.297,2.915,.555,pi/2*s,red,true));
  box(0,13.584,-2.189,2.953,1.116,.11,darkRed);
  panel(0,13.584,-2.109,2.88,1.054,0xffffff,rose);
  for(const q of [-1,0,1]){
    for(const dir of [-1,1]){
      const arc=t=>[q*.971+(t-.5)*.973,13.584+dir*(.491+.185*Math.sin(t*pi)),-2.073];
      trim(arc,8,.077,wood);
    }
  }
  sides(s=>{trim(t=>[s*(1.444+.244*Math.sin(t*pi)),13.06+t*1.045,-2.073],8,.078,wood);disk(2.37*s,14.043,-2.156,.112,brass)});
  roof(0,14.541,-3.58,6.731,3.62,.54,1.069,jade,1);
  canopy(0,14.923,-1.732,5.244,2.531,1.67,jade,wood);
  range(15,(_,t)=>{
    const x=(t-.5)*3.5,h=1.214*Math.cos(x*pi/3.61);
    box(x,14.98+h/2,-1.885,.149,h,.083,0xf6b662,dormer);
  });

  // Walls with white diagonal namako plaster, fluted red boards and green copper caps.
  section='base';
  const lattice=texture(512,128,(g,w,h)=>{
    g.fillStyle='#877a78';g.fillRect(0,0,w,h);
    for(const s of [-1,1]){
      for(let x=-144;x<w+144;x+=64){
        g.lineWidth=20;g.strokeStyle='#5c4b58';g.beginPath();g.moveTo(x,0);g.lineTo(x+s*h,h);g.stroke();
        g.lineWidth=14;g.strokeStyle='#e1dcda';g.stroke();
        g.lineWidth=4;g.strokeStyle='#f2efeb';g.stroke();
      }
    }
    weather(g,w,h,126);
  });
  const namako=m(lattice);
  sides(s=>{
    const x=s*8.14;
    box(x,1.367,-1.291,8.712,2.732,1.082,red,plasterMat);
    box(x,.811,-.703,8.73,1.621,.133,0xffffff,namako);
    box(x,1.644,-.601,8.716,.115,.182,darkRed);
    range(41,(_,t)=>box(s*(3.88+8.57*t),2.154,-.661,.063,1.06,.142,lacquer));
    for(let j=0;j<3;j++)box(s*(3.83+j*4.293),1.386,-.573,.107,2.778,.166,wood);
    roof(x,2.77,-1.287,9.107,1.619,.356,.599,teal,1);
    const a=3.291*s;
    box(a,1.079,.156,.095,2.18,.1,red);
    box(a,.171,.15,.179,.34,.176,wood);
    box(a,2.363,.156,.352,.608,.355,ivory,lit);
    sides(i=>{
      box(a+i*.185,2.363,.348,.036,.656,.041,lacquer);
      box(a+i*.185,2.363,-.031,.036,.656,.041,lacquer);
      box(a,2.363+i*.317,.156,.447,.07,.429,red);
    });
    box(a,2.363,.346,.022,.608,.022,wood);
    box(a,2.363,.357,.37,.022,.022,wood);
    roof(a,2.717,.156,.743,.737,.296,.347,lacquer,0);
  });

  // Banded stack and the swinging oil-mark pennant on the left.
  const cx=-11.835,cz=-9.921;
  pipe([cx,-8,cz],[cx,24.94,cz],1.579,0x8a7571,plasterMat,24,.968);
  range(20,(_,t)=>{
    const y=-7.71+32.59*t,r=1.67-.599*t;
    pipe([cx,y,cz],[cx,y+.133,cz],r,0x5c5051,solid,24);
  });
  pipe([cx,24.74,cz],[cx,25.2,cz],1.107,0x55454a,solid,24,1.23);
  for(const dx of [-.126,.126])pipe([cx+dx,-.388,cz+1.64],[cx+dx,25.08,cz+1.12],.039,wood);
  range(53,(_,t)=>box(cx,24.54*t,cz+1.638-.508*t,.342,.051,.054,wood));
  const flagMap=texture(384,464,(g,w,h)=>{
    g.fillStyle='#fff9e8';g.fillRect(0,0,w,h);
    g.strokeStyle=g.fillStyle='#292128';g.lineWidth=18;
    g.beginPath();g.arc(w/2,h/2,152,0,pi*2);g.stroke();
    g.font='bold 225px "KaiTi","STKaiti",serif';g.textAlign='center';g.textBaseline='middle';g.fillText('油',w/2,h/2+6);
    weather(g,w,h,130);
  });
  // Circular windowed lookout and copper gallery around the stack.
  pipe([cx,16.24,cz],[cx,17.11,cz],1.67,0x624846,woodMat,24);
  pipe([cx,17.09,cz],[cx,19.34,cz],1.379,0x534333,woodMat,24);
  range(12,(i,t)=>{
    const a=i*pi/6;
    const loc=r=>[cx+Math.sin(a)*r,cz+Math.cos(a)*r];
    const [x,z]=loc(1.404),[u,v]=loc(1.634);
    panel(x,18.201,z,.621,1.856,ivory,shoji[2],a);
    pipe([u,17.08,v],[u,17.672,v],.032,wood);
  });
  for(const y of [17.09,17.652,19.305])pipe([cx,y,cz],[cx,y+.072,cz],1.656,brass,goldMat,24);
  pipe([cx,19.357,cz],[cx,20.035,cz],1.867,teal,solid,24,1.021);
  // Timber service galleries wrap around the west side under the turret.
  box(-11.53,8.524,-11.281,3.736,10.831,7.194,0x782938,plasterMat);
  for(const y of [5.806,9.919,12.89]){
    box(-11.655,y,-11.46,4.07,2.323,7.66,wood,woodMat);
    panes(-11.71,y+.11,-7.58,3.777,1.403,2);
    panes(-13.724,y+.11,-11.31,7.331,1.403,4,-pi/2);
    balustrade(-13.844,y-.798,-11.312,7.627,.573,-pi/2,darkRed);
    roof(-11.759,y+1.18,-11.58,4.56,8.436,.57,.923,jade,0);
  }
  pipe([-11.133,4.11,-4.2],[-13.553,16.97,-8.278],.047,wood);
  pipe([-16.12,15.625,-10.535],[-13.093,15.625,-8.286],.039,wood);
  pipe([-16.076,15.625,-10.509],[-13.553,16.97,-8.278],.017,shade);
  const flag=new THREE.Mesh(new THREE.PlaneGeometry(3,3.8,15,16),new THREE.MeshLambertMaterial({map:flagMap,side:THREE.DoubleSide,emissiveMap:flagMap}));
  flag.position.set(-14.612,13.751,-9.444);
  flag.rotation.y=-.635;
  flag.scale.set(1.147,1.013,1);
  root.add(flag);

  for(const [mat,pieces] of groups) {
    const geo=mergeGeometries(pieces,false);
    const mesh=new THREE.Mesh(geo,mat);
    mesh.castShadow=!shoji.includes(mat)&&mat!==rose&&mat!==goldMat;
    mesh.receiveShadow=!shoji.includes(mat)&&mat!==rose&&mat!==lit;
    root.add(mesh);
    pieces.forEach(p=>p.dispose());
  }
  groups.clear();
  // Paint the warm pools of bounced light in local space. A moving camera
  // can see the light continue across the rafters and behind the curtains.
  const twilight={value:0};
  for(const material of [solid,woodMat,tileMat,bronzeMat,drapeMat,plasterMat,goldMat]){
    material.onBeforeCompile=shader=>{
      shader.uniforms.bathNight=twilight;
      shader.vertexShader='varying vec3 bathLocal;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nbathLocal=position;');
      shader.fragmentShader='varying vec3 bathLocal;uniform float bathNight;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
        if(bathNight>.001){
          vec3 q=vec3(abs(bathLocal.x),bathLocal.yz);
          vec3 lampShade=(q-vec3(1.4,9.39,-1.4))*vec3(.38,.83,.32);
          vec3 recess=(q-vec3(2.18,6.96,-1.45))*vec3(.59,.64,.52);
          vec3 lantern=(q-vec3(3.5,3.,.8))*vec3(.49,.36,.45);
          vec3 parlor=(q-vec3(.65,13.73,-2.63))*vec3(.27,.5,.52);
          vec3 window=(q-vec3(7.72,5.81,-4.05))*vec3(.26,.64,.53);
          vec3 bounced=vec3(1.19,1.1,.48)*exp2(-dot(lampShade,lampShade))
                     +vec3(.52,.08,.17)*exp2(-dot(recess,recess))
                     +vec3(.51,.29,.096)*exp2(-dot(lantern,lantern))
                     +vec3(.98,.94,.41)*exp2(-dot(parlor,parlor))
                     +vec3(.27,.031,.049)*exp2(-dot(window,window));
          vec3 rim=vec3(.24,.077,.016)*exp2(-abs(q.y-14.4)*.91-abs(q.z+3.)*.45);
          float shadowSide=1.-.71*smoothstep(3.18,3.9,q.x)*(1.-smoothstep(3.9,4.74,q.x));
          outgoingLight+=bathNight*(diffuseColor.rgb+.016)*(bounced+rim)*shadowSide;
        }
        #include <opaque_fragment>
      `);
    };
  }
  const hazeMap=texture(96,96,(g,w,h)=>{
    const fill=g.createRadialGradient(48,48,0,48,48,48);
    fill.addColorStop(0,'#fff');fill.addColorStop(.33,'#ffffff7d');fill.addColorStop(1,'#ffffff00');
    g.fillStyle=fill;g.fillRect(0,0,w,h);
  });
  const mist=new THREE.SpriteMaterial({map:hazeMap,transparent:true,depthWrite:false,color:0xffb55b,blending:THREE.AdditiveBlending});
  function light(x,y,z,w,h) {
    const sprite=new THREE.Sprite(mist);
    sprite.scale.set(w,h,1);sprite.position.set(x,y,z);root.add(sprite);
  }
  sides(s=>{
    light(3.291*s,2.347,.385,2.44,2.87);
    light(6.86*s,6.471,-2.908,6.46,3.29);
    light(6.727*s,12.789,-3.013,9.51,3.51);
    light(6.024*s,16.13,-3.598,9.38,3.74);
  });
  light(0,13.762,-1.519,7.698,5.032);
  light(0,21.632,-2.3,8.26,4.92);
  light(0,10.236,-.568,7.301,5.232);
  light(cx-1.19,18.33,cz+.981,7.45,6.981);
  function update(t,night){
    const a=flag.geometry.attributes.position;
    for(let i=0;i<a.count;i++){
      const x=i%16/15,y=Math.floor(i/16)/16;
      a.setXYZ(i,(x-.5)*3-.93*y+.2*Math.sin(2.4*t+4*x-3*y)*y,
        1.9-y*3.8+.107*y*Math.sin(7*x+1.35*t),y*(.23*Math.sin(x*7+t*2.34)+.22*Math.cos(3.8*y-2*t)));
    }
    a.needsUpdate=true;
    flag.material.emissive.setRGB(.094*night,.069*night,.029*night);
    twilight.value=night;
    shoji.forEach((mat,k)=>{
      const f=night*[1.24,.951,.79,.695][k];
      mat.color.setRGB(.47-.38*night,.58-.50*night,.72-.59*night);
      mat.emissive.setRGB(.036+f,.032+.561*f,.032+.163*f);
    });
    rose.emissive.setRGB(1.33*night,.74*night,.32*night);
    lit.emissive.setRGB(.896*night,.427*night,.129*night);
    dormer.emissive.setRGB(.836*night,.542*night,.156*night);
    warmPearl.emissive.setRGB(.444*night,.275*night,.063*night);
    plasterMat.color.setRGB(1.12-.59*night,1.09-.54*night,1.14-.33*night);
    goldMat.emissive.setRGB(.069*night,.03*night,.007*night);
    sign.emissive.setRGB(.207*night,.099*night,.039*night);
    sign.emissiveMap=plaque;
    mist.opacity=night*(.219+.012*Math.sin(2.5*t));
    mist.visible=night>.01;
  }
  update(0,0);
  return {root,update};
}

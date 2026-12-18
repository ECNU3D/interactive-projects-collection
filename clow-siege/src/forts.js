// Hand-painted silhouettes in local units, with +Y pointing towards the sky.
// Bake the many small architectural details once. Light, cloth and gems stay live.
const dawn = {
  dark: false, ink:'#40203a', line:'#723951', metal:['#9b4e32','#ffdb79','#fffac8','#df923c','#963e2a'],
  edge:'#ffe497', highlight:'#fffbd8', shade:'#97482e', joint:'#78324d',
  stone:['#985573','#ffd5cb','#fffaf0','#f8bdc2','#b07996','#693d67'],
  roof:['#752147','#ff8ba9','#fff3db','#ed467c','#ae1b57','#671a49'],
  arch:['#300f3c','#812457','#e94978','#ffb67e'],
  banner:'#e72f69', bright:'#ff78ac', glow:'#ff4289', star:'#fff9c7', magic:'#ffbfd2',
  cut:['#a4195b','#ff4489','#ffabbc','#fff5e1','#ff7594','#ec2356','#89105e'],
};
const dusk = {
  dark: true, ink:'#100f2b', line:'#211940', metal:['#493682','#beb3ff','#fff5fa','#9789ee','#443584'],
  edge:'#c3a9ff', highlight:'#efffff', shade:'#57459e', joint:'#211438',
  stone:['#282059','#69539a','#8882be','#494478','#302757','#130e30'],
  roof:['#181537','#6d4aab','#e68fff','#7235be','#412376','#16122b'],
  arch:['#0b0c2e','#241057','#6124ab','#43ebfe'],
  banner:'#562682', bright:'#ab64ff', glow:'#a34bff', star:'#d3ffff', magic:'#59efff',
  cut:['#4811ac','#a244fc','#e887ff','#eeffff','#84a7ff','#6425ed','#321090'],
};
const moon = {
  ...dusk, magic:'#8dffff', glow:'#58bcff', bright:'#c6f5ff',
  cut:['#0963bb','#38acf8','#86f3ff','#f1ffff','#44e5ff','#207cfb','#3253be']
};
const eclipse = {
  ...dusk, magic:'#ffaff8', glow:'#de38ff', bright:'#ff7edd',
  cut:['#6b127b','#ca2cf2','#ff88ec','#fff1ff','#ca59ff','#8435db','#501375']
};
const fury = {
  ...dusk, magic:'#ff8eb3', glow:'#ff236d', bright:'#ff6482',
  cut:['#95135e','#ff348c','#ffadac','#fffceb','#ff61ab','#c50977','#600c71']
};

const TAU = Math.PI * 2;
const cache = new Map();

function paint(c, p) {
  function grad(x,y,u,v,colors) {
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));
    return g;
  }
  function shape(path,fill,stroke,w=1) {
    if (fill) { c.fillStyle=fill; c.fill(path); }
    if (stroke) { c.lineWidth=w; c.strokeStyle=stroke; c.stroke(path); }
  }
  const d=(data,...style)=>shape(new Path2D(data),...style);
  const poly=(v,...style)=>{
    const path=new Path2D();
    path.moveTo(v[0],v[1]);
    for (let i=2; i<v.length; i+=2) path.lineTo(v[i],v[i+1]);
    path.closePath(); shape(path,...style);
  };
  const oval=(x,y,rx,ry,...style)=>{
    const path=new Path2D();
    path.ellipse(x,y,rx,ry,0,0,TAU); shape(path,...style);
  };
  const mirror=(fn)=>{
    for (const side of [-1,1]) {
      c.save(); c.scale(side,1); fn(side); c.restore();
    }
  };
  return {c,p,d,poly,oval,mirror,grad,
    gold:r=>grad(-r,0,r,0,p.metal), stone:r=>grad(-r,0,r,0,p.stone),
    roof:r=>grad(-r,0,r,0,p.roof)};
}

function glow(c,x,y,r,color,amount=1,aspect=1) {
  c.save(); c.translate(x,y); c.scale(1,aspect); c.globalAlpha*=amount;
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,color); g.addColorStop(.4,color+'82'); g.addColorStop(1,color+'00');
  c.fillStyle=g; c.fillRect(-r,-r,r*2,r*2); c.restore();
}

function star(c,x,y,r,color,thin=1.38) {
  c.beginPath();
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4, l=j%2?r*.26:r;
    c.lineTo(x+l*Math.cos(a),y+l*Math.sin(a)*thin);
  }
  c.closePath(); c.fillStyle=color; c.fill();
}

function step(b,y,r,h,depth,fill) {
  const {p,d,oval,gold}=b;
  d(`M${-r},${y}v${h}h${2*r}v${-h}a${r} ${depth} 0 0 0 ${-2*r} 0Z`,fill,p.ink,1.55);
  oval(0,y+h,r,depth,gold(r),p.ink,1.1);
  oval(0,y+h,r-.9,depth*.86,null,p.edge,.8);
  d(`M${-r+.5},${y+.9}a${r-.5} ${depth} 0 0 1 ${2*r-1} 0`,null,p.edge,.85);
}

function foot(b,r) {
  const {c,p,poly,stone,gold}=b;
  c.save(); c.scale(r/55,r/55);
  step(b,2,55,5,8.7,stone(55));
  step(b,8,51,7,7.7,gold(51));
  step(b,15,47,7,7,stone(47));
  for(let j=-5;j<=5;j++){
    const x=j*8.6, y=11.1-Math.sqrt(1-(x/52)**2)*7.7;
    poly([x-1.9,y,x,y+2.35,x+1.9,y,x,y-2.35],j%2?p.joint:p.glow,p.shade,.65);
  }
  c.restore();
}

function arch(b,x,y,r,h,bars=false) {
  const {c,p,d,grad,gold}=b;
  c.save(); c.translate(x,y); c.scale(r/10,h/30);
  const a='M-10 0V15Q-10 23 0 30Q10 23 10 15V0Z';
  d(a,p.ink,p.joint,3.2); d(a,grad(0,28,0,0,p.arch),gold(10),2.1);
  d('M-8 2V15Q-8 22 0 27Q8 22 8 15V2',null,p.edge,.7);
  if (bars) {
    d('M0 25V1M-8 14L0 8L8 14M-8 17L0 11L8 17',null,p.ink,1.8);
    d('M0 25V1M-8 14L0 8L8 14',null,p.shade,.8);
    star(c,0,18,3,p.magic);
  } else {
    d('M0 26Q-7 17 -4 4L0 1L4 4Q7 17 0 26',p.magic);
    d('M0 24L-1 8L1 8Z',p.highlight);
  }
  c.restore();
}

function turret(b,x,y,s,spire=false) {
  const {c,p,d,mirror,poly,oval,stone,gold,roof}=b;
  c.save(); c.translate(x,y); c.scale(s,s);
  // Sloping buttresses, leaded windows and a fluted canopy.
  if (!spire) {
    step(b,-6,18,4,3,gold(18));
    step(b,-2,16.5,4,2.75,stone(16));
  }
  d('M-17 0L-14 12L-11 64L11 64L14 12L17 0Q0 -5 -17 0Z',stone(16),p.ink,2.3);
  mirror(()=>{
    d('M10 55L12 9L9 7L7 54Z',p.joint);
    d('M11 58L13 18',null,p.edge,1.35);
    d('M9 4L16 26L20 3Z',gold(19),p.ink,1.15);
  });
  arch(b,0,22,5.1,24);
  step(b,12,15,4,2.6,gold(15));
  step(b,50,13.5,5,2.4,gold(14));
  d('M-11 57L-16 66H16L11 57Q0 53 -11 57Z',stone(15),p.ink,1.3);
  for (let i=-1;i<=1;i++) poly([i*7-2.4,61,i*7,64.4,i*7+2.4,61,i*7,57.5],p.joint);
  step(b,64,16,4,2.4,gold(16));
  if (!p.dark) {
    d('M-19 67Q-6 74 0 110Q6 74 19 67Q11 62 0 65Q-11 62 -19 67Z',roof(15),p.ink,2);
    mirror(()=>{
      d('M0 108Q1 79 10 66L7 65Q2 72 0 108Z',p.edge);
      d('M0 108Q6 76 18 67Q10 63 0 65',null,p.edge,1.25);
    });
    d('M0 105V119',null,p.shade,2.3);
    oval(0,108,3,3,gold(3),p.ink,.85);
    star(c,0,116,4.3,p.edge);
    star(c,0,116,2.5,p.highlight);
  } else {
    d('M-18 65L-12 79L-7 76L0 118L7 76L12 79L18 65L0 59Z',roof(17),p.ink,2.6);
    d('M0 118L-7 76L0 62L7 76Z',roof(7),p.edge,1);
    d('M0 113L-1.8 78L0 70L1.8 78Z',p.magic);
    mirror(()=>{
      d('M6 68Q17 75 17 92L20 78L17 65L5 60Z',stone(17),p.ink,1.6);
      d('M6 64Q16 68 18 85',null,p.edge,1);
    });
  }
  if(spire) d('M0 78L-2.3 70L0 67L2.3 70Z',p.highlight);
  c.restore();
}

function body(b,core) {
  const {c,p,d,mirror,stone,gold,roof,grad}=b;
  if (core) {
    turret(b,0,38,1.15,true);
    turret(b,-41,16,1.13);
    turret(b,41,16,1.04);
  }
  foot(b,core?55:36);
  c.save();
  if (!core) c.scale(.68,.65);
  // Inlaid enamel drum crowned by a scalloped cornice.
  d('M-39 17L-31 30L-27 80H27L31 30L39 17Q0 5 -39 17Z',stone(37),p.ink,2.4);
  d('M-29 78L-27 57Q0 43 27 57L29 78Z',roof(30),p.ink,1.55);
  arch(b,0,20,13,33,true);
  step(b,16,36,4,5.8,gold(36));
  mirror(()=>{
    d('M15 18L19 51L15 68L28 58L30 36L40 17L29 13Z',grad(15,0,36,0,p.stone),p.ink,1.6);
    d('M18 18L23 50L21 60L27 55L28 37L32 16Z',grad(18,0,32,0,p.metal),p.shade,1.2);
    d('M21 24L24 45L28 24L25 18Z',p.joint,p.edge,.9);
    d('M25 38L24 26L25 24L26 26Z',p.magic);
    if (p.dark) {
      d('M29 21L34 42L40 51L39 29L45 19L36 14Z',grad(29,0,43,0,p.stone),p.ink,1.5);
      d('M31 21L39 47L36 23L40 18Z',p.joint,p.shade,.9);
      d('M32 22L38 40L35 21Z',p.magic);
    } else {
      d('M30 19L36 35L43 20L36 15Z',grad(30,0,43,0,p.roof),p.ink,1.3);
      d('M30 19L36 35L43 20',null,p.edge,1.3);
    }
  });
  d('M-34 72Q0 62 34 72L30 58Q16 57 0 43Q-16 57 -30 58Z',gold(32),p.ink,2);
  d('M-30 68Q0 59 30 68L27 61Q13 59 0 48Q-13 59 -27 61Z',roof(28),p.shade,1);
  d('M0 63L-6 54L0 43L6 54Z',gold(6),p.ink,1.2);
  d('M0 59L-3 54L0 48L3 54Z',p.glow,p.highlight,1);
  c.restore();
}

function wings(b) {
  const {c,p,d,mirror,grad}=b;
  mirror(()=>{
    if (!p.dark) {
      // Three layered feathers with rolled gold leading edges.
      d('M19 -17Q17 4 35 10Q50 15 61 32Q63 14 55 7L59 9Q57 -4 48 -8L54 -8Q48 -22 24 -24Z',
        grad(15,-10,52,15,p.metal),p.ink,2.5);
      d('M22 -12Q22 3 38 9Q49 14 59 26Q57 8 42 3L55 7Q52 -5 35 -10L49 -9Q41 -19 24 -21Z',
        grad(30,10,44,-14,['#fff9dc','#fffaff','#ffd9d9','#e5899d']),p.shade,1.1);
      d('M25 -10Q34 -2 42 3M25 -13Q30 -11 36 -10',null,'#e8ad80',1.2);
      d('M31 -5Q53 8 57 21M36 -5L51 3',null,'#fffdf0',1.55);
      d('M14 -18Q31 -19 41 -8Q37 -23 21 -29L14 -25Z',
        grad(21,-25,36,-10,p.metal),p.ink,1.6);
    } else {
      d('M17 2L40 16Q56 24 62 39Q66 14 53 0L62 7L50 -10L53 -15L40 -12L29 -24L18 -17Z',
        grad(45,20,32,-23,['#434297','#231443','#8c35c5','#170e37']),p.ink,2.8);
      d('M34 10Q53 20 61 33Q60 12 46 0L56 3Q46 -7 40 -7L27 -18Z',p.line,p.edge,1.2);
      d('M35 7Q45 10 57 24L42 -2L47 0L30 -13Z',p.bright);
      d('M26 -4L41 5L50 13L41 -4L47 -3L30 -18Z',p.ink);
      d('M12 -18Q43 -11 53 5Q44 -25 16 -33Z',grad(33,-24,47,3,p.stone),p.ink,2);
      d('M20 -25Q41 -19 50 0',null,p.magic,1.1);
    }
  });
}

function cradle(b,core) {
  const {c,p,d,gold,oval,poly,mirror}=b;
  c.save(); c.translate(core?2.7:2,core?101:70);
  if(!core) c.scale(.66,.66);
  c.save();
  if(core) c.scale(1,.81);
  wings(b);
  c.restore();
  glow(c,0,-8,49,'#100921',.87,.96);
  oval(0,0,33,34,p.joint,p.ink,2.6);
  oval(0,0,31,32,gold(31),p.edge,1.2);
  oval(0,0,27,28,p.ink,p.shade,1.7);
  oval(0,-1,24,25,null,p.edge+'9a',.95);
  d('M-30 8Q-27 25 -6 30M17 -24Q27 -17 30 -3',null,p.highlight,1.8);
  for(let i=0;i<16;i++) {
    c.save(); c.rotate(i*TAU/16);
    poly([-1,29,0,31.5,1,29,0,28],i%2?p.shade:p.highlight);
    d('M0 24V21M4 23L3.7 22',null,p.edge+'b8',.9);
    c.restore();
  }
  mirror(()=>{
    d('M5 -27Q32 -23 34 9L38 -2L42 2Q38 -30 8 -37Z',gold(39),p.ink,1.9);
    d('M8 -31Q32 -25 36 0',null,p.highlight,1.5);
    d('M4 33Q20 30 23 46L26 30L20 24L7 25Z',gold(26),p.ink,1.7);
    poly([20,30,23,39,23,31,20,28],p.glow);
  });
  d('M0 -23L-11 -30L0 -44L11 -30Z',gold(10),p.ink,1.8);
  star(c,0,-32,5,p.highlight);
  d('M0 49L-10 30L0 23L10 30Z',gold(10),p.ink,1.8);
  d('M0 43L-4 31L0 28L4 31Z',p.glow,p.highlight,1);
  c.restore();
}

function rubble(b,core) {
  const {c,p,d,poly,grad,gold,oval}=b;
  c.save(); if(!core)c.scale(.65,.65);
  foot(b,52);
  d('M-42 18L-44 37L-34 31L-30 42L-20 32L-13 35L-7 28L5 32L14 24L25 30L31 47L37 32L41 19Q0 8 -42 18Z',
    grad(0,14,0,37,[p.joint,'#494155','#241c39']),p.ink,2);
  d('M-43 36L-34 30L-30 41L-20 31L-13 34L-7 27L5 31M19 27L25 30L31 46',null,p.shade,2);
  for(let i=-3;i<=3;i++) {
    const x=i*13.5, y=11+4*Math.cos(i*1.5), a=Math.sin(i*3.8);
    c.save(); c.translate(x,y); c.rotate(.6*a);
    poly([-9,-3,-7,6,1,13,8,5,10,-2,1,-5],i%2?p.shade:p.joint,p.ink,1.7);
    poly([-7,6,1,13,8,5,0,3],i%2?gold(8):'#766276');
    c.restore();
  }
  // A twisted brass bezel, sheared buttress and separated crystal facets.
  d('M-35 17L-40 39L-32 34L-31 42L-24 39L-27 29L-21 31L-20 17Z',
    grad(-38,36,-21,27,p.stone),p.ink,1.5);
  d('M-32 19L-34 32L-29 29L-30 18M-40 39L-32 34L-31 42L-24 39',null,p.edge,1.25);
  d('M-28 27Q-10 3 19 14L24 22L20 19L18 23Q-7 12 -24 31Z',gold(20),p.ink,1.6);
  oval(0,10,26,5,'#1d112b98');
  for(const [x,y,a,s] of [[-10,16,.32,1],[8,12,-.53,.8],[25,9,-1.16,.56],[-38,5,1.1,.42],[42,24,-.5,.3],[-4,2,1.44,.3]]){
    c.save(); c.translate(x,y); c.rotate(a); c.scale(s,s);
    poly([-9,1,-5,12,0,9,4,23,11,7,5,-1],grad(-4,15,4,0,p.cut),p.ink,2.1);
    poly([4,22,0,8,4,1,10,7],p.cut[6]);
    poly([-8,1,-5,10,-2,8],p.magic);
    d('M-6 11L-1 8L4 21L5 10L10 7',null,p.highlight,1.45);
    c.restore();
  }
  d('M-29 1L-20 6L-13 2M20 29L28 32L25 22L34 27',null,p.ink,2);
}

// Fissures are split into a shadow, a light-catching edge and a hot interior.
function split(b,line,width,hot=false) {
  const {c,d,p}=b;
  c.save(); c.translate(-.65,.7); d(line,null,p.highlight+'d9',width+.45); c.restore();
  d(line,null,'#1d1029',width);
  if(hot)d(line,null,'#ff894a',width*.38);
}

function weather(b,core,damage) {
  const {c,p,d,grad}=b;
  const s=core?1:.66;
  c.save(); c.scale(s,s);
  d('M-42 18Q-8 6 42 18Q0 1 -42 18M-51 11Q0 -4 51 11Q0 -9 -51 11','#23143d88');
  d('M-38 17Q-27 14 -15 14M-48 8Q-40 6 -27 5',null,p.highlight,1.15);
  d('M-12 19L-11 36L-8 40L-8 23ZM9 20L7 37L11 33L12 21Z',p.ink+'70');
  if(damage){
    split(b,'M-39 18L-30 23L-33 32L-24 36L-27 48M-33 32L-39 34',3.3,damage>1);
    if(damage>1)split(b,'M8 11L17 21L12 27L24 35L21 44L34 52M24 35L33 32L38 36',4,damage>2);
    if(damage>2)split(b,'M-24 2L-20 11L-11 12L-10 24L-2 30L-7 43L0 52M-2 30L4 29',3.5,true);
  }
  c.restore();
  if(!damage)return;
  c.save(); c.translate(core?2.7:2,core?101:70); c.scale(s,s);
  split(b,'M30 19L26 12L34 5L31 0L40 -5L38 -12M34 5L48 9',3.3,damage>1);
  if(damage>1) {
    split(b,'M-47 12L-41 4L-32 1L-35 -8L-22 -17L-27 -24M-35 -8L-48 -10',3.8,true);
    d('M36 -10L42 -3L44 -7L49 4L55 3L52 -18L37 -21Z',
      grad(41,4,47,-19,['#2d1726','#12112d','#27133a00']));
  }
  if(damage>2){
    split(b,'M-15 29L-4 27L-1 38L8 43L13 35M-8 -34L2 -27L5 -20',4,true);
    d('M-33 -16L-43 -11L-42 -5L-52 2L-54 -16L-34 -21Z','#271629');
  }
  c.restore();
}

function chipEdges(b,core,damage) {
  // Only run destination-out on our isolated sprite, never on the battlefield.
  const {c,d}=b;
  c.save(); c.translate(core?2.7:2,core?101:70); if(!core)c.scale(.66,.66);
  c.globalCompositeOperation='destination-out';
  d('M45 35L51 11L47 6L55 8L52 -2L62 -8L74 -3V46Z','#000');
  if(damage>2){
    d('M-72 -24L-55 -15L-49 -12L-52 -2L-44 3L-49 11L-41 14L-53 20L-48 36H-72Z','#000');
    d('M-22 56L-16 40L-4 45L2 37L6 41L17 37L11 61Z','#000');
  }
  c.restore();
}

function architecture(c,p,core,damage,isolated=false) {
  const b=paint(c,p);
  c.save();
  c.lineJoin='round'; c.lineCap='round';
  if(damage===4) rubble(b,core);
  else {
    body(b,core);
    cradle(b,core);
    if(isolated){
      c.globalCompositeOperation='source-atop';
      const r=core?66:45;
      c.fillStyle=b.grad(-r,109,r,48,['#ffe9bd28','#feeac000','#180a262b']);
      c.fillRect(-r,-10,2*r,192);
      if(damage){
        c.fillStyle=['','#23112c12','#1f123034','#1908245e'][damage];
        c.fillRect(-r,-10,2*r,192);
      }
    }
    weather(b,core,damage);
    if(isolated && damage>=2)chipEdges(b,core,damage);
  }
  c.restore();
}

function sprite(p,core,damage) {
  const key=Number(p.dark)*10+Number(core)*5+damage;
  if (cache.has(key)) return cache.get(key);
  const x=core?72:48, y=10, w=2*x, h=damage===4?68:core?194:126, ratio=2.5;
  const make=()=>{
    if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(w*ratio,h*ratio);
    if(typeof document==='undefined')return null;
    const el=document.createElement('canvas'); el.width=w*ratio; el.height=h*ratio;
    return el;
  };
  const img=make();
  if(!img)return null;
  const g=img.getContext('2d');
  g.setTransform(ratio,0,0,ratio,x*ratio,y*ratio);
  architecture(g,p,core,damage,true);
  const entry={img,x,y,w,h,flash:null,make};
  cache.set(key,entry);
  return entry;
}

function tower(c,p,core,damage,hit) {
  const s=sprite(p,core,damage);
  if(!s) {architecture(c,p,core,damage); return;}
  c.drawImage(s.img,-s.x,-s.y,s.w,s.h);
  if(hit>0) {
    if(!s.flash) {
      s.flash=s.make();
      const g=s.flash.getContext('2d');
      g.drawImage(s.img,0,0);
      g.globalCompositeOperation='source-in';
      g.fillStyle='#fff9f6'; g.fillRect(0,0,s.flash.width,s.flash.height);
    }
    c.save(); c.globalAlpha*=hit*.78; c.drawImage(s.flash,-s.x,-s.y,s.w,s.h); c.restore();
  }
}

function streamer(b,x,y,scale,t) {
  const {c,d,p,grad}=b, wave=Math.sin(t*3.6)*3;
  c.save(); c.translate(x,y); c.scale(scale,scale);
  d(`M0 0C-15 7 -23 ${-11+wave} -43 ${-4+wave}L-35 ${-12+wave}L-41 ${-20+wave}C-21 ${-26+wave} -15 -6 0 -14Z`,
    grad(-44,0,0,0,p.roof),p.ink,1.5);
  d(`M-1 -2Q-10 1 -19 -4T-39 ${-7+wave}M-1 -11C-17 -5 -22 ${-22+wave} -37 ${-18+wave}`,null,p.edge,.95);
  star(c,-12,-6,3.2,p.highlight);
  c.restore();
}

function flame(b,x,y,s,t) {
  const {c,p,d}=b, a=Math.sin(t*6.5)*5;
  c.save(); c.translate(x,y); c.scale(s,s);
  glow(c,0,9,17,p.magic,.57,1.3);
  d(`M0 0Q-12 4 -5 19L-4 13Q3 18 ${a} 30Q10 17 6 13L9 16Q10 2 0 0`,'#536affba',p.magic,1.1);
  d(`M0 0Q-8 6 ${a} 20Q1 10 5 12Q7 4 0 0`,p.magic);
  d('M0 1Q-3 4 1 10Q5 3 0 1',p.highlight);
  c.restore();
}

function gem(b,t,fire,hit,damage) {
  const {c,p,poly,d,grad}=b;
  const pulse=.5+.5*Math.sin(t*2.8);
  glow(c,0,0,39,p.glow,.61+.26*pulse);
  c.save();
  c.translate(-fire*5,1.35*Math.sin(t*2.6));
  c.scale(1+.04*pulse+fire*.12,1+.04*pulse);
  const a=p.cut, slant=2.8*Math.sin(t*1.6);
  poly([0,28,-17,11,-19,-4,0,-28,19,-4,17,11],grad(0,27,0,-28,a),p.highlight,1.75);
  poly([0,27,-16,11,slant-8,8],a[3]);
  poly([0,27,slant-8,8,slant+8,8],a[2]);
  poly([0,27,slant+8,8,16,11],a[4]);
  poly([-16,11,-18,-4,slant-9,-6,slant-8,8],a[4]);
  poly([16,11,18,-4,slant+9,-6,slant+8,8],a[5]);
  poly([-18,-4,0,-27,slant-9,-6],a[5]);
  poly([18,-4,0,-27,slant+9,-6],a[0]);
  poly([slant-9,-6,0,-27,slant+9,-6],a[1]);
  poly([slant-8,8,slant-9,-6,slant+9,-6,slant+8,8],
    grad(-9,8,8,-6,[a[1],a[5],a[0]]));
  poly([slant+8,8,0,26,9,13],'#fffff86d');
  poly([slant-9,-6,0,-27,slant+1,-6],'#fff9e736');
  d(`M-16 11L${slant-8} 8H${slant+8}L16 11M-18 -4L${slant-9} -6H${slant+9}L18 -4`,null,'#fff6fa98',1);
  glow(c,slant,0,14,p.magic,.86);
  star(c,slant,0,6.8+pulse*1.7,p.star,1.8);
  star(c,-11,14,3.7*(1-pulse*.65),p.highlight);
  if(damage) {
    split(b,'M-17 11L-7 10L-10 3L-3 1',2.6,damage>1);
    if(damage>1)split(b,'M18 -4L9 -2L6 -9L1 -9L-3 -22M6 -9L11 -13',3.1,damage>2);
    if(damage>2) {
      poly([0,28,-6,15,2,9,-2,4,11,7,8,14,15,12],p.ink);
      split(b,'M0 27L4 14L-3 8L1 2L-3 1L2 -9',3.6,true);
    }
  }
  if(fire+hit>0) {
    glow(c,3,0,48,p.star,Math.min(1,fire+hit));
    c.globalAlpha*=fire; star(c,15,0,28*fire,p.star,.48);
  }
  c.restore();
}

function emberTrail(b,t,x,y,s,down) {
  const {c,p,oval}=b;
  c.save(); c.translate(x,y); c.scale(s,s);
  glow(c,0,0,down?15:22,down?p.glow:'#ff743c',.55+.22*Math.sin(t*7));
  for(let i=0;i<6;i++){
    const f=(t*(down?.29:.47)+i*.62)%1, dx=7*Math.sin(i*11+f*3)-6*f;
    c.save(); c.globalAlpha*=1-f;
    if(i%2===0)oval(dx,8+f*38,3+f*6,4+f*7,'#2413308a');
    else star(c,dx,f*46,down?1.7:2.6,down?p.magic:'#ffb65a',1.6);
    c.restore();
  }
  c.restore();
}

function armor(b,core,t) {
  const {c,p,mirror,d,grad}=b;
  c.save(); if(!core)c.scale(.72,.72);
  mirror(()=>{
    const steel=grad(22,9,45,33,['#354776','#d3faff','#6087ab','#f4fdff','#254d72']);
    d('M17 20L30 47L36 39L47 47L42 16L27 9Z',steel,p.ink,2);
    d('M21 20L31 40L35 32L43 40L39 19L28 14Z','#203455',p.highlight,1.1);
    d('M23 22L31 33L34 27L39 32L37 21L28 16Z',steel);
    d('M27 23L31 28L35 23L30 19Z','#63ffdc',p.highlight,.9);
    glow(c,31,23,12,'#3fffc2',.36+.2*Math.sin(t*4));
    d('M17 17L28 11L42 16L32 6L23 7Z',steel,p.ink,1.4);
  });
  c.restore();
}

function crest(b,t,twist,enraged,core) {
  const {c,p,d,oval,grad}=b;
  c.save(); c.translate(0,(core?56:48)+1.4*Math.sin(t*2));
  if(!core)c.scale(.87,.76);
  glow(c,0,0,40,p.glow,.82);
  if(twist===6) {
    d('M-21 12Q-10 -12 0 10Q10 -12 21 12Q21 -7 0 -12Q-21 -7 -21 12Z',
      grad(0,-12,0,10,[p.glow,p.magic,p.highlight]),p.ink,1.8);
    star(c,0,6,8,p.highlight);
  } else if(twist===7) {
    d('M-26 16L-10 4L0 13L10 4L26 16L17 -4L0 -11L-17 -4Z',p.ink,p.magic,1.5);
    d('M-14 0Q0 14 14 0Q0 -13 -14 0Z',p.glow,p.edge,1.4);
    oval(0,0,4.3,7,p.ink); oval(0,1,1.05,3.8,p.highlight);
  } else {
    d('M-19 11L-6 2L0 18L6 2L19 11L14 -7Q0 -2 -14 -7Z',b.gold(19),p.ink,1.8);
    d('M0 12L-4 1L0 -2L4 1Z',p.glow,p.highlight,1);
  }
  if(enraged) {
    star(c,0,0,6+2*Math.sin(t*6),'#ffeb88');
    b.mirror(()=>d('M13 0L28 5L25 -1L35 0L18 -10L6 -11Z',p.glow,p.highlight,1.15));
  }
  c.restore();
}

function shield(b,h,t) {
  const {c,p,oval,grad,d}=b;
  c.save(); c.scale(h/180,h/180); c.translate(0,82);
  const glass=grad(-63,53,68,-55,[p.magic+'42',p.magic+'09',p.magic+'08',p.magic+'40']);
  oval(0,0,75,95,glass,p.magic+'ef',1.7);
  oval(0,0,73,92,null,p.highlight+'a6',.85);
  c.save();
  c.scale(75,95);
  const shell=c.createRadialGradient(0,0,.58,0,0,1);
  shell.addColorStop(0,p.magic+'00'); shell.addColorStop(.77,p.magic+'14'); shell.addColorStop(1,p.magic+'a5');
  oval(0,0,1,1,shell);
  c.restore();
  c.save(); c.scale(.79,1); c.rotate(t*.4);
  c.strokeStyle=p.magic; c.lineWidth=1.25;
  for(let i=0;i<6;i++) {
    c.rotate(TAU/6);
    c.beginPath(); c.arc(0,0,89,.06,.52); c.stroke();
    d('M91 2L81 18L72 19L67 31L73 42L70 50M81 18L84 28L78 41L73 42',null,p.magic+'77',1);
    star(c,94,0,4.5,p.highlight,1.1);
  }
  c.restore();
  d('M-68 32Q-59 68 -28 83Q-59 57 -68 32M50 -63Q72 -43 70 -11Q66 -42 50 -63',p.highlight+'cd');
  glow(c,0,-49,19,p.magic,.7);
  d('M0 -65L-13 -53V-40L0 -36L13 -40V-53Z',p.joint,p.magic,1.7);
  d('M-5 -49V-45A5 5 0 0 0 5 -45V-49',null,p.highlight,2.4);
  d('M-7 -48H7V-56H-7Z',p.highlight);
  d('M-1 -50H1V-54H-1Z',p.joint);
  c.restore();
}

function exposed(b,t) {
  const {c,p,d}=b;
  c.save(); c.translate(0,33);
  glow(c,0,0,28,'#ff693d',.55+.27*Math.sin(4*t));
  d('M0 -14L-12 -4V8L0 13L12 8V-4Z','#4b1833','#ffb56c',1.6);
  d('M-4 0V6C-4 15 8 15 8 8',null,'#ffe7b5',2.7);
  d('M-7 1H7V-7H-7Z','#ffb85b',p.highlight,1.15);
  d('M-1 -1H1V-5H-1Z',p.joint);
  c.restore();
  c.save(); c.translate(2.7,101);
  const drift=2.3*Math.sin(t*4);
  b.mirror(()=>{
    c.translate(drift,0);
    d('M26 11L21 3L25 0L21 -3L26 -11L32 0Z','#ff7e47','#fff1b4',1);
  });
  c.restore();
}

export function drawFort(ctx,type,team,x,y,h,pose={}) {
  const core=type==='core', ref=core?180:112, scale=h/ref;
  const {time:t=0,hp=1,hit=0,fire=0,boss=false,locked=false,
    twist=0,enraged=false,reinforced=false}=pose;
  const base=team===1?dawn:dusk;
  const p=team===1?dawn:enraged?fury:twist===6?moon:twist===7?eclipse:dusk;
  const broken=hp<=0, damage=broken?4:hp<=.25?3:hp<=.50?2:hp<=.75?1:0;
  if(!(h>0))return;
  ctx.save();
  ctx.translate(x,y); ctx.scale(team*scale,-scale);
  ctx.lineCap='round'; ctx.lineJoin='round';
  const b=paint(ctx,p), gx=core?2.7:2, gy=core?101:70, s=core?1:.66;
  glow(ctx,0,0,75*s,'#100920',.88,.21);
  b.oval(0,-2,53*s,8*s,'#17102c80');
  if(!broken) {
    glow(ctx,gx,gy,s*87,p.glow,boss?.65:.34,1.13);
    if(enraged) {
      const beat=1+.07*Math.sin(t*6);
      glow(ctx,gx,gy,79*s*beat,'#ff1548',.82,1.2);
      flame(b,-51*s,gy-8*s,1.6*s,t); flame(b,52*s,gy-8*s,1.7*s,t+1.4);
    }
    if(p.dark) {
      if(core) {
        flame(b,-41,144,.97,t); flame(b,41,134,.85,t+1.4);
      } else flame(b,gx,gy+39*s,.89*s,t+.6);
    } else {
      if(core) {streamer(b,0,162,.92,t); streamer(b,-41,137,.62,t+1.5);}
      else streamer(b,gx-14*s,gy+39*s,.74*s,t+2.6);
    }
  }
  ctx.save();
  if(hit>0)ctx.translate(-hit*2,hit*Math.sin(51*t)*1.5);
  tower(ctx,base,core,damage,hit);
  if(!broken) {
    if(reinforced)armor(b,core,t);
    if(damage>=2)emberTrail(b,t,36*s,gy-5*s,s,false);
    if(damage>=3)emberTrail(b,t+.72,-28*s,28*s,s,false);
    ctx.translate(gx,gy); ctx.scale(s,s);
    gem(b,t,fire,hit,damage);
    if(boss)crest(b,t,twist,enraged,core);
    for(let j=0;j<5;j++) {
      const a=j*2.4+t*.48, r=1.6+1.5*Math.sin(3*t+j*1.6);
      star(ctx,Math.sin(a)*47,Math.cos(a)*39,r,p.star);
    }
  } else emberTrail(b,t,-10*s,24*s,s,true);
  ctx.restore();
  if(locked&&!broken)shield(b,ref,t);
  else if(core&&!broken&&pose.locked===false)exposed(b,t);
  ctx.restore();
}

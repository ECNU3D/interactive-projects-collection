import * as T from 'three';
import {PI,TAU,random,canvasMap,mesh,group,box,rod,link,ball,batch} from './art.js';

// Distant city, clouds and water are painted in a single orthographic layer.
// Coordinates here are 100 pixels per metre, with the origin at board centre.
function skyline(){
  return canvasMap(2880,1840,(c,w,h)=>{
    const R=random(32303),W=w/2,H=h/2;
    c.translate(W,H);
    function gradient(y,dy,stops){
      const g=c.createLinearGradient(0,y,0,y+dy);
      stops.forEach(([a,color])=>g.addColorStop(a,color));
      return g;
    }
    function dot(x,y,r,color){
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
    }
    function halo(x,y,r,col){
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
      dot(x,y,r,g);
    }
    function line(x,y,u,v,col,weight=1){
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);
      c.strokeStyle=col;c.lineWidth=weight;c.stroke();
    }
    function rect(x,y,b,d,col){c.fillStyle=col;c.fillRect(x,y,b,d)}
    const water=-68;
    rect(-W,-H,w,h,gradient(-475,420,[
      [0,'#171851'],[.31,'#34327f'],[.45,'#7152b0'],[.63,'#ec83af'],[.76,'#ffbb81'],[.88,'#f494ac'],[1,'#3b4594']
    ]));
    halo(670,-154,241,'#ff925365');
    for(let i=0;i<630;i++){
      const x=R()*w-W,y=-247-R()*493,r=.37+R()**4*1.22;
      if(r>1.15){
        halo(x,y,r*6,'#ade6ff7e');
        line(x,y-r*3,x,y+r*3,'#d5f6ffe8',.9);
        line(x-r*2.2,y,x+r*2.2,y,'#fff5dcde',.86);
      }
      dot(x,y,r,R()<.5?'#ffdfb3e8':'#d2ebffe0');
    }
    // Broken, warm rims on the lower edges of lavender clouds.
    for(let i=0;i<42;i++){
      const x=R()*w-W,y=-336+R()*164,s=.25+.81*R(),width=60+R()*124;
      const layers=[];
      for(let j=0;j<15;j++){
        const f=j/14;
        layers.push([x+f*width,y-s*(R()*4+Math.sin(f*PI)*R()*14),s*(12+R()*32),s*(2+R()*6)]);
      }
      for(const [shift,color] of [[2.7,'#ffb7ac77'],[0,y< -249?'#59469fdb':'#bb65a3cf']]){
        c.beginPath();
        for(const [a,b,rx,ry] of layers){c.moveTo(a+rx,b+shift);c.ellipse(a,b+shift,rx,ry,-.05,0,TAU)}
        c.fillStyle=color;c.fill();
      }
    }
    dot(801,-279,31,'#fff8bb');halo(801,-279,70,'#ffedba5c');
    for(let i=0;i<3;i++){
      c.beginPath();c.moveTo(-W,water);
      for(let x=-W;x<W+15;x+=14)c.lineTo(x,-150+i*16+10*Math.sin(x*.017+i*3)+7*Math.cos(x*.035+i)+R()*7);
      c.lineTo(W,water);c.closePath();c.fillStyle=['#ac70a5','#77569b','#4b428e'][i];c.fill();
    }
    rect(-W,water,w,H-water,gradient(water,180,[[0,'#8c5db0'],[.28,'#5a4ba1'],[1,'#253071']]));
    for(let i=0;i<1200;i++){
      const x=R()*w-W,y=water+R()*142;
      rect(x,y,2+R()*24,.65,R()<.75?'#89aafb6c':'#efacdc9e');
    }
    for(let i=0;i<126;i++){
      const x=R()*w-W,r=18+89*R(),col=R()<.47?'#ffe4a6ab':'#ed83cbaf';
      for(let j=0;j<24;j++){
        const f=R();
        rect(x+f*R()*8,water+f*r,1.4+8*R(),.92,col);
      }
    }
    const windows=['#ffe8b4','#ffb07b','#a0e7ff','#e2bcff','#869deb'];
    // Two ranks of lights on the far shore.
    for(let k=0;k<2;k++){
      for(let x=-W;x<W;){
        const a=6+R()*21,d=(19+R()**2*80)*(k?.5:1),y=water-d;
        rect(x,y,a,d,k?'#3c428b':'#60599f');
        for(let j=x+2;j<x+a-2;j+=4.3)for(let l=y+3;l<water;l+=5.1){
          if(R()<.54)rect(j,l,2.1,1.4,windows[Math.floor(R()*5)]);
        }
        if(d>61){
          rect(x+2,y-5,a*.6,5,'#5a5399');line(x+5,y-18,x+5,y-4,'#524791',1.4);
          dot(x+5,y-18,1.4,'#ff847f');
        }
        x+=a+.7+R()*2;
      }
    }
    for(let x=-W;x<W;x+=3)rect(x,water-2,2,1.7,R()<.85?'#ffe09e':'#ffc1ed');
    // Long parabolic bridge lights behind the closer buildings.
    for(let j=-5;j<=5;j++){
      const x=j*261+73;
      rect(x-3,-91,6,100,'#252558');
      dot(x,-91,2.3,'#ffd3ae');
      for(let i=0;i<=261;i+=6){
        const f=i/261,y=-91+75*4*f*(1-f);
        if(i%12===0)line(x+i,y,x+i,-8,'#47478e',1.6);
        dot(x+i,y,1.6,'#ffcf8c');
      }
      rect(x-2,-10,262,7,'#282455');rect(x,-10,261,2,'#ffbd8d');
    }
    // Near shore: stepped office towers with gridded glass, rooftop plant
    // rooms, aviation beacons, lit window strips and a scattering of signs.
    for(let layer=0;layer<3;layer++){
      for(let x=-W;x<W;){
        const a=(18+R()*38)*(1+layer*.39),y=-32+layer*107+(2*R()-1)*(60+23*layer);
        const palette=[['#59499c','#47428d','#393b8b'],['#383782','#272660','#2c3279'],['#20204f','#18214f','#171b42']][layer];
        const shade=palette[Math.floor(R()*3)],top=layer?'#525493':'#977cbb';
        const s=.22*a;
        rect(x,y,a,H-y,shade);
        rect(x,y,s,H-y,'#150f4160');
        rect(x,y,a,3,top);
        if(R()<.66){
          rect(x+s,y-7,a*.55,8,shade);rect(x+s,y-7,a*.55,1.5,top);
          if(R()<.5){
            line(x+s+6,y-6,x+s+6,y-23,shade,2.5);
            dot(x+s+6,y-23,1.9,'#ff8f99');halo(x+s+6,y-23,7,'#ff648792');
          }
        }
        const stride=4.9+layer*2.6,main=windows[Math.floor(R()*5)],strips=R()<.3;
        for(let l=y+8;l<Math.min(H,y+450);l+=stride+2){
          if(strips){
            rect(x+s+3,l,a-s-6,2,R()>.43?main+'c2':'#a6a4e233');
          }else{
            for(let j=x+s+3;j<x+a-4;j+=stride){
              const lit=R()>.47;
              rect(j,l,stride*.55,stride*.52,lit?(R()<.75?main:windows[Math.floor(R()*5)])+'cd':'#b7b8fc22');
            }
          }
          if(R()<.4)rect(x+2,l,s*.63,2,'#ffa7bd86');
        }
        if(a>43&&R()<.27){
          const neon=['#fc79b7','#55ebff','#ffac82'][Math.floor(R()*3)];
          const right=x+a-2;
          rect(right-7,y+12,8,43,neon);
          for(let j=0;j<5;j++)rect(right-5,y+15+j*8,4,5,'#fff9dd');
          halo(right-3,y+26,27,neon+'91');
        }
        x+=a+1+R()*8;
      }
    }
    rect(-W,-100,w,H+100,gradient(-100,524,[[0,'#2925610a'],[.4,'#11164a27'],[1,'#0c1039e9']]));
  });
}


// Neon landmarks stand in front of the bay. Each gondola hangs upright
// while its axle travels along the edge of the wheel.
function landmarks(p){
  const pane=(map,w,h,x,y,z)=>mesh(p,new T.PlaneGeometry(w,h),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z);
  const x=-5.18,y=1.92;
  const wheel=canvasMap(512,512,c=>{
    c.translate(256,256);
    const ring=(r,col,l)=>{
      c.beginPath();c.arc(0,0,r,0,TAU);c.strokeStyle=col;c.lineWidth=l;c.stroke();
    };
    ring(218,'#524e9f',17);ring(211,'#f7a5bd',5);ring(224,'#53deff',4);
    ring(172,'#7b5599',6);ring(174,'#ffd3b5',2.5);
    const cols=['#ffbd75','#ff85b0','#ffc5f6','#83eeff'];
    for(let i=0;i<18;i++){
      c.rotate(TAU/18);
      c.beginPath();c.moveTo(0,-218);c.lineTo(0,0);
      c.strokeStyle='#65488e';c.lineWidth=7;c.stroke();
      c.strokeStyle=cols[i%4];c.lineWidth=2;c.stroke();
      for(const k of [-1,1]){
        c.beginPath();c.moveTo(0,-173);c.lineTo(k*73,-204);
        c.strokeStyle='#be88ba';c.lineWidth=2;c.stroke();
      }
      c.fillStyle=cols[i%4];
      for(let j=0;j<4;j++){
        const a=j*TAU/72;
        c.beginPath();c.arc(Math.sin(a)*217,-Math.cos(a)*217,3.8,0,TAU);c.fill();
      }
    }
    ring(39,'#443884',17);ring(38,'#ffa5b6',6);
    ring(18,'#ffe497',22);
  });
  const xc=pane(wheel,2.36,2.36,x,y,.24);
  const tower=canvasMap(296,640,c=>{
    c.translate(148,0);
    function line(x,y,u,v,col,l){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=l;c.stroke()}
    const orange='#ffad82',pink='#fc6e8f';
    line(0,42,0,126,'#9f446d',12);
    for(let j=0;j<5;j++)line(0,40+j*17,0,55+j*17,j%2?pink:'#ffedb9',8);
    for(let y=124;y<610;y+=18){
      const x=5+(y-108)*(y-108)*.00058;
      for(const s of [-1,1]){
        line(s*x,y,s*(x+1+(y-124)*.019),y+19,'#9f446d',8);
        line(s*x,y,s*(x+1+(y-124)*.019),y+19,y<256?pink:orange,4.2);
      }
      if(y>168){
        line(-x,y,x,y,'#ae4067',4);
        line(-x,y,x,y+18,orange,3);line(x,y,-x,y+18,pink,3);
      }
    }
    for(const [y,w] of [[147,40],[268,92]]){
      c.fillStyle='#7d3664';c.fillRect(-w/2,y,w,24);c.fillStyle='#ffc585';
      c.fillRect(-w/2-2,y,w+4,6);c.fillRect(-w/2-2,y+20,w+4,5);
      for(let k=0;k<w-7;k+=8)c.fillRect(-w/2+3+k,y+9,5,7);
    }
    c.fillStyle='#fff1c9';c.shadowColor='#ff8787';c.shadowBlur=28;
    c.beginPath();c.arc(0,37,7.5,0,TAU);c.fill();
  });
  pane(tower,1.57,3.39,5.27,1.68,.17);
  const brace=group(p),chairs=[];
  for(const s of [-1,1]){
    link(brace,0x764478,.038,[x,y,.22],[x+s*.60,y-1.69,.22]);
    link(brace,0xffb483,.01,[x,y,.28],[x+s*.60,y-1.69,.28]);
  }
  batch(brace,false,false);
  const cabins=canvasMap(128,128,c=>{
    c.fillStyle='#563c80';c.beginPath();c.roundRect(7,12,114,106,35);c.fill();
    c.fillStyle='white';c.beginPath();c.roundRect(14,20,100,85,27);c.fill();
    c.fillStyle='#2e3575';c.fillRect(23,37,37,36);c.fillRect(68,37,37,36);
    c.fillStyle='#fff6ba';c.fillRect(26,40,31,26);c.fillRect(71,40,31,26);
  });
  for(let i=0;i<18;i++){
    const o=pane(cabins,.186,.186,x,y,.30);
    o.material.color.setHex([0xffb984,0xff91d4,0xb6baff,0x79f3ff][i%4]);chairs.push(o);
  }
  return t=>{
    const a=t*.069;
    xc.rotation.z=a;
    chairs.forEach((o,i)=>{
      const f=a+TAU*i/18;
      o.position.set(x+Math.sin(f)*1.01,y-Math.cos(f)*1.01-.064,.30);
    });
  };
}

function deckPaint(){
  return canvasMap(2048,1536,(c,w,h)=>{
    const R=random(6289);
    c.scale(w/13,h/9);c.translate(6.5,4.5);
    const g=c.createLinearGradient(-3,-3,1,3);
    g.addColorStop(0,'#575b91');g.addColorStop(.35,'#414c83');g.addColorStop(1,'#27315e');
    c.fillStyle=g;c.fillRect(-6.5,-4.5,13,9);
    for(let j=-6;j<6;j++)for(let i=-8;i<8;i++){
      const x=(i+(j%2)*.5)*.95,y=j*.74;
      c.fillStyle=R()<.7?'#c5cbff07':'#19123a17';c.fillRect(x,y,.95,.74);
      c.lineWidth=.01;c.strokeStyle='#0f143e77';c.strokeRect(x,y,.95,.74);
      c.fillStyle='#87b6ff33';c.fillRect(x,y+.01,.93,.009);
    }
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      const x=4.94,z=.25;
      const pool=c.createRadialGradient(x,z,.64,x,z,1.3);
      pool.addColorStop(0,'#161538cc');pool.addColorStop(.47,'#141749b0');pool.addColorStop(1,'#15194700');
      c.fillStyle=pool;c.fillRect(x-1.4,z-1.4,2.8,2.8);
      c.lineWidth=.012;c.strokeStyle='#94aafa73';
      c.beginPath();c.arc(x,z,.975,0,TAU);c.stroke();
      for(let n=0;n<36;n++){
        c.save();c.translate(x,z);c.rotate(n*TAU/36);
        c.fillStyle=n%3===0?'#e4dbff':'#939cca';c.fillRect(-.008,.89,.016,n%3===0?.075:.034);
        c.restore();
      }
      c.fillStyle='#9cb4e447';c.fillRect(4.14,-1.12,.019,3.88);
      for(const [u,v,col] of [[4.3,-.96,'#ffc070aa'],[5.95,-.45,'#ff8f657c'],[5.9,1.55,'#98b8ff7c'],[4.85,2.96,'#6598f555']]){
        const glow=c.createRadialGradient(u,v,.02,u,v,.64);glow.addColorStop(0,col);glow.addColorStop(1,col.slice(0,7)+'00');
        c.fillStyle=glow;c.fillRect(u-.64,v-.64,1.28,1.28);
      }
      for(let n=0;n<10;n++){
        const a=4.37+n*.142;
        c.fillStyle='#0d133d';c.fillRect(a,1.39,.071,.26);
        c.fillStyle='#656fa1';c.fillRect(a,1.39,.011,.26);
      }
      c.restore();
    }
    for(const [x,z,a,b,yaw] of [[-4.87,2.62,.68,.44,-.43],[4.95,2.42,1.05,.78,-.13]]){
      c.save();c.translate(x,z);c.rotate(yaw);c.scale(a,b);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'#0b0935e6');g.addColorStop(.54,'#0806349d');g.addColorStop(1,'#08063400');
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    }
    const shadow=c.createLinearGradient(3.77,0,4.18,0);
    shadow.addColorStop(0,'#0d112ed9');shadow.addColorStop(1,'#0d112e00');
    for(const s of [-1,1]){
      c.save();c.scale(s,1);c.fillStyle=shadow;c.fillRect(3.77,-2.9,.46,5.83);c.restore();
    }
    c.fillStyle='#0b0d2c98';c.beginPath();c.roundRect(-3.85,-2.83,7.7,5.78,.18);c.fill();
    c.fillStyle='#0a103788';c.fillRect(-3.85,3.03,7.7,.09);
    c.fillStyle='#566891';c.fillRect(-3.85,3.12,7.7,.018);
    for(let i=-9;i<=9;i++){
      c.fillStyle='#7beeff';c.beginPath();c.roundRect(i*.4-.11,3.053,.22,.025,.008);c.fill();
    }
  });
}


function observatory(scene){
  const floor=group(scene),props=group(scene),lights=group(scene);
  const warm=new T.MeshBasicMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    map:canvasMap(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'#ffb35c7d');g.addColorStop(.42,'#ff983743');g.addColorStop(1,'#ff6f1a00');
      c.fillStyle=g;c.fillRect(0,0,128,128);
    })
  });
  const deck=[[-4.02,-3.03],[4.02,-3.03],[4.02,-1.51],[4.36,-1.09],[5.62,-1.09],[6.01,-.62],[6.01,1.88],[5.66,2.95],[4.66,3.42],[3.72,3.42],[3.72,6],[-3.72,6],[-3.72,3.42],[-4.66,3.42],[-5.66,2.95],[-6.01,1.88],[-6.01,-.62],[-5.62,-1.09],[-4.36,-1.09],[-4.02,-1.51]];
  const outline=new T.Shape(deck.map(([x,z])=>new T.Vector2(x,-z)));
  const geo=new T.ShapeGeometry(outline);
  const {position,uv}=geo.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/13,.5+position.getY(i)/9);
  const map=deckPaint();map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
  const surface=mesh(floor,geo,new T.MeshBasicMaterial({map}),0,-.7,0);
  surface.rotation.x=-PI/2;
  const cyan=new T.MeshBasicMaterial({color:0x66dcff});
  const gold=new T.MeshBasicMaterial({color:0xffcb8b});
  const cream=new T.MeshBasicMaterial({color:0xffffdf});
  const navy=0x222748,dark=0x151939,metal=0x606a94,brass=0xc08059;
  for(let i=0;i<deck.length;i++){
    const [a,b]=deck[i],[x,z]=deck[(i+1)%deck.length];
    const wall=group(props,(x+a)/2,-.7,(z+b)/2,-Math.atan2(z-b,x-a));
    const len=Math.hypot(x-a,z-b);
    box(wall,navy,len+.04,.51,.14,0,-.245,0);
    box(wall,metal,len+.04,.064,.146,0,.014,0);
    box(wall,cyan,len-.046,.017,.042,0,.048,0);
    box(wall,cyan,len-.055,.036,.018,0,-.126,-.078);
    if((a>4.08&&x>4.08||a< -4.08&&x< -4.08)&&b<.5){
      for(let j=0;j<2;j++)box(wall,j?metal:navy,len+.02,.033,.049,0,.18+j*.17,0);
      box(wall,navy,.069,.38,.084,-len/2,.19,0);
      box(wall,navy,.069,.38,.084,len/2,.19,0);
    }
  }
  for(const s of [-1,1]){
    for(const [x,z] of [[4.36,-1.09],[6.01,-.62],[6.01,1.88],[4.66,3.42]]){
      const lamp=group(props,x*s,-.65,z);
      const halo=mesh(lights,new T.PlaneGeometry(.84,.84),warm,x*s,.065,z+.137);
      halo.rotation.x=-Math.atan2(14,8);
      rod(lamp,dark,.125,.065,0,.02,0,8);rod(lamp,metal,.09,.11,0,.081,0,8);
      rod(lamp,brass,.076,.265,0,.24,0,8);
      rod(lamp,navy,.144,.06,0,.363,0,8);
      rod(lamp,gold,.121,.20,0,.463,0,8);
      rod(lamp,cream,.122,.118,0,.468,0,8);
      rod(lamp,navy,.021,.077,0,.602,0,8,.146);
      ball(lamp,brass,0,.658,0,.039);
      for(let k=0;k<4;k++){
        const a=k*PI/2;rod(lamp,brass,.009,.192,Math.cos(a)*.122,.466,Math.sin(a)*.122,5);
      }
    }
  }
  // Optical tube on a brass alt-azimuth mount.
  const mount=group(props,-4.87,-.68,2.64,-.6);
  for(let i=0;i<3;i++){
    const foot=group(mount,0,0,0,i*TAU/3);
    link(foot,metal,.044,[0,.55,0],[0,.029,.34]);
    link(foot,brass,.038,[0,.55,0],[0,.18,.24]);
    rod(foot,dark,.069,.084,0,.04,.34);
  }
  rod(mount,dark,.16,.097,0,.528,0,14);
  rod(mount,brass,.126,.142,0,.64,0,14);
  const lens=group(mount,0,.794,0,.13);
  lens.rotation.z=-1.02;
  rod(lens,0x8b9ebd,.131,.83,0,.12,0,16,.092);
  rod(lens,navy,.16,.23,0,.56,0,16);
  rod(lens,brass,.17,.068,0,.68,0,16);
  rod(lens,dark,.138,.021,0,.72,0,16);
  rod(lens,cyan,.121,.012,0,.733,0,16);
  rod(lens,navy,.099,.157,0,-.326,0,14);
  rod(lens,brass,.061,.102,0,-.453,0,14);
  rod(lens,navy,.087,.071,0,-.52,0,14);
  for(const y of [-.13,.10,.344])rod(lens,brass,.132,.036,0,y,0,14);
  // Receiver racks and a tiny phosphor scope on the opposite corner.
  const rack=group(props,4.95,-.68,2.41,.13);
  box(rack,navy,1.23,.31,.83,0,.154,0);
  box(rack,metal,1.27,.16,.864,0,.36,0);
  box(rack,dark,1.17,.04,.756,0,.441,0);
  for(let i=0;i<6;i++){
    box(rack,i<4?cyan:gold,.055,.01,.049,.09+i*.083,.472,-.23);
    box(rack,metal,.033,.021,.352,.10+i*.080,.472,.058);
    box(rack,i%2?brass:0xb7bbcd,.064,.052,.067,.10+i*.08,.51,.062+.082*Math.cos(i*2));
  }
  const screen=group(rack,-.26,.478,0);
  screen.rotation.x=.25;
  box(screen,0x4d527a,.568,.096,.644,0,0,0);
  box(screen,0x082b49,.488,.016,.55,0,.057,0);
  for(let i=0;i<3;i++){
    const hoop=mesh(screen,new T.TorusGeometry(.059+i*.062,.005,4,30),cyan,0,.068,-.04);
    hoop.rotation.x=PI/2;
  }
  link(screen,cyan,.007,[0,.07,-.04],[.18,.07,-.13]);
  for(const x of [-.18,-.12,-.06])box(screen,gold,.032,.018,.022,x,.068,.186);
  batch(props,false,false);batch(lights,false,false);
}

export function rooftop(scene){
  const view=group(scene);
  view.rotation.x=-Math.atan2(14,8);
  const horizon=group(view,0,0,-6);
  const map=skyline();map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
  // Extend only the last scanlines outside the painted field on tall screens.
  const backdrop=new T.PlaneGeometry(60,60);
  const {position,uv}=backdrop.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/28.8,.5+position.getY(i)/18.4);
  mesh(horizon,backdrop,new T.MeshBasicMaterial({map}),0,0,0);
  const spin=landmarks(horizon);
  observatory(scene);
  return (t,portrait=0)=>{
    // In portrait, bring the skyline above the board and keep the two
    // landmarks inside the narrow frame.
    horizon.scale.setScalar(1-.46*portrait);
    horizon.position.y=4.03*portrait;
    spin(t);
  };
}


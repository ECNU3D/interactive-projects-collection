import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {box,rod,ball,mesh,link,group,batch,canvasMap,panel,glow,circle,radial,star,starShape,PI,TAU,clamp,damp} from './art.js';

const dark=0x121935, trim=0x5263a0, gold=0xffb52c, white=0xeff8fc;
const lamps=new Map();
function lamp(color){
  if(!lamps.has(color))lamps.set(color,new T.MeshBasicMaterial({color}));
  return lamps.get(color);
}
function bevel(g,c,w,h,d,x,y,z,r=.06){
  return mesh(g,new RoundedBoxGeometry(w,h,d,2,r),c.isMaterial?c:new T.MeshLambertMaterial({color:c}),x,y,z);
}
function surface(g,map,w,d,x,y,z){
  return panel(g,map,w,d,x,y,z,-PI/2,true);
}
function floorArt(){
  return canvasMap(1792,1280,c=>{
    const rect=(x,z,w,h,r,col)=>{c.beginPath();c.roundRect(x,z,w,h,r);c.fillStyle=col;c.fill()};
    const line=(x,z,X,Z,col,width=3)=>{c.beginPath();c.moveTo(x,z);c.lineTo(X,Z);c.strokeStyle=col;c.lineWidth=width;c.stroke()};
    c.fillStyle='#091833';c.fillRect(0,0,1792,1280);
    for(let j=0;j<5;j++)for(let i=0;i<7;i++){
      c.save();c.translate(i*256,j*256);
      const mix=c.createLinearGradient(0,0,0,250);
      mix.addColorStop(0,(i+j)%2?'#294371':'#2b4676');
      mix.addColorStop(1,(i+j)%2?'#1d3058':'#203761');
      rect(3,3,250,250,18,'#121c3e');
      rect(3,3,250,244,18,'#44659b');
      rect(4,7,248,239,16,mix);
      for(const a of [0,1,2,3]){
        c.save();c.translate(128,128);c.rotate(a*PI/2);
        line(-101,-104,-88,-104,'#87bafd74',4);line(-104,-104,-104,-88,'#87bafd74',4);
        line(0,-124,0,-120,'#152849',12);
        for(let k=0;k<3;k++)line(0,-98+28*k,0,-86+28*k,'#8abfff35',3);
        c.restore();
      }
      rect(116,127,24,3,2,'#9fc4ff73');rect(127,116,3,24,2,'#9fc4ff73');
      c.restore();
    }
  });
}

export function rigTable(scene){
  const g=group(scene);
  bevel(g,0x0e1938,7.84,.51,5.85,0,-.43,0,.20);
  bevel(g,0x46538b,7.82,.18,5.84,0,-.28,0,.09);
  bevel(g,0x1e294c,7.77,.20,5.77,0,-.17,0,.08);
  bevel(g,0x607fb8,7.71,.12,5.71,0,-.054,0,.058);
  bevel(g,0x0d1933,7.47,.082,5.47,0,-.016,0,.04);
  surface(g,floorArt(),7,5,0,.028,0);
  for(const s of [-1,1]){
    box(g,lamp(0x57e6ff),6.92,.016,.033,0,.032,2.577*s);
    box(g,lamp(0x57e6ff),.033,.016,4.92,3.575*s,.032,0);
    for(const k of [-1,1]){
      const clampG=group(g,3.55*k,.02,2.55*s);
      bevel(clampG,0x172342,.62,.17,.62,0,0,0,.06);
      bevel(clampG,gold,.55,.145,.55,0,.047,0,.07);
      rod(clampG,0x693e36,.136,.047,0,.123,0,8);
      rod(clampG,0xf3e7c9,.092,.046,0,.141,0,8);
      box(clampG,dark,.118,.014,.029,0,.166,0).rotation.y=.73;
      for(let j=0;j<3;j++){
        const x=k*(3.01-j*.145);
        box(g,lamp(0xffd357),.085,.027,.177,x,.024,2.72*s).rotation.y=-s*k*.47;
      }
      for(let j=0;j<4;j++)box(g,0x182347,.158,.024,.088,s*3.7,.018,k*(1.98-.15*j));
    }
    for(let j=0;j<11;j++)box(g,lamp(j===5?0xffeb90:0x84edff),.125,.012,.038,(j-5)*.185,.017,2.711*s);
    for(let j=0;j<5;j++)box(g,lamp(0xa3eaff),.06,.022,.17,3.705*s,.016,(j-2)*.26);
    for(let i=-2;i<=2;i++)box(g,lamp(0x54baff),.71,.037,.025,i*1.32,-.31,2.924*s);
  }
  batch(g,false,false);
}

export function podium(scene,i){
  const g=group(scene),s=i?1:-1;
  const body=group(g),paint=i?0x09ad99:0xe13843,light=i?0x3cffce:0xff8151;
  rod(body,0x0c162c,.77,.2,0,.11,0,12,.83);
  rod(body,paint,.67,.16,0,.28,0,12,.75);
  rod(body,lamp(light),.73,.052,0,.266,0,12);
  rod(body,0x394b74,.70,.12,0,.39,0,32);
  rod(body,dark,.63,.04,0,.458,0,32);
  batch(body,false,false);
  circle(g,light,.59,0,.481,0,.035);
  const shadow=radial(['#000818dd','#00081899','#00081800']);
  surface(g,shadow,2.17,1.99,0,.012,0);
  const robot=group(g,0,.5,0,-s*.55);
  // Tilt the display stand a little toward the overhead view.
  const pivot=group(robot);
  pivot.rotation.x=-.37;
  const hue=glow(g,0,.48,0,1.85,light);
  const brace=group(g);
  bevel(brace,0x25284c,1.46,.35,1.59,0,.006,.36,.17);
  for(const k of [-1,1])box(brace,lamp(light),.045,.032,.81,k*.60,.19,.58);
  batch(brace,false,false);
  return {g,pivot,move(t,cheer,spot){
    g.position.set(spot.x,-.70,spot.z);
    brace.visible=spot.z<0;
    g.scale.setScalar(spot.scale);
    pivot.position.y=cheer*.32;
    pivot.rotation.z=cheer*s*.09;
    robot.rotation.y=-s*(.54+.055*Math.sin(t*1.45+i))+.08*s*cheer;
    hue.material.opacity=.33+.11*Math.sin(t*2.5);
  }};
}
function createMirror(parent,split,slash){
  const base=group(parent),spinner=group(parent);
  const chip=split?0xa84bea:0x218bc2,neon=split?0xf594ff:0x61f5ff;
  rod(base,0x0b122b,.455,.091,0,.084,0,32,.49);
  rod(base,chip,.43,.065,0,.154,0,32,.449);
  rod(base,split?0x442565:0x123e68,.373,.044,0,.193,0,32);
  // Two engraved arrows give the discs a clear rotation affordance.
  for(const k of [-1,1]){
    const a=group(base,0,0,0,k===1?0:PI);
    for(let i=0;i<3;i++)box(a,lamp(neon),.033,.008,.033,.097-i*.087,.22,-.316);
    mesh(a,new T.ConeGeometry(.061,.10,3),lamp(neon),.176,.225,-.278).rotation.z=-PI/2;
  }
  for(const s of [-1,1]){
    bevel(spinner,0x09162c,.178,.30,.236,.49*s,.315,0,.04);
    box(spinner,chip,.15,.039,.215,.49*s,.466,0);
    box(spinner,lamp(neon),.051,.022,.149,.50*s,.49,0);
    rod(spinner,0xdbe9ff,.031,.025,.417*s,.474,0,8);
  }
  bevel(spinner,0xd1e5ff,.84,.317,.139,0,.311,0,.037);
  for(const s of [-1,1]){
    box(spinner,lamp(neon),.8,.224,.022,0,.316,s*.071);
    box(spinner,lamp(0xfaffff),.8,.067,.022,0,.361,s*.073);
  }
  box(spinner,lamp(0xe9fcff),.874,.036,.125,0,.475,0);
  if(split){
    const gem=mesh(spinner,new T.OctahedronGeometry(.203),new T.MeshStandardMaterial({color:0xff83ee,roughness:.2,emissive:0xc235d2,emissiveIntensity:.52,flatShading:true}),0,.493,0);
    gem.rotation.y=.09;
    rod(spinner,lamp(0xffffff),.066,.083,0,.65,0,4,.097);
  }
  batch(base,false,false);batch(spinner,false,false);
  const ring=circle(parent,neon,.413,0,.205,0,.034);
  const hot=circle(parent,0xfff175,.509,0,.084,0,.046);
  const halo=glow(parent,0,.405,0,1.12,neon);
  const angle=slash?PI/4:-PI/4;
  spinner.rotation.y=angle;
  const data={spinner,angle,ring,hot,halo,neon};
  return data;
}
function createSource(parent,dir){
  const g=group(parent,0,0,0,-dir*PI/2);
  rod(g,dark,.48,.14,0,.118,0,8);
  rod(g,0xe88b18,.427,.12,0,.222,0,8);
  box(g,0x572e3d,.56,.29,.54,0,.301,.03);
  bevel(g,0xffaa14,.617,.203,.592,0,.406,.067,.068);
  for(const s of [-1,1]){
    box(g,0xffe996,.075,.166,.4,s*.33,.38,.093);
    for(let k=0;k<3;k++)box(g,0x8c4523,.075,.042,.064,s*.32,.471,k*.117-.033);
    box(g,lamp(0xffffdf),.294,.036,.078,s*.097,.529,.019).rotation.y=-s*.79;
  }
  box(g,0x663329,.44,.235,.116,0,.313,-.308);
  box(g,lamp(0xffea38),.333,.156,.076,0,.315,-.396);
  box(g,lamp(0xfffee5),.229,.059,.079,0,.315,-.42);
  batch(g,false,false);
  glow(g,0,.324,-.41,1.1);
}
function createLamp(parent){
  const base=group(parent);
  rod(base,0x0e152c,.484,.13,0,.105,0,12);
  rod(base,0xbc712e,.45,.085,0,.209,0,12,.463);
  rod(base,0x352746,.398,.045,0,.258,0,24);
  for(let i=0;i<8;i++){
    const a=TAU*i/8;
    rod(base,lamp(0xffd586),.025,.045,Math.sin(a)*.428,.251,Math.cos(a)*.428,8);
  }
  batch(base,false,false);
  const lit=star(parent,.354,0,.421,0);lit.rotation.x=-1.12;
  const dim=group(parent,0,.433,0);dim.rotation.x=-1.12;
  mesh(dim,new T.ShapeGeometry(starShape(.349)),lamp(0xffdf87));
  mesh(dim,new T.ShapeGeometry(starShape(.27)),lamp(0x594659),0,0,.011);
  const halo=glow(parent,0,.57,0,1.80);
  const rim=circle(parent,0xffd053,.46,0,.261,0,.03);
  return {lit,dim,halo,rim};
}
function createWall(parent){
  const g=group(parent);
  bevel(g,0x10182f,.923,.376,.923,0,.214,0,.092);
  bevel(g,0x506491,.851,.19,.851,0,.392,0,.065);
  bevel(g,0x2b3656,.733,.04,.73,0,.493,0,.02);
  for(const s of [-1,1]){
    box(g,0x62769b,.72,.03,.065,0,.525,0).rotation.y=s*PI/4;
    for(const r of [-1,1])rod(g,0x8998af,.025,.04,.307*s,.512,.305*r,6);
    for(let j=-1;j<=1;j++)box(g,0xeeb657,.093,.058,.083,j*.193,.445,s*.407).rotation.z=-.32;
  }
  batch(g,false,false);
}

// The luminous core and its halo share endpoints. Reuse a pool for rays that
// disappear when the next mirror changes, including overlapping return paths.
const unit=new T.BoxGeometry(1,1,1);
function beams(root){
  const pool=[];
  const tex=canvasMap(8,128,c=>{
    const gradient=c.createLinearGradient(0,0,0,128);
    for(const [pos,col] of [[0,'#ff670000'],[.32,'#ff740037'],[.48,'#ff9c00cf'],[.5,'#ffed33'],[.52,'#ff9c00cf'],[.68,'#ff740037'],[1,'#ff670000']])gradient.addColorStop(pos,col);
    c.fillStyle=gradient;c.fillRect(0,0,8,128);
  });
  const soft=new T.MeshBasicMaterial({map:tex,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
  const rayMat=lamp(0xffb113),coreMat=lamp(0xffffbd);
  function make(){
    const g=group(root);
    const floor=panel(g,soft,1,.63,0,.061,0,-PI/2);
    panel(g,soft,1,.45,0,.339,0,-PI/2);
    mesh(g,unit,rayMat).scale.set(1,.061,.084);
    mesh(g,unit,coreMat,0,.034,0).scale.set(1,.052,.041);
    for(const o of g.children.slice(2))o.position.y+=.308;
    const bead=group(g,0,.369,0);
    ball(bead,lamp(0xffffff),0,0,0,.073,.044,.056);
    for(const s of [-1,1])box(bead,lamp(0xffef77),.137,.033,.041,-.052,0,s*.046).rotation.y=s*.62;
    batch(bead,false,false);
    return {g,bead,floor};
  }
  function set(rays){
    pool.forEach(o=>o.g.visible=false);
    rays.forEach((r,i)=>{
      const o=pool[i]??(pool[i]=make()),dx=r.tx-r.x,dz=r.ty-r.y;
      o.g.visible=true;o.g.position.set((r.tx+r.x)/2-3,0,(r.ty+r.y)/2-2);
      o.g.rotation.y=-Math.atan2(dz,dx);o.g.scale.x=Math.hypot(dx,dz)+.004;
    });
  }
  function tick(t){
    const pulse=(t*1.45)%1;
    for(const o of pool)if(o.g.visible){
      o.bead.position.x=pulse-.5;o.bead.scale.setScalar(.61+.48*Math.sin(PI*pulse));
      o.floor.scale.y=.93+.12*Math.sin(t*7);
    }
  }
  return {set,tick};
}

export function lightBoard(scene,level){
  const root=group(scene),beam=beams(root),items=[];
  const shadow=radial(['#01061acc','#050f25b0','#05132a00']);
  const target=group(root);
  const brackets=group(target);
  for(const sx of [-1,1])for(const sz of [-1,1]){
    box(brackets,lamp(0xffed48),.19,.034,.05,.39*sx,0,.47*sz);
    box(brackets,lamp(0xffed48),.05,.034,.19,.47*sx,0,.39*sz);
  }
  batch(brackets,false,false);

  level.cells.forEach((cell,i)=>{
    const {x,y,type}=cell;
    const g=group(root,x-3,0,y-2);
    surface(g,shadow,1.32,1.24,.024,.039,.024);
    if(type==='mirror'||type==='split')items[i]=createMirror(g,type==='split',cell.slash);
    if(type==='wall')createWall(g);
    if(type==='source')createSource(g,cell.dir);
    if(type==='star')items[i]=createLamp(g);
  });
  function set(bits,result,snap=false){
    beam.set(result.rays);
    items.forEach((item,i)=>{
      const c=level.cells[i];
      if(item.spinner){
        item.angle=(c.slash!==!!(bits&(1<<i)))?PI/4:-PI/4;
        if(snap)item.spinner.rotation.y=item.angle;
        item.powered=result.rays.some(r=>r.tx===c.x&&r.ty===c.y);
      }else{
        item.lit.visible=item.halo.visible=result.lit.includes(i);
        item.dim.visible=!item.lit.visible;
        item.rim.material.color.set(item.lit.visible?0xffed60:0xba8747);
      }
    });
  }
  function tick(dt,t,focus,hint,reduced){
    beam.tick(t);
    items.forEach((item,i)=>{
      if(item.spinner){
        item.spinner.rotation.y=reduced?item.angle:damp(item.spinner.rotation.y,item.angle,24,dt);
        item.hot.visible=i===hint;item.hot.scale.setScalar(1+.04*Math.sin(t*7));
        item.halo.material.opacity=item.powered?.49:.15;
        item.ring.material.opacity=i===focus?1:.73;
      }else{
        item.halo.material.opacity=.81+.17*Math.sin(t*7);
        item.lit.rotation.z=Math.sin(t*4)*.11;
        item.lit.position.y=.511+.052*Math.sin(t*4);
      }
    });
    const c=level.cells[hint>=0?hint:focus];
    target.visible=!!c;
    if(c){
      target.position.set(c.x-3,.109,c.y-2);
      brackets.scale.setScalar(1+.035*Math.sin(t*6));
    }
  }
  return {root,set,tick};
}

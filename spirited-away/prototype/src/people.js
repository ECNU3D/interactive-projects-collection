import * as THREE from '../lib/three.module.js';
import {travelerFace} from './face.js';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';

// The models face local +Z. All dimensions before the final character scale
// are in metres. Each articulated part is baked into one vertex-coloured mesh.
const TAU = Math.PI * 2;
const skin = 0xffcba6, skinLight = 0xffd7b4, cream = 0xfffbe7, ink = 0x342830;
const brown = 0x513e32, moss = 0x384134, chestnut = 0x402c29;
const lime = 0x95c36a, salmon = 0xed6257, navy = 0x345579, pale = 0xe7f2e9;
const paint = new THREE.MeshLambertMaterial({ vertexColors:true });
const bones = new WeakMap();
function joint(parent,name,x=0,y=0,z=0) {
  const j = new THREE.Group();
  j.name = name;
  j.position.set(x,y,z);
  if (parent) parent.add(j);
  return j;
}
function part(j,geometry,color) {
  geometry.deleteAttribute('uv');
  const attr = geometry.getAttribute('position');
  if (color != null) {
    const rgb = new THREE.Color(color);
    const data = new Float32Array(attr.count*3);
    for (let i=0;i<data.length;i+=3) rgb.toArray(data,i);
    geometry.setAttribute('color',new THREE.BufferAttribute(data,3));
  }
  if (!bones.has(j)) bones.set(j,[]);
  bones.get(j).push(geometry);
  return geometry;
}
function bake(j,material=paint) {
  const parts = bones.get(j);
  if (!parts) return;
  const geo = mergeGeometries(parts);
  bones.delete(j);
  const mesh = new THREE.Mesh(geo,material);
  mesh.name = j.name + ' · skin';
  mesh.castShadow = !material.transparent;
  mesh.receiveShadow = true;
  j.add(mesh);
  return mesh;
}
function finish(root) {
  for(const child of [...root.children]) finish(child);
  bake(root);
}
function ell(j,c,x,y,z,rx,ry,rz,roll=0,n=10) {
  return part(j,new THREE.SphereGeometry(1,n,Math.max(6,Math.ceil(n/2)))
    .scale(rx,ry,rz).rotateZ(roll).translate(x,y,z),c);
}
function block(j,c,x,y,z,w,h,d,roll=0) {
  return part(j,new THREE.BoxGeometry(w,h,d).rotateZ(roll).translate(x,y,z),c);
}
function stroke(j,c,r,points,samples=7) {
  const path = new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  return part(j,new THREE.TubeGeometry(path,samples,r,5,false),c);
}
// Cross sections, bottom to top: height, elliptical radii, centre, optional tint.
// The first seam lies on the front meridian. A shaping function can bias
// individual vertices for a cut fringe, a pleated hem or a collar.
function loft(j,c,rows,N=16,shape=null) {
  const verts=[],indices=[],colors=[];
  const rgb=new THREE.Color(), p=new THREE.Vector3();
  for(let k=0;k<rows.length;k++) {
    const [y,rx,rz,x=0,z=0,tint=c] = rows[k];
    for(let a=0;a<N;a++) {
      const u=a*TAU/N;
      p.set(x+rx*Math.sin(u),y,z+rz*Math.cos(u));
      rgb.set(tint);
      if (shape) shape(p,u,k,rgb);
      verts.push(p.x,p.y,p.z);
      colors.push(rgb.r,rgb.g,rgb.b);
      if(k) {
        const i=(k-1)*N+a,b=(k-1)*N+(a+1)%N;
        indices.push(i,b,i+N,b,b+N,i+N);
      }
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return part(j,geom,null);
}
function lock(j,c,tip,mid,base,w,d) {
  return loft(j,c,[
    [tip[1],.0005,.0005,tip[0],tip[2]],
    [tip[1]*.3+mid[1]*.7,w*.72,d*.77,tip[0]*.35+mid[0]*.65,tip[2]*.35+mid[2]*.65],
    [mid[1],w,d,mid[0],mid[2]],
    [base[1],w*.70,d*.60,base[0],base[2]]
  ],8);
}
function face(head,kind,cheer) {
  const child=kind===0, boy=kind===1;
  const hair = child?brown:boy?moss:chestnut;
  loft(head,skinLight,[
    [-.139,.002,.002,0,.086],[-.132,.037,.043,0,.071],
    [-.115,child?.072:.054,.079,0,.043],[-.089,child?.094:.08,.1,0,.027],
    [-.051,.107,.119,0,.012],[-.012,.109,.128,0,0],
    [.033,.113,.129,0,-.001],[.083,.102,.111,0,-.006],
    [.113,.067,.082,0,-.006],[.137,.001,.001,0,-.011]
  ],28);
  const eyes=joint(head,'眼睑',0,child?-.009:-.005,0);
  for(const s of [-1,1]) {
    ell(head,skin,s*.107,-.031,.002,.021,.043,.024,-s*.16);
    ell(head,0xe8a07f,s*.119,-.030,.011,.009,.022,.012,-s*.16);
    const eye=joint(eyes,'眼',s*.048,0,.119);
    eye.rotation.y=s*.48;
    const a=child?.015:boy?.011:.012;
    if(!child)eye.rotation.z=s*(boy?.095:.28);
    ell(eye,0xfffdf3,0,0,0,child?.0205:.024,a,.005,0,14);
    ell(eye,boy?0x667537:child?0x363137:0x542c20,-s*.002,.0008,.0046,boy?.011:.0096,a*.84,.003,0,14);
    ell(eye,0x1c1921,-s*.002,.001,.0062,.006,a*.61,.0027);
    ell(eye,0xffffff,-.005,.004,.0089,.0029,.0032,.0012);
    const upper=child?.014:.011;
    stroke(eye,ink,.00143,[[-s*.021,-.001,.002],[-s*.005,upper,.004],[s*.010,upper-.001,.0036],[s*.023,child?.001:.005,.0015]]);
    stroke(eye,0x8d5c48,.00079,[[-s*.014,.015,.001],[s*.001,.019,.001],[s*.017,.016,.001]],5);
    if(!child)stroke(eye,ink,.0011,[[s*.013,upper-.001,.0036],[s*.023,upper+.002,.002]],3);
    // Transform into the shared blinking pivot to keep both eyes in one draw.
    eye.updateMatrix();
    for(const geo of bones.get(eye)) {
      geo.applyMatrix4(eye.matrix);
      part(eyes,geo,null);
    }
    bones.delete(eye);
    eyes.remove(eye);
    stroke(head,hair,.00153,[[s*.026,child?.022:.014,.126],[s*.046,child?.031:.02,.1195],[s*.07,child?.021:.022,.101]]);
    if(child) {
      const blush=ell(head,0xf9a08f,0,0,0,.0126,.0053,.0026);
      blush.rotateY(s*.58).translate(s*.064,-.034,.108);
      for(let k=0;k<3;k++)stroke(head,0xd8786b,.00072,[[s*(.058+.004*k),-.033,.116-.003*k],[s*(.06+.004*k),-.036,.115-.003*k]],2);
    }
  }
  ell(head,skinLight,0,-.039,.129,.007,.009,.007);
  if(!child)stroke(head,0xb8806a,.00094,[[-.003,.002,.128],[-.003,-.023,.132],[-.007,-.039,.132],[-.003,-.043,.135]]);
  for (const s of [-1,1]) ell(head,0x8c5846,s*.0047,-.042,.1348,.00122,.001,.0011);
  if(cheer||boy) {
    loft(head,ink,[
      [-.104,.006,.001,0,.124],[-.098,.022,.003,0,.126],[-.078,.035,.0035,0,.129],[-.072,.03,.002,0,.13],[-.071,.001,.001,0,.13]
    ],18,(p,u,k)=>{p.y+=Math.abs(p.x)*.174;p.z-=p.x*p.x*3.3;});
    ell(head,0xe78080,0,-.09,.129,.023,.01,.0026);
    stroke(head,0xfff7ef,.0038,[[-.027,-.071,.13],[.002,-.075,.133],[.027,-.071,.13]],9);
    if(boy)for(const geo of bones.get(head).slice(-3))geo.translate(0,.076,-.126).scale(.77,.38,.55).translate(0,-.076,.125);
  } else stroke(head,0x804342,.00147,[[-.024,-.081,.1255],[0,-.084,.13],[.024,-.081,.1255]]);
  if (!boy&&!cheer) stroke(head,0xd48872,.00135,[[-.008,-.095,.124],[0,-.096,.125],[.008,-.095,.124]]);
  return eyes;
}
// Softened edge normals give separate locks the continuous lighting of one
// sweep of hair, without losing the fine comb lines at the silhouette.
function softenHair(geo,weight) {
  const normal=geo.attributes.normal,p=geo.attributes.position;
  const n=new THREE.Vector3(),radial=new THREE.Vector3();
  for(let i=0;i<p.count;i++) {
    radial.fromBufferAttribute(p,i);
    radial.y=Math.max(0,radial.y-.008);
    radial.z+=.018;radial.normalize();
    n.fromBufferAttribute(normal,i).lerp(radial,weight).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
  }
}
function travelerHair(head) {
  const hair=0x504331,dark=0x382e20,edge=0x2e221e;
  const warm=new THREE.Color(hair);
  const rows=Array.from({length:20},()=>[0,0,0]);
  const ramp=(a,b,x)=>{
    const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);
    return t*t*(3-2*t);
  };
  // The nape rolls under the skull while the temples leave space for ears.
  const cap=loft(head,hair,rows,52,(p,u,k,rgb)=>{
    const c=Math.cos(u),front=ramp(.18,.75,c),rear=ramp(-.1,.44,-c);
    const low=1.532-.445*front+1.022*rear+.034*front*Math.cos(u*17);
    const v=low*(1-Math.max(k-2,0)/17);
    const inset=1-(k===0?.19:k===1?.048:0)*rear;
    const f=Math.sin(v)*inset;
    p.set(.127*f*Math.sin(u),.012+.146*Math.cos(v)+(k<2?.012*(2-k)*rear:0),-.016+.154*f*c);
    const shadow=ramp(-.065,.033,p.y+.016*c);
    rgb.set(dark).lerp(warm,shadow*.86+.13);
    if(k===2||k===1)rgb.multiplyScalar(1-.12*rear);
  });
  softenHair(cap,.61);
  ell(head,dark,0,-.007,-.042,.112,.103,.094,0,18);
  // Tapered sections along curved meridians: left/right edges, swept tip,
  // height, and curl. The fringe is deliberately parted off-centre.
  const cuts=[
    [-1.31,-.981,-1.09,-.009,-.02],[-1.112,-.691,-.824,.011,.055],
    [-.793,-.508,-.696,.016,-.038],[-.602,-.395,-.548,.011,.035],[-.473,-.223,-.455,.027,.074],
    [-.308,-.055,-.252,.021,.075],[-.117,.126,-.107,.013,.128],
    [.051,.284,.124,.026,.081],[.209,.442,.365,.016,-.156],[.403,.699,.614,.012,-.081],
    [.623,.979,.832,.008,-.09],[.881,1.276,1.033,-.015,-.041]
  ];
  for(const [left,right,tip,y,curl] of cuts) {
    const w=(right-left)*.5,mid=(left+right)*.5;
    const profile=[.001,.225,.422,.56,.743,.923,1,.97,.9,.83,.78,.71];
    const lockRows=profile.map(()=>[0,0,0]);
    const geo=loft(head,hair,lockRows,10,(p,u,k,rgb)=>{
      const t=k/(profile.length-1);
      const angle=tip+(mid-tip)*Math.sin(Math.min(1,t*1.68)*Math.PI*.5)+curl*.73*Math.sin(t*Math.PI);
      const a=angle+Math.cos(u)*w*profile[k];
      const h=y+(.135-y)*t;
      const f=Math.sqrt(1-((h-.012)/.148)**2);
      const depth=.003+.004*Math.sin(t*Math.PI)-.016*ramp(.29,.83,t);
      const r=depth+(.001+.009*profile[k])*Math.sin(u);
      p.set((.127*f+r)*Math.sin(a),h,-.016+(.154*f+r)*Math.cos(a));
      if(k===0||Math.cos(u)<-.73&&t<.48)rgb.set(0x443329);
      if(k>3&&k<7)rgb.multiplyScalar(1.024);
    });
    softenHair(geo,.905);
    // A few of the darkest stroke ends are broken rather than continuous.
    if(Math.abs(tip)<.94){
      const pts=[],pos=geo.attributes.position;
      for(let j=0;j<6;j++){
        const i=j*10+(j===0?2:4);
        pts.push([pos.getX(i),pos.getY(i),pos.getZ(i)+.00085]);
      }
      stroke(head,edge,.00064,pts,6);
    }
  }
  for(const s of [-1,1]) {
    // Long cheek wisps split near the chin and show the ear in profile.
    lock(head,hair,[s*.115,-.008,.021],[s*.116,.03,.015],[s*.083,.091,.013],.008,.043);
    const strand=loft(head,hair,[
      [-.176,.0002,.0002,s*.097,.052,edge],[-.136,.006,.008,s*.103,.052,dark],
      [-.091,.009,.012,s*.107,.054],[-.032,.015,.019,s*.109,.059],
      [.026,.017,.025,s*.109,.059],[.065,.016,.024,s*.098,.054],
      [.095,.01,.017,s*.079,.049],[.112,.002,.005,s*.047,.052]
    ],12);
    softenHair(strand,.782);
    lock(head,dark,[s*.109,-.151,.04],[s*.119,-.03,.044],[s*.086,.084,.049],.009,.013);
    stroke(head,edge,.00088,[[s*.099,-.162,.051],[s*.11,-.097,.063],[s*.117,-.029,.075],[s*.115,.023,.08]],8);
    // Isolated tapered comb marks follow the curve, not straight ridges.
    for(const a of [1.31,1.59,2.21]){
      const pts=[];
      for(let k=0;k<9;k++){
        const phi=.81+.067*k,u=a+s*.0213*k;
        pts.push([s*.1273*Math.sin(phi)*Math.sin(u),.012+.1483*Math.cos(phi),-.016+.1543*Math.sin(phi)*Math.cos(u)]);
      }
      stroke(head,a===1.59?0x725945:0x453428,.00084,pts,8);
    }
  }
  const tail=joint(head,'马尾',0,.054,-.148);
  ell(tail,0x6b3850,0,0,-.009,.033,.031,.022);
  for(const z of [-.005,-.014,-.019]){
    const ring=new THREE.TorusGeometry(.0288,.0049,6,21);
    part(tail,ring.translate(0,0,z),z===-.014?0xe28594:0xa1486d);
  }
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    ell(tail,i%2?0xed92bb:0xffdb88,.033*Math.sin(a),.033*Math.cos(a),-.011,.0028,.0028,.0047,0,6);
  }
  loft(tail,hair,[
    [-.212,.029,.015,-.003,-.103,dark],[-.185,.057,.043,0,-.102,dark],
    [-.151,.073,.06,0,-.091],[-.121,.078,.064,0,-.082],
    [-.086,.075,.059,0,-.069],[-.048,.068,.048,0,-.057],
    [-.013,.049,.035,0,-.051],[.006,.036,.023,0,-.049],
    [.018,.023,.016,0,-.044],[.023,.001,.001,0,-.045]
  ],24,(p,a,k,rgb)=>{
    const cut=.14+.022*Math.cos(9*a);
    if(-p.y>cut)rgb.set(0x45362b);
    if(k===2||k===3)p.y+=.014*Math.cos(9*a);
    p.x+=.005*Math.cos(a*5+.032*k)*Math.sin(k*Math.PI/9);
  });
  // Variable-length points wrap around the whole ponytail for profile views.
  for(let i=0;i<13;i++){
    const a=TAU*i/13,s=Math.sin(a),c=Math.cos(a);
    const y=-.247+.031*Math.sin(i*2.33)+.017*Math.cos(i*3.46);
    loft(tail,0x443428,[
      [y,.0001,.0001,s*.076,-.097+c*.063,edge],
      [y*.55-.084,.009,.009,s*.072,-.112+c*.057],
      [-.171,.022,.026,s*.055,-.099+c*.048],
      [-.144,.021,.023,s*.058,-.09+c*.048],
      [-.121,.012,.016,s*.060,-.081+c*.045,hair]
    ],8);
  }
  return tail;
}

function hairCap(head,kind) {
  if(kind===0)return travelerHair(head);
  const child=kind===0,boy=kind===1;
  const hair=child?brown:boy?moss:chestnut;
  const low=child?0x423325:boy?0x23332e:0x321f22;
  // A swept cap wraps around the skull at the ears and at the nape.
  const rows=[];
  for(let i=0;i<=12;i++) rows.push([0,0,0,0,0,i<3?low:hair]);
  loft(head,hair,rows,36,(p,u,k,rgb)=>{
    const front=Math.max(0,Math.min(1,(Math.cos(u)-.27)*2.5));
    const phi=(1-k/12)*(2.51-front*(boy?.99:child?1.31:1.44));
    const r=Math.sin(phi);
    p.set(.125*r*Math.sin(u),.008+.149*Math.cos(phi),-.009+.147*r*Math.cos(u));
    if(k<3)rgb.multiplyScalar(1.1);
  });
  if(boy) {
    ell(head,low,0,-.048,-.064,.125,.113,.098,0,18);
    // One sloping cut all the way round the bob. The hem stops at either
    // cheek and follows the jaw. The straight fringe is a separate band.
    loft(head,hair,[[-.165,.151,.163,0,-.024,low],[-.154,.151,.166,0,-.024],
      [-.065,.14,.166,0,-.019],[.016,.128,.151,0,-.011],[.081,.105,.131,0,-.009]
    ],40,(p,u,k)=>{
      const front=Math.max(0,Math.min(1,(Math.cos(u)-.575)*8));
      const v=[.191,.183,.107,.041,.014][k];
      p.y+=front*v;
      if(k<2)p.y+=.017*Math.max(-Math.cos(u),0);
      if(front>0)p.z-=front*[.002,.003,.009,.005,.007][k];
    });
    for(const x of [-.062,-.014,.053]) {
      const z=Math.sqrt(1-(x/.145)**2)*.159-.021;
      stroke(head,0x222e23,.0012,[[x,.027,z],[x+.003,.046,z-.001],[x+.009,.071,z-.009]],5);
    }
    for(const s of [-1,1])stroke(head,0x21392e,.0012,[[s*.126,-.154,.072],[s*.123,-.084,.069],[s*.117,-.028,.061]]);
    return null;
  }
  // Lin's hair hangs below her sash. A pair of framing locks drape over
  // the sleeves rather than intersecting the scarf in front.
  for(const s of [-1,1]) {
    lock(head,hair,[s*.138,-.406,.116],[s*.115,-.104,.084],[s*.085,.104,.042],.018,.032);
    lock(head,hair,[s*.089,.006,.11],[s*.071,.078,.104],[s*.014,.126,.066],.031,.023);
  }
  const tail=joint(head,'披发',0,.023,-.034);
  loft(tail,hair,[[-.697,.029,.023,0,-.164,low],[-.621,.105,.069,0,-.161,low],
    [-.381,.139,.056,0,-.124],[-.197,.131,.059,0,-.085],[-.071,.125,.073,0,-.054],
    [.035,.109,.066,0,-.037],[.094,.048,.033,0,-.034]]);
  for(let i=-2;i<=2;i++)lock(tail,i%2?low:hair,[i*.066,-.713+.018*i*i,-.183],[i*.04,-.55,-.194],[i*.052,-.321,-.153],.04,.018);
  return tail;
}

// Clothing for one poseable skeleton. Extra clothing is built once and swaps
// buffers on the same bones, so changing costume never duplicates draw calls.
function blouse(body,kind,work) {
  const child=kind===0, boy=kind===1;
  const fabric=work?0xe96972:child?cream:boy?pale:salmon;
  const band=work?0xc84957:child?lime:boy?0x477caf:0xbd494d;
  const mid=child&&!work?lime:fabric,hem=child&&!work?-.05:.032;
  loft(body,fabric,[
    [hem,.13,.1,0,0,child&&!work?0xd2c6aa:band],[hem+.006,.152,.119],
    [.094,.13,.105],[.156,.117,.087],[.192,.114,.083],[.196,.114,.083,0,0,mid],
    [.321,.118,.082,0,.006,mid],[.325,.118,.082,0,.006],
    [.392,.132,.075],[.431,.121,.066],[.449,.081,.049],[.455,.044,.042]
  ],24,(p,a,k)=>{
    const wave=Math.sin(a*5+.9);
    p.z+=wave*(k<3?.009:.002)+Math.cos(a*9-.8)*(k<4?.004:.001);
    if(k<2)p.x+=.005*Math.cos(a*7);
    p.y+=Math.sin(a*3)*.004;
    if(k<=1)p.y+=.007*Math.cos(a*4);
  });
  loft(body,skin,[[.407,.049,.049],[.524,.047,.05,0,.001]]);
  loft(body,band,[[.434,.084,.074],[.463,.069,.068],[.465,.043,.045]],28,(p,a,k)=>{
    const v=Math.pow(Math.max(0,Math.cos(a)),child&&!work?2.9:4);
    p.y-=v*(k===0?.044:k===1?.033:.004);
    p.z+=v*(k===0?.024:k===1?.020:.003);
  });
  if(child&&!work) {
    ell(body,0xe45b4d,0,-.011,0,.118,.063,.063,0,16);
    loft(body,skin,[[.441,.052,.052],[.454,.047,.049],[.491,.043,.046]],24,(p,a,k)=>{
      const v=Math.pow(Math.max(0,Math.cos(a)),4);
      p.y-=v*(k===0?.032:k===1?.027:0);
      p.z+=v*(k===0?.033:k===1?.03:.005);
    });
    for(const s of [-1,1]){
      stroke(body,lime,.009,[[s*.067,.443,.039],[s*.053,.426,.065],[s*.029,.405,.087],[0,.396,.093]],7);
    }
    stroke(body,0x86af52,.0037,[[-.057,.432,.05],[-.032,.403,.084],[0,.389,.096],[.032,.403,.084],[.057,.432,.05]],12);
  }
  if(work||!child) {
    if(work)ell(body,0xe96972,0,.005,0,.14,.087,.097);
    if(work||boy){
      const trim=work?0xbf4955:0x9dbbc0;
      stroke(body,trim,.0035,[[-.079,.44,.04],[-.056,.416,.074],[.026,.37,.091],[.033,.316,.093],[.03,.186,.087],[.028,.086,.111]],16);
      stroke(body,trim,.0035,[[.069,.445,.039],[.07,.4,.067],[.027,.369,.09]],6);
      stroke(body,work?0xf78087:0xf3fffc,.008,[[-.071,.445,.05],[-.05,.425,.074],[.026,.38,.09],[.06,.414,.061]],9);
    }
    const tie=work?0xffead2:boy?0x38658f:0xffcf68;
    for(const s of [-1,1]) {
      stroke(body,tie,.011,[[s*.11,.094,.056],[s*.098,.207,.049],[s*.104,.339,.075],[s*.119,.432,.046],[s*.105,.452,-.031],[s*.084,.395,-.07],[s*.029,work?.291:.32,-.085],[s*.114,.173,-.023]],16);
      if(work) {
        stroke(body,tie,.011,[[0,.28,-.092],[s*.064,.292,-.119],[s*.063,.263,-.121],[0,.278,-.096]]);
        stroke(body,tie,.008,[[0,.28,-.099],[s*.025,.223,-.103],[s*.04,.16,-.102]]);
      }
    }
    const sash=work?0xa7424b:boy?0x976694:navy;
    loft(body,sash,[[.025,.172,.141],[.056,.163,.138],[.079,.155,.133]],24);
    ell(body,sash,.051,.061,.133,.032,.022,.023);
    for(const s of [-1,1]) lock(body,sash,[.048+s*.049,-.083,.165],[.048+s*.021,-.015,.142],[.051,.061,.134],.019,.008);
    if(!child) {
      loft(body,boy?pale:navy,[[-.149,.187,.152],[-.071,.185,.146],[.013,.172,.128],[.037,.150,.117]],24,
        (p,a,k)=>{p.z+=.004*Math.sin(a*7);if(!k)p.y+=.008*Math.cos(a*4);});
    }
    if(kind===2) {
      loft(body,cream,[[.358,.119,.101],[.403,.123,.101],[.439,.106,.094],[.469,.059,.06]],24,
        (p,a,k)=>{p.y-=.016*Math.sin(a)*Math.cos(a);p.z+=.009*Math.cos(a);});
      stroke(body,cream,.021,[[-.088,.431,.032],[-.081,.411,.086],[-.022,.389,.111],[.057,.374,.103],[.096,.402,.066],[.076,.439,-.025]],13);
    }
  }
}
function sleeve(arm,kind,work) {
  const c=work?0xe96972:kind===0?cream:kind===1?pale:salmon;
  const tint=kind===0&&!work?lime:c;
  const radius=kind===0&&!work?.057:.081;
  const end=kind===2?-.13:-.215;
  loft(arm,c,[
    [end-.016,.022,.023,0,0,0xe0bfa1],[end-.015,radius,radius*1.09],
    [end+.023,radius*.973,radius*1.10],[end+.024,radius*.973,radius*1.10,0,0,tint],
    [-.112,radius*.92,radius,0,0,tint],[-.080,radius*.9,radius*.99,0,0,tint],
    [-.079,radius*.9,radius*.99],[-.027,.051,.059],[.013,.044,.051],
    [.036,.031,.039],[.042,.001,.001]
  ],16,(p,a,k)=>{
    if(k<4){p.y+=.005*Math.cos(a*3);p.z+=.005*Math.sin(a*4);}
    if(k===1||k===4)p.x*=1.095;
  });
  if (kind===2) ell(arm,skin,0,-.181,0,.035,.069,.036);
}
function hand(elbow,s) {
  loft(elbow,skin,[
    [-.163,.019,.021],[-.113,.023,.026],[-.048,.03,.033],
    [.01,.032,.035],[.025,.024,.03]
  ],12);
  ell(elbow,skinLight,0,-.178,.003,.024,.042,.029);
  ell(elbow,skinLight,-s*.017,-.182,.021,.012,.024,.013,-.27*s,8);
  for(let k=0;k<4;k++)ell(elbow,skin,-s*.004,-.205+(k===0?.007:0),-.016+.012*k,.012,.023,.009,.2*s,7);
}
function leg(upper,lower,foot,kind,work) {
  const child=kind===0,boy=kind===1,bare=kind===2||work;
  const cloth=work?0xe96972:child?0xe45b4d:boy?0x5185a0:salmon;
  const longPants=kind!==0||work;
  ell(upper,skin,0,-.142,0,.043,.145,.047);
  const hem=longPants?-.244:-.116;
  loft(upper,cloth,[
    [hem-.003,.001,.001,0,0,longPants?0xb74350:0x983d35],
    [hem-.008,.056,.065,0,0,longPants?cloth:0xbe4840],
    [hem,longPants?.073:.064,.081],[hem+.044,longPants?.088:.063,longPants?.094:.078],
    [-.052,longPants?.081:.06,longPants?.084:.072],[.006,.063,.071],[.035,.033,.05],[.051,.001,.001]
  ],16,(p,a,k)=>{if(k<4)p.z+=.004*Math.sin(a*5);});
  loft(lower,skin,[
    [-.277,.020,.021],[-.222,.021,.022],[-.152,.026,.032,0,-.004],
    [-.087,.034,.036,0,-.005],[-.047,.033,.035],[.006,.035,.038],[.027,.033,.033]
  ],14);
  ell(lower,skinLight,0,0,0,.033,.038,.037);
  if(!bare) {
    loft(lower,cream,[[-.286,.035,.035],[-.244,.035,.035],[-.243,.04,.041],
      [-.226,.038,.041],[-.219,.042,.041],[-.205,.039,.041],[-.201,.026,.029]],14,(p,a,k)=>{if(k>1)p.y+=.005*Math.cos(3*a+k*.4);});
    const sole=boy?navy:0xefe7d5,shoe=boy?0x5d8299:0xf5b635;
    loft(foot,sole,[[-.089,.001,.001,0,.027,0x937953],[-.089,.052,.091,0,.027,0x937953],[-.087,.061,.102,0,.027],
      [-.071,.062,.102,0,.027],[-.07,.062,.102,0,.027,shoe],
      [-.050,.061,.101,0,.026,shoe],[-.032,.058,.097,0,.024,shoe],
      [-.018,.051,.084,0,.011,shoe],[.006,.046,.061,0,-.002,shoe],
      [.013,.038,.04,0,-.003,shoe],[.011,.001,.001,0,-.003,shoe]],16);
    if(child) {
      for(let p=0;p<2;p++){
        const y=-.002-p*.014,z=.059+p*.023;
        stroke(foot,0xba7927,.008,[[-.034,y-.009,z-.01],[0,y+.002,z],[.034,y-.009,z-.01]],7);
        stroke(foot,0xffdd71,.006,[[-.033,y-.006,z-.009],[0,y+.006,z+.002],[.033,y-.006,z-.009]],7);
      }
      for(let i=0;i<5;i++)block(foot,0xc4ae8b,0,-.089,-.043+i*.035,i===0||i===4?.06:.092,.004,.024);
      stroke(foot,0xac772b,.0024,[[-.056,-.043,.062],[0,-.024,.113],[.056,-.043,.062]],9);
      block(foot,0xd38824,0,-.027,-.071,.031,.021,.008);
    }
  } else {
    loft(foot,skin,[[-.089,.038,.073,0,.037],[-.082,.044,.077,0,.033],[-.071,.045,.071,0,.032],[-.044,.039,.057,0,.016],[-.033,.033,.04],[-.014,.028,.033],[.009,.021,.023]],14);
    for(let k=0;k<5;k++)ell(foot,skinLight,.0165*(k-2),-.074,.103-.004*Math.abs(k-2),.009,.013,.022,0,8);
  }
}
// Balance a shifted hip over two planted feet. Both reactions use this
// stance, with the back foot carrying the weight in the office.
function plant(side,height,reach){
  const {thigh,knee,ankle}=side;
  const drop=height-.089;
  const c=(drop*drop+reach*reach-.263*.263-.283*.283)/(2*.263*.283);
  const bend=Math.acos(THREE.MathUtils.clamp(c,-1,1));
  thigh.rotation.x=-Math.atan2(reach,drop)-Math.atan2(.283*Math.sin(bend),.263+.283*Math.cos(bend));
  knee.rotation.x=bend;
  ankle.rotation.x=-thigh.rotation.x-bend;
}

// A flexed wrist needs a separate pivot at the end of the forearm. Keep
// the one-piece walking hand for ordinary poses; build these only on demand.
function articulatedWrist(side,grasp){
  const {s,elbow}=side;
  side.relaxed=elbow.children.find(m=>m.isMesh);
  const bend=joint(elbow,'腕部动作');
  side.bend=bend;
  loft(bend,skin,[
    [-.171,.017,.019],[-.115,.023,.026],[-.056,.029,.031],
    [-.019,.034,.032],[.008,.032,.029],[.024,.02,.017],[.03,.001,.001]
  ],14);
  const wrist=joint(bend,'手腕',0,grasp?-.19:-.167,0);
  side.wrist=wrist;
  if(grasp){
    // Knuckles wrap around the shaft's local Y axis.
    ell(wrist,skin,0,0,0,.031,.037,.032,0,14);
    for(let k=0;k<4;k++){
      const y=(k-1.5)*.014;
      stroke(wrist,skinLight,.008,[[.023,y,.01],[.01,y,.028],[-.012,y,.027],[-.023,y,.012]],6);
    }
    stroke(wrist,skinLight,.011,[[-.021,s*.015,-.017],[-.026,s*.025,.001],[-.019,s*.019,.023]],6);
  }else{
    // Local -Y points along the fingers, +Z is the open palm.
    ell(wrist,skinLight,0,-.018,0,.028,.034,.015,0,14);
    stroke(wrist,0xd29575,.0009,[[-.018,-.02,.011],[0,-.013,.014],[.015,-.022,.013]],5);
    for(let k=0;k<4;k++){
      const x=s*(k-1.5)*.012,y=-.074+.004*Math.abs(k-1);
      stroke(wrist,skinLight,.0063,[[x,-.033,0],[x*1.13,-.055,.002],[x*1.26,y,.014],[x*1.29,y+.006,.024]],7);
      ell(wrist,skin,x*1.29,y+.006,.024,.006,.006,.006,0,7);
    }
    stroke(wrist,skin,.009,[[s*.016,-.008,.003],[s*.031,-.019,.014],[s*.029,-.035,.023]],6);
  }
  finish(bend);
}

// In 017 the raised palm is directed away from the speaker. The shoulder,
// elbow, wrist and fingers turn independently of the recoil of the chest.
function recoilMotion(pelvis,body,head,tail,sides) {
  const axis=new THREE.Vector3(0,-1,0),v=new THREE.Vector3();
  const q=new THREE.Quaternion(),fore=new THREE.Quaternion(),handPose=new THREE.Quaternion();
  const euler=new THREE.Euler();
  return t=>{
    const breath=Math.sin(2.35*t),flinch=.5+.5*Math.sin(t*3.4),tremble=Math.sin(t*9);
    pelvis.position.set(0,.612-.012*flinch,.021-.01*flinch);
    pelvis.rotation.set(0,-.16+.034*breath,0);
    body.rotation.set(-.309-.113*flinch,.226+.036*breath,.005);
    head.rotation.set(.085+.047*flinch,.033+.026*breath,.035+.021*breath);
    tail.rotation.set(.19+.112*Math.sin(3.4*t-.72),-.17,.147+.056*breath);
    for(const side of sides) {
      const {arm,elbow,s}=side;
      if(!side.wrist){
        articulatedWrist(side,false);
        side.relaxed.visible=false;
        // Draw the sleeve back above the bend. The elbow stays at its
        // anatomical position and the undersleeve covers the upper arm.
        arm.children.find(o=>o.isMesh).scale.y=.696;
        const inner=joint(arm,'上臂');
        ell(inner,skin,0,-.173,0,.033,.076,.032,0,14);
        finish(inner);
      }
      plant(side,pelvis.position.y,s*.101-pelvis.position.z);
      const near=s>0;
      arm.rotation.set(near?.118:-.18,0,s*(near?.33:.41)+s*.039*breath);
      arm.position.y=.403+.014*flinch;
      // Aim in torso-parent space so the palm can hover in place while
      // the shoulders rise, without the forearm folding through the cuff.
      q.copy(body.quaternion).multiply(arm.quaternion);
      v.set(s*(near?.64:.62),.806+.063*flinch,(near?-.519:-.24)+.064*breath).normalize();
      fore.setFromUnitVectors(axis,v);
      elbow.quaternion.copy(q.invert()).multiply(fore);
      handPose.setFromEuler(euler.set(1.608+.093*breath+.036*tremble,Math.PI+s*.265,-s*.118));
      side.wrist.quaternion.copy(fore).invert().multiply(handPose);
    }
  };
}

// The oar sweeps across the near edge of the tub. All endpoints are in
// hull coordinates; the hull rolls independently of the standing actor.
function rowingMotion(body,head,tail,sides) {
  const v=()=>new THREE.Vector3();
  const axis=v().set(0,1,0),down=v().set(0,-1,0);
  const grip=v(),dir=v(),target=v(),pole=v(),upper=v(),fore=v();
  const inv=new THREE.Matrix4(),hullToBody=new THREE.Matrix4();
  const wrist=new THREE.Quaternion(),handle=new THREE.Quaternion();
  const upperLength=.21,lowerLength=.19;
  const pelvis=body.parent;
  return function row(t,oar) {
    if(!oar||!oar.parent)return;
    const phase=2.25*t,sweep=Math.sin(phase),dip=Math.cos(phase);
    // The handle moves around a fixed contact on the tub rim. The near
      // hand pulls back while the far hand pushes down along the shaft.
      grip.set(-.899-.018*sweep,1.222+.037*dip,.321+.021*sweep);
      const contactX=.043+.194*sweep;
      dir.set(contactX,.835,Math.sqrt(1.52**2-contactX**2)).sub(grip).normalize();

    const shaftLength=4.88;
    oar.scale.y=shaftLength/3.156;
    oar.position.copy(grip).addScaledVector(dir,1.55*oar.scale.y-.054);
    oar.quaternion.setFromUnitVectors(axis,fore.copy(dir).negate());
    oar.rotateY(.62+.41*dip);
    pelvis.position.set(0,.607+.006*dip,-.014*sweep);
    pelvis.rotation.y=-.19+.045*Math.sin(phase+.32);
    body.rotation.set(-.026-.073*sweep,-.325+.138*sweep,.037*dip);
    head.rotation.set(.047+.058*sweep,.255-.111*sweep,.017-.035*dip);
    tail.rotation.set(-.092+.044*dip,-.025,.347+.052*Math.sin(phase-.4));
    tail.scale.set(.832,.675,1);
    body.updateWorldMatrix(true,false);
    oar.parent.updateWorldMatrix(true,false);
    inv.copy(body.matrixWorld).invert();
    hullToBody.multiplyMatrices(inv,oar.parent.matrixWorld);
    handle.setFromUnitVectors(axis,upper.copy(dir).negate().transformDirection(hullToBody));
    for(const side of sides) {
      const {s,arm,elbow}=side;
      plant(side,pelvis.position.y,s*.126-pelvis.position.z);
      arm.position.y=s<0?.416+.012*dip:.372+.01*sweep;
      if(!side.wrist)articulatedWrist(side,true);
      side.relaxed.visible=false;side.bend.visible=true;
      // The shoulder blade slides a little on the ribcage at full reach.
        arm.position.set(s*.122,arm.position.y,0);
        target.copy(grip).addScaledVector(dir,s<0?0:.323).applyMatrix4(hullToBody).sub(arm.position);
        const reach=Math.max(0,1-.399/target.length());
        arm.position.addScaledVector(target,reach);
        target.multiplyScalar(1-reach);
      const length=target.length();
      const span=Math.min(length,upperLength+lowerLength-.00001);
      target.normalize();
      pole.set(s,s<0?-.19:-.99,s<0?.09:.44);
      pole.addScaledVector(target,-pole.dot(target)).normalize();
      const along=(upperLength*upperLength-lowerLength*lowerLength+span*span)/(2*span);
      const bend=Math.sqrt(Math.max(0,upperLength*upperLength-along*along));
      upper.copy(target).multiplyScalar(along).addScaledVector(pole,bend);
      fore.copy(target).multiplyScalar(length).sub(upper);
      arm.quaternion.setFromUnitVectors(down,upper.normalize());
      elbow.scale.y=fore.length()/lowerLength;
      wrist.setFromUnitVectors(down,fore.normalize());
      elbow.quaternion.copy(arm.quaternion).invert().multiply(wrist);
      side.wrist.quaternion.copy(wrist).invert().multiply(handle);
    }
  };
}

function human(kind,cheer=false) {
  const child=kind===0;
  const root=joint(null,['千寻','白龙','小玲'][kind]);
  const pelvis=joint(root,'重心',0,.631,0),body=joint(pelvis,'上身');
  const head=joint(body,'头部',0,.61,.008);
  const eyes=child?travelerFace(root,head,cheer):face(head,kind,false);
  const tail=hairCap(head,kind);
  if(child)for(const s of [-1,1]){
    ell(head,skinLight,s*.106,-.024,.008,.022,.046,.027,-s*.162,22);
    ell(head,0xe8ad8d,s*.118,-.026,.011,.0118,.032,.018,-s*.157,18);
    stroke(head,0x915b48,.00134,[[s*.126,-.043,.013],[s*.13,-.032,.018],[s*.13,-.019,.016],[s*.129,-.008,.003],[s*.125,-.007,-.001]],9);
  }
  const sides=[-1,1].map(s=>{
    const arm=joint(body,'肩',s*.122,.401,0);
    const elbow=joint(arm,'肘',0,-.21,0);
    const thigh=joint(pelvis,'髋',s*.063,0,0);
    const knee=joint(thigh,'膝',0,-.263,0);
    const ankle=joint(knee,'踝',0,-.283,0);
    hand(elbow,s);
    return {s,arm,elbow,thigh,knee,ankle};
  });
  function dress(work) {
    blouse(body,kind,work);
    for(const side of sides){
      sleeve(side.arm,kind,work);
      leg(side.thigh,side.knee,side.ankle,kind,work);
    }
  }
  dress(false);
  finish(root);
  if(child) {
    const wardrobe=[body,...sides.flatMap(a=>[a.arm,a.thigh,a.knee,a.ankle])].map(j=>{
      const mesh=j.children.find(m=>m.isMesh);
      return {j,mesh,casual:mesh.geometry};
    });
    root.userData.setUniform=active=>{
      if(active&&!wardrobe[0].work) {
        dress(true);
        for(const item of wardrobe){
          item.work=mergeGeometries(bones.get(item.j));
          bones.delete(item.j);
        }
      }
      for(const item of wardrobe)item.mesh.geometry=active?item.work:item.casual;
      root.userData.uniform=!!active;
    };
  } else {
    root.scale.setScalar(kind===1?1.127:1.216);
    head.scale.setScalar(kind===1?.951:.928);
  }
  if(child)root.userData.recoil=recoilMotion(pelvis,body,head,tail,sides);
  if(kind===2)root.userData.row=rowingMotion(body,head,tail,sides);
  const shirt=body.children.find(m=>m.isMesh).geometry;
  const hem=shirt.attributes.position, baseHem=hem.array.slice(0,48*3);
  let last=-1,phase=0,move=0;
  function update(t,speed01=0,riding=false) {
    const dt=last<0?1/60:THREE.MathUtils.clamp(t-last,0,.085);
    last=t;
    const sit=riding==='sit';
    if(kind===2)tail.scale.set(1,1,1);
    if(kind===2)for(const side of sides){
      if(side.bend){side.relaxed.visible=true;side.bend.visible=false;side.arm.position.y=.401;}
    }
    move=THREE.MathUtils.damp(move,riding?0:THREE.MathUtils.clamp(speed01,0,1),16,dt);
    if(riding)move=0;
    const u=move,step=Math.min(1,u*2.25);
    phase+=dt*(6.25+7.9*u);
    const sway=Math.sin(phase),breath=Math.sin(t*2.15+kind*.92);
    const rest=Math.sin(t*1.74+kind);
    const swing=Math.sin(phase*2);
    if (child&&!root.userData.uniform) {
      // Move the two lower rings above the lifted thigh when sitting down.
      for(let i=0;i<48;i++){
        const x=baseHem[3*i], z=baseHem[3*i+2];
        const front=Math.min(1,Math.max(0,(z+.035)*8.4));
        const lift=sit?.111*front:(.026*step+.029*u*front);
        hem.setY(i,baseHem[3*i+1]+lift);
        hem.setZ(i,z+(sit?.044*front:.013*step*front));
      }
      hem.needsUpdate=true;
    }
    const bounce=step*(.012+.025*u);
    const hip=sit?.546:.631+(.002*breath-.002)*(1-step)-step*(.009+.027*u)+bounce*(.5-.5*Math.cos(phase*2));
    pelvis.position.set(.016*step*sway,hip,sit?.003:0);
    pelvis.rotation.y=-.081*step*Math.cos(phase);
    body.rotation.set((sit?.065:riding?.03:.016)+.15*u+.013*breath,.155*step*Math.cos(phase),riding?.025*rest:.022*sway*step);
    head.rotation.set(-.052*u-.02*breath+.01*step*swing,.12*(1-step)*Math.sin(t*.77+kind*2)-.067*step*Math.cos(phase),.025*rest-.017*step*sway);
    const openness=1-.965*Math.pow(Math.max(0,Math.cos(t*1.785+kind*2.1+1.6+.36*Math.sin(t*.99))),235);
    if(child)eyes.update(t,openness);
    else eyes.scale.y=openness;
    if(tail) {
      tail.rotation.x=child?(.05+.06*breath+.61*u+.205*swing*step):.08+.022*breath;
      tail.rotation.z=.052*rest+.21*step*Math.sin(phase-.45);
      tail.rotation.y=.05*breath+.08*sway*step;
    }
    for(const {s,arm,elbow,thigh,knee,ankle} of sides) {
      const a=phase+(s===1?0:Math.PI),front=Math.cos(a);
      const recovery=Math.max(0,-Math.sin(a));
      const reach=(.092+.194*u)*step;
      // Two-bone inverse kinematics. A low, planted foot sweeps backward
      // in the contact phase, with heel lift concentrated in the recovery.
      const z=front*reach;
      const up=step*(.079+.148*u)*Math.pow(recovery,1.45);
      const dy=hip-.089-up;
      const dist=Math.min(.54599,Math.hypot(dy,z));
      const bend=Math.acos(THREE.MathUtils.clamp((dist*dist-.263*.263-.283*.283)/(2*.263*.283),-1,1));
      const offset=Math.atan2(.283*Math.sin(bend),.263+.283*Math.cos(bend));
      thigh.position.x=s*(sit?.037:.063);
      thigh.scale.x=sit?.84:1;
      thigh.rotation.x=sit?-1.46:-Math.atan2(z,dy)-offset;
      knee.scale.x=sit?1/.84:1;
      knee.rotation.z=sit?s*.076:0;
      knee.rotation.x=sit?1.51+.041*rest*s:bend;
      ankle.rotation.x=sit?.16:-thigh.rotation.x-knee.rotation.x+recovery*.32*u;
      ankle.rotation.y=s*.058;
      arm.rotation.x=sit?-.458:riding?.10+.08*s*rest:.09+.2*u+front*step*(.43+.61*u);
      arm.rotation.z=s*(sit?-.015:riding?.44+.085*breath:.25+.032*u+.013*breath);
      elbow.scale.y=sit?1.158:1;
      elbow.rotation.x=sit?-.313:riding?-.55:-.23-1.22*u+.12*front*step;
      elbow.rotation.z=-s*(sit?.444:.31+.07*step);
    }
  }
  update(0);
  return {root,update};
}

// The traveller and these four roles use the costume silhouettes in the
// supplied stills 002, 009, 019, 020, 022, 024, 048 and 050.
function faceless() {
  const root=joint(null,'无脸男'),drift=joint(root,'影子'),mask=joint(drift,'面具',0,1.62,.211);
  const body=loft(drift,0x100e1c,[
    [0,.185,.135],[.21,.245,.145],[.68,.262,.168],[1.22,.258,.175],
    [1.49,.211,.188],[1.67,.198,.191],[1.81,.147,.138],[1.883,.075,.087],[1.9,.001,.001]],24);
  const colors=[];
  const pos=body.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const y=pos.getY(i);
    colors.push(.001,.001,.0021,Math.min(.995,.054+Math.pow(y/1.28,.64)*.985));
  }
  body.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  const shade=new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false});
  const standing=bake(drift,shade);
  // In the carriage the robe pools on the cushion and drapes over its edge.
  const seated=joint(root,'坐姿');
  const cloth=loft(seated,0x171422,[
    [.025,.302,.068,0,.258],[.194,.309,.079,0,.26],[.392,.318,.091,0,.248],
    [.45,.335,.198,0,.13],[.499,.356,.257,0,.088],[.576,.366,.266,0,.087],
    [.674,.351,.236,0,.058],[.821,.329,.216,0,.034],[.964,.288,.196,0,.016],
    [1.11,.245,.199],[1.32,.218,.194],[1.456,.19,.156],
    [1.507,.166,.14],[1.556,.123,.119],[1.586,.08,.081],[1.604,.037,.042],[1.608,.001,.001]],32,
    (p,a,k)=>{if(k<6)p.z+=.018*Math.sin(a*5);});
  const tint=[];
  for(let i=0;i<cloth.attributes.position.count;i++){
    const y=cloth.attributes.position.getY(i);
    tint.push(.004,.004,.009,Math.min(.952,.211+.767*y));
  }
  cloth.setAttribute('color',new THREE.Float32BufferAttribute(tint,4));
  bake(seated,shade);
  const hands=joint(seated,'双手');
  for(const s of [-1,1]){
    const c=0x443940;
    stroke(hands,c,.014,[[.191*s,.682,.274],[.184*s,.638,.30],[.132*s,.605,.34],[.111*s,.579,.35]]);
    ell(hands,c,.111*s,.57,.351,.016,.024,.014,-s*.44);
    for(let i=0;i<4;i++){
      const x=.097+i*.008;
      stroke(hands,c,.004,[[x*s,.568,.35],[(x-.006)*s,.555,.357],[(x-.004)*s,.535+.004*i,.356]],4);
    }
  }
  loft(mask,0xfffae7,[[-.253,.002,.001],[-.246,.064,.024],[-.218,.094,.034],
    [-.152,.122,.048],[-.013,.142,.061],[.118,.143,.057],
    [.19,.125,.048],[.229,.088,.035],[.25,.038,.019],[.255,.001,.001]],26);
  for(const s of [-1,1]) {
    const eye=ell(mask,0x16141c,0,0,0,.032,.013,.0055,s*.07);
    eye.rotateY(s*.267).translate(s*.081,.044,.0497);
    const purple=0x887598;
    loft(mask,purple,[[.089,.013,.004,s*.066,.050],[.094,.016,.006,s*.066,.052],
      [.129,.01,.004,s*.067,.048],[.14,.001,.001,s*.067,.046]],9);
    loft(mask,purple,[[-.106,.001,.001,s*.08,.042],[-.074,.011,.005,s*.081,.045],
      [.003,.018,.006,s*.079,.05],[.011,.015,.004,s*.079,.052]],10);
    stroke(mask,0x38303a,.004,[[s*.063,.022,.055],[s*.082,.020,.052],[s*.1,.022,.044]],5);
  }
  ell(mask,0x1b1820,0,-.167,.044,.072,.014,.01);
  ell(mask,0x756c77,0,-.198,.037,.031,.006,.005);
  finish(root);
  function update(t,speed01=0,riding=false){
    const sit=riding==='sit';
    standing.visible=!sit;
    seated.visible=sit;
    hands.position.y=.004*Math.sin(t*1.55);
    drift.position.y=(sit?.455:.026)+.012*Math.sin(1.55*t);
    drift.scale.y=sit?.60:1;
    drift.rotation.z=.018*Math.sin(1.3*t);
    mask.scale.y=sit?1/.60:1;
    mask.position.y=sit?1.395:1.62;
    mask.rotation.set(.066*Math.sin(t*1.43),.094*Math.cos(t*.67),.032*Math.sin(t*.85));
  }
  update(0);
  return {root,update};
}
function kasuga(){
  const root=joint(null,'春日神'),robe=joint(root,'神衣'),cap=joint(robe,'冠',0,1.39,0);
  const capPurple=0x4b335d;
  loft(robe,0xbb3542,[[.035,.347,.27,0,0,0x862842],[.063,.353,.275],
    [.487,.312,.234],[.975,.255,.191],[1.116,.28,.184],[1.185,.149,.132],[1.21,.098,.099]],
    32,(v,a,k)=>{v.z+=Math.cos(13*a)*.021;v.x+=Math.sin(13*a)*.014;if(!k)v.y+=.014*Math.cos(4*a);});
  for(const s of [-1,1]){
    loft(robe,0xd44550,[[.172,.001,.001,s*.553,.02],[.352,.078,.182,s*.451,0],
      [.774,.136,.208,s*.377,-.014],[1.003,.136,.171,s*.291,-.035],
      [1.109,.091,.126,s*.224,0],[1.171,.04,.086,s*.163,0]],14);
    stroke(robe,0x8d2136,.016,[[s*.213,.17,.178],[s*.143,.484,.203],[s*.10,.886,.18],[s*.188,1.126,.136]],9);
  }
  loft(robe,0x53526e,[[1.049,.176,.159,0,.084],[1.149,.104,.139,0,.066],[1.218,.111,.112]],24,
   (p,a,k)=>{p.z+=.007*Math.cos(12*a);});
  loft(cap,capPurple,[[-.18,.115,.098],[.034,.156,.148],[.135,.137,.136],
    [.254,.072,.076],[.343,.061,.062],[.365,.042,.036],[.373,.001,.001]],20);
  block(cap,0x71446f,0,.25,0,.747,.06,.062);
  block(cap,0x563056,0,.229,0,.748,.018,.063);
  loft(cap,cream,[[.171,.118,.12],[.184,.112,.115]],22);
  for(const s of [-1,1])stroke(cap,cream,.005,[[0,.175,.108],[s*.102,.112,.079],[s*.139,.045,.033]]);
  // Folded white veil, with two points at the hem and a notched centre.
  const corners=[[-.153,.037],[-.164,-.315],[0,-.165],[.164,-.315],[.153,.037]];
  const veil=new THREE.Shape(corners.map(([x,y])=>new THREE.Vector2(x,y)));
  const geo=new THREE.ExtrudeGeometry(veil,{depth:.018,bevelEnabled:false});
  const indexed = new THREE.BufferGeometry().copy(geo);
  if(!indexed.index) indexed.setIndex(Array.from({length:indexed.attributes.position.count},(_,i)=>i));
  part(cap,indexed.translate(0,0,.142),cream);
  for(let k=0;k<3;k++){
    const y=.018-k*.03;
    stroke(cap,0x19151c,k===2?.010:.006,[[-.119,y-.061,.164],[0,y,.164],[.119,y-.061,.164]],2);
  }
  for(const s of [-1,1]) {
    stroke(cap,ink,.004,[[s*.014,-.106,.164],[s*.014,-.15,.164],[s*.033,-.164,.164]],5);
    for(let a=0;a<2;a++)stroke(cap,ink,.004,[[s*.055,-.117-a*.017,.164],[s*.121,-.103-a*.017,.164]],2);
    for(let a=0;a<3;a++)ell(cap,0x211a26,s*(.099+.018*Math.sin(a*TAU/3)),-.189+.017*Math.cos(a*TAU/3),.164,.011,.016,.005,a*TAU/3,7);
  }
  finish(root);
  return {root,update(t,speed01=0) {
    robe.position.y=.018+.021*Math.sin(t*(2+speed01*3));
    robe.rotation.z=.024*Math.sin(t*1.5);
    cap.rotation.set(.042*Math.sin(1.78*t),.15*Math.sin(t*.71),0);
  }};
}
export function createTraveler(cheer=false){ return human(0,cheer); }
export function createResident(index){
  switch(index){
    case 0:return faceless();
    case 1:return human(1);
    case 2:return human(2);
    default:return kasuga();
  }
}

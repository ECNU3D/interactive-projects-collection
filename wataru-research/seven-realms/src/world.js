import {hinterland} from './terrain-wild.js'
import {countryside} from './world-terrain.js';
import {settle} from './world-villages.js';
import * as T from 'three';

// Seven realms. The terrain is painted locally in world coordinates. Architectural
// pieces are combined by motion group with baked sky and sun lighting.
const TAU=Math.PI*2, PI=Math.PI, {sin,cos,abs,sqrt,hypot,pow}=Math;
const themes=[
 ['2672e3','92e6ff','fff4c2','85ca42','5ca739','cbe861','f1c977','d69449','d95f32','23776b','ef4830','ffc83a','fff1cf'],
 ['1794bb','a0f0d8','fff3b9','76bc4c','348b56','c7e969','e5b565','a66b3e','9e5a37','156958','ec5768','ffd355','fff8d0'],
 ['4273db','ffd686','ffedb6','efb959','e59942','ffe395','efcf91','b8754a','cd6339','1c8392','cd394e','ffd24e','fff1c3'],
 ['203588','86bbeb','e6dbee','d0edfa','89c9ec','f2ffff','a7c5ea','6291c3','515fa7','4f69ab','ab6dee','9ff9ff','effeff'],
 ['30245e','fe908b','ffda8c','696587','49456b','a79598','84879d','49465d','494066','244565','fa6941','ffbb45','cbd6e6'],
 ['0875ce','7beaff','fffcc9','a6da76','4aba86','e0f6a7','f2d391','cd9a57','aa7055','098793','ff6b39','ffcc4a','fff4d2'],
 ['743c9d','ffa9a4','ffefa1','a1cf8c','658672','e5df9e','f6e5c2','caa064','a03556','305a73','e44133','ffd45f','fff9df']
].map(row=>row.map(c=>'#'+c));
const V=T.Vector3, C=T.Color, M=T.Matrix4, Y=new V(0,1,0);
function PRNG(i){return ()=>((i=Math.imul(i,1664525)+1013904223>>>0)/4294967296)}
function texture(size){
 const c=document.createElement('canvas');c.width=c.height=size;
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 return [c.getContext('2d'),t];
}
function discPaint(radius,pal,level,battle){
 const [, , ,grass,shade,light,sand,brown,rock,teal,red,gold,cream]=pal;
 const [c,tex]=texture(battle?1536:2048),u=c.canvas.width/(radius*2),rand=PRNG(level*511+84);
 // CircleGeometry UV +Y points north, canvas +y points south.
 c.translate(radius*u,radius*u);c.scale(u,u);
 function ellipse(x,y,rx,ry,f,angle=0){c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.fillStyle=f;c.fill()}
 function ring(r,w,ink){c.beginPath();c.arc(0,0,r,0,TAU);c.strokeStyle=ink;c.lineWidth=w;c.stroke()}
 function line(p,w,color){c.beginPath();p.forEach(([x,z])=>c.lineTo(x,z));c.lineWidth=w;c.strokeStyle=color;c.stroke()}
 function facet(p,f,b){c.beginPath();p.forEach(([x,z])=>c.lineTo(x,z));c.closePath();c.fillStyle=f;c.fill();if(b){c.strokeStyle=b;c.lineWidth=.018;c.stroke()}}
 function brick(x,z,w,h){
  const e=.05+rand()*.099;
  let p=[[x+e,z],[x+w-.067,z],[x+w,z+e],[x+w,z+h-e],[x+w-e,z+h],[x+.085,z+h],[x,z+h-.07],[x,z+e]];
  facet(p,sand);facet(p,rand()>.35?'#fff6d5'+Math.round(14+rand()*60).toString(16).padStart(2,'0'):'#a0512419');
  line([p[7],p[0],p[1]],.047,'#fff9c766');line([p[3],p[4],p[5]],.055,'#90442740');
  if(rand()<.117) line([[x+.22,z+h],[x+.28,z+h-.122],[x+.46,z+h-.162]],.023,'#8d624533');
 }
 c.fillStyle=grass;c.fillRect(-26,-26,52,52);
 if(!battle){
  for(let j=0;j<460;j++){
   let x=50*rand()-25,y=50*rand()-25,r=.5+rand()*4;
   let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,(j%3?light:shade)+'74');g.addColorStop(1,(j%3?light:shade)+'00');
   ellipse(x,y,r,r,g);
  }
  for(let j=0;j<9500;j++)ellipse(rand()*50-25,rand()*50-25,.03+rand()**3*.36,.012+rand()*.096,j%3?shade+'45':light+'89',rand()*.75-.37);
  const road=(x0,x1,w)=>{
   c.fillStyle=brown;c.fillRect(-w,x0,2*w,x1-x0);
   for(let z=x0;z<x1-.2;){
    let h=Math.min(x1-z,.8+rand()*.5),n=3+Math.floor(rand()*2),xs=-w+.071;
    for(let j=0;j<n;j++){
     let next=j===n-1?w-.07:(j+1)*2*w/n-w+(rand()-.5)*.48;
     brick(xs,z+.018,next-xs-.032,h-.046);xs=next;
    }
    for(let s of [-1,1])brick(s*(w+.128)-.14,z+.02,.28,h-.058);
    z+=h
   }
  };
  for(let angle of [-1.125,1.125,-2.088,2.088]){
   c.save();c.rotate(angle);road(1.42,18.52,1.14);c.restore();
  }
  for(let r of [9.9,10.95,12.02]){
   let count=r>12?64:55;
   ring(r+.5,1.065,brown);
   for(let i=0;i<count;i++){
    const a=TAU*i/count+(r>10?.03:0),b=a+TAU/count-.004;
    c.beginPath();c.arc(0,0,r+.013,a,b);c.arc(0,0,r+1.005,b,a,true);c.closePath();
    c.fillStyle=sand;c.fill();c.fillStyle=rand()>.45?'#fff0c337':'#9d5b2a15';c.fill();c.strokeStyle='#fff8c855';c.lineWidth=.046;c.stroke()
   }
  }
  road(-25,25,2.54);
  // Grass sweeps over the verge in tiny clumps, exposed pebbles catch the sun.
  const scatter=PRNG(505);
  for(let i=0;i<690;i++){
    let h=scatter()*50-25,x=(2.794+scatter()*.313)*(i%2?1:-1),r=.031+scatter()*.118;
    if(hypot(h,x)<4.34||abs(h)<6.031||abs(h)>9.42&&abs(h)<13.213)continue;
    ellipse(x,h,r,r*.592,shade+'77');ellipse(x-.017,h-.054,r*.881,r*.514,i%3?light+'ce':cream+'ad');
  }
  // Soft shadows in the island rim and shimmering chips in the pavement.
  const rim=c.createRadialGradient(0,0,16,0,0,25);rim.addColorStop(0,'#21402600');rim.addColorStop(.83,'#2140262b');rim.addColorStop(1,'#29562c78');ellipse(0,0,25,25,rim);
  for(let j=0;j<12500;j++)ellipse(rand()*50-25,rand()*50-25,.011+rand()*.06,.011+rand()*.027,j%2?'#fffbea4d':'#412c290f');
 } else {
  c.fillStyle=brown;c.fillRect(-18,-18,36,36);
  for(let r=0;r<17;r+=1.7){
   let n=12+Math.floor(r/3)*12;
   for(let j=0;j<n;j++){
    let a=TAU*j/n,b=a+TAU/n-.002;
    c.beginPath();c.arc(0,0,r+1.69,a,b);c.arc(0,0,r+.03,b,a,true);c.closePath();
    c.fillStyle=(r>14||r>8&&r<9)?teal:sand;c.fill();c.fillStyle=rand()>.46?'#fff9eb49':'#74428518';c.fill();
    c.strokeStyle='#fff9c966';c.lineWidth=.035;c.stroke();
   }
  }
  for(let r of [8.48,8.73,10.14,14.86,15.25,15.66,16.81])ring(r,.092,gold);
  for(let i=0;i<48;i++){
   c.rotate(TAU/48);facet([[0,15.46],[.42,16],[0,16.56],[-.42,16]],gold);facet([[0,15.68],[.203,16],[0,16.34],[-.203,16]],red);
   if(i%4===0)facet([[0,11.28],[.22,12.2],[0,14.61],[-.22,12.2]],cream);
  }
 }
 const s=battle?2:1;c.scale(s,s);
 ellipse(0,0,4.32,4.32,brown);ellipse(0,0,4.18,4.18,cream);ellipse(0,0,4.01,4.01,teal);
 for(let r of [3.92,3.75,2.82,2.63,1.5])ring(r,.048,gold);
 for(let i=0;i<28;i++){
  c.rotate(TAU/28);facet([[-.117,3.52],[0,3.08],[.117,3.52],[0,3.68]],gold);
  if(i%4===0){
   facet([[0,3.59],[-.41,2.39],[-.61,2.16],[0,.91],[.61,2.16],[.41,2.39]],gold);
   facet([[0,3.13],[-.25,2.31],[0,1.39],[.25,2.31]],red);
  }
 }
 ellipse(0,0,1.39,1.39,gold);ellipse(0,0,1.223,1.223,red);
 for(let i=0;i<3;i++){
  c.rotate(TAU/3);c.beginPath();c.moveTo(-.22,.25);c.bezierCurveTo(-.66,.98,.23,1.382,.88,.34);c.quadraticCurveTo(.45,.817,.36,.414);c.bezierCurveTo(.31,0,-.054,.024,-.22,.25);c.fillStyle=cream;c.fill()
 }
 return tex;
}

export function buildWorld(scene,level=1,sites=null){
 const expanded=!!sites?.length,shift=expanded?-598:0;
 const L=Math.max(1,Math.min(7,Math.round(level)||1)),pal=themes[L-1],rng=PRNG(29237+L),pick=a=>a[Math.floor(rng()*a.length)];
 const [top,horizon,sun,grass,shade,light,sand,soil,rock,teal,red,gold,cream]=pal;
 const root=new T.Group();root.name='Realm '+L;scene.add(root);
 const oldFog=scene.fog,oldBG=scene.background;
 const fog=expanded?new T.Fog(horizon,94,1240):new T.FogExp2(horizon,L===5?.00545:.00435);scene.fog=fog;scene.background=new C(horizon);
 const objs=[],textures=new Set(),obstacles=[],motion=[];
 const skyLight=new T.HemisphereLight(L===4?0xd5ebff:0xfff9ec,0xb6a7bc,1.88);
 const key=new T.DirectionalLight(L===4?0xd6fbff:0xfff0d2,2.1);key.position.set(-28,47,27);
 const rim=new T.DirectionalLight(0xb3efff,1.06);rim.position.set(8,17,-30);
 root.add(key,skyLight,rim);
 const add=(geo,mat,name)=>{
  const o=new T.Mesh(geo,mat);o.name=name;root.add(o);objs.push(o);if(mat.map)textures.add(mat.map);return o;
 };
 const sky=add(new T.SphereGeometry(expanded?1900:458,40,20),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,depthTest:false,fog:false,
   uniforms:{high:{value:new C(top)},low:{value:new C(horizon)},warm:{value:new C(sun)},night:{value:L===4?1:0},stars:{value:0},sunDir:{value:new V(-.475,.408,-1.)}},
   vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 v;uniform vec3 high,low,warm,sunDir;uniform float night,stars;
   void main(){
    vec3 d=normalize(v);float a=smoothstep(-.065,.55,d.y);
    vec3 c=mix(low,high,pow(a,.61));
    float r=length(d-normalize(sunDir));
    float h=dot(d,normalize(sunDir));
    c+=warm*(pow(max(0.,h),22.)*.32+pow(max(0.,h),180.)*.43);
    float size=mix(.035,.086,night);
    c=mix(c,warm*1.36,1.-smoothstep(size,size+.002,r));
    c+=.015*sin(d.y*91.+d.x*3.)*exp(-max(d.y,.0)*7.);
    if(stars>.01&&d.y>.02){
     vec2 uv=vec2(atan(d.z,d.x),asin(d.y))*98.;
     vec2 cell=floor(uv);
     float s=fract(sin(dot(cell,vec2(37.71,162.93)))*32754.713);
     c+=step(.978,s)*stars*(1.-smoothstep(.04,.198,length(fract(uv)-.5)))*smoothstep(.02,.32,d.y);
    }
    gl_FragColor=vec4(max(c,vec3(0.)),1.);
    #include <colorspace_fragment>
   }`
 }),'Painted sky');sky.frustumCulled=false;sky.renderOrder=-1000;
 sky.onBeforeRender=(_,__,cam)=>{sky.position.copy(cam.position);sky.updateMatrixWorld()};
 const faceCache={},colors={},scratch=new V(),trans=new M(),normals=new T.Matrix3(),sdir=new V(-.52,.82,.31).normalize();
 let a=[],cols=[],sw=[],tw=[],swayBase=null,swayTop=1,swayX=0,swayZ=0,frame=new M();
 // 树冠摇摆：画野外树木时记下树根高度和位置，每个顶点按离树根的高度得到摆动权重
 const swayFrom=(base,top=1,x=0,z=0)=>{if(base==null){swayBase=null;return}const w=new V(x,base,z).applyMatrix4(frame);swayBase=w.y;swayTop=top;swayX=w.x;swayZ=w.z};
 // 松树和棕榈树也随风摆动；已经在别的树的摆动范围里画的就沿用外层设置。
 const swaying=(x,z,top,fn)=>{if(swayBase!=null)return fn();swayFrom(0,top,x,z);fn();swayFrom(null)};
 const shadeColor=c=>colors[c]||(colors[c]=new C(c));
 const duskGlow={value:0};
 const flat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 // A soft screen-door cutout keeps nearby eaves and trunks from hiding the
 // character when the follow camera skirts the edge of the island.
 flat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 viewAt;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nviewAt=mvPosition.xyz;');
  shader.fragmentShader='varying vec3 viewAt;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float depthToEye=-viewAt.z;
    if(depthToEye<4.96){
      float radius=length(viewAt.xy);
      float vis=max(smoothstep(.70,1.54,radius), smoothstep(4.29,4.96,depthToEye));
      if (fract(dot(floor(gl_FragCoord.xy),vec2(.754877,.569841)))>=vis) discard;
    }`)
  if(expanded){
   shader.uniforms.duskGlow=duskGlow;
   shader.fragmentShader="uniform float duskGlow;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
      float golden=smoothstep(.67,1.,vColor.r)*smoothstep(.2,.65,vColor.g)*(1.-smoothstep(.07,.105,vColor.b));
      outgoingLight+=vec3(.83,.38,.07)*golden*duskGlow;
      #include <opaque_fragment>`)
  }
 };
 // 野外树木单独一种材质：树冠随风摆动，被砍倒的树在顶点着色器里收起来
 const chopList={value:Array.from({length:16},()=>new V(1e5,1e5,0))};let chopNext=0
 const swayGLSL=`attribute float sway;attribute vec2 treeAt;uniform float breeze;uniform vec3 chopList[16];`
 const swayVertex=`#include <begin_vertex>
   for(int i=0;i<16;i++){if(abs(treeAt.x-chopList[i].x)+abs(treeAt.y-chopList[i].y)<.05){transformed=vec3(treeAt.x,-60.,treeAt.y);}}
   float swW=sway*(.75+.25*sin(breeze*.37+treeAt.x*.05));
   transformed.x+=swW*(.17*sin(breeze*1.35+treeAt.x*.37+treeAt.y*.21)+.05*sin(breeze*3.9+position.y*1.7+position.x));
   transformed.z+=swW*(.11*cos(breeze*1.08+treeAt.y*.29)+.04*cos(breeze*4.3+position.y*1.3));`
 const forestMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 forestMat.onBeforeCompile=sh=>{flat.onBeforeCompile(sh);sh.uniforms.breeze=breeze;sh.uniforms.chopList=chopList;sh.vertexShader=swayGLSL+'\n'+sh.vertexShader.replace('#include <begin_vertex>',swayVertex)}
 forestMat.customProgramCacheKey=()=>'forest-sway-'+expanded
 const forestDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
 forestDepth.onBeforeCompile=sh=>{sh.uniforms.breeze=breeze;sh.uniforms.chopList=chopList;sh.vertexShader=swayGLSL+'\n'+sh.vertexShader.replace('#include <begin_vertex>',swayVertex)}
 function chop(x,z){chopList.value[chopNext].set(x,z,1);chopNext=(chopNext+1)%16}
 const append=(p,q,r,k=1)=>{const c=shadeColor(r);a.push(p.x,p.y,p.z);cols.push(c.r*k*(.91+.09*q),c.g*k*(.94+.06*q),c.b*k*(1.08-.08*q))
   const w=swayBase==null?0:Math.pow(Math.max(0,Math.min(1,(p.y-swayBase)/swayTop)),1.5);sw.push(w);tw.push(swayBase==null?1e5:swayX,swayBase==null?1e5:swayZ)};
 function geo(geom,col,matrix,sky=0){
   trans.multiplyMatrices(frame,matrix);normals.getNormalMatrix(trans);
   const ps=geom.attributes.position,ns=geom.attributes.normal,idx=geom.index;
   const n=new V();
   for(let i=0,len=idx?idx.count:ps.count;i<len;i++){
    const j=idx?idx.getX(i):i;
    // 树冠用球面法线，明暗从受光面平滑过渡到背光面，不再一块一块；树冠下半部分再压暗一些
    const leaf=geom===orb&&swayBase!=null;
    (leaf?n.fromBufferAttribute(ps,j):n.fromBufferAttribute(ns,j)).applyMatrix3(normals).normalize();
    let q=Math.max(0,n.dot(sdir)),v=sky||(.47+q*.74+n.y*.09);
    scratch.fromBufferAttribute(ps,j).applyMatrix4(trans);
    if(leaf&&!sky){const rel=(scratch.y-swayBase)/Math.max(.1,swayTop);v=(.4+q*.62+n.y*.14)*(.74+.34*Math.min(1,Math.max(0,(rel-.35)/.6)))}
    append(scratch,q,col,v);
   }
 }
 function tri(p,q,r,c,k=1){for(let v of [p,q,r])append(scratch.set(...v).applyMatrix4(frame),1,c,k)}
 function batch(label,x=0,y=0,z=0,fn){
   const A=a,H=cols,S=sw,TW=tw,W=frame;a=[];cols=[];sw=[];tw=[];frame=new M();
   fn();let m=flush(label);m.position.set(x,y,z);a=A;cols=H;sw=S;tw=TW;frame=W;return m
 }
 function flush(label,material=flat){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeBoundingSphere()
   let forest=sw.some(v=>v>0)
   if(forest){g.setAttribute('sway',new T.Float32BufferAttribute(sw,1));g.setAttribute('treeAt',new T.Float32BufferAttribute(tw,2));material=forestMat}
   a=[];cols=[];sw=[];tw=[];const m=add(g,material,label);if(forest)m.customDepthMaterial=forestDepth;return m;
 }
 function at(x,y,z,s,f,rot=0){
  const w=frame;frame=w.clone().multiply(new M().makeTranslation(x,y,z)).multiply(new M().makeRotationY(rot)).scale(new V(s,s,s));f();frame=w;
 }
 const cube=new T.BoxGeometry(),orb=new T.IcosahedronGeometry(1,0),round=new T.SphereGeometry(1,9,6),oct=new T.OctahedronGeometry(1,0);
 const solid=(g,x,y,z,w,h,d,c,roll=0,yaw=0,pitch=0,unlit=0)=>geo(g,c,new M().makeRotationFromEuler(new T.Euler(pitch,yaw,roll,'YXZ')).scale(new V(w,h,d)).setPosition(x,y,z),unlit);
 const box=(...args)=>solid(cube,...args),ball=(...args)=>solid(orb,...args),bulb=(...args)=>solid(round,...args),gem=(...args)=>solid(oct,...args);
 function cone(x,y,z,r,h,r2,c,n=8,roll=0,turn=0){
  let k=n+':'+Math.round(1000*r2/r);
  const g=faceCache[k]||(faceCache[k]=new T.CylinderGeometry(r2/r,1,1,n,1,false));
  solid(g,x,y,z,r,h,r,c,roll,turn);
 }
 function beam(p,q,r,c,n=6,end=1){
  let dir=new V(...q).sub(new V(...p)),len=dir.length();
  const k=n+'b'+end;
  const g=faceCache[k]||(faceCache[k]=new T.CylinderGeometry(end,1,1,n));
  const rot=new T.Quaternion().setFromUnitVectors(Y,dir.normalize());geo(g,c,new M().compose(new V(...p).lerp(new V(...q),.5),rot,new V(r,len,r)));
 }
 function hoop(x,y,z,r,d,c,rx=0,ry=0,n=32){
  const key=n+'r'+Math.round(1000*d/r);
  const g=faceCache[key]||(faceCache[key]=new T.TorusGeometry(1,d/r,5,n));solid(g,x,y,z,r,r,r,c,0,ry,rx);
 }
 const navy='#253458',dark='#492d43',white='#fffdf0',ruby='#cf292d',wood='#874429',turf=L===5?'#567390':L===4?'#c4f0ff':'#5ba83b';
 const candy=[red,gold,'#1bbda7','#ee5c8a','#6c70d1','#ffc246','#35bbeb'];
 const ink=L===4?'#5278ae':L===5?'#312a56':'#845338';
 function disc(z,r,battle){
  const obj=add(new T.CircleGeometry(r,128),new T.MeshBasicMaterial({map:discPaint(r,pal,L,battle)}),battle?'Seal of seven':'Village roads');
  obj.rotation.x=-PI/2;obj.position.z=z;obj.renderOrder=-1;
 }
 const land=expanded?countryside({L,sites,pal,add,texture,textures,PRNG}):null;
 let travel,range;
 const breeze={value:0};
 if(expanded){
  const tile=add(new T.CircleGeometry(18.73,128),new T.MeshBasicMaterial({map:discPaint(25,pal,L,false),polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),'Shrine');
  tile.rotation.x=-PI/2;
 }else disc(0,25,false);
 disc(-50+shift,17,true);
 const shadeDots=[];
 const shadow=(x,z,r,w=.72)=>shadeDots.push([x,z,r,r*w]);
 function block(x,z,r){obstacles.push({x,z,r,y:0,h:8});shadow(x,z,r*1.42)}

 // Skydome cloud banks, composed from scalloped, sunlit silhouettes.
 const [cloudCtx,cloudTex]=texture(512);
 for(let i=0;i<22;i++){
  const x=42+rng()*412, y=329-rng()*132*Math.sin((x-42)/412*PI),r=23+rng()*66;
  for(let j=0;j<3;j++){
    cloudCtx.beginPath();cloudCtx.ellipse(x,y-j*13,Math.min(x,512-x,r),r*(.866-.042*j),0,0,TAU);
    cloudCtx.fillStyle=[L===4?'#82a8e5':'#abdeff',L===5?'#ffdba2':'#dcf6ff',L===4?'#cdfaff':'#fffef2'][j];cloudCtx.fill()
  }
 }
 cloudCtx.globalCompositeOperation='destination-in';let fade=cloudCtx.createLinearGradient(0,210,0,360);fade.addColorStop(0,'white');fade.addColorStop(1,'#ffffff00');cloudCtx.fillStyle=fade;cloudCtx.fillRect(0,0,512,512);
 const cloudMat=new T.MeshBasicMaterial({map:cloudTex,transparent:true,depthWrite:false,fog:false,opacity:L===5?.38:.93});
 const cloudPlane=new T.PlaneGeometry(1,1);
 for(let i=0;i<22;i++){
   const f=i*TAU/22,t=265+rng()*24,k=(89+rng()*90)*(expanded?3.2:1);
   const o=add(cloudPlane,cloudMat,'Stratus');o.position.set(sin(f)*t,3+pow(rng(),1.7)*106,-cos(f)*t);if(expanded)o.position.multiplyScalar(3.16);o.rotation.y=-f;o.scale.set(k,k*.55,1);o.renderOrder=-20;
   motion.push(t=>o.position.x=(expanded?3.16:1)*(Math.sin(f)*(265+(i%7)*4)+sin(t*.019+f)*10))
 }
 // Stratified islands and the seven great terraces.
 function island(x,y,z,r,depth,big=false){
   const n=big?49:10;
   const radii=Array.from({length:n},()=>.93+.072*rng());
   const palette=big?[grass,shade,soil,rock,ink,rock,ink,navy]:[light,turf,soil,rock,ink,rock,ink,navy];
   const layers=[[.994,-.003],[1,-.034],[.988,-.096],[.969,-.153],[.923,-.238],[.961,-.297],[.843,-.532],[.644,-.678],[.186,-1]];
   const ring=(i,k)=>{let a=i*TAU/n,r1=radii[i%n];let [d,h]=layers[k];let w=r*d*(big&&k<2?1:r1);return [x+w*sin(a),y+depth*h*(1+(1-r1)*2.9),z+w*cos(a)]};
   for(let k=0;k<layers.length-1;k++)for(let j=0;j<n;j++){
     let f=j*TAU/n,val=.72+.31*cos(f+.87)+.13*rng(),A=ring(j,k),B=ring(j+1,k),D=ring(j,k+1),E=ring(j+1,k+1);
     tri(A,D,B,palette[k],val);tri(B,D,E,palette[k],val*.94);
     if(!big&&k===0)tri([x,y,z],A,B,turf)
   }
 }
 if(expanded)island(0,0,0,624.83,139,true);else island(0,0,0,25.09,18,true);island(0,0,-50+shift,17.1,13,true);
 const mx=expanded?11:4,mz=expanded?-1112:-169,baseY=1,sf=expanded?6.95:1;
 const terraces=()=>{
 cone(mx,-9,mz,34*sf,19,39*sf,'#66648a',22);
 at(mx,baseY,mz,sf,()=>{
   for(let j=0;j<7;j++){
    const y=j*7.23,r=48-j*5.17,n=43;
    cone(0,y-1.26,0,r*.87,1.8,r*1.014,'#755374',n);
    cone(0,y-.27,0,r,1.13,r*1.021,'#995678',n);
    cone(0,y+3.25,0,r*1.017,6.29,r*.887,['#eb9169','#ffa978','#f09e76','#ef8b70','#e3937e','#c78e86','#ffe2bd'][j],n);
    cone(0,y+6.31,0,r*.915,.99,r*.884,j>4?'#d9eafb':'#78b656',n);
    for(let i=0;i<n;i++){
      const f=TAU*(i+.5)/n,w=.026+rng()*.045;
      tri([r*1.02*sin(f),y+.11,r*1.02*cos(f)],[r*1.02*sin(f+w),y+.11,r*1.02*cos(f+w)],[r*.918*sin(f+w*.9),y+5.59,r*.918*cos(f+w*.9)],i%2?'#ffc089':'#a8616b',.92);
    }
   }
   for(let j=-2;j<=2;j++)cone(j*3.29,52-abs(j)*.85,0,6.3,8.5-abs(j)*1.091,.48,'#fff5de',7,-j*.115);
   // Broken rock strata and a jagged snow summit.
   const pr=PRNG(7253);
   for(let j=0;j<7;j++)for(let t=-11;t<=11;t++){
    let f=(t+pr()*.4)*.132,y=j*7.23+3.09,r=(48-j*5.17)*.929;
    at(r*sin(f),y,r*cos(f),1,()=>{
     const h=3.1+pr()*3.098,w=1.28+pr()*1.56;
     ball(0,0,.56,w,h*.677,1.395,j===6?'#bba29a':(t%2?'#c98368':'#eeaf79'),pr()*.211-.104)
    },f)
   }
   for(let t=-4;t<=4;t++){
    let h=8+(4-abs(t))*1.247+pr()*3;
    cone(t*2.974,49+h*.419,t%2*2.89,4.561,h,.2,'#7d80a3',7,t*.035);
    cone(t*2.974,49+h*.719,t%2*2.89,2.346,h*.5,.052,white,7,t*.044)
   }
   for(let j=0;j<26;j++){
    const f=j*TAU/26;
    bulb(46*sin(f),-1+pr()*6,45*cos(f),9+pr()*8,3+pr()*5,9,'#edf2fc')
   }
 });
 }
 if(expanded){
    const mountain=batch('Seven terraces',0,0,0,terraces)
    const backdrop=flat.clone()
    backdrop.onBeforeCompile=sh=>{
       sh.vertexShader=sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_FOG\nvFogDepth *= .52;\n#endif')
    }
    mountain.material=backdrop
 }else terraces()
 // A seven-colour arc with feathered edges behind the mountain.
 {
  const n=96,p=[],c=[],rain=['#8862fb','#378aff','#3ee9fc','#62f277','#ffe84c','#ff983c','#fa5270'];
  for(let j=0;j<7;j++)for(let k=0;k<n;k++)for(const [o,h]of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    let r=68+(j+h)*1.565,b=-.28+(PI+.56)*(k+o)/n;
    p.push(mx+r*sf*cos(b),9+r*sf*sin(b),expanded?-1320:-201);let q=shadeColor(rain[j]);c.push(q.r,q.g,q.b,(j+h===0||j+h===7)?.08:.76)
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,4));
  const arc=add(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,fog:false}),'Seven-colour bridge');
  arc.renderOrder=-13;
 }
 // Distant ridges below the clouds. Different top profiles break up the horizon.
 for(let i=0;i<43;i++){
   let t=i*TAU/43,d=expanded?819+rng()*137:114+rng()*28,y=expanded?94+rng()*143:12+rng()*37;
   if(cos(t)>.83)y*=.43;
   const bg=L===5?'#554878':L===4?'#6082bb':L===3?'#f19867':'#418eae';
   const x=d*sin(t),z=-24-d*cos(t);
   if(L===5){box(x,y*.5-16,z,16,y+17,12,bg);box(x,y-4,z,8,13,9,teal)}
   else {
    if(expanded){
     cone(x,y*.5-16,z,118,y+11,rng()*28+9.3,bg,7,(rng()-.5)*.383);
     cone(x+65,y*.326-12,z-25,120,y*.769+11,rng()*21+7,bg,6,-.22)
    }else cone(x,y*.5-16,z,21,y+11,rng()*3+.2,bg,7,(rng()-.5)*.383);
    if(L===4||L===7)cone(x,y-11,z,6.8,13,.2,white,7)
   }
 }
 // Scattered cloud beds just below the floating cliffs.
 for(let j=0;j<99;j++){
   const t=j*2.4,dist=(expanded?667:38)+64*rng(),s=6+rng()*12;
   bulb(sin(t)*dist,-11-rng()*8,-21+cos(t)*dist,s*1.46,5+rng()*6,s*.89,L===5?'#c57889':L===6?'#6fd4e5':'#e9f6fc')
 }
 // A high flight of little paired wings gives scale to the great mountain.
 const birds=batch('Migrating swifts',0,22,-70,()=>{
  for(let i=0;i<10;i++){
    let x=(i-4.5)*2.96,y=abs(x)*.371+sin(i*10.3)*1.196,z=2*cos(3.033*i);
    for(let s of [-1,1]){
     tri([x,y,z],[x+s*.645,y+.569,z-.058],[x+s*.569,y+.245,z+.056],'#335273');
     tri([x+s*.645,y+.569,z-.058],[x+s*1.142,y+.53,z+.146],[x+s*.569,y+.245,z+.056],'#335273')
    }
  }
 });
 motion.push(t=>{birds.position.x=22*sin(t*.043);birds.position.y=31+cos(t*.221)*1.826;birds.rotation.z=sin(t*.256)*.181});
 // Atmospheric, painterly rock stacks for the amusement park and desert.
 function butte(x,z,h,w){
   const c=L===3?'#de6938':L===6?'#f1aa65':'#d97039';
   at(x,-7,z,1,()=>{
    let y=0;
    for(let j=0;j<5;j++){
      const dh=(h+7)*[.281,.083,.293,.118,.225][j],r=w*(1-.068*j);
      cone(.19*j,y+dh*.5,0,r,dh,r*(j%2?1.031:.9),j%2?'#fa9950':c,9,0,.085*j);
      cone(.19*j,y+dh*.914,0,r*.964,dh*.174,r*.996,j%2?'#b65333':'#ffb656',9,0,.085*j);y+=dh;
    }
    cone(.76,y,0,w*.723,.638,w*.695,L===3?sand:grass,9)
   })
 }
 function pine(x,z,k){swaying(x,z,k*3.4,()=>{
  cone(x,k*.84,z,k*.146,k*1.7,.08,wood,6);
  for(let j=0;j<3;j++){
   cone(x,(1.238+j*.592)*k,z,k*(1.026-.181*j),k*1.48,.034,teal,7);
   cone(x,(1.419+j*.592)*k,z,k*(.87-.165*j),k*1.21,.041,L===4?white:turf,7)
  }
 })}
 function tree(x,z,k=1,y=0){
  swayFrom(y,k*4.6,x,z);at(x,y,z,k,()=>{
   cone(0,1.06,0,.265,2.13,.132,wood,7,.056);
   for(let j=0;j<3;j++){
    let f=j*TAU/3+.17,x1=cos(f),z1=sin(f);
    beam([0,1.12,0],[x1,2.28,z1],.135,wood,5,.525)
   }
   for(let j=0;j<6;j++){
    let f=j*2.44,x1=cos(f)*(j<4?1:.428),z1=sin(f)*(j<4?1:.421),y1=2.26+j*.294;
    let tone=L===7?['#af4674','#e2749c','#ff8794','#ffbbc2','#f98e9b','#ffc9c5'][j]:['#2a5e43','#3d7440','#5e8e3c','#7a9c42','#678f3c','#8fae4e'][j];
    ball(x1,y1,z1,1.29,1.094,1.28,tone,f);
    ball(x1-.36,y1+.621,z1+.092,.831,.592,.784,tone,f+.157);
    if(j>1)for(let n=0;n<6;n++){
     let m=f+n*1.291;
     ball(x1-.257+.786*sin(m),y1+.482+.358*cos(m*3),z1+.813*cos(m),.504,.44,.512,n%2?tone:(L===7?'#ffaccf':j===2?'#6f9842':'#8aae4c'),m)
    }
   }
  });swayFrom(null)
 }
 function falls(x,y,z,k){
  for(let i=-1;i<4;i++)box(x+i*k*.38,y-13,z+.052*i,.391*k,26,.17,i%2?'#71e9ef':'#d6ffff',.008*sin(i))
 }
 function pagoda(x,z,k,num=2,y=0){
  at(x,y,z,k,()=>{
   box(0,.264,0,4,.53,3.75,cream);
   for(let j=0;j<num;j++){
    let y=.52+j*2.29,w=1-j*.117;
    box(0,y+1.094,0,3.11*w,2.16,3.11*w,L===5?navy:cream);
    for(let f=0;f<4;f++)at(0,y,0,1,()=>{
      for(let a of [-1,1])box(1.51*w*a,1.091,1.552*w,.249,2.18,.24,red);
      box(0,.22,1.567*w,2.81*w,.347,.134,red);
      box(0,1.091,1.554*w,1.56*w,1.41,.19,navy);
      for(let b=-1;b<=1;b++)box(.433*w*b,1.09,1.69*w,.073,1.29,.085,gold)
    },f*PI/2);
    for(let t of [0,1]){
      let r=3.39*w;
      cone(0,y+2.151+t*.284,0,r,.321,r*.888,t?teal:gold,4,0,PI/4)
    }
    cone(0,y+2.65,0,3.071*w,.752,1.491*w,teal,4,0,PI/4);
    for(let i of [-1,1])for(let l of [-1,1]){
      beam([i*1.71*w,y+2.16,l*1.71*w],[i*2.654*w,y+2.677,l*2.654*w],.143,gold,5,.21)
    }
   }
   let yh=num*2.29+.83;cone(0,yh+.414,0,2.164,.968,.143,teal,4,0,PI/4);gem(0,yh+1.15,0,.21,.841,.21,gold)
  },.29)
 }
 function crystals(x,z,k,ice=false){
  const hues=ice?['#cbefff','#9cc1ff','#edeeff','#60d7fc']:['#79faed','#27bcf2','#afffff','#82bde3'];
  for(let j=-2;j<=2;j++){
    const d=k*(2.51-.63*abs(j)+rng()*.38),f=-j*.196,c=pick(hues);
    const p=[x+j*.24*k,0,z+sin(j)*k*.3],q=[x+j*.24*k-d*sin(f),d*cos(f),p[2]],a=[q[0]-k*.71*sin(f),q[1]+k*.71*cos(f),q[2]];
    beam(p,q,.444*k,c,5,.84);beam(q,a,.382*k,c,5,.005);
    const gl=[q[0]-.185*k,q[1],q[2]+.333*k]; tri(gl,a,[p[0]-.21*k,p[1],p[2]+.403*k],ice?'#f6ffff':'#a3fcff');
  }
 }
 function palm(x,z,k){swaying(x,z,k*3.9,()=>
  at(x,0,z,k,()=>{
   beam([0,0,0],[.36,3.6,0],.251,'#b86637',6,.581);
   for(let j=0;j<8;j++)at(.36,3.6,0,1,()=>{
     let a=[0,0,0],b=[1.12,.52,-.457],c=[1.235,.775,0],d=[1.16,.436,.412],e=[2.323,-.61,0];
     tri(a,b,c,'#76bf37');tri(a,c,d,'#44a446');tri(b,c,e,'#8cd843');tri(c,d,e,'#148b58')
   },j*PI/4);
   for(let j of [-1,1])ball(.36+j*.259,3.47,.24,.317,.371,.31,'#bd642e')
  }))
 }
 function bloom(x,y,z,s){
  at(x,y,z,s,()=>{
    for(let j=0;j<8;j++)at(0,0,0,1,()=>ball(.88,.258,0,.853,.276,.46,j%2?'#ff827b':'#f34b77',.44),j*PI/4);
    bulb(0,.428,0,.593,.386,.592,gold)
  })
 }
 function mill(x,z,k,y=0){
  at(x,y,z,k,()=>{
   cone(0,2.06,0,1.644,4.38,1.091,cream,12);cone(0,.389,0,1.684,.621,1.68,rock,12);
   cone(0,4.88,0,1.591,1.911,.055,red,12);cone(0,3.969,0,1.611,.165,1.611,gold,12);
   box(0,.878,1.553,.861,1.687,.168,wood);box(.76,2.474,1.033,.541,.762,.125,teal);
   bulb(.232,.979,1.667,.076,.075,.044,gold);
   for(let j=0;j<12;j++)at(0,0,0,1,()=>{
    box(0,.81,1.583,.196,.312,.113,rock);
    box(0,3.47,1.222,.099,.756,.079,wood)
   },j*PI/6);
   for(let j=0;j<3;j++)box(0,.103*j,1.926-.165*j,1.19,.15,.531,soil);
   gem(0,5.907,0,.224,.515,.213,gold);
  });
  const rotor=batch('Windmill sails',x,3.639*k+y,z+1.744*k,()=>{
   for(let j=0;j<4;j++){
    const f=j*PI*.5;
    box(-1.717*k*sin(f),1.717*k*cos(f),0,.151*k,3.471*k,.127*k,wood,f);
    for(let b=0;b<6;b++){
     let d=(1.125+b*.419)*k;
     box(-d*sin(f)+.336*k*cos(f),d*cos(f)+.336*k*sin(f),.057,.582*k,.413*k,.087*k,b===4?red:white,f)
    }
   }
   bulb(0,0,.12,.482*k,.481*k,.347*k,teal);bulb(0,0,.373*k,.236*k,.235*k,.131*k,gold)
  });
  motion.push(t=>rotor.rotation.z=.417+t*.376)
 }
 function wheel(x,y,z,r){
  for(let i of [-1,1])beam([x+i*r*.723,y-r*1.351,z],[x,y,z],r*.049,red);
  beam([x,y,z-.871],[x,y,z+1.034],r*.071,teal);
  let spin=batch('Skywheel',x,y,z+.79,()=>{
   hoop(0,0,0,r,.211,red);hoop(0,0,0,r*.876,.117,gold);hoop(0,0,0,r*.24,.185,cream);
   bulb(0,0,0,r*.209,r*.21,.55,red);gem(0,0,.5,.719,.723,.368,gold,PI/4);
   for(let i=0;i<14;i++){
    let p=[r*sin(i*TAU/14),r*cos(i*TAU/14),0];
    beam([0,0,0],p,.101,cream,5);ball(...p,.189,.189,.174,gold);
   }
  });
  motion.push(t=>spin.rotation.z=t*.138);
  for(let i=0;i<14;i++){
   let c=candy[i%7],pod=batch('Gondola',x,y,z+1.217,()=>{
    cone(0,-.804,0,.541,.696,.774,c,7);cone(0,-.317,0,.577,.521,.478,cream,7);
    cone(0,.013,0,.819,.564,.121,c,7);box(0,-.268,.496,.39,.359,.041,navy)
   });
   motion.push(t=>{let f=i*TAU/14-t*.138;pod.position.x=x+r*sin(f);pod.position.y=y+r*cos(f)})
  }
 }
 function balloon(x,y,z,k){
  let o=batch('Sky festival',x,y,z,()=>{
   at(0,0,0,k,()=>{
    for(let j=0;j<16;j++){
     let f=j*TAU/16,b=f+TAU/16,c=j%2?cream:pick([red,red,'#ee5764',gold]);
     let point=(f,r,y)=>[r*cos(f),y,r*sin(f)],profile=[[.407,-1.886],[1.324,-.824],[1.695,.215],[1.517,1.246],[.898,1.951],[.046,2.196]];
     for(let n=0;n<5;n++){
      let A=point(f,...profile[n]),B=point(b,...profile[n]),C=point(f,...profile[n+1]),D=point(b,...profile[n+1]),v=.782-.221*cos(f)+.067*n;
      tri(A,B,C,c,v);tri(C,D,B,c,v)
     }
    }
    for(let i of [-1,1])beam([i*.48,-1.678,0],[i*.309,-2.814,0],.041,dark,4);
    cone(0,-2.923,0,.311,.589,.44,wood,7);cone(0,-2.681,0,.441,.119,.463,gold)
   })
  });
  motion.push(t=>{o.position.y=y+sin(.521*t+x)*.77;o.rotation.z=sin(.367*t)*.061})
 }

 function skyline(x,z,k){
  const h=k*(1+rng()*.511);
  box(x,h*.5,z,k*.431,h,k*.383,navy);
  for(let b=0;b<6;b++)for(let u=-2;u<=2;u++)box(x+k*.069*u,h*(.233+.113*b),z+k*.196,k*.041,k*.039,.143,b%2?gold:(b+u)%3===0?'#56e5e9':'#475088');
  for(let j=0;j<6;j++)box(x,h*(.287+.113*j),z,k*.449,k*.023,k*.408,j%3?teal:gold);
  cone(x,h*.971,z,k*.317,k*.183,k*.314,ink,9);
  cone(x,h*1.092,z,k*.244,k*.164,.024,red,8);
 }
 function hut(x,z,k,roof=red,y=0){
  at(x,y,z,k,()=>{
    cone(0,1.19,0,1.741,2.378,1.591,cream,10);cone(0,.332,0,1.758,.557,1.773,soil,10);
    for(let i=0;i<10;i++)at(0,0,0,1,()=>{
     if(i===0){
      box(0,.856,1.641,1.051,1.741,.159,wood);
      ball(.311,.731,1.75,.083,.082,.081,gold)
     }else if(i%2===0){
      box(0,1.43,1.616,.732,.892,.127,navy);box(0,1.441,1.692,.046,.81,.09,gold);box(0,1.431,1.703,.69,.053,.09,gold)
     }
    },i*TAU/10);
    cone(0,2.418,0,2.239,.214,2.191,wood,12);
    if(L===3){
      bulb(0,2.63,0,1.985,1.403,1.982,roof);cone(0,3.995,0,.817,1.332,.01,gold,10)
    }else{
     cone(0,3.47,0,2.158,2.008,.23,roof,12);
     cone(0,3.101,0,1.671,.198,1.493,gold,12);
     cone(0,4.895,0,.239,1.063,.026,gold,6)
    }
    tri([0,4.879,0],[0,5.462,0],[1.096,5.141,.12],red);
  },Math.atan2(-x,-z))
 }
 function factory(x,z,h){
  at(x,0,z,h,()=>{
   cone(0,1.037,0,1.568,2.09,1.568,navy,10);
   for(let j=0;j<4;j++)cone(0,.415+.417*j,0,1.605,.166,1.616,j%2?teal:gold,10);
   for(let j of [-1,1]){
    cone(j*.644,3.195,0,.631,2.842,.461,rock,10);cone(j*.644,4.514,0,.635,.376,.677,navy,10);
    cone(j*.644,4.105,0,.569,.216,.577,cream,10)
   }
   hoop(0,2.441,1.411,.728,.206,red);hoop(0,2.441,1.414,.241,.19,gold)
  })
 }
 if(expanded){
  range=hinterland({land,L,pal,root,objs,breeze,obstacles,PRNG,swayFrom,batch,tri,box,cone,beam,ball,gem,at,palm,crystals,bloom,balloon});
  travel=settle({land,L,pal,root,motion,obstacles,add,texture,textures,PRNG,at,tri,box,bulb,ball,gem,cone,beam,hoop,batch,tree,pine,hut,palm,mill,wheel,bloom,pagoda,crystals,skyline,factory,butte,island,falls,balloon,torch});
 }else{
 // Rim silhouettes. The inner grass ring stays open for free movement.
 const outer=[[-10,-18],[-15,-14],[-19,-8],[-21,.5],[-18,8],[-14,14],[-9,19],[9,19],[15,15],[19,8],[21,1],[19,-8],[15,-14],[10,-18]];
 for(let i=0;i<outer.length;i++){
   let [x,z]=outer[i],k=.82+rng()*.403;
   if(L===1){
    if(i===1){mill(x,z,1.48);block(x,z,2.49)}
    else if(i%3===0&&i!==0){hut(x,z,k,i%2?teal:red);block(x,z,1.75*k)}
    else{tree(x,z,k);block(x,z,.81)}
   }else if(L===2){
    if(i%3===0){
     tree(x,z,2.16);block(x,z,1.118);
     cone(x,3.018,z,2.81,.469,2.82,wood);hut(x,z,.78,red,3.17);
    }else{block(x,z,1.36);tree(x,z,1.364*k);bloom(x,6.08*k,z,1.845)}
   }else if(L===3){
    if(i%3===1){hut(x,z,1.218,teal);block(x,z,2.135)}
    else if(i%3===0){palm(x,z,k);block(x,z,.661)}
    else{crystals(x,z,1.62*k);block(x,z,1.561)}
   }else if(L===4){
    if(i%2){pine(x,z,k*1.537);block(x,z,1.23)}
    else{crystals(x,z,k*1.321,true);block(x,z,1.43)}
   }else if(L===5){
    factory(x,z,k);block(x,z,k*1.764);
   }else if(L===6){
    if(i%4===0){hut(x,z,k,teal);block(x,z,1.854*k)}
    else{palm(x,z,k*1.4);block(x,z,.745)}
   }else{
    if(i%3===1){pagoda(x,z,.92,2);block(x,z,2.162)}
    else{tree(x,z,k);block(x,z,.88)}
   }
   if(L!==3&&L!==5){
    for(let j=-1;j<=1;j++){
     const u=x+j*1.236,v=z+.387*cos(j*3.81),f=.69+rng()*.7;
     ball(u,.334,v,f,.649*f,k*.892,L===4?white:L===7?'#f892a8':pick(['#60ab33','#428a56','#97c432']));
     shadow(u,v,.959*f);
    }
   }
 }
 for(let i=0;i<30;i++){
   let f=(i+.416)*TAU/30,x=23.256*sin(f),z=23.256*cos(f);
   if(abs(x)<6)continue;
   const r=.598+rng()*.941;ball(x,.169,z,r,.621*r,r*.795,L===4?white:ink);shadow(x,z,r*.99);block(x,z,r*.748);
 }
 // Tall silhouettes and floating villages beyond the playable discs.
 for(let i=0;i<23;i++){
  let f=(i+.6)*TAU/23,d=52+24*rng(),x=d*sin(f),z=-19+d*cos(f);
  if(z<-50&&abs(x)<21)continue;
  let w=4.517+rng()*4.15,h=-1.84+rng()*11.91;
  if(L===1||L===3||L===6){
   if(L===6&&i%3===1)h=0;
   butte(x,z,h,w)
  }else island(x,h,z,w,8+rng()*5);
  if(L===1){
   if(i%4===0){mill(x,z,1.41,h);}
   else if(i%2===0)hut(x,z,1.196,red,h);
   else tree(x,z,1.453,h)
  }
  if(L===2){tree(x,z,3.288,h);bloom(x-2,h+12.431,z,3.246)}
  if(L===3){if(i%2)hut(x,z,1.694,teal,h);else at(x,h,z,1,()=>crystals(0,0,3.766))}
  if(L===4)at(x,h,z,1,()=>crystals(0,0,3+rng()*3.483,true));
  if(L===5)at(x,h,z,1,()=>skyline(0,0,11+rng()*14));
  if(L===6)at(x,h,z,1,()=>palm(0,0,1.9));
  if(L===7)pagoda(x,z,1.239,3,h);
  if(i%4===2&&L!==3&&L!==5)falls(x,h,z+w*.657,1.077)
 }
 for(let s of [-1,1]){
  if(L===1){
   for(let j=0;j<4;j++)butte(s*(23.529+j*4.296),-41-j*4.626,7+rng()*12,4.81+j*.613)
  }
  if(L===2){
   for(let j=0;j<5;j++){let x=s*(18+3*j),z=-21-7*j;island(x,0,z,6,10);tree(x,z,4.112);bloom(x-j*.5,17.41,z+3,2.83)}
  }
  if(L===3){
   for(let j=0;j<3;j++)at(s*(15+j*5),-2,-32-j*5,1,()=>{
    island(0,2,0,4.7,10);cone(0,5,0,2.414,11,1.941,cream);cone(0,10.38,0,2.19,.591,2.25,gold);
    cone(0,11.75,0,2.096,2.284,.071,teal)
   })
  }
  if(L===4)for(let i=0;i<5;i++){let x=s*(17+i*3);island(x,0,-24-i*8,5,8);crystals(x,-24-i*8,3.211+i*.56,true)}
  if(L===5){
   for(let j=0;j<4;j++){
    let x=s*(19+j*5),z=-42-j*8;skyline(x,z,15+rng()*12);island(x,0,z,9.81,13.1)
   }
   for(let j=0;j<3;j++)hoop(0,7.427+j*.56,-8,38+.48*j,.288,j===1?gold:teal,PI/2,0,60)
  }
  if(L===6)for(let j=0;j<3;j++){island(s*(18+j*3),0,-25-j*9,4,5.1);palm(s*(18+j*3),-25-j*9,2.14);}
  if(L===7){
   island(s*18,0,-28,6.42,8);island(s*21,0,-54,6.381,9);island(s*15,0,-37,4.735,6);
   pagoda(s*18,-28,1.504,4);pagoda(s*21,-54,1.63,3);tree(s*15,-37,2.8,0)
  }
 }
 if(L===1){
  wheel(25.77,11.44,-23,9.36);
  balloon(-18.6,19.846,-36,1.3);balloon(20,17.1,-67,1.268);balloon(29.9,12.08,22.613,1.356);
  island(25.61,-.66,-23,6.48,8.6);
  island(-23.45,7.31,-39,5.68,8.5);hut(-23.45,-39,1.016,'#138f8b',7.31);
  for(let s of [-1,1]){
   let last;
   for(let i=0;i<=34;i++){
    let a=i*.16,p=[s*(33+7.52*sin(a)),7+4.224*cos(a*2),1-i*1.75];
    if(last){
      const d=[s*.699,0,0],shift=p=>[p[0]+d[0],p[1],p[2]];
      beam(last,p,.141,red,5);beam(shift(last),shift(p),.101,gold,5);
      beam(p,shift(p),.095,teal,4)
    }else{butte(p[0],p[2],p[1],4.49);hut(p[0],p[2],1.201,teal,p[1])}
    if(i===34){butte(p[0],p[2],p[1],4.43);hut(p[0],p[2],1.074,red,p[1])}
    if(i%3===1)beam([p[0]+s,-4,p[2]],p,.15,teal,5);
    last=p
   }
  }
 }
 if(L===2){for(let i=0;i<6;i++){
  let x=18.881*cos(i*TAU/6),z=18.881*sin(i*TAU/6);
  cone(x,.79,z,.304,1.613,.264,teal);bloom(x,1.46,z,1.489);block(x,z,.713);
  for(let k of [-1,1])ball(x+.618*k,.513,z,.855,.288,.373,'#53a938',k*.42)
 }}
 if(L===4){
  for(let i=0;i<5;i++)crystals((i-2)*4.341,-73,4.956-abs(i-2)*.937,true);
 }
 if(L===6){
  const sea=add(new T.CircleGeometry(202,60),new T.MeshBasicMaterial({color:'#18bad7'}),'Sea');
  sea.position.y=-2.41;sea.rotation.x=-PI/2;
  for(let i=0;i<340;i++)box(132*rng()-66,-2.347,144*rng()-84,.75+rng()*3,.015,.189,'#aeffff');
  const whale=batch('Golden leviathan',-25,6,-28,()=>{
   bulb(0,0,0,6.712,2.778,2.73,'#ffa51a');bulb(0,-1.065,.212,5.675,1.996,2.761,cream);
   bulb(3.663,.06,2.313,.303,.343,.16,navy);
   beam([-3,0,0],[-7.191,2.718,0],2.14,gold,8,.282);
   ball(-8.531,3.0,.12,2.5,.48,1.1,gold,-.232);ball(-6.134,3.406,.579,1.883,.641,1.8,gold,.593);
   ball(-.6,-1.243,2.98,1.776,.487,1.1,gold,.553)
  });motion.push(t=>{whale.position.y=10.2+2.073*sin(.737*t);whale.rotation.z=.179*cos(t*.733)})
 }
 if(L===7){island(0,2,-79,18,18);pagoda(0,-79,1.811,4,2)}
 // Hanging pennants between outer buildings.
 for(let s of [-1,1]){
  for(let j=1;j<5;j++){
   let idx=s===1?13-j:j;
   const [x1,z1]=outer[idx],[x2,z2]=outer[idx+(s===1?-1:1)];
   let pt=f=>[x1+(x2-x1)*f,3.815-2.296*f*(1-f),z1+(z2-z1)*f];
   for(let i=0;i<9;i++){
    let p=pt(i/9),q=pt((i+1)/9),h=pt((i+.5)/9);h[1]-=.662;
    beam(p,q,.028,wood,4);tri(p,q,h,candy[(i+j)%7])
   }
  }
 }
 }
 // The broad northern gate and the separate boss dais.
 function torch(x,y,z,k=1){
  at(x,y,z,k,()=>{
    cone(0,.812,0,.184,1.624,.111,teal);
    cone(0,1.745,0,.357,.208,.359,gold);
    gem(0,2.172,0,.398,.75,.394,L===4?'#dbffff':gold);
    cone(0,2.588,0,.411,.317,.069,red)
  })
 }
 at(0,0,shift,1,()=>{
 for(let s of [-1,1]){
  const x=s*4.967;
  cone(x,3.51,-20,.636,7.02,.471,red,14);block(x,-20+shift,.82);
  for(let i of [.214,.707,5.812,6.48])cone(x,i,-20,.788,.266,.766,i>.5?gold:teal,12);
  box(x,1.211,-19.38,.276,1.323,.09,gold);
  for(let q of [-1,1])beam([x,7.045,-20],[x+s*2.91,8.25+q*.21,-20],.313,teal,6,.14);
  beam([x,7.003,-20],[x+s*2.114,6.317,-20],.224,gold);
  box(x+s*.994,5.224,-19.988,1.248,3.757,.126,teal);
  for(let j of [-1,1])box(x+s*.994+j*.568,5.224,-19.912,.063,3.757,.061,gold);
  gem(x+s*.994,5.362,-19.852,.344,.97,.113,gold);
  for(let j=0;j<4;j++){
   let f=.68+j*.163;
   beam([s*1.086,7.053-.21*j,-18.902],[s*(2.389+j*.476),7.734-.257*j,-18.983],.136,gold,5,.16)
  }
  // Lacquered hanging lanterns and tassels on the corners of the lintel.
  const u=s*6.963;
  beam([u,7.96,-20],[u,6.663,-20],.049,dark,5);
  for(let yy of [5.429,6.665])cone(u,yy,-20,.378,.197,.341,gold,9);
  bulb(u,6.021,-20,.486,.711,.486,ruby);
  for(let yy of [5.746,6,6.251])hoop(u,yy,-20,.478,.034,gold,PI/2,0,12);
  gem(u,6.023,-19.526,.166,.301,.064,cream);
  cone(u,4.93,-20,.183,.826,.061,gold,6)
 
  for(let j=0;j<4;j++){let z=-23.18-j*3.596;torch(s*4.179,0,z,.771)}
  box(4.14*s,.568,-28.951,.198,.184,11.931,red);
  box(4.14*s,.73,-28.951,.198,.105,11.931,gold)
 }
 box(0,6.404,-20,12.747,.422,.736,red);box(0,6.767,-20,13.106,.201,.868,gold);
 box(0,7.297,-20,13.367,.833,1.828,teal);box(0,7.792,-20,13.673,.181,1.94,gold);
 for(let i=-21;i<=21;i++)beam([.309*i,7.93,-20.94],[.309*i,7.93,-19.01],.164,teal,6);
 hoop(0,7.123,-18.923,1.205,.162,gold);bulb(0,7.123,-19.121,1.177,1.17,.348,navy);
 gem(0,7.132,-18.746,.618,.906,.415,gold);gem(0,7.132,-18.415,.358,.548,.231,red);
 for(let i=0;i<25;i++){
  let z=-23.245-i*.487;
  box(0,-.126,z,8.18,.238,.478,i%3?wood:ink);
  for(let s of [-1,1])box(3.615*s,.003,z,.067,.013,.478,gold)
 }
 for(let i=-5;i<=5;i++){
   let a=PI+i*.446,x=16.48*sin(a),z=-50+16.48*cos(a);
   if(i%2){torch(x,0,z,1.256)}
   else{
    cone(x,1.56,z,.569,3.125,.39,teal);cone(x,3.126,z,.67,.236,.601,gold);
    gem(x,4.2,z,.61,1.196,.58,i?red:gold);
    shadow(x,z+shift,1)
   }
 }
 });
 flush('Cliffs · settlements · temple');

 // Ground contact: alpha falloff baked once and drawn in one batch.
 {
  let [ctx,t]=texture(96);let g=ctx.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,'#212932ae');g.addColorStop(.66,'#22334a5f');g.addColorStop(1,'#1a3d5500');ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
  let m=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,opacity:.82});
  let geo=new T.PlaneGeometry();geo.rotateX(-PI/2);
  let inst=new T.InstancedMesh(geo,m,shadeDots.length);
  shadeDots.forEach(([x,z,r,s],i)=>inst.setMatrixAt(i,new M().makeScale(2.8*r,1,2.8*s).setPosition(x+.294,.016,z-.251)));
  inst.renderOrder=-9;root.add(inst);objs.push(inst);textures.add(t);
 }
 // Grass tufts are simple folded blades with vertex wind. No dynamic buffers.

 const wind=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 wind.onBeforeCompile=shader=>{
  shader.uniforms.breeze=breeze;
  shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    transformed.x+=.33*position.y*sin(breeze*1.78+position.z*.84+position.x*.42);
    transformed.z+=.14*position.y*cos(breeze*2.03+position.x*.69);`)
 };
 if(L!==5){
  const avoid=(x,z)=>{
    const d=hypot(x,z);if(d>(expanded?16.88:24.44)||d<4.44||abs(x)<2.938||d>9.7&&d<13.32)return true;
    for(let a of [-1.125,1.125,-2.088,2.088]){
      let f=z*cos(a)-x*sin(a);
      if(f>0&&f<18.669&&abs(x*cos(a)+z*sin(a))<1.566)return true
    }
    return false
  };
  let n=L===3?1062:L===4?1305:3839;
  for(let j=0;j<n;j++){
   const x=48*rng()-24,z=48*rng()-24;
   if(avoid(x,z))continue;
   const flower=j%7===0||hypot(x,z)>16&&j%4===0,depth=.116+rng()*.245;
   let tone=L===4?white:L===3?gold:j%4?light:shade;
   for(let i=0;i<6;i++){
    let f=2.2*i+1.53*j,d=.127*rng(),x1=x+d*cos(f),z1=z+d*sin(f);
    let dx=.036*sin(f),dz=.042*cos(f);
    tri([x1+dx,.001,z1-dz],[x1-dx,.001,z1+dz],[x1+.126*cos(f),depth*(.53+rng()*.7),z1+.147*sin(f)],i%2?grass:tone,.774+.444*rng())
   }
   if(flower){
    let tone=L===4?'#92bfff':pick(['#fff8d8','#ffcc24','#fffcef','#ff7955','#fffcd9','#f77cb0']);
    let h=depth+.102;
    for(let i=0;i<5;i++){
     const f=TAU*i/5,u=[x,h,z],v=[x+.154*cos(f),h+.11,z+.146*sin(f)];
     tri(u,[x+.097*cos(f-.78),h+.039,z+.095*sin(f-.78)],v,tone);
     tri(u,v,[x+.097*cos(f+.78),h+.039,z+.095*sin(f+.78)],tone,1.127)
    }
    gem(x,h+.023,z,.044,.044,.044,gold)
   }
  }
  flush('Wildflowers',wind)
 }
 // Animated, translucent seal. Only the blocking surface is hidden on unlock.
 const gateTex=(()=>{
  const [p,t]=texture(512);let grad=p.createLinearGradient(0,0,0,512);
  grad.addColorStop(0,'#fff8a2b5');grad.addColorStop(.43,'#2ecfff85');grad.addColorStop(1,'#fff998dc');p.fillStyle=grad;p.fillRect(0,0,512,512);
  p.strokeStyle='#efffff88';p.lineWidth=1.5;
  for(let i=0;i<12;i++)for(let j=-1;j<13;j++){
    p.beginPath();for(let a=0;a<=6;a++)p.lineTo(i*48+32*cos(a*PI/3),j*55.43+(i%2)*27.713+32*sin(a*PI/3));p.stroke()
  }
  p.translate(256,256);p.scale(1,1.416);p.strokeStyle='#fff9bd';p.lineWidth=5;
  for(let rr of [99,111]){p.beginPath();p.arc(0,0,rr,0,TAU);p.stroke()}
  for(let j=0;j<7;j++){
    p.rotate(TAU/7);p.beginPath();p.moveTo(0,89);p.lineTo(18,54);p.lineTo(0,21);p.lineTo(-18,54);p.closePath();p.stroke()
  }
  return t
 })();
 const gate=add(new T.PlaneGeometry(9.24,6.37),new T.MeshBasicMaterial({map:gateTex,transparent:true,depthWrite:false,side:T.DoubleSide}),'Veil');
 gate.position.set(0,3.149,-20+shift);gate.renderOrder=2;
 const [dustCtx,dustMap]=texture(32);dustCtx.beginPath();dustCtx.arc(16,16,14,0,TAU);dustCtx.fillStyle=white;dustCtx.fill();textures.add(dustMap);
 const points=new T.BufferGeometry(),arr=new Float32Array(260*3);
 for(let i=0;i<arr.length;i+=3){arr[i]=rng()*55-27.5;arr[i+1]=rng()*11+.37;arr[i+2]=rng()*90-67}
 points.setAttribute('position',new T.BufferAttribute(arr,3));
 const pollen=new T.Points(points,new T.PointsMaterial({color:L===7?'#ffcedc':'#fff6be',size:L===4?.132:.077,map:dustMap,transparent:true,opacity:.81,depthWrite:false}));
 root.add(pollen);objs.push(pollen);
 // Prelit atlas, stonework and foliage use the same sky tint. Characters
 // retain dynamic key / rim lights for close-up dialogue and combat.
 const scenic=new Set();
 if(expanded)for(let o of objs)if(o.material.isMeshBasicMaterial&&o.material!==gate.material&&o.material!==cloudMat){
   const m=o.material;
   if(!scenic.has(m)){m.userData.day=m.color.clone();scenic.add(m)}
 }
 const clear=new C(top),haze=new C(horizon),dusk=new C('#ffbc94'),overcast=new C('#8399b6'),tone=new C();
 let dayK=1,wetK=0;
 function daylight(k=1,angle=PI/2,rain=0){
  dayK=k;wetK=rain;
  if(!expanded)return;
  const d=1-k,lit=k*(1-rain*.49),twilight=4*k*d*(1-rain),u=sky.material.uniforms;
  duskGlow.value=d*d;
  tone.set('#7388c2').lerp(new C(1,1,1),k).lerp(new C('#ffcc96'),.42*twilight).multiplyScalar(1-rain*.331);
  for(let m of scenic)m.color.copy(m.userData.day).multiply(tone);
  key.intensity=.53+lit*1.57;rim.intensity=.71+lit*.35;skyLight.intensity=1.131+.749*lit;
  key.color.set('#a3c4ff').lerp(new C('#fff0d2'),k).lerp(dusk,twilight);
  key.position.set(-43*cos(angle),11+41*abs(sin(angle)),26);
  u.sunDir.value.set(-.42-1.3*cos(angle),.059+.49*abs(sin(angle)),-1);
  u.night.value=L===4?1:d;
  u.high.value.set('#0f1937').lerp(clear,k*k).lerp(overcast,.68*lit*rain);
  u.low.value.set('#485782').lerp(haze,k).lerp(dusk,twilight*.97).lerp(overcast,rain*(.39+.54*k));
  u.warm.value.set('#c2e6ff').lerp(new C(sun),k).lerp(dusk,twilight).lerp(u.low.value,rain);
  u.stars.value=d*d*(1-rain);
  cloudMat.color.set('#505c85').lerp(new C(1,1,1),k).lerp(dusk,.88*twilight).lerp(overcast,rain*.68);
  fog.color.copy(u.low.value);fog.far=911+328*k-rain*508;fog.near=84-39*rain;
  scene.background.copy(fog.color)
 }
 let elapsed=0;
 function update(dt,time,playerPos){
  let t=Number.isFinite(time)?time:elapsed+dt;
  elapsed=t;breeze.value=t;
  if(expanded){travel.update(t,playerPos);range.update(t,playerPos);land.waves.value=t}
  for(let fn of motion)fn(t);
  pollen.position.x=sin(t*.476)*1.05;pollen.position.y=sin(.78*t)*.326;
  gate.material.opacity=.84+.149*sin(t*2.331)
 }
 update(0,0);
 let disposed=false;
 return {chop,land,sun:()=>({dir:sky.material.uniforms.sunDir.value,day:dayK,wet:wetK}),cloudTime:breeze,doors:travel?.doors||[],townPlans:travel?.townPlans||[],obstacles,ground:land?.ground||(()=>0),roads:land?.roads,peaks:land?.peaks,daylight,update,bridge(open){gate.visible=!open},dispose(){
   if(disposed)return;disposed=true;root.removeFromParent();
   if(scene.fog===fog){scene.fog=oldFog;scene.background=oldBG}
   for(let o of objs)if(o.isInstancedMesh)o.dispose();
   for(let g of new Set([...Object.values(faceCache),cube,round,orb,oct,...objs.map(o=>o.geometry)]))g.dispose();
   for(let m of new Set([...objs.map(o=>o.material),wind,forestMat,forestDepth]))m.dispose();
   for(let t of textures)t.dispose();motion.length=0;objs.length=0
 }};
}



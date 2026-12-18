import * as THREE from '../lib/three.module.js';

// All section dimensions are millimetres. The front profile and the width of
// the lower face are independent: the cheek and chin keep their volume when
// seen in profile (stills 017, 023, 049, 050).
const profile=[
  [-139,1,82,81],[-137,15,94,57],[-133,29,103,35],
  [-126,46,110,17],[-117,63,114,-1],[-109,73,117,-15],
  [-101,81,120,-25],[-95,86,121,-34],[-90,89,122,-39],
  [-86,91,125,-44],[-81,93,129,-49],[-78,94,130,-52],
  [-72,96,130,-56],[-62,99,130,-64],[-55,101,129,-73],
  [-47,105,129,-81],[-42,106,129,-85],[-38,106,129,-89],
  [-34,106,129,-93],[-29,106,129,-98],[-23,106,129,-103],
  [-17,106,128,-108],[-9,107,127,-111],[0,108,127,-115],
  [12,109,128,-119],[23,110,129,-120],[43,110,126,-122],
  [67,103,118,-113],[89,93,102,-102],[114,71,76,-76],
  [132,40,39,-54],[139,1,0,-1]
];
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const blend=(a,b,t)=>a+(b-a)*t;
function sculpt(){
  const geo=new THREE.BufferGeometry(),points=[],uv=[],indices=[];
  const N=64;
  for(const [row,[y,width,front,back]] of profile.entries()){
    for(let j=0;j<N;j++){
      // Extra samples along the centre for a continuous nose and lip line.
      const theta=(j/N-.5)*Math.PI*2, angle=theta-.392*Math.sin(theta);
      const w=Math.cos(angle),x=Math.sin(angle)*width;
      let z=back+(front-back)*(.5+.5*w);
      if(w>0){
        const eye=(Math.abs(x)-45)/30;
        z-=3.6*Math.exp(-eye*eye-((y+7)**2)/367);
        z+=3.2*Math.exp(-eye*eye-((y+41)**2)/370);
        z+=6.5*Math.exp(-x*x/118-((y+38)**2)/68);
        z+=2.3*Math.exp(-x*x/72-((y+29)**2)/302);
        z+=1.28*Math.exp(-x*x/670-((y+79)**2)/69);
      }
      points.push(x*.001,y*.001,z*.001);
      uv.push(w>0?.5+x/256:.002,(y+144)/256);
      if(row){
        const a=(row-1)*N+j,b=(row-1)*N+(j+1)%N;
        indices.push(a,b,a+N,b,b+N,a+N);
      }
    }
  }
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  // Round off section seams below the lip without losing the tip of the nose.
  const n=geo.attributes.normal,normal=new THREE.Vector3(),tmp=new THREE.Vector3();
  for(let i=0;i<n.count;i++){
    const x=points[i*3],y=points[i*3+1],z=points[i*3+2];
    const weight=clamp((z-.036)*13)*.88*(1-.67*Math.exp(-x*x/.00024-(y+.037)**2/.00067));
    tmp.set(x*1.18,y*.47,z).normalize();
    normal.fromBufferAttribute(n,i).lerp(tmp,weight).normalize();
    n.setXYZ(i,normal.x,normal.y,normal.z);
  }
  return geo;
}

// Width of the eye, upper/lower lids, iris, upper-lid slope, inner/outer
// brow heights, brow arc, mouth half width, curvature, opening, gaze height.
const poses={
  neutral:   [17.4,13.7,10.7,9.8,  .1,-18,-18,5,22, 1.2,0,0],
  worried:   [18.7,14.4,9.2, 9.2, 2.3,-28,-13,5,23,-6.2,5,-.2],
  surprised: [19.7,18.2,13,  8.6, -.4,-30,-23,8,16,-1,20,-1.3],
  sad:       [17.7,10.8,8.1,10.7, 4.3,-24,-11,3,20,-4.8,1.7,2.8],
  smile:     [17.8,14.3,9.4,9.7,-1.0,-21,-18,6,36, 9.5,26,-1],
  pensive:   [17.1,14,10,9.3,.1,-20,-17,4,21,-5.3,0,0],
  determined:[18,   7.3,7.4, 9.8,-5.5, -5,-21,2,30,-10,0,-1.3]
};
const TAU=2*Math.PI,ink='#372a29';
function oval(c,color,x,y,w,h,tilt=0){
  c.beginPath();c.ellipse(x,y,w,h,tilt,0,TAU);c.fillStyle=color;c.fill();
}
function line(c,color,width,x,y,a,b,u,v){
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function portrait(c,p,lid,glance,smile,sad){
  const [w,top,bottom,r,slope,inner,outer,arch,width,bend,opening,gaze]=p;
  c.setTransform(2,0,0,2,256,224);
  c.fillStyle='#ffd6ae';c.fillRect(-128,-112,256,256);
  c.lineCap='round';c.lineJoin='round';
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    // The small strokes on each cheek follow the curve of the cheekbone.
    oval(c,'#ffb19a',60,35,13.7,5.6,-.18);
    oval(c,'#fa9a8e',60,35,10.8,3.7,-.18);
    for(let k=0;k<4;k++){
      const x=54+k*3;
      line(c,'#ce7567',.8,x,36-k*.5,x+1.5,35-k*.5,x+2.4,34-k*.5);
    }
    c.translate(47,7);
    const lift=1-lid;
    const base=bottom*lift*.57;
    const u=-top*lid+base,d=bottom*lid+base;
    const start=4-slope*.72*lid,end=2+slope*lid;
    // Open eyes are asymmetrical almonds. As they close the upper line
    // meets the lower one, with the pupil clipped inside the remaining gap.
    const upper=()=>{
      c.moveTo(-w,start);
      c.bezierCurveTo(-w*.76,u*.88-slope,-w*.34,u-1.3,.8,u);
      c.bezierCurveTo(w*.6,u+.6+slope,w*.9,u*.57+slope,w,end);
    };
    c.save();
    c.beginPath();upper();
    c.bezierCurveTo(.72*w,d+.7,.18*w,d+2,-.11*w,d+.6);
    c.quadraticCurveTo(-.75*w,d-.16,-w,start);
    c.closePath();c.clip();
    if(lid<=.14)c.globalAlpha=0;
    c.fillStyle='#fffdf4';c.fillRect(-27,-24,54,50);
    const px=-1.85+s*glance,py=gaze-.52;
    oval(c,'#2a262a',px,py,r,r*1.13);
    oval(c,'#505257',px,py+.45,r*.875,r*.99);
    oval(c,'#201f25',px,py-.77,r*.69,r*.91);
    line(c,'#242535',1.1,px-.86*r,py+.54*r,px,py+r*1.21,px+.81*r,py+.55*r);
    oval(c,'#fffef5',px-s*r*.42,py-r*.31,r*.242,r*.263);
    if(sad>.4){
      oval(c,'#dff5fe',px+2,py+6,2.1*sad,1.2*sad);
      line(c,'#c1d3dc',2.4*sad,-w*.8,d-2,.3,d+2,w*.82,d-2);
    }
    c.restore();
    if(lid>.25){
      line(c,'#855344',.89,w-1,end,w*.62,d,w*.19,d+.62);
      line(c,'#996648',.9,-w*.69,u+1.4-slope,-1,u-9,w*.56,u-.8+slope);
    }
    c.beginPath();upper();c.strokeStyle=ink;c.lineWidth=2.09;c.stroke();
    c.beginPath();c.moveTo(w*.015,u-.9);
    c.quadraticCurveTo(w*.71,u-1.9+slope,w+1.1,end+.37);
    c.quadraticCurveTo(w*.62,u+1.6+slope,w*.015,u+.68);
    c.fillStyle=ink;c.fill();
    // A tapered brow drawn as a ribbon, rather than a tube in front of the forehead.
    const bi=inner-7,bo=outer-7,bm=(bi+bo)/2-arch*1.68;
    c.beginPath();c.moveTo(-20,bi);c.quadraticCurveTo(.6,bm-2.3,20,bo);
    c.quadraticCurveTo(2,bm+.63,-18,bi+1.8);c.closePath();c.fillStyle='#513a31';c.fill();
    c.restore();
  }
  // Sparse ink marks let the sculpted profile carry the nose.
  line(c,'#805344',1.01,-4.8,40.2,-4.1,38.8,-2.8,40.2);
  line(c,'#805344',.98,3.5,40.1,4.8,39.5,5.4,38.5);
  line(c,'#ac725e',.79,5.4,38.5,6.1,37.8,5.25,35.4);
  // The smile opens from the corners. Teeth and tongue stay inside the
  // lip contour when blending into a resting expression.
  const h=opening*(1-smile*.16);
  c.save();c.translate(0,80-h*.33);
  const arc=()=>{
    c.moveTo(-width,-bend);
    c.bezierCurveTo(-width*.5,bend*.31,-width*.15,-.14,0,0);
    c.bezierCurveTo(width*.29,.38,width*.68,bend*.1,width,-bend-.35);
  };
  if(h>.58){
    c.save();
    c.beginPath();arc();
    c.bezierCurveTo(width*.76,h+5,-width*.77,h+6,-width,-bend);
    c.closePath();c.fillStyle='#75433e';c.fill();c.clip();
    oval(c,'#e27f77',0,h*.87,width*.78,h*.52);
    oval(c,'#f3a294',-width*.13,h*.74,width*.3,h*.092);
    if(smile>.31){
      c.beginPath();arc();
      c.bezierCurveTo(width*.67,9,-width*.66,9,-width,-bend);
      c.fillStyle='#fff7df';c.fill();
    }
    c.restore();
    c.beginPath();arc();c.bezierCurveTo(width*.76,h+5,-width*.77,h+6,-width,-bend);
    c.strokeStyle='#593431';c.lineWidth=1.74;c.stroke();
  }else{
    c.beginPath();arc();c.lineWidth=1.91;c.strokeStyle='#674235';c.stroke();
  }
  const lip=9+h*.89;
  oval(c,'#e5a584',0,lip+1.55,5.9,2.6);
  line(c,'#a97057',1.21,-6.6,lip,-1,lip+2.1,4.7,lip+.46);
  c.restore();
}

export function travelerFace(root,head,cheer) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const c=canvas.getContext('2d',{alpha:false});
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const mesh=new THREE.Mesh(sculpt(),new THREE.MeshLambertMaterial({map}));
  mesh.material.userData.face=true;
  mesh.name='脸颊与下颌';mesh.castShadow=mesh.receiveShadow=true;
  head.add(mesh);
  const values=poses.neutral.slice();
  let lastLid=-1,lastGlance=0,smile=0,sad=0;
  function paint(){
    portrait(c,values,lastLid,lastGlance,smile,sad);
    map.needsUpdate=true;
  }
  function update(t,openness){
    const lid=Math.round(openness*20)/20;
    const glance=Math.round((Math.sin(t*1.69)*.44+Math.sin(t*.733)*.83)*2)*.5;
    if(lastLid===lid&&lastGlance===glance)return;
    lastLid=lid;lastGlance=glance;paint();
  }
  function setExpression(name='neutral',weight=1){
    if(!Object.prototype.hasOwnProperty.call(poses,name))name='neutral';
    weight=Math.round(clamp(weight)*80)/80;
    if(root.userData.expression===name&&root.userData.expressionWeight===weight)return;
    root.userData.expression=name;root.userData.expressionWeight=weight;
    smile=name==='smile'?weight:0;sad=name==='sad'?weight:0;
    const row=poses[name];
    for(let i=0;i<row.length;i++)values[i]=blend(poses.neutral[i],row[i],weight);
    if(smile>0)values[10]=row[10]*clamp((smile-.49)/.51);
    if(lastLid>=0)paint();
  }
  root.userData.setExpression=setExpression;
  setExpression(cheer?'smile':'neutral');
  update(0,1);
  return {update};
}

import * as T from 'three';
import {PI,TAU,random,mesh,group,ball,batch,canvasMap,panel} from './art.js';
import {eveningLights} from './evening.js';

const sunset='normalize(vec3(.018,.142,-1.))';

// Keep the original cloud silhouettes but let the low sun light the rims.
function duskCloud(map){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{cloud:{value:map}},
    vertexShader:`varying vec2 vUv;varying vec3 ray;
      void main(){
        vUv=uv;
        vec4 world=modelMatrix*vec4(position,1.);
        ray=world.xyz-cameraPosition;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`uniform sampler2D cloud;varying vec2 vUv;varying vec3 ray;
      void main(){
        vec4 c=texture2D(cloud,vUv);
        float sun=max(0.,dot(normalize(ray),${sunset}));
        vec3 shade=mix(vec3(.36,.135,.33),vec3(1.,.41,.275),pow(sun,6.));
        vec3 glow=mix(shade,vec3(1.,.77,.44),smoothstep(.72,1.,c.r));
        gl_FragColor=vec4(glow,c.a*(.89-.82*pow(sun,69.)));
        #include <colorspace_fragment>
      }`
  });
}

// Sky and mountains stay well beyond the playable neighbourhood.
export function sky(scene,renderer){
  const R=random(8146);
  const dome=mesh(scene,new T.SphereGeometry(200,36,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{evening:{value:false}},
    vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 ray;uniform bool evening;
      void main(){
        vec3 r=normalize(ray);
        vec3 c;
        if(evening){
          c=mix(vec3(1.,.413,.235),vec3(.61,.145,.314),smoothstep(.03,.22,r.y));
          c=mix(c,vec3(.103,.073,.29),smoothstep(.16,.42,r.y));
          c=mix(c,vec3(.026,.033,.123),smoothstep(.4,.8,r.y));
          float d=length(r-${sunset});
          c+=vec3(.59,.214,.024)*exp(-3.9*d)+vec3(.65,.35,.07)*exp(-15.*d);
          c=mix(c,vec3(1.,.995,.74),1.-smoothstep(.024,.026,d));
        }else{
          float a=pow(clamp(r.y*1.49,0.,1.),.64);
          c=mix(vec3(.67,.909,1.),vec3(.017,.329,.921),a);
          c+=vec3(.42,.31,.18)*pow(max(dot(r,normalize(vec3(-.55,.45,-.95))),0.),16.);
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }));
  dome.renderOrder=-40;dome.frustumCulled=false;
  const clouds=group(scene),skies=[];
  for(let j=0;j<6;j++){
    const map=canvasMap(1024,512,c=>{
      const puffs=[];
      const n=18,peak=400+R()*260;
      for(let i=0;i<n;i++){
        let x=96+832*i/n,b=1-Math.min(Math.abs(x-peak)/440,1);
        const y=375-125*b*(.52+R()*.76);
        let r=32+R()*42+104*b*b;
        r=Math.min(r,y-14);
        puffs.push([x,y,r]);
        for(let k=0;k<4;k++)puffs.push([x+(R()-.5)*r*1.39,y+(R()-.46)*r*1.14,r*(.27+R()*.33)]);
      }
      const shape=(dy,dr,col)=>{
        c.fillStyle=col;
        c.beginPath();
        c.ellipse(506,395+dy,455,42,0,0,TAU);
        for(const [x,y,r] of puffs){c.moveTo(x+r,y+dy);c.arc(x,y+dy,Math.max(2,r+dr),0,TAU)}
        c.fill();
      };
      shape(0,0,'#ffffff');
      shape(11,-5,'#faffff');
      shape(27,-15,'#e5f5ff');
      shape(45,-24,'#d0ebff');
      c.globalCompositeOperation='destination-in';
      const fade=c.createLinearGradient(0,245,0,471);
      fade.addColorStop(0,'white');fade.addColorStop(1,'#ffffff00');c.fillStyle=fade;c.fillRect(0,0,1024,512);
    });
    const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,fog:false,side:T.DoubleSide,forceSinglePass:true});
    const set={day:mat,panels:[]};skies.push(set);
    for(let i=0;i<3;i++){
      const a=(i*6+j+.28)*TAU/18;
      const w=44+R()*43;
      const o=panel(clouds,mat,w,w*.42,Math.sin(a)*101,14+14*R(),-Math.cos(a)*101);
      set.panels.push(o);
      o.rotation.y=-a;o.renderOrder=-30;
    }
  }
  const hills=group(scene);
  for(let k=0;k<2;k++){
    for(let i=0;i<48;i++){
      const a=i*TAU/48,dist=82-18*k;
      const x=Math.sin(a)*dist,z=Math.cos(a)*dist;
      const h=(15-6*k)+R()*12;
      ball(hills,k?[0x6ac19a,0x76c5a4,0x78bb9d][i%3]:[0x65acc4,0x81b5c3,0x6faac5][i%3],x,-5,z,13+R()*13,h,18);
    }
  }
  batch(hills,false,false);
  const sun=new T.DirectionalLight(0xfff2d5,2.13);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-22,right:22,bottom:-22,top:22,near:.5,far:95});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00022;sun.shadow.normalBias=.024;sun.shadow.radius=2;
  const fill=new T.HemisphereLight(0xfffdff,0xffe7de,1.69);
  scene.add(fill,sun,sun.target);
  scene.fog=new T.FogExp2(0xbde9ff,.017);
  // White bounce cards give the robots moving bands of light on enamel and chrome.
  const room=new T.Scene();room.background=new T.Color(.294,.387,.48);
  for(const [x,y,z,w,h,i] of [[-5,3,4,3,5,4.6],[4,1,4,1.15,5,3.9],[3,4,-3,4,3,3.65],[-5,2,-4,1.4,4,4.0],[0,8,1,6,5,2.7],[0,-4,3,12,7,.33]]){
    const m=mesh(room,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({side:T.DoubleSide,color:new T.Color(i,i*.97,i*.96)}),x,y,z);
    m.lookAt(0,0,0);
  }
  const generator=new T.PMREMGenerator(renderer);
  scene.environment=generator.fromScene(room,.025,.1,45, {size:128}).texture;
  generator.dispose();room.traverse(o=>{if(o.isMesh){o.material.dispose();o.geometry.dispose()}});
  scene.environmentIntensity=.78;
  let dusk=false,lamps;
  function lighting(active){
    dusk=active;
    dome.material.uniforms.evening.value=dusk;
    for(const set of skies){
      set.night??=duskCloud(set.day.map);
      for(const panel of set.panels)panel.material=dusk?set.night:set.day;
    }
    sun.color.setHex(dusk?0xff975b:0xfff2d5);
    sun.intensity=dusk?2.4:2.13;
    fill.color.setHex(dusk?0xafb6ff:0xfffdff);
    fill.groundColor.setHex(dusk?0xff997f:0xffe7de);
    fill.intensity=dusk ? .86 : 1.69;
    scene.fog.color.setHex(dusk?0xed96a1:0xbde9ff);
    hills.children[0].material.color.setHex(dusk?0x816098:0xffffff);
    scene.environmentIntensity=dusk ? .73 : .78;
    lamps??=eveningLights(scene);
    lamps.set(dusk);
  }
  return function move(camera,x,z,t,evening=false){
    if(evening!==dusk)lighting(evening);
    if(dusk)lamps.aim(camera);
    dome.position.copy(camera.position);clouds.position.set(camera.position.x*.7,0,camera.position.z*.72);
    clouds.rotation.y=t*.0023;
    x=Math.round(x*.5)*2;z=Math.round(z*.5)*2;
    if(dusk)sun.position.set(x+1,9,z-41);
    else sun.position.set(x-14,29,z+12);
    sun.target.position.set(x,0,z);
  };
}


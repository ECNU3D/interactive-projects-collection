import * as THREE from 'three';
import { gardenSky } from './sky.js';
import { STREAM } from './layout.js';

const radians = Math.PI / 180;
const smooth = THREE.MathUtils.smoothstep;
const mix = THREE.MathUtils.lerp;
const wrap = value => ((value % 24) + 24) % 24;
export const DAY_SECONDS = 720;

export class GardenClock {
  constructor(hour=16.3, running=true) {
    this.hour=Number.isFinite(hour)?wrap(hour):16.3;
    this.running=running;
  }
  advance(seconds) {
    if (this.running && Number.isFinite(seconds)) this.hour=wrap(this.hour+seconds*24/DAY_SECONDS);
  }
  select(hour) {
    if (Number.isFinite(hour)) {this.hour=wrap(hour);this.running=false;}
  }
  get minute() { return Math.floor(this.hour*60+1e-7)%1440; }
  get time() {
    const minute=this.minute;
    return String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');
  }
  get period() { return '子丑寅卯辰巳午未申酉戌亥'[Math.floor((this.hour+1)/2)%12]+'时'; }
}

// East is +X, south is +Z. A fixed spring declination keeps the sun above the southern roofs at noon.
export function sunDirection(hour,out=new THREE.Vector3()) {
  const latitude=32*radians, declination=9*radians, angle=(hour-12)*Math.PI/12;
  const cosD=Math.cos(declination), sinD=Math.sin(declination);
  return out.set(-cosD*Math.sin(angle),Math.sin(latitude)*sinD+Math.cos(latitude)*cosD*Math.cos(angle),
    Math.sin(latitude)*cosD*Math.cos(angle)-Math.cos(latitude)*sinD);
}

const surfaces=new Set();
export const lampGlow={value:0};
let currentSky=1,currentLamps=0;
function illuminateMaterial(mat) {
  mat.envMapIntensity=mat.userData.gardenReflectance*currentSky;
  if(mat.userData.lampEmission) mat.emissiveIntensity=mat.userData.lampEmission*currentLamps;
}
export function trackMaterial(mat) {
  if (!mat.isMeshStandardMaterial) return mat;
  mat.userData.gardenReflectance ??= mat.envMapIntensity;
  surfaces.add(mat);illuminateMaterial(mat);
  return mat;
}

export class GardenLight {
  constructor(scene,renderer,sun,anchors,touch) {
    this.scene=scene;this.renderer=renderer;this.sun=sun;this.touch=touch;
    this.dome=gardenSky(scene.background);scene.add(this.dome);
    scene.background=new THREE.Color();
    this.fill=scene.getObjectByName('庭院天光');
    this.direction=new THREE.Vector3();
    this.moon=new THREE.Vector3();
    this.caster=new THREE.Vector3();
    this.waterTint=new THREE.Color();this.fogColor=new THREE.Color();
    this.target=new THREE.Vector3();this.right=new THREE.Vector3();this.up=new THREE.Vector3();
    this.skyUniform=this.dome.material.uniforms;
    this.anchors=anchors.map(([x,y,z,power])=>({x,y,z,power,distance:0}));
    this.bulbs=Array.from({length:touch?3:5},()=>{
      const light=new THREE.PointLight(0xffb26d,0,15,2);scene.add(light);return light;
    });
    // A single downward shadow map follows the nearest burning lantern. Its paper shade supplies the wider fill.
    this.pool=new THREE.SpotLight(0xffb16b,0,15,1.18,.72,2);
    this.pool.castShadow=true;this.pool.shadow.mapSize.setScalar(touch?256:512);
    this.pool.shadow.camera.near=.16;this.pool.shadow.normalBias=.014;this.pool.shadow.bias=-.00028;
    this.pool.visible=false;scene.add(this.pool,this.pool.target);
    this.pool.shadow.autoUpdate=false;this.lastPool=-Infinity;
    this.lastLocation=new THREE.Vector3(Infinity,Infinity,Infinity);
    this.active=[];this.night=0;
    this.frustum=new THREE.Frustum();this.viewProjection=new THREE.Matrix4();
    this.streamBoxes=STREAM.map(({a,b,w})=>new THREE.Box3(
      new THREE.Vector3(Math.min(a[0],b[0])-w*.5,-.75,Math.min(a[1],b[1])-w*.5),
      new THREE.Vector3(Math.max(a[0],b[0])+w*.5,-.37,Math.max(a[1],b[1])+w*.5)));
    this.lastShadow=-Infinity;this.shadowHour=-100;this.shadowPosition=new THREE.Vector3(Infinity,Infinity,Infinity);
  }
  update(hour,position,camera,water,elapsed,fly=false) {
    const sun=sunDirection(hour,this.direction);
    const moon=this.moon.copy(sun).negate();
    const altitude=sun.y;
    const day=smooth(altitude,-.02,.43);
    const skyLight=smooth(altitude,-.245,.09);
    this.night=1-smooth(altitude,-.11,.14);
    lampGlow.value=this.night;
    const golden=1-smooth(altitude,.055,.52);
    const nightLight=1-smooth(altitude,-.20,-.045);
    const moonlit=altitude<-.075;
    const caster=this.caster.copy(moonlit?moon:sun);
    caster.y=Math.max(.042,caster.y);caster.normalize();
    this.sun.color.setRGB(moonlit ? .51 : 1, moonlit ? .67 : mix(.98,.52,golden), moonlit ? 1 : mix(.91,.24,golden));
    this.sun.intensity=moonlit ? .48*nightLight : (2.05+1.60*day)*smooth(altitude,-.07,.18);
    this.fill.color.setRGB(mix(.145,.78,skyLight),mix(.23,.86,skyLight),mix(.46,1,skyLight));
    this.fill.groundColor.setRGB(mix(.049,.31,skyLight),mix(.063,.27,skyLight),mix(.10,.20,skyLight));
    this.fill.intensity=mix(.29,.69,skyLight);
    const illumination=mix(.075,.79,skyLight);
    if(Math.abs(currentSky-illumination)>.0007 || Math.abs(currentLamps-this.night)>.0007) {
      currentSky=illumination;currentLamps=this.night;
      for(const mat of surfaces) illuminateMaterial(mat);
    }
    this.renderer.toneMappingExposure=mix(1.16,1.06,skyLight);
    camera.getWorldDirection(this.target);
    const horizonGlow=Math.pow(.5+.5*this.target.dot(sun),4);
    const fog=this.fogColor.setRGB(mix(.028,mix(.49+.33*horizonGlow,.65,day),skyLight),
      mix(.047,mix(.29+.07*horizonGlow,.76,day),skyLight),mix(.083,mix(.285,.85,day),skyLight));
    this.scene.fog.color.copy(fog);
    this.scene.fog.near=fly?120:mix(28,95,day);
    this.scene.fog.far=fly?540:mix(235,440,day);
    this.scene.background.copy(fog);
    const u=this.skyUniform;
    u.hazeColor.value.copy(fog);
    u.solar.value.copy(sun);u.lunar.value.copy(moon);u.sunHeight.value=altitude;
    u.morning.value=hour<12?1:0;u.cloudDrift.value=(elapsed*.000085)%1;

    // Snap the sun's orthographic view in its own axes, keeping fine window shadows stable during walking.
    this.target.multiplyScalar(fly?32:10).add(position);
    this.target.y=fly?6:Math.min(24,position.y);
    const span=fly?92:(this.touch?26:37), shadow=this.sun.shadow;
    if(shadow.camera.right!==span) {
      Object.assign(shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:1,far:360});
      shadow.camera.updateProjectionMatrix();
    }
    const texel=span*2/shadow.mapSize.x;
    this.right.crossVectors(THREE.Object3D.DEFAULT_UP,caster).normalize();
    this.up.crossVectors(caster,this.right).normalize();
    for(const axis of [this.right,this.up]) {
      const projected=this.target.dot(axis);
      this.target.addScaledVector(axis,Math.round(projected/texel)*texel-projected);
    }
    this.sun.target.position.copy(this.target);
    this.sun.position.copy(this.target).addScaledVector(caster,160);
    this.renderer.shadowMap.autoUpdate=false;
    if(elapsed-this.lastShadow>(this.touch ? .09 : .043) || Math.abs(hour-this.shadowHour)>.07 ||
       this.shadowPosition.distanceToSquared(this.target)>.36) {
      this.renderer.shadowMap.needsUpdate=true;this.lastShadow=elapsed;
      this.shadowHour=hour;this.shadowPosition.copy(this.target);
    }
    if(water) {
      camera.updateMatrixWorld();
      this.frustum.setFromProjectionMatrix(this.viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      water.visible=this.streamBoxes.some(box=>(fly || box.distanceToPoint(position)<200) && this.frustum.intersectsBox(box));
      const wu=water.material.uniforms;
      wu.sunDirection.value.copy(caster);
      wu.sunColor.value.copy(this.sun.color).multiplyScalar(this.sun.intensity*.36);
      this.waterTint.setRGB(mix(.007,mix(.036,.076,day),skyLight),mix(.014,mix(.051,.124,day),skyLight),
        mix(.025,mix(.051,.103,day),skyLight));
      wu.waterColor.value.copy(this.waterTint);
      wu.time.value=elapsed;
    }
    this.lightCourtyard(position,elapsed);
  }
  lightCourtyard(position,elapsed) {
    if(this.night<.002) {
      for(const light of this.bulbs) light.intensity=0;
      this.pool.visible=false;
      return;
    }
    if(this.lastLocation.distanceToSquared(position)>4) {
      this.lastLocation.copy(position);
      for(const a of this.anchors) a.distance=(a.x-position.x)**2+(a.y-position.y)**2+(a.z-position.z)**2;
      this.anchors.sort((a,b)=>a.distance-b.distance);
      this.active=this.anchors.slice(0,this.bulbs.length);
    }
    this.bulbs.forEach((light,i)=>{
      const a=this.active[i];
      if(!a) {light.intensity=0;return;}
      const distance=Math.hypot(a.x-position.x,a.y-position.y,a.z-position.z);
      light.position.set(a.x,a.y-.10,a.z);
      const flicker=1+.019*Math.sin(elapsed*4.3+a.x)+.012*Math.sin(elapsed*8.1+a.z);
      light.intensity=a.power*.77*this.night*flicker*(1-smooth(distance,26,44));
    });
    const closest=this.active[0];
    const previous=this.pool.visible;
    this.pool.visible=Boolean(closest && this.bulbs[0].intensity>.3);
    if(this.pool.visible) {
      const light=this.pool,source=this.bulbs[0];
      const clearance=closest.power===16 ? .20 : .36;
      light.position.set(closest.x,closest.y-clearance,closest.z);
      light.target.position.set(closest.x,closest.y-clearance-3,closest.z);
      light.intensity=source.intensity*.76;source.intensity*=.64;
      if(!previous || this.lastAnchor!==closest || elapsed-this.lastPool>.14) {
        light.shadow.needsUpdate=true;this.renderer.shadowMap.needsUpdate=true;
        this.lastAnchor=closest;this.lastPool=elapsed;
      }
    }
  }
}

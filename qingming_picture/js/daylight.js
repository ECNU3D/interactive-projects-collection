import * as THREE from 'three';
import { uniforms, texture } from './materials.js';
import { skyline } from './horizon.js';
import { festivalSky } from './festivalSky.js';

// The mirror, the daylight rig and the solar disc share a single direction.
export const solar = new THREE.Vector3(0.76, 0.47, -0.46).normalize();
const haze = new THREE.Color();
const warmth = { value: 1 };
export let nightSky = false;

export function skyDome() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      sun: { value: solar },
      haze: { value: haze },
      warm: warmth,
      time: uniforms.uTime,
      cloud: { value: texture('sky.jpg') },
      skyline: { value: skyline() },
    },
    vertexShader: `
      varying vec3 ray;
      void main(){
        ray = position;
        gl_Position = (projectionMatrix * vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform vec3 sun,haze;
      uniform float warm,time;
      uniform sampler2D cloud,skyline;
      vec3 moonlight(vec3 d,float h,float a,float cloudTone){
        vec3 blue=mix(vec3(.05,.098,.188),vec3(.0038,.0105,.041),smoothstep(.0,.66,h));
        vec3 violet=vec3(.125,.028,.049)*exp(-h*8.);
        vec3 sky=blue+violet+vec3(.032,.032,.050)*(cloudTone-.5);
        // A stereographic star field stays fixed across the equirectangular seam.
        vec2 coords=183.*d.xz/(1.+h);
        vec2 cell=floor(coords);
        vec3 seed=fract(vec3(cell.xyx)*vec3(.1031,.103,.0973));
        seed+=dot(seed,seed.yzx+33.33);
        vec3 key=fract((seed.xxy+seed.yzz)*seed.zyx);
        float r=length(fract(coords)-(.25+key.xy*.5));
        float width=max(.062,length(fwidth(coords))*.34);
        float spark=exp(-r*r/(width*width))*.007/(width*width);
        sky+=vec3(.93,.90,.83)*spark*smoothstep(.979,.999,key.z)*smoothstep(.084,.3,h)
             *(.94+.06*sin(time*1.25+cell.x))*(1.-.71*cloudTone);
        sky=mix(haze,sky,smoothstep(.0,.122,d.y));
        sky+=vec3(.16,.26,.44)*(exp(-a*7.)*.48+exp(-a*29.)*.91)*(.74+.38*cloudTone);
        float maria=sin(396.*d.x+sin(d.y*215.))*cos(d.y*239.+sin(d.x*278.));
        sky+=vec3(1.22,1.21,1.13)*(1.05+.226*maria)*(1.-smoothstep(.026,.028,a));
        return sky;
      }
      vec3 daylight(float h,float a,float front,vec3 scan){
        float dusk=smoothstep(.95,1.35,warm);
        float cover=smoothstep(.38,.87,scan.r/max(.017,scan.b));
        float rim=smoothstep(.25,.96,scan.g);
        // The faces of the cumulus cool to violet before the high rims lose the sun.
        vec3 top=mix(vec3(.027,.172,.346),vec3(.068,.095,.245),dusk);
        vec3 air=mix(vec3(.389,.671,.774),top,1.-exp(-3.35*h));
        vec3 clouds=mix(vec3(.275,.354,.42),vec3(1.65,1.63,1.61),rim);
        clouds=mix(clouds,mix(vec3(.304,.163,.218),vec3(1.82,.75,.348),rim),dusk);
        vec3 amber=mix(vec3(1.,.659,.337),vec3(1.31,.293,.121),dusk);
        air=mix(air,amber,warm*.49*exp(-h*4.1));
        air=mix(air,vec3(.521,.239,.277),dusk*.51*exp(-28.*(h-.195)*(h-.195)));
        vec3 sky=mix(air,clouds,cover*.95);
        sky+=vec3(1.,.32,.06)*warm*front*(.41+cover*.51);
        sky=mix(haze,sky,smoothstep(.002,.144,h));
        vec3 disc=mix(vec3(1.,.694,.242),vec3(1.,.38,.057),dusk);
        sky+=disc*(exp(-a*7.)*.59+exp(-a*28.)*1.47);
        sky+=vec3(11.,7.8,4.7)*(1.-smoothstep(.016,.019,a-.007*dusk));
        return sky;
      }
      void main(){
        vec3 d = normalize(ray);
        float h=clamp(d.y,0.,1.), a=length(d-sun);
        float front=pow(max(0.,dot(d,sun)),4.);
        float u=atan(d.z,d.x)*.159155+.5;
        vec2 uv=vec2(u+.01+time*.00044,.504+asin(h)*.31);
        float bias=fwidth(u)>.5 ? -10.:0.;
        vec3 scan=texture2D(cloud,uv,bias).rgb;
        vec3 sky=warm<0.?moonlight(d,h,a,clamp(scan.g,0.,1.)):daylight(h,a,front,scan);
        vec2 ink=texture2D(skyline,vec2(u,5.*h),bias).rg*smoothstep(.0,.015,d.y);
        vec3 ridge=warm<0.?haze*.19:haze*vec3(.28,.39,.56);
        sky=mix(sky,ridge,ink.r*(warm<0.?.60:.55));
        if(warm<0.) sky+=vec3(.74,.231,.027)*ink.g;
        gl_FragColor=vec4(sky,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        // In the direct-to-canvas pass Three blends fog *after* tone mapping.
        // Match the very last row of water at the horizon, including on phones.
        #ifdef TONE_MAPPING
          gl_FragColor=mix(linearToOutputTexel(vec4(haze,1.)),gl_FragColor,smoothstep(.0,.024,h));
        #endif
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat);
  dome.frustumCulled = false;
  dome.name = '汴京天光';
  dome.renderOrder = 100;
  return dome;
}

const periods = [
  // sun, key colour/intensity, sky, bounce, mist, warmth, water, gleam
  [[0.884, 0.297, -0.36], 0xffcf96, 4.81, 0xc7e7ff, 0xc7b7a3, 0xf6d1ae, 0.86, 0x23665e, 0xffd078],
  [[0.32, 0.92, 0.34], 0xffefdb, 3.15, 0xbde2ff, 0xccac90, 0xc7d8de, 0.08, 0x34756a, 0xfff3d5],
  [[-0.75, 0.221, 0.55], 0xffa462, 4.71, 0xb5c5ff, 0xba8e89, 0xf7a473, 1.35, 0x48516c, 0xff9d36],
  [[0.23, 0.32, -0.921], 0xa6c7ff, 1.09, 0x9cc0ff, 0xa79eaf, 0x405478, -1, 0x526957, 0xffe6bc],
];

export function daylight(scene) {
  const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.52);
  const sun = new THREE.DirectionalLight();
  scene.add(hemi, sun, sun.target);
  sun.castShadow = true;
  const shadow = sun.shadow;
  shadow.bias = -0.00019;
  shadow.normalBias = 0.039;
  Object.assign(shadow.camera, { near: 14, far: 280, left: -52, right: 52, top: 52, bottom: -52 });
  shadow.camera.updateProjectionMatrix();
  const defaultHemi = hemi.intensity;
  const festival = festivalSky(scene);
  function period(index) {
    const [dir, key, power, sky, bounce, fog, heat, river, gleam] = periods[index];
    solar.set(...dir).normalize();
    sun.color.set(key);
    sun.intensity = power;
    hemi.intensity = index === 3 ? 1.06 : defaultHemi;
    hemi.color.set(sky);
    hemi.groundColor.set(bounce);
    haze.set(fog);
    warmth.value = heat;
    nightSky = index === 3;
    scene.fog.color.copy(haze);
    scene.background.copy(haze);
    const water = scene.getObjectByName('water')?.material.uniforms;
    if (water) {
      water.waterColor.value.set(river);
      water.sunColor.value.set(gleam);
    }
  }
  period(0);
  return {
    period,
    sun,
    quality(level) {
      const size = [1024, 2048, 4096][level];
      if (size !== shadow.mapSize.x) {
        shadow.map?.dispose();
        shadow.map = null;
        shadow.mapSize.set(size, size);
      }
    },
    follow(x, z) {
      festival(nightSky, x, z);
      // Keep the near shadow volume still while the observer moves within it.
      sun.target.position.set(Math.round(x / 12) * 12, 3, Math.round(z / 12) * 12);
      sun.position.copy(sun.target.position).addScaledVector(solar, 132);
    },
  };
}

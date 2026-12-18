// World-space shallow waves. Each pair of floating point textures retains river
// height, vertical velocity, foam and turbulence between simulation steps.
import * as THREE from 'three';
import { RIVER, WORLD } from './layout.js';

const width = RIVER.bank1 - RIVER.bank0,
  length = WORLD.z1 - WORLD.z0;
const fragment = `
uniform sampler2D state;
uniform vec4 hull[4],course[4],blade[4];
uniform vec2 pixel;
uniform vec4 rect;
uniform float clock,dt,cell;
varying vec2 v;
void main() {
  vec2 p=rect.xy+v*rect.zw;
  vec4 water=texture2D(state,v);
  vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
  vec4 a=texture2D(state,v-dx),b=texture2D(state,v+dx);
  vec4 c=texture2D(state,v-dy),d=texture2D(state,v+dy);
  float laplace=(a.r+b.r+c.r+d.r-4.*water.r)/(cell*cell);
  float width=min(v.x,1.-v.x)*rect.z;
  float channel=smoothstep(3.6,10.,width);
  float speed=1.12+.31*channel;
  float vel=water.g+dt*(speed*speed*laplace-.44*water.r);
  // Advect foam downstream at the local current speed. Rotation and lateral
  // shear loosen a boat's old wake even after the hull has turned or stopped.
  vec2 flow=vec2(.106*sin(.52*p.y+.71*clock)+.053*sin(p.x+clock*.15),
    -.41+.091*sin(.64*p.x-p.y*.25+clock*.51));
  vec2 residue=texture2D(state,v-flow*channel*dt/rect.zw).ba;
  residue*=exp(-dt*vec2(.61,.32));
  for(int i=0;i<4;++i) {
    vec4 boat=hull[i],f=course[i];
    vec2 r=p-boat.xy;
    if(max(abs(r.x),abs(r.y))>boat.w+2.)continue;
    vec2 side=vec2(f.y,-f.x);
    float across=dot(r,side),y=dot(r,f.xy);
    float x=abs(across);
    float keel=boat.z*sqrt(max(.001,1.-y*y/(boat.w*boat.w)));
    float nose=length(vec2((y-boat.w*.74)*.83,x-keel));
    float stern=length(vec2(y+boat.w*.81,x-keel*.88));
    float push=exp(-nose*nose*4.5);
    float pull=exp(-stern*stern*3.8);
    float intensity=f.z;
    // An advancing bow and the following hollow have opposite impulses.
    float hollow=exp(-4.*pow(abs(x-keel+.39),2.)-.54*pow(abs(y-boat.w*.43),2.));
    vel+=dt*intensity*(1.66*push-.84*hollow-.82*pull);
    float crest=push*.52+pull*(.81+.17*sin(p.x*4.+clock*3.));
    float churn=exp(-.86*(y+boat.w*.86)*(y+boat.w*.86)-1.38*x*x/(boat.z*boat.z));
    residue+=vec2(crest*.96+.41*churn,churn*.84+push*.27+pull)*dt*intensity;
    vec2 oar=p-blade[i].xy;
    float dist2=dot(oar,oar);
    float hit=blade[i].z*exp(-dist2*5.8);
    vel+=dt*hit*(dist2*19.-3.6);
    residue+=hit*dt*vec2(2.4,2.6);
  }
  float shore=smoothstep(2.6,5.,width)*smoothstep(0.,4.,min(v.y,1.-v.y)*rect.w);
  vel*=exp(-dt*(.63+2.4*(1.-channel)))*shore;
  float h=clamp(water.r+vel*dt,-.17,.17)*shore;
  gl_FragColor=vec4(h,clamp(vel,-.72,.72),min(residue,vec2(1.))*shore);
}`;

// Tileable noise for patchy silt, aerated eddies and broken caps of waves.
function waterNoise() {
  const n = 256,
    data = new Uint8Array(n * n * 4);
  let seed = 1937;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (let channel = 0; channel < 3; channel++) {
    const field = new Float32Array(n * n);
    for (let m = 4; m <= 128; m *= 2) {
      const grid = Float32Array.from({ length: m * m }, random);
      const weight = Math.pow(4 / m, [0.69, 0.41, 0.16][channel]);
      const s = (x) => x * x * (3 - 2 * x);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const u = (j * m) / n,
            v = (i * m) / n;
          const x = u | 0,
            y = v | 0,
            x1 = (x + 1) % m,
            y1 = (y + 1) % m,
            a = s(u - x),
            b = s(v - y);
          field[i * n + j] +=
            weight *
            ((1 - b) * ((1 - a) * grid[y * m + x] + a * grid[y * m + x1]) +
              b * ((1 - a) * grid[y1 * m + x] + a * grid[y1 * m + x1]) -
              0.5);
        }
    }
    for (let i = 0; i < n * n; i++)
      data[i * 4 + channel] = THREE.MathUtils.clamp(128 + field[i] * [178, 146, 94][channel], 0, 255);
  }
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  const tex = new THREE.DataTexture(data, n, n);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createCurrent(water) {
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const vec4s = () => ({ value: Array.from({ length: 4 }, () => new THREE.Vector4()) });
  const uniforms = {
    hull: vec4s(),
    course: vec4s(),
    blade: vec4s(),
    state: { value: null },
    pixel: { value: new THREE.Vector2() },
    rect: { value: new THREE.Vector4(RIVER.bank0, WORLD.z0, width, length) },
    cell: { value: 1 },
    dt: { value: 0 },
    clock: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms,
    vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: fragment,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  const output = water.material.uniforms;
  Object.assign(output, {
    waveState: uniforms.state,
    simRect: uniforms.rect,
    simPixel: uniforms.pixel,
    simCell: uniforms.cell,
    waveLead: { value: 0 },
    hull: uniforms.hull,
    course: uniforms.course,
    blade: uniforms.blade,
    foamNoise: { value: waterNoise() },
    activeGrid: { value: 0 },
  });
  let level = 1,
    read,
    write,
    last = -99,
    debt = 0,
    supported;
  const zero = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  zero.needsUpdate = true;
  uniforms.state.value = zero;
  function setQuality(next) {
    if (level === next) return;
    level = next;
    read?.dispose();
    write?.dispose();
    read = write = null;
    uniforms.state.value = zero;
    output.activeGrid.value = 0;
    output.waveLead.value = 0;
  }
  function allocate(renderer) {
    supported ??= renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float');
    if (!supported || read) return;
    const w = [160, 320, 448][level],
      h = Math.round((w * length) / width);
    uniforms.cell.value = width / w;
    uniforms.pixel.value.set(1 / w, 1 / h);
    const target = () =>
      new THREE.WebGLRenderTarget(w, h, {
        type: THREE.HalfFloatType,
        depthBuffer: false,
        stencilBuffer: false,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
      });
    read = target();
    write = target();
    output.activeGrid.value = 1;
    last = -99;
  }
  function step(renderer, elapsed, t, boats) {
    for (const [i, b] of boats.moving.entries()) {
      const { position: p, rotation: r } = b.g;
      uniforms.hull.value[i].set(p.x, p.z, b.beam, b.half);
      uniforms.course.value[i].set(Math.sin(r.y), Math.cos(r.y), b.force, b.seed);
      uniforms.blade.value[i].copy(b.blade);
    }
    allocate(renderer);
    if (!read) return; // On older devices the direct hull and oar waves still render.
    const dt = level === 0 ? 1 / 24 : 1 / 36;
    if (t - last > 0.6) {
      uniforms.state.value = zero;
      debt = dt;
    }
    debt += elapsed;
    last = t;
    output.waveLead.value = debt % dt;
    if (debt < dt) return;
    const saved = renderer.getRenderTarget();
    uniforms.dt.value = dt;
    while (debt >= dt) {
      debt -= dt;
      uniforms.clock.value = t - debt;
      renderer.setRenderTarget(write);
      renderer.render(mesh, camera);
      uniforms.state.value = write.texture;
      const swap = write;
      write = read;
      read = swap;
    }
    renderer.setRenderTarget(saved);
  }
  return { setQuality, step };
}

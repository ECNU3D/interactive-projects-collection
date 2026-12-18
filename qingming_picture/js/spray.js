import * as THREE from 'three';
import { RIVER } from './layout.js';

// Only near boats emit droplets. Each keeps its own ballistic trajectory after
// leaving the blade or breaking bow, even as the vessel changes direction.
export function buildSpray(scene) {
  const max = 544,
    g = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const dims = new THREE.BufferAttribute(new Float32Array(max * 2), 2).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', pos);
  g.setAttribute('drop', dims);
  const mat = new THREE.ShaderMaterial({
    uniforms: { scale: { value: 500 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float scale;
      attribute vec2 drop;
      varying float alpha;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(drop.x*scale/max(-v.z,.2),1.,8.);
        alpha=drop.y*(1.-smoothstep(25.,45.,-v.z));
      }`,
    fragmentShader: `
      varying float alpha;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(.91,1.03,.94,alpha*(1.-smoothstep(.1,1.,dot(p,p))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(g, mat);
  points.frustumCulled = false;
  points.name = '桨花';
  scene.add(points);
  const drops = Array.from({ length: max }, () => ({ y: -10 }));
  let cursor = 0;
  function emit(x, z, lx, lz, up) {
    const d = drops[cursor++ % max];
    d.x = x;
    d.z = z;
    d.y = RIVER.waterY + 0.046;
    d.vx = lx;
    d.vz = lz;
    d.vy = up;
    d.size = 0.019 + 0.052 * Math.random();
    d.alpha = 0.48 + Math.random() * 0.49;
  }
  function draw(boats, eye, dt, screen) {
    mat.uniforms.scale.value = screen;
    for (const b of boats.moving) {
      const { position: p, rotation: r } = b.g;
      if ((p.x - eye.x) ** 2 + (p.z - eye.z) ** 2 > 45 ** 2) continue;
      const sx = Math.sin(r.y),
        sz = Math.cos(r.y);
      const amount = dt * 104 * b.force + Math.random();
      for (let i = 1; i < amount; i++) {
        const sign = Math.random() < 0.5 ? -1 : 1;
        const t = 0.54 + Math.random() * 0.35,
          z = t * b.half;
        const x = sign * b.beam * (1 - 0.76 * t ** 4) * 0.94;
        const speed = (0.34 + Math.random() * 0.96) * sign;
        const forward = (Math.random() - 0.27) * b.force;
        emit(
          p.x + x * sz + z * sx,
          p.z + z * sz - x * sx,
          speed * sz + sx * forward,
          sz * forward - speed * sx,
          0.45 + Math.random() * (0.7 + 0.42 * b.force),
        );
      }
      const scoops = dt * b.blade.z * 194 + Math.random();
      for (let i = 1; i < scoops; i++) {
        emit(
          b.blade.x + Math.random() * 0.4 - 0.2,
          b.blade.y + Math.random() * 0.4 - 0.2,
          Math.random() * 2 - 1 - sx * 0.7,
          Math.random() * 2 - 1 - sz * 0.7,
          Math.random() * 1.87 + 0.44,
        );
      }
    }
    let n = 0;
    for (const d of drops) {
      if (d.y < RIVER.waterY) continue;
      d.x += dt * d.vx;
      d.z += dt * d.vz;
      d.vy -= dt * 9.81;
      d.y += dt * d.vy;
      pos.setXYZ(n, d.x, d.y, d.z);
      dims.setXY(n++, d.size, d.alpha);
    }
    points.visible = n > 0;
    if (n) {
      g.setDrawRange(0, n);
      pos.needsUpdate = dims.needsUpdate = true;
    }
  }
  return draw;
}

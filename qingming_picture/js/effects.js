// 动效：炊烟、飞鸟
import * as THREE from 'three';
import { makeSmokeMaterial } from './materials.js';
import { smokeSpots } from './buildings.js';
import { nightSky } from './daylight.js';

export class Smoke {
  constructor(scene) {
    const perEmitter = 27;
    const n = smokeSpots.length * perEmitter;
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    let k = 0;
    for (const [x, y, z] of smokeSpots) {
      for (let i = 0; i < perEmitter; i++) {
        pos[k * 3] = x + (Math.random() - 0.5) * 0.4;
        pos[k * 3 + 1] = y;
        pos[k * 3 + 2] = z + (Math.random() - 0.5) * 0.4;
        seed[k] = Math.random();
        k++;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const points = new THREE.Points(geo, makeSmokeMaterial());
    points.frustumCulled = false;
    scene.add(points);
  }
  update() {}
}

export class Birds {
  constructor(scene) {
    // Three distant flocks and two families of egrets, one either side of the bridge.
    const flocks = [
      // x, z, height, radii, metres per second, group size
      [162, 24, 27, 43, 36, 11, 7],
      [498, 19, 26, 52, 43, 10, 6],
      [788, -20, 21, 47, 38, 12, 7],
      [431, 30, 4.7, 19, 15, 7.6, 4],
      [423, -54, 4.1, 13, 17, 7.3, 3],
    ];
    this.birds = [];
    for (const [x, z, y, rx, rz, speed, count] of flocks) {
      for (let i = 0; i < count; i++) {
        const rank = Math.ceil(i / 2);
        const lane = (i % 2 ? -1 : 1) * rank;
        this.birds.push({
          x,
          z,
          rx: rx + lane * 2,
          rz: rz + lane * 2,
          h: y + lane * 0.51,
          angle: Math.PI - (rank * 3.3 + lane * 0.67) / rx,
          rate: (2 * speed) / (rx + rz),
          phase: i * 3.77 + y,
          high: y > 20,
        });
      }
    }

    const count = this.birds.length;
    const geo = egret();
    this.angles = new THREE.InstancedBufferAttribute(new Float32Array(2 * count), 2);
    this.angles.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('angles', this.angles);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = (shader) => {
      // Shoulder and wrist have different phases, so the outer feathers flex
      // on the recovery stroke while the body holds its course.
      shader.vertexShader =
        'attribute vec2 angles;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        float span=abs(position.x)-.055;
        if(span>.0){
          vec2 parts=vec2(min(.304,span),max(.0,span-.304));
          transformed.x=sign(position.x)*(.055+dot(parts,cos(angles)));
          transformed.y+=dot(parts,sin(angles));
        }
        float range=distance(instanceMatrix[3].xz,cameraPosition.xz);
        transformed*=1.-smoothstep(95.,153.,range);`,
        );
    };
    const mesh = (this.mesh = new THREE.InstancedMesh(geo, mat, count));
    const shade = new THREE.Color(0x463a2e),
      white = new THREE.Color(0xfffbf2);
    this.birds.forEach((bird, i) => mesh.setColorAt(i, bird.high ? shade : white));
    mesh.name = '汴河白鹭';
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    scene.add(mesh);
    this.pose = new THREE.Object3D();
  }

  update(dt, t) {
    this.mesh.visible = !nightSky;
    if (!this.mesh.visible) return;
    const pose = this.pose;
    for (let i = 0; i < this.birds.length; i++) {
      const b = this.birds[i];
      b.angle += dt * b.rate;
      const c = Math.cos(b.angle),
        s = Math.sin(b.angle);
      const beat = b.phase + t * (14.6 + 0.6 * Math.cos(b.phase));
      const flap = THREE.MathUtils.smoothstep(Math.sin(t * 1.57 + b.phase * 0.27), -0.56, 0.15);
      this.angles.setXY(i, 0.17 + 0.71 * flap * Math.sin(beat), 0.02 + 0.97 * flap * Math.sin(beat - 0.78));
      const arc = Math.sin(b.angle * 2 + b.phase * 0.052);
      pose.position.set(b.x + c * b.rx, b.h + 0.57 * arc - 0.049 * flap * Math.sin(beat), b.z + s * b.rz);
      pose.rotation.set(
        -0.07 * Math.cos(b.angle * 2 + b.phase * 0.052),
        Math.atan2(-b.rx * s, b.rz * c),
        0.22 + 0.15 * arc,
        'YXZ',
      );
      pose.scale.setScalar(b.high ? 0.81 : 1.13);
      pose.updateMatrix();
      this.mesh.setMatrixAt(i, pose.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = this.angles.needsUpdate = true;
  }
}

function egret() {
  const geo = new THREE.BufferGeometry();
  const pts = [],
    colors = [],
    idx = [];
  const tint = new THREE.Color();
  function vertex(x, y, z, col) {
    pts.push(x, y, z);
    tint.set(col);
    colors.push(tint.r, tint.g, tint.b);
  }
  const white = 0xfff8e8,
    shade = 0xaabccb;
  // Cross sections from tail through tucked neck, crown and bill.
  for (const [z, y, w, h, col] of [
    [-0.34, 0.024, 0.023, 0.018, shade],
    [-0.17, 0.015, 0.064, 0.066, white],
    [0.042, 0, 0.078, 0.093, white],
    [0.139, 0.004, 0.055, 0.08, white],
    [0.19, 0.082, 0.033, 0.04, white],
    [0.268, 0.101, 0.038, 0.042, white],
    [0.315, 0.096, 0.027, 0.018, 0xdc981a],
    [0.47, 0.078, 0.003, 0.002, 0xbd6715],
  ]) {
    const first = pts.length / 3;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      vertex(w * Math.sin(a), y + Math.cos(a) * h, z, i > 1 && i < 5 && col === white ? shade : col);
      const p = first + i,
        q = first + ((i + 1) % 6);
      if (first) idx.push(p - 6, p, q, p - 6, q, q - 6);
    }
  }
  for (const side of [-1, 1]) {
    const leg = pts.length / 3;
    vertex(side * 0.017, -0.034, -0.12, 0x252f40);
    vertex(side * 0.044, -0.022, -0.12, 0x252f40);
    vertex(side * 0.028, -0.087, -0.56, 0x544936);
    idx.push(leg, leg + 1, leg + 2);
    for (const [span, y, leading, trailing] of [
      [0.04, 0.015, 0.106, -0.123],
      [0.21, 0.025, 0.069, -0.186],
      [0.36, 0.039, 0.124, -0.157],
      [0.51, 0.034, 0.081, -0.167],
      [0.605, 0.014, 0.015, -0.166],
      [0.67, 0.0, -0.065, -0.129],
    ]) {
      const p = pts.length / 3;
      vertex(side * span, y, leading, white);
      vertex(side * span, y + 0.021, (leading + trailing) * 0.5, white);
      vertex(side * span, y - 0.011, trailing, shade);
      if (span > 0.04) idx.push(p - 3, p, p + 1, p - 3, p + 1, p - 2, p - 2, p + 1, p + 2, p - 2, p + 2, p - 1);
    }
  }
  geo.setIndex(idx);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}

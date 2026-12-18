// 船只：龟背篷漕船、客船、舢板、虹桥险情大船
import * as THREE from 'three';
import { GeoBuilder } from './geo.js';
import { P, vary } from './palette.js';
import { RIVER, BRIDGE } from './layout.js';
import { smokeSpots } from './buildings.js';
import { loadLibrary } from './models.js';
import { texture } from './materials.js';
import { getTexture } from './textures.js';

let models, finish;
export async function prepareBoats() {
  models = await loadLibrary('boats');
  // 整艘船共用一个材质。UV 的纵向偏移区分木纹、编苇和其余彩绘。
  finish = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.79,
    map: texture('brown_planks_03_Diffuse.webp'),
    normalMap: texture('brown_planks_03_nor_gl.webp', true),
    normalScale: new THREE.Vector2(0.56, 0.56),
  });
  finish.onBeforeCompile = (shader) => {
    shader.uniforms.matting = { value: getTexture('reed') };
    shader.fragmentShader =
      'uniform sampler2D matting;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec3 planks = texture2D(map,vMapUv).rgb * vec3(3.05,3.45,4.25);
        vec3 weave = texture2D(matting,vMapUv*1.61).rgb * vec3(1.57,1.91,2.96);
        diffuseColor.rgb *= vMapUv.y < 64. ? planks : (vMapUv.y < 128. ? weave : vec3(1.));
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        vec3 grain = texture2D(normalMap, vNormalMapUv).xyz*2.-1.;
        grain.xy *= normalScale;
        if (vMapUv.y < 64.) normal = normalize(tbn*grain);
      `,
        );
  };
}

/* 船体建造（局部坐标：船头朝 +z，长沿 z）
   opts: {L, W, canopy('turtle'|'cabin'|null), mast(0~1 桅杆倾倒程度; -1 无), oar, crew, cargo} */
function buildBoat(opts, crowd) {
  const { L = 13, W = 3.6, canopy = 'turtle', mast = -1, oar = false, crew = 2, cargo = false } = opts;
  const group = new THREE.Group();
  const kind = canopy === 'turtle' ? 'ReedBarge' : canopy === 'cabin' ? 'CabinBoat' : 'Sampan';
  const piece = (key) => {
    const part = new THREE.Mesh(models.get(key), finish);
    part.name = key;
    part.scale.set(W / (canopy ? 4 : 2), 1, L / (canopy ? 14 : 6));
    part.castShadow = part.receiveShadow = true;
    return part;
  };
  const hull = new THREE.LOD();
  const close = new THREE.Group();
  close.add(piece(kind));
  if (cargo) close.add(piece('Freight'));
  hull.addLevel(close, 0);
  hull.addLevel(piece(kind + 'Far'), canopy ? 86 : 48, 0.09);
  group.add(hull);

  // 货物靠船头。篙手站在船艉，末位船工往舵旁收一步，脚底随艉板上翘。
  for (let i = 0; i < crew; i++) {
    const side = i % 2 ? -1 : 1;
    const x = side * (i === 4 ? W * 0.226 : W * 0.5 - 0.46);
    const z = (i < 2 ? -0.383 : i < 4 ? -0.295 : -0.45) * L;
    const y = 0.64 + 0.31 * Math.max(0, (Math.abs(z) / L - 0.4) * 10) ** 2;
    crowd.attach(i === 0 ? 'boatman' : 'worker', group, x, y, z, side * 0.88);
  }

  // 桅杆（可动，用于险情船；sail 时加帆桁、卷帆与支索）
  if (mast >= 0) {
    const mgb = new GeoBuilder();
    mgb.cyl(0.08, 0.12, 7.5, P.boatDark, { y: 3.75, seg: 6, ch: 'wood', texScale: 0.8 });
    mgb.box(0.5, 0.3, 0.5, P.boatDark, { y: 0.3 });
    if (opts.sail) {
      mgb.box(3.6, 0.1, 0.1, P.boatDark, { y: 6.6, ch: 'wood' }); // 帆桁
      mgb.cyl(0.09, 0.09, 3.4, vary(P.mat, 0.06), { y: 6.38, rz: Math.PI / 2, seg: 6, ch: 'reed' }); // 卷起的帆
      mgb.box(0.03, 7.0, 0.03, 0x8a7a5a, { y: 3.5, rx: 0.32 }); // 前后支索
      mgb.box(0.03, 7.0, 0.03, 0x8a7a5a, { y: 3.5, rx: -0.32 });
    }
    const mastMesh = mgb.buildMeshes({ chunks: false, cull: false });
    mastMesh.position.set(0, canopy === 'cabin' ? 2.22 : 0.6, L * 0.12);
    mastMesh.rotation.x = mast * 1.1; // 倾倒角
    group.add(mastMesh);
    group.userData.mast = mastMesh;
  }
  // 大橹
  if (oar) {
    const ogb = new GeoBuilder();
    ogb.cyl(0.05, 0.07, 4.2, P.wood, { rz: Math.PI / 2 - 0.35, x: 1.6, y: -0.6, seg: 5, ch: 'wood' });
    // The flat blade travels aft while under water, then lifts on the recovery.
    ogb.box(1.05, 0.105, 0.36, P.wood, { x: 3.2, y: -1.15, rz: -0.35, ch: 'wood' });
    const oarMesh = ogb.buildMeshes({ chunks: false, cull: false });
    oarMesh.position.set(W / 2 - 0.2, 0.9, -L * 0.32);
    group.add(oarMesh);
    group.userData.oar = oarMesh;
  }
  return group;
}

// 两点间拉一根细绳（纤绳、缆绳用）
function ropeBetween(scene, from, to, r = 0.03, color = 0x8a7a5a) {
  const a = new THREE.Vector3(...from),
    b = new THREE.Vector3(...to);
  const len = a.distanceTo(b);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 5), new THREE.MeshLambertMaterial({ color }));
  mesh.position.lerpVectors(a, b, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  scene.add(mesh);
  return mesh;
}

const up = new THREE.Vector3(0, 1, 0);
const delta = new THREE.Vector3(),
  anchor = new THREE.Vector3();
function secureLine(mesh, x, hull, side) {
  anchor.set(x, 8.9, -5.84);
  delta
    .set(side * 1.89, 1.14, 3.15)
    .applyQuaternion(hull.quaternion)
    .add(hull.position)
    .sub(anchor);
  mesh.position.copy(anchor).addScaledVector(delta, 0.5);
  mesh.scale.y = delta.length() / mesh.geometry.parameters.height;
  mesh.quaternion.setFromUnitVectors(up, delta.normalize());
}

export class Boats {
  constructor(scene, crowd) {
    this.list = [];

    const add = (opts, x, z, yaw, anim = {}) => {
      const b = buildBoat(opts, crowd);
      b.position.set(x, RIVER.waterY + 0.15, z);
      b.rotation.y = anim.cruise ? (anim.dir > 0 ? 0 : Math.PI) : yaw;
      scene.add(b);
      const u = {
        g: b,
        x,
        z,
        yaw,
        seed: this.list.length * 1.738,
        beam: opts.W * 0.5,
        half: opts.L * 0.5,
        blade: new THREE.Vector4(),
        force: 0,
        ...anim,
      };
      this.list.push(u);
      return u;
    };

    // —— 险情大船：桅杆将倒未倒，横在桥前 ——
    this.drama = add(
      { L: 15, W: 4.2, canopy: 'cabin', mast: 0.55, oar: true, crew: 5 },
      BRIDGE.cx - 3,
      -13,
      2.75,
      { drama: true },
    );

    // —— 码头停泊漕船（西岸一排，带桅杆卷帆）——
    add({ L: 14, W: 4, canopy: 'turtle', crew: 2, cargo: false, mast: 0, sail: true }, 402, -30, 0.06);
    add({ L: 13, W: 3.8, canopy: 'turtle', crew: 1 }, 403, -46, -0.05);
    add({ L: 14, W: 4, canopy: 'turtle', crew: 3, cargo: true, mast: 0, sail: true }, 401.5, -62, 0.1);
    add({ L: 12, W: 3.6, canopy: 'turtle', crew: 0 }, 404, -78, 0);
    smokeSpots.push([402, 1.8, -46]);

    // —— 东岸停泊 ——
    add({ L: 13, W: 3.8, canopy: 'cabin', crew: 2, mast: 0, sail: true }, 470, 24, 3.1);
    add({ L: 12, W: 3.6, canopy: 'turtle', crew: 1 }, 469, 40, 3.2);

    // —— 行驶中的船 ——
    add({ L: 14, W: 4, canopy: 'turtle', crew: 4, oar: true, cargo: true }, 425, 46, 0, { cruise: 2.2, dir: -1 });
    add({ L: 13, W: 3.8, canopy: 'cabin', crew: 3, oar: true }, 448, -27, Math.PI, { cruise: 1.8, dir: 1 });
    this.sampan = add({ L: 6, W: 2, canopy: null, crew: 1, oar: true }, 415, 25, Math.PI, {
      cruise: 2.8,
      dir: -1,
    });

    // —— 纤夫拉的上行船（西岸近纤道）——
    this.towed = add({ L: 14, W: 4, canopy: 'turtle', crew: 3, cargo: true }, 400.5, -95, 0.05, {});

    // 纤绳：从上行船船头连到西岸纤夫队伍
    ropeBetween(scene, [400.6, -0.2, -88.2], [389.2, 1.1, -73.5]);
    // 虹桥险情：桥上热心人抛下的两根缆绳（搭在险情船舷边）
    this.lines = [
      ropeBetween(scene, [431, 8.1, -5.7], [432.6, 1.5, -10.6]),
      ropeBetween(scene, [440, 8.2, -5.7], [434.8, 1.4, -11.2]),
    ];
    this.passage = -1;
    this.moving = this.list.filter((b) => b.cruise || b.drama);
  }

  board() {
    const boat = this.sampan;
    boat.g.position.set(boat.x, RIVER.waterY + 0.15, 58);
    boat.dir = -1;
    boat.g.rotation.y = Math.PI;
    return boat.g;
  }

  setPassage(mode) {
    this.passage = mode === 'saved' ? 10 : mode === 'start' ? 0 : -1;
  }

  update(dt, t) {
    if (this.passage >= 0) this.passage = Math.min(this.passage + dt, 10);
    const shift = THREE.MathUtils.smoothstep(this.passage, 0, 2.6);
    for (const line of this.lines) line.visible = this.passage < 0.2;
    for (const b of this.list) {
      // 泊船摇晃
      const bob = Math.sin(t * 0.9 + b.seed) * 0.06 + Math.sin(t * 1.7 + b.seed * 2) * 0.03;
      b.g.position.y = RIVER.waterY + 0.15 + bob;
      b.g.rotation.z = Math.sin(t * 0.8 + b.seed) * 0.022;
      b.g.rotation.x = Math.cos(t * 0.6 + b.seed) * 0.014;

      // 行船
      if (b.cruise) {
        b.force = Math.min(1.45, (b.cruise + b.dir * 0.31) * 0.52);
        b.g.position.z += b.dir * b.cruise * dt;
        if (b.g.position.z > 200) {
          b.g.position.z = 200;
          b.dir = -1;
          b.g.rotation.y += Math.PI;
        }
        if (b.g.position.z < -200) {
          b.g.position.z = -200;
          b.dir = 1;
          b.g.rotation.y += Math.PI;
        }
        // 避开桥洞中央险情船：轻微绕行
        const az = Math.abs(b.g.position.z);
        const bend = b === this.sampan ? 2.6 : b.x < BRIDGE.cx ? -1.25 : 2.3;
        b.g.position.x = b.x + bend * (1 - THREE.MathUtils.smoothstep(az, 0, 32));
        b.g.rotation.y =
          (b.dir < 0 ? Math.PI : 0) -
          (Math.sign(b.g.position.z) * bend * 6 * Math.max(0, (az / 32) * (1 - az / 32))) / 32;
      }

      // 险情船：桅杆摇摇欲坠 + 船身急转
      if (b.drama) {
        b.g.rotation.y = (1 - shift) * (-0.26 + Math.sin(t * 0.4) * 0.06);
        b.g.position.z =
          -15 + (1 - shift) * Math.sin(t * 0.25) * 0.8 + 42 * THREE.MathUtils.smoothstep(this.passage, 1.6, 10);
        b.g.position.x = BRIDGE.cx + (1 - shift) * (-3 + Math.cos(t * 0.3) * 0.7);
        if (b.g.userData.mast) {
          b.g.userData.mast.rotation.x = THREE.MathUtils.lerp(0.29 + Math.sin(t * 1.1) * 0.065, 1.48, shift);
        }
        // Derivative of the scripted trajectory, so the wake survives deceleration
        // without generating a new stream behind a stationary boat.
        const u = THREE.MathUtils.clamp((this.passage - 1.6) / 8.4, 0, 1);
        b.force = Math.min(2.08, 13.5 * u * (1 - u));
        if (this.lines[0].visible) {
          secureLine(this.lines[0], 431, b.g, -1);
          secureLine(this.lines[1], 440, b.g, 1);
        }
      }
      const oar = b.g.userData.oar;
      if (oar) {
        const phase = t * (b.drama ? 2.87 : 2.32) + b.seed;
        oar.rotation.set(0, 0.55 * Math.sin(phase), 0.023 - 0.143 * Math.cos(phase), 'YXZ');
        delta
          .set(3.2, -1.15, 0)
          .applyQuaternion(oar.quaternion)
          .add(oar.position)
          .applyQuaternion(b.g.quaternion)
          .add(b.g.position);
        const depth = RIVER.waterY - delta.y;
        const contact = THREE.MathUtils.smoothstep(depth, -0.055, 0.22);
        b.blade.set(delta.x, delta.z, contact * (0.7 + 0.5 * Math.abs(Math.cos(phase))), phase);
      }
    }
  }
}

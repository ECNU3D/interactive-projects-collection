// 汴河春木。近、远树与林下植物均来自 Blender，合用一张枝叶图集。
import * as THREE from 'three';
import { loadLibrary } from './models.js';
import { uniforms } from './materials.js';
import { RIVER, WALL, onPier, addCollider, colliders } from './layout.js';
import { noise2, terrainY } from './terrain.js';
import { meadowCoverage } from './surfaces.js';

const CELL = 20;
// 给行人站位预留树根贴地扩张范围（不包括城头的树）。
export const trunksAtGround = [];

// 近处逐根草叶、麦穗和小花以真实网格补足林下细节，远处用同一丛根的稀疏剪影。
// 贴地杂草的法线向上收拢，让太阳穿过薄叶，避免每整片叶簇有截然不同的明暗。
function makeFoliage(map, reach, detail, eye) {
  map.flipY = false;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 2;
  const options = { map, side: THREE.DoubleSide, alphaTest: 0.28 };
  const material = new THREE.MeshLambertMaterial({ ...options, vertexColors: true, alphaToCoverage: true });
  const blades = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const depth = new THREE.MeshDepthMaterial({ ...options, depthPacking: THREE.RGBADepthPacking });
  const bladeDepth = new THREE.MeshDepthMaterial({
    side: THREE.DoubleSide,
    depthPacking: THREE.RGBADepthPacking,
  });

  // 用观察者而非投影灯的距离决定细节淡出。根部权重为零，花头和梗尖共用风向。
  function breeze(shader, close) {
    Object.assign(shader.uniforms, {
      uSpringTime: uniforms.uTime,
      uMeadowReach: reach,
      uBladeReach: detail,
      uViewer: eye,
    });
    shader.vertexShader =
      `
      uniform float uSpringTime, uMeadowReach, uBladeReach;
      uniform vec3 uViewer;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float tile = ${close ? '5.' : 'floor(uv.x * 4.) + 4. * floor(uv.y * 2.)'};
      if (tile > .5) {
        vec3 anchor = instanceMatrix[3].xyz;
        vec3 loc = (instanceMatrix * vec4(position,1.)).xyz;
        float t = fract(uv.y * 2.);
        float tip = ${close ? '1.-uv.y' : '(tile < 1.5 ? t : 1. - t)'};
        float ph = dot(loc.xz, vec2(.57,.38));
        float wave = .68*sin(1.47*uSpringTime + ph)
                   + .26*sin(2.39*uSpringTime - ph*1.32)
                   + .13*sin(4.01*uSpringTime + loc.y*2.5 + ph*3.);
        float sway = smoothstep(.02,.98,tip) * wave;
        if (tile > 4.5) {
          float extent = ${close ? '(uv.x>.5 ? uMeadowReach : uBladeReach)' : 'uMeadowReach'};
          float growth = 1.-smoothstep(extent*.61, extent, distance(uViewer,anchor));
          transformed.y = mix(-.14,position.y,growth);
          float gust = .55+.45*sin(ph*.79+uSpringTime*.79);
          sway *= growth * (.04+.17*gust) * min(.72,instanceMatrix[1].y);
        } else {
          sway *= tile < 1.5 ? .26 : .069;
        }
        transformed.xz += sway * normalize(vec2(instanceMatrix[0].x, instanceMatrix[2].x));
      }
    `,
      );
  }
  function translucent(shader, close) {
    breeze(shader, close);
    const isLeaf = close ? 'true' : '(vMapUv.x > .25 || vMapUv.y > .5)';
    const grass = close ? '1.' : 'step(.5,vMapUv.y)*step(.25,vMapUv.x)';
    const lighting = THREE.ShaderChunk.lights_lambert_pars_fragment.replace(
      'vec3 irradiance = dotNL * directLight.color;',
      `
      if (${isLeaf}) {
        float back = saturate(-dot(geometryNormal,directLight.direction));
        float glow = pow(saturate(dot(-geometryViewDir, directLight.direction)), 6.);
        float leafLight = .17 + .69*dotNL + back*(.34 + .38*glow);
        dotNL = mix(leafLight,.34+.31*dotNL+.14*back+.21*glow,${grass});
      }
      vec3 irradiance = dotNL * directLight.color;`,
    );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>', lighting)
      .replace(
        '#include <normal_fragment_maps>',
        `
        #include <normal_fragment_maps>
        normal=normalize(normal+viewMatrix[1].xyz*(${grass})*.68);
      `,
      );
    if (!close) {
      // r160 会在不透明材质里强制输出 1，保留叶缘的覆盖率供 MSAA 使用。
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        'gl_FragColor = vec4(outgoingLight, smoothstep(.28, .55, diffuseColor.a));',
      );
    }
  }
  material.onBeforeCompile = (shader) => translucent(shader, false);
  blades.onBeforeCompile = (shader) => translucent(shader, true);
  depth.onBeforeCompile = (shader) => breeze(shader, false);
  bladeDepth.onBeforeCompile = (shader) => breeze(shader, true);
  return { material, depth, blades, bladeDepth };
}

// 在地形三角形上插值，并用局部坡度倾斜丛根。河床边缘与远郊尤其明显。
function placeOnSlope(plant, terrain) {
  const { x, z } = plant;
  const { widthSegments: nx, heightSegments: nz } = terrain.parameters;
  const p = terrain.attributes.position;
  // 岸边的网格比平原细，按实际顶点位置找所在列。
  let i = 0,
    end = nx;
  while (end - i > 1) {
    const mid = (i + end) >> 1;
    if (p.getX(mid) > x) end = mid;
    else i = mid;
  }
  const dx = p.getX(i + 1) - p.getX(i),
    dz = terrain.parameters.height / nz;
  const u = i + (x - p.getX(i)) / dx,
    v = (z - p.getZ(0)) / dz;
  const j = Math.max(0, Math.min(nz - 1, Math.floor(v)));
  const index = i + j * (nx + 1);
  const left = p.getY(index + nx + 1),
    right = p.getY(index + 1);
  const top = u - i + v - j < 1;
  const corner = p.getY(top ? index : index + nx + 2);
  const gx = top ? right - corner : corner - left;
  const gz = top ? left - corner : corner - right;
  plant.y = right + gx * (u - i - 1) + gz * (v - j) - 0.008;
  plant.slopeX = (gx / dx) * plant.c - (gz / dz) * plant.s;
  plant.slopeZ = (gx / dx) * plant.s + (gz / dz) * plant.c;
}

function plantWorld(terrain) {
  const cells = new Map();
  const totals = new Map();
  let seed = 121003;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const range = (lo, hi) => lo + (hi - lo) * rand();
  const sign = () => (rand() < 0.5 ? -1 : 1);

  function place(species, x, z, width, height = width, yaw = rand() * Math.PI * 2, ground = terrainY(x, z)) {
    const gx = Math.floor(x / CELL),
      gz = Math.floor(z / CELL);
    const key = gx * 64 + gz;
    if (!cells.has(key)) {
      const center = new THREE.Vector3((gx + 0.5) * CELL, 4, (gz + 0.5) * CELL);
      cells.set(key, { center, plants: [] });
    }
    const v = range(0.79, 1.11);
    const plant = {
      species,
      x,
      z,
      y: ground - 0.015,
      height,
      c: Math.cos(yaw) * width,
      s: Math.sin(yaw) * width,
      r: v * range(0.84, 1.11),
      g: v,
      b: v * range(0.79, 1.14),
    };
    // 取完本株的随机值再避让栈桥，保留其它地段的植被分布。
    if (onPier(x, z, 1.3)) return;
    if (
      species === 'Grass' ||
      species === 'Flowers' ||
      species === 'Wheat' ||
      species === 'Shrub' ||
      species === 'Rushes'
    ) {
      if (ground < 12 && terrain) placeOnSlope(plant, terrain);
      const shade = noise2(x * 0.24, z * 0.24);
      plant.r *= 0.61 + 0.42 * shade;
      plant.g *= 0.75 + 0.27 * shade;
      plant.b *= 0.82 + 0.31 * shade;
    }
    cells.get(key).plants.push(plant);
    totals.set(species, (totals.get(species) || 0) + 1);
  }

  const houses = colliders.slice();
  const occupied = (x, z, r) =>
    houses.some((b) => x >= b.x0 - r && x <= b.x1 + r && z >= b.z0 - r && z <= b.z1 + r);
  const dock = (x, z) => x > 365 && x < 396 && z > -41 && z < -9;
  const trunks = [];
  trunksAtGround.length = 0;
  const bole = { Willow: 0.48, Pollard: 0.54, Pine: 0.33, Elm: 0.37, Peach: 0.2 };
  function tree(name, x, z, sz, byWharf = false) {
    if (occupied(x, z, 1.38) || (!byWharf && dock(x, z))) return;
    if (trunks.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 21)) return;
    trunks.push({ x, z });
    const rad = (name === 'Willow' || name === 'Pollard' ? 0.41 : 0.26) * sz;
    if (!onPier(x, z, 1.3)) {
      addCollider(x - rad, x + rad, z - rad, z + rad);
      trunksAtGround.push({ x, z, radius: 2.46 * bole[name] * sz });
    }
    place(name, x, z, sz, sz * range(0.88, 1.14));
    for (let i = 0; i < 5; i++) {
      const a = rand() * Math.PI * 2,
        d = range(0.42, 1.71);
      place(
        i > 3 ? 'Flowers' : 'Grass',
        x + Math.cos(a) * d,
        z + Math.sin(a) * d,
        range(0.66, 1.1),
        range(0.14, 0.36),
      );
    }
  }

  // 原画的汴堤柳，码头纤道留空。
  tree('Willow', RIVER.bank0 - 6, 12, 1.35);
  tree('Willow', RIVER.bank1 + 7, -12, 1.31);
  tree('Willow', RIVER.bank1 + 5, 14, 1.18);
  for (const x of [RIVER.bank0 - 4, RIVER.bank1 + 4]) {
    for (let z = -205; z < 210; z += range(8, 14)) {
      if (Math.abs(z) < 17) continue;
      tree(Math.sin(z * 1.3) > 0.1 ? 'Pollard' : 'Willow', x + range(-2.5, 2.5), z, range(0.86, 1.49));
    }
  }

  // 郊野和坟茔旁的松、道旁柳、桃花林，按片而非均匀撒点。
  for (const [x, z] of [
    [116, 84],
    [130, 76],
    [204, -84],
  ])
    tree('Pine', x, z, 0.98);
  for (const [kind, x, z, s] of [
    ['Willow', 36, 9.8, 1.28],
    ['Peach', 46, -9, 0.99],
    ['Elm', 27, -9.7, 1.34],
    ['Peach', 62, 12, 1.33],
    ['Willow', 88, -9, 1.25],
    ['Elm', 284, 10.2, 1.39],
    ['Elm', 314, 11.4, 1.29],
    ['Willow', 357, 11.2, 1.16],
    ['Peach', 363, 17, 1.27],
    ['Elm', 313, -13, 1.27],
    ['Willow', 513, 11.4, 1.25],
    ['Elm', 533, -11, 1.22],
    ['Elm', 587, 11.5, 1.44],
    ['Willow', 599, -10.7, 1.28],
    ['Peach', 633, 12.5, 1.29],
  ])
    tree(kind, x, z, s);
  for (const side of [-1, 1]) {
    for (let x = -48; x < 300; x += range(12, 23)) {
      if (side > 0 && x > 86 && x < 103) continue; // 轿队
      tree(
        rand() < 0.68 ? (Math.cos(x) > 0 ? 'Pollard' : 'Willow') : 'Elm',
        x,
        side * range(9.3, 15.7),
        range(0.91, 1.41),
      );
    }
  }
  for (let i = 0; i < 108; i++) {
    const x = range(-55, 1027);
    const z = sign() * range(x < 320 ? 21 : 37, 203);
    if ((x > 361 && x < 506) || (x > 641 && x < 680)) continue;
    const kind = rand() < 0.18 ? 'Peach' : rand() < 0.43 ? 'Pine' : 'Elm';
    for (let k = 0; k < 6; k++) {
      tree(kind, x + range(-13, 13), z + range(-12, 12), range(0.83, 1.72));
    }
  }

  // 城内不挡店铺匾额和卦摊。
  for (const [x, z] of [
    [861, -15],
    [696, 9],
    [735, -9],
    [787, 9.3],
    [824, -11],
    [849, 10],
    [900, 10],
    [945, -10],
    [704, -30],
    [817, 29],
    [884, 29],
    [979, 9],
  ]) {
    tree(x === 861 || rand() < 0.45 ? 'Willow' : 'Elm', x, z, x === 861 ? 1.36 : range(0.92, 1.21));
  }

  // 麦垄用不同的株高、缺株与缓弯打散整齐的矩形边界。
  const fields = [
    [46, 25],
    [75, -41],
    [134, 17],
    [185, -23],
    [206, 23],
    [255, -53],
    [277, 17],
  ];
  for (const [x, z] of fields) {
    for (let i = 0; i < 25; i++)
      for (let j = 0; j < 15; j++) {
        const px = x + i * 0.86 + range(-0.13, 0.13),
          pz = z + j * 0.71 + 0.21 * Math.sin(i * 0.36) + range(-0.1, 0.1);
        const edge = Math.min(i, 24 - i, j, 14 - j);
        if ((edge === 0 && rand() < 0.27) || occupied(px, pz, 0.76)) continue;
        const growth = 0.78 + noise2(px * 0.24, pz * 0.43) * 0.37;
        place(
          'Wheat',
          px,
          pz,
          range(0.88, 1.15),
          range(0.48, 0.72) * growth * (edge === 0 ? 0.72 : 1),
          range(-0.68, 0.68),
        );
      }
  }
  // 与地面纹理共享生长区。潮湿路缘小草向土路逐渐变低，留出货场与纤道。
  function patch(x, z, dense) {
    if (x > RIVER.bank0 - 0.55 && x < RIVER.bank1 + 0.55) return;
    if (x > 368 && x < 396 && z > -40.2 && z < -23.8) return;
    const ramp = THREE.MathUtils.smoothstep;
    const apron = ramp(x, 360, 372) * (1 - ramp(x, 492, 504)) * (1 - ramp(Math.abs(z), 22, 36));
    const cover = meadowCoverage(x, z) * (1 - 0.82 * apron);
    if (cover < 0.06) return;
    const vitality = noise2(x * 0.29, z * 0.31) * 0.42 + noise2(x * 0.068, z * 0.071) * 0.58;
    if (rand() > cover * (dense ? 0.18 + vitality : 0.04 + 0.69 * vitality)) return;
    if (occupied(x, z, 0.53)) return;
    const edge = THREE.MathUtils.smoothstep(cover, 0.09, 0.96);
    const width = range(0.76, 1.27) * (0.61 + 0.39 * edge);
    const height = (0.14 + 0.29 * vitality) * range(0.68, 1.32) * (0.38 + 0.62 * edge);
    const flowers = noise2(x * 0.207 + 13, z * 0.18) > 0.58 && rand() < 0.45;
    place(flowers ? 'Flowers' : 'Grass', x, z, width, height);
    if (!dense && vitality > 0.58 && rand() < 0.14 && !occupied(x, z, 1.25)) {
      place('Shrub', x, z, range(0.56, 1.19), range(0.49, 1.06));
    }
  }
  for (const side of [-1, 1]) {
    for (let x = -43; x < 646; x += 0.81) {
      if (x > RIVER.bank0 && x < RIVER.bank1) continue;
      for (let z = 4; z < 30; z += 0.79) patch(x + range(-0.375, 0.375), side * (z + range(-0.37, 0.37)), true);
    }
    for (let x = -58; x < 1025; x += 2.7) {
      for (let z = 30; z < 182; z += 2.7) patch(x + range(-1.31, 1.31), side * (z + range(-1.31, 1.31)), false);
    }
    // 河堤成簇的芦草，避开栈板、桥面和泊货区。
    for (let z = -157; z < 158; z += range(0.33, 0.84)) {
      const x = side < 0 ? RIVER.bank0 - range(0.35, 2.4) : RIVER.bank1 + range(0.35, 2.4);
      if (Math.abs(z) < 10 || dock(x, z) || occupied(x, z, 0.8) || onPier(x, z, 1.7)) continue;
      if (noise2(x * 0.07, z * 0.17) > 0.38) place('Grass', x, z, range(0.76, 1.24), range(0.31, 0.69));
    }
  }
  // 夯土城墙上几丛低矮的榆木与荒草。
  for (const side of [-1, 1]) {
    for (let z = 22; z < 151; z += range(12, 20)) {
      const x = WALL.x + range(-2, 2);
      place('Elm', x, side * z, range(0.37, 0.61), range(0.27, 0.48), range(0, 6.28), WALL.height + 1.4);
      for (let i = 0; i < 5; i++) {
        place('Grass', x + range(-1, 1), side * z + range(-2, 2), 1, 0.62, range(0, 6.28), WALL.height + 1.4);
      }
    }
  }
  // 码头两摊之外的一株老柳，留下由桥头至栈板的通路。
  tree('Willow', 379, -17, 1.18, true);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.39996,
      r = range(0.65, 1.58);
    place(
      i % 5 === 0 ? 'Flowers' : 'Grass',
      379 + Math.cos(a) * r,
      -17 + Math.sin(a) * r,
      range(0.58, 1.07),
      range(0.19, 0.39),
    );
  }
  // 田边矮林和树丛下零散的野草，打散垄外整齐的田坎。
  for (let i = 0; i < 365; i++) {
    const x = range(-45, 355),
      z = sign() * range(14, 84);
    if (fields.some(([a, b]) => x > a - 1 && x < a + 23 && z > b - 1 && z < b + 12)) continue;
    if (occupied(x, z, 2.8) || noise2(x * 0.14, z * 0.17) < 0.47) continue;
    for (let j = 0; j < 7; j++) {
      const px = x + range(-1.65, 1.65),
        pz = z + range(-1.19, 1.19);
      if (j < 2) place('Shrub', px, pz, range(0.69, 1.57), range(0.55, 1.39));
      else place('Grass', px, pz, range(0.71, 1.49), range(0.33, 0.61));
    }
  }
  // 在实际渲染的岸坡上找浅水带。根部位于常水面下约 11 cm 到水面上 24 cm。
  // 栈桥、粮货码头和虹桥下保留通道，不沿整个水边均匀栽种。
  for (const side of [-1, 1]) {
    const bank = side < 0 ? RIVER.bank0 : RIVER.bank1;
    for (let z = -202; z < 202; z += range(0.45, 1.16)) {
      if (Math.abs(z) < 8.7 || onPier(bank - side * 3.5, z, 1.52)) continue;
      if (side < 0 && z > -40.8 && z < -23.2) continue;
      const moisture = noise2(z * 0.16, side * 8.3);
      if (moisture < 0.4) continue;
      const growth = 0.48 + 0.75 * noise2(z * 0.58, 2.17 * side);
      for (let j = 0; j < (moisture > 0.64 ? 4 : 2); j++) {
        const level = RIVER.waterY + range(-0.11, 0.24);
        const point = { z: z + range(-0.39, 0.39), c: 1, s: 0 };
        let dry = 0,
          deep = 8;
        for (let k = 0; k < 9; k++) {
          const dist = (dry + deep) * 0.5;
          point.x = bank - side * dist;
          if (terrain) placeOnSlope(point, terrain);
          else point.y = terrainY(point.x, point.z);
          if (point.y > level) dry = dist;
          else deep = dist;
        }
        place('Rushes', point.x, point.z, range(0.59, 1.19) * growth, range(0.38, 0.82) * growth);
      }
    }
  }
  // 从芦苇丛向上过渡至纤道。顺坡缓慢扩展的短草斑块之间露出湿土。
  for (const side of [-1, 1]) {
    const bank = side < 0 ? RIVER.bank0 : RIVER.bank1;
    for (let z = -192; z < 192; z += range(0.47, 0.84)) {
      if (Math.abs(z) < 10 || onPier(bank - side * 2, z, 2.32)) continue;
      if (side < 0 && z > -41.5 && z < -22.5) continue;
      const moisture = noise2(z * 0.16, side * 8.3);
      if (moisture < 0.36) continue;
      for (let j = 0; j < 6; j++) {
        const gap = range(-0.61, 3.92);
        const x = bank - side * gap,
          pz = z + range(-0.66, 0.66);
        if (terrainY(x, pz) < -0.9 || noise2(gap * 0.54, pz * 0.51) < 0.7 - moisture * 0.53) continue;
        const size = range(0.44, 1.12) * (0.74 + 0.58 * moisture);
        place(rand() < 0.09 ? 'Flowers' : 'Grass', x, pz, size, size * range(0.14, 0.34));
      }
    }
  }
  return { cells: [...cells.values()], totals };
}

// 仅压缩可见网格中需要绘制的实例。每种模型每个 LOD 最多一次提交。
export async function buildVegetation(scene) {
  const [library, map] = await Promise.all([
    loadLibrary('botany'),
    new THREE.TextureLoader().loadAsync(new URL('../assets/botany.webp', import.meta.url).href),
  ]);
  const compact = window.matchMedia('(pointer: coarse)').matches;
  const reach = { value: 0 };
  let near, far;
  const { cells, totals } = plantWorld(scene.getObjectByName('ground')?.geometry);
  const detail = { value: 0 },
    eyeUniform = { value: new THREE.Vector3() };
  const { material, depth, blades, bladeDepth } = makeFoliage(map, reach, detail, eyeUniform);
  const group = new THREE.Group();
  group.name = 'vegetation';
  scene.add(group);
  const buckets = new Map();
  function batch(key, n, cast) {
    const close = key.endsWith('Close') || key === 'Rushes';
    const mesh = new THREE.InstancedMesh(library.get(key), close ? blades : material, n);
    mesh.name = key;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = cast;
    mesh.customDepthMaterial = close ? bladeDepth : depth;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    group.add(mesh);
    buckets.set(key, mesh);
  }
  for (const [species, n] of totals) {
    const isTree = library.has(species + 'Far');
    batch(species, n, isTree || species === 'Shrub' || species === 'Rushes');
    if (isTree) batch(species + 'Far', n, false);
    // 近景只占最多 26 米见方，按路缘与麦田最密处留出余量。
    if (library.has(species + 'Close')) batch(species + 'Close', Math.min(n, 2048), true);
  }
  for (const cell of cells)
    for (const p of cell.plants) {
      p.near = buckets.get(p.species);
      p.far = buckets.get(p.species + 'Far');
      p.blades = buckets.get(p.species + 'Close');
    }
  const clip = new THREE.Frustum();
  const bounds = new THREE.Sphere();
  const patch = new THREE.Sphere();
  const matrix = new THREE.Matrix4();
  const previous = new THREE.Vector3(Infinity, 0, 0);
  const facing = new THREE.Quaternion();
  let aspect = 0;
  function quality(level) {
    near = [36, 57, 76][level];
    far = [202, 243, 268][level];
    reach.value = [29, 43, 56][level];
    detail.value = [6.75, 9.3, 13][level];
    for (const key of ['GrassClose', 'FlowersClose', 'WheatClose']) {
      buckets.get(key).castShadow = level > 0;
    }
    for (const cell of cells)
      for (const p of cell.plants) {
        const shrub = p.species === 'Shrub';
        p.rangeSq = (p.far ? far : shrub ? reach.value * 1.44 : reach.value) ** 2;
        if (level === 0 && p.species === 'Grass' && p.c < -0.25) p.rangeSq = 0;
      }
    buckets.get('Shrub').castShadow = level > 0;
    buckets.get('Rushes').castShadow = level > 0;
    previous.set(Infinity, 0, 0);
  }
  quality(compact ? 0 : 1);
  function emit(mesh, plant) {
    const i = mesh.count++;
    mesh.setMatrixAt(i, matrix);
    mesh.instanceColor.setXYZ(i, plant.r, plant.g, plant.b);
  }
  function update(camera) {
    const eye = eyeUniform.value.copy(camera.position);
    if (
      eye.distanceToSquared(previous) < 0.64 &&
      facing.angleTo(camera.quaternion) < 0.05 &&
      aspect === camera.aspect
    )
      return;
    previous.copy(eye);
    facing.copy(camera.quaternion);
    aspect = camera.aspect;
    camera.updateMatrixWorld();
    clip.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const mesh of buckets.values()) mesh.count = 0;
    for (const cell of cells) {
      const dc = cell.center.distanceToSquared(eye);
      if (dc > (far + 18) ** 2) continue;
      // 近处加宽边界以保留画面外树木投下的阴影。
      bounds.set(cell.center, dc < 8100 ? 39 : 31);
      if (!clip.intersectsSphere(bounds)) continue;
      for (const p of cell.plants) {
        const d = (eye.x - p.x) ** 2 + (eye.y - p.y) ** 2 + (eye.z - p.z) ** 2;
        if (d > p.rangeSq) continue;
        // 树干保留画外投影，草叶仅需留一小圈来容纳风摆和两次刷新之间的转身。
        if (p.blades) {
          patch.center.set(p.x, p.y + 0.26, p.z);
          patch.radius = 2.15 + 0.055 * Math.sqrt(d);
          if (!clip.intersectsSphere(patch)) continue;
        }
        const mesh = p.far && d > near * near ? p.far : p.near;
        matrix.set(
          p.c,
          0,
          p.s,
          p.x,
          p.slopeX || 0,
          p.height,
          p.slopeZ || 0,
          p.y,
          -p.s,
          0,
          p.c,
          p.z,
          0,
          0,
          0,
          1,
        );
        emit(mesh, p);
        if (p.blades && d < detail.value ** 2) emit(p.blades, p);
      }
    }
    for (const mesh of buckets.values()) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, mesh.count * attr.itemSize);
        attr.needsUpdate = true;
      }
    }
  }
  return { update, quality, totals };
}

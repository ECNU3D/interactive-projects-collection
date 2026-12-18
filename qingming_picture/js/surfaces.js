import * as THREE from 'three';
import { Water } from '../lib/Water.js';
import { createCurrent } from './current.js';
import { texture, uniforms } from './materials.js';
import { solar } from './daylight.js';
import { WORLD, RIVER } from './layout.js';

// Shared by the ground shader and the individual plants, in world metres.
export function meadowCoverage(x, z) {
  const ramp = THREE.MathUtils.smoothstep;
  const edge = Math.sin(x * 0.22 + Math.sin(x * 0.69)) * 0.72 + Math.sin(x * 0.044) * 1.2;
  const town = ramp(x + edge, 649, 658);
  const bank = ramp(x, 301, 353) * (1 - ramp(x, 487, 545));
  const border = 6.1 + 5.6 * town + edge + 2 * bank;
  const side = Math.abs(z);
  const dock = ramp(x, 370, 383) * (1 - ramp(x, 486, 498)) * (1 - ramp(side, 33, 48));
  return ramp(side, border - 1.7, border + 1.2) * (1 - town * (1 - ramp(side, 27, 49))) * (1 - dock);
}

// Blend both albedo and normals across the changing width of the road.
// Uneven verges, dark cart ruts and different texture scales break up repetitions.
export function pathMaterial() {
  const mat = new THREE.MeshStandardMaterial({
    map: texture('stony_dirt_path_Diffuse.webp'),
    normalMap: texture('stony_dirt_path_nor_gl.webp', true),
    normalScale: new THREE.Vector2(0.86, 0.86),
    roughness: 0.91,
  });
  const maps = {
    stone: texture('stone_floor_Diffuse.webp'),
    stoneN: texture('stone_floor_nor_gl.webp', true),
    meadow: texture('sparse_grass_Diffuse.webp'),
    meadowN: texture('sparse_grass_nor_gl.webp', true),
  };
  mat.onBeforeCompile = (s) => {
    for (const [k, v] of Object.entries(maps)) s.uniforms[k] = { value: v };
    s.fragmentShader =
      `uniform sampler2D stone, stoneN, meadow, meadowN;
    ` +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      vec2 p=vMapUv;
      vec2 u=p*.305, v=p*.455, w=p*.215;
      float side=abs(p.y);
      float edge=sin(p.x*.22+sin(p.x*.69))*.72+sin(p.x*.044)*1.2;
      float town=smoothstep(649.,658.,p.x+edge);
      float bank=smoothstep(301.,353.,p.x)*(1.-smoothstep(487.,545.,p.x));
      float border=mix(6.1,11.7,town)+edge+bank*2.;
      vec3 dirt=texture2D(map,u).rgb;
      float mask=(dirt.g-.15)*3.;
      float grass=smoothstep(border-1.7,border+1.2,side+mask);
      grass*=mix(1.,smoothstep(27.,49.,side),town);
      grass*=1.-smoothstep(370.,383.,p.x)*(1.-smoothstep(486.,498.,p.x))*(1.-smoothstep(33.,48.,side));
      float paved=town*(1.-smoothstep(11.2,14.5,side+mask*.58));
      float rut=abs(abs(side-2.5+.3*sin(p.x*.13))-.86);
      float wear=(1.-smoothstep(.02,.16,rut+mask*.075))*(1.-town);
      vec3 lane=mix(dirt*vec3(1.34,1.17,1.03),texture2D(stone,v).rgb*1.13,paved);
      lane*=1.-.22*wear;
      // Overlap two different scales and bearings to hide the repeating field tiles.
      vec2 crossUv=mat2(.8,.6,-.6,.8)*w*.562+vec2(.413,.79);
      float patchiness=smoothstep(.04,.245,texture2D(map,p*.037).g);
      float undergrowth=texture2D(meadow,p*.071).g;
      vec3 base=mix(texture2D(meadow,w).rgb,texture2D(meadow,crossUv).rgb,.16+.46*patchiness);
      vec3 field=base*vec3(1.44,1.82,1.05)+vec3(.019,.032,.006);
      field*=mix(vec3(1.2,1.,.75),vec3(.78,1.1,.81),smoothstep(.042,.136,undergrowth));
      float tuft=smoothstep(.045,.18,undergrowth)*(.36+.64*patchiness);
      grass=mix(grass,smoothstep(.05,.95,grass+.57*(tuft-.37)),.58);
      vec3 earth=mix(lane,field,grass)*(.96+patchiness*.24);
      // A band of darker wet soil follows the sloping waterline.
      float wet=1.-smoothstep(44.6,47.6,abs(p.x-436.)+(dirt.r-.21)*2.);
      diffuseColor.rgb*=mix(earth,earth*vec3(.44,.56,.57),wet);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      vec3 mapN=mix(texture2D(normalMap,u).xyz,texture2D(stoneN,v).xyz,paved);
      vec3 meadowNormal=texture2D(meadowN,w).xyz;
      vec3 crossing=texture2D(meadowN,crossUv).xyz;
      crossing.xy=mat2(.8,-.6,.6,.8)*(crossing.xy-.5)+.5;
      mapN=mix(mapN,mix(meadowNormal,crossing,.16+.46*patchiness),grass)*2.-1.;
      mapN.xy*=normalScale;
      normal=normalize(tbn*mapN);
    `,
        );
  };
  return mat;
}

export function bianRiver(scene, terrainY) {
  const width = RIVER.bank1 - RIVER.bank0,
    length = WORLD.z1 - WORLD.z0 + 410;
  const geo = new THREE.PlaneGeometry(width, length, 128, 825);
  const pos = geo.attributes.position,
    depth = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const row = Math.floor(i / 129);
    const z = row < 78 ? 435 - row * 2.5 : row <= 747 ? 240 - ((row - 78) * 480) / 669 : -240 - (row - 747) * 2.5;
    pos.setY(i, z);
    depth[i] = RIVER.waterY - terrainY(436 + pos.getX(i), -z);
  }
  geo.setAttribute('bankDepth', new THREE.BufferAttribute(depth, 1));
  // Keep one vertex buffer. On smaller screens draw a coarser grid over the
  // identical banks, and still sample the wake normals at full pixel density.
  const fineGrid = geo.index;
  function indices(step) {
    const data = [];
    for (let row = 0; row < 825; row += step) {
      const next = Math.min(825, row + step);
      for (let col = 0; col < 128; col += step) {
        const end = Math.min(128, col + step);
        const a = row * 129 + col,
          b = next * 129 + col,
          c = next * 129 + end,
          d = row * 129 + end;
        data.push(a, b, d, b, c, d);
      }
    }
    return new THREE.Uint32BufferAttribute(data, 1);
  }
  const grids = [indices(3), indices(2), fineGrid];
  const water = new Water(geo, {
    textureWidth: 768,
    textureHeight: 512,
    distortionScale: 1.72,
    refreshMs: 66,
    waterNormals: texture('ripples-n.jpg', true),
    bedSampler: texture('stony_dirt_path_Diffuse.webp'),
    sunDirection: solar,
    waterColor: 0x526957,
    sunColor: 0xffe6bc,
    fog: true,
  });
  water.material.uniforms.time = uniforms.uTime;
  water.userData.current = createCurrent(water);
  const setReflectionQuality = water.setQuality;
  water.setQuality = (level) => {
    geo.setIndex(grids[level]);
    setReflectionQuality(level);
    water.userData.current.setQuality(level);
  };
  water.material.uniforms.size.value = 1.45;
  water.name = 'water';
  water.rotation.x = -Math.PI / 2;
  water.receiveShadow = true;
  water.position.set((RIVER.bank1 + RIVER.bank0) / 2, RIVER.waterY, 0);
  scene.add(water);
  return water;
}

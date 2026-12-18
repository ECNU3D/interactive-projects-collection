import * as THREE from 'three';
import { twinCarp } from './twinCarp.js';
import { shopBays } from './buildings.js';
import { PIERS, RIVER, bridgeY } from './layout.js';

// 虹桥灯约。灯罩、支架、光晕分别合批。任务面板不参与三维场景的绘制。
const sides = [-1, 1];
const tau = Math.PI * 2;
const { smoothstep, lerp } = THREE.MathUtils;

function fixtures() {
  const lights = [],
    timbers = [];
  function rod(step, a, b, width) {
    const start = new THREE.Vector3(...a),
      end = new THREE.Vector3(...b);
    const axis = end.clone().sub(start);
    const rot = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.clone().normalize());
    const scale = new THREE.Vector3(width, axis.length() + 0.009, width);
    timbers.push({ step, matrix: new THREE.Matrix4().compose(start.lerp(end, 0.5), rot, scale) });
  }
  // Suspend from real beams or a projecting bracket. No poles in pedestrian lanes.
  function lamp(step, x, y, z, size, shade = 0) {
    lights.push({ step, x, y: y - 0.61 * size, z, size, shade });
  }
  function bracket(step, x, y, z, height, dx, dz, size, shade) {
    const tip = y + height;
    if (height > 0.01) rod(step, [x, y, z], [x, tip + 0.12, z], 0.057);
    rod(step, [x, y + height, z], [x + dx * 1.13, tip, z + dz * 1.13], 0.043);
    rod(step, [x, tip - 0.39, z], [x + dx * 0.6, tip, z + dz * 0.6], 0.032);
    lamp(step, x + dx, tip, z + dz, size, shade);
  }
  // Strings on eaves, signs and the open arch of the city gate.
  function festoon(step, a, b, sag, count, size) {
    const at = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 4 * t * (1 - t) * sag, lerp(a[2], b[2], t)];
    const segments = (count + 1) * 2;
    for (let i = 0; i < segments; i++) rod(step, at(i / segments), at((i + 1) / segments), 0.018);
    for (let i = 1; i <= count; i++)
      lamp(step, ...at(i / (count + 1)), size * (i % 2 ? 0.88 : 1), i % 3 === 1 ? 0.15 : 0.85);
  }

  // The wharf and the nine following stops acquire their own visible work in stages.
  festoon(1, [372, 5.24, -13.03], [381.81, 4.56, -10.5], 0.59, 5, 0.77);
  rod(1, [381.81, 3.05, -10.5], [381.81, 4.56, -10.5], 0.042);
  festoon(3, [501.5, 3.59, -12.64], [510.5, 3.59, -12.64], 0.46, 5, 0.78);
  festoon(4, [761.5, 4.11, -12.35], [774.5, 4.11, -12.35], 0.64, 7, 0.86);
  festoon(5, [774.5, 6.38, -12.33], [789.18, 3.4, -13.44], 0.72, 7, 0.88);
  festoon(6, [808.8, 3.24, 12.96], [819.16, 3.24, 12.96], 0.35, 6, 0.76);
  festoon(7, [835, 3.38, -14.96], [842.92, 3.38, -14.96], 0.34, 5, 0.79);
  festoon(8, [918.4, 4.2, -13.21], [929.6, 4.2, -13.21], 0.59, 7, 0.82);
  festoon(9, [653.28, 9.53, -7.21], [653.28, 9.53, 7.21], 1.17, 9, 1.14);
  festoon(10, [370, 4.08, 8], [384, 4.06, 16], 0.77, 7, 0.82);
  for (const [x, z] of [
    [370, 8],
    [384, 16],
  ])
    rod(10, [x, 2.25, z], [x, 4.1, z], 0.055);

  // The 4 m spacing matches the actual timber posts. The lower lights hang
  // beyond the handrail. Keep the centre of the arch unobstructed.
  for (const side of sides) {
    for (let j = -11; j <= 11; j++) {
      const x = 436 + j * 4,
        n = Math.abs(j);
      const step = n <= 1 ? 2 : n <= 4 ? 4 : n <= 7 ? 7 : n <= 9 ? 9 : 10; // Extend in pairs after each act.
      const high = n === 1 || n === 4 || n === 7 || n === 9;
      bracket(
        step,
        x,
        bridgeY(x) + (high ? 1.25 : 1.07),
        side * 5.81,
        high ? 2.38 : 0,
        0,
        side * (high ? 0.88 : 1.02),
        high ? 1.46 : 1.01,
        high ? 0.28 : 0.92,
      );
    }
  }
  for (const [i, bank] of PIERS.entries()) {
    const dir = i ? -1 : 1;
    for (const z of bank.zs)
      for (const side of sides) {
        const step = i === 0 && z === -15 ? 1 : Math.abs(z) < 29 ? 4 : Math.abs(z) < 65 ? 7 : 10;
        bracket(
          step,
          bank.x + dir * 3.48,
          0.82,
          z + side * 4.84,
          side === 1 ? 3.13 : 2.39,
          dir * 0.78,
          0,
          side === 1 ? 1.35 : 1.12,
          i ? 0.12 : 0.56,
        );
      }
  }
  const byStep = (a, b) => a.step - b.step;
  return { lights: lights.sort(byStep), timbers: timbers.sort(byStep) };
}

// Six-petalled lotus cups are lower and much smaller than the hanging lamps.
function form(floating) {
  const ring = floating
    ? [
        [0.1, -0.085],
        [0.195, -0.028],
        [0.252, 0.01],
        [0.28, 0.078],
        [0.16, 0.063],
        [0.099, 0.048],
        [0.061, 0.1],
        [0.042, 0.15],
        [0.028, 0.18],
        [0.01, 0.222],
        [0.002, 0.233],
      ]
    : [
        [0.055, -0.691],
        [0.024, -0.513],
        [0.048, -0.5],
        [0.046, -0.46],
        [0.024, -0.432],
        [0.136, -0.431],
        [0.148, -0.398],
        [0.147, -0.382],
        [0.203, -0.358],
        [0.259, -0.309],
        [0.302, -0.228],
        [0.322, -0.106],
        [0.329, 0],
        [0.322, 0.106],
        [0.302, 0.228],
        [0.259, 0.309],
        [0.203, 0.358],
        [0.147, 0.382],
        [0.148, 0.421],
        [0.112, 0.435],
        [0.013, 0.438],
        [0.012, 0.61],
      ];
  const g = new THREE.LatheGeometry(
    ring.map((pair) => new THREE.Vector2(...pair)),
    floating ? 24 : 16,
  );
  if (floating) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        dist = Math.hypot(x, z);
      const petal = Math.cos(6 * Math.atan2(x, z)) * smoothstep(dist, 0.126, 0.27);
      p.setXYZ(i, x * (1 + 0.08 * petal), p.getY(i) + 0.055 * petal, z * (1 + 0.08 * petal));
    }
  }
  return g;
}

function lamps(entries, floating, uniforms) {
  const geo = form(floating);
  geo.setAttribute(
    'shade',
    new THREE.InstancedBufferAttribute(
      Float32Array.from(entries, (item) => item.shade),
      1,
    ),
  );
  const mat = new THREE.ShaderMaterial({
    uniforms,
    defines: floating ? { LOTUS: 1 } : {},
    vertexShader: `
      attribute float shade;
      uniform float clock;
      varying vec2 letter;
      varying vec3 local;
      varying float dist, tint, exposure;
      void main(){
        vec3 centre=instanceMatrix[3].xyz;
        float t=clock*1.9+centre.x*1.03+centre.z*.34;
        vec3 p=position;
        #ifdef LOTUS
          p.y+=.026*sin(t)+.088*sin(t*.79)*p.x;
          p.z+=.19*cos(t*.36);
        #else
          p.x+=(.61-p.y)*.038*sin(t*.81);
          p.z+=(.61-p.y)*.024*cos(t);
        #endif
        vec4 view=modelViewMatrix*instanceMatrix*vec4(p,1.);
        dist=-view.z;
        tint=shade;
        exposure=1.+.041*sin(t*1.54)+.022*sin(t*3.68);
        local=position;
        letter=uv;
        gl_Position=projectionMatrix*view;
      }
    `,
    fragmentShader: `
      varying vec2 letter;
      varying vec3 local;
      varying float dist, tint, exposure;
      uniform vec3 air;
      uniform float warmth;
      uniform vec2 mist;
      void main(){
        vec3 color;
        #ifdef LOTUS
          color=mix(vec3(1.47,.174,.031),vec3(2.7,.77,.105),tint);
          color=mix(vec3(.127,.031,.01),color,smoothstep(-.031,.064,local.y));
          if (length(local.xz)<.077) color=vec3(6.,3.63,.95);
        #else
          float h=abs(local.y);
          float angle=letter.x*6.283185; // Match the seams of the bamboo ribs.
          float ribs=1.-smoothstep(.018,.058+fwidth(letter.x)*3.,abs(fract(letter.x*16.+.5)-.5));
          float finer=1.-smoothstep(.012,.056,fwidth(letter.x));
          float thread=.959+.041*sin(local.y*332.)*finer;
          float flame=1.-smoothstep(.03,.444,h);
          color=mix(vec3(1.62,.15,.016),vec3(1.87,.47,.043),tint);
          color*=.56+1.39*flame;
          color.g+=.28*tint*flame*flame;
          color*=thread*(1.-.56*ribs*finer);
          float edge=abs(h-.312);
          if (edge<.015||abs(h-.269)<.005) color=mix(vec3(1.33,.594,.079),color,.14);
          if (h>.381) {
            color=vec3(.064,.019,.011);
            if (h>.433 && local.y<0.) color=vec3(.49,.041,.006)*(.74+.26*cos(24.*angle));
            if (abs(h-.405)<.008||abs(h-.488)<.015&&local.y<0.) color=vec3(.94,.37,.042);
          }
        #endif
        color*=exposure*warmth;
        gl_FragColor=vec4(mix(color,air,smoothstep(mist.x,mist.y,dist)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, entries.length);
  const matrix = new THREE.Matrix4();
  entries.forEach(({ x, y, z, size }, i) =>
    mesh.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(x, y, z)),
  );
  mesh.computeBoundingSphere();
  mesh.name = floating ? '莲灯' : '花灯';
  return mesh;
}

// One billboard batch for each effect. The same world positions are rendered
// in the reflection pass, with the river shader displacing them at the ripples.
function motes(entries, kind, uniforms) {
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
  const coords = new Float32Array(entries.length * 4);
  entries.forEach(({ x, y, z, size }, i) => coords.set([x, y, z, size], i * 4));
  g.setAttribute('lamp', new THREE.InstancedBufferAttribute(coords, 4));
  g.instanceCount = entries.length;
  const mat = new THREE.ShaderMaterial({
    uniforms,
    defines: { [kind]: 1 },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 lamp;
      uniform float clock;
      varying vec2 st;
      varying float amount;
      void main(){
        vec3 p=lamp.xyz;
        float t=clock*1.9+p.x*1.03+p.z*.34;
        float size=lamp.w;
        amount=1.+.068*sin(t*1.97);
        st=position.xy*2.;
        #ifdef MOTE
          p+=vec3(.73*sin(t*.6),.33*cos(t*.89),.73*cos(t*.57));
          amount=pow(.5+.5*sin(t*.82),2.);
        #endif
        #ifdef CANDLE
          p.z+=.19*cos(t*.36)*size;
          p.y+=.14*size;
          size*=1.48;
        #endif
        #ifdef PAPER
          size*=3.66;
        #endif
        vec4 view=modelViewMatrix*vec4(p,1.);
        vec2 offset=position.xy*size;
        view.xy+=offset;
        amount*=1.-smoothstep(38.,132.,-view.z);
        gl_Position=projectionMatrix*view;
      }
    `,
    fragmentShader: `
      varying vec2 st;
      varying float amount;
      uniform float glow;
      void main(){
        float r=dot(st,st);
        vec3 tint=vec3(1.,.32,.065);
        float alpha=.54*exp(-r*10.)+.052*exp(-r*3.8);
        #ifdef CANDLE
          tint=vec3(1.,.53,.09);
          alpha=.92*exp(-r*15.)+.117*exp(-r*4.);
        #endif
        #ifdef MOTE
          tint=vec3(1.,.89,.24);
          alpha=exp(-r*127.)+.39*exp(-r*7.);
        #endif
        gl_FragColor=vec4(tint,min(1.,alpha*amount*glow));
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return mesh;
}

function festival(compact) {
  let seed = 0xf45e;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const cups = [],
    insects = [];
  // Several broken currents of lights. Leave the habitual routes of all three
  // moving boats clear, including the skiff's bend under the west arch.
  for (const [x, z] of [
    [406, 27],
    [406, -15],
    [407, -64],
    [430.4, -29],
    [430.4, 64],
    [435, 46],
    [436, -57],
    [458, -10],
    [464, 51],
    [464, -58],
  ]) {
    for (let j = 0; j < (compact ? 11 : 22); j++) {
      const pz = z + (random() - 0.5) * 30;
      const px = x + (random() - 0.5) * 4.25 + 1.25 * Math.sin(pz * 0.31);
      if (px < 404.5 || (px > 408.5 && px < 427.6) || (px > 432 && px < 441 && pz < 36 && pz > -26)) continue;
      if (cups.some((p) => (p.x - px) ** 2 + (p.z - pz) ** 2 < 1.16)) continue;
      cups.push({ x: px, y: RIVER.waterY + 0.056, z: pz, size: 0.84 + 0.56 * random(), shade: random() });
    }
  }
  for (let i = 0; i < (compact ? 92 : 239); i++) {
    const along = random() - 0.5;
    const banks = i % 3 !== 0;
    const x = banks ? (i % 2 === 0 ? 394 : 475) + along * 12 : 398 + 77 * random();
    const z = banks ? 154 * (random() - 0.5) : (i % 2 ? -1 : 1) * (7 + random() * 6);
    const y = banks ? 0.65 + random() * 2.85 : bridgeY(x) - 0.64 + random() * 3.86;
    insects.push({ x, y, z, size: 0.16 + random() * 0.26 });
  }
  return { cups, insects };
}

// Bake diffuse spill from all the fixed lanterns into one 216 KiB channel.
// This also lights the far side of the bridge in the river's mirror pass.
function spillField(scene, world, night) {
  const width = 768,
    height = 288;
  const data = new Uint8Array(width * height);
  const map = new THREE.DataTexture(data, width, height, THREE.RedFormat);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const surfaces = new Set([world.ground.material]);
  scene.getObjectByName('Bianjing')?.children.forEach((m) => surfaces.add(m.material));
  for (const surface of surfaces) {
    const original = surface.onBeforeCompile;
    const key = surface.customProgramCacheKey();
    surface.customProgramCacheKey = () => key + '-lantern-spill';
    surface.onBeforeCompile = function (shader, renderer) {
      original.call(this, shader, renderer);
      shader.uniforms.paperSpill = { value: map };
      shader.uniforms.nightfall = night;
      shader.vertexShader =
        'varying vec3 courtPoint;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          [
            '#include <project_vertex>',
            '#ifdef USE_INSTANCING',
            'courtPoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;',
            '#else',
            'courtPoint=(modelMatrix*vec4(transformed,1.)).xyz;',
            '#endif',
            '',
          ].join('\n'),
        );
      shader.fragmentShader =
        'varying vec3 courtPoint;\nuniform sampler2D paperSpill;\nuniform float nightfall;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          [
            'if(nightfall>.5){',
            '  vec2 at=(courtPoint.xz-vec2(256.,-144.))/vec2(768.,288.);',
            '  float spill=texture2D(paperSpill,at).r;',
            '  float dx=(courtPoint.x-436.)/48.;',
            '  float deck=8.2*pow(max(0.,1.-dx*dx),1.25);',
            '  float cover=1.-smoothstep(1.,7.,abs(courtPoint.y-2.28-deck));',
            '  cover*=mix(.22,.82,smoothstep(-1.37,.21,courtPoint.y-deck));',
            '  outgoingLight+=diffuseColor.rgb*vec3(1.18,.511,.164)*cover*spill;',
            '}',
            '#include <opaque_fragment>',
          ].join('\n'),
        );
    };
    surface.needsUpdate = true;
  }
  function source(x, z, power) {
    const u = x - 256.5,
      v = z + 143.5;
    for (let j = Math.max(1, Math.ceil(v - 9)); j <= Math.min(height - 2, v + 9); j++) {
      for (let i = Math.max(1, Math.ceil(u - 9)); i <= Math.min(width - 2, u + 9); i++) {
        const d = (i - u) ** 2 + (j - v) ** 2;
        const k = j * width + i;
        data[k] = Math.min(255, data[k] + Math.round(power * 230 * Math.exp(-d * 0.064)));
      }
    }
  }
  return function paint(lights, count) {
    data.fill(0);
    for (const shop of shopBays) {
      const facing = shop.yaw;
      for (const side of sides) {
        const across = shop.width * 0.395 * side;
        const forward = shop.depth * 0.57;
        source(
          shop.x + across * Math.cos(facing) + forward * Math.sin(facing),
          shop.z - across * Math.sin(facing) + forward * Math.cos(facing),
          0.53,
        );
      }
    }
    for (let i = 0; i < count; i++) {
      const light = lights[i];
      source(light.x, light.z, 0.55 * light.size);
    }
    map.needsUpdate = true;
  };
}

function nightWater(water, night) {
  // Keep the original wake, depth, foam and mirror projection. Dim the bed
  // and give the brightest warm parts of the 8-bit mirror back their glow.
  const mat = water.material;
  mat.uniforms.nightfall = night;
  mat.fragmentShader =
    'uniform float nightfall;\n' +
    mat.fragmentShader
      .replace(
        'vec3 water=mix(body*shadow,reflection,fresnel)+sunColor*light*shadow;',
        `
      vec3 keyColor=sunColor;
      if(nightfall>.5){
        keyColor=vec3(.127,.204,.32);
        body=body*vec3(.067,.159,.286)+vec3(.001,.008,.022);
        fresnel=.235+.748*pow(1.-theta,3.45);
        float amber=smoothstep(.052,.54,reflection.r-reflection.b);
        reflection+=vec3(.91,.31,.033)*amber;
      }
      vec3 water=mix(body*shadow,reflection,fresnel)+keyColor*light*shadow;
    `,
      )
      .replace(
        'vec3 outgoingLight=mix(water,cap,',
        'vec3 outgoingLight=mix(water,cap*mix(vec3(1.),vec3(.18,.30,.49),nightfall),',
      );
  mat.needsUpdate = true;
}

export function createLanterns(scene, world) {
  const compact = matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4;
  const group = new THREE.Group();
  group.name = '虹桥灯约';
  const uniforms = {
    clock: { value: 0 },
    warmth: { value: 1 },
    glow: { value: 1 },
    air: { value: scene.fog.color },
    mist: { value: new THREE.Vector2(scene.fog.near, scene.fog.far) },
  };
  const nightfall = { value: 0 };
  nightWater(world.water, nightfall);

  const illuminateStreets = spillField(scene, world, nightfall);
  const { lights, timbers } = fixtures();
  const posts = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(1, 1, 1, 6),
    new THREE.MeshLambertMaterial({ color: 0x6b4531 }),
    timbers.length,
  );
  timbers.forEach(({ matrix }, i) => posts.setMatrixAt(i, matrix));
  posts.computeBoundingSphere();
  const paper = lamps(lights, false, uniforms);
  const halos = motes(lights, 'PAPER', uniforms);

  const { cups, insects } = festival(compact);
  const lotus = lamps(cups, true, uniforms);
  const sparks = motes(cups, 'CANDLE', uniforms);
  const fireflies = motes(insects, 'MOTE', uniforms);
  group.add(posts, paper, halos, lotus, sparks, fireflies);
  scene.add(group);
  const old = scene.getObjectByName('Bianjing')?.getObjectByName('Lantern');
  const day = old?.material;
  const lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 2.16, 1.66), vertexColors: true });
  // All hulls share this finish. A trace of light reflected by the river
  // keeps the stern readable even in the non-HDR pass on a small screen.
  const hull = world.boats.sampan.g.getObjectByName('Sampan')?.material;
  const dry = hull?.emissive.clone();
  const bounce = new THREE.Color(0.0055, 0.009, 0.014);

  // A fixed, small pool of nearby lights illuminates faces and timber without
  // allocating a light (or shadow map) per lantern. Keep daylight shaders intact.
  const pool = Array.from({ length: compact ? 1 : 2 }, () => {
    const light = new THREE.PointLight(0xffae5c, 0, 9, 2);
    light.visible = false;
    scene.add(light);
    return light;
  });
  let previous = -1,
    carps;
  const fishLight = { x: 375.06, y: 1.38, z: -8.25, size: 0.32 };
  const deckLight = new THREE.Vector3();
  function illuminate(light, source, d, dt) {
    const old = light.userData.mount;
    const changing = source !== old;
    const target = !source || changing ? 0 : 11 * source.size * (1 - smoothstep(d, 76, 196));
    light.intensity = THREE.MathUtils.damp(light.intensity, target, 16, dt);
    if (changing && light.intensity < 0.24) light.userData.mount = source;
    if (source && light.userData.mount === source) light.position.copy(source);
  }
  function update(dt, camera, { step = 0, night = false, finished = false, running = false, aboard = false }) {
    uniforms.clock.value += dt;
    uniforms.warmth.value = night ? 1.18 : step >= 7 ? 0.84 : 0.58;
    uniforms.glow.value = night ? 1 : step >= 7 ? 0.44 : 0.08;
    nightfall.value = night ? 1 : 0;
    if (old) old.material = night ? lit : day;
    if (hull) hull.emissive.copy(night ? bounce : dry);
    if (previous !== step) {
      previous = step;
      let count = 0,
        rods = 0;
      while (count < lights.length && lights[count].step <= step) count++;
      while (rods < timbers.length && timbers[rods].step <= step) rods++;
      paper.count = halos.geometry.instanceCount = count;
      posts.count = rods;
      illuminateStreets(lights, count);
      paper.visible = posts.visible = halos.visible = count > 0;
    }
    const p = camera.position;
    const together = finished && Math.abs(p.x - 375) < 32 && Math.abs(p.z + 8) < 30;
    if (together && !carps) carps = twinCarp(scene);
    if (carps) {
      carps.stand.visible = together;
      if (together) carps.update(uniforms.clock.value);
    }
    const celebrate = night && finished && !running && Math.abs(p.x - 436) < 182;
    lotus.visible = sparks.visible = fireflies.visible = celebrate;
    group.visible = (paper.visible || celebrate) && p.x > 150;
    for (const light of pool) light.visible = night;
    if (!night) return;
    const a = pool[0],
      b = pool[1];
    let closest = 14 * 14,
      next = closest,
      first = null,
      second = null;
    for (let i = 0; i < paper.count; i++) {
      const item = lights[i];
      const d = (item.x - p.x) ** 2 + (item.y - p.y) ** 2 + (item.z - p.z) ** 2;
      if (d < closest) {
        next = closest;
        second = first;
        closest = d;
        first = item;
      } else if (d < next) {
        next = d;
        second = item;
      }
    }
    if (aboard) {
      // Trade the farther bank light for a warm pool on the moving deck.
      // The same light also reaches the boatman's clothing and the reflection.
      const boat = world.boats.sampan.g;
      deckLight
        .set(-0.29, 1.94, running ? 0.12 : 0.94)
        .applyQuaternion(boat.quaternion)
        .add(boat.position);
      deckLight.size = 0.93 + 0.041 * Math.sin(uniforms.clock.value * 4.3);
    }
    if (aboard || (together && Math.hypot(p.x - 375, p.z + 8) < 10)) {
      second = first;
      next = closest;
      first = aboard ? deckLight : fishLight;
      closest = 0;
    }
    if (b && (b.userData.mount === first || a.userData.mount === second) && first && second) {
      illuminate(a, second, next, dt);
      illuminate(b, first, closest, dt);
    } else {
      illuminate(a, first, closest, dt);
      if (b) illuminate(b, second, next, dt);
    }
  }
  return { update };
}

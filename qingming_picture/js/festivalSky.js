import * as THREE from 'three';
import { uniforms } from './materials.js';

// A swallow kite, painted once on paper. The folded wing and twin streamers
// have real depth, with the lines pegged to the meadows, quays and market.
function swallow() {
  const paper = document.createElement('canvas');
  paper.width = paper.height = 256;
  const c = paper.getContext('2d');
  const jade = '#1c8987',
    ink = '#1d2631',
    cinnabar = '#da361e',
    gold = '#ffbd51';
  c.fillStyle = '#fff';
  c.fillRect(0, 0, 10, 10);
  c.translate(128, 0);
  function paint(path, tint, outline = ink, width = 2) {
    c.fillStyle = tint;
    c.strokeStyle = outline;
    c.lineWidth = width;
    const shape = new Path2D(path);
    c.fill(shape);
    c.stroke(shape);
  }
  function eye(x, y, r, tint) {
    c.beginPath();
    c.fillStyle = tint;
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    paint('M 0 115 Q 37 50 123 11 Q 114 123 8 149 Z', ink);
    paint('M 10 115 Q 55 62 117 19 Q 104 96 13 141 Z', cinnabar, gold);
    paint('M 4 111 Q 62 47 111 30 Q 64 79 4 121 Z', gold);
    paint('M 6 127 Q 32 114 93 61 Q 74 107 6 132 Z', jade, gold);
    for (let i = 0; i < 6; i++) eye(46 + i * 12, 127 - i * 10 - i * i * 0.97, 2.6, '#fff5d8');
    paint('M 0 146 Q 39 194 52 248 L 6 208 Z', cinnabar);
    paint('M 5 157 L 40 228 L 0 195 Z', jade, gold);
    c.restore();
  }
  paint('M -22 82 Q -17 40 0 48 Q 20 43 22 82 L 14 151 L 0 211 L -14 151 Z', ink);
  paint('M -17 97 Q 0 109 17 97 Q 21 149 0 174 Q -21 149 -17 97 Z', '#fff4bc');
  paint('M 0 100 L -17 83 L 0 72 L 17 83 Z', cinnabar, gold);
  for (const x of [-10, 10]) {
    eye(x, 71, 9, '#fff');
    eye(x, 69, 5, ink);
  }
  const map = new THREE.CanvasTexture(paper);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function kites(scene) {
  const mounts = [
    // Position in the sky, yaw, size, x/z of the string reel.
    [79, 17, 9, -1.62, 1.12, 62, 9],
    [91, 14, -7, -1.37, 0.91, 69, -8],
    [205, 22, -15, -1.34, 1, 187, -12],
    [258, 18, 6, -1.84, 0.84, 241, 9],
    [437, 24, -14, -1.3, 1.14, 391, -19],
    [458, 21, 8, -1.43, 0.81, 392, 23],
    [447, 22, -78, 0.66, 1.08, 478, -32],
    [574, 16, 8, -1.42, 1.04, 554, 10],
    [685, 29, 18, -1.26, 0.94, 669, 12],
    [796, 21, -8, -1.82, 1.13, 779, -12],
    [815, 17, 4, -1.7, 0.78, 796, 12],
    [950, 19, -12, -1.49, 1.09, 936, -12],
  ];
  const pos = [],
    uv = [],
    faces = [],
    colors = [];
  const tint = new THREE.Color();
  const ribbon = [0xee4e24, 0xffbf51, 0x14757f];
  // Give both wings a shallow dihedral. A white corner of the texture
  // supplies the two vertex-coloured silk tails in the very same draw.
  for (const side of [-1, 1]) {
    for (let j = 0; j <= 5; j++) {
      const f = j / 5,
        k = pos.length / 3;
      for (const h of [-1, 1]) {
        pos.push(side * f * 1.46, h * 1.06, -0.34 * f ** 1.4);
        uv.push(0.5 + 0.5 * side * f, 0.5 + 0.5 * h);
        colors.push(1, 1, 1);
      }
      if (j) faces.push(k - 2, k - 1, k, k - 1, k, k + 1);
    }
    for (let j = 0; j <= 23; j++) {
      const f = j / 23,
        k = pos.length / 3;
      tint.set(ribbon[Math.floor(j / 6) % 3]);
      for (const edge of [-1, 1]) {
        pos.push(side * (0.498 + 0.68 * f) + 0.064 * edge, -0.906 - 3.34 * f, -0.086 - 1.38 * f);
        uv.push(0.021, 0.981);
        colors.push(tint.r, tint.g, tint.b);
      }
      if (j) faces.push(k - 2, k - 1, k, k - 1, k, k + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(faces);
  const material = new THREE.MeshBasicMaterial({
    map: swallow(),
    side: THREE.DoubleSide,
    alphaTest: 0.38,
    vertexColors: true,
  });
  material.onBeforeCompile = (s) => {
    s.uniforms.uTime = uniforms.uTime;
    s.vertexShader =
      'uniform float uTime;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      if (uv.x<.03 && uv.y>.95 && position.y<0.) {
        float f=max(0.,-position.y-.906);
        float wind=instanceMatrix[3].x+uTime*4.2-f*3.+position.x;
        transformed.x+=f*(.132*sin(wind)+.086*cos(.47*wind));
        transformed.z+=.145*f*cos(wind);
      }`,
      );
  };
  const paper = new THREE.InstancedMesh(geo, material, mounts.length);
  paper.name = '燕子纸鸢';
  paper.frustumCulled = false;
  paper.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const coords = new THREE.BufferAttribute(new Float32Array(mounts.length * 6), 3);
  coords.setUsage(THREE.DynamicDrawUsage);
  const lines = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', coords),
    new THREE.LineBasicMaterial({ color: 0x423a30, transparent: true, depthWrite: false, opacity: 0.18 }),
  );
  lines.frustumCulled = false;
  scene.add(paper, lines);
  const pose = new THREE.Object3D();
  return (t, night, eyeX, eyeZ) => {
    paper.visible = lines.visible = !night;
    if (night) return;
    let n = 0;
    for (let i = 0; i < mounts.length; i++) {
      const [x, y, z, yaw, size, reelX, reelZ] = mounts[i];
      const distance = (eyeX - x) ** 2 + (eyeZ - z) ** 2;
      if (distance >= 162 ** 2) continue;
      const fade = 1 - THREE.MathUtils.smoothstep(distance, 119 ** 2, 162 ** 2);
      const a = 0.69 * t + i * 4.27,
        drift = 2.3 * Math.sin(a);
      pose.position.set(x + drift * Math.cos(yaw), y + 0.95 * Math.cos(a * 1.7), z - drift * Math.sin(yaw));
      pose.rotation.set(
        0.42 + 0.13 * Math.sin(1.46 * a),
        yaw + 0.24 * Math.sin(a),
        0.36 * Math.cos(a) + 0.17 * Math.sin(2.4 * a),
        'YXZ',
      );
      pose.scale.setScalar(size * fade);
      pose.updateMatrix();
      paper.setMatrixAt(n, pose.matrix);
      coords.setXYZ(n * 2, pose.position.x, pose.position.y, pose.position.z);
      coords.setXYZ(n * 2 + 1, reelX, 0.92, reelZ);
      n++;
    }
    paper.count = n;
    lines.geometry.setDrawRange(0, n * 2);
    paper.instanceMatrix.needsUpdate = coords.needsUpdate = true;
  };
}

function lanterns(scene) {
  // Release small groups over the far banks and rooflines, never in the
  // navigation channel. Occlusion and the mirrored camera use the same pass.
  const lights = [];
  let seed = 413;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [x, z] of [
    [361, -107],
    [401, -132],
    [462, -123],
    [509, 28],
    [501, 112],
    [365, 90],
    [693, -45],
    [821, 29],
    [915, -47],
  ]) {
    for (let j = 0; j < 14; j++) lights.push(x + 31 * (rand() - 0.5), rand(), z + 38 * (rand() - 0.5), rand());
  }
  const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
  geo.setAttribute('source', new THREE.InstancedBufferAttribute(new Float32Array(lights), 4));
  geo.instanceCount = lights.length / 4;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: uniforms.uTime },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 source;
      uniform float uTime;
      varying vec2 paper;
      varying float glow;
      void main(){
        float life=fract(source.y+(.011+source.w*.006)*uTime);
        float sway=source.x+uTime*.76;
        vec3 p=vec3(source.x+18.*life+1.21*cos(sway),8.+54.*life,source.z-6.*life+sin(sway));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float d=-mv.z;
        glow=smoothstep(.0,.14,life)*(1.-smoothstep(.65,1.,life));
        glow*=smoothstep(6.,29.,d)*(1.-smoothstep(105.,195.,d))*(.94+.06*cos(sway*2.7));
        paper=position.xy*2.;
        mv.xy+=position.xy*(glow>0.?4.1+2.7*source.w:0.);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec2 paper;
      varying float glow;
      void main(){
        float r=dot(paper,paper);
        float light=.53*exp(-r*12.)+.086*exp(-r*3.6);
        vec2 q=paper*vec2(1.26-paper.y,1.);
        float body=1.-smoothstep(.13,.2,max(abs(q.x),abs(q.y)));
        vec3 color=vec3(1.,.207,.034)*light+vec3(1.8,.68,.122)*body*(.77-2.2*paper.y);
        gl_FragColor=vec4(color,glow);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(geo, mat);
  sky.name = '放天灯';
  sky.frustumCulled = false;
  scene.add(sky);
  return sky;
}

export function festivalSky(scene) {
  const fly = kites(scene),
    lamps = lanterns(scene);
  return (night, x, z) => {
    lamps.visible = night;
    fly(uniforms.uTime.value, night, x, z);
  };
}

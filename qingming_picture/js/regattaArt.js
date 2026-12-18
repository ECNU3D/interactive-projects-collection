import * as THREE from 'three';
import { RIVER } from './layout.js';
import { FINISH } from './regattaRules.js';

// Two-sided silk standard. The notch and border are cut into the same cloth.
function silk(glyph, ink) {
  const el = document.createElement('canvas');
  el.width = 192;
  el.height = 320;
  const ctx = el.getContext('2d');
  const colors = ctx.createLinearGradient(0, 0, 192, 60);
  colors.addColorStop(0, ink);
  colors.addColorStop(0.38, '#ffefd552');
  colors.addColorStop(1, ink);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(192, 0);
  ctx.lineTo(192, 320);
  ctx.lineTo(96, 250);
  ctx.lineTo(0, 320);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 192, 320);
  ctx.fillStyle = colors;
  ctx.fillRect(0, 0, 192, 320);
  ctx.strokeStyle = ctx.fillStyle = '#ffe3a0';
  ctx.lineWidth = 14;
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeRect(15, 15, 162, 222);
  ctx.beginPath();
  ctx.arc(96, 126, 72, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.font = 'bold 112px KaiTi, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, 96, 132);
  const map = new THREE.CanvasTexture(el);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false });
}

export function raceArt(scene, deck, hull, route) {
  const root = new THREE.Group();
  scene.add(root);
  const insignia = new THREE.Group();
  deck.add(insignia);
  const water = RIVER.waterY;
  const rival = new THREE.Group();
  root.add(rival);
  // Reuse the real hull, but leave out its opaque crew and oar. The pale
  // double is a replay and never collides with a boat or steals a lantern.
  const ghostMat = new THREE.MeshBasicMaterial({
    color: 0x9dcfff,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const skiff = deck.getObjectByName('Sampan').clone();
  skiff.material = ghostMat;
  skiff.castShadow = skiff.receiveShadow = false;
  rival.add(skiff);

  const wood = new THREE.MeshBasicMaterial({ color: 0xad7138 });
  const gilt = new THREE.MeshBasicMaterial({ color: 0xffc557 });
  const red = new THREE.MeshBasicMaterial({ color: 0xb8321e });
  const prizes = [];
  for (const [i, gate] of route.entries()) {
    if (!gate.silk) continue;
    // A lacquer-red diamond with a smaller gilt edge surrounds a prize flower.
    const prize = new THREE.Group();
    prize.position.set(gate.gold, water + 1.64, gate.z);
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.58, 4), gilt);
    const tile = new THREE.Mesh(new THREE.CircleGeometry(0.46, 4), red);
    const inset = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.24, 4), gilt);
    inset.position.z = 0.015;
    prize.add(rim, tile, inset);
    root.add(prize);
    prizes.push({ prize, i });
  }
  const ship = silk(['月', '燕', '浪'][hull], ['#006e65', '#bc3d26', '#2d5092'][hull]);
  const pennon = silk('渡', '#a62014');
  const cloth = new THREE.PlaneGeometry(1, 1.67, 6, 12);
  cloth.translate(0, -0.835, 0);
  const rod = new THREE.CylinderGeometry(0.022, 0.035, 1, 8);
  const bead = new THREE.SphereGeometry(0.075, 10, 8);
  const flags = (parent, x, y, z, scale, material) => {
    const mast = new THREE.Group();
    mast.scale.setScalar(scale);
    mast.position.set(x, y, z);
    const pole = new THREE.Mesh(rod, wood);
    pole.scale.y = 3;
    pole.position.set(-0.54, 1.5, 0);
    const spar = new THREE.Mesh(rod, gilt);
    spar.scale.y = 1.34;
    spar.rotation.z = Math.PI / 2;
    spar.position.y = 2.9;
    const ball = new THREE.Mesh(bead, gilt);
    ball.position.set(-0.54, 3.05, 0);
    const flag = new THREE.Mesh(cloth, material);
    if (parent === insignia) flag.scale.x = -1;
    flag.position.y = 2.88;
    mast.add(pole, spar, ball, flag);
    parent.add(mast);
  };
  flags(insignia, -0.56, 0.55, -1.5, 0.68, ship);
  for (const x of [407.5, 422.5]) flags(root, x, water, FINISH, 1.65, pennon);

  // Alternating vermilion and gold pennants across the finish line.
  for (const parity of [0, 1]) {
    const geom = new THREE.BufferGeometry();
    const xyz = [];
    const y = (x) => water + 3.7 + 0.018 * x * x;
    for (let j = parity; j < 26; j += 2) {
      const x = ((j - 13) * 15) / 26,
        z = FINISH,
        right = x + 15 / 26;
      xyz.push(415 + x, y(x), z, 415 + (x + right) / 2, y(x) - 0.55, z, 415 + right, y(right), z);
    }
    geom.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
    root.add(new THREE.Mesh(geom, parity ? gilt : red));
  }

  // Luminous cord on the gunwales & a pair of wakes in world coordinates.
  const trim = new THREE.MeshBasicMaterial({ color: 0xffb354, toneMapped: false });
  for (const side of [-1, 1]) {
    const line = [];
    for (let i = -6; i <= 6; i++) {
      const u = i / 6;
      line.push(new THREE.Vector3(side * (0.96 - 0.32 * u * u), 0.69 + 0.16 * u * u, 2.67 * u));
    }
    const rail = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 24, 0.027, 5, false);
    insignia.add(new THREE.Mesh(rail, trim));
  }
  const wakeMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const wakeGeo = new THREE.BufferGeometry();
  const coords = new THREE.BufferAttribute(new Float32Array(4 * 21 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const colors = [],
    indices = [];
  for (let j = 0; j <= 20; j++) {
    const u = (1 - j / 20) ** 2;
    for (let k = 0; k < 4; k++) colors.push(u, 0.62 * u, 0.15 * u);
    if (j) for (const i of [4 * j, 4 * j + 2]) indices.push(i - 4, i - 3, i, i, i - 3, i + 1);
  }
  wakeGeo.setAttribute('position', coords);
  wakeGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  wakeGeo.setIndex(indices);
  const wake = new THREE.Mesh(wakeGeo, wakeMat);
  wake.frustumCulled = false;
  root.add(wake);
  const xy = cloth.attributes.position;
  let strength = 0;
  return {
    update(t, dt, me, rivalState) {
      for (const { prize, i } of prizes) {
        prize.visible = me.gates.length <= i && i - me.gates.length < 3;
        prize.position.y = water + 1.64 + 0.12 * Math.sin(3 * t);
      }
      const { x, z, vx } = rivalState;
      const sep = Math.hypot(me.x - x, me.z - z);
      rival.visible = sep > 0.8 && z < me.z + 4.5 && !rivalState.finished;
      ghostMat.opacity = Math.min(0.31, 0.08 * sep);
      rival.position.set(x, water + 0.18 + Math.sin(t * 2) * 0.05, z);
      rival.rotation.y = Math.PI - 0.54 * Math.atan2(vx, 4);
      strength += ((me.boost ? 1 : 0) - strength) * (1 - Math.exp(-7 * dt));
      trim.color.setHex(me.boost ? 0xffffbb : 0xffb354);
      wakeMat.opacity = 0.12 + strength * 0.87;
      for (let j = 0; j <= 20; j++) {
        const u = j / 20,
          drift = me.vx * u * 0.43;
        const w = 1 + u * (1.8 + strength) + 0.05 * Math.sin(t * 12 - j);
        const y = water + 0.108 + 0.03 * Math.sin(t * 8 - j);
        for (let i = 0; i < 4; i++)
          coords.setXYZ(
            4 * j + i,
            me.x - drift + (i < 2 ? -1 : 1) * (w + (i % 2) * (0.14 + strength * 0.27)),
            y,
            me.z + 0.7 + u * (4 + strength * 5),
          );
      }
      coords.needsUpdate = true;
      for (let i = 0; i < xy.count; i++) {
        const v = -xy.getY(i);
        xy.setZ(i, v * (0.24 * Math.sin(5.5 * t - 4 * v + xy.getX(i) * 2) - 0.36 - strength * 0.24));
      }
      xy.needsUpdate = true;
    },
    dispose() {
      root.removeFromParent();
      insignia.removeFromParent();
      const resources = new Set();
      for (const group of [root, insignia])
        group.traverse((obj) => {
          if (!obj.isMesh) return;
          if (obj !== skiff) resources.add(obj.geometry);
          resources.add(obj.material);
          if (obj.material.map) resources.add(obj.material.map);
        });
      for (const item of resources) item.dispose();
    },
  };
}

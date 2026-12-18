import * as THREE from 'three';

// A narrow strip around the horizon. The banks dissolve into rows of treetops
// and a pagoda downstream. Red stores ink density, green stores lit openings.
export function skyline() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 64;
  const c = canvas.getContext('2d');
  let seed = 912;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.fillStyle = '#000';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.translate(0, canvas.height);
  c.scale(1, -1);
  for (const [i, ink] of ['#550000', '#950000', '#fe0000'].entries()) {
    c.fillStyle = ink;
    for (let x = -12; x < canvas.width + 12; x += 1 + rand() * 2) {
      const a = (x * Math.PI) / 1024 + i * 1.7;
      const boughs = Math.sin(13 * a) * 3 + Math.cos(4 * a) * 4 + Math.sin(32 * a) * 1.5;
      const h = 13 - i * 4 + boughs + rand() * 1.8;
      c.beginPath();
      c.ellipse(x, h - 4, 2 + rand() * 6, 4 + rand() * 3, 0, 0, Math.PI * 2);
      c.fill();
      c.fillRect(x - 2, 0, 4, h - 3);
    }
    if (i !== 0) continue;
    c.save();
    c.translate(568, 8);
    for (let floor = 0; floor < 7; floor++) {
      const w = 6.7 - floor * 0.41;
      c.fillStyle = '#b80000';
      c.fillRect(-w * 0.58, 0, w * 1.16, 5);
      c.beginPath();
      c.moveTo(-w, 4);
      c.lineTo(0, 3);
      c.lineTo(w, 4);
      c.quadraticCurveTo(w * 0.34, 4.7, 0, 7);
      c.quadraticCurveTo(-w * 0.34, 4.7, -w, 4);
      c.fill();
      c.fillStyle = '#b8ff00';
      c.fillRect(-0.6, 1, 1.2, 1.8);
      c.translate(0, 4.6);
    }
    c.fillStyle = '#b80000';
    c.fillRect(-0.5, 0, 1, 7);
    c.restore();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  return map;
}

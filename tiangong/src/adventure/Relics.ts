import * as THREE from 'three/webgpu';
import { model } from '../core/Assets';
import { course, stars, has, complete, type Progress } from './Stars';

/** 单张渐变给星心、细小的浮光共用。不使用会增加全场着色成本的实时点光。 */
function sparkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  const glow = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [r, a] of [
    [0, 1],
    [0.11, 0.97],
    [0.23, 0.45],
    [0.5, 0.15],
    [1, 0],
  ])
    glow.addColorStop(r, 'rgba(255,255,255,' + a + ')');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 96, 96);
  return new THREE.CanvasTexture(canvas);
}

function ornament(name: string, color: string, luminance: number) {
  const group = model(name)!;
  group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mat: THREE.MeshStandardMaterial = obj.material.clone();
    mat.side = THREE.DoubleSide;
    mat.emissive.set(color);
    mat.emissiveIntensity = luminance;
    obj.material = mat;
  });
  return group;
}

export class Relics {
  private readonly texture = sparkTexture();
  private readonly gem = ornament('StarJade', '#fff5cb', 3.2);
  private readonly wheel = ornament('StarWheel', '#ffc651', 0.56);
  private readonly halo = ornament('StarHalo', '#ffc55c', 1.65);
  private readonly pin = new THREE.Group();
  private readonly glare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: this.texture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  private readonly nearby = stars.map((s) => new THREE.Vector3(...s.point));
  private readonly rings = course.map((at) => {
    const ring = ornament('StarHalo', '#ffbb4a', 0.6);
    ring.position.set(at[0], at[1], at[2]);
    ring.scale.setScalar(6.9);
    return ring;
  });
  private readonly dust: THREE.Points;
  private readonly dustPos = new THREE.BufferAttribute(new Float32Array(112 * 3), 3);
  private readonly trail = new THREE.Vector3();

  constructor(scene: THREE.Scene, avatar: THREE.Group) {
    this.glare.scale.setScalar(2.48);
    this.pin.add(this.wheel, this.gem, this.glare);
    this.pin.visible = this.halo.visible = false;
    for (const ring of this.rings) ring.visible = false;
    this.halo.position.set(0, 1.51, -0.34);
    this.halo.scale.setScalar(0.53);
    avatar.add(this.halo);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', this.dustPos);
    this.dust = new THREE.Points(
      geo,
      new THREE.PointsNodeMaterial({
        size: 0.047,
        transparent: true,
        opacity: 0.94,
        color: 0xffda82,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.dust.frustumCulled = false;
    this.dust.visible = false;
    scene.add(this.pin, ...this.rings, this.dust);
  }

  /** 站点分散在不同岛上。只绘制邻近的一枚，避免预热所有变体。 */
  update(
    t: number,
    player: THREE.Vector3,
    velocity: THREE.Vector3,
    progress: Progress,
    nextRing: number,
    framing: boolean,
    third: boolean,
  ) {
    const wearing = complete(progress) && progress.wearing;
    this.halo.visible = wearing;
    if (wearing) this.halo.rotation.z = t * 0.16;
    let nearest = -1,
      best = 95 * 95;
    if (!framing && nextRing < 0)
      for (let i = 0; i < stars.length; i++) {
        if (has(progress, i)) continue;
        const d = player.distanceToSquared(this.nearby[i]);
        if (d < best) {
          nearest = i;
          best = d;
        }
      }
    this.pin.visible = nearest >= 0;
    this.rings.forEach((ring, i) => {
      ring.visible = !framing && nextRing >= 0 && i >= nextRing;
      if (!ring.visible) return;
      ring.rotation.z = t * (i === nextRing ? 0.4 : -0.15);
      const mat = (ring.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>).material;
      mat.emissiveIntensity = i === nextRing ? 2.8 + Math.sin(4 * t) : 0.28;
    });
    const trail = wearing && !framing && third && velocity.lengthSq() > 8;
    this.dust.visible = nearest >= 0 || trail;
    if (!this.dust.visible) return;
    const sparks = this.dustPos;
    if (nearest >= 0) {
      const color = stars[nearest].color;
      this.pin.position.copy(this.nearby[nearest]);
      this.pin.position.y += 1.94 + 0.088 * Math.sin(t * 2.27);
      this.pin.rotation.y = Math.atan2(player.x - this.pin.position.x, player.z - this.pin.position.z);
      this.wheel.rotation.z = 0.22 * t;
      this.gem.rotation.y = t;
      const jewel = (this.gem.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>)
        .material;
      jewel.color.set(color);
      jewel.emissive.set(color);
      this.glare.material.color.set(color);
      this.dust.position.copy(this.pin.position);
      for (let i = 0; i < sparks.count; i++) {
        const k = (t * 0.31 + i * 0.618) % 1,
          a = 2.4 * i + t * 0.7;
        const r = (0.28 + 0.45 * Math.sin(k * Math.PI)) * (0.83 + 0.27 * Math.cos(24 * i));
        sparks.setXYZ(i, r * Math.cos(a), k * 2.34 - 1.49, r * Math.sin(a));
      }
    } else {
      this.dust.position.copy(player);
      this.trail.copy(velocity).multiplyScalar(-0.21).clampLength(0, 9);
      for (let i = 0; i < sparks.count; i++) {
        const k = (t * 0.82 + i * 0.618) % 1,
          a = 2.4 * i + t * 2;
        const r = (0.12 + 0.58 * k) * Math.sin(i * 23);
        sparks.setXYZ(
          i,
          this.trail.x * k + r * Math.cos(a),
          0.46 + this.trail.y * k + r * Math.sin(a),
          this.trail.z * k + r * Math.cos(i),
        );
      }
    }
    sparks.needsUpdate = true;
  }
}

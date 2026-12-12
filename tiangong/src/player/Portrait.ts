import * as THREE from 'three/webgpu';

/** 用游戏中同一套角色、照明与场景展示衣甲。镜头不修改飞行朝向。 */
export class Portrait {
  active = false;
  private angle = -.32;
  private height = 1.54;
  private distance = 1.8;
  private head?: THREE.Object3D;
  private focusPoint = new THREE.Vector3();
  private offset = new THREE.Vector3();
  private target = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement) {
    const fingers = new Map<number, { x: number; y: number }>();
    canvas.addEventListener('pointerdown', e => {
      if (!this.active || fingers.size >= 2) return;
      canvas.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    canvas.addEventListener('pointermove', e => {
      const finger = fingers.get(e.pointerId);
      if (!this.active || !finger) return;
      if (fingers.size === 1) {
        this.angle += (e.clientX - finger.x) * .009;
        this.height = THREE.MathUtils.clamp(this.height + (e.clientY - finger.y) * .0022, .42, 2.04);
      } else {
        const [a, b] = fingers.values();
        const other = a === finger ? b : a;
        const from = Math.hypot(finger.x - other.x, finger.y - other.y);
        const to = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        if (from > 12 && to > 12) this.zoom(Math.log(from / to));
      }
      finger.x = e.clientX;
      finger.y = e.clientY;
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      canvas.addEventListener(event, e => fingers.delete(e.pointerId));
    }
    addEventListener('blur', () => fingers.clear());
    addEventListener('resize', () => fingers.clear());
    canvas.addEventListener('wheel', e => {
      if (this.active) {
        e.preventDefault();
        this.zoom(e.deltaY * (e.deltaMode === 1 ? .04 : .001));
      }
    }, { passive: false });
    document.getElementById('closer')!.onclick = () => this.zoom(-.26);
    document.getElementById('farther')!.onclick = () => this.zoom(.26);
  }

  private zoom(step: number): void {
    this.distance = THREE.MathUtils.clamp(this.distance * Math.exp(step), .68, 4.6);
  }

  toggle(): void {
    this.active = !this.active;
    if (this.active) {
      document.exitPointerLock?.();
      this.angle = -.32;
      this.height = 1.57;
      this.distance = Math.max(1.13, .80 * innerHeight / innerWidth);
    }
    document.body.classList.toggle('portrait', this.active);
  }

  frame(cam: THREE.PerspectiveCamera, actor: THREE.Group, yaw: number, t: number): number {
    const narrow = cam.aspect < 1;
    const d = this.active ? this.distance : (narrow ? 2.48 : 1.79) + .038 * Math.sin(t * .43);
    const elevation = this.active ? this.height - Math.max(0, d - 2.1) * .19 : narrow ? 1.24 : 1.47;
    actor.rotation.set(0, yaw + (this.active ? this.angle : -.37 + Math.sin(t * .31) * .063), 0);
    this.target.copy(actor.position);
    this.target.y += elevation;
    // 近景接近平视，拉远后再回到略微仰视的入场机位。
    const close = (1 - THREE.MathUtils.smoothstep(d, 1.2, 1.86)) *
      THREE.MathUtils.smoothstep(elevation, 1.32, 1.54);
    this.offset.set(Math.sin(yaw), -.102 + close * .11, Math.cos(yaw));
    cam.position.copy(this.target).addScaledVector(this.offset, d);
    if (!this.active && !narrow) {
      // 将人物留在右方，左侧的匾题和入场操作不遮住面部。
      this.offset.set(Math.cos(yaw), 0, -Math.sin(yaw));
      this.target.addScaledVector(this.offset, -.101 * d * Math.min(cam.aspect, 2.4));
    }
    cam.lookAt(this.target);
    cam.fov = 34;
    cam.updateProjectionMatrix();
    // 随头部动作取两眼连线中点的景深距离。检查衣甲或绕至背面时移回躯干。
    this.head ??= actor.getObjectByName('WukongHead');
    this.focusPoint.copy(actor.position);
    this.focusPoint.y += elevation;
    if (this.head && elevation > 1.3) {
      const eyes = this.head.localToWorld(this.target.set(0, .0069, .096));
      const front = THREE.MathUtils.smoothstep(Math.cos(actor.rotation.y - yaw), -.2, .6);
      this.focusPoint.lerp(eyes, front * THREE.MathUtils.smoothstep(elevation, 1.3, 1.45));
    }
    return cam.getWorldDirection(this.offset).dot(this.focusPoint.sub(cam.position));
  }
}

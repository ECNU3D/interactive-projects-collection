import * as THREE from 'three/webgpu';
import { dot, float, mix, texture, perspectiveDepthToViewZ, renderOutput, screenUV, uniform, vec3, vec4, smoothstep } from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { QualityManager } from './Quality';
import { store } from './Store';
import { solarScatter } from '../fx/GodRays';

/** 在显示空间给暗部留一点冷色趾部，避免 ACES 把发丝、红木阴影压成纯黑。
 * 调色与 FXAA 共享输出纹理，不增加一遍画面拷贝。 */
function finish(hdr: THREE.Node<'vec4'>) {
  const rgb = renderOutput(hdr).rgb;
  const luma = dot(rgb, vec3(.2126, .7152, .0722));
  const chroma = mix(vec3(luma), rgb, .939);
  const toe = smoothstep(.01, .38, luma).oneMinus();
  const col = chroma.add(vec3(.014, .021, .032).mul(toe));
  return fxaa(vec4(col, 1));
}

export class Renderer {
  private size = new THREE.Vector2();
  private passTarget: THREE.RenderTarget | null = null;
  private pending = false;
  private nextPrep = 0;
  private prepared = new WeakSet<THREE.Object3D>();
  private axis = new THREE.Vector3();
  private relative = new THREE.Vector3();
  private vignette = uniform(.3);
  private focus = uniform(1.75);
  private portrait: THREE.RenderPipeline | null = null;
  private glow?: ReturnType<typeof bloom>;
  private scatter?: ReturnType<typeof solarScatter>;
  private releaseEffects?: () => void;
  renderer!: InstanceType<typeof THREE.WebGPURenderer>;
  post: InstanceType<typeof THREE.RenderPipeline> | null = null;
  backend: 'webgpu' | 'webgl2' = 'webgpu';

  async init(canvasParent: HTMLElement): Promise<THREE.WebGPURenderer> {
    const renderer = new THREE.WebGPURenderer({
      antialias: false, // 用 FXAA 代替（文档 02 §1.1）
      powerPreference: 'high-performance',
      forceWebGL: new URLSearchParams(location.search).has('webgl'),
      requiredLimits: {},
    });
    await renderer.init();

    // backend 检测属性名随版本变动（文档 02 §11 待核实 #2）
    const be: unknown = renderer.backend;
    this.backend =
      be && typeof be === 'object' && 'isWebGPUBackend' in be && (be as { isWebGPUBackend: boolean }).isWebGPUBackend
        ? 'webgpu'
        : 'webgl2';
    store.set('backend', this.backend);

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .89;
    renderer.setPixelRatio(Math.min(devicePixelRatio, QualityManager.current.pixelRatioCap));
    renderer.setSize(innerWidth, innerHeight);
    canvasParent.appendChild(renderer.domElement);
    this.renderer = renderer;
    return renderer;
  }

  /** 仅高档做半分辨率接触遮蔽。由深度重建法线，避免额外的全屏法线附件。 */
  buildPost(camera: THREE.PerspectiveCamera): void {
    this.releaseEffects?.();
    this.prepared = new WeakSet();
    this.passTarget = null;
    this.releaseEffects = undefined;
    this.glow = undefined;
    this.scatter = undefined;
    this.post = this.portrait = null;
    const q = QualityManager.current;
    if (q.tier === 'low') return;
    const post = new THREE.RenderPipeline(this.renderer);
    // 先直接渲染至线性 HDR 缓冲。这样主场景与 compileAsync 的渲染深度
    // 一致，能复用异步编译的管线。嵌套 scene pass 会为同一模型再次编译。
    const target = new THREE.RenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      depthTexture: new THREE.DepthTexture(1, 1),
    });
    this.passTarget = target;
    const source = texture(target.texture);
    const depth = texture(target.depthTexture!);
    const viewZ = perspectiveDepthToViewZ(depth.r, float(camera.near), float(camera.far));
    // GTAONode 支持传入 null，@types/three 的签名遗漏了这一项。
    const occlusion = q.tier === 'high' ? ao(depth, null!, camera) : null;
    let ambient: THREE.Node<'float'> = float(1);
    if (occlusion) {
      occlusion.radius.value = .86;
      occlusion.thickness.value = .8;
      occlusion.resolutionScale = .5;
      occlusion.samples.value = 12;
      occlusion.scale.value = 1.45;
      ambient = occlusion.getTextureNode().r.mul(.72).add(.28);
    }
    const glow = this.glow = bloom(source, .16, .54, 1.31);
    glow.smoothWidth.value = .24;
    glow.setResolutionScale(.5);
    const fade = smoothstep(.28, .73, screenUV.sub(.5).length()).mul(this.vignette);
    if (q.tier === 'high') this.scatter = solarScatter(depth);
    const hdr = vec4(source.rgb.mul(ambient).add(glow.rgb).add(this.scatter?.node ?? vec3(0)).mul(fade.oneMinus()), 1);
    // FXAA 按显示空间亮度判断边缘，只允许执行一次色调映射。
    post.outputNode = finish(hdr);
    post.outputColorTransform = false;
    this.post = post;
    // 近景共用颜色与深度缓冲，游览时完全跳过景深管线。
    const portrait = new THREE.RenderPipeline(this.renderer);
    const lens = dof(source, viewZ, this.focus, 2.35, 5.5);
    // 类型包把 DOF 标为了无返回类型的 TempNode。实现输出 vec4。
    const lensRGB = (lens as unknown as THREE.Node<'vec4'>).rgb;
    // 让焦外背景略微压暗，避免高亮石栏抢过面部。只把遮蔽叠回合焦处。
    const background = smoothstep(.58, 3.3, viewZ.negate().sub(this.focus));
    const portraitShade = mix(ambient.mul(.64).add(.36), float(.66), background);
    const portraitHDR = vec4(lensRGB.mul(portraitShade).add(glow.rgb).mul(fade.oneMinus()), 1);
    portrait.outputNode = finish(portraitHDR);
    portrait.outputColorTransform = false;
    this.portrait = portrait;
    this.releaseEffects = () => {
      post.dispose();
      portrait.dispose();
      lens.dispose();
      occlusion?.dispose();
      glow.dispose();
      target.dispose();
    };
  }

  /** 只预热前方下一段将切换的建筑或植被。每次一组，Three 逐件让出主线程。 */
  prepareAhead(scene: THREE.Scene, camera: THREE.Camera): void {
    const now = performance.now();
    if (this.pending || now < this.nextPrep) return;
    this.nextPrep = now + 160;
    camera.getWorldDirection(this.axis);
    let candidate: THREE.Object3D | undefined;
    let nearest = 145;
    scene.traverseVisible(o => {
      if (!(o instanceof THREE.LOD) || o.levels.length < 2) return;
      const near = o.levels[0].object;
      if (near.visible || this.prepared.has(near)) return;
      const offset = this.relative.setFromMatrixPosition(o.matrixWorld).sub(camera.position);
      const d = offset.length();
      const remaining = d - o.levels[1].distance;
      if (remaining > nearest || this.axis.dot(offset) < .74 * d) return;
      nearest = remaining;
      candidate = near;
    });
    if (!candidate) return;
    const group: THREE.Object3D = candidate;
    this.prepared.add(group);
    this.pending = true;
    const previous = this.renderer.getRenderTarget();
    try {
      // compileAsync 在第一次 await 前同步收集可见对象，随后异步编译。
      group.visible = true;
      if (this.passTarget) this.renderer.setRenderTarget(this.passTarget);
      void this.renderer.compileAsync(group, camera, scene)
        .catch(e => console.warn('[预热] 首次绘制时重试', e))
        .finally(() => { this.pending = false; });
    } finally {
      group.visible = false;
      this.renderer.setRenderTarget(previous);
    }
  }

  setSize(): void {
    // 小屏用相同像素预算提升文字和发丝清晰度，横屏和平板仍按档位限制。
    const q = QualityManager.current;
    const ratio = q.tier === 'low'
      ? THREE.MathUtils.clamp(Math.sqrt(720000 / (innerWidth * innerHeight)), q.pixelRatioCap, 1.4)
      : q.pixelRatioCap;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, ratio));
    this.renderer.setSize(innerWidth, innerHeight);
  }

  render(scene: THREE.Scene, camera: THREE.Camera, focus = 0): void {
    const preset = store.get('settings').sunPreset;
    this.renderer.toneMappingExposure = preset === 'noon' ? .77 : preset === 'moon' ? 1.07 : .89;
    if (this.glow) {
      this.glow.strength.value = preset === 'moon' ? .31 : preset === 'dawn' ? .178 : .12;
      this.glow.threshold.value = preset === 'moon' ? .63 : 1.29;
    }
    if (this.passTarget) {
      const renderer = this.renderer;
      renderer.getDrawingBufferSize(this.size);
      this.passTarget.setSize(this.size.x, this.size.y);
      renderer.setRenderTarget(this.passTarget);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
    }
    this.vignette.value = store.get('settings').vignette;
    if (focus > 0 && this.portrait) {
      this.focus.value = focus;
      this.portrait.render();
    } else if (this.post) {
      this.scatter?.update(scene, camera);
      this.post.render();
    } else this.renderer.render(scene, camera);
  }
}

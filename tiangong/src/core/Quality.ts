/**
 * Quality.ts —— 画质分档｜文档 02 §6.1 / §6.3
 */
import { store } from './Store';

export type Tier = 'high' | 'mid' | 'low';
export type Backend = 'webgpu' | 'webgl2';

export interface QualityPreset {
  tier: Tier;
  /** 云海分层数 */
  cloudLayers: number;
  /** 粒子总数 */
  particles: number;
  /** 后处理 pass 数（预算参考） */
  postPasses: number;
  /** 渲染分辨率缩放 */
  pixelRatioCap: number;
  /** 是否开 selective bloom */
  bloom: boolean;
  /** 阴影 */
  shadowMapSize: number;
  shadowEnabled: boolean;
  /** 宫殿海 impostor 距离（m） */
  impostorDistance: number;
  /** 语音包 LRU 上限（文档 04 §8.1） */
  voiceLRU: number;
}

export const PRESETS: Record<Tier, QualityPreset> = {
  high: {
    tier: 'high',
    cloudLayers: 5,
    particles: 8000,
    postPasses: 8,
    // Retina 上 2.0 意味着 4 倍像素量，而本作的大头是透明云海的填充率。
    // 1.5 省 44% 像素、在 Retina 上肉眼几乎分辨不出（FXAA 还会再抹一道）。
    pixelRatioCap: 1.5,
    bloom: true,
    shadowMapSize: 2048,
    shadowEnabled: true,
    impostorDistance: 400,
    voiceLRU: 12,
  },
  mid: {
    tier: 'mid',
    cloudLayers: 3,
    particles: 3000,
    postPasses: 5,
    pixelRatioCap: 1.15,
    bloom: true,
    shadowMapSize: 1024,
    shadowEnabled: true,
    impostorDistance: 320,
    voiceLRU: 10,
  },
  low: {
    tier: 'low',
    cloudLayers: 2,
    particles: 800,
    postPasses: 0,
    pixelRatioCap: .88,
    bloom: false,
    shadowMapSize: 512,
    shadowEnabled: false,
    impostorDistance: 240,
    voiceLRU: 5,
  },
};

/** 文档 02 §6.3：不用 UA 判断 iPad；触屏 + 无精确指针 = 移动档 */
export function usesTouch(): boolean {
  return navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches;
}

export function detectTier(backend: Backend): Tier {
  if (usesTouch()) return 'low';
  if (backend === 'webgl2') return 'mid';
  return 'high';
}

export class QualityManager {
  static preference: Tier | 'auto' = 'auto';
  private static backend?: Backend;

  static configure(backend: Backend): void {
    this.backend = backend;
    const requested = new URLSearchParams(location.search).get('quality');
    this.choose(requested === 'high' || requested === 'mid' || requested === 'low' ? requested : this.preference);
  }

  static choose(value: Tier | 'auto'): void {
    this.preference = value;
    if (!this.backend) return;
    const tier = value === 'auto' ? detectTier(this.backend) : value;
    if (tier !== this.current.tier || store.get('tier') !== tier) this.applyPreset(tier);
  }

  static current: QualityPreset = PRESETS.mid;
  private static frameTimes: number[] = [];
  private static lastAutoDowngrade = 0;
  /** 降档后需要真正生效的部分（分辨率缩放、粒子等）由装配层接管 */
  static onChange: (preset: QualityPreset) => void = () => void 0;

  static applyPreset(tier: Tier): void {
    this.frameTimes.length = 0;
    this.lastAutoDowngrade = performance.now();
    QualityManager.current = PRESETS[tier];
    store.set('tier', tier);
    QualityManager.onChange(PRESETS[tier]);
  }

  /** 只在自动模式比较稳态帧的中位数。每组采样一次，避免逐帧排序。 */
  static sampleFrame(dtMs: number): void {
    const q = this.current;
    if (this.preference !== 'auto' || q.tier === 'low' || document.hidden || dtMs <= 0) return;
    const times = this.frameTimes;
    times.push(dtMs);
    if (times.length < 90 && !(times.length >= 30 && performance.now() - this.lastAutoDowngrade > 8000)) return;
    const sorted = times.slice().sort((a, b) => a - b);
    times.length = 0;
    const median = sorted[sorted.length >> 1];
    const now = performance.now();
    if (median > 22 && now - QualityManager.lastAutoDowngrade > 8000) {
      QualityManager.lastAutoDowngrade = now;
      const next: Tier = q.tier === 'high' ? 'mid' : 'low';
      console.info(`[quality] 帧时间中位数 ${median.toFixed(1)}ms，自动降为 ${next}`);
      QualityManager.applyPreset(next);
    }
  }
}

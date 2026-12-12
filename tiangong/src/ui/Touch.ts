import { usesTouch } from '../core/Quality';
import type { FlightController } from '../player/FlightController';
import { el } from './Hud';

/** 每个控件只认最先按住它的手指。手指滑出、交叉或单独抬起不打断其他输入。 */
export function setupTouchSticks(flight: FlightController): void {
  if (!usesTouch()) return;
  const body = document.body;
  body.classList.add('touch');
  const actions = el('nav', 'tg-ui', 'tg-actions');
  actions.setAttribute('aria-label', '天宫菜单');
  for (const id of ['inspect', 'tg-anno-toggle', 'touch-settings']) {
    actions.append(document.getElementById(id)!);
  }
  const controls = el('div', 'tg-ui', 'tg-flight');
  body.append(actions, controls);

  const resets: (() => void)[] = [];
  let blocked = true;
  function capture(
    pad: HTMLElement,
    down: (e: PointerEvent) => void,
    move: ((e: PointerEvent) => void) | null,
    end: (released: boolean) => void,
  ): void {
    let id: number | null = null;
    pad.addEventListener('pointerdown', e => {
      if (blocked || id !== null || e.button !== 0) return;
      e.preventDefault();
      pad.setPointerCapture(e.pointerId);
      id = e.pointerId;
      pad.classList.add('held');
      down(e);
    });
    if (move) pad.addEventListener('pointermove', e => {
      if (id === e.pointerId) move(e);
    });
    const cancel = (e?: PointerEvent) => {
      if (id === null || (e && id !== e.pointerId)) return;
      const last = id;
      id = null;
      if (pad.hasPointerCapture(last)) pad.releasePointerCapture(last);
      pad.classList.remove('held');
      end(e?.type === 'pointerup');
    };
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      pad.addEventListener(event, cancel);
    }
    resets.push(cancel);
  }

  const heights = el('div', 'tg-heights');
  controls.append(heights);
  let boost: () => void;
  for (const [code, label, hint] of [
    ['Space', '升', '上升'], ['ShiftLeft', '加速', '按住加速，轻触冲刺'], ['KeyX', '降', '下降'],
  ]) {
    const key = el('button', 'tg-height');
    key.dataset.key = code;
    key.setAttribute('aria-label', hint);
    key.textContent = label;
    heights.append(key);
    let timer = 0, start = 0;
    const stop = () => {
      clearTimeout(timer);
      key.classList.remove('lit');
      flight.keys.delete(code);
    };
    const startKey = () => {
      clearTimeout(timer);
      start = performance.now();
      flight.keys.add(code);
      key.classList.add('lit');
    };
    const pulse = () => {
      startKey();
      timer = window.setTimeout(stop, 1800);
    };
    if (code === 'ShiftLeft') boost = pulse;
    capture(key, startKey, null, released => {
      // 快速点按也至少跨过一个物理步，保证轻点「升」能离地。
      const duration = performance.now() - start;
      if (released && code === 'ShiftLeft' && duration < 250) pulse();
      else if (released && duration < 100) timer = window.setTimeout(stop, 100 - duration);
      else stop();
    });
    resets.push(stop);
  }

  let lastTap = -Infinity;
  for (const side of ['l', 'r']) {
    const axis = side === 'l' ? flight.stick : flight.stickLook;
    const stick = el('div', 'tg-stick', 'tg-stick-' + side);
    const nub = el('div', 'nub');
    nub.textContent = side === 'l' ? '移动' : '视角';
    stick.append(nub);
    controls.append(stick);
    let x = 0, y = 0, radius = 0, pressed = 0, moved = false;
    const steer = (e: PointerEvent) => {
      const dx = e.clientX - x, dy = e.clientY - y;
      const dist = Math.hypot(dx, dy);
      const fraction = Math.min(1, Math.max(0, (dist - 5) / radius));
      if (fraction > .2) moved = true;
      const scale = fraction / Math.max(1, dist);
      axis.x = dx * scale;
      axis.y = dy * scale;
      nub.style.translate = axis.x * radius + 'px ' + axis.y * radius + 'px';
    };
    capture(stick, e => {
      const rect = stick.getBoundingClientRect();
      radius = rect.width * .31;
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
      pressed = performance.now();
      moved = false;
      steer(e);
    }, steer, released => {
      axis.x = axis.y = 0;
      nub.style.translate = '';
      if (side === 'r' && released && !moved && performance.now() - pressed < 240) {
        if (pressed - lastTap < 350) {
          boost();
          lastTap = -Infinity;
        } else lastTap = pressed;
      }
    });
  }

  // 右摇杆适合持续转向，直接划动场景可快速转身或微调镜头。
  const canvas = document.querySelector<HTMLCanvasElement>('#app canvas')!;
  let x = 0, y = 0, scale = 1;
  capture(canvas, e => {
    x = e.clientX;
    y = e.clientY;
    scale = 1 / (.0022 * Math.min(innerWidth, innerHeight) * .72);
  }, e => {
    flight.lookDX += (e.clientX - x) * scale;
    flight.lookDY += (e.clientY - y) * scale;
    x = e.clientX;
    y = e.clientY;
  }, () => {});

  const reset = () => {
    lastTap = -Infinity;
    for (const stop of resets) stop();
    flight.lookDX = flight.lookDY = 0;
  };
  const panels = document.querySelectorAll('#tg-settings,#tg-dialogue,#tg-annotation,#tg-fullmap');
  const sync = () => {
    blocked = body.matches('.loading,.portrait,.adventure-open') ||
      Array.from(panels).some(panel => panel.classList.contains('open'));
    if (blocked) reset();
    body.classList.toggle('touch-blocked', blocked);
  };
  const observer = new MutationObserver(sync);
  for (const panel of [body, ...panels]) observer.observe(panel, { attributeFilter: ['class'] });
  sync();
  for (const event of ['blur', 'resize', 'pagehide']) window.addEventListener(event, reset);
  document.addEventListener('visibilitychange', reset);
}

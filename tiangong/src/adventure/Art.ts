import { stars } from './Stars';

/** 七枚星印，均为 48 单位的单色镂刻图样，书页和 HUD 共用。 */
const cuts = [
  '<circle cx="24" cy="24" r="10"/><circle cx="24" cy="24" r="6" fill="currentColor"/>' +
    Array.from(
      { length: 12 },
      (_, i) => '<path transform="rotate(' + i * 30 + ' 24 24)" d="M24 3 L25 11 L23 11 Z"/>',
    ).join(''),
  '<path d="M24 44 Q26 22 10 14 M23 26 Q40 25 39 6 Q18 8 23 26 L33 14 M19 31 Q7 29 5 18 Q16 18 19 31 M24 36 Q31 26 43 30 Q37 41 24 36 M9 41 Q23 36 38 41"/>',
  '<path d="M24 3 C22 12 9 21 9 29 A15 15 0 0 0 39 29 C39 20 26 13 24 3Z M15 27 Q22 18 29 27 T39 25 M10 32 Q19 24 26 33 T38 31 M21 39 Q14 36 14 30"/>',
  '<path d="M29 4 A20 20 0 1 0 44 29 A16 16 0 0 1 29 4Z M36 5 Q36 14 44 15 Q36 16 36 24 Q35 16 28 15 Q35 14 36 5Z"/><circle cx="24" cy="24" r="1.3"/>',
  '<path d="M9 30 Q14 24 14 15 Q15 9 24 9 Q33 9 34 15 Q34 24 39 30 L41 33 Q24 38 7 33Z M14 19 Q24 23 34 19 M10 29 Q24 32 38 29 M20 35 Q24 47 28 35 M21 9 V5 H27 V9"/>',
  '<path d="M3 36 L18 12 L24 22 L31 6 L45 36 Z M14 19 L18 21 L21 17 M16 36 L26 18 L30 21 L35 15 M9 41 H39 M29 36 L32 30 L36 36"/>',
  '<path d="M22 3 C23 14 12 15 13 24 L9 19 C1 40 19 44 24 44 C40 44 46 26 35 15 L32 24 Q32 13 22 3Z M24 44 C12 38 23 32 24 25 C32 31 34 40 24 44Z"/>',
];
export const ink = (path: string) =>
  '<svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">' +
  path +
  '</svg>';
export const seal = (i: number) => ink(cuts[i]);
export const compass = ink(
  '<circle cx="24" cy="24" r="17" stroke-width="1"/><circle cx="24" cy="24" r="21" stroke-dasharray="1 5"/><path d="M24 1L28 19 43 24 28 28 24 47 20 28 5 24 20 19Z"/><circle cx="24" cy="24" r="3" fill="currentColor"/>',
);
export const arrow = ink('<path d="M24 3 L39 39 L24 31 L9 39Z" fill="currentColor"/>');
export const closeIcon = ink('<path d="M11 11L37 37M37 11L11 37"/>');

export function chart(on: (i: number) => boolean, focus: number, puzzle: boolean) {
  const points = stars.map((_, i) => {
    const a = (i * 2 * Math.PI) / 7;
    return [50 + Math.sin(a) * 38, 50 - Math.cos(a) * 38];
  });
  const polygon = (step: number) =>
    '<polygon points="' + points.map((_, i) => points[(i * step) % 7].join(',')).join(' ') + '"/>';
  const lines =
    '<svg class="az-lines" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width=".32" aria-hidden="true">' +
    '<circle cx="50" cy="50" r="49" stroke-dasharray=".2 1.2"/><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="38"/><circle cx="50" cy="50" r="22"/><circle cx="50" cy="50" r="18" stroke-dasharray=".3 1.1"/>' +
    polygon(2) +
    polygon(3) +
    '</svg>';
  return (
    '<div class="az-chart">' +
    lines +
    '<div class="az-center">' +
    compass +
    '</div>' +
    stars
      .map(
        (s, i) =>
          '<button data-star="' +
          i +
          '" aria-label="' +
          s.name +
          '曜 · ' +
          s.place +
          '" aria-pressed="' +
          on(i) +
          '" class="az-orb' +
          (on(i) ? ' lit' : '') +
          (focus === i ? ' current' : '') +
          '" style="--tint:' +
          s.color +
          ';left:' +
          points[i][0] +
          '%;top:' +
          points[i][1] +
          '%">' +
          seal(i) +
          '<small>' +
          (puzzle ? s.name : s.place) +
          '</small></button>',
      )
      .join('') +
    '</div>'
  );
}

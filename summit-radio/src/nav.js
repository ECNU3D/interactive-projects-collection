// The duty officer's ruler: turns a line on the map into words that work
// without a compass, using the wind from the last bulletin.
import { STEP, norm, bearing, dist } from './mountain.js'
const FROM = ['正对着风', '风吹着右前方', '风吹着右脸', '风吹着右后背', '背对着风', '风吹着左后背', '风吹着左脸', '风吹着左前方']
export function ruler(a, b, wind) {
  const h = bearing(a, b), i = ((Math.round(norm(wind - h) / 45) % 8) + 8) % 8, steps = Math.max(5, Math.round(dist(a, b) / STEP / 5) * 5)
  return { heading: h, steps, side: FROM[i], text: `转到${FROM[i]}，往前走 ${steps} 步。` }
}

/**
 * Capture editorial shots from the existing build. No game sources or dist files are regenerated.
 * node tools/film-scenes.mjs [--preview] [hero flight night vista peaches moon]
 * Requires a local Chrome or Playwright Chromium and ffmpeg/ffprobe on PATH.
 */
import { mkdir, writeFile, rename } from 'node:fs/promises'
import { existsSync, readFileSync } from 'node:fs'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { execFileSync, spawn } from 'node:child_process'
import { chromium } from 'playwright'
import { preview } from 'vite'

const lengths = { hero: 6.5, flight: 7.5, night: 7.5, vista: 6.5, peaches: 6.5, moon: 5.5 }
const args = process.argv.slice(2)
const proof = args.includes('--preview')
const selected = args.filter(s => !s.startsWith('--'))
const shots = selected.length ? selected : Object.keys(lengths)
const fps = 30
const scratch = '.cache/film-scenes'
const output = 'build/film/scenes'
const width = proof ? 960 : 1920
const height = width * 9 / 16
const endpoint = '/' + randomUUID()
if (!existsSync('dist/index.html')) throw Error('Missing dist/index.html')
for (const shot of shots) if (!Object.hasOwn(lengths, shot)) throw Error('Unknown shot ' + shot)
await mkdir(scratch, { recursive: true })
await mkdir(output, { recursive: true })

// Send uncompressed RGBA over the same loopback connection, without screenshot timing or DOM.
let pipe = null
let lastFrame = -1
const server = await preview({
  preview: { host: '127.0.0.1', port: 5586 },
  plugins: [{ name: 'frame-capture', configurePreviewServer(s) {
    s.middlewares.use(async (req, res, next) => {
      if (req.url !== endpoint || req.method !== 'POST') return next()
      if (!pipe || +req.headers['content-length'] !== width * height * 4 ||
        +req.headers['frame-index'] !== lastFrame + 1 || req.headers.origin !== 'http://' + req.headers.host) {
        res.writeHead(400).end()
        return
      }
      try {
        for await (const chunk of req) if (!pipe.write(chunk)) await once(pipe, 'drain')
        ++lastFrame
        res.writeHead(204).end()
      } catch (e) { console.error(e); res.writeHead(500).end() }
    })
  }}],
})

async function stage({ width, height, endpoint }) {
  const g = window.__game
  const { avatar, renderer, cameraRig, flight, streaming, portrait, store, adventure, lore, npcs, scene } = g
  renderer._animation.stop()
  const nodeFrame = renderer._nodes.nodeFrame
  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
  ctx.imageSmoothingQuality = 'high'
  // The actor, NPCs, post process and all geometry still use the game renderer.
  // Exclude floating story indicators and pickups, which would distract from the takes.
  for (const marker of lore.markers.values()) marker.removeFromParent()
  lore.markers.clear()
  adventure.render = () => {}
  adventure.relics.pin.visible = adventure.relics.dust.visible = false
  const clouds = scene.children.filter(n => n.geometry?.attributes?.layerInfo)
  const cam = cameraRig.camera
  const head = avatar.getObjectByName('WukongHead')
  const vector = (x = 0, y = 0, z = 0) => cam.position.clone().set(x, y, z)
  const F = flight.state
  const lerp = (a, b, v) => a + (b-a)*v
  const smooth = v => v*v*(3 - 2*v)
  const sat = v => Math.max(0, Math.min(1, v))
  const setCam = (eye, to, fov, roll = 0) => {
    cam.position.set(...eye)
    cam.lookAt(...to)
    cam.rotateZ(roll)
    cam.fov = fov
    cam.updateProjectionMatrix()
  }
  let seconds = 0
  let shot = ''
  // At hundreds of metres from the camera the screen-space contact pass shows
  // visible depth quantisation on terraces. Keep contact for portraits and dolly shots.
  const updateBefore = nodeFrame.updateBeforeNode.bind(nodeFrame)
  nodeFrame.updateBeforeNode = node => {
    if (node.constructor.type === 'GTAONode') node.scale.value = (shot === 'flight' || shot === 'vista') ? .002 : 1.45
    return updateBefore(node)
  }
  let u = 0
  let t = 0
  let v = 0
  const state = (x, y, z, yaw = 0, speed = 0, grounded = false) => {
    F.pos.set(x, y, z)
    F.yaw = yaw
    F.vel.set(0, 0, -speed)
    F.grounded = grounded
    flight.resetInterpolation()
  }
  // Pose guides are absolute so the orbit never depends on wall-clock render speed.
  function path() {
    if (shot === 'hero' || shot === 'night') state(310, 280.65, 95, 0, 0, true)
    if (shot === 'flight') {
      const rise = smooth(sat((u + .015) / .46))
      const fall = smooth(sat((u - .44) / .63))
      const z = 416 - (u * 1.23 - .23*u*u)*341
      const x = 22*(1-v) - 9*Math.sin(Math.PI*u)
      state(x, 151 + 42*rise - 34*fall + .28*Math.sin(t*1.7), z,
        .06 + .061*Math.cos(u*3.14), 54)
    }
    if (shot === 'vista') state(-79 + 105*v, 202 - 42*v, -131 - 43*v)
    if (shot === 'peaches') state(-9.75 - 2.45*v, 282.04 + .89*v, 112 - 13*v)
    if (shot === 'moon') state(-756 + .7 - .84*v, 430.8, -331 + 3.1 - 1.54*v)
  }
  function lens() {
    const { x, y, z } = F.pos
    if (shot === 'hero') {
      const yaw = .30 - .53*v
      const distance = 1.85 - .936*v
      avatar.rotation.set(0, -.32 + .085*v, 0)
      const height = 281.48 + .14*v
      const dx = distance*Math.sin(yaw), dz = distance*Math.cos(yaw)
      setCam([310+dx, height-.08+.094*v, 95+dz],
        [310-.095*(1-v), height, 95], 32)
      return cam.getWorldDirection(vector()).dot(head.localToWorld(vector(0,.0069,.091)).sub(cam.position))
    }
    if (shot === 'flight') {
      const drop = smooth(sat((u - .03) / .43))
      const follow = 6.7 + 1.25*Math.sin(u*Math.PI)
      const bank = Math.sin(u*2*Math.PI)
      avatar.rotation.x = .25
      avatar.rotation.z = .106*bank
      setCam([x+1.48 - 1.76*v, y+1.04+2.65*drop-1.48*v, z+follow],
        [x-1.11*(1-v), y+1.84+.47*Math.sin(u*2*Math.PI), z-.45], 54-9*v, -.026*bank)
    }
    if (shot === 'night') {
      const d = 3.84 + 4.66*v
      const angle = -.192 + .192*v
      setCam([310+d*Math.sin(angle), 281.29+.19*v, 95+d*Math.cos(angle)],
        [310-.09*(1-v), 282.02+.19*v, 95], 51+8*v)
    }
    if (shot === 'vista') setCam([x,y,z], [3,166-4*v,-230+14*v], 50+3*v, -.036*Math.sin(v*Math.PI))
    if (shot === 'peaches') setCam([x,y,z], [x+3.15-2.2*v,283.1+.54*v,z-6], 51-8*v)
    if (shot === 'moon') {
      avatar.visible = false
      const face = vector(-756, 431.75, -331)
      setCam([x,431.36+.28*v,z],[-755.95-.08*v,431.36+.285*v,-331], 35-3*v)
      return cam.getWorldDirection(vector()).dot(face.sub(cam.position))
    }
    return 0
  }
  cameraRig.update = lens
  portrait.frame = lens
  const render = g.loop.renderers[0]
  performance.now = () => seconds * 1000
  window.take = async name => {
    shot = name
    portrait.active = shot === 'hero' || shot === 'moon'
    cameraRig.mode = shot === 'night' || shot === 'flight' ? 'third' : 'first'
    const sunPreset = shot === 'night' || shot === 'moon' ? 'moon' : 'dawn'
    store.set('settings', { ...store.get('settings'), sunPreset })
    u = v = .5
    path()
    streaming.update(F.pos)
    streaming.updateLod(F.pos)
    // For the imperial-city sweep, isolate the active layer. Restrict the clipping range
    // to the subjects in frame so the depth pass preserves distant stone relief.
    const aerial = name === 'flight' || name === 'vista'
    cam.near = name === 'vista' ? 5 : name === 'flight' ? 1.8 : .3
    for (const region of streaming.built.values()) {
      if (region.group.position.y < 279) continue
      region.group.visible = !aerial && region.visible
      for (const n of region.npcs) n.group.visible = region.group.visible
    }
    npcs.update(1/30, seconds, F.pos)
    if (shot === 'moon') {
      const lady = npcs.get('change')
      for (let i = 0; i < 200 && !lady.group.getObjectByName('moon-maiden'); i++)
        await new Promise(resolve => setTimeout(resolve, 50))
      if (!lady.group.getObjectByName('moon-maiden')) throw Error('Could not load the lunar portrait')
    }
    // Lock focal LOD for each dolly. Avoid changing roof geometry or the tree clusters mid-take.
    for (const id of ['chaoshenglou','tongmingdian','lingxiaodian','shouxingtai']) {
      streaming.built.get(id)?.group.traverse(o => {
        if (o.isLOD) { o.autoUpdate = false; o.levels.forEach(({object}, i) => object.visible = i === 0) }
      })
    }
    scene.traverse(o => {
      if (o.material?.map?.isCanvasTexture && o.geometry?.type === 'BoxGeometry') o.visible = false
    })
  }
  window.expose = async (frame, count, check) => {
    t = Math.max(0, frame)/30
    u = Math.max(0, frame)/(count-1)
    v = .57*u + .43*smooth(u)
    seconds = 120 + frame/30
    path()
    // The orchard and camera travel less than one tree row from the fixed LOD anchor.
    if (shot !== 'peaches') streaming.updateLod(F.pos)
    for (const mesh of clouds) {
      const level = mesh.geometry.attributes.position.getY(0) + 11
      const aerial = shot === 'flight' || shot === 'vista'
      // Raise the original moving cloud deck to just below the island rims.
      mesh.position.y = aerial && Math.abs(level-96)<1 ? 40 : 0
      mesh.visible = aerial ? Math.abs(level-96)<1 : F.pos.y - level > -80 && F.pos.y - level < 170
    }
    npcs.update(1/30, seconds, F.pos)
    renderer.info.reset()
    nodeFrame.update()
    nodeFrame.deltaTime = 1/30
    nodeFrame.time = seconds
    renderer.info.frame = nodeFrame.frameId
    render(1/30, 1)
    if (frame < 0) return
    ctx.drawImage(renderer.domElement, 0, 0, width, height)
    if (check) {
      const blob = await canvas.convertToBlob({ type:'image/jpeg', quality:.95 })
      return await new Promise(resolve => {
        const f = new FileReader()
        f.onload = () => resolve(f.result.split(',')[1])
        f.readAsDataURL(blob)
      })
    }
    const pixels = ctx.getImageData(0, 0, width, height).data
    let luminance = 0
    for (let i = 0; i < pixels.length; i += 4132) luminance += pixels[i+1]
    if (luminance < 3500) throw Error('Black frame at ' + frame)
    const response = await fetch(endpoint, { method: 'POST', headers: { 'frame-index': String(frame) }, body: pixels })
    if (!response.ok) throw Error('Encoder lost frame ' + frame)
  }
  return { backend: store.get('backend'), tier: store.get('tier'), w: renderer.domElement.width, h: renderer.domElement.height }
}

let browser
let child
try {
  browser = await chromium.launch({ channel: process.env.TG_BROWSER || 'chrome',
    args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist','--enable-gpu','--mute-audio',
      '--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling'] })
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: proof ? 1 : 1.5 })
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror', e => { errors.push(e); console.error(e.message) })
  page.on('console', m => { if (m.type() === 'error') { errors.push(m.text()); console.error(m.text().slice(0,500)) } })
  await page.goto(server.resolvedUrls.local[0]+'?quality=high&autoenter=1')
  const total = JSON.parse(readFileSync('content/places.json','utf8')).places.length
  await page.waitForFunction(n => window.__game?.streaming.built.size === n && document.querySelector('#boot').inert, total)
  console.log(await page.evaluate(stage, { width, height, endpoint }))
  for (const name of shots) {
    const started = Date.now()
    const count = Math.round(lengths[name]*fps)
    await page.evaluate(name => window.take(name), name)
    await page.evaluate(async count => {
      for (let i = -12; i < 0; i++) await window.expose(i, count, true)
    }, count)
    if (proof) {
      for (const n of [0,.25,.5,.75,1]) {
        const data = await page.evaluate(([frame,count]) => window.expose(frame,count,true),[Math.round(n*(count-1)),count])
        await writeFile(scratch+'/'+name+'-'+n*100+'.jpg', Buffer.from(data,'base64'))
      }
    } else {
      const tmp = scratch+'/'+name+'.mp4'
      lastFrame = -1
      child = spawn('ffmpeg', ['-hide_banner','-loglevel','error','-y', '-f','rawvideo','-pixel_format','rgba',
        '-video_size',width+'x'+height,'-framerate',String(fps),'-i','pipe:0','-an','-vf',
        'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','14',
        '-preset','fast','-threads','8','-g','60','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
        '-movflags','+faststart',tmp], {stdio:['pipe','ignore','inherit'], windowsHide:true})
      pipe = child.stdin
      const done = once(child,'close')
      for (let i = 0; i < count; i+=30) {
        await page.evaluate(async ([i,count]) => {
          for (let j = i; j < Math.min(count,i+30); j++) await window.expose(j,count,false)
        },[i,count])
        console.log(name,lastFrame+1,'/',count,Math.round((Date.now()-started)/1000)+'s')
      }
      pipe.end(); pipe = null
      const [code] = await done
      child = null
      if (code !== 0 || lastFrame + 1 !== count) throw Error('Encoding failed')
      const meta = JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',tmp])).streams[0]
      if (meta.codec_name !== 'h264' || meta.width !== width || meta.height !== height ||
        +meta.nb_frames !== count || meta.avg_frame_rate !== '30/1') throw Error('Unexpected video format')
      await rename(tmp,output+'/'+name+'.mp4')
    }
    if (errors.length) throw errors[0]
    console.log('ready', name, ((Date.now()-started)/1000).toFixed(1)+'s')
  }
} finally {
  child?.kill()
  await browser?.close()
  await server.close()
}

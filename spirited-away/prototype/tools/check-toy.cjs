// node tools/check-toy.cjs <unpacked Toy directory> [--webkit]
// Exercise the actual ZIP contents. The host and the iframe have distinct origins.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const safari = process.argv.includes('--webkit')
const cache = path.resolve(__dirname, '../../.cache/playwright')
if (safari && !process.env.PLAYWRIGHT_BROWSERS_PATH && fs.existsSync(cache))
  process.env.PLAYWRIGHT_BROWSERS_PATH = cache
const {chromium, webkit} = require('playwright')
const sdk = 'https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js'
const bvid = 'BV1Z6CRz1EQc'
const prefix = '/toy/slug'
const mime = {'.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.json':'application/json',
  '.jpg':'image/jpeg', '.webp':'image/webp', '.png':'image/png', '.mp3':'audio/mpeg'}

function staticFiles(root) {
  return (req, res) => {
    try {
      const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      if (!name.startsWith(prefix + '/')) throw Error('Missing Toy prefix')
      const file = fs.realpathSync(path.resolve(root, '.' + name.slice(prefix.length)))
      if (!file.startsWith(root + path.sep) || !fs.statSync(file).isFile()) throw Error('Bad path')
      const data = fs.readFileSync(file)
      // WebKit probes audio with a two-byte request before starting playback.
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
      const start = range ? Number(range[1]) : 0
      const end = Math.min(range?.[2] ? Number(range[2]) : data.length - 1, data.length - 1)
      if (start > end) return res.writeHead(416).end()
      res.setHeader('Access-Control-Allow-Origin', '*')
      res.setHeader('Accept-Ranges', 'bytes')
      res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream')
      res.setHeader('Content-Length', end - start + 1)
      if (range) res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + data.length)
      res.writeHead(range ? 206 : 200).end(data.subarray(start, end + 1))
    } catch {
      res.writeHead(404).end()
    }
  }
}

async function serve(handler, servers) {
  const server = http.createServer(handler)
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
  servers.push(server)
  return 'http://127.0.0.1:' + server.address().port
}

function sdkStub() {
  const listeners = new Set()
  const probe = window.toyProbe = {
    navigations: [], reads: 0, safeArea: {top: 98, right: 0, bottom: 84, left: 0},
    resize(area) {
      this.safeArea = area
      for (const listener of listeners) listener({safeArea: area})
      return listeners.size
    }
  }
  window.toy = {
    isSupport: async name => ['getContainerState','onContainerChange','navigate','saveImageToAlbum'].includes(name),
    saveImageToAlbum: async ({base64Data}) => {
      probe.savedCard = {length:base64Data.length, prefix:base64Data.slice(0,11)}
      return {localPath:'simulation'}
    },
    getContainerState: async () => {
      probe.reads++
      return {safeArea: probe.safeArea}
    },
    onContainerChange(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    navigate: async ({type, id}) => probe.navigations.push({type, id})
  }
}

async function layout(page, frame, width, height, safeArea, touch) {
  await page.setViewportSize({width, height})
  await frame.waitForFunction(([w, h]) => innerWidth === w && innerHeight === h, [width, height])
  if (safeArea)
    assert(await frame.evaluate(area => window.toyProbe.resize(area), safeArea), 'Missing onContainerChange')
  const issues = await frame.evaluate(async mobile => {
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    const {left, right, top, bottom} = window.toyProbe.safeArea
    const ids = ['place','raceBtn','journal','collectionBtn','audioBtn','moreTools']
    if (mobile) ids.push('joystick','mobileRun')
    const boxes = ids.map(id => document.getElementById(id).getBoundingClientRect())
    return ids.flatMap((id, i) => {
      const a = boxes[i]
      const clipped = !a.width || !a.height || a.left < left - .5 || a.top < top - .5 ||
        a.right > innerWidth - right + .5 || a.bottom > innerHeight - bottom + .5
      const other = boxes.findIndex((b,j) => j !== i && a.right > b.left && b.right > a.left &&
        a.bottom > b.top && b.bottom > a.top)
      return clipped || other >= 0 ? [{id, clipped, overlap: ids[other], box: a.toJSON()}] : []
    })
  }, touch)
  assert.deepEqual(issues, [], 'Clipped/overlapping HUD at ' + width + 'x' + height + ' ' + JSON.stringify(issues))
  const image = await page.screenshot({clip: {x: Math.floor(width/2)-90, y: Math.floor(height/2)-52, width: 180, height: 104}, scale:'css'})
  assert(image.length > 3500, 'Blank frame at ' + width + 'x' + height)
}

async function smoke(browser, host, game, name) {
  const mobile = name === 'phone'
  const viewport = name === 'desktop' ? {width: 1280, height: 760} : {width: 390, height: 844}
  // In an opaque origin even reading navigator.serviceWorker is forbidden.
  // Playwright's worker-blocking shim would itself throw there.
  const context = await browser.newContext({viewport, isMobile:mobile, hasTouch:mobile, serviceWorkers:mobile?'allow':'block'})
  const errors = []
  const outer = host + '/' + name
  await context.route('**/*', route => {
    const url = route.request().url()
    if (url === sdk) return route.fulfill({contentType:'text/javascript', body:'(' + sdkStub.toString() + ')()'})
    if (url === outer || url.startsWith(game + '/')) return route.continue()
    errors.push('Blocked request ' + url)
    return route.abort()
  })
  await context.routeWebSocket('**/*', ws => {errors.push('Blocked socket ' + ws.url()); return ws.close()})
  function observeVoice() {
    // Observe time advancing in real media elements, including off-DOM voice clips.
    window.playedAudio = []
    window.Audio = new Proxy(window.Audio, {
      construct(Audio, args) {
        const a = new Audio(...args)
        a.addEventListener('timeupdate', () => {
          if (a.currentTime > .04 && !window.playedAudio.includes(a.src)) window.playedAudio.push(a.src)
        })
        return a
      }
    })
  }
  const page = await context.newPage()
  page.setDefaultTimeout(18000)
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => {if (m.type() === 'error') errors.push(m.text().slice(-300))})
  page.on('response', r => {if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())})
  try {
    await page.goto(outer, {waitUntil:'domcontentloaded'})
    const frame = await (await page.waitForSelector('iframe')).contentFrame()
    assert(frame, 'Toy iframe missing')
    await frame.waitForURL(game + '/index.html', {waitUntil:'domcontentloaded', timeout:35000})
    const hit = selector => mobile ? frame.tap(selector) : frame.click(selector)
    const race = action => '[data-race="' + action + '"]'
    await frame.waitForSelector('#waypoint', {timeout:35000})
    await frame.waitForFunction(() => window.toyProbe?.reads > 0)
    await frame.evaluate(observeVoice)
    const blocked = await frame.evaluate(() => {
      try {localStorage.setItem('toy-test','1');localStorage.removeItem('toy-test');return false}
      catch {return true}
    })
    assert.equal(blocked, mobile, 'Unexpected sandbox storage availability')
    if (name !== 'desktop') {
      await layout(page,frame,390,844,null,mobile)
      await layout(page,frame,320,568,{top:108,bottom:84,left:0,right:0},mobile)
      await hit('#moreTools')
      await hit('#toyFilm')
      await frame.waitForFunction(() => window.toyProbe.navigations.length > 0)
      assert.deepEqual(await frame.evaluate(() => window.toyProbe.navigations), [{type:'video',id:bvid}])
      if (await frame.isVisible('#travelTools')) await hit('#moreTools')
      await layout(page,frame,667,375,{top:44,bottom:32,left:28,right:10},mobile)
      await layout(page,frame,390,844,{top:98,bottom:84,left:0,right:0},mobile)
    } else {
      const box = await frame.locator('#waypoint span').boundingBox()
      await page.mouse.move(box.x+box.width/2, box.y+box.height/2)
      await page.mouse.down()
      try {await frame.waitForSelector('#act')} finally {await page.mouse.up()}
      await hit('#act')
      await hit('dialog.event [data-continue]')
      await frame.waitForFunction(() => document.querySelector('#way').innerText.includes('追上'))
    }
    await hit('#journal')
    assert.equal(await frame.locator('dialog.notebook [data-chapter]').count(), 8)
    if (blocked) assert.match(await frame.innerText('dialog.notebook'), /进度只在本次打开时有效/)
    await hit('#toShift')
    await hit('[data-turn="0"]')
    await hit('#close')
    await hit('#moreTools')
    await hit('#shiftBtn')
    assert.match(await frame.innerText('.nsStatus'), /第\s*2\s*\//)
    await hit('#close')
    await hit('#audioBtn')
    await hit('[data-say="warn"]')
    await frame.waitForFunction(() => window.playedAudio.some(url => /\/warn(?:\.[\da-f]{8})?\.mp3$/i.test(url)))
    await frame.waitForFunction(() => document.querySelector('#trackSeek')?.valueAsNumber > .05)
    await hit('#muteGame')
    assert.equal(await frame.innerText('#muteGame'), '开启声音')
    await hit('#muteGame')
    await hit('#close')
    await hit('#journal')
    await hit('#toRace')
    await hit(race('course1'))
    await hit(race('start'))
    await frame.waitForSelector('[data-phase=run]')
    if (mobile) await hit(race('right'))
    else await page.keyboard.press('ArrowRight')
    await hit(race('boost'))
    await frame.waitForFunction(() => document.querySelector('#rBoost')?.textContent.length > 2)
    await hit(race('pause'))
    await hit(race('exit'))
    await frame.waitForSelector('#hud')
    if (name === 'desktop') {
      await frame.evaluate(() => localStorage.setItem('kohaku.collection.7',
        JSON.stringify({found:{bell:1,clover:1,shell:1,fish:1}})))
      await frame.goto(game + '/index.html')
      await frame.waitForSelector('#waypoint')
      assert.match(await frame.innerText('#way'), /追上/)
      await hit('#moreTools')
      await hit('#shiftBtn')
      assert.match(await frame.innerText('.nsStatus'), /第\s*2\s*\//)
      await hit('#close')
      await hit('#collectionBtn')
      await hit('[data-tab="2"]')
      await hit('[data-post="0"]')
      await hit('#savePost')
      await frame.waitForFunction(() => window.toyProbe.savedCard?.length > 5000)
      const card = await frame.evaluate(() => window.toyProbe.savedCard)
      assert(card.length < 5000000 && card.prefix === 'data:image/')
      assert.match(await frame.innerText('#savePost'), /已保存/)
      await hit('#close')
      await hit('#moreTools')
      await hit('#film')
      await frame.waitForFunction(() => document.querySelector('#still')?.naturalWidth > 0)
      assert.match(await frame.innerText('dialog'), /旅途相册/)
      assert(!/原片对照|动画剧照/.test(await frame.innerText('dialog')))
    }
    assert.deepEqual(errors, [])
    console.log(name + ' OK — journal, night shift, audio, race, ' +
      (mobile ? 'no storage' : 'storage') + (name === 'desktop' ? ', story reload' : ', insets and video'))
  } catch (e) {
    console.error(name, errors)
    throw e
  } finally {await context.close()}
}

async function main() {
  const folder = process.argv.slice(2).find(arg => !arg.startsWith('--'))
  assert(folder, 'Usage: node tools/check-toy.cjs <unpacked Toy directory> [--webkit]')
  const root = fs.realpathSync(folder)
  assert(fs.statSync(path.join(root,'index.html')).isFile())
  const servers = []
  let browser
  try {
    const game = await serve(staticFiles(root), servers) + prefix
    const host = await serve((req,res) => {
      const sandbox = req.url === '/phone' ? 'allow-scripts' : 'allow-scripts allow-same-origin'
      res.writeHead(200, {'Content-Type':'text/html'}).end(
        '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<style>iframe{position:fixed;inset:0;border:0;width:100%;height:100%}</style>' +
        '<iframe sandbox="' + sandbox + '" allow="autoplay" src="' + game + '/index.html"></iframe>')
    }, servers)
    browser = safari ? await webkit.launch() : await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
    for (const name of safari ? ['phone'] : ['desktop','phone','preview'])
      await smoke(browser, host, game, name)
  } finally {
    for (const server of servers) {server.close();server.closeAllConnections()}
    await browser?.close()
  }
}
main().catch(e => {console.error(e);process.exitCode=1})

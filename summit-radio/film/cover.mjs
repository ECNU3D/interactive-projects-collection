// The two covers for Bilibili: node film/cover.mjs
import { chromium } from 'playwright'
import fs from 'node:fs'
const pic = 'data:image/png;base64,' + fs.readFileSync('media/raw/title-wide.png').toString('base64'), b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage()
for (const [name, w, h, z] of [['16x9', 1920, 1080, 1], ['4x3', 1440, 1080, .94]]) {
  await p.setViewportSize({ width: w, height: h }); await p.setContent(`<style>*{margin:0;box-sizing:border-box}body{width:${w}px;height:${h}px;overflow:hidden;background:url(${pic}) ${name === '4x3' ? '72%' : '50%'} 50%/cover;font-family:"Microsoft YaHei";color:#fff}
  .s{position:absolute;inset:0;background:linear-gradient(90deg,rgba(4,8,14,.72),rgba(4,8,14,.35) 55%,transparent 75%)}.in{position:absolute;left:${name === '4x3' ? 64 : 96}px;top:0;height:100%;display:flex;flex-direction:column;justify-content:center;zoom:${z}}
  h1{font:800 148px/1.2 "Noto Serif SC";text-shadow:0 6px 40px #000}h1 b{color:#ffc46a;font-weight:800}.me,.him{font-size:46px;font-weight:700;padding:20px 32px;border-radius:16px;width:max-content;box-shadow:0 10px 30px rgba(0,0,0,.5)}.me{background:#2d3b49;margin:52px 0 20px 0}.him{background:rgba(9,13,18,.86);color:#ffe2b0;border:2px solid #7a5a2a}small{display:block;font-size:26px;font-weight:400;color:#b8c4cf;margin-bottom:4px}</style>
  <div class="s"></div><div class="in"><h1>用一台电台<br>救 <b>AI</b> 下山</h1><div class="me"><small>你</small>我叫大橘，是一只猫</div><div class="him"><small>被困的登山者</small>猫爪子怎么按的通话键？</div></div>`)
  await p.waitForTimeout(500); await p.screenshot({ path: `film/bilibili/封面-${name}.jpg`, type: 'jpeg', quality: 92 })
}
await b.close()

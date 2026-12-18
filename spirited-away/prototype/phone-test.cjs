// Only bind loopback during automated testing.
const {start}=require('./phone.cjs')
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const server=await start(true,0)
 try{
  const [game]=server.links
  const p=await b.newPage({viewport:{width:1000,height:780}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(server.home)
  assert.equal(await p.locator('a').getAttribute('href'),game)
  const size=await p.locator('svg').boundingBox()
  assert(size.width>170&&size.width===size.height)
  if(process.argv.includes('--shots')){
   const dir=path.resolve(__dirname,'../.cache')
   fs.mkdirSync(dir,{recursive:true})
   await p.locator('svg').screenshot({path:path.join(dir,'phone-qr.png')})
   fs.writeFileSync(path.join(dir,'phone-expected.txt'),game)
  }
  assert.equal((await fetch(server.home+'game.js')).status,404)
  assert.equal((await fetch(game+'src/main.js')).status,404)
  const sample=await fetch(game+'audio/bg_rail.mp3',{headers:{range:'bytes=1000-1249'}})
  assert.equal(sample.status,206)
  assert.equal((await sample.arrayBuffer()).byteLength,250)
  await p.click('a');await p.waitForSelector('#waypoint')
  await p.click('#audioBtn');await p.click('[data-song=rail]')
  await p.waitForFunction(()=>document.querySelector('#trackSeek').max>100)
  await p.click('#close');await p.click('#raceBtn')
  await p.waitForSelector('[data-race=start]')
  await p.click('[data-race=exit]')
  await p.click('#journal')
  await p.locator('.journalBanner img').evaluate(i=>i.decode())
  assert.deepEqual(errors,[])
  console.log('Phone launcher: loopback QR, game, audio range, still and LAN file list passed.')
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

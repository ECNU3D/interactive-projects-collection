// Run with node tools/arranged.cjs. No audio file is written.
const fs=require('node:fs'), path=require('node:path')
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),path.resolve(__dirname,'../../tiangong')]}))
const source=name=>fs.readFileSync(path.resolve(__dirname,'../src',name+'.js'),'utf8')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try {
    const page=await browser.newPage()
    const results=await page.evaluate(async ([notes,player])=>{
      const url=s=>URL.createObjectURL(new Blob([s],{type:'text/javascript'}))
      const data=url(notes)
      const {Arranged,arrangements}=await import(url(player.replaceAll('./notes.js',data)))
      const score={}, band=new Arranged(score), rows=[]
      if(band.play('B04'))throw Error('played without a context')
      for(const id in arrangements){
        const rate=24000, duration=24
        const c=score.ctx=new OfflineAudioContext(2,rate*duration,rate)
        score.musicBus=c.createGain()
        score.musicBus.connect(c.destination)
        if(!band.play(id))throw Error('unable to schedule '+id)
        const part=band.part
        band.play(id)
        if(part!==band.part)throw Error('restarted '+id)
        band._queue(part,0,duration)
        const audio=await c.startRendering(), signal=audio.getChannelData(0)
        let peak=0,sum=0
        for(const v of signal){peak=Math.max(peak,Math.abs(v));sum+=v*v}
        const rms=Math.sqrt(sum/signal.length)
        if(!Number.isFinite(sum)||peak>=1||rms<.005)throw Error('bad levels '+id+' '+peak+' '+rms)
        rows.push({id,events:part.notes.length,peak:peak.toFixed(3),rms:rms.toFixed(4),cache:band.bank.size})
        band.stop()
      }
      const c=score.ctx=new OfflineAudioContext(2,96000,24000)
      score.musicBus=c.createGain();score.musicBus.connect(c.destination)
      band.play('B04')
      const p=band.part
      p.origin=1-p.length
      p.index=p.notes.length-1
      band._queue(p,0,4)
      if(p.origin<.99||p.index===0)throw Error('loop failed')
      await c.startRendering()
      band.stop()
      return rows
    },[source('notes'),source('arranged')])
    console.table(results)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

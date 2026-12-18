// Offline road and dialogue checks for the packaged --test build.
// One clean profile, six separate walks from the plaza in each realm.
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}))
const url=pathToFileURL(path.resolve(__dirname,'../本地素材库/游戏验收/旷野测试/index.html')).href

async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:900,height:540}})
  page.setDefaultTimeout(45000)
  page.on('pageerror',e=>{console.error(e);process.exitCode=1})
  page.on('requestfailed',r=>{console.error(r.url(),r.failure());process.exitCode=1})
  page.on('console',m=>{if(m.text().startsWith('ROADS'))console.log(m.text())})
  await page.context().setOffline(true)
  await page.goto(url)
  await page.click('#start')
  await page.waitForSelector('#talk:visible')

  const results=[]
  for(let level=1;level<=7;level++){
    if(level>1)await page.evaluate(l=>lab.prepare(l),level)
    await page.waitForFunction(l=>lab.snapshot.level===l&&lab.snapshot.view==='talk',level)
    await page.keyboard.press('e')
    await page.waitForSelector('#hud:visible')
    const layer=await page.evaluate(walkLayer,level)
    results.push(...layer)
    console.log('ROADS level',level,'visited',layer.filter(r=>r.lit).length,'talk',layer.filter(r=>r.talk).length)
  }
  const ok=results.filter(r=>!r.error&&r.lit&&r.talk&&r.fresh&&r.plaza)
  console.log(JSON.stringify({routes:results.length,pass:ok.length,visited:results.filter(r=>r.lit).length,talked:results.filter(r=>r.talk).length,
      distance:Math.round(results.reduce((s,r)=>s+r.walked,0)),onRoad:Math.round(results.reduce((s,r)=>s+r.road,0)),
      failed:results.filter(r=>!ok.includes(r))}))
  if(results.length!==42||ok.length!==42)process.exitCode=1
 }finally{await browser.close()}
}

function walkLayer(level){
    const a=globalThis.lab,{world,field,player,puzzle,foes}=a.raw
    const pos=()=>player.pos,d=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
    const tap=k=>{a.keyOn(k);a.up(k)}
    const results=[]
    // Same road-biased A* as qa-walk.cjs, including side quest objects.
    // Half-metre navigation grid. Road centres are preferred, while rotated
    // shop fronts use the same local-space footprint as the player capsule.
    const H=1252,N=H*2+1,addr=(x,z)=>Math.round(x*2+H)+N*Math.round(z*2+H)
    const at=k=>({x:(k%N-H)/2,z:(Math.floor(k/N)-H)/2})
    const cost=new Uint8Array(N*N).fill(56)
    function stamp(x,z,r,w){
      for(let j=Math.ceil(2*(z-r));j<=2*(z+r);j++)for(let i=Math.ceil(2*(x-r));i<=2*(x+r);i++){
        if((i/2-x)**2+(j/2-z)**2>r*r||Math.abs(i)>H||Math.abs(j)>H)continue
        const k=i+H+(j+H)*N
        cost[k]=Math.min(cost[k],w)
      }
    }
    for(const s of [...field.posts,{x:0,z:0}])stamp(s.x,s.z,54,17)
    for(const road of world.roads){
      let last=road.line[0]
      for(let [x,z]of road.line){
        for(let t=0;t<1;t+=.2){
          const u=x*t+last[0]*(1-t),v=z*t+last[1]*(1-t)
          stamp(u,v,road.width*.5,11);stamp(u,v,1,10)
        }
        last=[x,z]
      }
    }
    const onRoad=cost.map(w=>w<=11?1:0)
    for(const o of [...world.obstacles,...field.blocks]){
      if(!o.halfW){stamp(o.x,o.z,o.r+.93,0);continue}
      const c=Math.cos(o.a||0),s=Math.sin(o.a||0),r=Math.hypot(o.halfW,o.halfD)+1
      for(let j=Math.ceil(2*(o.z-r));j<=2*(o.z+r);j++)for(let i=Math.ceil(2*(o.x-r));i<=2*(o.x+r);i++){
        let x=i/2-o.x,z=j/2-o.z
        const dx=Math.max(0,Math.abs(x*c-z*s)-o.halfW),dz=Math.max(0,Math.abs(x*s+z*c)-o.halfD)
        if(dx*dx+dz*dz<.93*.93)cost[i+H+(j+H)*N]=0
      }
    }
    for(const o of puzzle.points)stamp(o.x,o.z,a.snapshot.level===5?2.11:1.58,0)
    stamp(-4,12,1.56,0)
    for(let j=-H;j<=H;j++){
      const edge=Math.sqrt(Math.max(0,1242**2-j*j))|0
      cost.fill(0,(j+H)*N,(j+H)*N+H-edge)
      cost.fill(0,(j+H)*N+H+edge+1,(j+H+1)*N)
    }
    const prev=new Int32Array(cost.length),best=new Float32Array(cost.length),seen=[]
    function route(goal,near){
      for(const k of seen)best[k]=0
      seen.length=0
      const src=addr(pos().x,pos().z)
      const heap=[]
      function push(k,score){
        let i=heap.length
        while(i){let j=(i-1)>>1;if(heap[j][1]<=score)break;heap[i]=heap[j];i=j}
        heap[i]=[k,score]
      }
      function pop(){
        const first=heap[0],last=heap.pop()
        if(heap.length){
          let i=0
          for(;;){
            let j=i*2+1
            if(j>=heap.length)break
            if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++
            if(heap[j][1]>=last[1])break
            heap[i]=heap[j];i=j
          }
          heap[i]=last
        }
        return first[0]
      }
      best[src]=1;seen.push(src);push(src,0)
      while(heap.length){
        const k=pop()
        if(d(at(k),goal)<=near){
          let line=[]
          for(let node=k;node!==src;node=prev[node])line.push(node)
          return line.reverse()
        }
        for(const step of [1,-1,N,-N,N+1,N-1,-N+1,-N-1]){
          const m=k+step,diag=step!==1&&step!==-1&&Math.abs(step)!==N
          if(!cost[m])continue
          if(diag&&(!cost[k+Math.sign(step)*N]||!cost[k+step-Math.sign(step)*N]))continue
          let g=Math.fround(best[k]+cost[m]*(diag?Math.SQRT2:1))
          if(best[m]&&g>=best[m])continue
          if(!best[m])seen.push(m)
          best[m]=g;prev[m]=k;push(m,g+20*d(at(m),goal))
        }
      }
      throw Error('No route to '+goal.x+','+goal.z)
    }

    for(const town of field.posts){
      field.travel(-1)
      const r={level,i:town.i,place:town.place,npc:town.name,plaza:d(pos(),{x:0,z:18})<.01,fresh:!field.rec.visited.includes(town.i),walked:0,road:0,lit:false,talk:false,attacks:0}
      const goal=town.pos
      let frames=0
      const close=()=>a.nearest()?.text==='与'+town.name+'交谈'
      function step(point,attack){
        if(++frames>3500||a.snapshot.view!=='game')throw Error('Stopped '+a.snapshot.view)
        const before={x:pos().x,z:pos().z}
        const k=attack?'j':'w'
        if(!attack)a.view(Math.atan2(before.x-point.x,before.z-point.z),.3)
        else if(!player.remaining)r.attacks++
        if(!attack)a.keyOn('shift')
        a.keyOn(k);a.tick(.05);a.up(k);a.up('shift')
        const moved=d(before,pos())
        r.walked+=moved
        if(onRoad[addr(pos().x,pos().z)])r.road+=moved
      }
      try{
        if(!r.plaza||!r.fresh)throw Error('Expected plaza spawn and unvisited destination')
        for(let round=0;round<10&&!close();round++){
          const line=route(goal,1.79)
          if(!line.length)throw Error('NPC interaction obscured by '+a.nearest()?.text)
          let replan=false
          for(const k of line){
            const point=at(k)
            let tries=0
            while(d(pos(),point)>.377&&!close()){
              const opponent=foes.find(f=>f.hp>0&&!f.dormant&&d(f.pos,pos())<3.68&&Math.abs(f.pos.y-pos().y)<2.5)
              if(opponent){
                while(opponent.hp>0&&d(opponent.pos,pos())<4.05)step(null,true)
                replan=true;break
              }
              if(++tries>20){
                // A local detour on a temporary copy of the planning cost field.
                stamp(point.x,point.z,.71,0);replan=true;break
              }
              step(point,false)
            }
            if(replan||close())break
          }
        }
        if(!close())throw Error('Cannot reach conversation')
        tap('e')
        r.talk=a.snapshot.view==='talk'&&document.querySelector('#who').textContent===town.name
        if(a.snapshot.view==='talk')tap('e')
        if(a.snapshot.view==='panel')tap('escape')
        if(a.snapshot.view!=='game')throw Error('Dialogue did not close')
      }catch(e){r.error=e.message}
      r.lit=field.rec.visited.includes(town.i)
      r.distance=+d(pos(),goal).toFixed(2)
      r.walked=+r.walked.toFixed(1);r.road=+r.road.toFixed(1)
      r.hp=player.hp;r.seconds=frames/20
      console.log('ROADS',JSON.stringify(r));results.push(r)
    }
    return results
}
run().catch(e=>{console.error(e);process.exitCode=1})



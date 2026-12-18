// Offline walking regression. A fresh Playwright profile uses the packaged test build.
// Input is limited to forward movement, turning the view, interaction and sword attacks.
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
  page.on('console',m=>{if(m.text().startsWith('WALK'))console.log(m.text())})
  await page.context().setOffline(true)
  await page.goto(url)
  await page.click('#start')
  await page.waitForSelector('#talk:visible')
  await page.keyboard.press('e')
  await page.waitForSelector('#hud:visible')
  const result=await page.evaluate(()=>{
    const a=globalThis.lab, {world,field,player,puzzle,foes}=a.raw
    const pos=()=>player.pos,d=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
    const tap=k=>{a.keyOn(k);a.up(k)}
    let frames=0,walked=0,roadMeters=0
    const report=label=>console.log('WALK',label,JSON.stringify({
      x:+pos().x.toFixed(1),z:+pos().z.toFixed(1),hp:player.hp,seconds:+(frames/30).toFixed(1),
      meters:Math.round(walked),view:a.snapshot.view,state:a.snapshot.state
    }))
    const check=(v,why)=>{if(!v){report('STOP');throw Error(why+' / '+a.snapshot.task+' / '+document.querySelector('#panel').innerText.slice(0,120))}}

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
    const tick=()=>{a.tick(1/30);frames++}
    function forward(p){
      const before={x:pos().x,z:pos().z}
      a.view(Math.atan2(before.x-p.x,before.z-p.z),.32)
      if(a.snapshot.state!=='arena')a.keyOn('shift')
      a.keyOn('w');tick();a.up('w');a.up('shift')
      if(a.snapshot.state!=='arena'){
        const step=d(before,pos());walked+=step
        if(onRoad[addr(pos().x,pos().z)])roadMeters+=step
      }
    }
    function walk(goal,near=.75,guard=null){
      const line=route(goal,near)
      for(let k of line){
        const p=at(k)
        let limit=35
        while(d(pos(),p)>.31){
          const hostile=foes.find(f=>f.side&&!f.dormant&&f.hp>0&&d(pos(),f.pos)<3.58&&Math.abs(pos().y-f.pos.y)<2)
          if(hostile)fight(hostile)
          if(guard&&d(pos(),guard.pos)<3.2)return
          check(--limit>0,'Blocked at '+JSON.stringify(p))
          forward(p)
        }
      }
    }
    report('出生')
    check(!a.snapshot.data.solved&&!field.rec.visited.length&&!a.snapshot.data.defeated.length,'Expected fresh profile')
    for(const i of [1,2]){
      const point=puzzle.points[i]
      walk(point,1.99)
      check(a.nearest()?.text===point.label,'Wrong station '+point.label)
      report(point.label)
      tap('e');tick()
    }
    check(a.snapshot.data.solved,'Balance unsolved')
    report('中央机关完成')
    function fight(f,boss=false){
      const range=boss?5:3.3
      for(let i=0;i<(boss?1600:330)&&f.hp>0;i++){
        check(a.snapshot.view==='game','Fight interrupted')
        if(d(pos(),f.pos)>range){forward(f.pos);continue}
        if(boss&&player.en>=100&&!player.remaining)tap('q')
        else a.keyOn('j')
        tick();a.up('j')
      }
      check(f.hp<=0,'Guard still alive')
      for(let k=0;k<24;k++)tick()
    }
    for(const guard of foes.filter(f=>!f.side&&!f.big)){
      const town=field.posts.find(s=>s.place===guard.town)
      walk(guard.home,2.1,guard)
      check(field.rec.visited.includes(town.i),'Missed '+town.place)
      report('步行抵达 '+town.place)
      fight(guard);report('击败 '+town.place+' 守卫')
    }
    check(a.snapshot.data.defeated.length===2&&a.snapshot.state==='bridge','Bridge still closed')
    walk({x:0,z:-618})
    report('北门')
    check(Math.abs(pos().x)<3.4&&pos().z<-616,'Missed north gate')
    for(let n=0;n<130&&a.snapshot.state!=='arena';n++)forward({x:0,z:-642})
    check(a.snapshot.state==='arena'&&a.snapshot.view==='panel','No arena transition')
    tap('enter')
    for(let n=0;n<120&&a.snapshot.view==='reveal';n++)tick()
    check(a.snapshot.view==='game'&&a.raw.boss.hp>0,'Summoning did not finish')
    report('首领战')
    fight(a.raw.boss,true)
    for(let n=0;n<60&&a.snapshot.view==='game';n++)tick()
    check(a.snapshot.data.won>=1,'Missing chapter victory')
    report('首领战胜利')
    return {visited:field.rec.visited,routeMeters:Math.round(walked),onRoadMeters:Math.round(roadMeters),bossHP:a.raw.boss.hp,won:a.snapshot.data.won}
  })
  console.log('PASS',JSON.stringify(result))
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})



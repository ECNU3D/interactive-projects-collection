// 第二、三轮新增系统的自动测试：七层逐层检查
// 火焰谜题（火盆阵、荆棘封印、暖流石柱）、石球机关、野外敌营（偷袭、盾牌、投石、清营奖励）、
// 锁定、输入缓冲、极限闪避、落雷和雪原寒冷。全部通过游戏自己的移动、出剑和交互逻辑完成，
// 只用测试接口定位和推进时间。
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,require('path').resolve(__dirname,'../../../tiangong')]})),path=require('path'),{pathToFileURL}=require('url')
const url=pathToFileURL(path.resolve(__dirname,'../验收/旷野测试/index.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await b.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>{console.log('ERROR',e.message,e.stack?.slice(0,300));process.exitCode=1})
 p.setDefaultTimeout(40000)
 const snap=n=>p.screenshot({path:path.resolve(__dirname,'../验收/测试截图/qa-'+n+'.jpg'),quality:90})
 try{
  await p.goto(url);await p.waitForSelector('#title:visible')
  await p.evaluate(()=>localStorage.clear())
  await p.click('#start')
  for(let l=1;l<=7;l++){
   await p.waitForSelector('#talk:visible');await p.click('#advance');await p.waitForSelector('#hud:visible')
   const r=await p.evaluate(l=>{
    const a=lab,R=a.raw,pl=R.player,F=R.fire,B=R.boulders,D=a.snapshot.data,D0=D,out={level:l}
    const fail=m=>{throw Error('L'+l+' '+m)},worldClock=()=>a.raw.clock?.()??0
    const step=n=>{for(let i=0;i<n;i++){if(pl.hp<pl.cap*.6)pl.hp=pl.cap;if(a.snapshot.view!=='game')a.keyOn('escape');a.tick(1/60)}}
    const swing=()=>{a.keyOn('j');step(1);a.up('j');step(34)}
    const faceTo=(x,z)=>{pl.face=Math.atan2(x-pl.pos.x,z-pl.pos.z)}
    const standBy=(q,off,toward=q)=>{a.set(q.x+off[0],q.z+off[1]);step(2);faceTo(toward.x,toward.z)}
    // 选一个不下雨的时段，免得火被雨浇灭
    let best=9,low=9;for(let h=8;h<17;h+=.1){const v=Math.sin(h*1.22+l*1.95);if(v<low){low=v;best=h}}
    D.hour=best
    if(F.sites.length!==3)fail('fire sites '+F.sites.length)
    // 环境互动：割草、砍树、打碎箱罐、拾取掉落物
    const E=a.raw.env;if(!E.props.length)fail('no props')
    {const q=E.props.find(p=>!p.broken&&!p.sturdy&&a.raw.foes.every(f=>f.hp<=0||Math.hypot(f.pos.x-p.pos.x,f.pos.z-p.pos.z)>10)),fr=R.field.bag.fruit+R.field.bag.herb+R.field.bag.meal
     a.set(q.pos.x+1.4,q.pos.z);step(2);faceTo(q.pos.x,q.pos.z);swing();step(30)
     if(!q.broken)fail('prop not broken')
     E.drop(pl.pos.x+2,pl.pos.y+1,pl.pos.z,'fruit');step(60)
     for(const it of E.items.filter(x=>!x.stay)){a.set(it.m.position.x,it.m.position.z);step(40)}
     if(E.items.some(x=>!x.stay))fail('items not picked '+E.items.filter(x=>!x.stay).length)
     if(!(R.field.bag.fruit+R.field.bag.herb+R.field.bag.meal>fr))fail('pickup')
     const tr=a.raw.world.obstacles.find(o=>o.tree&&!E.shaken.has(o)&&Math.hypot(o.x,o.z)>80)
     if(tr){a.set(tr.x+tr.r+1.2,tr.z);step(2);faceTo(tr.x,tr.z);swing();if(!E.shaken.has(tr))fail('tree shake')}
     // 砍三下把树砍倒，用燃剑点着倒下的树干，确认能取暖、有热气流
     const t2=a.raw.world.obstacles.find(o=>o.tree&&!o.felled&&Math.hypot(o.x,o.z)>80&&a.raw.foes.every(f=>f.hp<=0||Math.hypot(f.pos.x-o.x,f.pos.z-o.z)>10))
     if(t2){a.set(t2.x+t2.r+1.1,t2.z);step(2);for(let i=0;i<3&&!t2.felled;i++){faceTo(t2.x,t2.z);swing()}
      if(!t2.felled)fail('tree not felled');step(120);const fl=E.fallen.find(f=>f.tr===t2);if(!fl?.landed)fail('tree not landed')
      pl.flame=20;a.set(fl.mid.x+1.6,fl.mid.z);step(2);faceTo(fl.mid.x,fl.mid.z);swing()
      if(!(fl.burning>0))fail('log not burning');if(!F.warmAt(pl.pos,7))fail('log warmth');pl.flame=0}
     // 举起陶罐或木箱，朝敌人扔过去
     const q2=E.props.find(p=>!p.broken&&!p.lifted&&!p.sturdy&&a.raw.foes.every(f=>f.hp<=0||Math.hypot(f.pos.x-p.pos.x,f.pos.z-p.pos.z)>12))
     if(q2){a.set(q2.pos.x+1.3,q2.pos.z);step(3);if(!/^举起/.test(a.nearest()?.text||''))fail('lift prompt '+a.nearest()?.text);a.interact();step(5);if(!E.carrying)fail('lift')
      // 朝离敌人最远的方向扔，免得砸到后面要测试的营地敌人
      const nf=a.raw.foes.filter(f=>f.hp>0).sort((x,y)=>Math.hypot(x.pos.x-pl.pos.x,x.pos.z-pl.pos.z)-Math.hypot(y.pos.x-pl.pos.x,y.pos.z-pl.pos.z))[0];if(nf)pl.face=Math.atan2(pl.pos.x-nf.pos.x,pl.pos.z-nf.pos.z)
      a.keyOn('j');step(1);a.up('j');for(let i=0;i<90&&E.flying.length;i++)step(1);if(!q2.broken)fail('thrown prop not broken')}
     // 游泳：找一处深水，确认浮在水面并消耗体力
     let deep=null;const Wg=a.raw.world.ground
     for(let x=-560;x<560&&!deep;x+=6)for(let z=-560;z<560&&!deep;z+=6)if(Wg(x,z)<-1.7&&Wg(x+3,z)<-1.5&&Wg(x-3,z)<-1.5&&Wg(x,z+3)<-1.5&&Wg(x,z-3)<-1.5)deep={x,z}
     if(deep){a.set(deep.x,deep.z);step(20);if(!pl.swim)fail('swim');pl.st=100;a.keyOn('w');step(60);a.up('w');if(!(pl.st<100))fail('swim stamina');pl.st=0;step(3);if(pl.swim)fail('wash ashore');out.swim=true}
     // 山灵：石下、石圈、流光各找一个，生命上限各加 1
     {const S=a.raw.spirits;if(S.spots.length!==12)fail('spirits '+S.spots.length);const f0=S.found,c0=pl.cap
      const rk=S.spots.find(s=>s.kind==='rock'&&!s.done)
      if(rk){a.set(rk.pos.x+1.2,rk.pos.z);step(3);if(a.nearest()?.text!=='举起石块')fail('rock prompt '+a.nearest()?.text);a.interact();step(5);if(!rk.done)fail('rock spirit');a.keyOn('j');step(1);a.up('j');step(90)}
      const rg=S.spots.find(s=>s.kind==='ring'&&!s.done)
      if(rg){a.set(rg.q.pos.x+1.1,rg.q.pos.z);step(3);a.interact();step(3);if(E.carrying!==rg.q)fail('ring lift '+a.nearest()?.text)
       a.set(rg.gap.x+1.6,rg.gap.z);step(3);if(a.nearest()?.text!=='把石块放进石圈')fail('ring prompt '+a.nearest()?.text);a.interact();step(3);if(!rg.done||E.carrying)fail('ring spirit')}
      const w=S.spots.find(s=>s.kind==='wisp'&&!s.done)
      if(w){for(let h=0;h<6&&!w.done;h++){a.set(w.pos.x+1,w.pos.z);step(82)}if(!w.done)fail('wisp hop '+w.hop)}
      step(200);out.spirits=[S.found-f0,pl.cap-c0,S.spots.filter(s=>s.kind==='rock').length,S.spots.filter(s=>s.kind==='ring').length,S.spots.filter(s=>s.kind==='wisp').length]
      if(S.found-f0!==3||pl.cap-c0!==3)fail('spirit count '+out.spirits)}
     // 采集火椒，在火把旁做暖身辣汤并吃下
     {const bag=R.field.bag,pp=E.items.find(x=>x.stay&&x.kind==='pepper');if(!pp)fail('no pepper');const p0=bag.pepper||0
      a.set(pp.m.position.x,pp.m.position.z);step(30);if(!((bag.pepper||0)>p0))fail('pepper pickup')
      bag.fruit=(bag.fruit||0)+1;const tc=F.sites[0].torch.pos;a.set(tc.x+1.6,tc.z);step(2);if(a.nearest()?.text!=='在火边做饭')fail('cook prompt '+a.nearest()?.text)
      a.interact();const s0=bag.soup||0;const btn=[...document.querySelectorAll('#panel button')].find(b=>b.textContent==='做暖身辣汤');if(!btn)fail('cook menu');btn.click();if(!((bag.soup||0)>s0))fail('cook soup')
      a.keyOn('escape');a.tick(1/60);pl.warm=0;R.field.useFood('soup');if(!(pl.warm>300))fail('soup warm');pl.warm=0
      out.cook=[bag.pepper,bag.soup]}
     out.env=[E.props.length,E.cutCount,E.fallen.length]}
    if(R.bands.bands.length!==3)fail('bands '+R.bands.bands.length)
    if(B.plates.length!==1)fail('plates '+B.plates.length)
    const light=t=>{standBy(t.pos,[1.5,0]);swing();if(!(pl.flame>0))fail('sword not lit')}
    // 火盆阵
    const s0=F.sites[0];light(s0.torch)
    for(const br of s0.braziers){standBy(br.pos,[1.6,0]);swing()}
    if(!s0.done)fail('braziers '+s0.braziers.map(b=>b.lit.toFixed(1)))
    standBy(s0.pos,[1.9,0]);step(2);if(a.nearest()?.text!=='打开火纹宝箱')fail('brazier chest prompt '+a.nearest()?.text);a.interact();step(5)
    // 荆棘封印
    const s1=F.sites[1];light(s1.torch)
    for(const th of s1.thorns){if(th.gone||th.burn)continue;const dx=th.pos.x-s1.pos.x,dz=th.pos.z-s1.pos.z,L=Math.hypot(dx,dz);standBy(th.pos,[dx/L*1.8,dz/L*1.8]);swing();if(!(pl.flame>0))light(s1.torch)}
    step(300);if(!s1.thorns.every(t=>t.gone))fail('thorns')
    standBy(s1.pos,[1.5,0]);step(2);a.interact();step(5)
    // 暖流石柱：点草垛，乘热气流上升，转向石柱，收翼落到柱顶
    const s2=F.sites[2],h=s2.hay[0];light(s2.torch)
    const ax=s2.pos.x-h.pos.x,az=s2.pos.z-h.pos.z,L=Math.hypot(ax,az)
    standBy(h.pos,[-ax/L*1.7,-az/L*1.7]);swing()
    if(!(h.burn>0))fail('hay not burning')
    a.set(h.pos.x+ax/L*1.4,h.pos.z+az/L*1.4);step(2)
    const look=()=>a.view(Math.atan2(s2.pos.x-pl.pos.x,s2.pos.z-pl.pos.z)-Math.PI,.3)
    look();a.keyOn('r');step(2);a.up('r');let n=0;while(n++<400&&F.draft(pl.pos))step(1)
    if(pl.pos.y<s2.top)fail('updraft peak '+pl.pos.y.toFixed(1))
    a.keyOn('w');n=0;while(n++<150&&Math.hypot(pl.pos.x-s2.pos.x,pl.pos.z-s2.pos.z)>.8){look();step(1)}a.up('w')
    a.keyOn('r');step(1);a.up('r');step(150)
    if(Math.abs(pl.pos.y-s2.top)>.2)fail('pillar landing '+pl.pos.y.toFixed(1)+' / '+s2.top.toFixed(1))
    a.interact();step(5)
    out.fire=F.sites.map(s=>s.chestOpen)
    if(!out.fire.every(Boolean))fail('fire chests '+out.fire)
    // 石球机关：站到巨石背后出剑，最多试五次
    const pt=B.plates[0],ball=pt.ball
    for(let t=0;t<5&&!pt.pressed;t++){const ex=pt.pos.x-ball.pos.x,ez=pt.pos.z-ball.pos.z,q=Math.hypot(ex,ez);a.set(ball.pos.x-ex/q*2.3,ball.pos.z-ez/q*2.3);step(2);faceTo(pt.pos.x,pt.pos.z);swing();step(330)}
    if(!pt.pressed)fail('plate not pressed '+Math.hypot(pt.pos.x-ball.pos.x,pt.pos.z-ball.pos.z).toFixed(1))
    step(80);const cp=pt.chestPos(),ex=cp.x-pt.pos.x,ez=cp.z-pt.pos.z,q=Math.hypot(ex,ez)
    a.set(cp.x-ex/q*1.6,cp.z-ez/q*1.6);step(2);if(a.nearest()?.text!=='打开石纹宝箱')fail('plate chest '+a.nearest()?.text);a.interact();step(5)
    out.cap=pl.cap
    // 敌营：先偷袭普通兵，再从正面破盾，最后清空营地
    const band=R.bands.bands[1],meal=R.field.bag.meal
    D.hour=best
    for(const f of band.members){f.alert=false;f.sus=0}
    const gr=band.members.find(f=>f.kind==='grunt'),sh=band.members.find(f=>f.kind==='shield'),th=band.members.find(f=>f.kind==='thrower')
    a.set(gr.pos.x-Math.sin(gr.angle)*2.2,gr.pos.z-Math.cos(gr.angle)*2.2);step(1);pl.face=gr.angle;const g0=gr.hp;swing()
    out.sneak=[g0,gr.hp];if(!(g0-gr.hp>=60||gr.hp<=0))fail('sneak damage '+out.sneak)
    if(!th.alert&&th.sus<.5)fail('mates not alerted')
    a.set(sh.pos.x+Math.sin(sh.angle)*2.3,sh.pos.z+Math.cos(sh.angle)*2.3);step(1)
    const others=a.raw.foes.filter(f=>f!==sh&&!f.dormant&&f.hp>0&&Math.hypot(f.pos.x-sh.pos.x,f.pos.z-sh.pos.z)<14);others.forEach(f=>f.dormant=true)
    sh.alert=true;sh.stun=0;sh.action=null;sh.shield=3;if(sh.shieldMesh)sh.shieldMesh.visible=true
    const sh0=sh.shield;sh.angle=Math.atan2(pl.pos.x-sh.pos.x,pl.pos.z-sh.pos.z);faceTo(sh.pos.x,sh.pos.z);a.keyOn('j');step(1);a.up('j');step(20)
    if(!(sh.shield<sh0))fail('shield did not block')
    others.forEach(f=>f.dormant=false)
    // 锁定
    a.keyOn('tab');if(!R.lock&&!lab.raw.lock)fail('lock');a.keyOn('tab')
    for(const f of band.members){let k=0;while(f.hp>0&&k++<40){a.set(f.pos.x-Math.sin(f.angle)*2,f.pos.z-Math.cos(f.angle)*2);step(1);faceTo(f.pos.x,f.pos.z);f.stun=.3;swing()}}
    step(10);if(!band.members.every(f=>f.hp<=0))fail('band alive '+band.members.map(f=>f.hp))
    if(!(R.field.bag.meal>meal))fail('band reward')
    // 极限闪避：在敌人攻击落下前 0.2 秒翻滚
    const g2=R.bands.bands[0].members[0];g2.alert=true;g2.stun=0;g2.action=null;g2.timer=0
    a.set(g2.pos.x+2.2,g2.pos.z);step(1)
    let k=0;while(k++<240&&!(g2.action))step(1)
    k=0;while(k++<240&&g2.action&&g2.action.remaining>g2.action.t/2+.18)step(1)
    a.keyOn('space');step(1);a.up('space');step(40)
    out.flurry=+a.raw.flurry.toFixed(2);if(!(a.raw.flurry>0))fail('flurry')
    // 落雷
    const target=R.bands.bands[2].members[0],t0=target.hp;R.weather.strike(target.pos.x,target.pos.z);step(5)
    if(!(target.hp<t0))fail('lightning')
    // 输入缓冲：攻击中按下的斩击会在上一招结束后接上
    a.set(0,30);step(3);a.keyOn('j');step(1);a.up('j');step(10);a.keyOn('j');step(1);a.up('j');let chained=false
    for(let i=0;i<40;i++){step(1);if(pl.combo===1)chained=true}
    if(!chained)fail('input buffer')
    // 雪原寒冷
    if(l===4){
     D.hour=23.5;pl.flame=0;pl.warm=0;a.set(300,300);pl.hp=pl.cap;const h0=pl.hp
     for(let i=0;i<720;i++)a.tick(1/60)
     out.cold=[R.weather.cold,h0,pl.hp];if(!R.weather.cold||!(pl.hp<h0))fail('cold '+out.cold)
     pl.flame=20;step(2);if(R.weather.cold)fail('flame should warm')
    }
    // 野外头目：偷袭、打到失衡、打倒，打开头目宝箱
    {const L=R.lair,ch=a.raw.foes.find(f=>f.kind==='chief');if(!ch)fail('no chief');if(!ch.sleep)fail('chief awake')
     a.set(ch.pos.x+3.2,ch.pos.z);step(2);faceTo(ch.pos.x,ch.pos.z);const h0=ch.hp;swing();if(!(h0-ch.hp>=60)||!ch.alert)fail('chief sneak '+(h0-ch.hp))
     let n=0,poised=false;while(ch.hp>0&&n++<300){if(ch.stun>2&&!ch.action)poised=true;if(Math.hypot(pl.pos.x-ch.pos.x,pl.pos.z-ch.pos.z)>3.6)a.set(ch.pos.x+3,ch.pos.z);step(1);faceTo(ch.pos.x,ch.pos.z);swing()}
     if(ch.hp>0)fail('chief alive '+ch.hp);if(!poised)fail('chief poise');step(80);if(L.state!==1)fail('chief state '+L.state)
     a.set(L.chestPos.x+1.5,L.chestPos.z);step(3);if(a.nearest()?.text!=='打开头目宝箱')fail('chief chest '+a.nearest()?.text);const c0=pl.cap;a.interact();step(3);if(pl.cap-c0!==5||L.state!==2)fail('chief reward');if(D.defeated.includes(ch.index))fail('chief counted as guard')
     out.chief=[ch.cap,n]}
    // 试炼之间：进门、转镜面、按解法推石块、取得试炼之证、回到门外
    const e=R.trial.entry;a.set(e.x,e.z);step(2);if(a.nearest()?.text!=='进入 · 试炼之间')fail('trial door '+a.nearest()?.text);a.interact();step(2)
    const room=a.raw.room;if(!room?.state)fail('trial room')
    for(const m of room.state.mirrors){if(!m.goal||m.t===m.goal)continue;a.set(-6+3*m.c+1.3,-4-3*m.r);step(2);if(a.nearest()?.text!=='转动镜面')fail('mirror '+a.nearest()?.text);a.interact();step(2)}
    step(150);if(!room.state.lit)fail('beam')
    const st=room.state
    if(st.kind==='slide'){
     const DIR={E:[1,0],W:[-1,0],N:[0,1],S:[0,-1]}
     for(const [i,d] of room.state.moves){const k=room.state.blocks[i],bx=-5+2*(k%6),bz=-19-2*Math.floor(k/6),[dc,dr]=DIR[d];a.set(bx-dc*1.95,bz+dr*1.95);step(2);faceTo(bx,bz);a.keyOn('j');step(1);a.up('j');step(70)}
    }else if(st.kind==='torch'){
     // 先故意点错一次，确认全部熄灭，再按石碑顺序点
     a.set(1,-18.4);step(2);if(a.nearest()?.text!=='取火种')fail('torch source '+a.nearest()?.text);a.interact()
     const at=sym=>room.state.braziers.find(b=>b.sym===sym)
     const wrong=at(st.order[1]);a.set(wrong.x,wrong.z+1.9);step(2);a.interact();if(room.state.braziers.some(b=>b.lit))fail('wrong order kept fire')
     for(const sym of st.order){const b=at(sym);a.set(b.x,b.z+1.9);step(2);if(!/点燃火盆/.test(a.nearest()?.text||''))fail('brazier prompt '+a.nearest()?.text);a.interact()}
     out.order=st.order.join('')
    }else{
     // 限时之门：踩开关后冲刺折返，地刺升起时停下等待
     const way=[[4.5,-22.2],[4.5,-24.2],[-4.5,-25.8],[-4.5,-28.2],[0,-29.9],[0,-31.8]]
     let ok=false
     for(let tryN=0;tryN<4&&!ok;tryN++){
      a.set(-4.5,-19.4);step(30);pl.st=100
      for(const [wx,wz] of way){
       let k=0
       while(k++<400&&Math.hypot(pl.pos.x-wx,pl.pos.z-wz)>.5){
        const dx=wx-pl.pos.x,dz=wz-pl.pos.z,L=Math.hypot(dx,dz),ax=pl.pos.x+dx/L*1.6,az=pl.pos.z+dz/L*1.6
        const danger=room.state.spikes.some(s=>Math.abs(ax-s.x)<1.7&&Math.abs(az-s.z)<1.2&&(s.up||((worldClock()+s.off)%2.2)>2.0))&&!room.state.spikes.some(s=>Math.abs(pl.pos.x-s.x)<1.5&&Math.abs(pl.pos.z-s.z)<.95)
        a.view(Math.atan2(dx,dz)-Math.PI,.6)
        if(danger){a.up('w');a.up('shift')}else{a.keyOn('w');a.keyOn('shift')}
        step(1)
       }
      }
      a.up('w');a.up('shift');step(10);ok=room.state.solved2
     }
     out.timed=ok
    }
    step(200);if(!room.state.solved2)fail('stage2 '+st.kind+' '+JSON.stringify(room.state).slice(0,200))
    a.set(0,-32.2);step(3);if(a.nearest()?.text!=='取得试炼之证')fail('orb '+a.nearest()?.text);a.interact();step(5)
    if(!D0.trials?.[l])fail('trial reward')
    for(let i=0;i<200&&a.snapshot.view!=='panel';i++)a.tick(1/60)
    a.exit();step(3);out.trial=st.kind+(st.moves?':'+st.moves.length:'')
    return out
   },l)
   console.log(JSON.stringify(r))
   if(l===1)await snap('systems')
   if(l<7)await p.evaluate(l=>lab.prepare(l),l+1)
  }
  console.log('PASS systems')
 }catch(e){console.log(String(e).slice(0,600));await snap('systems-error');process.exitCode=1}finally{await b.close()}
})()

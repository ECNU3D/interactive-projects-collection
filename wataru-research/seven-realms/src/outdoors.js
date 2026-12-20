import * as T from 'three'
const $=s=>document.getElementById(s),PI=Math.PI
const dist=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z)
const clamp=x=>Math.max(0,Math.min(1,x))
const fmt=v=>('0'+Math.floor(v)).slice(-2)
export function outdoors(scene,world,field,api){
 const {level,posts,data,rec,bag,ground}=field,{P,player}=api
 // A fixed, north-up terrain cache. The crop and markers rotate with the camera.
 const sheet=document.createElement('canvas');sheet.width=sheet.height=1280
 const ctx=sheet.getContext('2d'),rad=$('radar').getContext('2d')
 ctx.fillStyle='#2b667b';ctx.fillRect(0,0,1280,1280)
 ctx.translate(640,640)
 const palette=['','#345b4b','#335760','#7f5c37','#547283','#504e5b','#28636a','#51405f']
 ctx.fillStyle=palette[level];ctx.beginPath();ctx.arc(0,0,624,0,2*PI);ctx.fill()
 for(let x=-624;x<624;x+=2)for(let z=-624;z<624;z+=2){
   if(x*x+z*z>624*624)continue
   const y=ground(x,z)
   if(y<-.12)ctx.fillStyle='#36869b'
   else{
     const h=Math.min(8,Math.floor(.58*y))
     if(h<1)continue
     ctx.fillStyle='rgba(225,211,144,'+(.05*h)+')'
   }
   ctx.fillRect(x,z,2,2)
 }
 ctx.strokeStyle='#eed99a7a';ctx.lineJoin='round'
 for(const {line,width} of world.roads){
   ctx.beginPath();ctx.lineWidth=width*.72
   for(let i=0;i<line.length;i++)ctx[i?'lineTo':'moveTo'](line[i][0],line[i][1])
   ctx.stroke()
 }
 for(const plan of world.townPlans||[])for(const path of plan.streets){
    ctx.lineWidth=3.2;ctx.beginPath()
    for(let [x,z]of path)ctx.lineTo(x,z)
    ctx.stroke()
 }
 for(const o of world.obstacles){
   ctx.fillStyle=o.r>2?'#fce0ae97':'#051b2249'
   if(o.halfW){ctx.save();ctx.translate(o.x,o.z);ctx.rotate(-o.a);ctx.fillRect(-o.halfW,-o.halfD,o.halfW*2,o.halfD*2);ctx.restore()}else{ctx.beginPath();ctx.arc(o.x,o.z,o.r,0,Math.PI*2);ctx.fill()}
 }
 const gold='#ffdc72',teal='#8bf5c6',ice='#95f8ff'
 function radar(target){
   const p=P(),y=api.yaw(),c=Math.cos(y),s=Math.sin(y),r=rad
   r.clearRect(0,0,336,336);r.save();r.translate(168,168)
   r.beginPath();r.arc(0,0,151,0,PI*2);r.fillStyle='#082138b8';r.fill()
   r.lineWidth=5;r.strokeStyle='#f5e5b5';r.stroke();r.clip()
   r.save();r.rotate(y);r.globalAlpha=.91
   r.drawImage(sheet,(-640-p.x)*4,(-640-p.z)*4,5120,5120);r.restore()
   r.fillStyle='#ffecb321';r.beginPath();r.moveTo(0,0);r.lineTo(-92,-151);r.lineTo(92,-151);r.closePath();r.fill()
   r.lineWidth=1;r.strokeStyle='#f5e5b554';r.beginPath();r.arc(0,0,84,0,PI*2);r.stroke()
   r.textAlign='center';r.textBaseline='middle'
   function dot(q,color,icon,size=21,edge=false){
      const dx=(q.x-p.x)*4,dz=(q.z-p.z)*4,d=Math.hypot(dx,dz)
      if(d>141&&!edge)return
      const k=d>135?135/d:1
      let x=k*(dx*c-dz*s),z=k*(dx*s+dz*c)
      r.fillStyle=color;r.strokeStyle='#0e2437';r.lineWidth=3.6;r.font='bold '+size+'px "Microsoft YaHei", sans-serif'
      r.strokeText(icon,x,z);r.fillText(icon,x,z)
   }
   for(const q of field.entrances)if(Math.abs(q.x-p.x)<40)dot(q,rec.entered.includes(q.id)?teal:'#ffe7af',q.town!=null?'⌂':'◆',19)
   for(const q of field.vents)dot(q,ice,'↑',25)
   for(const a of posts){dot(a.pos,teal,a.task&&[0,2].includes(field.status(a.i))?'!':'●',27);dot(a.guest.position,teal,'•',20);dot(a.camp,'#f4a255','♨',22)}
   for(const d of field.devices)if(!rec.devices.includes(d.n))for(let q of d.group.points)dot(q,gold,'◇')
   for(const q of api.puzzle()?.points||[])if(q.active!==false)dot(q,gold,'◇',25)
   for(const q of api.crystals())if(q.obj.visible)dot(q,ice,'♦',26)
   for(const q of api.fire?.sites||[])if(!q.chestOpen&&dist(p,q.pos)<70)dot(q.pos,'#ff9a4a','✹',26)
   if(api.lair&&api.lair.state!==2&&dist(p,api.lair.pos)<160)dot(api.lair.pos,api.lair.state===1?'#ffd76a':'#ff6553','♛',28)
   for(const q of field.loot)if(!rec.opened.includes(q.i)&&dist(p,q.pos)<9)dot(q.pos,'#ffc874','▣',23)
   for(const q of field.bushes)if(q.model.visible&&dist(p,q.pos)<11)dot(q.pos,'#d0ff85','+',18)
   for(const q of api.foes())if(q.hp>0&&!q.dormant)dot(q.pos,'#ff6553','●',26)
   dot({x:-4,z:12},teal,'★',25)
   dot(target.pos,gold,'◎',32,true)
   r.lineWidth=4;r.strokeStyle='#051633';r.fillStyle='#fff7dc'
   r.beginPath();r.moveTo(0,-18);r.lineTo(12,13);r.lineTo(0,8);r.lineTo(-12,13);r.closePath();r.stroke();r.fill()
   r.restore();r.save();r.translate(168,168);r.textAlign='center';r.textBaseline='middle';r.font='bold 23px Georgia';r.lineWidth=7;r.strokeStyle='#0e2437';r.fillStyle='#fff6e0';r.strokeText('N',s*150,-c*150);r.fillText('N',s*150,-c*150);r.restore()
 }
 const snow=level===4,dust=level===3||level===5,N=420,xyz=new Float32Array(N*3)
 const g=new T.BufferGeometry(),m=new T.PointsMaterial({color:snow?0xe4faff:dust?0xffbf6b:0xcceaff,size:snow?.113:.058,transparent:true,opacity:0,depthWrite:false})
 for(let i=0;i<N*3;i++)xyz[i]=Math.random()*28-14
 const pos=new T.BufferAttribute(xyz,3);g.setAttribute('position',pos)
 const rain=new T.Points(g,m);scene.add(rain);rain.frustumCulled=false
 let sky='',last=-1
 function update(dt,t){
   data.hour=(data.hour+dt/16)%24
   const h=data.hour,a=(h-6)*PI/12,k=clamp(Math.sin(a)*1.8+.53)
   const wet=clamp(2.5*Math.sin(h*1.22+level*1.95)-1.42)
   sky=wet>.34?(snow?'飞雪':dust?'风沙':'阵雨'):k<.32?'星夜':k<.83?(h<12?'晨曦':'晚霞'):'晴'
   world.daylight(k,a,wet)
   rain.visible=wet>.035
   if(rain.visible){
     m.opacity=wet*.77;rain.position.copy(P());rain.position.y+=3
     for(let i=0;i<xyz.length;i+=3){
        xyz[i]+=dt*(dust?9:snow?1.52:2)
        if(xyz[i]>14)xyz[i]-=28
        xyz[i+1]-=dt*(dust?.51:snow?2.3:19)
        if(xyz[i+1]<-14)xyz[i+1]+=28
     }
     pos.needsUpdate=true
   }
 }
 function hud(t){
    if(last>0&&t-last<.055)return
    last=t
    const p=P(),q=field.taskTarget(),d=dist(p,q.pos)
    const ang=Math.atan2(q.pos.x-p.x,p.z-q.pos.z)+api.yaw()
    $('north').style.transform='rotate('+ang+'rad)'
    $('direction').textContent=q.text+'　'+Math.round(d)+' m'
    $('route').hidden=$('climate').hidden=false
    $('climate').textContent=fmt(data.hour)+':'+fmt(data.hour%1*60)+'　'+(api.weather?.storm?'雷雨':sky)+(api.weather?.cold?'　寒冷':'')+'　'+(player.glide?'滑翔 ':player.swim?'游泳 ':player.climb?'攀爬 ':'海拔 ')+Math.max(0,Math.round(p.y))+' m'
    $('mealCount').textContent=bag.meal
    $('rkey').textContent=player.glide?'收翼':player.jump?'开翼':'跳跃'
    radar(q)
 }
 function hide(){rain.visible=false;$('route').hidden=$('climate').hidden=true}
 function dispose(){hide();rain.removeFromParent();m.dispose();g.dispose()}
 return {update,hud,dispose,hide}
}


import * as T from 'three'
const TAU=2*Math.PI
const $=s=>document.getElementById(s)
export function fx(scene,floor=()=>0){
 const field=new T.Group();scene.add(field)
 const active=[],texts=[]
 const circle=new T.CircleGeometry(1,64),bit=new T.OctahedronGeometry(1),line=new T.PlaneGeometry(1,1),ring=new T.RingGeometry(.95,1,64)
 const arc=new T.RingGeometry(.78,1,50,1,.1,Math.PI-.2)
 const geometries=[bit,circle,ring,line,arc]
 const mat=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:true,opacity,side:T.DoubleSide,depthWrite:false,toneMapped:false})
 function add(g,c,x,y,z,t,upd,opacity=1){
   const o=new T.Mesh(g,mat(c,opacity));field.add(o);o.position.set(x,y,z);active.push({o,t,upd,age:0});return o
 }
 function burst(p,col,n=12,size=1){
   for(let i=0;i<n;i++){
     let a=Math.random()*TAU,v=(.5+Math.random()*2.6)*size,vy=Math.random()*4*size
     add(bit,i%4?col:0xfffaeb,p.x,p.y,p.z,.32+Math.random()*.42,(o,t,dt)=>{
       o.position.x+=Math.sin(a)*v*dt;o.position.z+=Math.cos(a)*v*dt;o.position.y+=(vy-t*4)*dt
       o.scale.setScalar((1-t)*.11*size);o.scale.y*=1.9;o.rotation.z=a+t*4;o.material.opacity=1-t*t
     }).scale.setScalar(.02)
   }
 }
 function wave(p,c,r,d=.42,height=.12){
    let o=add(ring,c,p.x,p.y+height,p.z,d,(o,t)=>{o.scale.setScalar((1-(1-t)**2)*r);o.material.opacity=1-t})
    o.rotation.x=-Math.PI/2;o.scale.setScalar(.01)
 }
 function slash(p,angle,r,c,big,flip){
    for(let i=0;i<(big?3:1);i++){
       const o=add(arc,i%2?0xffffdf:c,p.x,p.y+(big?1.94:1.05),p.z,.25+.06*i,(o,t)=>{
         o.rotation.set(Math.PI/2+(flip?-.23:.23)+i*.33,angle+(t-.55)*(flip?-1:1)*1.45,.1,'YXZ')
         o.scale.setScalar(r*(.73+t*.33-i*.11));o.material.opacity=.82*(1-t*t)
       });o.scale.setScalar(.01)
    }
 }
 function beam(p,a,len,width,c,vertical=false){
    for(let i=0;i<2;i++){
      let w=(i?.27:.61)*width
      let o=add(bit,i?0xfff4c5:c,p.x,p.y+(vertical?len/2:1.05),p.z,.345,(o,t)=>{o.scale.set(w*(1-t),w*(1-t),len*.56);o.material.opacity=1-t})
      if(vertical)o.rotation.x=Math.PI/2
      else{o.rotation.y=a;o.position.x+=Math.sin(a)*len/2;o.position.z+=Math.cos(a)*len/2}
    }
 }
 function number(p,s,col='#fff4bb'){
    let el=document.createElement('div');el.className='float';el.textContent=s;el.style.color=col;$('labels').append(el)
    texts.push({el,p:p.clone(),age:0})
 }
 function decal(shape,c=0xff3c24){
    let group=new T.Group(),geos=[],{r=1,inner=0,width=0,len=0,x,z,a=0}=shape
    field.add(group);group.position.set(x,floor(x,z)+.085,z);group.rotation.y=a
    const area=(g,opa,x=0,z=0)=>{
      let o=new T.Mesh(g,mat(c,opa));o.rotation.x=-Math.PI/2;group.add(o);o.position.set(x,0,z);o.renderOrder=4
      if(!geometries.includes(g))geos.push(g);return o
    }
    let core
    if(len){
      core=area(line,.32,0,len/2);core.scale.set(width,len,1)
      for(let dx of [-1,1])area(line,.9,dx*width/2,len/2).scale.set(.1,len,1)
    }else{
      core=area(new T.RingGeometry(inner,r,64),.32)
      for(const rad of [inner,r])if(rad>0)area(new T.RingGeometry(rad-.095,rad,64),.96)
    }
    return {pulse(t){core.material.opacity=.22+t*.25+.1*Math.sin(t*18)},dispose(){group.removeFromParent();group.children.forEach(o=>o.material.dispose());geos.forEach(g=>g.dispose())}}
 }
 const shadowTex=(()=>{let el=document.createElement('canvas');el.width=el.height=96;let ctx=el.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,'#080d20c0');g.addColorStop(.65,'#0d183f73');g.addColorStop(1,'#0e1c3a00');ctx.fillStyle=g;ctx.fillRect(0,0,96,96);return new T.CanvasTexture(el)})()
 const shadows=[]
 function shadow(root,r){
   let o=new T.Mesh(line,new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}))
   o.rotation.x=-Math.PI/2;o.scale.set(2.6*r,1.95*r,1);field.add(o);shadows.push({root,o});return o
 }
 function update(dt,project){
   for(let {root,o} of shadows){o.visible=root.visible;o.position.copy(root.position);if(o.visible){o.position.y=.052+floor(o.position.x,o.position.z);o.material.opacity=1/(1+Math.max(0,root.position.y-o.position.y))}}
   for(let i=active.length-1;i>=0;i--){let q=active[i];q.age+=dt
     if(q.age>=q.t){field.remove(q.o);q.o.material.dispose();active.splice(i,1)}else q.upd(q.o,q.age/q.t,dt)
   }
   for(let i=texts.length-1;i>=0;i--){let q=texts[i];q.age+=dt;q.p.y+=dt*1.8
    if(q.age>.87){q.el.remove();texts.splice(i,1)}else{q.el.style.opacity=Math.min(1,3-q.age*3.5);project(q.el,q.p,0)}
   }
 }
 function dispose(){field.removeFromParent();field.traverse(o=>o.material?.dispose());shadowTex.dispose();geometries.forEach(g=>g.dispose());texts.forEach(q=>q.el.remove())}
 return {update,beam,burst,wave,slash,shadow,number,decal,dispose}
}

export function createSound(){
 let ac,song,track,enabled=true
 try{enabled=localStorage.getItem('sky-mute')!=='1'}catch{}
 function sync(){
   $('sound').classList.toggle('muted',!enabled);$('sound').title=enabled?'关闭声音':'开启声音'
   if(song){if(enabled)song.play().catch(()=>{});else song.pause()}
 }
 function music(id){
   if(id===track)return sync()
   track=id;song?.pause();song=new Audio('assets/'+id+'.mp3');song.loop=true;song.volume=.29;sync()
 }
 function unlock(){
   if(!enabled)return
   try{ac??=new AudioContext();if(ac.state==='suspended')ac.resume();if(song?.paused)song.play().catch(()=>{})}catch{}
 }
 function sfx(key){
    if(!enabled||!ac)return
    let a={ok:[521,659,784],switch:[520,880],bad:[180,95],win:[392,494,587,784,988,1174],hit:[100,49],block:[900,480],swing:[216,55],roll:[110,70],skill:[196,294,392,784],boss:[87,69,60]}[key]||[540]
    a.forEach((f,i)=>{
       let o=ac.createOscillator(),g=ac.createGain(),combat=['swing','hit','roll','boss','block'].includes(key)
       o.type=combat?'sawtooth':'triangle';let t=ac.currentTime+i*(combat?.037:.09)
       o.frequency.setValueAtTime(f,t);if(combat)o.frequency.exponentialRampToValueAtTime(f*.26,t+.14)
       g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(combat?.064:.13,t+.009)
       g.gain.exponentialRampToValueAtTime(.0001,t+(combat?.19:.5))
       o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.55)
    })
 }
 function toggle(){enabled=!enabled;try{localStorage.setItem('sky-mute',enabled?'0':'1')}catch{}unlock();sync();sfx('ok')}
 function chime(i){
    if(!ac||!enabled)return
    for(let n=1;n<=3;n++){
      const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime
      o.frequency.value=[392,493.88,587.33,783.99][i%4]*n
      g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.16/n,t+.018)
      g.gain.exponentialRampToValueAtTime(.0001,t+1.9/n)
      o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+2)
    }
 }
 sync();return {unlock,toggle,music,sfx,chime}
}


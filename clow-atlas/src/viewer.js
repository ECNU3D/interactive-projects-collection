import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { Magic } from './magic.js'
const pi=Math.PI,clamp=T.MathUtils.clamp
const q=id=>document.getElementById(id)
const defaultYaw=-.155,defaultPitch=.036,lean=-.057
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const smooth=x=>x*x*(3-2*x)
const mix=T.MathUtils.lerp
const block=e=>e.preventDefault()
export class Viewer {
  constructor({sound,change}){
    this.canvas=q('card');this.wrap=q('model');this.sound=sound;this.change=change
    this.magic=new Magic(q('sparks'),q('stage'))
    this.loaded=new Map();this.loading=new Map()
    this.touches=new Map();this.loader=new GLTFLoader()
    this.ticket=0;this.zoom=this.z=1
    this.offset={x:0,y:0}
    this.yaw=defaultYaw;this.pitch=defaultPitch;this.twist=lean
    this.reframe()
    try{this.init()}catch(e){console.warn(e);this.unavailable=true}
    this.bind()
    this.draw=this.draw.bind(this)
    this.resize()
    window.addEventListener('resize',()=>this.resize())
    this.observer=new ResizeObserver(()=>this.resize())
    this.observer.observe(this.wrap)
  }
  init(){
    const renderer=this.renderer=new T.WebGLRenderer({canvas:this.canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
    renderer.setClearColor(0,0)
    renderer.toneMapping=T.NeutralToneMapping
    renderer.toneMappingExposure=1
    this.camera=new T.PerspectiveCamera(25,1,1.5,48)
    const scene=this.scene=new T.Scene()
    const rig=this.rig=new T.Group()
    scene.add(rig)
    const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
    this.studio=pm.fromScene(room,.04)
    scene.environment=this.studio.texture
    scene.environmentIntensity=.40
    scene.environmentRotation.y=.89
    room.dispose();pm.dispose()
    const light=(hex,energy,x,y,z)=>{
      const a=new T.DirectionalLight(hex,energy);a.position.set(x,y,z);scene.add(a);return a
    }
    light(0xffe1be,1.63,-3.4,4.3,6.9)
    light(0xffc070,2.9,4.2,-2,-2)
    light(0xd3d9ff,.94,4,-2.1,4)
    light(0xad9dff,2.5,-2,2,-3)
    this.spark=light(0xffe0b6,0,1,.7,2)
    this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.fail('图形连接中断，正在恢复…')})
    this.canvas.addEventListener('webglcontextrestored',()=>location.reload())
  }
  reframe(){
    this.targetYaw=defaultYaw;this.targetPitch=defaultPitch;this.targetTwist=lean
    this.setZoom(1,false);this.offset.x=this.offset.y=0
  }
  resize(){
    const w=this.wrap.clientWidth,h=this.wrap.clientHeight
    if(!w||!h)return
    // The camera keeps the same world-to-screen ratio in both layout modes.
    const measure=q('stage').getBoundingClientRect().height
    this.baseHeight=Number.parseFloat(getComputedStyle(q('placeholder')).height)||measure*.8
    if(!this.renderer||this.unavailable)return
    this.renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio||1,1.75),2.25,1980/Math.max(w,h)))
    this.renderer.setSize(w,h,false)
    this.camera.aspect=w/h
    this.camera.position.z=2.2*h/this.baseHeight/Math.tan(this.camera.fov*pi/360)
    this.camera.near=Math.max(.5,this.camera.position.z-8.8)
    this.camera.far=this.camera.position.z+8.8
    this.camera.updateProjectionMatrix()
    this.wake()
  }
  async read(id){
    if(this.loaded.has(id)){
      const ob=this.loaded.get(id)
      this.loaded.delete(id);this.loaded.set(id,ob)
      return ob
    }
    if(!this.loading.has(id)){
      const job=(async()=>{
        const buffer=await window.readClowGLB(id)
        const {scene}=await this.loader.parseAsync(buffer,'')
        // Convert the exported millimetre-scale z-up face to a y-up view facing +Z.
        scene.rotation.x=pi/2;scene.scale.setScalar(1/.03)
        scene.userData.cid=id
        let embedded=false
        scene.traverse(o=>{
          if(!o.isMesh)return
          const m=o.material
          // Keep the gilding specular, but avoid a large white reflection across the enamel.
          if(m.name.includes("Lacquer")){m.roughness=.38;m.envMapIntensity=.28;m.clearcoat=.19}
          if(m.map){
            embedded=true;m.map.anisotropy=Math.min(6,this.renderer.capabilities.getMaxAnisotropy())
          }
          m.side=T.FrontSide
        })
        if(!embedded)throw Error('Missing card texture: '+id)
        this.loaded.set(id,scene)
        return scene
      })().finally(()=>this.loading.delete(id))
      this.loading.set(id,job)
    }
    return await this.loading.get(id)
  }
  trim(){
    for(const [id,model] of this.loaded){
      if(this.loaded.size<=4)break
      if(model===this.current||model===this.fx?.incoming)continue
      this.loaded.delete(id)
      model.traverse(o=>{
        if(o.isMesh){
          o.geometry.dispose()
          if(o.material.map){
            const map=o.material.map;map.dispose();map.image?.close?.()
          }
          o.material.dispose()
        }
      })
    }
  }
  mount(model){
    if(this.current)this.rig.remove(this.current)
    this.rig.add(model);this.current=model;this.canvas.dataset.card=model.userData.cid
    q('placeholder').hidden=true;this.canvas.hidden=false
    this.trim();this.wake()
  }
  fail(text){
    const el=q('error');el.replaceChildren(document.createTextNode(text+' '))
    const b=document.createElement('button');b.textContent='重试';b.onclick=()=>location.reload()
    el.append(b);el.hidden=false
    this.canvas.hidden=true
    q('placeholder').hidden=false
  }
  async select(card,index,sign=1,first=false){
    const ticket=++this.ticket
    this.reframe()
    this.fx=null
    this.canvas.setAttribute('aria-busy','true')
    this.canvas.setAttribute('aria-label',card.name+'牌 · 3D 模型，拖动旋转，双击翻面')
    const ph=q('placeholder');ph.src=card.thumb;ph.alt=card.name+'牌原图'
    q('error').hidden=true
    try{
      if(this.unavailable)throw Error('WebGL unavailable')
      const model=await this.read(card.id)
      if(ticket!==this.ticket){this.trim();return}
      if(first||!this.current||reduced.matches||this.current===model){
        this.mount(model)
        if(first&&!reduced.matches){this.yaw=-.38;this.twist=-.085}
        if(!first)this.sound.play('summon',index)
      }else{
        this.fx={start:performance.now(),incoming:model,sign}
        this.magic.burst(sign,model.children[0]?.userData['点缀色'])
        this.sound.play('summon',index)
      }
      this.wake()
    }catch(e){
      if(ticket!==this.ticket)return
      console.error('Cannot show card',card.id,e)
      this.fail(this.unavailable?'浏览器未启用 WebGL 2，当前显示原图。':'模型未能载入，请保留完整的 assets 文件夹。')
    }finally{
      if(ticket===this.ticket)this.canvas.removeAttribute('aria-busy')
    }
  }
  finish(){
    if(!this.fx)return
    this.mount(this.fx.incoming);this.fx=null
  }
  wake(){
    if(this.unavailable||!this.renderer||this.raf)return
    this.raf=requestAnimationFrame(this.draw)
  }
  draw(now){
    this.raf=0
    const dt=Math.min(.048,(now-(this.oldTime||now-17))/1000)
    this.oldTime=now
    const speed=this.touches.size?32:14
    const f=1-Math.exp(-dt*speed)
    this.yaw=mix(this.yaw,this.targetYaw,f)
    this.pitch=mix(this.pitch,this.targetPitch,f)
    this.twist=mix(this.twist,this.targetTwist,f)
    this.z=mix(this.z,this.zoom,f)
    let y=this.yaw,x=this.pitch,r=this.twist,s=this.z,shift=0,lit=0
    if(this.fx){
      const {start,incoming,sign}=this.fx
      const t=clamp((now-start)/875,0,1)
      if(t<.365){
        const k=smooth(t/.365)
        y+=sign*k*pi*.53;r+=sign*k*.24;s*=1-.67*k;shift=k*.32
      }else{
        if(this.current!==incoming)this.mount(incoming)
        const h=(t-.365)/.635
        const k=(1-h)**3
        y-=sign*k*pi*.56;r-=sign*k*.32;x-=.22*k
        s*=1-k*.76+.045*Math.sin(h*6.1)*(1-h)
        shift=-k*.34
      }
      lit=4.9*Math.exp(-((t-.385)**2)/.016)
      if(t>=1)this.fx=null
    }
    this.spark.intensity=lit
    this.rig.scale.setScalar(s)
    this.rig.rotation.set(x,y,r,'ZXY')
    this.rig.position.set(this.offset.x*4.4/this.baseHeight,-this.offset.y*4.4/this.baseHeight+shift,0)
    this.renderer.render(this.scene,this.camera)
    const diff=Math.abs(this.targetYaw-this.yaw)+Math.abs(this.targetPitch-this.pitch)+Math.abs(this.zoom-this.z)+Math.abs(this.twist-this.targetTwist)
    if(diff>.0007||this.fx)this.wake()
    else{
      this.canvas.dataset.side=Math.cos(y)*Math.cos(x)<0?'back':'front'
      this.canvas.dataset.zoom=this.zoom.toFixed(2)
      this.canvas.dataset.angle=y.toFixed(3)+','+x.toFixed(3)
    }
  }
  flip(){
    this.finish()
    this.targetYaw=Math.round(this.targetYaw/pi)*pi+pi
    this.targetPitch=0;this.targetTwist=0
    this.sound.play('turn')
    if(reduced.matches)this.yaw=this.targetYaw
    this.wake()
  }
  setZoom(amount,show=true){
    const target=clamp(amount,.65,3.25)
    this.zoom=target
    const inspect=target>1.08
    if(!inspect){this.offset.x=this.offset.y=0}
    if(document.body.classList.contains('inspecting')!==inspect){
      document.body.classList.toggle('inspecting',inspect)
      this.resize()
    }
    this.clampPan()
    document.querySelector('[data-action=in]').disabled=target>=3.249
    document.querySelector('[data-action=out]').disabled=target<=.651
    if(show)toast(Math.round(target*100)+'%')
    this.wake()
  }
  clampPan(){
    const half=(this.baseHeight||0)*this.zoom*.49
    this.offset.x=clamp(this.offset.x,-half*.64,half*.64)
    this.offset.y=clamp(this.offset.y,-half,half)
  }
  action(id){
    this.finish()
    if(id==='flip')this.flip()
    else if(id==='reset'){this.reframe();this.wake()}
    else this.setZoom(id==='in'?this.zoom*1.22:this.zoom/1.22)
  }
  bind(){
    const el=this.wrap,t=this.touches
    el.addEventListener('contextmenu',block)
    el.addEventListener('wheel',e=>{
      e.preventDefault()
      this.finish()
      const dy=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?300:1)
      this.setZoom(this.zoom*Math.exp(-clamp(dy,-230,230)*.00185))
    },{passive:false})
    const center=()=>{
      const [a,b]=t.values()
      return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}
    }
    el.addEventListener('pointerdown',e=>{
      if(e.button!==0&&e.button!==2)return
      this.finish();el.setPointerCapture(e.pointerId)
      t.set(e.pointerId,{x:e.clientX,y:e.clientY,walk:0,at:performance.now()})
      if(t.size===2){this.pinch=center();this.lastTap=null}
      el.classList.add('dragging')
    })
    el.addEventListener('pointermove',e=>{
      if(!t.has(e.pointerId))return
      const p=t.get(e.pointerId),dx=e.clientX-p.x,dy=e.clientY-p.y
      p.x=e.clientX;p.y=e.clientY;p.walk+=Math.hypot(dx,dy)
      if(t.size>=2){
        const next=center(),prev=this.pinch
        if(prev.d>8&&next.d>8)this.setZoom(this.zoom*next.d/prev.d)
        if(this.zoom>1.08){this.offset.x+=next.x-prev.x;this.offset.y+=next.y-prev.y}
        this.pinch=next
      }else if(this.zoom>1.08&&(e.shiftKey||e.buttons===2)){
        this.offset.x+=dx;this.offset.y+=dy
      }else{
        const sensitivity=4.65/Math.max(250,this.baseHeight)
        this.targetYaw+=dx*sensitivity
        this.targetPitch=clamp(this.targetPitch+dy*sensitivity,-1.53,1.53)
        this.targetTwist=0
      }
      this.clampPan();this.wake()
    })
    const up=e=>{
      const p=t.get(e.pointerId)
      if(!p)return
      if(t.size===1&&p.walk<9&&performance.now()-p.at<330&&e.type==='pointerup'&&!this.pinch){
        if(this.lastTap&&performance.now()-this.lastTap.at<360&&Math.hypot(p.x-this.lastTap.x,p.y-this.lastTap.y)<36){
          this.flip();this.lastTap=null
        }else this.lastTap=p
      }
      t.delete(e.pointerId)
      if(!t.size){el.classList.remove('dragging');this.pinch=null}
    }
    for(const name of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(name,up)
  }
}
let timeout
export function toast(text){
  const el=q('readout')
  el.textContent=text;el.classList.add('shown')
  clearTimeout(timeout)
  timeout=setTimeout(()=>el.classList.remove('shown'),1150)
}


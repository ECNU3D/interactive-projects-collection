const TAU=Math.PI*2
function flare(color,glint){
  const cv=document.createElement('canvas');cv.height=cv.width=96
  const c=cv.getContext('2d');c.translate(48,48)
  const g=c.createRadialGradient(0,0,0,0,0,47)
  for(const [v,col] of [[0,'#fffef8'],[.065,'#fff9db'],[.19,color+'c6'],[.42,color+'3d'],[1,color+'00']])g.addColorStop(v,col)
  c.fillStyle=g;c.fillRect(-48,-48,96,96)
  if(glint){
    c.fillStyle='#fff9dc'
    for(let i=0;i<4;i++){
      c.beginPath();c.moveTo(-4,0);c.quadraticCurveTo(0,0,0,i%2===0?-43:-31);c.quadraticCurveTo(0,0,4,0);c.fill();c.rotate(Math.PI/2)
    }
  }
  return cv
}
const tints=['#ffb642','#ffa2ce','#a0e3ff','#ffca70','#ffe784']
const sprites = tints.map(c=>[flare(c,false),flare(c,true)])
export class Magic {
  constructor(canvas,stage){
    this.cv=canvas;this.stage=stage;this.c=canvas.getContext('2d')
    this.flash=document.getElementById('flash');this.seal=document.getElementById('seal')
    window.addEventListener('resize',()=>{cancelAnimationFrame(this.id);this.cv.width=1;this.cv.height=1})
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)')
  }
  burst(sign=1,gem='Aerial'){
    if(this.reduced.matches)return
    const cv=this.cv, c=this.c, d=Math.min(devicePixelRatio,1.5)
    cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d)
    c.setTransform(d,0,0,d,0,0)
    const box=this.stage.getBoundingClientRect()
    const x=box.left+box.width/2, y=box.top+box.height/2, rad=box.height*.47
    this.spell?.cancel()
    this.spell=this.seal.animate([
      {transform:'rotate(0deg) scale(1)',opacity:.85},
      {transform:'rotate('+sign*17+'deg) scale(.83)',opacity:1,offset:.26},
      {transform:'rotate('+sign*55+'deg) scale(1.11)',filter:'drop-shadow(0 0 10px #ffc662) brightness(2.1)',opacity:1,offset:.50},
      {transform:'rotate('+sign*60+'deg) scale(1)',opacity:.9}
    ],{duration:1100,easing:'cubic-bezier(.34,.05,.33,1)'})
    this.flash.getAnimations().forEach(a=>a.cancel())
    this.flash.animate([{opacity:0,scale:'.15'},{opacity:.98,offset:.315,scale:'.9'},{opacity:.26,offset:.49,scale:'1.2'},{opacity:0,scale:'1.48'}],{duration:1040})
    const bits=Array.from({length:166},(_,i)=>({
      a:Math.random()*TAU,r:.62+Math.random()*.96,l:.32+Math.random()*.48,
      speed:Math.random()*.95+.48,delay:Math.random()*.155,
      sz:(i%4===0?30:14)*(.32+Math.random()),s:sprites[i%5][i%4===0?1:0]
    }))
    const tint=({Aerial:'#7dffde',Flame:'#ff704c',Tidal:'#62baff',Grove:'#b3ffa0',Lunar:'#c192ff',Solar:'#ffdf7b',Rose:'#ff71be',Void:'#ce78ff'})[gem]||'#ffdd96'
    const start=performance.now()
    cancelAnimationFrame(this.id)
    const frame=now=>{
      c.clearRect(0,0,innerWidth,innerHeight)
      const time=(now-start)/1000
      if(time>1.42)return
      c.globalCompositeOperation='lighter'
      c.save();c.translate(x,y)
      if(time<1.13){
        const t=time/1.13
        // A glowing spiral rises from the foot of the seal and scatters into motes.
        for(let arm=0;arm<2;arm++){
          c.beginPath()
          for(let i=0;i<145;i++){
            const v=t-i*.00165
            const theta=sign*(v*14.5+arm*Math.PI)
            const w=rad*(.84-v*.29+Math.cos(v*6)*.12)
            const px=w*Math.cos(theta),py=rad*(1.05-2.2*v)+w*Math.sin(theta)*.27
            if(!i){c.moveTo(px,py);c.globalAlpha=Math.sin(Math.PI*t);c.drawImage(sprites[arm][1],px-44,py-44,88,88)}
            else c.lineTo(px,py)
          }
          c.strokeStyle=arm?tint:'#ffdea5'
          for(const [w,glow] of [[14,.07],[6,.16],[1.65,.87]]){
            c.lineWidth=w;c.globalAlpha=glow*Math.sin(Math.PI*t);c.stroke()
          }
        }
        if(t>.25){
          const p=(t-.25)/.75
          c.globalAlpha=.8*(1-p)**2;c.strokeStyle=tint
          for(const r of [1.28,1.32]){c.beginPath();c.arc(0,0,rad*r*(1-(1-p)**4),0,TAU);c.stroke()}
        }
      }
      if(time<.91){
        for(let i=0;i<3;i++){
          c.lineWidth=1.6;c.lineCap='round'
          const a=time*sign*7.5+TAU*i/3
          for(let j=0;j<42;j++){
            const t=a-sign*j*.049,dist=rad*(.84+time*.42-j/165)
            c.globalAlpha=(1-j/42)*Math.min(1,time*9)*Math.max(0,1-time/.91)
            c.strokeStyle=['#ffc368','#ffadc7','#b4e7ff'][i]
            c.beginPath();c.moveTo(dist*Math.cos(t),dist*Math.sin(t)*.76)
            c.lineTo((dist-rad/165)*Math.cos(t-sign*.052),(dist-rad/165)*Math.sin(t-sign*.052)*.76);c.stroke()
            if(j===0)c.drawImage(sprites[i][1],dist*Math.cos(t)-29,dist*Math.sin(t)*.76-29,58,58)
          }
        }
      }
      for(const p of bits){
        const b=time-p.delay
        if(b<=0)continue
        const inside=b<.226,t=inside?b/.226:(b-.226)/(p.l+.17)
        if(t>=1)continue
        const a=p.a+sign*(inside?t*.7:.7+t*.44)*p.speed
        const r=(inside?1-t*t:1-(1-t)**2.65)*rad*p.r
        const sz=(inside?p.sz*.67:p.sz*1.4)*(1-.55*t)
        c.globalAlpha=inside?Math.min(.86,t*3):1-t*t
        c.drawImage(p.s,r*Math.cos(a)-sz/2,r*Math.sin(a)-sz/2,sz,sz)
      }
      c.restore();this.id=requestAnimationFrame(frame)
    }
    this.id=requestAnimationFrame(frame)
  }
}


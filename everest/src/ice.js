import * as T from 'three'

// Fracture planes change between blocks. Keep the eroded crown, basal
// foot and chipped seams in the mesh so they cast their own shadows.
export function calvedBlock(seed){
 const g=new T.BoxGeometry(2,2,2,seed>4?3:7,seed>4?3:8,seed>4?3:7),p=g.attributes.position
 const a=seed*5.17,c=[],{sin,cos,abs}=Math
 for(let i=0;i<p.count;i++){
 const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
 const k=1-.19*(Math.hypot(x,y,z)-1)
 const chip=abs(sin(x*5+z*3.1+y*.44+a))*.074+.03*cos(z*9+x*7-y*3+a)
 const r=k-chip-.09*y-.105*Math.exp(-((y-.41+.105*cos(a+5*x+4*z))**2)/.024)
 p.setXYZ(i,x*r+.24*y*sin(a)+.1*z,z*.15+y*(k-chip)+x*.23*cos(a)+sin(4*x+a+3*z)*.057,z*r+.23*y*cos(a))
 c.push(1,1,1)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals()
 return g
}

export function flake(seed){
 const g=seed<0?new T.CylinderGeometry(1,.045,2,9,7):new T.IcosahedronGeometry(1,0)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const k=1+.15*Math.sin(x*8+y*6+seed*37)
   p.setXYZ(i,x*k+(seed<0?.13:.42)*y,y+.12*z,z*k+.12*Math.sin(4*y))
 }
 g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(p.count*3).fill(1),3))
 g.computeVertexNormals()
 return g
}
// Tiled tensile cracks. Secondary fractures fork off the main shear line
// and taper to zero instead of forming a regular closed-cell mosaic.
export function fractureField(){
 const n=1024,canvas=document.createElement('canvas')
 canvas.width=canvas.height=n
 const c=canvas.getContext('2d')
 c.fillStyle='#000';c.fillRect(0,0,n,n)
 let seed=8848
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function vein(x,y,a,length,w,order){
   let d=a
   for(let i=0;i<length;){
     const k=1-i/length,step=3+rand()*12
     d+=.23*(a-d)+(rand()-.5)*.71
     const nx=x+Math.cos(d)*step,ny=y+Math.sin(d)*step
     c.beginPath()
     for(let ox=-n;ox<=n;ox+=n)for(let oy=-n;oy<=n;oy+=n){
       c.moveTo(x+ox,y+oy);c.lineTo(nx+ox,ny+oy)
     }
     c.lineWidth=w*(.4+.6*k)
     c.strokeStyle='rgba(255,255,255,'+(.54+.45*rand())*Math.sqrt(k)+')'
     c.stroke()
     if(order&&rand()<.14)vein(x,y,d+(rand()<.5?1:-1)*(.31+rand()*.74),length*k*.38,w*.59,order-1)
     x=nx;y=ny;i+=step
   }
 }
 for(let i=0;i<55;i++)vein(rand()*n,rand()*n,(i%4?1.34:-.31)+rand()*.69,60+rand()**2*430,1.15+rand()*3,2)
 const tex=new T.CanvasTexture(canvas)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 return tex
}

export function rubble(put,rng,t,len,ground,height){
 const gap=t==='bridge',mid=len/2
 for(let i=0;i<620;i++){
 const d=rng(-6,len+9),a=i%2?1:-1
 if(gap&&Math.abs(d-mid)<6.2)continue
 const h=.042+rng(0,1)**4*(t==='wall'?.56:1.07)
 const x=a*(rng(.75,5.8)+h*1.3)
 put(h>.68&&i%3===0?'CalfScan'+i%4:'Calf'+(h<.34?5+i%3:i%5),x,d,ground(x,d)-height(d)-.12*h,h*rng(.49,1.24),h,h*rng(.6,1.6),rng(-1,1),rng(-.73,.73),rng(-.7,.7))
 }
 // Small angular shards concentrate where the footpath cuts the snow bank.
 for(let j=0;j<490;j++){
   const d=rng(-3,len+4)
   if(gap&&Math.abs(d-mid)<6.1)continue
   const a=j%2?1:-1,h=rng(.026,.13),x=a*(.62+Math.abs(Math.sin(.62*d))*1.25+rng(-.09,.86))
   put('Flake'+j%4,x,d,ground(x,d)-height(d)+.025,h*rng(.8,1.63),h*rng(.7,1.95),h*.52,rng(0,6.28),rng(-.4,.4),rng(-.65,.65))
 }
 if(!gap)return
 for(let a of [-1,1]){
 for(let j=0;j<27;j++){
 const d=mid+rng(-5.8,5.8),deep=rng(0,1),size=rng(.3,1.42)
 const x=a*(1.68+size*.98+rng(0,.79)-deep*.4+.22*Math.sin(d*1.54))
 put(j%3===0?'CalfScan'+j%4:'Calf'+j%5,x,d,-deep*9.5-.24,size,rng(1,2.98),size*.79,rng(-.41,.41),rng(-.26,.26),rng(-.28,.28))
 }
 // Irregular teeth frozen into the lip.
 for(let group=0;group<12;group++){
   const cx=rng(.9,5)*(group%2?1:-1)
   for(let j=0;j<7;j++){
     const x=cx+rng(-.22,.22),r=rng(.018,.056),h=rng(.13,.68)
     const d=mid+a*(5.36+.32*Math.sin(2.3*x+mid+a*6))
     put('Tooth',x,d,-.22-h,r,h,r,rng(0,6),rng(-.08,.08),rng(-.07,.07))
   }
 }
 // Interleaved hanging shards undercut the two snowy lips.
 for(let j=0;j<60;j++){
   const x=rng(-7,7),d=mid+a*(6.56+.34*Math.sin(2.3*x+mid+a*6)+rng(-.18,.18))
   const h=rng(.42,2.71)
   put('Calf'+j%5,x,d,-h-1.39,rng(.27,.86),h,rng(.35,.91),rng(-.42,.42),rng(-.29,.29),rng(-.24,.24))
 }
 // Broken snow lids on both sides of the ladder, clear of the footpath.
 for(let j=0;j<70;j++){
 const x=rng(.56,5.4)*(j%2?1:-1),b=rng(.035,.235)
 put('Calf'+j%5,x,mid+a*(5.87+.32*Math.sin(2.3*x+mid+a*6)),-b*.32,b,b*.83,b*1.33,rng(-.7,.7))
 }
 }
}

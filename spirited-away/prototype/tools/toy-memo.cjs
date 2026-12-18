// Draw the two Toy-only memory puzzles without any film stills.
// Normalized coordinates and crop sizes are shared with src/trail.js.
// Run from prototype with node tools/toy-memo.cjs (uses local Chrome).
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const dest=path.resolve(__dirname,'../../.cache/toy-frames')

async function render(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  fs.mkdirSync(dest,{recursive:true})
  const page=await browser.newPage()
  for(const n of [1,4]){
   const jpeg=await page.evaluate(draw,n)
   fs.writeFileSync(path.join(dest,'chihiro00'+n+'.jpg'),Buffer.from(jpeg.split(',')[1],'base64'))
  }
 }finally{await browser.close()}
}
render().catch(err=>{console.error(err);process.exitCode=1})

function draw(n){
 const canvas=document.createElement('canvas')
 canvas.width=1920;canvas.height=1038
 const ctx=canvas.getContext('2d')
 ctx.scale(2,2);ctx.lineCap=ctx.lineJoin='round'
 let seed=958+n
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pick=list=>list[Math.floor(random()*list.length)]
 const tau=2*Math.PI,cream='#fff4d3',ink='#53312e',red='#a44436',green='#27615d'
 function at(x,y,angle,fn,scale=1){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);fn();ctx.restore()
 }
 function shadow(fn,size=8,depth=.46){
  ctx.save()
  ctx.shadowColor='rgba(46,18,21,'+depth+')'
  ctx.shadowBlur=size*2;ctx.shadowOffsetY=size*2;ctx.shadowOffsetX=size
  fn();ctx.restore()
 }
 function fill(shape,color,edge,width){
  if(color){ctx.fillStyle=color;ctx.fill(shape)}
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke(shape)}
 }
 function oval(x,y,w,h,c,s,b=1,a=0){
  const p=new Path2D();p.ellipse(x,y,w,h,a,0,tau);fill(p,c,s,b)
 }
 function rect(x,y,w,h,c,r=0,s,b=1){
  const p=new Path2D();p.roundRect(x,y,w,h,r);fill(p,c,s,b)
 }
 const path=(d,c,s,w=1)=>fill(new Path2D(d),c,s,w)
 const line=(d,s,w=1)=>path(d,null,s,w)
 function grad(x,y,u,v,...colors){
  const g=ctx.createLinearGradient(x,y,u,v)
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g
 }
 function rays(count,fn){
  for(let i=0;i<count;i++)at(0,0,tau*i/count,()=>fn(i))
 }
 function title(text,x,y,font,color){
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='bold '+font+'px KaiTi,serif';ctx.fillStyle=color;ctx.fillText(text,x,y)
 }
 function leaf(x,y,r,a,pale=false){
  const tone=pick(pale?['#abc35e','#d3cf61','#83ad60']:['#387967','#306e50','#63934b'])
  at(x,y,a,()=>{
   path('M0 0 Q-11 -14 0 -33 Q15 -11 0 0',tone,'#244c402e')
   path('M0 0 L0 -33 Q15 -11 0 0','#ffda684d')
   line('M0 1 Q2 -9 0 -24','#e5e9918c',1.1)
  },r)
 }
 function sprig(x,y,r,a){
  at(x,y,a,()=>{
   line('M0 20 Q0 -4 12 -59','#87a54e',3)
   for(let j=0;j<5;j++){
    for(const s of [-1,1])leaf(j*2,6-j*12,.8-j*.055,s*(1-.11*j),j>2)
   }
   leaf(10,-52,.78,.22,true)
  },r)
 }
 function flower(x,y,r,c,p){
  at(x,y,random()*tau,()=>{
   rays(5,()=>{
    path('M0 4C-21 -1 -23 -28 -10 -31Q-3 -33 0 -27Q10 -36 15 -27C23 -14 10 1 0 4',
     grad(0,-32,0,2,p,c),'#942e474a',.8)
    line('M-3 -7L-7 -18M2 -8L6 -22M0 -7L0 -16','#ffefd1a6',1)
   })
   oval(0,0,8,8,'#ba552b');oval(-1,-1,6,6,'#ffb32d')
   rays(9,()=>{line('M0 0L0 -10','#f8c740',1);oval(0,-10,1.8,1.8,cream)})
  },r)
 }
 function wood(){
  rect(0,0,960,519,'#572e27')
  for(let y=-47;y<519;y+=103){
   const dark=pick(['#914b39','#8e4337','#994130'])
   rect(-4,y,970,101,grad(0,y,30,y+102,dark,'#b96341',dark),3)
   rect(0,y+1,960,1,'#ffd79a6b')
   for(let j=0;j<68;j++)at(random()*1200-230,y+random()*96,0,()=>{
    line('M0 0Q69 -3 129 1T266 2',pick(['#ffbc7026','#6d311934','#ffcca029']),.5+random()*1.4)
   })
  }
 }
 function fabric(x,y,w,h,a,c){
  at(x,y,a,()=>{
   shadow(()=>rect(-w/2,-h/2,w,h,c,6),6)
   rect(-w/2+6,-h/2+6,w-12,h-12,null,5,'#fff7d493',1.2)
   ctx.save();ctx.beginPath();ctx.rect(-w/2,-h/2,w,h);ctx.clip()
   for(let j=0;j<h/16;j++)for(let i=-1;i<w/31;i++){
    at(-w/2+31*i+15*(j%2),h/2-16*j,0,()=>{
     for(let k=0;k<4;k++){
      ctx.beginPath();ctx.arc(0,0,16-4*k,Math.PI,tau)
      ctx.strokeStyle='#ffe7ba45';ctx.lineWidth=1.35;ctx.stroke()
     }
    })
   }
   ctx.restore()
  })
 }
 const brass=()=>grad(-8,-8,10,10,'#f9c670','#ffeda4','#d69643','#8c562b')
 function rivet(x,y){
  at(x,y,0,()=>{oval(0,0,6,6,brass(),ink);oval(-2,-2,2,2,cream)})
 }
 function luggage(){
  // Open travel case. The controls, labels and cropped clue are all external to the drawing.
  at(469,259,-.036,()=>{
   shadow(()=>rect(-471,-240,944,505,'#793e30',49,ink,3),15)
   rect(-465,-233,930,486,'#ae6140',44,'#e5a260',2)
   for(let s of [-1,1])for(let t of [-1,1]){
    at(428*s,209*t,0,()=>{rect(-40,-29,82,72,'#683a2d',25,ink);rivet(18*s,8*t)})
   }
   rect(-436,-211,873,438,'#103c40',22,'#e4a768',2)
   rect(-424,-186,850,404,grad(0,-186,43,225,'#103b3e','#367475','#163e40'),16)
   for(let x=-415;x<420;x+=11)rect(x,-184,2,399,'#accba225')
   for(const x of [-251,232]){
    rect(x,-239,42,504,'#663031',4,ink,2)
    rect(x+4,-237,34,500,null,1,'#d48d57',1)
    for(let y=-234;y<=252;y+=8)rect(x+8,y,1,3,'#ecd995')
    rect(x-3,178,48,52,null,6,'#efa947',6);rivet(x+20,202)
   }
  })
  fabric(205,281,286,374,-.136,'#3b7578')
  fabric(237,380,321,161,-.04,'#86a799')
  // Sun hat and grosgrain ribbon.
  at(769,226,.18,()=>{
   shadow(()=>oval(0,0,159,153,'#e1a14e','#73452a',3),10)
   for(let i=15;i<157;i+=4)oval(0,0,i,i*.96,null,pick(['#c17d37','#ffcd73','#fdea9f']),1.8)
   oval(0,-8,103,102,'#734833')
   oval(0,-16,105,103,grad(-23,-101,31,78,'#418780','#1a554d','#0d403c'))
   oval(-6,-28,95,93,grad(-52,-103,42,57,'#ffed9d','#f6ca72','#a1653f'))
   for(let i=15;i<93;i+=4)oval(-6,-28,i,i*.97,null,'#985e2240',1)
   path('M52 68L114 47L163 103L125 92L109 123Z','#245650',ink)
   path('M61 72Q139 101 123 154L94 135L69 146Z','#357062',ink)
   rect(43,55,38,25,'#316159',3,ink)
  })
  // Old folding map with ferry crossings and train tracks.
  at(711,420,-.17,()=>{
   shadow(()=>rect(-123,-71,246,142,'#fff2c9',3),6)
   rect(-116,-64,232,128,'#d5deaa')
   path('M-117 -2Q-77 47 -12 6T71 -16Q82 -54 116 -51L116 64H-117Z','#6dbdb3',cream,3)
   line('M-105 -37Q-78 20 -32 -13T42 -47L116 -25','#b15334',4)
   for(const [x,y] of [[-105,-37],[-32,-13],[41,-46],[102,-29]])oval(x,y,5,5,cream,red,2)
   for(const x of [-40,42])rect(x,-71,47,142,grad(x,0,x+47,0,'#7a472e40','#7a472e00'))
   at(76,21,.38,()=>{
    oval(0,0,27,27,'#ffefbf','#953d29',1.6)
    rays(4,()=>{path('M0 -22L7 0H0Z',ink);path('M0 -22L-7 0H0Z','#d27946')})
   })
  })
  // Camera.
  at(189,184,-.15,()=>{
   shadow(()=>rect(-92,-52,184,119,'#263339',12,ink,2),10)
   rect(-62,-61,29,12,'#b07348',2,ink)
   rect(33,-66,36,19,'#e2b47c',2,ink)
   rect(-92,-50,184,29,'#c6b497',7,'#524535',1.5)
   rect(-88,53,175,9,'#958d74',2)
   rect(-24,-63,54,32,'#ddd3b2',4,ink,2)
   rect(-17,-57,40,18,'#0d3136',2,ink)
   rect(54,-43,26,14,'#405456',3,ink)
   oval(-64,-12,7,7,'#e74e3c')
   for(const [r,c] of [[52,'#151f24'],[46,'#f2d998'],[40,'#383733'],[33,'#0d222c'],[23,'#315659'],[17,'#081923']])oval(7,8,r,r,c,ink)
   oval(0,-3,8,6,'#bff6de99');oval(13,16,4,4,'#cbe9e875')
  })
  // Envelope and postal seal.
  at(250,386,.15,()=>{
   shadow(()=>rect(-115,-65,230,130,'#ebcba4',4),6)
   path('M-115 65L-5 -21L115 65Z','#f7e5bc','#bc8a53')
   path('M-115 -65L0 26L115 -65Z','#fff1d2','#bc8a53')
   oval(2,17,22,22,red,ink);flower(2,17,.48,'#e68b69','#f5af87')
  })
  // Center of pink blossoms is (0.558,0.329) of the frame.
  at(536,171,.41,()=>{
   shadow(()=>path('M-144 18L-61 -56L82 -27L146 24L21 211L51 274L-79 265L-40 190Z',
    grad(-93,32,66,163,'#fff8e0','#fdcfa0','#bd7553'),ink,2),11)
   for(let i=-3;i<=3;i++)line('M'+i*28+' 7L-13 192L'+(i*11-14)+' 259','#608342',4)
   path('M-144 18L29 191L38 250L-77 265L-42 187Z','#bf9cc3','#784e65')
   path('M146 24L-42 189L-77 265L51 274L21 205Z',grad(43,72,4,220,'#fff2e3','#bea7d0','#907da7'),'#815165',1.4)
   line('M81 111L-12 189L-56 252','#fff1ed9c',2)
   for(let j=0;j<16;j++){
    const a=j*tau/16
    sprig(92*Math.sin(a),-74*Math.cos(a),.65+random()*.4,a-.25)
   }
   for(let j=0;j<25;j++)leaf(random()*200-100,random()*125-40,1.2,random()*tau,j%3===0)
   for(const [x,y,s] of [[-87,-34,1.13],[31,-69,1.29],[105,21,1.16],[-33,-70,1.4],[-47,47,1.18],[46,52,1],[4,76,1.08],[82,-30,1.16],[-98,29,.98],[-44,-13,1.31],[39,-9,1.5],[-7,17,1.08]]){
    shadow(()=>oval(x,y,32*s,29*s,'#aa354b'),4)
    flower(x,y,s,pick(['#cc2c5b','#c9395a','#e64d54']),pick(['#ffa1ad','#ffc0c4','#ff7695']))
   }
   for(const [x,y] of [[-27,-39],[79,26],[-63,25],[105,-43],[-96,-66],[54,75],[-23,82]]){
    flower(x,y,.53,'#eea66b','#fff4d6');flower(x+14,y+12,.34,'#efcf72',cream)
   }
   at(-13,190,-.1,()=>{
    shadow(()=>rect(-33,-11,65,21,'#ffaf33',5,ink),4)
    for(const s of [-1,1]){
     ctx.save();ctx.scale(s,1)
     path('M0 2Q46 33 44 75L18 60L11 82Q32 46 0 2','#ec9e2d',ink)
     path('M0 0Q74 -64 76 -20Q93 38 0 8Z','#ffce49','#96511e',2)
     path('M12 5Q62 -15 64 9Q55 23 12 5','#cc6827')
     ctx.restore()
    }
    rect(-14,-12,28,28,'#ffda4b',8,'#9b5424',2)
   })
  })
  for(let i=0;i<9;i++)oval(310+random()*391,100+random()*378,9,5,'#ffa4a2','#c6526c6a',1,random()*tau)
 }

 function plate(x,y,w,h){
  at(x,y,0,()=>{
   shadow(()=>oval(0,0,w,h,'#fceed1','#544138',1.8),7)
   oval(0,0,w*.946,h*.946,null,'#476f80',3)
   oval(0,0,w*.81,h*.81,grad(0,-h*.77,0,h*.77,'#bdaf98',cream),'#62919a',1)
   for(let i=0;i<38;i++)oval(Math.sin(tau*i/38)*w*.88,Math.cos(tau*i/38)*h*.88,w*.017,h*.027,'#418e92')
  })
 }
 function ticket(x,y,angle,scale,name,c){
  at(x,y,angle,()=>{
   shadow(()=>rect(-95,-63,190,126,cream,12,ink),7)
   rect(-89,-57,178,114,c,8)
   rect(-82,-50,164,100,null,6,'#ffefbd',1)
   oval(0,0,46,46,cream,'#dfb660',2)
   title(name,0,3,69,c)
   for(const s of [-1,1]){
    flower(64*s,0,.32,'#e7b575',cream)
    for(let j=0;j<5;j++)oval(88*s,-36+18*j,3,3,cream)
   }
  },scale)
 }
 function chicken(){
  plate(213,348,137,94)
  at(213,347,-.1,()=>{
   for(let i=0;i<25;i++)leaf(75*Math.cos(i),43*Math.sin(i),1,random()*tau,true)
   for(let i=0;i<6;i++)oval(94*Math.cos(i),57*Math.sin(i),12,10,'#d8512d',ink)
   shadow(()=>oval(0,-6,74,54,grad(-21,-57,22,40,'#ffdb7b','#ea8834','#b24a1e','#69261c'),ink,2),7)
   for(const s of [-1,1]){
    ctx.save();ctx.scale(s,1)
    path('M48 -34Q92 -60 83 -24Q76 7 57 7L68 -22Z','#bf511e','#773219',2)
    at(41,19,-.76,()=>{
     rect(-7,12,15,52,cream,6,ink,1)
     oval(-6,62,9,8,cream);oval(6,62,9,8,cream)
     shadow(()=>path('M-8 43C-61 5 -29 -27 2 -24C35 -21 29 22 7 43Z',
      grad(-26,0,24,3,'#9e3617','#ffad40','#b23f16','#77321a'),ink,1.4),3)
     oval(-5,-11,10,4,'#ffe891',null,1,-.3)
    })
    ctx.restore()
   }
   for(let i=0;i<70;i++)oval(86*random()-43,-37+random()*41,2,1,pick(['#ffdf88','#8d4112','#d85f20']),null,1,random()*tau)
   oval(-16,-33,22,6,'#ffefb496',null,1,-.31)
   oval(5,-40,6,3,'#ffefb4')
  })
 }
 function meal(){
  fabric(218,285,331,443,.089,'#c66560')
  fabric(724,254,319,473,-.068,'#265b65')
  fabric(474,270,178,661,.054,'#d28d44')
  ticket(226,168,-.115,1,'母','#b44036')
  ticket(420,75,.087,.706,'千','#277365')
  ticket(697,132,.098,1,'父','#304e67')
  chicken()
  // Steamer with pleated buns.
  at(489,330,0,()=>{
   shadow(()=>oval(0,0,119,124,'#ae5e2c',ink,2),10)
   oval(0,-12,119,122,'#e39447',ink,2)
   oval(0,-14,111,114,'#c0853d','#f6c97b',4)
   oval(0,-12,104,105,'#603222','#97591e',7)
   for(let j=0;j<12;j++)leaf(random()*109-52,random()*112-55,2.13,random()*tau)
   for(const [x,y] of [[-42,-59],[34,-64],[-66,11],[56,12],[-14,48],[-6,-6]]){
    at(x,y,random()*tau,()=>{
     shadow(()=>oval(0,0,35,32,grad(-7,-27,15,32,'#fff6d9','#f3d9a9','#b0673d')),6)
     rays(9,()=>path('M0 -3Q-12 -13 4 -28Q-6 -11 3 -3','#b8835366'))
     oval(0,0,6,5,'#c3834f')
     oval(-2,-2,3,2,cream)
    })
   }
  })
  // Tea in a salt-glazed cup.
  at(760,346,0,()=>{
   shadow(()=>oval(0,0,83,78,'#542835','#321b25',2),6)
   oval(0,0,76,71,null,'#eab861',1)
   oval(0,0,61,57,'#321b25')
   shadow(()=>oval(0,1,51,56,grad(-47,0,52,4,'#81432d','#ec9c60','#883c25','#4e271c'),ink),7)
   for(let j=0;j<80;j++)oval(random()*72-36,24+random()*17,1,1,'#6831238c')
   oval(0,-11,51,41,'#f6d598','#d89543',3)
   oval(0,-11,45,35,grad(0,-42,0,23,'#592619','#e09530','#9d5625'),'#7d4027',2)
   oval(-18,-23,19,6,'#ffffbd88',null,1,-.4)
   oval(8,-26,5,3,cream)
   leaf(19,2,.44,1,true)
   line('M-12 -23Q-30 -44 -14 -61T-23 -109M12 -32Q-3 -54 11 -67T6 -98','#fffce37a',4)
  })
  at(862,336,.14,()=>{
   shadow(()=>rect(-27,46,56,18,cream,8,ink),4)
   for(let s of [-1,1]){
    at(s*9,0,-.024*s,()=>{
     shadow(()=>path('M-6 -139H6L3 131H-3Z','#8d3423',ink,1.5),3)
     for(let y=-126;y<-96;y+=7)rect(-5,y,10,3,'#ffcb65')
     line('M-2 -132L-1 99','#efa064',1)
    })
   }
  })
  // Small side dishes and fallen flowers.
  function fruit(x,y){
   plate(x,y,79,70)
   for(let i=0;i<6;i++)at(x+39*Math.cos(i*1.05),y+34*Math.sin(i*1.05),0,()=>{
    shadow(()=>oval(0,0,20,19,grad(-10,-15,9,14,'#ffcd6f','#e85834','#a92b24')),3)
    oval(-8,-9,5,3,'#ffefa2')
   })
   sprig(x-9,y+17,.57,.4)
  }
  fruit(44,56);fruit(942,476)
  plate(915,69,80,69)
  for(let i=0;i<4;i++)at(884+60*(i%2),43+50*Math.floor(i/2),i,()=>{
   shadow(()=>oval(0,0,28,26,'#173333'),4)
   oval(0,-3,23,21,cream);rect(-13,-14,22,22,'#e77040',4);rect(4,-14,9,22,'#70934e',3)
  })
  for(let i=0;i<3;i++)sprig(428+i*5,521,1.1,-1+i*.44)
  sprig(538,-1,1.15,2.82)
  for(const [x,y] of [[51,212],[114,479],[388,167],[544,23],[911,390],[623,461]]){
   flower(x,y,.76,'#dc6862','#ffceb9');flower(x+27,y+17,.5,'#d18163',cream)
  }
  for(let i=0;i<38;i++)oval(random()*960,501+random()*43,8,4,'#ffb696',null,1,random()*tau)
 }
 wood()
 if(n===1)luggage()
 else meal()
 // Sunlight across the page, grain and a soft pigment vignette.
 path('M-52 0H249L569 519H263Z M332 0H388L710 519H652Z','#fff1ac1a')
 for(let i=0;i<158;i++)oval(random()*960,random()*519,1.1,1.1,'#ffefa475')
 const frame=ctx.getImageData(0,0,1920,1038)
 const pixels=frame.data
 for(let y=0;y<1038;y++)for(let x=0;x<1920;x++){
  const idx=(y*1920+x)*4,shade=Math.max(0,((x-900)/960)**2+((y-507)/519)**2-.5)
  const noise=8*(random()+random()-1)
  for(let j=0;j<3;j++)pixels[idx+j]=pixels[idx+j]*(1-.145*shade)+noise+2
 }
 ctx.putImageData(frame,0,0)
 return canvas.toDataURL('image/jpeg',.91)
}

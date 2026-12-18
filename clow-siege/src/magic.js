// Spell geometry is generated in lane coordinates. Paths change from wind-up through impact to decay.
const tau=Math.PI*2,{sin,cos}=Math
const groups={
 wind:[1,2,7,17,18,32,46],fire:[37],ice:[36,43],storm:[10,30],tide:[4,6,39,40],
 seal:[13,28,45,27,51],flower:[5,12,31],blade:[11,15,22,33,38],earth:[48,52],
 void:[3,8,9,16,19,23,24,26,35,44,47,49,53],clock:[14,29],star:[20,21,25,34,41,42,50]
}
const styles={
 wind:['#55fccb','wind'],fire:['#ff8452','fire'],ice:['#87efff','ice'],storm:['#b5a5ff','bolt'],tide:['#67e9ff','water'],
 seal:['#ffd387','shield'],flower:['#ffadd6','heal'],blade:['#ffd489','slash'],earth:['#f9b65d','heavy'],
 void:['#cc90ff','void'],clock:['#99eaff','spell'],star:['#fff8ab','spell']
}
const gamma=n=>.5+.5*sin(157.1*n+cos(n*15.7)*18.3)
const glowSprites=new Map()
export function glow(c,x,y,r,col,alpha=.7){
 let sp=glowSprites.get(col)
 if(!sp){
  sp=document.createElement('canvas');sp.width=sp.height=100
  const d=sp.getContext('2d'),g=d.createRadialGradient(50,50,0,50,50,50)
  g.addColorStop(0,'#fff');g.addColorStop(.15,col+'ba');g.addColorStop(.5,col+'41');g.addColorStop(1,col+'00')
  d.fillStyle=g;d.fillRect(0,0,100,100);glowSprites.set(col,sp)
 }
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=alpha;c.drawImage(sp,x-r,y-r,2*r,2*r);c.restore()
}
export function magicStyle(id){
 const type=Object.keys(groups).find(k=>groups[k].includes(id))||'star'
 return {type,color:styles[type][0],sound:styles[type][1]}
}
function line(c,pts,col,w,fill=false){
 c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
 if(fill){c.closePath();c.fillStyle=col;c.fill()}else{c.strokeStyle=col;c.lineWidth=w;c.stroke()}
}
function band(c,pts,col,w){line(c,pts,col+'35',w*4);line(c,pts,col,w*1.8);line(c,pts,'#fffff2',w*.6)}
function crystal(c,x,y,h,w,col,lean,earth=false){
 c.save();c.translate(x,y);c.rotate(lean)
 const a=earth?'#7f384c':'#2966c2',b=earth?'#d47b50':'#49bdd5'
 line(c,[0,0,-w,-h*.32,-w*.7,-h*.68,0,-h,w,-h*.47,w*.82,-.14*h],a,0,true)
 line(c,[0,0,-w,-h*.32,0,-h*.48,w,-h*.47],b,0,true)
 line(c,[-w,-h*.32,-w*.7,-h*.68,0,-h,0,-h*.48],col,0,true)
 line(c,[0,-h,0,-h*.48,w,-h*.47],earth?'#ffeba4':'#ddfeff',0,true)
 line(c,[0,0,-w,-h*.32,-w*.7,-h*.68,0,-h,w,-h*.47,w*.82,-.14*h,0,0],'#fffcdc',1)
 c.restore()
}
function wing(c,x,y,h,ang,col){
 c.save();c.translate(x,y);c.rotate(ang);c.scale(h/90,h/90)
 c.beginPath();c.moveTo(0,0);c.bezierCurveTo(3,-29,56,-28,87,-71)
 c.quadraticCurveTo(87,-48,55,-31);c.lineTo(77,-40)
 c.quadraticCurveTo(65,-12,33,-14);c.lineTo(59,-9);c.quadraticCurveTo(37,7,0,0)
 c.fillStyle='#fffbe3';c.fill();c.strokeStyle=col;c.lineWidth=1.9;c.stroke()
 c.beginPath();c.moveTo(2,-3);c.quadraticCurveTo(35,-16,77,-56);c.stroke();c.restore()
}
function ring(c,x,y,r,col,w,a=0,b=tau){
 c.beginPath();c.arc(x,y,Math.max(.1,r),a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
function missile(c,x,y,p,col,angle){
 c.save();c.translate(x,y);c.rotate(angle)
 let trail=40+sin(Math.PI*p)*80
 line(c,[-trail,0,-10,4,4,0,-12,-4],col+'7a',0,true)
 line(c,[-trail*.76,0,0,0],'#fffedb',2)
 line(c,[-13,-6,4,0,-13,6,-9,0],col,0,true)
 glow(c,0,0,14,col);c.restore()
}
export function projectile(c,f,p){
 const {x,y,tx,ty,col}=f,dx=tx-x,dy=ty-y
 const h=f.bow?26:13,py=y+dy*p-sin(p*Math.PI)*h,px=x+dx*p
 if(f.bow)missile(c,px,py,p,col,Math.atan2(dy-h*Math.PI*cos(p*Math.PI),dx))
 else{
  let pt=[]
  for(let i=0;i<=10;i++){let a=Math.max(0,p-i*.035);pt.push(x+dx*a,y+dy*a-sin(a*Math.PI)*h)}
  band(c,pt,col,1.8);glow(c,px,py,f.tower?23:16,col,1)
 }
}
export function melee(c,f,p){
 let a=p*2.9-2.5,r=f.heavy?45:30
 c.save();c.translate(f.x,f.y);c.scale(f.dir,.86)
 ring(c,-13,0,r,f.col+'5a',11,a-1.2,a);ring(c,-13,0,r,f.col,4,a-1.2,a)
 ring(c,-13,0,r,'#fffbea',2,a-.93,a)
 glow(c,-13+cos(a)*r,sin(a)*r,17,f.col);c.restore()
}
export function castArt(c,f,p){
 const {id,col,typeName,y,targets,x}=f,m=Math.sin(Math.PI*p),ease=1-(1-p)**3
 c.lineCap='round';c.lineJoin='round'
 if(typeName==='fire'){
  for(let i=0;i<13;i++){
   const a=p*1.43-i*.038
   if(a<=0||a>=1)continue
   c.save();c.translate(306+61*i,y+2);c.scale(1,Math.sin(a*Math.PI)**.65)
   const curl=17*sin(a*8+i*3),h=70+42*gamma(i+3)
   glow(c,0,-28,70,'#ff6035',.55)
   for(let j=0;j<3;j++){
    c.beginPath();c.moveTo(-29,0)
    c.bezierCurveTo(-42,-29,5,-52,curl,-h);c.quadraticCurveTo(23+curl,-64,13,-36)
    c.lineTo(31,-54);c.quadraticCurveTo(36,-9,12,0)
    c.fillStyle=['#ff4129c9','#ff9f31ed','#fff2a1'][j];c.fill();c.scale(.64,.71)
   }
   c.restore()
  }
  for(let i=0;i<39;i++){
   let px=290+i*20+17*sin(i+p*7),py=y-(30+140*gamma(i))*p
   line(c,[px,py,px+4,py-11*m],i%2?'#ffcd60':'#fffbd2',2)
  }
 }else if(typeName==='storm'){
  for(let i=0;i<targets.length;i++){
   let a=targets[i],pts=[],seed=Math.floor(p*10)+i*12
   if(p<i*.035||p>.83)continue
   for(let k=0;k<11;k++){
    let sx=a.x+65-6.5*k+(k<10?34*(gamma(k+seed)-.5):0)
    pts.push(sx,y-162+k*13)
    if(k===4||k===6)band(c,[sx,y-162+k*13,sx-40,y-137+k*13,sx-56,y-140+k*13,sx-66,y-125+k*13],col,1.6)
   }
   band(c,pts,col,3);glow(c,a.x,y-30,54,col)
  }
 }else if(typeName==='ice'||typeName==='earth'){
  for(let i=0;i<17;i++){
   let a=p*1.5-i*.029
   if(a<=0||a>=1)continue
   let h=(38+gamma(i+4)*69)*Math.min(1,a*5,(1-a)*3),px=353+i*43,rock=typeName==='earth'
   crystal(c,px,y+3,h,15+i%4*2,col,sin(i*3)*.27,rock)
   glow(c,px,y-7,35,col,.58)
   crystal(c,px+24,y-a*61-45*gamma(3*i),16*m,4,col,a*7,rock)
  }
 }else if(typeName==='wind'||typeName==='tide'){
  let wind=typeName==='wind',pos=200+p*949
  c.save();c.globalCompositeOperation='lighter'
  for(let j=0;j<4;j++){
   let pts=[]
   for(let i=0;i<39;i++){
    let a=1-i/38
    pts.push(pos-i*10,y-30-(wind?21:7)-sin(p*8+j*1.37-i*.155)*a*43)
   }
   line(c,pts,col+'55',5+j*1.5);line(c,pts,j%2?col:'#ffffff',1.8)
  }
  c.restore()
  if(wind){
   if([2,7,32].includes(id))for(let i=0;i<3;i++)wing(c,pos-i*117,y-18-i%2*45,69+16*sin(i+p*8),.22*cos(p*15+i),col)
   else for(let j=0;j<6;j++){
    const r=(19+j*10)*(.6+.4*m)
    c.save();c.translate(pos+sin(j+p*9)*9,y-8-20*j);c.scale(1,.27)
    ring(c,0,0,r,col,6,p*17+j,p*17+j+4.8);ring(c,0,-5,r,'#f8ffc9',2,p*16+j,p*16+j+4);c.restore()
   }
  }else{
   if(id===6)for(let i=0;i<62;i++){
    let px=290+gamma(i)*705,py=y-145+(p*369+gamma(i+6)*155)%154
    line(c,[px,py,px+7,py-21],col,1.7)
   }
   else{
    c.beginPath();c.moveTo(pos-189,y)
    c.bezierCurveTo(pos-81,y,pos-43,y-157,pos+40,y-75)
    c.bezierCurveTo(pos-30,y-115,pos-10,y-6,pos+46,y)
    c.fillStyle='#058deba8';c.fill();c.lineWidth=4;c.strokeStyle='#95fffb';c.stroke()
    for(let j=0;j<27;j++)ring(c,pos+112*gamma(j)-67,y-15-99*gamma(j+13),3+j%7,'#cffbffb9',1.6)
   }
  }
 }else if(typeName==='flower'){
  for(let i=0;i<48;i++){
   let px=195+691*gamma(i)+p*85,py=y-155*gamma(i+3)+34*sin(i+p*6)
   c.save();c.translate(px,py);c.rotate(i+p*7);c.scale(m,m)
   for(let j=0;j<(i%4?1:5);j++){
    c.rotate(1.257);c.beginPath();c.ellipse(0,-5,4,7,0,0,tau);c.fillStyle=i%2?'#fff9c9':'#ff96c9';c.fill()
   }
   c.restore()
  }
  if(id===5)for(let a of targets){
   let pts=[]
   for(let i=0;i<=24;i++)pts.push(a.x+20*cos(i*.54+p*6),y-3.5*i*m)
   band(c,pts,'#57df85',3)
  }
 }else if(typeName==='blade'){
  if(id===38)for(let i=0;i<17;i++){
   let a=p*1.5-i*.031
   if(a>=0&&a<=1)missile(c,360+38*i-160*(1-a),y-185+a*175,a,col,.84)
  }
  else for(let j=0;j<3;j++){
   let a=p*1.6-j*.23;if(a<=0||a>=1)continue
   let px=targets[j%targets.length].x,py=y-52
   c.save();c.translate(px,py);c.rotate(j%2?-.59:.53);c.scale(Math.sin(Math.PI*a),Math.sin(Math.PI*a))
   line(c,[-149,0,-12,-14,149,0,4,14],col+'bb',0,true)
   line(c,[-156,0,0,-5,156,0,0,5],'#fff6d4',0,true);glow(c,0,0,69,col);c.restore()
  }
 }else if(typeName==='seal'){
  for(let a of targets){
   c.save();c.translate(a.x,y-43);c.scale(.8*m,1.1*m)
   for(let j=0;j<2;j++){
    let pts=[]
    for(let i=0;i<7;i++)pts.push(cos(i*tau/6)*(45+j*6),sin(i*tau/6)*(45+j*6))
    if(!j)line(c,pts,'#89eeff48',0,true)
    line(c,pts,j?col:'#fff',2)
   }c.restore()
  }
 }else if(typeName==='void'){
  c.save();c.translate(x,y-58)
  let r=60*m
  let g=c.createRadialGradient(0,0,1,0,0,Math.max(2,r*1.45))
  g.addColorStop(0,'#080725');g.addColorStop(.6,'#351350b9');g.addColorStop(1,'#7036c200')
  c.fillStyle=g;c.fillRect(-100,-100,200,200)
  ring(c,0,0,r*.8,'#d6a1ff',2)
  for(let i=0;i<7;i++){
   const pts=[]
   for(let j=0;j<32;j++){
    let d=r*(.72+j*.036),a=tau*i/7+p*6+j*.095
    pts.push(d*cos(a),d*sin(a)*.74)
   }
   line(c,pts,i%2?'#f49eff':'#a168fb',2)
  }
  c.restore()
 }else if(typeName==='clock'){
  c.save();c.translate(600,214)
  for(let j=0;j<60;j++){
   c.rotate(tau/60);line(c,[0,-145,0,j%5?-139:-123],col,j%5?1:4)
  }
  ring(c,0,0,145,'#c9f7ff',1.5);c.rotate(-ease*6)
  line(c,[0,-115,0,0,46,-45],col,4);c.restore()
 }else{
  for(let j=0;j<18;j++){
   let a=gamma(j)*tau+p,r=115*ease
   glow(c,x+cos(a)*r*1.8,y-65+sin(a)*r*.67,17*m+1,col)
  }
 }
}
export function finisher(c,f,p){
 let h=sin(p*Math.PI),v=1-(1-p)**4
 c.save();c.translate(600,216)
 for(let dir of [-1,1]){
  c.save();c.scale(dir,1)
  for(let i=0;i<5;i++)wing(c,40*h,28-i*15,(215+i*27)*v,.62-i*.17+.14*sin(p*7),'#ffbd78')
  c.restore()
 }
 c.restore()
 for(let i=0;i<12;i++){
  const x=200+i*76,t=(i*.8)%1*.2
  if(p<t)continue
  let a=Math.min(1,(p-t)*2.1),py=-57+480*a
  band(c,[x+38,py-200,x,py],'#ffd972',2+3*h)
  glow(c,x,py,38,'#ffd577')
 }
}

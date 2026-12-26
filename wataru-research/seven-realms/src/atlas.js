import {file} from './files.js'
import {chapters,nums} from './chapters.js'

// One projection for the height samples, real road geometry, icons and pointer picking.
// Each chart unit represents four metres. Hit testing, raster and route lines use the same scale.
const W=348,H=W/2,R=156,TAU=Math.PI*2
const distance=(p,q)=>Math.round(Math.hypot(p.x-q.x,p.z-q.z))
const where=p=>'left:'+(50+p.x*25/W)+'%;top:'+(50+p.z*25/W)+'%'
const gold='#ffe3a0',ink='#123246'
const ranges=[
 '4ca98d 84bf80 accd86 d6d894 d7aa72',
 '318c7e 58aa75 89bb71 c8d675 d9ae62',
 'cf9562 e4b16b edc880 f4d997 c88755',
 '5fa3b3 89bcd3 a2ccdf cbe4eb 8f9ab9',
 '477e8a 628b9c 7ea6a4 abc0aa a98d87',
 '39a6a7 64c1ab 9ad2ac e6dba8 c89767',
 'a285a1 c39c96 d9b487 e9d08f c18172'
]
function line(g,points,color,w,dash=[]){
 g.beginPath();for(let [x,z] of points)g.lineTo(x,z)
 g.lineCap='round';g.lineJoin='round';g.lineWidth=w;g.strokeStyle=color;g.setLineDash(dash);g.stroke();g.setLineDash([])
}
function disk(g,x,y,r,fill,edge,w=1){
 g.beginPath();g.arc(x,y,r,0,TAU)
 if(fill){g.fillStyle=fill;g.fill()}
 if(edge){g.lineWidth=w;g.strokeStyle=edge;g.stroke()}
}
function text(g,s,x,z,n,col,edge=ink){
 g.textAlign='center';g.textBaseline='middle';g.font='bold '+n+'px "Microsoft YaHei",sans-serif'
 g.lineWidth=1.65;g.strokeStyle=edge;g.strokeText(s,x,z);g.fillStyle=col;g.fillText(s,x,z)
}
function paintTerrain(field){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d'),N=W*2
 canvas.width=canvas.height=N
 const a=g.createImageData(N,N),h=new Float32Array(N*N)
 const palette=('39adca '+ranges[field.level-1]+' a87960 cba484 ffe3be fff9e7').split(' ').map(c=>c.match(/../g).map(v=>parseInt(v,16)))
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)h[y*N+x]=field.ground((x/2-H)*4,(y/2-H)*4)
 let seed=field.level*43259
 function noise(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){
   let X=x/2-H,Z=y/2-H,i=x+y*N
   if(X*X+Z*Z>R*R)continue
   let b=h[i],v=b<-.32?0:b<2?1:b<6?2:b<12?3:b<19?4:b<26?5:b<36?6:b<46?7:b<62?8:9
   let dx=h[i+1]-h[i-1],dz=h[i+N]-h[i-N],k=1+Math.min(.22,Math.max(-.32,(dx+dz)*.19))
   if(b>1&&(Math.floor(b/5)!==Math.floor(h[i+1]/5)||Math.floor(b/2)!==Math.floor(h[i+N]/2)))k*=.84
   let wash=noise()*14-7+2*Math.sin(X*.52+Math.cos(Z*.4)*2)+2*Math.sin(Z*.87)
   for(let j=0;j<3;j++)a.data[i*4+j]=palette[v][j]*k+wash
   a.data[i*4+3]=255
 }
 g.putImageData(a,0,0);g.translate(N/2,N/2);g.scale(2,2)
 disk(g,0,0,R,null,'#f7e5ae',1.65);disk(g,0,0,R+3,null,'#dcb783',.48)
 for(let k=0;k<120;k++){
  let x=Math.cos(k*TAU/120),y=Math.sin(k*TAU/120),r=k%5===0?164:161
  line(g,[[x*159,y*159],[x*r,y*r]],'#f6dfaeac',k%5===0?.85:.4)
 }
 g.save();g.scale(.25,.25)
 for(const q of field.world.roads)line(g,q.line,'#745332a8',q.width+4.4)
 for(const q of field.world.roads){
   line(g,q.line,'#f5dea0',q.width+.25)
   line(g,q.line,'#fff8dc',1.34,[4,7])
 }
 for(const plan of field.world.townPlans)for(let path of plan.streets)line(g,path,'#fce0a3',4.8)
 for(const q of field.world.doors){g.save();g.translate(q.houseX,q.houseZ);g.rotate(-q.a);g.fillStyle='#946246';g.fillRect(-q.width/2,-q.depth/2,q.width,q.depth);g.restore()}
 disk(g,0,0,22,'#e1bd89','#fff5d8',5)
 g.restore()
 for(const peak of field.world.peaks.slice(0,4)){
  const p={x:peak.x/4,z:peak.z/4,y:peak.y}
  line(g,[[p.x-7,p.z+3],[p.x-1,p.z-6],[p.x+5,p.z+3],[p.x-7,p.z+3]],ink,2)
  g.fillStyle='#f8d191';g.fill();line(g,[[p.x-4,p.z-1],[p.x-1,p.z-5],[p.x+1,p.z-1]],'#fff8eb',1.8)
  text(g,Math.round(p.y)+'m',p.x,p.z+8,7,'#fff2d5')
 }
 return canvas
}
const kinds={find:'寻物',fight:'讨伐',deliver:'传递',quiz:'答题',device:'机关'}
const states=['待接取','进行中','待交付','已完成']
const btn=(action,label,css='',extra='')=>'<button type="button" data-at="'+action+'" class="'+css+'" '+extra+'>'+label+'</button>'
const key=(p,name)=>({pin:[p.x,p.z],name})
const house='<svg viewBox="0 0 24 24"><path d="M1 11Q7 9 12 3Q17 9 23 11L21 13H3Z M5 15H19V22H14V17H10V22H5Z" fill="currentColor" stroke="none"/></svg>'
export function createAtlas(field,api){
 const {posts,rec,level,bag,todos,status,devices,topics,world,track,travel}=field
 const chapter=chapters[level-1],P=api.P,gate={x:0,z:-618},trial=world.peaks?.[3]
 const record=()=>rec.windBest?rec.windBest.toFixed(1)+' 秒':'未完成'
 const seen=s=>rec.visited.includes(s.i),done=()=>todos.filter(s=>status(s.i)===3).length
 let base,el,mode,selected,job,choice
 const $=q=>el.querySelector(q)
 // Both handlers belong to the current dialog subtree. There are no window
 // listeners, frame callbacks, or intervals to keep old realms alive.
 function detach(){
   if(!el)return
   el.onclick=null
   const canvas=$('#atlasMap')
   if(canvas)canvas.onclick=null
   el.remove();el=null
 }
 function leave(){detach();api.resume()}
 function open(page,body){
   detach()
   mode=page
   let clock=Math.floor(api.time?.()??8)
   const nav=btn('map','地图',page==='map'?'on':'')+btn('journal','委托',page==='journal'?'on':'')+btn('bag','背包',page==='bag'?'on':'')+btn('layers','七境全图')+btn('album','回忆画卷')
   api.modal('<div class="at-shell at-'+page+'"><header><svg class="em"><use href="#crest"/></svg><div><small>第'+nums[level-1]+'界层　'+String(clock%24).padStart(2,'0')+' 时</small><h2>'+chapter.land+'</h2></div><nav>'+nav+'</nav>'+btn('exit','×','at-close','aria-label="继续冒险"')+'</header>'+body+'</div>',[],leave,true)
   const panel=document.getElementById('panel'); panel.classList.add('atlas')
   el=panel.querySelector('.at-shell')
   el.onclick=e=>{
     let b=e.target.closest('button[data-at]')
     if(!b||b.disabled)return
     api.sound?.sfx?.('switch')
     act(b.dataset.at)
   }
 }
 function act(v){
   let [op,i]=v.split(':'),n=+i
   switch(op){
    case 'streets':return street(selected)
    case 'door':{const d=world.doors.filter(q=>q.town===selected)[n];track({door:d.id});return leave()}
    case 'below':return below()
    case 'trackgate':{const d=field.routes[n];track({door:d.id});return leave()}
    case 'zoomBack':return map(selected)
    case 'map':return map()
    case 'journal':return journal()
    case 'bag':return pack()
    case 'layers':detach();return api.showMap()
    case 'album':detach();return api.album()
    case 'exit':return leave()
    case 'home':travel(-1);break
    case 'warp':travel(selected);break
    case 'wind':choice=key(trial,'风翼试炼');track(choice);return detail(true)
    case 'town':choice=null;selected=n;return detail(true)
    case 'task':job=n;return journal(n)
    case 'route':track({town:selected});return leave()
    case 'device':track({device:n});return leave()
    case 'follow':track({job:n});return leave()
    case 'cancel':track(null);choice=null;return mode==='map'?detail():mode==='bag'?pack():journal(job)
    case 'main':track(null);return leave()
    case 'eat':field.useFood(i||'meal');return pack()
    case 'center':return map(n)
    case 'mark':track(choice);return leave()
    case 'story':return story(posts[selected])
    case 'return':return map(selected)
   }
   if(document.getElementById('veil').hidden)detach()
 }
 function story(s){
   open('story','<article><img src="'+file('story'+s.ep+'.jpg')+'" alt="'+s.episode.name+'"><small>第 '+s.ep+' 话　·　'+s.place+'</small><h2>'+s.episode.name+'</h2><p>'+s.episode.summary+'</p>'+btn('return','返回舆图','bright')+'</article>')
 }
 function map(n){
   const r=rec.track
   choice=null
   selected=Number.isInteger(n)&&posts[n]?n:r?.town??field.area?.i??posts.reduce((u,v)=>distance(P(),u)<distance(P(),v)?u:v).i
   open('map','<div class="at-layout"><div class="at-sheet"><div class="at-disk"><canvas id="atlasMap" width="1044" height="1044" aria-label="地形图，点选可标记位置"></canvas></div><footer>点空地标记　<span>◆ 主线</span>　<b>✦ 虹晶</b>　<i>● 敌人</i>　▲ 山峰</footer></div><aside class="at-info"></aside></div>')
   base??=paintTerrain(field)
   const disk=$('.at-disk')
   for(const [i,q]of field.routes.slice(0,2).entries())disk.insertAdjacentHTML('beforeend',btn('below',i?'殿':'洞','at-depth','data-below="'+i+'" style="'+where(q)+'" title="'+q.name+'"'))
   if(trial)disk.insertAdjacentHTML('beforeend',btn('wind','风翼试炼','at-trial','style="'+where(trial)+'" title="追踪试炼 · '+record()+'"'))
   for(const s of posts){
     const northLabel=field.routes.slice(0,2).some(q=>Math.abs(q.x-s.x)<142&&q.z>s.z&&q.z-s.z<155)
     const d=s.i%2?((s.i-1)/2):-1
     const chip=d<0?'':'<i title="'+topics[d]+'">'+(rec.devices.includes(d)?'✓':['◎','♢','✧'][d])+'</i>'
     const mark=s.task&&status(s.i)<3?'<em>'+['!','·','✓'][status(s.i)]+'</em>':''
     disk.insertAdjacentHTML('beforeend',btn('town:'+s.i,house+'<span>'+s.place+'</span>'+chip+mark,'at-town'+(northLabel?' north-label':'')+(seen(s)?' found':''),'data-town="'+s.i+'" style="'+where(s)+'" aria-label="'+s.place+'"'))
   }
   $('#atlasMap').onclick=e=>{
     const r=e.currentTarget.getBoundingClientRect()
     let x=(e.clientX-r.left)/r.width*W-H,z=(e.clientY-r.top)/r.height*W-H
     const len=Math.hypot(x,z)
     if(len>R+4)return
     if(len>154){x*=154/len;z*=154/len}x*=4;z*=4
     let target={x,z},name='我的标记'
     if(trial&&distance(target,trial)<28)return act('wind')
     for(const [p,label] of [[gate,'北门 · 虹桥'],...field.peaks.map(p=>[p.pos,'风之峰']),...api.crystals().filter(c=>c.obj.visible).map(c=>[c.pos,'虹晶'])]){
       if(distance(target,p)<18){target=p;name=label;break}
     }
     choice=key(target,name);track(choice);detail(true)
   }
   detail()
 }
 function draw(){
   let g=$('#atlasMap').getContext('2d')
   g.setTransform(3,0,0,3,3*H,3*H);g.clearRect(-H,-H,W,W);g.drawImage(base,-H,-H,W,W)
   // Compass rose and 160-metre scale
   g.save();g.translate(-140,-129)
   disk(g,0,0,16,null,'#eec781',.55)
   for(let j=0;j<8;j++){
     let r=j%2?11:20
     g.beginPath();g.moveTo(-3,0);g.lineTo(0,-r);g.lineTo(3,0);g.closePath();g.fillStyle=!j?'#ff7056':j%2?'#b69565':gold;g.fill()
     g.rotate(TAU/8)
   }
   disk(g,0,0,3,ink,gold);text(g,'北',0,-27,10,gold);g.restore()
   line(g,[[-161,149],[-161,153],[-121,153],[-121,149]],gold,1.4)
   line(g,[[-141,150],[-141,153]],gold,1.5)
   text(g,'160 m',-141,143,8,gold)
   text(g,'北门',0,-138,8.3,gold)
   text(g,'中央广场',0,field.routes.slice(0,2).some(q=>Math.abs(q.x)<105&&q.z>30&&q.z<180)?-22:30,7,'#fff8dc')
   for(let f of api.foes())if(!f.dormant&&f.hp>0)disk(g,f.pos.x/4,f.pos.z/4,2.6,'#fa544b','#6c232c',1)
   for(let c of api.crystals())if(c.obj.visible)text(g,'✦',c.pos.x/4,c.pos.z/4,7,'#6cffff')
   let main=api.mainTarget(),goal=field.taskTarget()
   if(main?.pos)text(g,'◆',main.pos.x/4,main.pos.z/4,11,'#ffbc33')
   const p={x:P().x/4,z:P().z/4}
   if(goal?.pos){
     let a={x:goal.pos.x/4,z:goal.pos.z/4}
     line(g,[[p.x,p.z],[a.x,a.z]],'#094254b0',2.9,[2,3.4])
     line(g,[[p.x,p.z],[a.x,a.z]],'#fff3a7',1.6,[2,3.4])
     disk(g,a.x,a.z,8,null,ink,2.5);disk(g,a.x,a.z,8,null,gold,1.4)
     if(rec.track)text(g,'✦',a.x,a.z,13,gold)
   }
   g.save();g.translate(p.x,p.z);g.rotate(-api.yaw())
   disk(g,0,0,8,'#063750af','#f5f4da',.8)
   line(g,[[0,-9],[5,5],[0,3],[-5,5],[0,-9]],ink,2.7);g.fillStyle='#ffffff';g.fill()
   g.restore()
 }
 function target(){
   let goal=field.taskTarget()
   return '<div class="at-target"><span>'+(!rec.track?'主线':'追踪')+'　'+(goal?.text||chapter.title)+(goal?.pos?' · '+distance(P(),goal.pos)+' m':'')+'</span>'+(rec.track?btn('cancel','取消追踪','muted'):'')+'</div>'
 }
 function detail(jump=false){
   draw()
   for(let a of el.querySelectorAll('.at-town')){
     let i=+a.dataset.town
     a.classList.toggle('active',!choice&&selected===i)
     a.classList.toggle('tracking',rec.track?.town===i||rec.track?.job===i&&status(i)!==1)
     a.classList.toggle('here',distance(P(),posts[i])<10)
   }
   let html=target()
   const s=posts[selected],d=(s.i-1)/2
   if(choice){
     const [x,z]=choice.pin
     if(choice.name==='风翼试炼')html+='<div class="at-divider"><small>本层最佳纪录　'+record()+'</small></div>'
     html+='<div class="at-divider"><small>自由标记　/　'+distance(P(),{x,z})+' m</small><h2>'+choice.name+'</h2><p>'+(x<0?'西':'东')+Math.round(Math.abs(x))+' m　'+(z<0?'北':'南')+Math.round(Math.abs(z))+' m　海拔 '+Math.round(field.ground(x,z))+' m</p><p>跟随金色路标前进，靠近标记后会自动恢复主线指引。</p>'+btn('mark','前往标记','bright')+'</div>'
   }else{
     html+='<div class="at-title"><small>第 '+s.ep+' 话　·　'+(seen(s)?'已抵达':'未探索')+'</small><h2>'+s.place+'</h2><span>'+distance(P(),s)+' m</span></div>'
     html+='<div class="at-row">'+btn('route','追踪城镇','bright')+btn('warp',seen(s)?'传送至此':'抵达后可传送','','data-warp="'+selected+'" '+(seen(s)?'':'disabled'))+'</div>'
     html+='<div class="at-row">'+btn('streets','街区平面图 · '+world.doors.filter(q=>q.town===s.i).length+' 处')+btn('below','洞穴与地牢')+'</div>'
     html+=btn('story','<img src="'+file('story'+s.ep+'.jpg')+'" alt="'+s.episode.name+'"><strong>'+s.episode.name+'　↗</strong>','at-photo')
     html+='<p>'+s.episode.summary+'</p>'
     html+=s.task?btn('task:'+s.i,'<span>'+s.name+' · '+s.task.title+'</span><strong>'+states[status(s.i)]+' ›</strong>','at-link'):'<div class="at-target">旅人闲谈 · '+s.name+'</div>'
     if(Number.isInteger(d)){
       const solved=rec.devices.includes(d)
       html+=btn('device:'+d,topics[d]+(solved?'　已解开':'　追踪机关 ›'),'at-link',solved?'disabled':'')
     }
   }
   html+='<div class="at-bottom">探索 '+rec.visited.length+' / 6　·　委托 '+done()+' / 4'+btn('home','回中央广场')+'</div>'
   const aside=$('.at-info');aside.innerHTML=html;aside.scrollTop=0
   if(jump&&matchMedia('(max-width:680px) and (orientation:portrait)').matches)aside.scrollIntoView({block:'nearest'})
 }
 function below(){
   let entries=field.routes.slice(0,2).map((q,i)=>{
     const log=rec.depths?.[q.id]
     return '<div class="at-divider"><small>'+(i?'地牢':'洞穴')+'　·　'+distance(P(),q)+' m</small><h2>'+q.name+'</h2><p>'+q.clue+'</p><p>宝箱 '+(log?.opened.length||0)+' / 3　·　'+(log?.cleared?'已通关':log?.solved?'机关已解':'尚待探索')+'　·　'+(log?.broken?'密室已开':'密室未开')+'</p>'+btn('trackgate:'+i,'追踪入口','bright')+'</div>'
   })
   open('below','<div class="at-layout"><div class="at-list">'+entries[0]+entries[1]+'</div><aside class="at-info">'+target()+'<h2>山腹探险</h2><p>靠近石门按 E 进入，按 M 查看地形。注意透光的裂墙。解开主机关后，最深处还有一份宝藏。</p><p>先取洞穴深处的宝物，可削弱本层地牢的守卫。</p><p>镇上的信件会给出野外秘境的位置。已找到 '+rec.shrines.length+' / 3 处。</p>'+btn('map','返回野外地图')+'</aside></div>')
 }
 function street(i){
   selected=i
   const s=posts[i],plan=world.townPlans[i],a=world.doors.filter(o=>o.town===i)
   const items=a.map((o,j)=>btn('door:'+j,'<span>'+String(j+1).padStart(2,'0')+'　'+o.name.split(' · ').at(-1)+'</span><strong>'+(rec.entered.includes(o.id)?'到访过':'追踪')+' ›</strong>','at-link','data-door="'+o.id+'"')).join('')
   open('street','<div class="at-layout"><div class="at-sheet"><div class="at-disk"><canvas id="townPlan" width="880" height="880"></canvas></div><footer>▲ 北　·　★ 居民　·　白点为门　·　点击编号追踪房屋</footer></div><aside class="at-info"><small>'+s.place+'　/　'+plan.name+'</small><h2>街区平面图</h2><div class="at-row">'+btn('zoomBack','返回地图')+btn('warp',seen(s)?'传送至此':'未抵达','',''+(seen(s)?'':'disabled'))+'</div>'+items+'</aside></div>')
   const canvas=$('#townPlan'),g=canvas.getContext('2d')
   g.translate(440,440);g.scale(6.95,6.95);g.translate(-s.x,-s.z)
   const [soil,leaf]=[['#356457','#75a65c'],['#24534d','#71a252'],['#755338','#af9052'],['#45657d','#a8d4e3'],['#313750','#788397'],['#356366','#6eaa7b'],['#62464a','#c2747d']][level-1]
   g.fillStyle=soil;g.fillRect(s.x-64,s.z-64,128,128)
   for(let u=-60;u<=60;u+=10){
      line(g,[[s.x+u,s.z-64],[s.x+u,s.z+64]],'#fff7d419',.2)
      line(g,[[s.x-64,s.z+u],[s.x+64,s.z+u]],'#fff7d419',.2)
   }
   for(const path of world.roads)line(g,path.line,'#beaa76',path.width)
   // Reuse the world-space street painting so water, tracks, paths and doors agree.
   g.drawImage(plan.pavementMap,s.x-55,s.z-55,110,110)
   for(const [x,z,k] of plan.trees){
     disk(g,x+.44*k,z+.45*k,1.25*k,'#162a3959')
     disk(g,x,z,1.18*k,leaf,'#142e3f80',.25)
     disk(g,x-.3*k,z-.4*k,.59*k,'#fcf6bc46')
   }
   for(const [x,z,angle] of plan.stalls){
     g.save();g.translate(x,z);g.rotate(-angle)
     g.fillStyle='#a74b32';g.fillRect(-1.65,-.93,3.3,1.86)
     g.fillStyle='#ffdc91';for(let j=-1.4;j<1.5;j+=1.15)g.fillRect(j,-.9,.47,1.8)
     g.restore()
   }
   if(plan.venue)text(g,'◆',...plan.venue,3.6,gold)
   line(g,[[s.x-57,s.z+53],[s.x-57,s.z+55],[s.x-47,s.z+55],[s.x-47,s.z+53]],gold,.53)
   text(g,'10 m',s.x-52,s.z+50,2.95,gold)
   for(let j=0;j<a.length;j++){
      const q=a[j]
      if(rec.track?.door===q.id)disk(g,q.houseX,q.houseZ,5.3,'#ffbf4547','#ffdf70',.55)
      g.save();g.translate(q.houseX,q.houseZ);g.rotate(-q.a)
      g.fillStyle=rec.entered.includes(q.id)?'#167879':'#293653';g.strokeStyle='#e8c485';g.lineWidth=.48
      for(const fn of ['fillRect','strokeRect'])g[fn](-q.width/2,-q.depth/2,q.width,q.depth)
      g.restore();disk(g,q.x,q.z,.88,'#fff9df','#293444',.29)
      text(g,j+1,q.houseX,q.houseZ,3.9,gold)
   }
   text(g,'★',s.pos.x,s.pos.z,4.9,'#6fffc7')
   if(distance(s,P())<70)disk(g,P().x,P().z,1.6,'white','#1c405a',.6)
   canvas.onclick=e=>{
     const r=canvas.getBoundingClientRect(),x=s.x+(e.clientX-r.left-r.width/2)*880/r.width/6.95,z=s.z+(e.clientY-r.top-r.height/2)*880/r.height/6.95
     let k=-1,best=7
     for(let j=0;j<a.length;j++){const d=Math.min(distance(a[j],{x,z}),Math.hypot(x-a[j].houseX,z-a[j].houseZ));if(d<best){k=j;best=d}}
     if(k>=0)act('door:'+k)
   }
 }
 function journal(i){
   let active=todos.find(s=>status(s.i)===2)||todos.find(s=>status(s.i)===1)||todos.find(s=>!status(s.i))
   job=Number.isInteger(i)&&posts[i]?.task?i:rec.track?.job??active?.i??todos[0].i
   const s=posts[job],q=s.task,st=status(job),isTracked=rec.track?.job===job
   const list=todos.map(t=>btn('task:'+t.i,'<small>'+t.place+'　·　'+kinds[t.task.kind]+'</small><strong>'+t.task.title+'</strong><i>'+(rec.track?.job===t.i?'追踪中':states[status(t.i)])+'</i>',t.i===job?'on':'','data-job="'+t.i+'"')).join('')
   let aim=st===3?null:field.goalFor(job)
   const description=st===2?'已经办妥，回到'+s.place+'向'+s.name+'交付委托。':st===3?q.end:q.ask
   const copy='<div class="at-title"><small>'+kinds[q.kind]+'　/　'+states[st]+'</small><h2>'+q.title+'</h2></div><div class="at-person"><img src="'+file(s.id+'.png')+'" alt=""><div><small>'+s.place+' · '+s.name+'</small><p>'+description+'</p></div></div>'
   let next=aim?'<div class="at-divider"><small>下一步　/　'+distance(P(),aim.pos)+' m</small><p>'+aim.place+'　·　'+aim.text+'</p></div>':''
   let options=(aim?isTracked?btn('cancel','取消追踪'):btn('follow:'+job,st===0?'追踪委托人':st===2?'追踪交付':'追踪目标','bright','data-track="'+job+'"'):'')+btn('center:'+(st===1?q.dest:job),'查看地点')
   open('journal','<div class="at-layout"><div class="at-list"><div class="at-bottom"><b>本层委托　'+done()+' / 4</b>'+btn('main','追踪主线')+'</div>'+list+'</div><aside class="at-info">'+target()+copy+next+'<div class="at-reward">'+(st===3?'已领取':'报酬')+'　善心印、饭团、药草各一份</div><div class="at-row">'+options+'</div></aside></div>')
 }
 function pack(){
   const player=api.player
   const food=bag.meal>0&&player.hp<player.cap
   let rows=[
     ['meal','饭团','恢复最多 45 点生命'],['soup','暖身辣汤','生命 +25，六分钟内不怕冷'],['roast','力气烤菇','生命 +30，三分钟内出剑伤害提高三成'],['jam','疾风果羹','体力回满，三分钟内体力消耗减少'],
     ['fruit','野果','做饭团、辣汤和果羹'],['herb','药草','做饭团和烤菇'],['pepper','火椒','长在向阳的草地上，做暖身辣汤'],['shroom','力菇','长在树根旁，做力气烤菇'],
     ['wind','风之羽','降低飞行消耗'],['seals','善心印','完成村镇委托的纪念']
   ].map(([id,name,h])=>'<div class="at-supply"><i class="at-'+id+'"></i><div><strong>'+name+'</strong><span>'+h+'</span></div><b>× '+(bag[id]||0)+'</b>'+(['soup','roast','jam'].includes(id)&&bag[id]>0?btn('eat:'+id,'吃','bright'):'')+'</div>').join('')
   let list=[['入户',rec.entered.filter(id=>world.doors.some(q=>q.id===id)).length,world.doors.length],['屋内密藏',Object.values(rec.homes||{}).filter(l=>l.secret).length,6],['野外秘境',rec.shrines.length,3],['地下宝箱',Object.values(rec.depths||{}).reduce((sum,o)=>sum+(o.opened?.length||0),0),6],['村镇',rec.visited.length,6],['交谈',rec.read.length,6],['委托',done(),4],['机关',rec.devices.length,3],['宝箱',rec.opened.length,field.loot.length],['采集',rec.picked.length,18],['虹晶',[0,1,2].filter(i=>field.data.jewels[level+'-'+i]).length,3],['山灵',(field.data.spirits?.[level]||[]).length,12]]
   let bars=list.map(([n,v,m])=>'<div class="at-meter">'+n+'<progress max="'+m+'" value="'+v+'"></progress><b>'+v+' / '+m+'</b></div>').join('')
   open('bag','<div class="at-layout"><div class="at-list"><div class="at-bottom"><b>生命　'+Math.ceil(player.hp)+' / '+player.cap+'</b>'+btn('eat',food?'使用饭团':bag.meal?'生命已满':'没有饭团','bright',food?'':'disabled')+'</div>'+rows+'</div><aside class="at-info">'+target()+'<h2>本层足迹</h2>'+bars+'<div class="at-divider"><small>七境行旅</small><p>点亮 '+field.data.won+' / 7 层　·　累计善心印 '+bag.seals+' / 28</p></div></aside></div>')
   if(trial)$('.at-info .at-divider').insertAdjacentHTML('beforebegin','<div class="at-bottom">风翼试炼　·　最佳纪录 <b>'+record()+'</b></div>')
 }
 return {map,journal,hud(){},hide(){if(el&&(!el.isConnected||document.getElementById('veil').hidden))detach()}}
}





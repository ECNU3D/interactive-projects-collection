import {file,wallArt} from './files.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {makeChest} from './relics.js'
import {locals} from './locals.js'
const PI=Math.PI,TAU=2*PI
const hues=[0,0xad3b30,0x41714e,0x368287,0x335783,0x2d5768,0x137d89,0x913a4f]
const gold=0xf8ba57,oak=0x8b5332,walnut=0x492c2b,cream=0xffe7ac,ink=0x23304a
const legend=['','刻着狮爪的铜扣','萤光树种','流沙漏片','月影冰晶','旧式齿轮','鲸纹海螺','勾玉拓片']
const useNames={home:'起居室',shop:'商铺',inn:'旅店',workshop:'工坊',archive:'藏书阁',temple:'祠堂',hall:'会馆'}
function studio(root){
 let geo=[],paint=new T.MeshLambertMaterial({vertexColors:true,flatShading:true})
 function form(g,c,x,y,z,rx=0,ry=0,rz=0){
   if(g.index){const h=g.toNonIndexed();g.dispose();g=h}
   g.deleteAttribute('uv');g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
   let color=new T.Color(c),cols=new Float32Array(g.attributes.position.count*3)
   for(let i=0;i<cols.length;i+=3)color.toArray(cols,i)
   g.setAttribute('color',new T.BufferAttribute(cols,3));geo.push(g)
 }
 const b=(c,x,y,z,w,h,d,ry=0,rz=0)=>form(new T.BoxGeometry(w,h,d),c,x,y,z,0,ry,rz)
 const c=(col,x,y,z,r,h,top=r)=>form(new T.CylinderGeometry(top,r,h,12),col,x,y,z)
 const ball=(cl,x,y,z,r,h=r,d=r)=>form(new T.SphereGeometry(1,9,7).scale(r,h,d),cl,x,y,z)
 function batch(x,z,a,fn,group=root){
   const prev=geo;geo=[];fn();let o=new T.Mesh(mergeGeometries(geo,false),paint)
   o.position.set(x,0,z);o.rotation.y=a;o.castShadow=true;o.receiveShadow=true;group.add(o);geo.forEach(g=>g.dispose());geo=prev;return o
 }
 return {b,c,ball,batch}
}
export function createHouse(scene,L,entry,rec,api){
 const {name,id,kind,town}=entry,{P,player,field,save,sound,modal,resume,say,bag}=api
 const s=field.posts[town],key=id.split('').reduce((n,c)=>n*13+c.charCodeAt(0),31)%18917
 const family=field.world.doors.filter(d=>d.town===town),index=family.findIndex(d=>d.id===id)
 const privateRoom=kind==='home',work=kind==='workshop',inn=kind==='inn',sell=kind==='shop',prayer=kind==='temple'
 const records=rec.homes??={},log=records[id]??={}
 const width=privateRoom?5.4:work?6.8:inn||kind==='hall'?8:6.3,length=privateRoom?5:work?6.8:7.2
 const w=width,d=length,side=key%2?1:-1,cellar=entry.hiddenSuite,ext=cellar?8.5:inn?7.3:privateRoom?0:(key%3===0?5.8:0)
 const choice=key%4,theme=new T.Color(hues[L]).lerp(new T.Color([0xe95a32,0x1d756d,0x56397f,0xcc8542,0x146b88,0x9c354c][(index+town)%6]),.48),tint=[gold,0xe08144,0xb65a3b,0x4fa29f,0x697fba,0x7cc6af,0x8fcdda,0xf89853][L]
 const root=new T.Group();scene.add(root)
 scene.background=new T.Color(L===5?0x1b293b:0x25212d)
 const {b,c,ball,batch}=studio(root)
 const props=[],zones=[],objects=[],special=[],shapes=[],labels=[]
 const staff=locals(scene,L,true)
 const addSolid=(x,z,w,d,extra={})=>props.push({x,z,w,d,...extra})
 const mark=(x,z,type,label,fn,y=1.56,r=2.52)=>{
   const obj={x,z,y,type,label,fn,r}
   objects.push(obj)
   if(type!=='exit'){
      const gem=new T.Mesh(new T.OctahedronGeometry(.145),new T.MeshBasicMaterial({color:type==='guest'?0x9fffe5:0xffdb73}))
      gem.position.set(x,y,z);root.add(gem);obj.gem=gem
   }
   return obj
 }
 function furniture(x,z,a,fw,fd,draw){
   const model=batch(x,z,a,draw)
   if(fw>0){addSolid(x,z,fw,fd);if(fd>=1||fw>1.5)shade(x,z,fw*.83,fd*.93)}
   return model
 }
 const sm=new T.MeshBasicMaterial({color:0x2b1530,transparent:true,opacity:.24,depthWrite:false})
 const disk=new T.CircleGeometry(1,24)
 function shade(x,z,fw,fd){
    const sh=new T.Mesh(disk,sm);sh.rotation.x=-PI*.5;sh.position.set(x,.043,z);sh.scale.set(fw,fd,1);root.add(sh)
 }
 function lantern(x,y,z,scale=1){
   c(walnut,x,y+.44*scale,z,.055,scale*.4)
   ball(0xffb449,x,y,z,.28*scale,.399*scale,.28*scale)
   for(let dy of [-1,1])c(walnut,x,y+.35*scale*dy,z,.21*scale,.08)
   c(0xffde8a,x,y,z,.293*scale,.21*scale)
   c(0xc94933,x,y-.56*scale,z,.073*scale,scale*.32)
 }
 function flower(x,y,z,k=1){
    c(0x406e71,x,y+.21*k,z,.22*k,.42*k,.325*k)
    c(cream,x,y+.42*k,z,.34*k,.076*k)
    for(let n=0;n<6;n++){
       const dx=.286*Math.cos(n*TAU/6)*k,dz=.26*Math.sin(n*TAU/6)*k
       ball(n%2?0x4b9653:0x529f82,x+dx,y+.62*k,z+dz,.14*k,k*(.2+n*.04),.124*k)
    }
    for(let t of [-1,1])ball(t>0?0xf4a2a6:0xffcc46,x+t*.13*k,y+1.04*k,z,.15*k)
 }
 function bookcase(x,z,a,mode=0){
   let o=furniture(x,z,a,2.45,.77,()=>{
     b(walnut,0,1.42,-.3,2.44,2.84,.15)
     for(let n of [-1,1])b(oak,n*1.22,1.43,0,.14,2.87,.82)
     for(let j=0;j<5;j++){
       b(j===4?walnut:oak,0,.18+j*.67,0,2.57,.106,.88)
       if(j===4)break
       if(mode===1&&j%2===0){
          for(let i=0;i<4;i++){let u=i*.54-.81;c(i%2?cream:theme,u,j*.67+.46,.08,.195,.4,.16);c(gold,u,j*.67+.69,.08,.17,.07)}
       }else for(let k=0;k<10;k++){
         const u=k*.214-.98,h=.41+.024*((k+key+3*j)%7)
         b([theme,gold,0x984534,0x246e79,0xc4a664,0x342841][(k+j+key)%6],u,.24+j*.67+h/2,.035,.175,h,.47)
         b(cream,u,j*.67+.34,.283,.174,.031,.024)
       }
     }
     for(let f of [-1,1])b(gold,1.13*f,2.92,0,.24,.1,.81)
   })
   return o
 }
 function surface(x,z,wide,deep,draw){
   furniture(x,z,0,wide,deep,()=>{
     b(walnut,0,.87,0,wide,.155,deep)
     b(0xc08447,0,.98,0,wide+.1,.095,deep+.08)
     for(let a of [-1,1])for(let e of [-1,1])b(oak,(wide/2-.2)*a,.431,(deep/2-.19)*e,.176,.864,.176)
     draw()
   })
 }
 function bed(x,z){
    furniture(x,z,0,2.33,3.42,()=>{
      b(walnut,0,.31,0,2.41,.517,3.45)
      b(oak,0,.88,-1.67,2.42,1.18,.21)
      b(cream,0,.65,0,2.24,.27,3.35)
      b(theme,0,.84,.48,2.29,.16,2.44)
      b(tint,0,.937,-.51,2.29,.044,.21)
      ball(0xfff5cd,0,.89,-1.16,.91,.24,.41)
    })
 }
 function shelfCrates(x,z){
   furniture(x,z,0,1.52,1.42,()=>{
     b(0xb2763e,0,.65,0,1.51,1.28,1.36)
     for(let a of [-1,1]){
       b(walnut,a*.616,.66,0,.134,1.37,1.42)
       b(oak,0,.66+a*.52,0,1.58,.136,1.45)
       b(gold,0,.65,.687,1.44,.086,.05,0,a*.66)
     }
     flower(0,1.35,0,.84)
   })
 }
 function scroll(x,z,y){
   b(cream,x,y+.028,z,1.14,.042,.675)
   for(let k of [-1,1])b(0xe4a651,x+k*.56,y+.074,z,.111,.14,.76)
   for(let k=-1;k<=1;k++)b(ink,x-.053,y+.06,z+.14*k,.635-.088*k,.018,.03)
 }
 function lamp(x,z){
   furniture(x,z,0,.562,.56,()=>{c(walnut,0,.17,0,.348,.34,.232);c(oak,0,.95,0,.098,1.7);lantern(0,2.07,0)})
 }
 function window(x,z,a){
   const o=batch(x,z,a,()=>{
     b(walnut,0,2.31,0,3.326,2.37,.204)
     b(0x9fdbe9,0,2.31,.147,3.1,2.179,.121)
     b(0xffdd9a,0,1.943,.215,3.038,1.3,.03)
     for(let k=-2;k<=2;k++)b(walnut,k*.62,2.323,.261,.043,2.23,.078)
     b(oak,0,2.21,.257,3.18,.067,.089)
     b(oak,0,1.12,.151,3.573,.147,.491)
     for(let k of [-1,1]){b(theme,k*1.49,2.4,.39,.36,2.5,.21);b(gold,k*1.49,2.33,.514,.38,.11,.088)}
   });return o
 }
 // Fixed wall segments are cut away only when they lie between the camera and the player.
 function wall(x,z,len,a,glazed=false){
   const o=batch(x,z,a,()=>{
     b([0,0xe4bc86,0xd4d791,0xedba7b,0xb1cbd1,0x7d8a95,0xe3d8ac,0xe2ac85][L],0,2.12,0,len,4.24,.286)
     b(oak,0,.56,.151,len,1.12,.081)
     for(let y of [.16,1.09,3.65,4.21])b(y>3?walnut:oak,0,y,0,len+.06,.157,.407)
     const n=Math.max(1,Math.round(len/4.1))
     for(let i=0;i<=n;i++){
        const u=(i/n-.5)*len
        b(walnut,u,2.15,0,.202,4.36,.42);b(gold,u,3.45,0,.245,.102,.45)
     }
     if(len>6)for(let f of [-1,1])lantern(f*(len/2-.76),3.01,.48,.7)
   })
   const rect={x,z,w:a===0||a===PI?len:.32,d:a===0||a===PI?.32:len}
   props.push(rect)
   shapes.push({o,rect,win:glazed?window(x,z,a):null})
 }
 function floor(z,hw,hd){
   zones.push({x:0,z,w:hw*2,d:hd*2})
   batch(0,z,0,()=>{
     b(walnut,0,-.335,0,hw*2+.23,.552,hd*2+.23)
     const n=Math.floor(hd*2/.6),m=hd*2/n
     for(let i=0;i<n;i++){
        let y=.5-(i%2),v=m*(i+.5)-hd
        for(let j of [-1,1]){
          const size=hw+j*y*1.56
          b([0xb77947,0xaa673e,0xb87c4b,0xab693e][(key+i+j+8)%4],j*(hw-size/2),-.055,v,size-.015,.106,m-.019)
        }
     }
     let a=hw*(privateRoom?.42:work?.36:inn?.69:.54),f=hd*(privateRoom?.44:work?.79:inn?.53:.69)
     b(theme,0,.006,0,a*2,.017,f*2)
     for(let s of [-1,1]){
       b(gold,0,.022,f*s*.95,a*1.99,.012,.095)
       b(tint,s*a*.93,.022,0,.086,.012,1.88*f)
       for(let j=-4;j<=4;j++)b(cream,s*a*.857,.034,j*f*.169,.136,.01,.136,.785)
     }
     const petals=4+(s.i+index)%6
     for(let j=0;j<petals;j++){
       const ang=TAU*j/petals
       b(tint,Math.sin(ang)*.887,.025,Math.cos(ang)*.887,.43,.021,.59,ang+(work?0:PI/4))
     }
     c(gold,0,.029,0,.448,.019)
     if(work||inn)for(let k of [-1,1])b(theme,hw*.77*k,.009,0,1.13,.009,1.95*hd)
   })
 }
 floor(0,w,d)
 wall(-w,0,d*2,PI/2,true);wall(w,0,d*2,-PI/2,true)
 for(let a of [-1,1])wall(a*(w/2+.715),d,w-1.43,PI)
 const exitArt=batch(0,d,0,()=>{
    b(ink,0,1.71,0,2.88,3.443,.26)
    for(let k of [-1,1]){
      b(oak,k*.62,1.58,0,1.18,3.09,.39)
      b(gold,k*.2,1.46,-.227,.117,.31,.079)
      b(tint,k*.62,2.24,-.211,.77,.73,.034,0,.785)
    }
    b(walnut,0,3.36,0,3.355,.241,.619)
    b(gold,0,.03,-.475,2.823,.065,.91)
 })
 shapes.push({o:exitArt,rect:{x:0,z:d,w:2.88,d:.51}})
 mark(0,d-.61,'exit','回到'+s.place,api.exit,2.12,2.28)
 
 const xgap=cellar?0:side*0.4,hw=ext?Math.min(5.8,w-.1):0
 let lock,gate,box,hiddenStart
 if(!ext)wall(0,-d,w*2,0,true)
 else {
   for(let k of [-1,1]){
     let len=w-k*xgap-1.49
     wall(k*(w-len/2),-d,len,0)
   }
   const mid=-d-ext/2
   hiddenStart=props.length
   floor(mid,hw,ext/2)
   wall(0,-d-ext,hw*2,0,true)
   for(let a of [-1,1])wall(a*hw,mid,ext,a*PI/2)
   if(cellar){
     lock={x:0,z:-d,w:3.07,d:.81}
     gate=batch(0,-d,0,()=>{
       b(walnut,0,1.943,0,3.24,3.881,.441)
       for(let j of [-1,0,1]){b(j?theme:tint,j*.89,1.94,.24,.81,3.189,.147);b(cream,j*.89,1.92,.36,.45,.45,.14,0,.785)}
       lantern(0,3.31,.617,.78)
     })
     const puzzle=()=>{
       const symbols=['山','月','泉'],right=(L+town)%3
       modal('<small>'+name+' · 木雕暗门</small><h2>三枚门钉</h2><p>门闩旁刻着一行字，留在案头的信里藏着开锁的字。</p>',[...symbols.map((q,j)=>[q+'纹',()=>{
         resume()
         if(j===right){log.unlock=true;save();sound.sfx('win');say('锁芯松开了，后面还有一个房间')}
         else{sound.sfx('bad');say('门钉纹丝未动。看看桌上的信。')}
       }]),['先离开',resume]],resume)
     }
     const q=mark(0,-d+.71,'switch','检查木雕机关',puzzle,2.6,2.64)
     q.done=()=>log.unlock
     box=makeChest(root,0,0,mid-.26,!!log.secret,true)
     addSolid(0,mid-.26,1.45,1.22)
     const hidden=mark(0,mid-.26,'chest','打开密室宝箱',()=>{
       if(log.secret||!log.unlock)return
       log.secret=true;box.unlock();bag.wind++;bag.meal+=2;save();sound.sfx('win')
       api.announce('密藏 · '+legend[L],'风之羽 +1　饭团 +2',2)
     },1.86,2.62)
     hidden.done=()=>log.secret||!log.unlock
     for(let k of [-1,1]){lamp(k*2.7,mid+.5);bookcase(k*3,-d-ext+.66,0,1)}
   }else if(inn){bed(-2.93,mid);bed(2.93,mid);lamp(.13,-d-ext+.8)}
   else{bookcase(0,-d-ext+.57,0,1);shelfCrates(3,mid);shelfCrates(-3,mid)}
 }
 // Each room has a readable clue, a local service and a one-time find.
 const clue=()=>cellar?'木雕锁要按“'+['山','月','泉'][(L+town)%3]+'”纹。':field.routes[town%field.routes.length].clue
 const read=()=>{
   log.note=true;save()
   const target=field.routes[town%field.routes.length]
   const options=[['收好信件',resume,true]]
   if(!cellar)options.push(['标出'+target.name,()=>{field.track({pin:[target.x,target.z],name:target.name});resume();say('出门后可跟随金色路标')}])
   modal('<small>'+s.place+'　·　第 '+s.ep+' 话</small><h2>'+s.episode.name+'</h2><p>'+s.episode.summary+'</p><p class="golden">'+clue()+'</p>',options,resume)
 }
 const sign=side*(w-2.05),scrollZ=privateRoom?.65:1.63
 surface(sign,scrollZ,2.24,1.341,()=>{scroll(0,0,1.03);c(theme,.887,1.18,.24,.114,.282,.155);b(walnut,.89,1.45,.25,.032,.333,.032,0,.21)})
 mark(sign,scrollZ,'note',log.note?'重读案头信':'读案头的信',read,1.6)
 const chestX=-side*(w-1.48),chestZ=d-1.53
 shelfCrates(chestX,chestZ)
 const find=mark(chestX,chestZ,'chest','翻找储物箱',()=>{
    log.taken=true;bag.fruit+=2;bag.herb++;save();sound.sfx('ok');say('找到野果 × 2　药草 × 1')
 },2.61)
 find.done=()=>log.taken
 if(privateRoom||inn){
   bed(-side*(w-1.87),-d+2.57)
   mark(-side*(w-1.87),-d+2.57,'guest','歇歇脚',()=>{player.hp=player.cap;player.st=100;say('睡了一会儿，生命和体力已恢复');sound.sfx('ok')},1.47,3)
   if(inn)surface(-side*4,.17,2.63,1.43,()=>{flower(.74,1.03,-.26,.83);c(cream,-.26,1.09,.2,.25,.19,.369)})
 }else{
   const tx=-side*(w-2.49),tz=-1.75
   surface(tx,tz,3.176,1.365,()=>{
      for(let j=-1;j<=1;j++){
         if(sell){c(oak,j,1.107,.09,.324,.16,.39)
           for(let k=-1;k<=1;k++)ball([0xe44d36,0xffb847,0x96c442][j+1],j+.15*k,1.287,.07+k*.146,.197)}
         else if(work){b(ink,j,1.165,.122,.831,.163,.203,.65*j);c(0xa6b4cd,j+.18,1.31,.05,.136,.437)}
         else if(prayer){c(gold,j,1.266,.035,.113,.534);ball(0xffb33c,j,1.623,.036,.089,.159)}
         else scroll(j*.89,0,1.051+.03*j)
      }
   })
   const clerk=staff.resident({x:tx-6.95,y:0,z:tz-4.63,i:(L+index)%6})
   clerk.position.set(tx,0,tz-1.43);clerk.rotation.y=0;addSolid(tx,tz-1.43,.65,.65)
   const barter=()=>{
     const price=sell?'野果 × 2':work?'药草 × 1':'免费'
     const item=sell?'干粮补给':work?'打磨登龙剑':prayer?'祝福':'问路'
     function serve(){
       resume()
       if(sell){if(bag.fruit<2)return say('野果不足，在村边采摘一些');bag.fruit-=2;bag.meal+=2;say('换得饭团 × 2')}
       else if(work){if(!bag.herb)return say('需要一株药草制作护刃油');bag.herb--;player.en=100;say('剑刃焕然一新，绝技已经就绪')}
       else if(prayer){player.hp=player.cap;player.en=100;say('得到祝福，生命与气槽恢复')}
       else return read()
       save();sound.sfx('ok')
     }
     modal('<small>'+s.place+'　·　'+name+'</small><h2>'+item+'</h2><p>'+clue()+'</p><p>'+(sell?'可以用两颗野果换两份饭团。':work?'涂上药草调制的护刃油，出剑更有劲。':prayer?'在此休息，恢复气力。':'来看看旅人写下的信。')+'</p>',[[item+' · '+price,serve,true],['告辞',resume]],resume)
   }
   mark(tx,tz,'guest',sell?'与店主交易':work?'与工匠交谈':prayer?'祈福':'打听旅途见闻',barter,2.12,3.16)
 }
 bookcase(side*(w-1.94),-d+.68,0,choice%2)
 if(!privateRoom&&!inn)bookcase(-side*(w-1.9),-d+.68,0,1)
 lamp(side*(w-1.4),d-1.3)
 // Small exhibits reflect the local chapter and building's purpose.
 const gallery=['archive','hall','temple'].includes(kind)
 if(gallery||cellar){
    const group=new T.Group()
    const x=-side*(w-1.9)
    const plate=wallArt(s.ep)
    const tex=new T.TextureLoader().load(plate)
    tex.colorSpace=T.SRGBColorSpace
    const picture=new T.Mesh(new T.PlaneGeometry(2.43,1.82),new T.MeshBasicMaterial({map:tex}))
    picture.position.set(x,2.099,-d+1.228);group.add(picture)
    batch(x,-d+1.162,0,()=>{
      b(walnut,0,2.1,0,2.78,2.091,.117)
      for(let f of [-1,1]){b(gold,0,2.098+f*.945,.062,2.65,.09,.05);b(gold,f*1.272,2.1,.062,.095,1.92,.05)}
      for(let k of [-1,1])lantern(k*1.432,2.507,.239,.62)
    },group)
    root.add(group)
    mark(x,-d+1.93,'note','观看第 '+s.ep+' 话画卷',()=>{
       modal('<small>'+s.place+'　·　第 '+s.ep+' 话</small><h2>'+s.episode.name+'</h2><img src="'+file('story'+s.ep+'.jpg')+'" style="max-height:38vh"><p>'+s.episode.summary+'</p>',[['离开',resume,true]],resume,true)
    },3.51,2.21)
 }
 if(work||inn||prayer||kind==='hall'){
   const oven=work||inn,dx=side*(w-1.19),dz=-d*.49
   furniture(dx,dz,side>0?-PI/2:PI/2,1.41,2.53,()=>{
     if(oven){
       for(let k=0;k<6;k++){
         const color=k%2?0x875340:0x734335
         if(k<4)for(let a of [-1,1])b(color,.91*a,.23+k*.38,0,.48,.364,1.253)
         else b(color,0,.23+k*.38,0,2.34,.363,1.253)
       }
       b(walnut,0,.74,-.28,1.43,1.57,.16)
       for(let k=0;k<5;k++)ball(k%2?0xff7a34:0xffc758,k*.25-.52,.61,.23,.197,.29+Math.sin(k*4.43)*.22,.169)
       b(ink,0,2.45,0,2.56,.17,1.364);b(ink,0,3.34,0,1.356,1.694,.726)
       for(let k of [-1,1])c(gold,k*.95,2.682,.1,.17,.394,.21)
     }else{
       c(walnut,0,.649,0,.619,1.23,.513)
       c(gold,0,1.28,0,.65,.114)
       ball(theme,0,1.92,0,.616,.616,.616)
       for(let a of [-1,1])b(gold,.52*a,2.249,0,.17,1.44,.26,0,-a*.532)
       ball(gold,0,1.92,.449,.34,.34,.237)
     }
   })
   if(oven){
      const warmth=new T.PointLight(0xff742d,6,4);warmth.position.set(dx-side*.79,1.06,dz);root.add(warmth)
      mark(dx,dz,'switch','在炉边烹煮',()=>{
         if(bag.herb<1||bag.fruit<2)return say('需要两枚野果和一株药草，可在屋里找找')
         bag.herb--;bag.fruit-=2;bag.meal+=2;save();sound.sfx('ok');say('炉火正旺，煮好了两个饭团')
      },2.96,2.39)
   }
 }
 if(sell||privateRoom){
   const u=side*(w-1.1)
   furniture(u,-d*.42,side>0?-PI/2:PI/2,1.23,2.08,()=>{
      c(oak,0,.48,0,.591,.95)
      c(walnut,0,.097,0,.613,.096);c(walnut,0,.877,0,.614,.109)
      if(privateRoom)flower(0,1.02,0,1.23)
      else for(let i=0;i<9;i++){const a=i*2.399;ball(i%2?0xec6b2c:0xf6bf45,.36*Math.cos(a),1.063+(i%3)*.096,.34*Math.sin(a),.188)}
   })
 }
 // The screen opposite the entrance slides away rather than teleporting the hero.
 let slide=log.unlock?1:0
 const light=new T.PointLight(0xffc274,26,10,1.6);light.position.set(-.74,3.73,.73);root.add(light)
 const bounce=new T.PointLight(0xffa958,16,9,1.82);bounce.position.set(sign,3.4,scrollZ);root.add(bounce)
 const map={minX:-w,maxX:w,minZ:-d-ext,maxZ:d,get rooms(){return cellar&&!log.unlock?zones.slice(0,1):zones},
   get props(){return (cellar&&!log.unlock?props.slice(0,hiddenStart):props)},get markers(){return objects.filter(q=>!q.done?.())}}
 let clock=0
 const active=()=>objects.filter(q=>!q.done?.())
 function near(add){for(let q of active())add(q,q.label,q.fn,q.r)}
 function update(dt,time){
    clock+=dt
    light.intensity=25+Math.sin(time*3)*1.4
    for(let q of objects)if(q.gem){q.gem.visible=!q.done?.();q.gem.rotation.y=time*2;q.gem.position.y=q.y+.114*Math.sin(time*2.74)}
    if(gate){slide=Math.min(1,slide+(log.unlock?dt*1.3:0));gate.position.x=slide*3.38;gate.visible=slide<1;box.update(dt,time)}
 }
 function confine(p,r){
    const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
    p.z=clamp(p.z,-d-ext+r+.17,d-r-.17)
    const bound=p.z< -d?hw:w
    p.x=clamp(p.x,-bound+r+.19,bound-r-.19)
    function keep(o){
       const a=o.w/2+r,b=o.d/2+r,x=p.x-o.x,z=p.z-o.z
       if(Math.abs(x)<a&&Math.abs(z)<b){
          if(a-Math.abs(x)<b-Math.abs(z))p.x=o.x+(x<0?-a:a)
          else p.z=o.z+(z<0?-b:b)
       }
    }
    for(let i=0;i<2;i++){for(let o of props)keep(o);if(lock&&slide<.92)keep(lock)}
 }
 function camera(look,dest){
   const p=P()
   for(let {o,win,rect:q}of shapes){
      let show=!(q.z===d&&dest.z>d-.38||q.x===w&&dest.x>w-.38||q.x===-w&&dest.x<-w+.38||q.z===-d&&p.z<-d&&dest.z>-d||q.z===-d-ext&&dest.z<-d-ext)
      for(let i=1;i<=22&&show;i++){
         const t=i/22
         if(Math.abs(p.x+(dest.x-p.x)*t-q.x)<q.w/2+.6&&Math.abs(p.z+(dest.z-p.z)*t-q.z)<q.d/2+.6){show=false;break}
      }
      o.visible=show;if(win)win.visible=show
   }
 }
 function goal(){return cellar&&!log.secret?(log.unlock?'穿过暗门 · 寻找密藏':'寻找暗门的线索'):!log.note?'调查桌上信件':!log.taken?'检查储物箱':'探索完毕 · 从南门离开'}
 function hint(){return '靠近光点按 E 调查。'+(log.note?clue():'木桌上有一封来自'+s.place+'的信。')+' 入口在南边，按 M 可查看路线或回到门外。'}
 function dispose(){
   staff.dispose();box?.dispose();root.removeFromParent()
   root.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()})
 }
 return {map,confine,near,update,camera,goal,hint,dispose,objects,log,start:new T.Vector3(0,0,d-2.18),yaw:0,tilt:.47}
}

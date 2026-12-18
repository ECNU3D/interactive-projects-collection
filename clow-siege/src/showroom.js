import {drawActor} from './actors.js'
import {roster} from './rules.js'
import {army} from './battle.js'
import {castArt,magicStyle,glow,melee} from './magic.js'
const tau=Math.PI*2
function ring(c,r,col,w=2){
 c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
export function model(kind,size=110,team=1,twist=0,promoted=false){
 return '<canvas aria-hidden="true" class="model" data-kind="'+kind+'" data-team="'+team+'" data-twist="'+twist+'" data-up="'+Number(promoted)+'" width="'+Math.ceil(size*2)+'" height="'+Math.ceil(size*2)+'" style="width:'+size+'px;height:'+size+'px"></canvas>'
}
function figure(c,el,t){
 const {kind,team,twist,up}=el.dataset,W=el.width
 c.clearRect(0,0,W,W)
 const beat=t%3
 drawActor(c,kind,+team,W*.5,W*.86,W*.685,{time:t,seed:5,twist:+twist,promoted:up==='1',attack:Math.max(0,1-beat/.35),cd:3-beat})
}
function viewer(c,t,el){
 const {pick,style,move}=el.dataset
 let boss=+pick===7||+pick===8,opponent=boss||+style===2,promoted=+style===1
 let [kind]=roster[pick]
 const beat=t%1.6, attack=+move===2?Math.max(0,1-beat/.32):0
 const hue=boss?promoted?'#ff7c9d':'#9bcdff':opponent?'#ad9aff':promoted?'#ffe59d':'#ffb6cf'
 c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,492,418)
 glow(c,246,229,202,hue,.35)
 c.save();c.translate(246,200);c.rotate(t*.13)
 ring(c,170,hue+'56');ring(c,163,hue+'75',1);ring(c,135,hue+'5a',1)
 for(let i=0;i<24;i++){
  c.rotate(tau/24);c.fillStyle=hue+'8f';c.fillRect(-.9,143,1.8,i%2?7:16)
  if(i%3===0){c.strokeStyle=hue+'48';c.beginPath();c.moveTo(0,163);c.lineTo(-117,-113);c.stroke()}
 }
 c.restore();c.save();c.translate(246,350);c.scale(1,.23)
 c.fillStyle='#110b2d99';c.beginPath();c.arc(0,0,180,0,tau);c.fill()
 c.rotate(t*.2);ring(c,180,hue,3);ring(c,170,hue+'ac',2);ring(c,125,hue+'8a',1)
 c.setLineDash([6,7]);ring(c,157,hue,4);c.restore()
 for(let i=1;i<=23;i++){
  let x=35+(i*213)%423+9*Math.sin(t+5*i),y=380-(i*151+t*25)%315
  glow(c,x,y,4+(i%4)*2,hue,.75)
 }
 const height=boss?240:246
 drawActor(c,kind,opponent?-1:1,246,342,height,{time:t,twist:+pick-1,walk:+move===1?1:0,cd:+move===2?1.6-beat:1,attack,seed:3,promoted:promoted&&!boss,enraged:promoted&&boss,hit:+move===3?Math.max(0,1-beat/.34):0})
 if(attack>0){
  glow(c,opponent?105:377,211,90*attack,hue)
  c.save();c.translate(opponent?113:378,208);c.scale(2.2,2.2)
  melee(c,{dir:opponent?-1:1,x:0,y:0,col:hue,heavy:true},1-attack)
  c.restore()
 }
}
export function stats(id){
 let [kind]=roster[id],d=army[kind]
 return [[d[0],'生命'],[d[1],'攻击'],[d[3],'射程'],[d[4]+' s','间隔']].map(([v,k])=>'<div><b>'+v+'</b>'+k+'</div>').join('')
}
export function illustrate(id,fill){
 const {type,color,sound}=magicStyle(id)
 const hero=document.createElement('canvas')
 hero.className='cardEffect';hero.width=948;hero.height=362
 const c=hero.getContext('2d')
 let start=performance.now()
 fill.appendChild(hero)
 function go(){
  if(!hero.isConnected)return
  const t=Math.min(1,(performance.now()-start)/1150)
  c.setTransform(.98,0,0,1.65,-122,12)
  c.clearRect(120,-10,990,240)
  c.globalAlpha=Math.min(1,(1-t)*3)
  c.save();castArt(c,{id,x:600,y:180,col:color,typeName:type,targets:[{x:431},{x:616},{x:824}]},t);c.restore()
  if(t<1)requestAnimationFrame(go);else hero.remove()
 }
 go();return sound
}
let nextPaint=0
export function drawModels(stamp){
 if(stamp<nextPaint)return
 nextPaint=stamp+1000/33
 for(let el of document.querySelectorAll('canvas.model,#liveModel')){
  const c=el.getContext('2d')
  if(el.id==='liveModel')viewer(c,stamp/1000,el)
  else figure(c,el,stamp/1000)
 }
}

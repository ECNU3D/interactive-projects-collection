const $=id=>document.getElementById(id),tau=Math.PI*2
const kinds={exit:['↩','#78e9eb'],chest:['▣','#ffcc65'],switch:['◇','#9fe3ff'],goal:['◆','#ffdd86'],secret:['✦','#e691ff'],enemy:['●','#ff6948'],guest:['!','#97f0bb'],note:['✎','#fff3b8']}
export function roomHUD(room,api){
 const {P,modal,resume,player}=api
 let last=-1
 function paintOn(canvas,big){
   const g=canvas.getContext('2d'),m=room.map,p=P(),w=canvas.width,h=canvas.height
   const range=Math.max(m.maxX-m.minX,m.maxZ-m.minZ)
   const scale=big?Math.min((w-68)/(m.maxX-m.minX),(h-64)/(m.maxZ-m.minZ)):Math.min(11,248/Math.min(35,range))
   const cx=big?(m.minX+m.maxX)/2:p.x,cz=big?(m.minZ+m.maxZ)/2:p.z
   g.clearRect(0,0,w,h);g.save();g.translate(w/2,h/2)
   g.fillStyle='#0b1e32eb'
   if(!big){g.beginPath();g.arc(0,0,151,0,tau);g.fill();g.strokeStyle='#e8ce98';g.lineWidth=4;g.stroke();g.clip();g.rotate(api.yaw())}
   else g.fillRect(-w/2,-h/2,w,h)
   g.scale(scale,scale);g.translate(-cx,-cz)
   function rect(r){return [r.x-r.w/2,r.z-r.d/2,r.w,r.d]}
   g.strokeStyle='#c39a5b';g.lineWidth=4/scale
   for(const r of m.rooms)g.strokeRect(...rect(r))
   for(const r of m.rooms){g.fillStyle='#446170';g.fillRect(...rect(r))}
   for(const r of m.walls||[]){g.fillStyle='#142c40';g.fillRect(...rect(r))}
   for(const r of m.props||[]){g.fillStyle='#31465a';g.fillRect(...rect(r))}
   for(let q of m.markers||[]){
     if(q.visible===false)continue
     let [ico,color]=kinds[q.type]||kinds.goal;ico=q.glyph||ico
     g.save();g.translate(q.x,q.z);g.scale(1/scale,1/scale);if(!big)g.rotate(-api.yaw())
     g.lineWidth=5;g.strokeStyle='#142436';g.fillStyle=color;g.font='bold 23px sans-serif';g.textAlign='center';g.textBaseline='middle'
     g.strokeText(ico,0,0);g.fillText(ico,0,0);g.restore()
   }
   g.translate(p.x,p.z);g.scale(1/scale,1/scale);g.rotate(-api.yaw())
   g.fillStyle='#fff4ba';g.lineWidth=4;g.strokeStyle='#162737';g.beginPath()
   g.moveTo(0,-16);g.lineTo(11,13);g.lineTo(0,7);g.lineTo(-11,13);g.closePath();g.stroke();g.fill();g.restore()
 }
 function open(){
   const title=room.entry.name
   const back=()=>{resume();api.exit()}
   modal('<small>'+title+'　/　内部路线</small><h2>'+room.goal()+'</h2><canvas id="plan" width="920" height="490" style="width:100%;max-height:49vh;object-fit:contain"></canvas><p>↩ 出口　◇ 机关　▣ 宝箱　✎ 笔记　◆ 目标　● 敌人</p>',[['继续探索',resume,true],['查看线索',()=>{resume();api.modal('<small>'+title+'</small><p>'+room.hint()+'</p>',[['返回平面图',open,true]],resume)}],['回到门外',back]],resume,true)
   $('panel').classList.add('blueprint');paintOn($('plan'),true)
 }
 function paint(){
   $('climate').hidden=$('route').hidden=true
   $('mealCount').textContent=api.bag.meal;$('rkey').textContent='跳跃'
   const now=performance.now()
   if(now-last>55||last<0){last=now;paintOn($('radar'),false)}
 }
 return {open,paint,dispose(){}}
}


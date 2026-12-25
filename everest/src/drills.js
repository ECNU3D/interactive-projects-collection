import ice from '../assets/icewall.webp'
import ladder from '../assets/ladder.webp'
import slate from '../assets/baghchal.webp'
import stones from '../assets/stones.webp'
import * as K from './cards.js'
import * as G from './goats.js'
import {face} from './prep.js'
import {words} from './device.js'
// Things to do while waiting for weather. Each calls done(score 0..1).
const $=(r,q)=>r.querySelector(q),clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function iceDrill(root,skill,cue,done){
 const spots=[[36,78],[60,70],[40,58],[63,51],[42,41],[60,33],[45,25],[56,17]],marks=[];let k=0,from=0,raf,over=false,span=0
 root.innerHTML='<div class="drill" style="background-image:url('+ice+')"><div class="brief"><b>攀冰训练</b><span>圆环缩到和白圈一样大时点击画面'+words('','，或者按空格')+'。一共八镐。</span></div><div class="aimring"><i></i><u></u></div><p class="say"></p><div class="pips">'+spots.map(()=>'<i></i>').join('')+'</div></div>'
 const pad=$(root,'.drill'),ring=$(root,'.aimring'),say=$(root,'.say')
 const next=()=>{if(k>=spots.length)return end();[ring.style.left,ring.style.top]=spots[k].map(v=>v+'%');from=performance.now()+260;span=1500-k*70+skill*4}
 const step=now=>{if(over)return;raf=requestAnimationFrame(step);const t=(now-from)/span;ring.style.setProperty('--r',clamp(3.4-2.4*t,.35,3.4));if(t>1.28)hit(now,true)}
 function hit(now,late){
  if(over||now<from)return
  const off=Math.abs((now-from)/span-1),room=.055+skill*.0007,q=late?0:off<room?1:off<room*3?.6:off<room*5?.3:0
  marks.push(q);$(root,'.pips').children[k].className='q'+Math.ceil(q*2);say.textContent=late?'出手太晚，冰面没有吃住镐尖。':q===1?'镐尖稳稳吃进冰里。':q>.5?'咬住了，再利落一点。':q?'位置有点浅。':'打滑了，注意时机。'
  if(q>.5){const m=document.createElement('b');m.className='hole';[m.style.left,m.style.top]=spots[k].map(v=>v+'%');pad.appendChild(m)}
  cue(q?'lock':'slip');k++;next()
 }
 function end(){over=true;cancelAnimationFrame(raf);const s=marks.reduce((a,b)=>a+b,0)/spots.length;ring.hidden=true;say.textContent='完成 '+marks.filter(v=>v>.5).length+' 次有效挥镐。';setTimeout(()=>done(s),900)}
 pad.onpointerdown=e=>{e.preventDefault();hit(performance.now())}
 next();raf=requestAnimationFrame(step)
 return {key:c=>{if(c==='Space')hit(performance.now())},stop(){over=true;cancelAnimationFrame(raf)}}
}
export function ladderDrill(root,skill,cue,done){
 root.innerHTML='<div class="drill"><div class="walk" style="background-image:url('+ladder+')"></div><div class="brief"><b>走横梯训练</b><span>'+words('按住画面的左边或者右边','按 A、D 或点按画面左右两侧')+'，让重心保持在中间，走到对岸。</span></div><div class="level"><u></u><i></i></div><p class="say"></p></div>'
 const pad=$(root,'.drill'),view=$(root,'.walk'),dot=$(root,'.level i'),say=$(root,'.say');let x=0,v=0,push=0,held=null,t=0,good=0,last=performance.now(),raf,over=false,falls=0,beat=0
 const seed=Math.random()*9,long=16
 const step=now=>{
  if(over)return;raf=requestAnimationFrame(step);const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt
  const hard=1.25-skill*.006,wind=Math.sin(t*1.1+seed)*.55+Math.sin(t*2.3+seed*2)*.4+Math.sin(t*.47+seed)*.35
  v+=(wind*hard+x*.9*hard+push*2.3)*dt;v*=Math.exp(-dt*.9);x+=v*dt
  if(Math.abs(x)<.34)good+=dt
  if(Math.abs(x)>1){x=0;v=0;falls++;good=Math.max(0,good-1.5);cue('slip');say.textContent='失去平衡，保护绳拉住了你。'}
  else if(Math.floor(t*1.3)!==beat){beat=Math.floor(t*1.3);cue('lock');say.textContent=Math.abs(x)<.34?'很稳，继续看着对岸的雪。':x>0?'重心偏右，往左调整。':'重心偏左，往右调整。'}
  dot.style.left=50+x*50+'%';const p=Math.min(1,t/long),bob=Math.sin(t*4.1)*.5
  view.style.transform='scale('+(1.12+p*p*1.5)+') translate('+(-x*3.4)+'%,'+(bob-p*4.5)+'%) rotate('+x*7+'deg)'
  if(t>=long){over=true;cancelAnimationFrame(raf);say.textContent=falls?'走到了对岸，中途失去平衡 '+falls+' 次。':'平稳走到了对岸。';setTimeout(()=>done(clamp(good/long*1.08-falls*.08,0,1)),900)}
 }
 pad.onpointerdown=e=>{e.preventDefault();pad.setPointerCapture(e.pointerId);held=e.pointerId;const r=pad.getBoundingClientRect();push=e.clientX<r.left+r.width/2?-1:1}
 pad.onpointerup=pad.onpointercancel=e=>{if(e.pointerId===held)push=0}
 raf=requestAnimationFrame(step)
 return {key:(c,down)=>{const d={KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1}[c];if(d)push=down?d:push===d?0:push},stop(){over=true;cancelAnimationFrame(raf)}}
}
const spare=[{name:'隔壁队员阿杰',face:-1},{name:'隔壁队员小周',face:-1},{name:'隔壁队员老何',face:-1}]
export function cardTable(root,mates,cue,done){
 const who=[{name:'你',face:-1},...[...mates,...spare].slice(0,3)],g=K.deal();let busy=false,off=false,msg='';const wait=(f,ms)=>setTimeout(()=>{if(!off)f()},ms)
 const card=(c,cls='',go='')=>'<button class="play '+(c.s%2?'red ':'')+cls+'" '+go+'>'+K.label(c)+'</button>'
 function draw(){
  const mine=!g.over&&!busy&&K.turnOf(g)===0,ok=mine?K.legal(g,0):[]
  root.innerHTML='<div class="drill felt"><div class="brief"><b>尼泊尔纸牌 Callbreak</b><span>每人五张。必须跟同花色，能压过就要压，没有同花色时可以用黑桃。最大的牌赢得这一墩。</span></div><div class="seats">'+who.slice(1).map((w,i)=>'<div class="seat">'+(w.face>=0?face(w.face):'<i class="face blank"></i>')+'<b>'+w.name.split('·')[0]+'</b><small>'+g.won[i+1]+' 墩，剩 '+g.hands[i+1].length+' 张</small></div>').join('')+'</div><div class="mat">'+g.table.map(t=>'<div>'+card(t.c)+'<small>'+who[t.p].name.split('·')[0]+'</small></div>').join('')+'</div><p class="say">'+(msg||(mine?'轮到你出牌。':'等待其他人出牌。'))+'</p><div class="hand">'+g.hands[0].map((c,i)=>card(c,ok.includes(c)?'can':'','data-card="'+i+'" '+(ok.includes(c)?'':'disabled'))).join('')+'</div><small class="score">你赢了 '+g.won[0]+' 墩</small></div>'
 }
 function laid(w){cue('bag');if(w===null){draw();return go()}busy=true;msg=(w?who[w].name.split('·')[0]:'你')+'赢得这一墩。';draw();wait(()=>{K.clear(g,w);busy=false;msg='';draw();if(g.over)return finish();go()},1000)}
 function go(){const p=K.turnOf(g);if(p)wait(()=>laid(K.play(g,p,K.pick(g,p))),620)}
 function finish(){off=true;const n=g.won[0];setTimeout(()=>done(n/5,n),300)}
 root.onclick=e=>{const b=e.target.closest('[data-card]');if(!b||b.disabled||busy||K.turnOf(g))return;laid(K.play(g,0,g.hands[0][+b.dataset.card]))}
 draw();go();return {key(){},stop(){off=true;root.onclick=null}}
}

// Bagh-Chal on a slate behind the tents. The player chooses a side first.
export function goatTable(root,rival={name:'隔壁队员老何',face:-1},cue,done){
 const name=rival.name.split('·')[0],place=p=>'left:'+(50+(p%5-2)*17.857)+'%;top:'+(50+((p/5|0)-2)*17.857)+'%';let g=G.start(),mine=0,from=-1,off=false,msg='',quiet=0,last=null,timer
 root.innerHTML='<div class="drill slate" style="--stones:url('+stones+');background-image:url('+slate+')"><div class="brief"><b>虎羊棋</b><span class="how"></span></div><div class="board"></div><div class="rival">'+(rival.face>=0?face(rival.face):'<i class="face blank"></i>')+'<b>'+name+'</b><small></small></div><p class="say"></p></div>'
 const q=x=>$(root,x),later=(f,ms)=>timer=setTimeout(()=>{if(!off)f()},ms)
 function draw(){
  const my=mine&&g.turn===mine&&!G.winner(g),list=my?G.moves(g):[],froms=new Set(list.map(m=>m[0])),to=new Set(list.filter(m=>m[0]===from).map(m=>m[1]))
  q('.how').textContent=!mine?'尼泊尔的传统棋。四只老虎对二十只羊。老虎沿直线跳过一只羊就吃掉它，吃掉五只算赢。羊把四只老虎全部围住算赢。':mine===1?'你是羊。先把二十颗白石子一颗一颗放到空的交叉点上，放完以后每次沿线走一步。羊排成两层，老虎就跳不过来。':'你是老虎。点一颗红石子，再点要去的位置。跳过一只羊就能吃掉它。'
  q('.board').innerHTML=(mine?G.start().at:g.at).map((_,p)=>{const v=g.at[p],can=my&&(v===mine?froms.has(p):from>=0||g.hand&&mine===1?(from<0?froms.has(-1)&&!v:to.has(p)):false);return '<button style="'+place(p)+'" data-p="'+p+'" class="'+(v?'s'+(v===2?3:p%3):'')+(p===from?' up':'')+(can?' can':'')+(last&&last[1]===p?' last':'')+'" aria-label="'+['空位','羊','老虎'][v]+' '+(p%5+1)+'列'+((p/5|0)+1)+'行" '+(can?'':'disabled')+'></button>'}).join('')+(mine?'':'<div class="choose"><button class="go" data-side="1">我来当羊</button><button class="btn" data-side="2">我来当老虎</button></div>')
  q('.rival small').textContent=mine?(mine===1?'执虎':'执羊')+'，已经吃掉 '+g.eaten+' 只羊'+(g.hand?'，还有 '+g.hand+' 只羊没有放':''):'和你下一盘'
  q('.say').textContent=msg||(!mine?'':my?mine===1?g.hand?'点一个空的交叉点放羊。':from<0?'点一只羊，再点要去的位置。':'点要去的位置。':from<0?'点一只老虎。':'点要去的位置。':name+'在想下一步。')
 }
 function move(m){
  if(m[2]!==undefined){quiet=0;msg=mine===2?'你吃掉了一只羊。':name+'的老虎吃掉了一只羊。';cue('slip')}else{quiet++;msg='';cue('stone')}
  g=G.play(g,m);last=m;from=-1;const w=G.winner(g)
  if(w||quiet>70){off=true;const won=w&&(w==='goat')===(mine===1);msg=!w?'走了很久没有结果，这盘算和棋。':w==='goat'?'四只老虎都被围住了，羊赢了。':'老虎吃掉了五只羊，老虎赢了。';draw();timer=setTimeout(()=>done(!w?.5:won?1:0),1900);return}
  draw();if(g.turn!==mine)later(()=>move(G.pick(g,mine===1?3:2)),620)
 }
 root.onclick=e=>{
  const b=e.target.closest('button');if(!b||off)return
  if(b.dataset.side){mine=+b.dataset.side;draw();if(g.turn!==mine)later(()=>move(G.pick(g,2)),700);return}
  if(b.disabled||g.turn!==mine)return
  const p=+b.dataset.p;if(g.at[p]===mine){from=from===p?-1:p;msg='';return draw()}
  const m=G.moves(g).find(m=>m[0]===(g.hand&&mine===1?-1:from)&&m[1]===p);if(m)move(m)
 }
 draw();return {key(){},stop(){off=true;clearTimeout(timer);root.onclick=null}}
}
// The doctor clips an oximeter on a finger and counts slow breaths.
export function breathDrill(root,start,cue,done){
 const IN=3,OUT=4,round=IN+OUT,times=6,total=round*times
 root.innerHTML='<div class="drill air"><div class="brief"><b>测血氧，练习呼吸</b><span>跟着圆环呼吸。圆环变大时'+words('按住画面','按住空格或者按住画面')+'吸气，圆环变小时松开，慢慢呼气。一共六次。</span></div><div class="lung"><i></i><u></u><b></b></div><div class="oxi"><div><small>SpO₂ %</small><strong></strong></div><div><small>PR 次/分</small><em></em></div><canvas width="300" height="54"></canvas></div><p class="say"></p></div>'
 const pad=$(root,'.drill'),lung=$(root,'.lung'),wave=$(root,'canvas').getContext('2d'),say=$(root,'.say'),trace=[];let hold=false,t=-1.6,good=0,air=0,level=start,rate=104,raf,last=performance.now(),over=false,part=-1,beat=0,seen=0
 const step=now=>{
  if(over)return;raf=requestAnimationFrame(step);const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt
  const u=((t%round)+round)%round,inn=t>=0&&u<IN,guide=t<0?0:inn?.5-.5*Math.cos(Math.PI*u/IN):.5+.5*Math.cos(Math.PI*(u-IN)/OUT)
  air+=((hold?1:0)-air)*(1-Math.exp(-dt*(hold?1.15:.85)))
  if(t>=0&&hold===inn)good+=dt
  const q=t>0?good/t:1;level+=(start+(t>0?7.5*q*Math.min(1,t/total*1.15):0)-level)*(1-Math.exp(-dt*.5));rate+=(104-16*q*Math.max(0,Math.min(1,t/total))-rate)*(1-Math.exp(-dt*.4))
  lung.style.setProperty('--g',.42+.58*guide);lung.style.setProperty('--a',.42+.58*air)
  const now2=t<0?-1:Math.floor(t/round)*2+(inn?0:1);if(now2!==part){part=now2;lung.querySelector('b').textContent=t<0?'准备':inn?'吸气':'呼气';say.textContent=t<0?'':'第 '+(Math.floor(t/round)+1)+' 次，共 '+times+' 次'}
  beat+=dt*rate/60;if(Math.floor(beat)!==seen){seen=Math.floor(beat);cue('pulse')}
  const b=beat%1;trace.push(Math.exp(-(((b-.18)/.09)**2))+.38*Math.exp(-(((b-.46)/.12)**2)));if(trace.length>150)trace.shift()
  wave.clearRect(0,0,300,54);wave.strokeStyle='#57e0a0';wave.lineWidth=2;wave.beginPath();trace.forEach((v,i)=>wave.lineTo(i*2,48-40*v));wave.stroke()
  $(root,'strong').textContent=Math.round(level);$(root,'em').textContent=Math.round(rate)
  if(t>=total){over=true;cancelAnimationFrame(raf);const s=clamp((good/total-.45)/.47,0,1);say.textContent=s>.75?'呼吸又慢又稳，血氧升上来了。':s>.4?'后面几次比较稳，平时多练几遍。':'呼吸太乱了，下次跟着圆环慢一点。';setTimeout(()=>done(s,[start,Math.max(start,Math.round(level))]),1700)}
 }
 pad.onpointerdown=e=>{e.preventDefault();pad.setPointerCapture(e.pointerId);hold=true};pad.onpointerup=pad.onpointercancel=()=>hold=false
 raf=requestAnimationFrame(step)
 return {key:(c,down)=>{if(c==='Space')hold=down},stop(){over=true;cancelAnimationFrame(raf)}}
}

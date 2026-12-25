import {fees,worn,supplies,extras,crew,presets,bill,feeTotal,stockKg,wornKg,money,BUDGET,BONUS,CREW_MAX,SHARED} from './gear.js'
import icons from '../assets/icons.webp'
import faces from '../assets/portraits.webp'
// Preparation screen: what to buy, whom to hire, what it adds up to.
export function paint(){
 const st=document.documentElement.style;st.setProperty('--icons','url('+icons+')');st.setProperty('--faces','url('+faces+')')
}
export const pic=i=>'<i class="pic" style="background-position:'+(i%5)*25+'% '+Math.floor(i/5)*25+'%"></i>'
export const face=i=>'<i class="face" style="background-position:'+i*20+'% 0"></i>'
export const tabs=[['gear','装备'],['stock','物资'],['crew','夏尔巴向导'],['fees','服务与固定费用']]
export const fresh=(side='S',id='std')=>{const p=presets[id];return JSON.parse(JSON.stringify({side,worn:p.worn,stock:Object.fromEntries(Object.keys(supplies).map(k=>[k,p.stock[k]||0])),kit:p.kit,crew:p.crew}))}
export function outlook(p){
 // The same arithmetic the expedition uses later on.
 const n=1+p.crew.length,eat=n*(p.crew.includes('nima')?.8:1),burn=n*.21*(p.crew.includes('nima')?.85:1),own=Math.max(0,p.stock.o2-p.crew.length)
 const flow=worn.mask.options[p.worn.mask].flow,food=p.stock.food*5/eat,gas=p.stock.gas/burn,cap=14+p.crew.reduce((t,id)=>t+crew[id].carry,0),kg=stockKg(p.stock)*.75+wornKg(p.worn)
 return {food,gas,own,hours:flow?own*10:0,flow,cap,kg,trips:Math.max(1,Math.ceil(kg/cap))}
}
export function warnings(p){
 const o=outlook(p),out=[]
 if(!o.flow&&p.stock.o2)out.push('没有选择面罩和调节器，氧气瓶带上去也无法使用。')
 if(o.flow&&o.hours<20)out.push('冲顶往返一般要 14 到 18 小时，现有氧气按每分钟 2 升只够 '+o.hours+' 小时。')
 if(!o.flow)out.push('无氧攀登需要很高的适应高度和体能，冲顶时速度慢，也更容易失温。')
 if(o.food<20)out.push('口粮只够全队吃 '+Math.floor(o.food)+' 天，等天气的时候可能需要加购。')
 if(o.gas<9)out.push('气罐只够在高营地用 '+Math.floor(o.gas)+' 天。')
 if(p.stock.cell<2)out.push('头灯电池不够走完一整夜。')
 if(!p.stock.med)out.push('没有急救药品，生病后只能靠休息恢复。')
 if(!p.crew.length)out.push('没有雇夏尔巴，所有物资都要自己分批背上去。')
 if(!p.kit.insurance)out.push('没有买保险，一旦需要救援，要自己支付 15,000 美元。')
 return out
}
const row=(k,label,v)=>'<div class="line"><span>'+label+'</span><b>'+v+'</b></div>'
export function prepView(p,tab){
 let body=''
 if(tab==='gear')body=Object.entries(worn).map(([k,w])=>'<h3>'+w.name+'</h3><div class="cards">'+w.options.map((o,i)=>'<button class="card'+(p.worn[k]===i?' on':'')+'" data-go="wear:'+k+':'+i+'">'+(o.none?'<i class="pic none"></i>':pic(o.art))+'<b>'+o.name+'</b><small>'+o.tip+'</small><em>'+money(o.price)+(o.kg?'<s>'+o.kg+' 公斤</s>':'')+'</em></button>').join('')+'</div>').join('')
 if(tab==='stock')body='<div class="goods">'+Object.entries(supplies).map(([k,o])=>'<div class="good">'+pic(o.art)+'<div><b>'+o.name+'</b><small>'+o.tip+'</small><em>'+money(o.price)+'<s>'+o.kg+' 公斤</s></em></div><div class="step"><button aria-label="减少'+o.name+'" data-go="stock:'+k+':-1" '+(p.stock[k]?'':'disabled')+'>−</button><strong>'+p.stock[k]+'</strong><button aria-label="增加'+o.name+'" data-go="stock:'+k+':1" '+(p.stock[k]>=o.max?'disabled':'')+'>＋</button></div></div>').join('')+'</div>'
 if(tab==='crew')body='<p class="lead">夏尔巴向导会分担负重，冲顶时替你多背两瓶氧气，自己用掉一瓶。每人各有专长。登顶后每人另付 '+money(BONUS)+' 登顶奖金。最多雇 '+CREW_MAX+' 名。</p><div class="cards crew">'+Object.entries(crew).map(([id,o])=>{const on=p.crew.includes(id);return '<button class="card'+(on?' on':'')+'" data-go="hire:'+id+'" '+(!on&&p.crew.length>=CREW_MAX?'disabled':'')+'>'+face(o.face)+'<b>'+o.name+'</b><small>'+o.role+'，可背 '+o.carry+' 公斤</small><small>'+o.tip+'</small><em>'+money(o.price)+'<s>'+(on?'已雇用':'雇用')+'</s></em></button>'}).join('')+'</div>'+(p.crew.length?'':'<p class="lead">不雇向导时，需要支付 '+money(SHARED)+' 与其他队伍合用一名持证向导，这是当地的规定。这名向导不参与你的行程。</p>')
 if(tab==='fees')body='<h3>自选服务</h3><div class="goods">'+Object.entries(extras).map(([k,o])=>'<button class="good'+(p.kit[k]?' on':'')+'" data-go="kit:'+k+'">'+pic(o.art)+'<div><b>'+o.name+'</b><small>'+o.tip+'</small><em>'+money(o.price)+'</em></div><span class="tick">'+(p.kit[k]?'已选':'选择')+'</span></button>').join('')+'</div><h3>固定费用</h3><div class="table">'+fees[p.side].map(([a,b,c])=>'<div class="line"><span>'+a+'<small>'+c+'</small></span><b>'+money(b)+'</b></div>').join('')+'</div><p class="lead">价格按 2025 至 2026 年公开的登山费用取整，单位是美元。</p>'
 const total=bill(p),left=BUDGET-total,o=outlook(p),warn=warnings(p)
 return '<header><button class="back" data-go="home">返回</button><h2>远征准备</h2><div class="seg"><button data-go="route:S" class="'+(p.side==='S'?'on':'')+'">南坡 · 尼泊尔</button><button data-go="route:N" class="'+(p.side==='N'?'on':'')+'">北坡 · 西藏</button></div></header>'
 +'<div class="work"><div class="shop"><nav>'+tabs.map(([k,n])=>'<button data-go="tab:'+k+'" class="'+(k===tab?'on':'')+'">'+n+'</button>').join('')+'</nav><div class="shelf">'+body+'</div></div>'
 +'<aside><div class="presets"><span>直接套用</span>'+Object.entries(presets).map(([k,x])=>'<button data-go="preset:'+k+'">'+x.name+'</button>').join('')+'</div>'
 +'<div class="money"><small>已用经费</small><b class="'+(left<0?'over':'')+'">'+money(total)+'</b><small>/ '+money(BUDGET)+'</small><i style="--v:'+Math.min(100,total/BUDGET*100)+'%"></i></div>'
 +'<div class="table">'+row('','固定费用',money(feeTotal(p.side)))+row('','装备与物资',money(Object.keys(worn).reduce((t,k)=>t+worn[k].options[p.worn[k]].price,0)+Object.keys(supplies).reduce((t,k)=>t+supplies[k].price*p.stock[k],0)))+row('','夏尔巴向导',p.crew.length?p.crew.length+' 名，'+money(p.crew.reduce((t,id)=>t+crew[id].price,0)):'未雇用')+row('','口粮','全队 '+Math.floor(o.food)+' 天')+row('','气罐','高营地 '+Math.floor(o.gas)+' 天')+row('','自己可用的氧气',o.flow?o.own+' 瓶，约 '+o.hours+' 小时':'无氧')+row('','全队负重能力',o.cap+' 公斤，往高营地搬运 '+o.trips+' 趟')+'</div>'
 +(warn.length?'<ul class="warn">'+warn.map(w=>'<li>'+w+'</li>').join('')+'</ul>':'<p class="fine2">物资可以支撑一次完整的冲顶。</p>')
 +'<button class="go" data-go="begin" '+(left<0?'disabled':'')+'>'+(left<0?'经费超出 '+money(-left):'前往大本营')+'<small class="sum">已用 '+money(total)+' / '+money(BUDGET)+'</small></button></aside></div>'
}

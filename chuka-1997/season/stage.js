/* Story direction, kitchen close-ups and the live notebook share the same shot list.
   Everything runs locally. These views never write to the player's records. */
(() => {
'use strict';
const {assets,recipes,cast}=Book;
const prefs=Journey.state.prefs;
const film=n=>'films/'+String(n).padStart(2,'0')+'.jpg';
const cutouts={'小当家':'mao','李提督':'li','阿玲':'ling','绍安':'shao'};
// Location, cooking observation, foley. The observations are clues to the story,
// separate from the scored hints that describe the solution to each puzzle.
const scenes={
 2:['菊下楼','黄豆代肉，捣出颗粒，才会有那一口酥。','pound'],
 3:['阳泉酒家','菜叶上那层薄薄的油衣，锁住了青菜的清香。','sizzle'],
 4:['阳泉后厨','青椒丝和肉丝要一样细，才能一同断生。','slice'],
 5:['广州街头','熟柿的甜味要托起肉香，还得留住青椒的清气。','drip'],
 6:['阳泉酒家','菠菜揉进面里，饺皮透出翠色，正好用来做凤羽。','fold'],
 7:['饺子赛场','上半截靠汤汽蒸透，贴着锅的那面才要煎脆。','sizzle'],
 8:['饺子赛场','两层面皮受热后，膨胀的幅度不同。留心龙首。','hiss'],
 9:['初试会场','食材不在多。题眼藏在这四个字里。','fold'],
 10:['初试会场','这一碗面，筋道就藏在和面的水里。','drip'],
 11:['斗味场','拉开，再对折。每一轮都要顾到面条的回弹。','stretch'],
 12:['斗味场','鱼泥细腻却容易散，得想办法让它连成一根。','pound'],
 13:['斗味场','外层要柔，芯子要韧。一口咬下去能尝到两种口感。','stretch'],
 14:['斗味场','把每一碗面都尝过，再想想评判自己的那把尺。','china'],
 15:['修行路上','酸梅的滋味很浓，散在饭里，才不会一口太酸。','sizzle'],
 16:['曲青村','先看铁球的接缝。内壁合成一个整圆，米饭才能贴得住。','china'],
 17:['总督府','热馅留在金黄的壳里，敲开那一刻才最香。','crack'],
 18:['翡翠馆','一锅白粥打底，五色各有自己的滋味。','drip'],
 19:['千鹤桥','面里有墨鱼汁的夜色，星光要撒在这片夜空里。','drip'],
 20:['黑羽馆','白米慢慢吸进金黄的鸡汤，一锅饭就有了滋味。','hiss'],
 21:['阳泉酒家','鸡蛋、皮蛋、蟹黄各有一味，少一样都不成。','fold'],
 22:['阳泉后厨','同样一张皮，馅料所占的分量才是分别。','stretch'],
 23:['阳泉后厨','烧卖越大，褶子越得捏紧，肉汁才留得住。','fold'],
 24:['异人馆','席面上的位置，藏着十六年前那场比赛的线索。','china'],
 25:['异人馆','豆皮裹好，酱汁留在里面，外头才能炸出酥壳。','fold'],
 26:['异人馆','山菌与野菜都带清香，要给龙虾留出鲜味。','drip'],
 27:['异人馆','咽下这一口之后，哪锅还留着虾的鲜味？','china'],
 28:['山间溪谷','溪里的鱼和岸上的花，正好包进同一张面皮。','drip'],
 29:['神前斗味场','每一块肉的纹理不同，摆回原位才能看出全貌。','slice'],
 30:['神前斗味场','看鳞片的方向。顺着鱼身走过一遍，鱼皮还得完整。','scrape'],
 31:['神前斗味场','同一条真鲷，四处风土，四种吃法。','china'],
 32:['神前斗味场','春卷皮刚好酥脆的时候，里面的鱼肉还要嫩。','sizzle'],
 33:['神前祭坛','两位厨师，两个印记。仔细看纹路在哪里重合。','ring'],
 34:['上海码头','鱼翅丝细，肉馅软。每扎一节，都要留足分量。','fold'],
 35:['楼麟舰','慢慢撇掉浮沫，碗底的花纹就能透过清汤看见。','drip'],
 36:['楼麟舰','把热汤的鲜味藏在凉瓜里，倒过来试试。','drip'],
 37:['楼麟舰','一团老面养出四方风味，认清朝向再放馅。','fold'],
 38:['楼麟舰','听，松脆的外皮里藏着会跳动的馅。','crack'],
 39:['楼麟舰','墨鱼薄片铺开，厚薄一变，光泽也会变。','slice'],
 40:['楼麟舰','蟹肉和蟹黄各有各的鲜味，金黄的外壳最后才合上。','scrape'],
 41:['楼麟舰','蛋香之下，原本浓郁的蟹香去了哪儿？','china'],
 42:['楼麟舰','黄豆间细细的丝，拉长了竟然也不会断。','stretch'],
 43:['楼麟舰','先记住黑白的位置。抽走细丝，豆腐才会分开。','stretch'],
 44:['楼麟舰','从面到卤，每一种口感都从同一把黄豆里来。','china'],
 45:['长江夜渡','顺着水势看漂木的去向，给小艇留一条路。','drip'],
 46:['总督府','碗小，面少，换一种汤就换了一番滋味。','china'],
 47:['九华山','鲜鲍和干鲍的香气不同，汤里藏着时间的秘密。','drip'],
 48:['九华山','饭刚出锅最香，趁热借一阵风送出去。','toss'],
 49:['山洞深处','水汽在锅盖上凝成清露，一滴滴落进米里。','drip'],
 50:['紫禁城','灯影转过墙角，前面的路才看得清。','fold'],
 51:['御膳房','百道菜一齐上桌，慢火的和快手的得分开安排。','china'],
 52:['御前宴席','豆芽的弧度就是羽毛的弧度，双翼要彼此呼应。','fold']
};
const field=n=>[33,45,50].includes(n);
const image=(src,alt,cls='')=>`<img draggable="false" class="${cls}" src="${src}" alt="${alt}">`;
const shot=(id,name)=>({src:assets[id].src,title:name||assets[id].label,id});
const closed={src:film(16),title:'空心锅巴球',still:true};
const boat={src:film(9),title:'楼麟舰 · 江上接应',still:true};
const palace={src:film(12),title:'北京 · 紫禁城',still:true};
function scenePicture(e,phase='game'){
 const n=e.n,done=phase==='reward';
 if(n===16)return closed;
 if(n===33)return shot('T01');
 if(n===45)return done?shot('T02'):boat;
 if(!e.dish)return palace;
 const recipe=recipes[e.dish];
 return shot(phase==='prep'?recipe.process:e.dish)
}
function background(e,game=false){
 if(e.n===2)return '../ep01/art/'+(game?'kitchen':'hall')+'.png';
 return film(({28:5,34:9,45:9,49:7})[e.n]||e.chapter)
}
// Cut to the object mentioned in a particular line. Null holds a two-shot.
const inserts={
 2:{m:[null,'P03']},3:{m:['I007','P04']},5:{m:['I018','P05']},
 8:{m:['P09','F09-flat']},11:{b:['D16','D16']},14:{a:['D17',null,null]},15:{b:['D22']},
 16:{m:[null,null]},17:{m:['closed','P24']},
 23:{b:['D31','D31']},24:{m:[null,'D33',null],a:['D34',null,null]},
 25:{b:['D34']},26:{m:['D38','P37']},27:{m:['D38','P37'],a:['D37',null,null]},
 30:{b:['T01']},
 32:{m:['D47','P48'],a:['D48','D48','D47']},
 33:{b:['T01'],m:['T01',null],a:['T01',null,'T01',null]},
 36:{b:['D50']},37:{a:['D54','P55',null]},38:{b:['D54','D54']},
 40:{a:['D57','D58',null]},41:{b:[null,'D57'],a:[null,null,null,null]},
 42:{b:[null,'D03'],a:['P59',null]},44:{b:['D59'],a:['D59','D60',null]},
 45:{m:[null,null],a:[null,null,null,'T02']},
 47:{a:['T03','T03','D63']},48:{b:['D63'],a:['D64','D63','T03']},
 49:{a:['D65',null,null]},50:{m:[null,null],a:[null,null,null,null]},
 51:{a:['D67','D66','D66','D68']},
 52:{b:['D68'],m:['P69',null],a:['D69','D70',null,null,null]}
};
// Use a scene partner for exchanges that do not involve the protagonist.
// A memory is framed separately so it cannot be mistaken for a new arrival.
const partnersByLine={
 5:{b:['小当家','阿Q']},8:{b:['武雄','饺子大赛主持人']},
 14:{b:['小韩','雷花','小韩']},16:{b:['颜丽','小当家','小当家']},
 19:{b:['杨大师','四郎']},23:{b:[null,null,'解师傅']},
 24:{b:['及第师傅','嘟嘟'],a:[null,'及第师傅','嘟嘟']},
 26:{b:['嘟嘟','李严','梅香']},27:{b:['四郎','李严','四郎']},
 29:{b:[null,null,'雷恩']},30:{b:[null,'十全大师','雷恩']},31:{b:['关长老','雷恩']},
 33:{m:['小当家','雷恩']},35:{b:['小当家','四郎','阿Q']},
 37:{b:['罗根','解师傅','罗根']},39:{b:['罗根','解师傅','解师傅']},
 40:{b:['雷恩','罗歇','雷恩']},41:{b:['何会长',null,'向恩'],a:['雷恩','向恩','雷恩','罗歇']},
 45:{a:['绍安','阿贝']},49:{b:['雷恩','小当家','嘟嘟'],a:[null,'小当家','嘟嘟']},
 50:{a:['小当家','阿飞','小当家','阿飞']},51:{b:['扬士','赖贺','扬士','小当家']},
 52:{a:[null,null,'小当家','小当家','阿飞']}
};
const memories=['梅香','阿贝','罗歇'];
function closeup(e,b,i){
 const key=inserts[e.n]?.[b]?.[i];
 if(key===null)return null;
 if(key==='closed')return closed;
 if(key)return shot(key);
 if(b==='m'||b==='a')return scenePicture(e,b==='m'?'prep':'reward');
 return null
}
function actor(n,name){
 if(n===2&&cutouts[name])return image('../ep01/art/'+cutouts[name]+'.png',name,'actor-cutout');
 return `<div class="portrait star-portrait">${image(cast[name].src,name)}</div>`
}
function theatre(e,block,lines,index,choice){
 const n=e.n,who=lines[index][0],visible=!!cast[who],loc=scenes[n][0];
 if(choice)return {cls:'choose',html:visible?actor(n,who):''};
 const prop=closeup(e,block,index);
 if(prop){
  const hero=visible?actor(n,who):'';
  const title=prop.title.replace(' · 制作中','');
  return {cls:'with-food'+(!visible?' solo':''),
   html:`${hero}<button type="button" data-op="zoom" class="dish-scene" title="查看特写" aria-label="查看${title}的特写">
   ${image(prop.src,prop.title,prop.still?'dish-still':'')}<span>${title}</span></button>`}
 }
 if(!visible)return {cls:'panorama',html:`<span class="scene-title">${loc}</span>`};
 const partners=lines.map(l=>l[0]).filter(x=>cast[x]&&x!==who);
 const other=partnersByLine[n]?.[block]?.[index]||(who!=='小当家'?'小当家':
  partners.find(x=>x===lines[index-1]?.[0])||partners[0]||(n===2?'阿玲':'嘟嘟'));
 const left=who==='小当家'||other!=='小当家'&&lines.find(l=>l[0]===who||l[0]===other)?.[0]===who;
 const names=left?[who,other]:[other,who];
 const players=names.map(name=>`<div class="speaker ${who===name?'speaking':'listening'} ${memories.includes(name)?'memory':''}" data-name="${name}">${actor(n,name)}
  <span class="nameplate">${memories.includes(name)?'忆 · ':''}${name}</span></div>`).join('');
 return {cls:'duet',html:`<div class="set-name">${loc}</div>${players}`}
}


function pantry(e){
 if(field(e.n)||e.n===16)return [scenePicture(e)];
 return recipes[e.dish].ingredients.map(id=>shot(id))
}
function tray(e){
 const items=pantry(e);
 if(items.length===1)return image(items[0].src,items[0].title,items[0].still?'square-scene':'');
 return `<span class="tray" style="--cols:${Math.ceil(items.length/(items.length>3?2:1))}">${items.map(x=>
  `<span>${image(x.src,x.title)}<b>${x.title}</b></span>`).join('')}</span>`
}
function notes(e,complete){
 const page=pantry(e);
 if(!field(e.n)&&e.n!==16){
  const recipe=recipes[e.dish];
  page.push(shot(recipe.process,'制作中'));
  if(complete){
   for(const id of recipe.variants)page.push(shot(id,'初揭笼'));
   page.push(shot(e.dish,'成品'))
  }
 }
 if(complete&&e.n===45)page.push(shot('T02'));
 if(complete&&e.n===48)page.push(shot('T03'));
 if(complete&&e.n===52)page.push(shot('D70'));
 if(complete&&page.length>1)page.unshift(page.pop());
 return `<div class="open-notes"><div class="study">${image(page[0].src,page[0].title)}
   <b>${page[0].title}</b></div>
   <div class="sample-list">${page.map(({src,title},idx)=>
    `<button data-op="sample:${idx}" aria-pressed="${idx===0}">${image(src,title)}<span>${title}</span></button>`).join('')}</div>
   <p>${scenes[e.n][1]}</p></div>`
}
function sample(index){
 const buttons=document.querySelectorAll('.sample-list button'),focus=document.querySelector('.study'),x=buttons[index]?.querySelector('img');
 if(!x||!focus)return;
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
 focus.replaceChildren(x.cloneNode(),Object.assign(document.createElement('b'),{textContent:x.alt}))
}
function hob(e){
 const n=e.n,station=document.querySelector('.brief .food'),tag=document.querySelector('.prep-status');
 let changed=false,lastTime=-Infinity;
 const product=scenePicture(e,'prep');
 function update(item,text,state){
  if(item&&station.dataset.src!==item.src){
   station.dataset.src=item.src;
   station.innerHTML=image(item.src,item.title,item.still?'square-scene':'');
  }
  station.dataset.state=state;
  tag.textContent=text;
  if(moving()&&performance.now()-lastTime>180){
   tag.animate([{opacity:.52,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:240});
   lastTime=performance.now()
  }
 }
 return {
  pulse(id,text){
   const next=assets[id];
   // Show the food being worked on, keeping the final plate for the win.
   const item=!next||next.src===assets[e.dish]?.src&&n!==52||n===16?product:shot(id);
   changed=true;
   update(item,text||item.title,'working')
  },
  action(){
   if(changed||field(n)||n===16)return;
   changed=true;update(product,'制作中 · '+recipes[e.dish].name,'working')
  },
  win(){
   // The second half of the finale belongs to the soup. The rescue on
   // the river stays with the boat until the last line reveals the vessel.
   const item=n===52?shot('D70'):n===45?boat:scenePicture(e,'reward');
   update(item,field(n)?'挑战完成':'出锅 · '+item.title,'done')
  }
 }
}
const media=matchMedia('(prefers-reduced-motion: reduce)');
const moving=()=>!media.matches&&prefs.atmosphere;
const canvas=document.createElement('canvas');
canvas.id='air';canvas.setAttribute('aria-hidden','true');
document.getElementById('backdrop').append(canvas);
const brush=canvas.getContext('2d');
let active='',sleep=false,tick=0,last=0,width=0,height=0,grains=[];
const rand=(min,max)=>min+(max-min)*Math.random();
function mote(initial){
 const hot=active==='fire',mist=active==='mist';
 return {x:rand(-.04,1.04)*width,y:(initial?Math.random():rand(1,1.08))*height,
  phase:rand(0,6.28),speed:hot?rand(26,108):mist?rand(6,14):rand(7,27),
  radius:mist?rand(36,125):rand(.5,hot?2.5:1.85)}
}
function paint(t){
 tick=requestAnimationFrame(paint);
 if(t-last<33)return;
 const dt=Math.min(.08,(t-last)/1000);last=t;
 const w=innerWidth,h=innerHeight;
 if(w!==width||h!==height||!grains.length){
  canvas.width=width=w;canvas.height=height=h;
  grains=Array.from({length:active==='mist'?17:Math.min(120,Math.ceil(w/14))},()=>mote(true))
 }
 const mist=active==='mist',hot=active==='fire';
 brush.clearRect(0,0,w,h);brush.globalCompositeOperation='lighter';
 for(let i=0;i<grains.length;i++){
  const m=grains[i];
  m.phase+=dt*(.45+m.speed*.012);m.y-=dt*m.speed;
  m.x+=dt*((mist?18:5)*Math.cos(m.phase)+m.speed*.15);
  if(m.y<-m.radius||m.x>w+m.radius){grains[i]=mote(false);continue}
  const alpha=.54+.46*Math.cos(m.phase*2);
  if(mist){
   const g=brush.createRadialGradient(m.x,m.y,0,m.x,m.y,m.radius);
   g.addColorStop(0,'rgba(168,221,240,.09)');g.addColorStop(1,'transparent');
   brush.fillStyle=g;brush.globalAlpha=alpha
  }else{
   brush.fillStyle=hot?'#ff8239':'#ffdc8c';brush.globalAlpha=alpha*.76
  }
  brush.beginPath();brush.ellipse(m.x,m.y,m.radius,m.radius*(hot?1.75:mist?.57:1),0,0,Math.PI*2);brush.fill()
 }
}
function pause(flag){
 sleep=flag;
 const on=active&&moving()&&brush;
 canvas.hidden=!on;
 document.body.classList.toggle('calm',!moving());
 document.body.classList.toggle('suspended',sleep);
 if(!on||sleep){cancelAnimationFrame(tick);tick=0}
 else if(!tick)tick=requestAnimationFrame(paint)
}
function set(e,view){
 const next=view==='home'?'motes':view==='arena'?'fire':!['talk','game'].includes(view)?'':e.n===45||view==='game'&&!field(e.n)?'fire':
   [5,7,8,9,10,11].includes(e.chapter)?'mist':'motes';
 if(active!==next){active=next;grains=[]}
}
media.addEventListener?.('change',()=>pause(sleep));
window.StoryStage={theatre,background,scenePicture,notes,sample,tray,hob,field,pause,set,moving,
 observation:e=>scenes[e.n][1],foley:e=>scenes[e.n][2]};
})();

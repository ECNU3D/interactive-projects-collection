// 料理：在村镇营火、敌营篝火、火把或燃烧的树干旁都能做饭。
// 四种菜，除饭团外都有持续效果：
//  暖身辣汤：六分钟内不怕冷（雪原层用得上）。
//  力气烤菇：三分钟内出剑伤害提高三成。
//  疾风果羹：体力回满，三分钟内攀爬、奔跑、滑翔、游泳的体力消耗减少三分之一。
// 火椒长在野外向阳的草地上，力菇长在树根旁，走过去自动拾取。
export const INGREDIENTS={fruit:'野果',herb:'药草',pepper:'火椒',shroom:'力菇'}
export const FOODS={
 meal:{name:'饭团',hp:45,tip:'恢复最多 45 点生命'},
 soup:{name:'暖身辣汤',hp:25,warm:360,tip:'生命 +25，六分钟内不怕冷'},
 roast:{name:'力气烤菇',hp:30,mighty:180,tip:'生命 +30，三分钟内出剑伤害提高三成'},
 jam:{name:'疾风果羹',hp:15,swift:180,stamina:true,tip:'体力回满，三分钟内体力消耗减少三分之一'},
}
export const RECIPES=[
 {out:'meal',n:2,need:{fruit:2,herb:1}},
 {out:'soup',n:1,need:{pepper:1,fruit:1}},
 {out:'roast',n:1,need:{shroom:2,herb:1}},
 {out:'jam',n:1,need:{fruit:3}},
]
const needText=need=>Object.entries(need).map(([k,v])=>INGREDIENTS[k]+' '+v).join('　')
export function canCook(bag,r){return Object.entries(r.need).every(([k,v])=>(bag[k]||0)>=v)}
// 吃下一份料理，返回是否吃了
export function eat(kind,{bag,player,sound,say,save}){
 const f=FOODS[kind]
 if(!f||!(bag[kind]>0)){say(kind==='meal'?'饭团用完了，到营火旁做饭':'没有'+(f?.name||'这种料理'));return false}
 const useful=player.hp<player.cap||f.warm||f.mighty||f.swift
 if(!useful){say('生命已满');return false}
 bag[kind]--
 player.hp=Math.min(player.cap,player.hp+f.hp)
 if(f.warm)player.warm=Math.max(player.warm||0,f.warm)
 if(f.mighty)player.mighty=Math.max(player.mighty||0,f.mighty)
 if(f.swift)player.swift=Math.max(player.swift||0,f.swift)
 if(f.stamina)player.st=100
 sound.sfx('ok');save()
 say(f.name+'　·　'+f.tip+'　·　余下 '+bag[kind]+' 份')
 return true
}
// 做饭画面：列出四道菜和材料，点一道就做一份
export function cookMenu(place,{bag,modal,sound,save,resume,back,note}){
 const rows=RECIPES.map(r=>'<p'+(canCook(bag,r)?'':' class="dim"')+'><b>'+FOODS[r.out].name+(r.n>1?' × '+r.n:'')+'</b>　'+needText(r.need)+'<br><small>'+FOODS[r.out].tip+'</small></p>').join('')
 const have='野果 '+(bag.fruit||0)+'　药草 '+(bag.herb||0)+'　火椒 '+(bag.pepper||0)+'　力菇 '+(bag.shroom||0)
 const buttons=RECIPES.map(r=>['做'+FOODS[r.out].name,()=>{
  if(!canCook(bag,r))return cookMenu(place,{bag,modal,sound,save,resume,back,note:'材料不够：'+FOODS[r.out].name+'需要 '+needText(r.need)})
  for(const [k,v] of Object.entries(r.need))bag[k]-=v
  bag[r.out]=(bag[r.out]||0)+r.n;sound.sfx('ignite');setTimeout(()=>sound.sfx('ok'),350);save()
  cookMenu(place,{bag,modal,sound,save,resume,back,note:'做好了'+FOODS[r.out].name+(r.n>1?' × '+r.n:'')})
 },canCook(bag,r)])
 buttons.push([back?'返回':'离开',back||resume])
 modal('<small>'+place+'　/　做饭</small><h2>火边做饭</h2>'+(note?'<p><b>'+note+'</b></p>':'')+rows+'<p>现有材料：'+have+'</p>',buttons,back||resume)
}
// 状态栏上的料理效果剩余时间
export function buffText(player){
 const out=[],fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
 if(player.warm>0)out.push('暖身 '+fmt(player.warm))
 if(player.mighty>0)out.push('力气 '+fmt(player.mighty))
 if(player.swift>0)out.push('疾风 '+fmt(player.swift))
 return out.join('　')
}

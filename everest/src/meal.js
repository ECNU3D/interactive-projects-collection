// Eating at altitude: every mouthful takes breath, food gets cold, and appetite
// runs out sooner the higher you are. No DOM here.
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
export const dishes={
 dal:{name:'扁豆汤饭',tip:'米饭、扁豆汤和咖喱土豆，补充体力最多',ease:.95,stam:12,morale:5},
 noodle:{name:'热汤面',tip:'汤很烫，容易下咽，适合没有胃口的时候',ease:1.22,stam:9,morale:6},
 fried:{name:'番茄鸡蛋炒饭',tip:'味道重，大家都喜欢',ease:1.05,stam:10,morale:7},
 momo:{name:'牦牛肉饺子',tip:'皮厚肉多，凉了以后很难咬',ease:.88,stam:11,morale:9}
}
export const FULL=10
export function sit(kind,{alt=5300,cough=0,health=100}={}){
 const thin=clamp((alt-3500)/5000,0,1)
 return {kind,alt,cough,thin,health,left:FULL,eaten:0,appetite:100,breath:100,heat:1,chew:0,tea:2,sauce:2,choked:0,over:''}
}
export function tick(m,dt){
 if(m.over)return
 m.chew=Math.max(0,m.chew-dt);m.breath=Math.min(100,m.breath+dt*(m.chew?7:27-11*m.thin))
 m.heat=Math.max(0,m.heat-dt/(105-35*m.thin))
}
// One mouthful. Returns 'ok', 'fast' (short of breath), 'choke', 'busy' or 'no'.
export function bite(m,luck=.5){
 if(m.over)return 'no'
 if(m.chew>0)return 'busy'
 const d=dishes[m.kind],short=m.breath<46
 if(short&&luck<.35+m.cough*.15+(46-m.breath)*.012){m.choked++;m.breath=Math.max(0,m.breath-22);m.appetite-=11;m.chew=1.5;return finish(m)||'choke'}
 m.left--;m.eaten++;m.chew=1.15;m.breath-=30+13*m.thin
 m.appetite-=(5.4+5.8*m.thin+(short?5:0)+(1-m.heat)*5+m.cough*1.2+(m.health<60?2:0))/d.ease
 return finish(m)||(short?'fast':'ok')
}
function finish(m){
 if(m.left<=0)m.over='done';else if(m.appetite<=0){m.appetite=0;m.over='full'}
 return ''
}
export function tea(m){if(!m.tea||m.over||m.chew>0)return false;m.tea--;m.breath=Math.min(100,m.breath+24);m.appetite=Math.min(100,m.appetite+7);m.chew=1;return true}
export function sauce(m){if(!m.sauce||m.over)return false;m.sauce--;m.appetite=Math.min(100,m.appetite+13);if(m.cough>1)m.breath=Math.max(0,m.breath-18);return true}
export const share=m=>m.eaten/FULL

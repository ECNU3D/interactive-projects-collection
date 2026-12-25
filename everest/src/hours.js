// Clock to light. Sunrise at the top of Everest in mid May is close to 05:00
// Nepal time, about 45 minutes before the sun reaches the valley floor.
const mix=(a,b,t)=>a+(b-a)*t,step=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const track=[[0,-.55],[3,-.32],[4,-.17],[4.6,-.075],[5.1,0],[6,.14],[7.2,.30],[8.6,.46],[15.4,.46],[17,.25],[18,.075],[18.5,0],[19.1,-.09],[20,-.24],[24,-.55]]
export function elevationAt(hour){
 const h=((hour%24)+24)%24
 let i=1;while(track[i][0]<h)i++
 const [a,x]=track[i-1],[b,y]=track[i]
 return mix(x,y,(h-a)/(b-a))
}
export function daylightAt(s,t,len){
 const hour=s.clock!==undefined?s.clock/60:t==='night'&&s.dir>0?s.hour+s.d/len*2.4:10
 const elevation=elevationAt(hour)
 const sky=.024+.976*Math.pow(step(-.17,.2,elevation),1.5)
 const sun=step(-.012,.12,elevation)
 return {hour,elevation,sky,sun,stars:1-step(-.2,-.05,elevation),moon:.42*(1-step(-.14,-.03,elevation)),
  warm:sun*(1-step(.05,.30,elevation)),night:elevation<-.045,cloud:s.air?.cloud??.04,expose:1}
}

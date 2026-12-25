import {Vector3,Quaternion,MathUtils} from 'three'

import shaft from '../assets/pole-video.json' with {type:'json'}
import arms from '../assets/arms.json' with {type:'json'}
import handle from '../assets/handle.json' with {type:'json'}

export function armSample(i,phase,grade){
 const f=48*(phase-Math.floor(phase)),a=Math.floor(f),b=(a+1)%48
 const blend=(clip,k)=>MathUtils.lerp(clip[i][a][k],clip[i][b][k],f-a)
 return Array.from({length:7},(_,k)=>MathUtils.lerp(blend(arms[0],k),blend(arms[1],k),grade))
}
const up=new Vector3(0,1,0)
export function stroke(segment,t){
 const samples=shaft[segment],f=MathUtils.clamp(t,0,1)*(samples.length-1),k=Math.min(samples.length-2,Math.floor(f))
 return MathUtils.lerp(samples[k],samples[k+1],f-k)
}
const ease=t=>t*t*(3-2*t)
export const LENGTH=1.255

// The walking sections have regularly spaced longitudinal rows but stretched
// lateral spacing. Evaluate the two actual faces in the cell, including bends.
export function groundSampler(pos,width,start){
 const p=(r,i)=>3*(r*width+i)
 return (x,z)=>{
 const row=(-z-start)*4,r=Math.floor(row),f=row-r
 const at=(i,j)=>pos[p(r,i)+j]*(1-f)+pos[p(r+1,i)+j]*f
 let i=0
 while(i<width-2&&at(i+1,0)<x)i++
 const u=MathUtils.clamp((x-at(i,0))/(at(i+1,0)-at(i,0)),0,1)
 const a=p(r,i)+1,b=p(r,i+1)+1,c=p(r+1,i)+1,d=p(r+1,i+1)+1
 return f<u?pos[a]*(1-u)+pos[b]*(u-f)+pos[d]*f:pos[a]*(1-f)+pos[c]*(f-u)+pos[d]*u
 }
}

// Index and thumb keep the purchase while the other fingers relax in recovery.
// The little finger releases first. Re-close before contact, with independent
// time constants for the five Blender shapes, even at variable frame rates.
export function grip(hand,phase,drive,impact,clock,dt,side,effort=0){
 const w=hand.morphTargetInfluences
 if(!w)return
 const pulse=.5+.5*Math.sin(1.92*clock+side*.74)
 const idle=[.15,.085,.13,.26,.17]
 const open=[.39,.55,.84,.97,.68]
 const start=[.565,.525,.49,.445,.55],end=[.935,.968,.985,.998,.908]
 for(let i=0;i<5;i++){
   const t=MathUtils.clamp((phase-start[i])/(end[i]-start[i]),0,1)
   const rest=idle[i]*(.79+.29*pulse)*(1-.45*effort)
   const f=t*64,k=Math.min(63,Math.floor(f))
   const release=open[i]*MathUtils.lerp(handle[k][i],handle[k+1][i],f-k)*(1-.44*effort)*(1+.023*side*Math.sin(clock*1.72+i*.38))
   const target=Math.max(0,rest*(1-drive)+release*drive-impact*.35)
   const rate=target<w[i]?37+7*effort:24+2*i
   w[i]+=(target-w[i])*(dt>0?1-Math.exp(-dt*rate):1)
 }
}
export function polePair(sample){
 const feet=[0,1].map((_,i)=>({sign:i?-1:1,tip:null,planted:true}))
 let last=null,cycle=0,drive=0,support=0,climb=0
 return function pose(pair,base,yaw,dt,clock,aspect,wind,walked,stamina=100){
 const travel=last?base.distanceTo(last):0
 last=base.clone()
 cycle=walked==null?cycle+Math.min(travel,.25)/1.04:walked/1.04
 const grade=travel>1e-5?Math.abs((base.y-(feet[0].baseY??base.y))/travel):0
 feet[0].baseY=base.y
 climb+=(MathUtils.clamp((grade-.04)*3.9,0,1)-climb)*(1-Math.exp(-dt*3))
 support+=(MathUtils.clamp(.68*wind+grade*.69+(100-stamina)*.003,0,1)-support)*(1-Math.exp(-dt*4))
 drive+=((travel>.0001?1:0)-drive)*(1-Math.exp(-dt*12))
 const contacts=[]
 const axis=new Quaternion().setFromAxisAngle(up,yaw)
 const width=MathUtils.clamp(aspect*.221,.19,.395)
 const point=(x,z)=>new Vector3(x,0,z).applyQuaternion(axis).add(base)
 for(const [i,hand] of pair.entries()){
 const foot=feet[i],a=foot.sign
 const phase=(cycle+(1-i)*.5)%1
 const moving=travel>.0001
 // Place slightly wider on recovery, bring the basket back in before loading.
 const site=point(a*(width+.053+.024*support+.012*Math.sin(cycle*1.9+a)),-.62-.053*support+.016*Math.cos(3.3*cycle+a))
 site.y=sample(site.x,site.z)
 if(!foot.tip||foot.tip.distanceTo(site)>1.12){
   foot.tip=site.clone();foot.planted=true;foot.press=0
 }
 const stance=.54+.042*support
 const lift=phase>stance&&moving
 if(lift){
   if(foot.planted){foot.from=foot.tip.clone();foot.begin=Math.max(stance,phase-.028)}
   const u=MathUtils.clamp((phase-foot.begin)/(1-foot.begin),0,1)
   const arc=Math.sin(u*Math.PI)**1.35
   // The camera sees only part of recovery. Preserve its measured acceleration
   // up to 72%, then finish the remaining swing with zero terminal velocity.
   const lead=u<.72?.68*stroke(1,u/.72):1-.32*((1-u)/.28)**2
   foot.tip.lerpVectors(foot.from,site,.39*ease(u)+.61*lead)
   foot.tip.add(new Vector3(a*.076*arc,0,.053*arc).applyQuaternion(axis))
   foot.tip.y=sample(foot.tip.x,foot.tip.z)+(.089+.018*support+.39*armSample(i,phase,climb)[2])*arc
 }else if(!foot.planted){
   if(moving){foot.tip.copy(site);contacts.push(a);foot.press=1}
   else foot.tip.y=Math.max(sample(foot.tip.x,foot.tip.z),foot.tip.y-dt*.72)
 }
 foot.planted=!lift&&foot.tip.y<=sample(foot.tip.x,foot.tip.z)+.00001
 // Precede a plant with the wrist. Load the hand briefly, then pull through
 // while the shaft rotates about a fixed contact point.
 const m=armSample(i,phase+.024-.017*support,climb)
 const reach=m[0]*drive,swing=Math.sin(phase*2*Math.PI)*drive,rest=.009*Math.sin(clock*2+a)
 hand.userData.elbow=[-a*m[3]*drive,m[4]*drive*.56,-m[5]*drive*.9]
 grip(hand,phase,drive,foot.press,clock,dt,a,support)
 foot.press*=Math.exp(-dt*16)
 // A planted shaft carries weight first. The wrist follows the basket on
 // recovery, with a small damped response to the previous pole impact.
 foot.load=(foot.load??0)+((foot.planted?1:0)- (foot.load??0))*(1-Math.exp(-dt*19))
 const pressure=Math.min(1,phase/stance)
 const deflect=foot.press*(1+support)*.021-.23*drive*(stroke(0,pressure)-pressure)
 const wrist=point(a*(width-.031+.012*swing-.084*reach+.014*foot.load)-.57*m[1]*drive+wind*.006*Math.sin(11*clock+a),
                 -.552-(1.1-.18*support)*reach+.013*swing+rest+deflect)
 wrist.y=base.y+1.22-.031*swing+.68*m[2]*drive
 const dir=wrist.sub(foot.tip).normalize()
 hand.position.copy(foot.tip).addScaledVector(dir,LENGTH)
 hand.quaternion.setFromUnitVectors(up,dir).multiply(axis)
   .multiply(new Quaternion().setFromAxisAngle(up,a*(.219+.69*reach+.72*m[6]*drive-.052*swing+.083*(1-foot.load)+.031*foot.press)))
 }
 return contacts
}
}

// Every cinematic shot: state of the world, length, camera path. u seconds, v 0..1.
export const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),soft=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
// Aerials fly in survey metres [x east, z south, height above sea], through any number of points.
export const aerial=(path,aim,fov=46)=>({cam,distant,heading,origin,base,scene,trail,top,T,v})=>{
 const at=(list,k)=>{if(list.length===1)return list[0];const c=new T.CatmullRomCurve3(list.map(p=>new T.Vector3(...p)));return c.getPoint(k).toArray()}
 globalThis.low=[];const w=([x,z,y])=>new T.Vector3(x-origin[0],y+base,z-origin[1])
 const e=at(path,v),g=top([e[0],e[1]]);if(e[2]<g+60){low.push(Math.round(g-e[2]));e[2]=g+60}distant.position.copy(w(e));distant.up.set(0,1,0);distant.lookAt(w(at(aim,v)));distant.fov=cam.fov=fov;distant.updateProjectionMatrix();cam.updateProjectionMatrix()
 trail.visible=false;cam.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),heading).multiply(distant.quaternion)
}
// Near the trail: camera and target as [d, side, height above ground].
// The ground is read only at the two ends. Reading it on the way would make the camera ride over every bump.
export const crane=(from,to,aimA,aimB,fov=[50,50],ease=soft)=>({cam,distant,heading,at,s,v,q,T})=>{
 const k=ease(v),lerp=(a,b,k)=>a.clone().lerp(b,k)
 if(s.rail?.q!==q){const D0=s.d0??0,D1=s.d0===undefined?0:s.d0+(q.walk||0)*q.sec,P=(p,D)=>at(p[0]+D,p[1],p[2]);s.rail={q,cam:[P(from,D0),P(from,D1),P(to,D1)],aim:[P(aimA,D0),P(aimA,D1),P(aimB,D1)]}}
 // Along with the walkers at a constant pace, plus the slow move of the camera itself.
 const on=r=>lerp(r[0],r[1],v).add(r[2].clone().sub(r[1]).multiplyScalar(k))
 cam.position.copy(on(s.rail.cam));cam.lookAt(on(s.rail.aim))
 cam.fov=distant.fov=fov[0]+(fov[1]-fov[0])*k;cam.updateProjectionMatrix();distant.updateProjectionMatrix()
 distant.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),-heading).multiply(cam.quaternion);distant.position.y=cam.position.y
}
// Where four photographs were taken, found by film/horizon.py from their skylines:
// [x east, z south, height above sea, heading, pitch, roll, vertical field of view].
export const views={
 '019':[1523.1486, 17665.2970, 5572.8511, 1.5444, 0.1568, 0.0113, 53.5445],
 '058':[1590.7847, 17626.8335, 5778.0197, 1.6652, 0.1675, 0.0312, 24.0182],
 '036':[7592.8351, 19297.5338, 6368.9045, 1.5650, 0.2259, 0.0027, 66.6730],
 '049':[3935.2804, 1131.4394, 5196.6012, 2.7250, 0.0955, 0.0392, 15.9354]
}
// The same place, direction and lens as the photograph. pull: start with a wider lens and close in.
export const photo=(id,pull=1)=>({cam,distant,heading,origin,base,trail,T,v})=>{
 const [x,z,y,yaw,p,r,fov]=views[id],V=(...a)=>new T.Vector3(...a),f=V(Math.sin(yaw)*Math.cos(p),Math.sin(p),-Math.cos(yaw)*Math.cos(p)),r0=V(Math.cos(yaw),0,Math.sin(yaw)),u0=V(-Math.sin(yaw)*Math.sin(p),Math.cos(p),Math.cos(yaw)*Math.sin(p))
 const right=r0.clone().multiplyScalar(Math.cos(r)).addScaledVector(u0,Math.sin(r)),up=r0.clone().multiplyScalar(-Math.sin(r)).addScaledVector(u0,Math.cos(r))
 distant.position.set(x-origin[0],y+base,z-origin[1]);distant.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,f.negate()))
 distant.fov=cam.fov=fov*(pull+(1-pull)*soft(v));distant.updateProjectionMatrix();cam.updateProjectionMatrix();trail.visible=false
 cam.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),heading).multiply(distant.quaternion)
}
// Sun by compass bearing and height, degrees.
export const sunAt=(az,el)=>{az*=Math.PI/180;el*=Math.PI/180;return [Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)]}
const E=[11146,18418,8600],fine={party:0,crew:[],air:{wind:.05,cloud:.1}}
const S=(i,d,o={})=>({side:'S',i,d,...fine,clock:600,...o}),N=(i,d,o={})=>({side:'N',i,d,...fine,clock:600,...o})
const team={party:4,crew:['mingma','pasang','yangjin','nima']}
export const shots={
 title:{sec:12,s:S(7,20,{clock:330}),film:aerial([[12600,20200,9000],[11700,19700,9080],[10600,19300,9160]],[[11146,18418,8500],[11146,18418,8720]],44)},
 north:{sec:8,s:N(2,10),film:aerial([[12600,9500,7000],[12100,12300,7350]],[[11300,18418,7900]],46)},
 khumbu:{sec:9,s:S(3,10),film:aerial([[2400,15600,6500],[3900,16300,6700],[5600,16900,7050]],[[9500,18600,7300]],52)},
 cwm:{sec:8,s:S(3,10),film:aerial([[6200,17000,7300],[8000,17800,7500]],[[11200,19700,7900],[11400,19000,8300]],50)},
 lhotse:{sec:7,s:S(3,10),film:aerial([[8300,18300,8300],[9600,18000,8700]],[[11500,20600,7900],E],46)},
 rongbuk:{sec:8,s:N(1,10),film:aerial([[10300,6200,6500],[11200,8600,6750]],[[11200,18418,7800]],50)},
 ridgeN:{sec:7,s:N(4,10),film:aerial([[12200,15800,8200],[11900,17000,8700]],[[11146,18418,8600]],44)},
 crown:{sec:12,s:S(7,20,{clock:345}),film:aerial([[10350,18050,8900],[10900,17500,8980],[11800,17700,9040],[12150,18450,9000]],[E],48)},
 dusk:{sec:13.8,s:S(3,10,{clock:1080}),film:aerial([[7600,19800,8300],[6300,19400,8450],[4900,18900,8700]],[[11146,18418,8300]],42)},
 starry:{sec:6,s:S(3,10,{clock:1400,air:{wind:.05,cloud:0}}),film:aerial([[6500,17200,7300],[7300,17500,7450]],[[11146,18418,8500]],50)},
 camp1:{sec:9,s:S(0,2,{camp:true,...team,clock:560}),film:crane([-7,-9,9],[3,-5,2.4],[16,3,.5],[20,2,2.5],[62,56])},
 camp2:{sec:7,s:S(0,10,{camp:true,...team,clock:1085}),film:crane([1,6,1.9],[2,3.5,2.3],[14,-2,1.4],[15,-3,1.8],[54,50])},
 camp3:{sec:6,s:N(0,6,{camp:true,...team,clock:620}),film:crane([-4,5,3],[2,4,1.8],[18,-3,2.5],[20,-2,4],[58,56])},
 walk1:{sec:8,walk:.9,warmwalk:1,s:S(2,24,{...team,d0:24}),film:crane([9,3.6,1.1],[8.6,3.4,1.5],[4.5,0,1.1],[4.8,0,1.2],[44,40])},
 walk2:{sec:7,walk:.9,warmwalk:1,s:S(4,30,{...team,d0:30,air:{wind:.35,cloud:.2}}),film:crane([-4,-1.5,2.6],[-3.4,-1.2,2.3],[6,0,1],[7,0,1.2],[46,44])},
 ice1:{sec:8,s:S(1,14,{...team}),film:crane([14,1,3.5],[17,2,9.5],[27,-1,2.4],[33,0,3.2],[60,54])},
 wall1:{sec:7,walk:.4,warmwalk:1,s:S(3,24,{...team,d0:24}),film:crane([-3.5,-1.4,2.4],[-2.6,-1.7,2.8],[8,.4,.9],[10,.4,1.6],[56,52])},
 night1:{sec:9,walk:.6,warmwalk:1,s:S(5,18,{...team,d0:18,clock:1400,push:true}),film:crane([-4.5,-1.2,2.8],[-3.2,-1,2.3],[7,0,1],[8,0,1.3],[50,46])},
 night2:{sec:7,walk:.6,warmwalk:1,s:N(5,22,{...team,d0:22,clock:120,push:true}),film:crane([12,2.6,1.3],[11.4,2.2,1.5],[4,0,1.2],[4.4,0,1.3],[46,42])},
 dawn1:{sec:9,walk:.5,warmwalk:1,s:S(6,38,{...team,d0:38,clock:318,push:true}),film:crane([-5,-2,3],[-4,-2.4,3.6],[8,1,1],[9,1,1.6],[58,56])},
 top1:{sec:10,s:S(7,83,{...team,clock:330,push:true}),film:crane([73,-3,6],[77.5,-2.2,4.2],[85,.6,1.2],[86,.6,1.5],[54,48])},
 top2:{sec:9,s:N(8,74,{...team,clock:640,push:true}),film:crane([65,2,5],[68.5,1.6,4],[77,0,1],[78.5,0,1.4],[54,48])},
 second:{sec:7,s:N(6,30,{...team,clock:372,push:true}),film:crane([27,2.4,2],[30.5,1.8,2.4],[44,0,4],[45,0,6],[56,52])},
 // Comparison with photographs
 m019:{sec:7,s:S(3,10,{clock:345,air:{wind:.03,cloud:0}}),near:[1500,17600],sun:sunAt(83.5,7.6),film:photo('019')},
 m058:{sec:36,s:S(3,10,{air:{wind:.03,cloud:0}}),near:[1500,17600],sun:sunAt(215,38),film:photo('058')},
 m036:{sec:19,s:S(3,10,{air:{wind:.03,cloud:0}}),near:[7600,19000],sun:sunAt(120,55),film:photo('036')},
 m049:{sec:17,s:N(1,10,{air:{wind:.03,cloud:0}}),near:[5500,5000],sun:sunAt(265,45),film:photo('049')},
 // Places of the route next to photographs of the same kind of place
 r_ladder:{sec:7,walk:.35,warmwalk:1,s:S(1,33,{...team,d0:33}),film:crane([36.2,3.1,1.9],[36.6,2.7,1.7],[41.2,.1,.4],[41.6,.1,.5],[56,50])},
 r_ladder2:{sec:7,s:S(1,36,{...team}),film:crane([33.5,-1.7,2.6],[34.3,-1.5,2.3],[41,.1,-.6],[41.4,.1,-.4],[56,50])},
 r_tents:{sec:8,s:N(0,4,{camp:true,...team,clock:660}),film:crane([-6,10,6.5],[-4,10,6],[12,-2,.5],[13,-3,.5],[46,42])},
 r_ridge:{sec:8,s:S(7,24,{...team,clock:420,push:true}),film:crane([20,2.2,3.2],[23,1.8,3.4],[48,0,6],[50,0,7.5],[50,46])},
 r_ridge2:{sec:7,s:S(7,30,{...team,clock:420,push:true}),film:crane([22,5,2.5],[25,4.6,3],[46,0,3],[48,0,4],[54,50])},
 r_ice:{sec:7,s:S(1,30,{...team}),film:crane([10,-4,10],[13,-4,9.5],[34,2,1],[36,2,1],[54,50])},
 r_above:{sec:8,s:S(3,10),near:[10500,17500],film:aerial([[10800,24500,17500],[10800,22500,18800]],[[10800,17800,7000]],44)}
}

// Directed starting positions for illustrative rallies. Every pass, catch, point,
// overtime result and replay below is resolved by the shipped match simulation.
export function setup(m,scene) {
  const markers={
    gold:[[-3.4,-14],[3,-12.5],[11,-24],[-11,-24]],
    need:[[-1,-9.4],[5,-12],[-10,-24],[10,-23]],
    link:[[-3.1,-13],[3,-11.5],[-5,-17],[5,-19]],
    run:[[-3,-15],[3,-14],[10,-24],[-12,-25]],
    press:[[-2,-7.2],[3,-9.3],[-2,-11.4],[5,-13]],
    tie:[[-1.4,-4.6],[1.4,-4.6],[-3,-20],[3,-20]],
  }[scene];
  if(markers)m.players.forEach((p,i)=>Object.assign(p,{x:markers[i][0],z:markers[i][1],yaw:i<2?0:Math.PI}));
  if(['gold','need','link','run','press'].includes(scene))m.star.owner=scene==='press'?2:0;
  if(scene==='gold') {
    m.time=59.3; m.remaining=.7;
    // Both teams start a tied last possession, with the captain transformed.
    Object.assign(m.players[0],{energy:0,super:true,superTime:11});
  }
  if(scene==='tie'){m.time=57.4;m.remaining=2.6}
}
export function control(m,scene,t) {
  const p=m.players[m.controlled],aim=(x,z,s=1)=>{
    const v=x-p.x,w=z-p.z,d=Math.max(.1,Math.hypot(v,w));
    return {x:s*v/d,z:s*w/d};
  };
  if(scene==='need')return aim(0,-2,.75);
  if(scene==='link')return {...aim(-2,-4,.63),pass:t===25};
  if(scene==='run')return {...aim(-2,-4,.46),pass:t===60};
  if(scene==='press')return {...aim(m.star.x,m.star.z),dash:t===9||t===88,attack:t%18===9};
  if(scene==='gold')return {...aim(-1,-3,.56),pass:t===32};
  if(scene==='start'||scene==='tie'){
    if(m.star.owner===0)return {...aim(0,-2),dash:t===69};
    return {...aim(m.star.x,m.star.z),dash:t===15||t===78,jump:t===49,attack:t%17===5};
  }
  return {};
}
export function spec(shot) {
  let mode=['link','need','run'].includes(shot)?'relay':shot==='press'?'classic':'rush';
  let tactic=['gold','link'].includes(shot)?'relay':shot==='run'?'press':'balance';
  return {mode,level:shot==='gold'?'hard':shot==='tie'?'normal':'easy',tactic,stage:shot==='gold'?2:0};
}


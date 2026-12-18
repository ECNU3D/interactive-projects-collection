// Keep the last few seconds leading into each point. These are lightweight
// world-space poses. No pixels, audio buffers, inputs or live objects are saved.
export function highlights(){
  let history=[],current=null,cursor=0;
  const goals=[];
  function capture(m,scorer){
    const scored=scorer!==undefined;
    if(!scored&&history.length&&m.time-history.at(-1).time<1/30-.00001)return;
    const frame={time:m.time,star:{...m.star},claw:{...m.claw},score:[...m.score],
      controlled:m.controlled,rival:m.rival,mode:m.mode,tactic:m.tactic,rivalTactic:m.rivalTactic,
      versus:m.versus,relayReady:m.relayReady,remaining:m.remaining,overtime:m.overtime,
      players:m.players.map(p=>({...p}))};
    history.push(frame);
    while(history[0].time<m.time-4.5)history.shift();
    if(scored){
      goals.push({scorer,score:frame.score,time:m.time,frames:history});
      history=[];
    }
  }
  function play(index){
    current=goals[index];cursor=0;
    return current;
  }
  function advance(dt){
    const {frames,time,scorer}=current;
    const duration=time-frames[0].time;
    cursor+=dt*.78;
    const at=frames[0].time+cursor;
    let idx=1;
    while(idx<frames.length-1&&frames[idx].time<at)idx++;
    let frame=frames.at(-1);
    if(at<time){
      const a=frames[idx-1],b=frames[idx];
      const f=(at-a.time)/(b.time-a.time);
      const blend=(p,q)=>{
        const obj={...p};
        for(const k of ['x','y','z'])if(Number.isFinite(p[k])&&Number.isFinite(q[k]))obj[k]+=f*(q[k]-p[k]);
        if(p.yaw!==undefined){
          const d=q.yaw-p.yaw;
          obj.yaw+=f*Math.atan2(Math.sin(d),Math.cos(d));
        }
        return obj;
      };
      frame={...a,time:at,star:blend(a.star,b.star),claw:blend(a.claw,b.claw),
        players:a.players.map((p,i)=>blend(p,b.players[i]))};
    }
    return {frame,scorer,progress:Math.min(1,cursor/(duration+.76)),done:cursor>=duration+.76};
  }
  return {capture,goals,play,advance};
}

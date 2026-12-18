import {createMatch} from '../../src/match.js';
import {setup,spec,control} from './director.mjs';
for(const scene of ['gold','need','link','run','press','start','tie']){
  let events=[];
  let m=createMatch((type,id)=>{if(!['jump','swing','attack','step'].includes(type))events.push(type+'-'+id+'@'+m.time.toFixed(2))},spec(scene));
  setup(m,scene);
  for(let i=0;i<130&&m.winner<0;i++){
    if(i===6&&scene==='run')m.tactic='relay';
    if(i===6&&scene==='press')m.tactic='press';
    m.step(1/30,control(m,scene,i));
    if(m.score.some(Boolean))break;
  }
  console.log(scene,events.join(' '));
}

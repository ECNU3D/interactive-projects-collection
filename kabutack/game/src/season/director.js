import {cast,robotId} from './story.js';
const $=id=>document.getElementById(id);
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const isSpecial=id=>['B03','DK','TJ','EARTH'].includes(id);
export const figure=key=>`<span data-rig="${key}" role="img" aria-label="${cast[robotId(key)]}"></span>`;

// Logical actions belong to the character, not a draw position. Two copies
// (a relay badge and the runner) share the event but have independent rigs.
export function director(stage,sound,onSuper){
  const forms=new Map(),actions=new Map(),lineup=[];
  const dock=$('crew'),show=$('closeUp'),morph=$('stMorph');
  let lead,entry,controlled,hero=null,clock=0,playTime=0,film=null,drag=null;
  function act(key,motion,duration=.62){
    const id=key?robotId(key):lead;
    const f=forms.get(id);
    // If the player acts during a short entrance, take control immediately.
    if(f&&f.progress<1)f.progress=1;
    actions.set(id,{motion,duration,start:playTime});
  }
  function robot(key,x,y,h,flip=false,motion='idle'){
    const id=robotId(key);
    lineup.push({id,super:key!==id,x,y,h,flip,motion});
  }
  function reset(story){
    if(film)finish(false);
    lead=robotId(story.lead);entry=story;clock=playTime=0;hero=null;
    lineup.length=0;forms.clear();actions.clear();
    stage.warm(story.lead);stage.warm(story.partner);
    dock.hidden=true;dock.innerHTML=figure(story.lead)+'<b>'+cast[lead]+'</b>';
    morph.disabled=true;
    $('morphLabel').textContent='变身';
  }
  function form(id,requested,dt){
    let f=forms.get(id);
    if(!f){
      f={target:requested,request:requested,progress:requested?0:1};
      forms.set(id,f);
    }else if(f.request!==requested){
      f.request=requested;
      if(f.target!==requested){f.target=requested;f.progress=0}
    }
    // Let the jump that reached the next clock gate land before folding.
    const a=actions.get(id);
    if(f.progress<1&&!(f.progress===0&&a?.motion==='jump'&&playTime-a.start<a.duration)){
      f.progress=Math.min(1,f.progress+dt/(entry.no===1?1.02:1.85));
    }
    return f;
  }
  function pose(id,f,base,won){
    const a=actions.get(id);
    let motion=base,phase;
    if(a&&playTime-a.start<a.duration){
      motion=a.motion;phase=(playTime-a.start)/a.duration;
    }else if(won){
      motion='cheer';phase=Math.min(1,won/.9);
    }
    const moving=f.progress<1&&f.progress>0;
    const state={motion,phase,super:f.progress<.5?!f.target:f.target};
    if(moving)state.transform=f.target?f.progress:1-f.progress;
    const zoom=moving?ease(f.progress*6)*ease((1-f.progress)*6):0;
    return {state,zoom};
  }
  function play(dt,won){
    playTime+=dt;
    const outside=!lineup.length;
    if(dock.hidden!==!outside)dock.hidden=!outside;
    const items=outside?[{id:lead,super:entry.lead!==lead,motion:'idle'}]:lineup;
    const seen=new Map();
    for(const item of items){
      if(!seen.has(item.id))seen.set(item.id,form(item.id,item.super,dt));
      Object.assign(item,pose(item.id,seen.get(item.id),item.motion,won));
    }
    if(outside){
      stage.slots(dock,dt,()=>({...items[0],yaw:.28+.13*Math.sin(playTime*1.9)}));
    }else stage.board($('seriesBoard'),items,dt);
    const team=[...seen.keys()];
    const partner=robotId(entry.partner);
    hero=seen.has(controlled)?controlled:seen.has(lead)?lead:seen.has(partner)?partner:team[0];
    const meta=stage.meta(hero),f=forms.get(hero);
    const label=!meta?.transforms?(hero==='REF'?'换装':'绝招'):f.target?'还原':isSpecial(hero)?'变形':'变身';
    if($('morphLabel').textContent!==label)$('morphLabel').textContent=label;
    const caption=cast[hero]+' · '+label+' (F)';
    if(morph.title!==caption){morph.title=caption;morph.setAttribute('aria-label',caption)}
    const disabled=!meta||!!won;
    if(morph.disabled!==disabled)morph.disabled=disabled;
  }
  function preview(host,kind,dt){
    if(!host)return;
    clock+=dt;
    stage.slots(host,dt,(id,i,key)=>{
      const map=kind==='map',end=kind==='end',win=kind==='win';
      const right=map?i===0:end?i<5:true;
      const yaw=(right?1:-1)*(map?.3:.14)+.13*Math.sin(clock*1.7+i);
      const phase=(clock*(map?.65:.78)+(end?i*.16:0))%(map?4.6:2.7);
      let motion='idle';
      if(map)motion=i?'wave':'idle';
      if(end||win)motion=i%2?'clap':'cheer';
      if(kind==='hint'||kind==='moreHint')motion='point';
      if(kind==='cast'&&Math.floor(clock*.82)%20===i)motion='wave';
      return {yaw,state:{motion,phase:Math.min(1,phase),super:win?(forms.get(id)?.target??(id!==key)):id!==key}};
    });
  }
  function start(galleryId=null){
    if(film||(!galleryId&&morph.disabled))return;
    const id=galleryId||hero,meta=stage.meta(id);
    if(!meta)return;
    const reverse=!galleryId&&meta.transforms&&forms.get(id).target;
    const label=reverse?'形态还原':!meta.transforms?(id==='REF'?'裁判换装':'绝招展示'):
      isSpecial(id)?'机体变形':'超级变身';
    const duration=galleryId?8:4.4;
    film={id,reverse,age:0,duration,turn:0,gallery:!!galleryId,impact:false};
    $('formTitle').textContent=label;$('formName').textContent=cast[id];
    $('modelStage').innerHTML=figure(id);
    show.hidden=false;show.showModal();
    $('skipForm').textContent=galleryId?'返回图鉴':'跳过';
    $('skipForm').focus({preventScroll:true});
    if(!reverse&&(id==='B01'||id==='B02'))sound.transform(id,duration);
    else sound.play('dash');
    movie(0);
  }
  function finish(apply=true){
    if(!film)return;
    const {id,reverse,gallery}=film;
    film=drag=null;show.close();show.hidden=true;
    sound.endTransform();
    if(apply&&!gallery&&stage.meta(id).transforms){
      const f=forms.get(id);f.target=!reverse;f.progress=1;
      if(!reverse&&!isSpecial(id))onSuper();
    }
  }
  function movie(dt){
    const f=film;
    f.age+=dt;
    const u=Math.min(1,f.age/f.duration),p=Math.min(1,u/.91);
    const swing=Math.sin(Math.PI*p);
    const yaw=f.turn+.16+.5*Math.sin(2*Math.PI*p)*swing;
    const transform=f.reverse?1-p:p;
    stage.slots($('modelStage'),dt,()=>({
      yaw,state:{transform,super:transform>.52},
      zoom:ease(p*8)*ease((1-p)*6)
    }));
    $('formProgress').style.transform='scaleX('+u+')';
    if(p>=.92&&!f.impact){sound.play('lamp');f.impact=true}
    return u>=1;
  }
  show.onpointerdown=e=>{
    if(e.target.closest('button'))return;
    drag={x:e.clientX,turn:film.turn};show.setPointerCapture(e.pointerId);
  };
  show.onpointermove=e=>{
    if(drag&&film)film.turn=drag.turn+(e.clientX-drag.x)*6/Math.min(innerWidth,innerHeight);
  };
  show.onpointerup=show.onpointercancel=()=>drag=null;
  return {act,robot,reset,play,preview,start,movie,finish,get film(){return film},
    control(key){controlled=robotId(key)},
    equip(kind,x,y,travel=0){lineup[lineup.length-1].prop={kind,x,y,travel}},
    begin(){lineup.length=0;controlled=null},leave(){finish(false);stage.leave()}};
}

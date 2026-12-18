import * as T from 'three';
import {clamp,TAU,PI,group,star,glow,random} from './art.js';
import {levels,trace,solution} from './optics.js';
import {lightBoard,rigTable,podium} from './lightboard.js';
import {rooftop} from './rooftop.js';

const $=id=>document.getElementById(id);
const rotatable=c=>c.type==='mirror'||c.type==='split';
const instructions=[
  '天台停电了！点击蓝色反光镜，把光引到星灯里。',
  '紫色分光镜能让光同时直行和转弯。两盏灯要一起亮！',
  '光束交叉不会互相阻挡。想办法同时点亮三盏星灯！'
];
const icons={
  back:'<path d="m11 5-7 7 7 7M5 12h15"/>',
  undo:'<path d="M8 4 3 9l5 5M4 9h10a6 6 0 0 1 0 12H9"/>',
  reset:'<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
  hint:'<path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4M12 17v-6m-2-2 2 2 2-2"/>',
  help:'<path d="M7 8a5 5 0 1 1 8.2 3.84C13 13.6 12 13.6 12 16m0 4h.01"/>',
  next:'<path d="m13 5 7 7-7 7M19 12H4"/>'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6">'+icons[k]+'</svg>';
const starIcon='<svg aria-hidden="true"><use href="#star"/></svg>';
const mark=i=>String(i+1).padStart(2,'0');
const markup=`
  <div id="opticTargets"></div>
  <nav id="opticNav">
    <button id="opticBack" title="返回商店街 Esc" aria-label="返回商店街">${icon('back')}<span>商店街</span></button>
    <button id="opticSound" aria-label="切换声音 M" title="切换声音 M"><svg><use href="#vol"/></svg></button>
    <button id="opticHelp" title="玩法说明 / 重置游戏" aria-label="玩法说明与游戏选项">${icon('help')}</button>
  </nav>
  <div class="opticTitle">
    <div id="opticStages"></div>
    <h1 id="opticName"></h1>
  </div>
  <div id="opticNumbers">
    <span>${starIcon}<b id="opticLit"></b><small id="opticGoal"></small></span>
    <span><b id="opticSteps"></b>步</span>
  </div>
  <div id="opticBottom">
    <div class="opticTalk">
      <img id="opticPortrait" alt=""><div><strong id="opticSpeaker"></strong><div id="opticLine" role="status"></div></div>
    </div>
    <div class="opticActions">
      <button id="opticUndo" title="撤销 Z">${icon('undo')}撤销</button>
      <button id="opticReset" title="重置本关 R">${icon('reset')}重置本关</button>
      <button id="opticHint" title="获得下一步提示 H">${icon('hint')}提示</button>
    </div>
  </div>
  <div id="opticOverlay" hidden>
    <div id="opticCard" role="dialog" aria-modal="true" aria-labelledby="opticHeading">
      <div class="opticMedal">${starIcon}</div><p id="opticLabel"></p>
      <h2 id="opticHeading"></h2><div id="opticDetails"></div>
      <button class="pill gold" id="opticContinue"></button>
      <div class="opticLinks"><button id="opticReplay">再试一次</button><button id="opticReturn">返回商店街</button></div>
      <button id="opticResetGame" class="resetGame" aria-haspopup="dialog" hidden><svg aria-hidden="true"><use href="#restart"/></svg>重置整个游戏</button>
    </div>
  </div>`;

function celebrate(scene){
  const rand=random(512),g=group(scene),prize=star(g,1);
  prize.rotation.x=-1.05;glow(g,0,0,0,4.95);
  const confetti=new T.InstancedMesh(new T.BoxGeometry(.056,.143,.018),new T.MeshBasicMaterial(),100);
  confetti.frustumCulled=false;scene.add(confetti);
  const dummy=new T.Object3D();
  const pts=Array.from({length:100},(_,i)=>{
    confetti.setColorAt(i,new T.Color([0xffdc17,0xff6777,0x68fffc,0xc5a0ff,0xffffff][i%5]));
    return {x:rand()*7-3.5,y:rand()*4+4,z:rand()*4-2,v:rand()*2+2,spin:rand()*8+2};
  });
  return (t,final,reduced)=>{
    confetti.visible=t>0&&!reduced;
    g.visible=t>0&&final;
    if(t<=0)return;
    g.position.set(0,1.23,0);
    g.scale.setScalar(Math.min(t*2.5,1)*(.86+.07*Math.sin(t*6)));
    prize.rotation.z=.23*Math.sin(t*4);
    if(!confetti.visible)return;
    pts.forEach((v,i)=>{
      dummy.position.set(v.x+Math.sin(t*3+i)*.51,1.3,((t*v.v-v.y+4)%9+9)%9-4.5);
      dummy.rotation.set(t*v.spin,i*45+t*5,t*3.8);
      dummy.updateMatrix();confetti.setMatrixAt(i,dummy.matrix);
    });
    confetti.instanceMatrix.needsUpdate=true;
  };
}

export function createPuzzle({renderer,world,actors,sound,save,persist,onLeave,onMute,onResetGame,reduced}){
  const layer=document.createElement('div');layer.id='optics';layer.hidden=true;layer.innerHTML=markup;
  document.body.append(layer);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-7,7,4,-4,.05,130);
  scene.environment=world.environment;scene.environmentIntensity=.85;
  const sun=new T.DirectionalLight(0xffecd2,2.18);sun.position.set(-5,9,5);
  scene.add(sun,new T.HemisphereLight(0xfff8ff,0xb19adf,1.6));
  const skyline=rooftop(scene);
  rigTable(scene);
  const stands=[podium(scene,0),podium(scene,1)];
  const finale=celebrate(scene);
  const avatars=actors.slice(0,2),boards=[],spots=[];
  let data;
  const zoomPoint=new T.Vector3();
  let level,index=0,bits=0,history=[],board,lit,goal=0,mirrors=[],focus=-1,hint=-1;
  let time=0,winAt=-1,feedbackAt=-10,dialog='',active=false,hints=0,buttons=[],tapAt=-2,mouseFocus=-1;
  let wonFirst=false,perfect=false,portraitView=0;
  const count=()=>data.best.filter(x=>x>0).length;
  const unlocked=i=>i===0||data.best[i-1]>0;
  function updateSound(){$('opticSound').firstElementChild.firstElementChild.setAttribute('href',save.mute?'#off':'#vol')}
  function tell(line,speaker=0){
    const portrait='assets/'+(speaker?'B02':'B01')+'.png';
    const speakerName=speaker?'金龟次郎':'卡布达';
    if($('opticSpeaker').textContent!==speakerName){
      $('opticPortrait').src=globalThis.peaceFiles?.[portrait]||portrait;
      $('opticSpeaker').textContent=speakerName;
      $('opticSpeaker').className=speaker?'green':'';
    }
    $('opticLine').textContent=line;
  }
  function learn(){
    const n=history.length;
    const text=lit.solved?'所有星灯都亮了！':instructions[index];
    tell(text,index===1?1:0);
    $('opticSteps').textContent=n;
  }
  function saveRun(){
    data.stage=index;
    data.runs[index]=history.slice();
    data.hints[index]=hints;
    persist();
  }
  function size(){
    const aspect=innerWidth/innerHeight;
    const portrait=aspect<1.12;
    const height=Math.max(8.25/aspect,innerHeight<=510?8.63:7.48);
    camera.top=height*.5;camera.bottom=-height*.5;camera.right=height*aspect*.5;camera.left=-camera.right;
    const center=portrait?.19:.13;
    camera.position.set(0,14,8+center);camera.lookAt(0,0,center);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    const thin=camera.right<5.85;
    const side=height>9.9;
    portraitView=clamp((height-9.9)/3.4);
    for(const i of [0,1]){
      const s=i?1:-1;
      spots[i]=thin?{x:s*2.55,z:-3.69,scale:.79}:{x:s*4.94,z:.25,scale:1};
      stands[i].g.visible=!thin||side;
    }
    buttons.forEach(({button,id})=>{
      const c=level.cells[id];
      zoomPoint.set(c.x-3,.28,c.y-2).project(camera);
      button.style.left=(zoomPoint.x+1)*50+'%';button.style.top=(1-zoomPoint.y)*50+'%';
      button.style.width=innerHeight/height*.99+'px';
      button.style.height=innerHeight/height*.866+'px';
    });
  }
  function updateTabs(){
    $('opticStages').replaceChildren();
    for(let i=0;i<levels.length;i++){
      const tab=document.createElement('button');
      tab.textContent=mark(i);tab.disabled=!unlocked(i);
      tab.setAttribute('aria-label','第'+(i+1)+'关 '+levels[i].name);
      tab.title=levels[i].name+(data.best[i]?' · 最佳 '+data.best[i]+' 步':tab.disabled?' · 尚未解锁':'');
      tab.classList.toggle('current',i===index);tab.classList.toggle('done',!!data.best[i]);
      if(i===index)tab.setAttribute('aria-current','step');
      tab.onclick=()=>{if(i!==index&&!dialog&&!lit.solved){sound.play('click');load(i)}};
      $('opticStages').append(tab);
    }
  }
  function showOverlay(visible){
    const overlay=$('opticOverlay');
    for(const child of layer.children)if(child!==overlay)child.inert=visible;
    overlay.hidden=!visible;
  }
  function load(i,fresh=false){
    index=i;level=levels[i];
    focus=hint=mouseFocus=-1;winAt=-1;hints=fresh?0:data.hints[index];tapAt=-2;feedbackAt=-10;dialog='';
    showOverlay(false);
    $('opticName').textContent=level.name;
    mirrors=level.cells.flatMap((c,id)=>rotatable(c)?[id]:[]);
    goal=level.cells.filter(c=>c.type==='star').length;
    history=fresh?[]:(data.runs[i]||[]).filter(id=>mirrors.includes(id));
    bits=history.reduce((mask,id)=>mask^(1<<id),0);
    if(trace(level,bits).solved){bits=0;history=[]}
    if(board)board.root.visible=false;
    board=boards[index]??(boards[index]=lightBoard(scene,level));
    board.root.visible=true;
    $('opticTargets').replaceChildren();
    buttons=mirrors.map(id=>{
      const button=document.createElement('button');
      button.dataset.cell=id;button.className='opticMirror';
      button.onpointerenter=e=>{if(e.pointerType==='mouse')mouseFocus=id};
      button.onpointerleave=()=>{if(mouseFocus===id)mouseFocus=-1};
      button.onfocus=()=>{if(button.matches(':focus-visible'))focus=id};
      button.onclick=()=>rotate(id);
      $('opticTargets').append(button);return {button,id};
    });
    updateTabs();size();sync(true);saveRun();
  }
  function sync(initial=false){
    const before=lit;
    lit=trace(level,bits);board.set(bits,lit,initial);
    $('opticLit').textContent=lit.lit.length;
    $('opticGoal').textContent='/ '+goal;
    $('opticUndo').disabled=$('opticReset').disabled=!history.length||lit.solved;
    $('opticHint').disabled=lit.solved;
    for(const {button,id} of buttons){
      const c=level.cells[id],slash=c.slash!==!!(bits&(1<<id));
      const name=c.type==='mirror'?'反光镜':'分光镜';
      button.setAttribute('aria-label',(c.y+1)+' 行 '+(c.x+1)+' 列，'+name+(slash?'，右上倾斜':'，左上倾斜'));
      button.disabled=lit.solved;
      button.classList.toggle('lit',lit.rays.some(r=>r.tx===c.x&&r.ty===c.y));
      button.classList.remove('suggested');
    }
    learn();
    if(initial)return;
    if(lit.solved){
      winAt=time;focus=mouseFocus=-1;
      const wasSolved=!!data.best[index];
      perfect=solution(level).length===history.length;
      data.best[index]=Math.min(data.best[index]||Infinity,history.length);
      data.stage=Math.min(index+1,levels.length-1);
      data.runs[index]=[];data.hints[index]=0;
      wonFirst=!wasSolved&&count()===levels.length;
      updateTabs();persist();sound.play('puzzleWin');
    }else{
      if(lit.lit.some(id=>!before.lit.includes(id)))sound.play('lamp');
      saveRun();
    }
  }
  function rotate(id){
    if(dialog||lit.solved||!mirrors.includes(id))return;
    focus=id;hint=-1;tapAt=time;feedbackAt=-10;
    bits^=1<<id;history.push(id);
    sound.play('mirror');sync();
  }
  function undo(){
    if(dialog||!history.length||lit.solved)return;
    hint=mouseFocus=-1;focus=history.pop();bits^=1<<focus;
    sound.play('mirror');sync();
  }
  function reset(){
    if(dialog||lit.solved||!history.length)return;
    focus=hint=mouseFocus=-1;bits=0;history=[];hints=0;sound.play('click');sync();
  }
  function clue(){
    if(dialog||lit.solved)return;
    hint=solution(level,bits)[0];
    focus=hint;hints++;feedbackAt=time;saveRun();
    layer.focus({preventScroll:true});
    for(const {button,id} of buttons)button.classList.toggle('suggested',hint===id);
    const c=level.cells[hint];
    tell('转动第'+(c.y+1)+'行第'+(c.x+1)+'列的'+(c.type==='split'?'分光镜':'反光镜')+'。',1);
    sound.play('hint');
  }
  function choose(dir){
    if(lit.solved)return;
    if(focus<0){focus=mirrors[0];return}
    const c=level.cells[focus],dx=dir[0],dy=dir[1];
    // Prefer the closest disc along the requested direction, then wrap.
    let best=Infinity,id=focus;
    for(const j of mirrors){
      if(focus===j)continue;
      const n=level.cells[j],x=n.x-c.x,y=n.y-c.y;
      const forward=dx*x+dy*y,across=Math.abs(x*dy-y*dx);
      const d=forward>0?forward+across*1.67:forward<0?20+forward+across*1.67:35+across;
      if(d<best){id=j;best=d}
    }
    focus=id;
  }
  function popup(mode){
    dialog=mode;
    const help=mode==='help',last=index===levels.length-1;
    showOverlay(true);
    $('opticLabel').textContent=help?'天台观测站 · 玩法':last?'星光解谜 · 全部通关':'第 '+mark(index)+' 关 · '+level.name;
    $('opticHeading').textContent=help?'点亮所有星灯':last?(wonFirst?'获得天台和平星！':'三星共鸣！'):'星灯点亮了！';
    $('opticDetails').innerHTML=help?
      '<p>金色光束从发射器出发。点击蓝色反光镜改变方向，紫色分光镜能同时透光和反射。</p><p>交叉的光束会直行。带叉的石块会挡光，星灯会吸收光。所有星灯必须同时点亮。</p><p class="opticKeys">方向键选镜，空格或 E 旋转。Z 撤销，R 重置，H 提示，Esc 返回。</p>':
      '<p class="opticRecord">'+history.length+' 步　·　最佳 '+data.best[index]+' 步　·　提示 '+hints+' 次</p><p>'+(perfect?'已用最少步数完成！':'最少只需 '+solution(level).length+' 步。')+(last?' 商店街的天台重新亮起来了。':'')+'</p>';
    $('opticContinue').innerHTML=help?'继续解谜':last?'返回商店街':'下一关 '+icon('next');
    $('opticResetGame').hidden=!help;
    $('opticReplay').hidden=help;$('opticReturn').hidden=help||last;
    $('opticContinue').focus({preventScroll:true});
  }
  function proceed(){
    if(dialog==='help'){dialog='';showOverlay(false);layer.focus({preventScroll:true})}
    else if(index===levels.length-1)leave();
    else{sound.play('click');load(index+1)}
  }
  function enter(){
    if(active)return;
    data=save.puzzle;
    active=true;time=0;layer.hidden=false;layer.tabIndex=-1;layer.focus({preventScroll:true});
    renderer.domElement.inert=true;
    document.body.classList.add('solving');
    updateSound();sound.setMode('puzzle');
    avatars.forEach((a,i)=>{
      stands[i].pivot.add(a.root);a.root.visible=true;
      a.root.position.set(0,0,0);a.root.rotation.set(0,0,0);a.mesh.material.color.setHex(0xffffff);
    });
    load(unlocked(data.stage)?data.stage:0);
  }
  function leave(){
    if(!active)return;
    active=false;dialog='';layer.hidden=true;
    renderer.domElement.inert=false;
    document.body.classList.remove('solving');
    for(const a of avatars)world.add(a.root);
    sound.setMode('town');sound.play('click');onLeave();
  }
  function key(code){
    if(code==='Escape'){if(dialog==='help')proceed();else leave();return}
    if(code==='KeyM'){onMute();updateSound();return}
    if(dialog){if(code==='Enter'||code==='Space')proceed();return}
    if(lit.solved)return;
    const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1],KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0]}[code];
    if(dir){
      if(hint>=0){for(const {button} of buttons)button.classList.remove('suggested');learn()}
      mouseFocus=hint=-1;choose(dir);layer.focus({preventScroll:true});return;
    }
    if(['Space','Enter','KeyE'].includes(code)){rotate(focus<0?mirrors[0]:focus);return}
    if(code==='KeyH')clue();
    if(code==='KeyZ')undo();
    if(code==='KeyR')reset();
    if(code==='Slash')popup('help');
  }
  function render(dt){
    if(!active)return;
    if(dialog==='help')dt=0;
    time+=dt;
    if(winAt>=0&&!dialog&&time-winAt>(reduced.matches?.43:1.25))popup('won');
    const t=reduced.matches?0:time;
    skyline(t,portraitView);
    const win=winAt<0?0:time-winAt;
    const cheer=reduced.matches?0:win?Math.abs(Math.sin(Math.min(1,win)*TAU))*clamp(1.4-win):0;
    const tap=clamp(1-(time-tapAt)/.46);
    avatars.forEach((a,i)=>{
      stands[i].move(t,cheer,spots[i]);
      a.update(reduced.matches?0:dt,{time:t,attack:reduced.matches?0:i?clamp(1-(time-feedbackAt)/.47):tap,air:cheer>.02,vy:cheer*2});
    });
    board.tick(dt,t,mouseFocus>=0?mouseFocus:focus,hint,reduced.matches);
    finale(win,index===levels.length-1,reduced.matches);
    renderer.render(scene,camera);
  }
  $('opticResetGame').onclick=onResetGame;
  $('opticBack').onclick=leave;
  $('opticSound').onclick=()=>{onMute();updateSound()};
  $('opticHelp').onclick=()=>{if(!lit.solved)popup('help')};
  $('opticUndo').onclick=undo;$('opticReset').onclick=reset;$('opticHint').onclick=clue;
  $('opticContinue').onclick=proceed;$('opticReturn').onclick=leave;
  $('opticReplay').onclick=()=>{sound.play('click');load(index,true)};
  return {enter,key,render,size,leave,get active(){return active}};
}

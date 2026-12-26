// Records the playable scenes: the street transformation, one 2v2 rally and
// short pieces of story episodes. node tools/morph-film/play.cjs street match ep35 ...
const {open,root}=require('./stage.cjs');
const fs=require('node:fs'),path=require('node:path');
const out=path.join(root,'test-results/morph/rushes');
const extra=`
window.game60={
  log:[],
  street(){town();w.controlled=0;w.home();Object.assign(w.players[0],{super:false,superTime:0,energy:100});
    cam.yaw=0;cam.wide=0;cam.lift=.05;resetCam=true;close();time=0;then=0;frame(0)},
  morph(id,f){anim??={elapsed:0,duration:10,id};anim.id=id;anim.elapsed=f*10;ui();drawStage(renderer,actors[id],anim,camera.aspect,0)},
  streetTick(n){
    if(n===20)key('KeyF');
    then=0;frame(1000/60);return !!anim},
  runTick(n){cam.yaw=-.62+.62*Math.min(1,n/150);stick.x=0;stick.z=n<12?0:-1;if(n===70)pressed.add('Space');then=0;frame(1000/60)},
  skip(){if(anim)finish()},
  matchStart(at,own=0){
    Object.assign(book,{});format='solo';prefs.quality='high';open('rules');
    document.querySelector('[data-mode="classic"]').click();document.querySelector('#primary').click();
    while(countdown>0)step(.05,.05);
    at??=[[3.76,-8.84],[-4.29,-13.7],[-1.41,-13.91],[-7.41,-21.61]];
    m.players.forEach((p,i)=>Object.assign(p,{x:at[i][0],z:at[i][1],yaw:i<2?Math.PI:0}));
    m.star.owner=own;if(own<0)Object.assign(m.star,{x:0,z:-12});m.players[0].energy=100;resetCam=true;then=0;frame(0)},
  matchTick(n){
    const p=m.players[m.controlled],s=m.star,mine=s.owner===m.controlled;
    if(n===186)pressed.add('KeyF');
    const goal=mine?{x:0,z:-2}:s;const dx=goal.x-p.x,dz=goal.z-p.z,d=Math.max(.1,Math.hypot(dx,dz));
    // The stick is relative to the camera, which looks from the red base.
    const v=n<186?.62:1;stick.x=v*dx/d;stick.z=v*dz/d;
    if(n>270&&!mine&&d<2.2&&n%22===0)pressed.add('KeyJ');
    if(n>270&&d>3&&n%25===0)pressed.add('ShiftLeft');
    then=0;frame(1000/60);
    return {n,anim:!!anim,owner:s.owner,d:+d.toFixed(1),z:+p.z.toFixed(1),x:+p.x.toFixed(1),sup:p.super,score:m.score.join('-'),hold:+hold.toFixed(2),frozen:!!stop.frozen}},
  seasonTick(dt){season.render(dt)},
};`;
const eps={
  35:{pre:1010,cues:[[1.0,425,342],[3.0,425,342],[5.4,425,342]],n:330},
  22:{pre:120,cues:[[.95,243,400],[1.5,625,400],[3.2,105,400],[3.75,847,400],[5.5,381,400]],n:330},
  2:{pre:180,cues:[[.48,230,317],[1.36,480,197],[2.32,730,79],[3.44,480,317],[4.32,480,197]],n:320},
  46:{pre:252,cues:[[1.5,316,239],[3.77,319,345],[5.88,320,153]],n:330},
};
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  for(const job of process.argv.slice(2)){
    const {page,browser,errors}=await open({extra,scale:job==='match'?2:1});
    const save=async(id,n)=>fs.writeFileSync(path.join(out,`${id}-${n}.jpg`),await page.screenshot({type:'jpeg',quality:94,scale:'device'}));
    try{
      if(job==='street'){
        await page.evaluate(()=>game60.street());
        for(let n=0;n<30;n++){await page.evaluate(n=>game60.streetTick(n),n);await save('walk',n)}
      }else if(job==='run'){
        await page.evaluate(()=>game60.street());
        for(let n=0;n<210;n++){
          await page.evaluate(n=>game60.runTick(n),n);
          await save('run',n)}
      }else if(job==='match'){
        await page.evaluate(()=>{game60.street();game60.matchStart()});
        const log=[];
        for(let n=0;n<480;n++){const s=await page.evaluate(n=>game60.matchTick(n),n);log.push(s);await save('match',n)}
        fs.writeFileSync(path.join(out,'match.json'),JSON.stringify(log));
        console.log(log.filter((s,i)=>i%30===0||i&&(s.owner!==log[i-1].owner||s.score!==log[i-1].score||s.anim!==log[i-1].anim)).map(s=>Object.values(s).join(' ')).join('\n'));
      }else{
        const no=+job.slice(2),{pre,cues,n:N}=eps[no];
        await page.evaluate(async no=>{
          await morph.ready(['B01','B02','B08','B09','B04','B05']);
          const $=s=>document.querySelector(s),first=()=>+$('[data-episode]').dataset.episode;
          while(first()>no)$('#prevChapter').click();while(first()+12<no)$('#nextChapter').click();
          $('[data-episode="'+no+'"]').click();game60.seasonTick(0);$('#storyStart').click();
        },no);
        const r=await page.locator('#mission').boundingBox();
        for(let t=pre;t>0;t-=20){await page.evaluate(()=>game60.seasonTick(.02));}
        await page.waitForTimeout(250);
        for(let n=0;n<N;n++){
          for(const [t,x,y] of cues)if(Math.round(t*60)===n)await page.mouse.click(r.x+r.width*x/960,r.y+r.height*y/540);
          await page.evaluate(()=>game60.seasonTick(1/60));await save(job,n);
        }
        console.log(job,await page.evaluate(()=>[document.querySelector('#season').dataset.view,!document.querySelector('#missionWin').hidden,document.querySelector('#mission').dataset.time]));
      }
      if(errors.length)throw Error(errors[0]);
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exit(1)});

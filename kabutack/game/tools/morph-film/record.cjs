// node tools/morph-film/record.cjs [--sample] [B01 B02 ...|wall|drag|flash]
const {open,root}=require('./stage.cjs'),{robots,sample,drag,flash,names}=require('./shots.cjs');
const fs=require('node:fs'),path=require('node:path');
const test=process.argv.includes('--sample'),out=path.join(root,'test-results/morph',test?'sample2':'rushes');
const jobs=process.argv.slice(2).filter(a=>a[0]!=='-');
const bones=`window.jointsOf=names=>{const l=document.getElementById('modelStage').getBoundingClientRect();
  const a=theStage.meta('B01')&&theStage.actor('B01'),v=new T.Vector3();a.root.updateMatrixWorld(true);
  const w=document.getElementById('modelStage').clientWidth,h=document.getElementById('modelStage').clientHeight;
  return Object.fromEntries(names.map(n=>{const b=a.mesh.skeleton.bones.find(b=>b.name===n);if(!b)return [n,null];
    v.setFromMatrixPosition(b.matrix).applyMatrix4(a.root.matrixWorld);
    return [n,[l.left+v.x/w*l.width,l.top+(1-v.y/h)*l.height]]}))};
  window.gallery=dt=>season.render(dt);
  window.boneNames=()=>theStage.actor('B01').mesh.skeleton.bones.map(b=>b.name);`;
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const ids=jobs.some(j=>['wall','cast'].includes(j))?Object.keys(names).concat('SUP','AP717','REF','ARENA','WORK','SKY','SEA','B10'):jobs.some(j=>!robots[j])?['B01','B02','B03','B04','B05','B06','B07','B08','B09','DK','TJ','EARTH']:jobs;
  const {page,browser,errors}=await open({ids,extra:bones});
  const shoot=async(name,n,o)=>{
    await page.evaluate(o=>morph.pose(o),o);
    fs.writeFileSync(path.join(out,`${name}-${n}.jpg`),await page.screenshot({type:'jpeg',quality:94}));
  };
  const centre=x=>page.evaluate(x=>document.getElementById('closeUp').style.background=
    `radial-gradient(ellipse closest-side at ${x}px 55%,#b5f8ff 0%,#458ee1 52%,#1d4c9d 89%,#0c2760 150%,#071839 210%)`,x);
  const burst=x=>page.evaluate(x=>document.querySelector('.burst').style.left=x+'px',x);
  try{
    for(const id of jobs)if(robots[id]){
      const N=Math.round(robots[id].len*60),joints=[];
      await page.evaluate(id=>morph.open(id),id);
      await page.evaluate(o=>morph.pose(o),sample(id,0));
      let last=null;
      const picks=test?robots[id].shots.flatMap((s,i,a)=>{const e=(a[i+1]?.t??robots[id].len)-.02;return [s.t+.02,(s.t+e)/2,e]}).map(t=>Math.round(t*60)):[...Array(N).keys()];
      for(const [i,n] of picks.entries()){
        const o=sample(id,n/60);
        if(last!==o.at[0]){last=o.at[0];await centre(last);await burst(last)}
        await shoot(id,test?i:n,o);
        if(id==='B01')joints.push(await page.evaluate(()=>jointsOf(['N.Hand.L','N.Hand.R','N.Sole.L','N.Sole.R','S.Foot.L','S.Foot.R','S.Hand.L','S.Hand.R'])));
      }
      if(id==='B01')fs.writeFileSync(path.join(out,'B01.json'),JSON.stringify(joints));
    }
    if(jobs.includes('drag')){
      await page.evaluate(()=>morph.open('B08'));await centre(960);await burst(960);
      const N=288;for(let n=0;n<N;n+=test?48:1)await shoot('drag',n,drag(n/60));
    }
    if(jobs.includes('flash')){
      await centre(960);await burst(960);
      for(const [i,[id,a,b,cam,yaw]] of flash.entries()){
        await page.evaluate(id=>morph.open(id),id);
        for(let n=0;n<24;n+=test?12:1)await shoot('flash',i*24+n,{p:a+(b-a)*n/24,yaw,cam:[cam[0]*(1+n*.004),cam[1],cam[2]],at:[960,560],rays:n/60,hide:'thb'});
      }
    }
    if(jobs.includes('wall')){
      // All twelve transforming figures on the same stage, in step.
      await page.evaluate(ids=>{
        morph.open('B01');morph.pose({p:0,hide:'thb'});
        document.querySelector('.landing').style.display='none';
        const s=document.getElementById('modelStage');
        s.innerHTML='<style>#modelStage [data-rig]{inset:auto!important;width:400px;height:470px}</style>'+
          ids.map((id,i)=>`<span data-rig="${id}" style="left:${-40+i%6*320}px!important;top:${20+Math.floor(i/6)*445}px!important"></span>`).join('');
        window.wall=(p,t)=>{document.querySelector('.burst').style.rotate=t*10+'deg';
          theStage.slots(s,0,(id,i)=>({yaw:.16*Math.sin(t*1.4+i),zoom:1,state:{transform:p,super:p>.5}}))};
      },Object.keys(names));
      for(let n=0;n<288;n+=test?57:1){
        const t=n/60;await page.evaluate(([p,t])=>wall(p,t),[Math.min(.9,.03+t/4.6*.87),t]);
        fs.writeFileSync(path.join(out,`wall-${n}.jpg`),await page.screenshot({type:'jpeg',quality:94}));
      }
      await page.evaluate(()=>{theFilm.finish(false)});
    }
    if(jobs.includes('cast')){
      // The gallery page as the player sees it.
      await page.evaluate(()=>{document.getElementById('castBook').click();gallery(0)});await page.waitForTimeout(400);
      for(let n=0;n<72;n+=test?36:1){await page.evaluate(()=>gallery(1/60));
        fs.writeFileSync(path.join(out,`cast-${n}.jpg`),await page.screenshot({type:'jpeg',quality:94}))}
      console.log('B08 at',JSON.stringify(await page.locator('[data-preview="B08"]').boundingBox()));
    }
    if(errors.length)throw Error(errors[0]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});

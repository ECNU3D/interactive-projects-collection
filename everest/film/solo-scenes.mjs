// The solo climb, scene by scene. Everything comes from one season (seed 235) that
// film/solo-saves.mjs has played from the first day to the way home:
//   235.json        the careful climb       235-hasty.json  fast all the way, same weather
//   235-force.json  sets out one day early, although the snow pit warns
import fs from 'node:fs'
import {start,leg,turn,again} from './scenes.mjs'
const file={},all=(way='')=>file[way]??=JSON.parse(fs.readFileSync('.cache/film/solo-saves/235'+(way&&'-'+way)+'.json','utf8'))
// The save with this label; h: the last one of that name before this height is reached.
const save=(t,{way,n=0,h}={})=>{const l=all(way).filter(x=>x.t===t),x=h?l.find(x=>Math.abs(x.run.body.h-h)<6):l.at(n);if(!x)throw Error('no save '+t+' '+h);return structuredClone(x.run)}
const put=(q,run,world=true)=>q.put(run,'everest-solo-1','#again',world)
const cb=(q,i=0,sec=.7)=>q.click('#panel [data-cb="'+i+'"]',sec)
const slid=q=>q.visible('#catcher')
// Plays on from a save until the slip comes, then once more, and films from `sec` seconds before it.
async function upTo(q,run,sec,name,key='KeyW'){
 await put(q,run);await q.down(key);let n=0;for(;n<4000&&!await slid(q);n++)await q.tick();await q.up(key);if(n>=4000)throw Error('no slip')
 await q.p.reload();await put(q,run);await q.down(key);await q.skip(Math.max(0,n/30-sec));await q.cut(name);for(let k=0;k<(sec+2)*30&&!await slid(q);k++)await q.run(1/30);await q.up(key)
}
// Presses when the slider has come into the zone for the nth time.
async function brake(q,nth=1,miss=false){
 let was=true,seen=0;await q.run(.55)
 for(let k=0;k<150&&await slid(q);k++){
  const [p,w]=await q.p.evaluate(()=>{const c=document.querySelector('#catcher'),b=document.querySelector('#track');if(!c)return [0,0];const x=b.getBoundingClientRect();return [(c.getBoundingClientRect().left+2.5-x.left)/x.width-.5,parseFloat(b.style.getPropertyValue('--b'))/100-.5]})
  const inside=Math.abs(p)<w*.7;if(inside&&!was)seen++;was=inside
  if(miss?Math.abs(p)>.3&&k%14===6&&k<20:inside&&seen>=nth){await q.key('Space');if(!miss)return}
  await q.run(1/30)
 }
}
const bare=q=>q.p.addStyleTag({content:'#hud,#toast,#effect,#say,.toast{visibility:hidden!important}'})
export const scenes={
 async s_home(q){for(let k=0;k<20;k++)await q.tick();await q.cut('s_home');await q.pointer(true);await q.run(1.2);await q.glide('[data-go="solo:begin"]',1);await q.run(.8);await q.click('[data-go="solo:begin"]',.1);await q.run(7);await q.cb(0,.8);await q.run(4)},
 // The same place in the normal game and alone, without any interface over it.
 async s_rope(q){await q.put(leg(start('N',{day:15,acc:7000}),3,{i:2,d:24,nextDrop:999}));await bare(q);await q.peek('P.look.y=.1');await q.cut('s_rope');await q.down('KeyW');await q.run(13);await q.up('KeyW')},
 async s_free(q){const r=save('路上',{h:6800});await put(q,r);await bare(q);await q.peek('P.look.y=.1');await q.cut('s_free');await q.down('KeyW');await q.run(13);await q.up('KeyW')},
 async s_trip(q){await put(q,save('准备 ridge',{n:-1}),false);await q.cut('s_trip');await q.pointer(true);await q.run(2.6);await q.click('[data-go="solo:trip:ridge"]',.9);await q.run(5);await cb(q);await q.run(2.4)},
 async s_pit(q){
  const r=save('雪层不行');r.pit=-1;await put(q,r,false);await q.cut('s_pit');await q.pointer(true);await q.run(.6);await q.glide('.shelf table tr:nth-child(2) td:nth-of-type(3)',.9);await q.run(3)
  await q.p.evaluate(()=>{const e=document.querySelector('.shelf'),b=e.querySelector('[data-go="solo:pit"]');window.goal=Math.max(0,b.offsetTop-e.clientHeight*.5)});const y=await q.p.evaluate(()=>document.querySelector('.shelf').scrollTop)
  await q.run(.9,(_,v)=>q.p.evaluate(([y,v])=>{document.querySelector('.shelf').scrollTop=y+(window.goal-y)*v*v*(3-2*v)},[y,v]));await q.click('[data-go="solo:pit"]',.7);await q.run(6)
 },
 async s_crack(q){await put(q,save('出发',{way:'force'}));await q.cut('s_crack');await q.run(1.1);await q.down('KeyW');for(let k=0;k<90&&!await q.visible('#panel [data-cb]');k++)await q.run(1/15);await q.up('KeyW');await q.pointer(true);await q.run(3.6);await cb(q,0,.8);await q.pointer(false);await q.run(2.2)},
 async s_pack(q){
  await put(q,save('出发前'),false);await q.cut('s_pack');await q.pointer(true);await q.run(1);await q.click('[data-go="solo:tab:pack"]',.7);await q.run(1.8);await q.click('[data-go="solo:pack:rope"]',.8);await q.run(1.2);await q.click('[data-go="solo:pack:rope"]',.2);await q.run(1);await q.glide('[data-go="solo:pack:gas:1"]',.8);await q.run(1.6);await q.glide('[data-go="solo:depart"]',.8);await q.run(2)
 },
 async s_dark(q){await put(q,save('出发'));await q.cut('s_dark');await q.down('KeyW');await turn(q,.12,.12,3);await turn(q,-.08,.02,4);await q.up('KeyW');await q.run(.3)},
 async s_check(q){await put(q,save('路上',{h:6800}));await q.cut('s_check');await q.down('KeyW');await turn(q,.2,.1,3);await turn(q,0,.04,2);await q.up('KeyW');await q.key('KeyC');await q.run(8);await q.cb(0);await q.run(1.5)},
 async s_fast(q){
  await put(q,save('路上',{h:7095}));await q.key('Digit3');await q.down('KeyW');for(let k=0;k<900&&await q.peek('return (window.everestSolo().run.body.legs)')<.665;k++)await q.tick();await q.up('KeyW')
  await q.cut('s_fast');await q.pointer(true);await q.click('[data-go="solo:pace:2"]',.8);await q.down('KeyW');await q.run(2.4);await q.up('KeyW');await q.click('[data-go="solo:check"]',.7);await q.run(3.8);await cb(q,0,.6);await q.run(.4);await q.click('[data-go="solo:rest"]',.7);await q.run(4)
 },
 async s_melt(q){await put(q,save('夜里 上',{n:0}));await q.cut('s_melt');await q.pointer(true);await q.run(2.4);await q.click('[data-go="solo:melt:2.5"]',.9);await q.run(6);await q.click('[data-go="solo:melt:1"]',.6);await q.run(5.6);await q.click('[data-go="solo:sleep:8"]',.8);await q.run(4)},
 async s_cross(q){await put(q,save('路上',{h:7996}));await q.cut('s_cross');await q.down('KeyW');await turn(q,.9,.0,4);await turn(q,-.5,.06,5);await turn(q,0,.02,2);await q.up('KeyW')},
 async s_light(q){await put(q,save('要出发 上',{n:1}));await q.cut('s_light');await q.pointer(true);await q.run(3);await q.glide('[data-go="solo:light"]',1);await q.run(3.4);await q.click('[data-go="solo:light"]',.1);await q.run(.2);await q.pointer(false);await q.run(5)},
 async s_couloir(q){await put(q,save('路上',{h:8271}));await q.cut('s_couloir');await q.down('KeyW');await turn(q,.15,.16,4);await turn(q,-.12,-.1,4);await turn(q,0,.08,3);await q.up('KeyW')},
 async s_dawn(q){await put(q,save('路上',{h:8580}));await q.cut('s_dawn');await q.down('KeyW');await turn(q,.25,.08,4);await turn(q,-.1,.04,4);await q.up('KeyW')},
 async s_top(q){
  const r=save('路上',{h:8828});await put(q,r);await q.down('KeyW');for(let k=0;k<2000&&await q.peek('return window.everestSolo().run.body.h')<8843;k++)await q.tick();await q.cut('s_top');for(let k=0;k<200&&!await q.visible('#summit');k++)await q.run(.1);await q.up('KeyW');await q.run(12);await q.key('Space');await q.pointer(true);await q.run(3.5)
 },
 async s_face(q){
  const r=save('进入 4下');r.view.facing='out';delete r.view.warned.face;await put(q,r);await q.down('KeyW');await q.skip(1);await q.cut('s_face');await q.run(5.5);await q.up('KeyW');await q.key('KeyV');await q.run(1.2);await q.down('KeyW');await q.run(9);await q.up('KeyW')
 },
 // Lower down in the couloir, already facing in.
 async s_axes(q){const r=save('进入 3下');r.view.facing='in';r.view.warned.back3=1;await put(q,r);await q.down('KeyW');await q.skip(1);await q.cut('s_axes');await turn(q,.12,.03,4);await turn(q,-.05,-.03,4);await q.run(1);await q.up('KeyW')},
 async s_slip1(q){await upTo(q,save('路上',{h:8496}),3.6,'s_slip1');await brake(q,3);await q.run(5)},
 async s_slip2(q){await upTo(q,save('路上',{h:8429}),4,'s_slip2');await brake(q,1);await q.run(2.4)},
 async s_slip3(q){await upTo(q,save('路上',{h:8319}),2,'s_slip3');await brake(q,1);await q.run(2)},
 async s_slip4(q){await upTo(q,save('滑倒 下撤 0.61',{}),2,'s_slip4').catch(()=>{});await brake(q,1);await q.run(2)},
 async s_search(q){
  await put(q,save('找帐篷'));await q.cut('s_search');await q.down('KeyW');for(let k=0;k<60&&!await q.visible('#panel [data-cb]');k++)await q.run(1/15);await q.up('KeyW');await q.pointer(true);await q.run(2.6)
  for(let k=0;k<14&&/附近/.test(await q.text('#panel h2'));k++){await cb(q,0,k?.1:.8);await q.run(k?.75:1.3)}
  await q.run(3.4);await cb(q,0,.8);await q.run(4)
 },
 async s_home2(q){await put(q,save('路上',{n:-1}));await q.down('KeyW');for(let k=0;k<4000&&await q.peek('return window.everestSolo().run.body.h')>6512;k++)await q.tick();await q.cut('s_home2');for(let k=0;k<200&&!await q.visible('#panel [data-cb]');k++)await q.run(.1);await q.up('KeyW');await q.run(6.5)},
 async s_dead(q){await upTo(q,save('脚下不稳',{way:'hasty',n:-1}),8,'s_dead');await brake(q,1,true);await q.run(9)},
 async s_drill(q){await put(q,save('到营地'),false);await q.p.locator('[data-go="solo:brake"]').scrollIntoViewIfNeeded();await q.cut('s_drill');await q.pointer(true);await q.run(.8);await q.click('[data-go="solo:brake"]',.8);await brake(q,3);await q.run(3)},
 // Pictures for the cover, without the interface.
 async s_cover(q){
  const one=async(n,run,x,y,sec)=>{await q.p.reload();await put(q,run);await bare(q);await q.peek('P.look.x=a[0];P.look.y=a[1]',[x,y]);await q.down('KeyW');await q.skip(sec);await q.up('KeyW');await q.peek('P.look.x=a[0];P.look.y=a[1]',[x,y]);await q.tick();fs.writeFileSync('.cache/film/solo/cover-'+n+'.png',await q.shot())}
  await one('wall',save('路上',{h:6800}),0,.02,3.1);await one('night',save('路上',{h:8375}),0,.02,2.2);await one('ridge',save('路上',{h:8780}),0,.05,2);const r=save('进入 4下');r.view.facing='out';await one('down',r,0,.05,2.4);r.view.facing='in';await one('axes',r,0,-.02,2.6)
 },
 // Not a shot: how far the hands are from the shoulders, in metres, for every way of moving.
 async s_arms(q){
  const say=async name=>{await q.p.evaluate(()=>{window.log={};window.arms=(m,l,on,k)=>{if(on)(window.log[m+' slope '+k.toFixed(2)]??=[]).push(l)}});await q.down('KeyW');for(let k=0;k<330;k++){await q.tick();if(await q.visible('#panel [data-cb]'))break}await q.up('KeyW')
   const r=await q.p.evaluate(()=>Object.entries(window.log).map(([m,l])=>{l.sort((a,b)=>a-b);return m+': '+[0,.5,.95,1].map(v=>l[Math.min(l.length-1,Math.floor(v*l.length))].toFixed(2)).join(' ')}));console.log(name,'|',r.join(' | '));const f=name.replace(' ','-');for(let k=0;k<4;k++){await q.down('KeyW');await q.skip(.4);await q.up('KeyW');fs.writeFileSync('.cache/film/solo-try/arm-'+f+'-'+k+'.jpg',await q.shot())}}
  for(const [w,h] of [['路上',6800],['路上',7348],['路上',7996],['路上',8375],['路上',8654],['路上',8780]].filter(x=>!process.env.AT||x[1]===+process.env.AT)){
   const r=save(w,{h});await q.p.reload();await put(q,r);await say('up '+h);await q.p.reload()
   const b=structuredClone(r);b.view.up=false;b.view.facing='in';b.body.peak=true;b.view.topped=true;b.body.stash=null;await put(q,b);await say('in '+h);await q.p.reload()
   b.view.facing='out';await put(q,b);await say('out '+h)
  }
  if(process.env.AT==='6800'){await q.p.reload();await q.put(leg(start('N',{day:15,acc:7000}),3,{i:2,d:24,nextDrop:999}));await say('team N2')}
 }
}

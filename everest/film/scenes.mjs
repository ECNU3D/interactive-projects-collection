// What is played in each recorded scene. All of it runs through the game itself;
// a scene starts from a prepared save so that the wanted moment comes up at once.
import {presets} from '../src/gear.js'
import * as C from '../src/campaign.js'
import {approach,push,bottlesFor} from '../src/ascent.js'
import {field} from '../src/expedition.js'
import {mistAt} from '../src/roam.js'
export const start=(side='S',extra={},seed=77,plan='full')=>{const c=C.begin({side,...presets[plan],crew:['mingma','pasang','yangjin','nima']},seed);c.kit.cards=true;Object.assign(c,extra);if(c.camp)c.pack=C.suggest(c);return c}
const climb=(c,o={},p={})=>{const going=p.going||c.crew.slice(0,3),s=push(c,{hour:23,flow:2,bottles:bottlesFor(c,going),turn:13,...p,going});return {c,s:Object.assign(s,{hap:[]},o)}}
export const leg=(c,to,o={})=>{c.pack=C.suggest(c);const s=Object.assign(approach(c,to),{hap:[],wind0:14,cloud0:.1},o);const g=field(s);if(g.open||g.lane)s.x=g.lane(s.d);return {c,s}}
// Keys are let go when a dialog opens; press again after it.
export const again=async(q,k='KeyW')=>{await q.up(k);await q.down(k)}
const high=(o={},seed=77,plan='full')=>start('S',{camp:5,day:18,acc:7400,stam:88,slot:1,ice:52,bal:55,...o},seed,plan)
// Turn the head gently: from the present view to [x,y] in sec seconds.
export const turn=(q,x,y=0,sec=2,more)=>q.run(sec,async(t,v)=>{await q.peek('const L=P.look;a.o??=0;window.t0??=null;if(a.v===0)window.t0=[L.x,L.y];const k=a.v*a.v*(3-2*a.v),z=window.t0;L.x=z[0]+(a.x-z[0])*k;L.y=z[1]+(a.y-z[1])*k',{x,y,v});await more?.(t,v)})
const walkTo=async(q,sec,x,y=-.03)=>{await q.down('KeyW');await turn(q,x,y,sec);await q.up('KeyW')}
export const scenes={
 // 8,810 m in a storm, nothing left to warm up with.
 async storm(q){
  const v=climb(high(),{i:7,d:51.3,warm:8.0,stamina:24,wind0:28.95,late:true},{going:['mingma']});v.s.clock=1440+15*60+25;v.s.bag[1]=0;v.s.bag[3]=0;v.s.bag[2]=1;v.s.bag[5]=0;v.s.passed={'7/1/42.5':true};v.s.oxygen=0;v.s.bag[0]=0
  await q.put(v);await q.skip(6);await q.cut('storm');await q.down('KeyW');await q.run(7.6);await q.up('KeyW');await q.run(.5);await q.key('KeyB');await q.run(5.2);await q.cb();await again(q)
  for(let k=0;k<60&&!/救援/.test(await q.text('#panel h2'));k++)await q.run(.25);await q.up('KeyW');await q.run(6)
 },
 async prepare(q){
  const p=q.p;for(let k=0;k<20;k++)await q.tick();await q.cut('home');await q.pointer(true);await q.run(2.5);await q.click('[data-go="prepare"]',.8);await q.run(1)
  await q.cut('gear');await q.go('route:N',.5);await q.run(.7);await q.go('route:S',.4);await q.run(.5);await q.go('wear:suit:2',.7);await q.run(.5);await q.go('wear:boot:2',.5).catch(()=>{});await q.run(.6)
  await q.go('tab:stock',.6);await q.run(.6);for(let k=0;k<4;k++){await q.go('stock:o2:1',k?.12:.5);await q.run(.12)}await q.run(.8)
  await q.go('tab:crew',.6);await q.run(.6);await q.go('hire:yangjin',.6);await q.run(1.6)
 },
 async camp(q){
  await q.put({c:start('S',{day:3}),s:null});await q.peek('P.look.y=.02;s.d=0;s.x=0');await q.cut('roam');await walkTo(q,3.2,.25);await walkTo(q,2.8,-.3);await q.run(.5)
  await q.key('Tab');await q.skip(.3);await q.go('sheet:team',0);await q.cut('talk');await q.go('talk:mingma',0);await q.run(9);await q.cb(0);await q.run(4)
 },
 async pasang(q){await q.put({c:start('S',{day:4}),s:null});await q.key('Tab');await q.skip(.3);await q.go('sheet:team',0);await q.cut('pasang');await q.go('talk:pasang',0);await q.run(5);await q.cb(1);await q.run(4.5)},
 async ice(q){
  await q.put({c:start('S',{day:3,ice:44}),s:null});await q.key('Tab');await q.skip(.2);await q.go('drill:ice',0);await q.cut('ice');let hits=0
  for(let k=0;k<190&&hits<7;k++){await q.run(1/15);const r=await q.p.evaluate(()=>+document.querySelector('.aimring')?.style.getPropertyValue('--r')||9);if(r<1.09&&r>.8){await q.key('Space');hits++;await q.run(.27)}}await q.run(1)
 },
 async ladder(q){
  await q.put({c:start('S',{day:3,bal:40}),s:null});await q.key('Tab');await q.skip(.2);await q.go('drill:bal',0);await q.skip(1);await q.cut('ladder');let d=''
  for(let k=0;k<100;k++){const x=await q.p.evaluate(()=>{const e=document.querySelector('.level i');return e?parseFloat(e.style.left)-50:0}),w=x>9?'KeyA':x<-9?'KeyD':'';if(w!==d){if(d)await q.up(d);if(w)await q.down(w);d=w}await q.run(1/15)}if(d)await q.up(d)
 },
 async meal(q){
  await q.put({c:start('S',{day:3}),s:null});await q.key('Tab');await q.skip(.2);await q.go('dine',0);await q.skip(1);await q.cut('meal');await q.run(1.4);await q.key('Digit1');await q.run(1.6)
  for(let k=0;k<44&&!/呛到了/.test(await q.text('#meal'));k++){await q.key('Space');await q.run(.27)}await q.run(3)
 },
 async goat(q){
  await q.put({c:start('S',{day:3}),s:null});await q.key('Tab');await q.skip(.2);await q.go('drill:goat',0);await q.skip(.3);await q.click('[data-side="1"]',0);await q.skip(.4);await q.cut('goat');await q.pointer(true)
  for(const i of [6,3,9,5]){await q.glide(await q.at('.board .can >> nth='+i),.55);await q.p.mouse.click(...await q.at('.board .can >> nth='+i));await q.run(1.35)}
 },
 async tins(q){
  await q.put({c:start('S',{day:3}),s:null});await q.key('Tab');await q.skip(.2);await q.go('visit:throw',0);await q.skip(5);await q.cut('tins');await q.run(.6)
  for(const h of [.62,.7,.66,.74]){await q.hold('Space',h);await q.run(1.35)}
 },
 async cards(q){await q.put({c:start('S',{day:3}),s:null});await q.key('Tab');await q.skip(.2);await q.go('drill:cards',0);await q.skip(.6);await q.cut('cards');await q.pointer(true);for(let k=0;k<4;k++){if(await q.visible('.hand .can'))await q.click('.hand .can',.5);await q.run(1.3)}},
 async plan(q){
  const c=start('S',{day:12,acc:6900,ice:48,bal:50,slot:0,intel:12});await q.put({c,s:null});await q.key('Tab');await q.skip(.3);await q.go('sheet:sky',0);await q.skip(.3);await q.cut('forecast');await q.pointer(true);await q.glide([1010,330],.6);await q.run(2.8);await q.glide([1010,470],1.2);await q.run(2)
  await q.go('sheet:team',.6);await q.cut('orders');await q.run(1);const l=await q.p.$$eval('[data-go^="job:"]:not([disabled])',a=>a.map(e=>e.dataset.go));for(const g of ['job:mingma:rope','job:pasang:haul','job:yangjin:scout'])if(l.includes(g)){await q.go(g,.6);await q.run(.6)}await q.run(1)
 },
 async rivals(q){
  const c=start('S',{day:14,acc:7000,ice:48,bal:50,slot:0,intel:14});await q.put({c,s:null});await q.key('Tab');await q.skip(.3);await q.go('sheet:sky',0);await q.skip(.3)
  const n=await q.p.evaluate(()=>{const e=[...document.querySelectorAll('#sheet h3')].find(e=>/其他队伍/.test(e.textContent));if(!e)return document.querySelector('#sheet').innerText.slice(0,600);const b=document.querySelector('#sheet');b.scrollTop=e.offsetTop-20;return ''});if(n)console.log(n)
  await q.cut('rivals');await q.pointer(true);await q.glide([980,300],.6);await q.run(3);const b=await q.p.$$eval('[data-go^="postpone:"]:not([disabled])',a=>a.map(e=>e.dataset.go));console.log('postpone',b.join());if(b.length){await q.go(b[0],1);await q.run(3)}
 },
 async depart(q){
  const c=start('S',{day:15,acc:7000,ice:48,bal:50,slot:0});await q.put({c,s:null});await q.key('Tab');await q.skip(.3);await q.click('#next',0);await q.skip(.4);await q.cut('depart');await q.pointer(true);await q.run(.6)
  for(const g of ['start:3','start:9','start:3'])if(await q.visible('[data-go="'+g+'"]')){await q.go(g,.7);await q.run(1.3)}await q.run(.6)
 },
 // Falling ice: the shadow first, then the block.
 async drop(q){
  const v=leg(start('S',{day:15,acc:7000}),2,{i:1,d:17,nextDrop:2.4});v.s.crew=[];v.s.party=0;await q.put(v);await q.cut('drop');await q.down('KeyW');let seen=0
  for(let k=0;k<330;k++){const d=await q.peek('return s.drop&&[s.drop.t,s.drop.x-s.x,s.drop.d-s.d]')
   if(d&&!seen){seen=1;await q.up('KeyW');await q.peek('s.drop.x=s.x+.1;s.drop.d=s.d+2.7;s.drop.r=1.15;P.aim({x:0,y:-.36})');await q.run(.9);await q.down('KeyS')}
   if(seen&&!d){await q.up('KeyS');await q.run(2);break}await q.run(1/30)}await q.up('KeyS');await q.up('KeyW')
 },
 async cache(q){
  const v=leg(start('S',{day:15,acc:7000},+(process.env.SEED||77)),3,{i:2,d:12}),g=field(v.s),f=g.finds.filter(f=>f.id==='cache'||f.kind==='cache')[0]??g.finds[0];console.log(JSON.stringify(g.finds))
  await q.put(v);await q.peek('s.d=a.d-3.4;s.x=a.x+2.6;P.look.x=0;',f);await q.skip(.6);await q.cut('cache');await q.down('KeyW')
  for(let k=0;k<45;k++){const r=await q.peek('return [a.d-s.d,a.x-s.x]',f);if(Math.hypot(...r)<1.5)break;const w=Math.atan2(-r[1],r[0]);await q.peek('P.look.x+=(a-P.look.x)*.16;P.look.y+=(-.24-P.look.y)*.05',w);await q.run(1/8)}
  await q.up('KeyW');await q.run(.7);await q.key('KeyE');await q.run(3)
 },
 async crevasse(q){
  const v=leg(start('S',{day:15,acc:7000}),3,{i:2,d:20});await q.put(v);const g=field(v.s),c=g.cracks.filter(c=>mistAt(g,c.d)<.05).sort((a,b)=>Math.abs(a.d-24)-Math.abs(b.d-24))[0];console.log('crack',JSON.stringify(c),mistAt(g,c.d))
  await q.peek('s.d=a.d-2.1;s.x=a.x+a.s*1.2;P.look.x=0;P.look.y=-.12',c);await q.skip(.6);await q.cut('crevasse');await q.down('KeyW');for(let k=0;k<20&&!await q.visible('#catcher');k++)await q.run(.25);await q.up('KeyW');await q.run(1.2);await hit(q);await q.run(2.4)
 },
 async bridge(q){
  await q.put(leg(start('S',{day:15,acc:7000,bal:46}),2,{i:1,d:34.2,nextDrop:999}));await q.cut('bridge');await q.down('KeyW');for(let k=0;k<12&&!await q.visible('#panel [data-cb]');k++)await q.run(.2);await q.run(1);await q.cb();await again(q);let d=''
  for(let k=0;k<150;k++){const x=await q.peek('return s.x'),w=x>.07?'KeyA':x<-.07?'KeyD':'';if(w!==d){if(d)await q.up(d);if(w)await q.down(w);d=w}await q.run(1/15)}if(d)await q.up(d);await q.up('KeyW')
 },
 async clip(q){await q.put(leg(start('S',{day:16,acc:7200}),4,{i:3,d:42.8,nextDrop:999}));await q.cut('clip');await q.down('KeyW');for(let k=0;k<12&&!await q.visible('#catcher');k++)await q.run(.2);await q.up('KeyW');await q.run(1.1);await hit(q);await q.down('KeyW');await q.run(3);await q.up('KeyW')},
 async gale(q){const v=leg(start('S',{day:16,acc:7300}),5,{i:4,d:50});v.s.weather=Math.PI/2*.2-.59*0;await q.put(v);await q.cut('gale');await q.down('KeyW');await q.run(3.5);await q.up('KeyW');await q.run(3);await q.down('KeyW');await q.run(4);await q.up('KeyW')},
 async hurt(q){
  await q.put(leg(start('S',{day:15,acc:7000}),3,{i:2,d:21,hap:[{i:2,dir:1,d:25.2,id:'ankle'}]}));await q.cut('hurt');await q.down('KeyW');for(let k=0;k<40&&!await q.visible('#panel [data-cb]');k++)await q.run(.2);await q.up('KeyW');await q.pointer(true);await q.run(3.4);await q.cb(0,.7);await q.run(2.6)
 },
 async evac(q){const c=start('S',{day:9,health:3,cough:5,stam:12});await q.put({c,s:null});await q.peek('c.health=0');await q.key('Tab');await q.skip(.2);await q.go('sheet:do',0);await q.go('act:ask',0);for(let k=0;k<200&&!/撤离/.test(await q.text('#panel h2'));k++){await q.tick();if(k%20===19&&await q.visible('#panel [data-cb="0"]')&&!/撤离/.test(await q.text('#panel h2')))await q.cb()}await q.skip(.3);await q.cut('evac');await q.run(5)},
 async season(q){const c=start('S',{day:27,slot:2});await q.put({c,s:null});await q.key('Tab');await q.skip(.2);await q.go('sheet:do',0);await q.go('sleep',0);for(let k=0;k<300&&!/登山季结束/.test(await q.text('#panel h2'));k++){await q.tick();if(k%20===19&&await q.visible('#panel [data-cb="0"]')&&!/登山季结束/.test(await q.text('#panel h2')))await q.cb()}await q.skip(.3);await q.cut('season');await q.run(5)},
 async cold(q){await q.put(leg(start('S',{day:16,acc:7300}),5,{i:4,d:60,warm:.9}));await q.peek('s.bag[1]=0;s.bag[3]=0;s.bag[5]=0');await q.cut('cold');await q.down('KeyW');for(let k=0;k<40&&!/失温/.test(await q.text('#panel h2'));k++)await q.run(.25);await q.up('KeyW');await q.run(4)},
 async back(q){
  const v=climb(high(),{i:7,d:60,warm:66,stamina:52,wind0:19},{turn:11});v.s.clock=v.s.turn-3;v.s.passed={'7/1/42.5':true};await q.put(v);await q.cut('back');await q.down('KeyW');for(let k=0;k<40&&!/折返时间/.test(await q.text('#panel h2'));k++)await q.run(.2);await q.up('KeyW');await q.pointer(true);await q.run(2.6);await q.cb(0,.8);await q.run(4)
 },
 async night(q){
  const v=climb(high(),{i:5,d:12,warm:92,stamina:90,wind0:14});await q.put(v);await q.cut('night');await q.down('KeyW');await q.run(6);await q.up('KeyW');await q.key('KeyE');await q.down('KeyW');await q.run(3);await q.key('KeyQ');await q.run(1);await q.key('KeyQ');await q.run(2.5);await q.up('KeyW')
 },
 async queue(q){
  const v=climb(high({ice:56}),{i:7,d:38.6,warm:70,stamina:71,wind0:15,jam:1});v.s.clock=1440+4*60+38;await q.put(v);await q.cut('queue');await q.down('KeyW');for(let k=0;k<30&&!/排队/.test(await q.text('#panel h2'));k++)await q.run(.25);await q.up('KeyW');await q.pointer(true);await q.run(3.6);await q.cb(1,.9);await q.down('KeyW');await q.run(5.8);await q.up('KeyW')
 },
 async summit(q){
  const v=climb(high(),{i:7,d:74,warm:58,stamina:44,wind0:12});v.s.clock=1440+5*60+22;v.s.passed={'7/1/42.5':true};await q.put(v);await q.peek('P.look.y=.02');await q.cut('summit');await q.down('KeyW');for(let k=0;k<200&&!/登顶/.test(await q.text('#panel h2'));k++)await q.run(.2);await q.up('KeyW');await q.run(4)
 },
 async done(q){
  const v=climb(high({day:16},77,'lean'),{i:5,d:2.4,dir:-1,peak:true,warm:52,stamina:38,wind0:14,topAt:1440+5*60+40,aid:true},{bottles:0,flow:0,going:['mingma']});v.s.clock=1440+10*60+12;await q.put(v);await q.cut('done');await q.down('KeyW');for(let k=0;k<60&&!/安全返回/.test(await q.text('#panel h2'));k++)await q.run(.2);await q.up('KeyW');await q.run(4);await q.pointer(true);await q.cb(1,.8);await q.run(.4);await q.cut('board');await q.run(5)
 },
 // ---- Longer takes on the north side, for the live film. FILM=raw keeps the walking bob of the game. ----
 async n_start(q){
  const p=q.p;for(let k=0;k<20;k++)await q.tick();await q.cut('n_start');await q.pointer(true);await q.run(3.2);await q.click('[data-go="prepare"]',1);await q.run(1.4)
  await q.go('route:N',.9);await q.run(1.6);await q.go('preset:std',1);await q.run(1.2);await q.go('tab:stock',.8);await q.run(1.6);await q.go('tab:crew',.6);await q.run(1.8);await q.glide(await q.at('[data-go="begin"]'),.9);await q.run(1.2)
 },
 async n_camp(q){
  await q.put({c:start('N',{day:3}),s:null});await q.peek('P.look.y=.06;P.look.x=.55;s.d=2;s.x=0');await q.skip(1);await q.cut('n_camp');await q.run(2.4);await turn(q,-.35,.05,6);await q.run(1);await q.down('KeyW');await turn(q,-.05,.02,3)
  const who='nima';for(let k=0;k<110;k++){const r=await q.peek('const p=world.person(a);return p&&[p.d-s.d,p.x-s.x]',who);if(!r){console.log('nobody');break}if(Math.hypot(...r)<1.9)break
   await q.peek('const d=Math.atan2(Math.sin(a-P.look.x),Math.cos(a-P.look.x));P.look.x+=Math.max(-.05,Math.min(.05,d*.12));P.look.y+=(0-P.look.y)*.05',Math.atan2(-r[1],r[0]));await q.run(1/15)}
  await q.up('KeyW');for(let k=0;k<20;k++){const r=await q.peek('const p=world.person(a);return [p.d-s.d,p.x-s.x]',who);await q.peek('const d=Math.atan2(Math.sin(a-P.look.x),Math.cos(a-P.look.x));P.look.x+=d*.15',Math.atan2(-r[1],r[0]));await q.run(1/15)}
  await q.key('KeyE');await q.pointer(true);await q.run(6.2);await q.cb(1,.8);await q.run(5.5);await q.cb(0,.7);await q.pointer(false);await q.run(1.2)
 },
 async n_wall(q){
  await q.put(leg(start('N',{day:15,acc:7000}),3,{i:2,d:13.5,nextDrop:999}));await q.peek('P.look.y=.1');await q.cut('n_wall');await q.down('KeyW');for(let k=0;k<70&&!await q.visible('#catcher');k++)await q.run(.2);await q.up('KeyW');await q.run(1.6);await hit(q);await again(q);await turn(q,.12,.22,4);await turn(q,-.05,.02,5);await q.up('KeyW');await q.run(.6)
 },
 async n_wind(q){
  const v=leg(start('N',{day:16,acc:7300}),4,{i:3,d:22,warm:47,wind0:21});v.s.weather=.2;await q.put(v);await q.cut('n_wind');await q.down('KeyW')
  let stop=false;const go=async sec=>{for(let k=0;k<sec*5;k++){const g=await q.peek('return Math.sin(s.time*.59+s.weather)>.41');if(g!==stop){stop=g;await (g?q.up('KeyW'):q.down('KeyW'))}await q.run(.2);if(await q.visible('#panel [data-cb]'))break}}
  await go(24);await q.up('KeyW');if(await q.visible('#panel [data-cb]')){await q.pointer(true);await q.run(2.4);await q.cb(0,.8);await q.pointer(false)}stop=false;await q.down('KeyW');await go(5);await q.up('KeyW')
  await q.run(.5);await q.key('KeyB');await q.pointer(true);await q.run(1.4);await q.click('[data-use="1"]',.9);await q.run(1.3);await q.cb(0,.8);await q.pointer(false);stop=false;await q.down('KeyW');await go(6);await q.up('KeyW')
 },
 async n_night(q){
  const v=climb(start('N',{camp:5,day:18,acc:7500,stam:88,slot:1,ice:52,bal:55}),{i:5,d:23,warm:90,stamina:86,wind0:13});await q.put(v);await q.cut('n_night');await q.down('KeyW');for(let k=0;k<70&&!await q.visible('#panel [data-cb]');k++)await q.run(.2);await q.up('KeyW');await q.pointer(true);await q.run(2.6);await q.cb(0,.8);await q.pointer(false);await q.down('KeyW');await turn(q,.3,.05,3);await turn(q,-.1,0,3);await q.run(2);await q.up('KeyW')
 },
 async n_step(q){
  const v=climb(start('N',{camp:5,day:18,acc:7500,stam:88,slot:1,ice:52,bal:55}),{i:6,d:33.5,warm:80,stamina:74,wind0:13});v.s.clock=1440+5*60+14;await q.put(v);await q.peek('P.look.y=.12');await q.cut('n_step');await q.down('KeyW')
  const open=()=>q.visible('#panel [data-cb]');for(let k=0;k<60&&!await open();k++)await q.run(.2);await q.up('KeyW');await q.pointer(true);await q.run(1.6);await q.cb(0,.7);await q.pointer(false);await q.down('KeyW');await turn(q,0,.06,2);for(let k=0;k<60&&!await q.visible('#catcher');k++)await q.run(.2);await q.up('KeyW');await q.run(1.3);await hit(q);await again(q);for(let k=0;k<60&&!await open();k++)await q.run(.2);await q.up('KeyW');await q.run(1.2);await q.cb(0,.5);await q.down('KeyW');await turn(q,0,0,3);await q.up('KeyW')
 },
 async n_top(q){
  const v=climb(start('N',{camp:5,day:18,acc:7500,stam:88,slot:1,ice:52,bal:55}),{i:8,d:63,warm:62,stamina:47,wind0:11});v.s.clock=1440+6*60+20;await q.put(v);await q.peek('P.look.y=.05');await q.cut('n_top');await q.down('KeyW');for(let k=0;k<240&&!/登顶/.test(await q.text('#panel h2'));k++)await q.run(.2);await q.up('KeyW');await q.pointer(true);await q.run(3.4);await q.cb(0,.8);await q.pointer(false);await q.run(1);await turn(q,1.2,.02,4);await turn(q,2.6,-.02,4);await q.run(1)
 },
 // Stills for checking the way to the top and the view there.
 async n_look(q){
  const v=climb(start('N',{camp:5,day:18,acc:7500,stam:88,slot:1,ice:52,bal:55}),{i:8,d:66,warm:62,stamina:47,wind0:11});v.s.clock=1440+6*60+26;await q.put(v);await q.peek('P.look.y=.05');await q.cut('n_look');await q.down('KeyW')
  await q.run(3);await q.run(3);let k=0;for(;k<60&&!await q.visible('#summit');k++)await q.skip(.25);await q.up('KeyW');for(const t of [1.6,2.6,3.6,3,3])await q.run(t);for(k=0;k<60&&!/登顶/.test(await q.text('#panel h2'));k++)await q.skip(.2);await q.run(.4);await q.cb(2);await q.run(1.5);await q.key('KeyE');await q.run(.3);await q.cb(0);await q.run(2);await q.down('KeyW');await q.run(3);await q.up('KeyW')
 },
 // A phone held sideways, driven by two fingers through touch events.
 async phone(q){
  await q.put({c:start('S',{day:3}),s:null});await q.peek('P.look.y=.03;s.d=1;s.x=0');await q.skip(.6);await q.cut('phone');await q.run(.8);await q.finger(1,150,285);await q.run(.2);await q.finger(1,150,250,.4);await q.run(1.6);await q.finger(2,610,180);await q.finger(2,520,176,1.2);await q.run(.5);await q.finger(2,650,186,1.7);await q.run(.4);await q.lift(2);await q.run(1);await q.lift(1);await q.run(.5)
 },
 async phone_ice(q){
  await q.put(leg(start('S',{day:15,acc:7000}),2,{i:1,d:20,nextDrop:999}));await q.cut('phone_ice');await q.run(.5);await q.finger(1,150,285);await q.finger(1,150,248,.4);await q.run(1.8);await q.finger(2,600,190);await q.finger(2,690,150,1.4);await q.run(.6);await q.finger(2,600,185,1.4);await q.lift(2);await q.run(2);await q.lift(1);await q.run(.4)
 },
 // ---- For the film about the rules, south side. ----
 async g_buy(q){
  for(let k=0;k<20;k++)await q.tick();await q.click('[data-go="prepare"]',0);await q.skip(.4);await q.cut('g_bill');await q.pointer(true);await q.run(.8);await q.glide([1080,300],.9);await q.run(5.5)
  await q.cut('g_suit');for(const g of ['wear:suit:0','wear:suit:1','wear:suit:2']){await q.go(g,.7);await q.run(1)}await q.go('tab:stock',.7);await q.run(.6);for(let k=0;k<4;k++){await q.go('stock:o2:1',k?.12:.6);await q.run(.2)}await q.run(3)
  await q.cut('g_crew');await q.go('tab:crew',.4);await q.run(.6);for(const x of ['mingma','pasang','yangjin','nima']){await q.glide('[data-go="hire:'+x+'"]',.55);await q.run(1)}await q.go('hire:yangjin',.5);await q.run(1.4)
  await q.cut('g_std');await q.go('preset:std',.8);await q.run(2.2)
 },
 async g_rot(q){
  await q.put({c:start('S',{day:4,stam:94}),s:null});await q.key('Tab');await q.skip(.3);await q.go('sheet:do',0);await q.skip(.3);console.log((await q.p.$$eval('#sheet [data-go]',a=>a.map(e=>e.dataset.go+(e.disabled?'!':'')))).join(' '))
  await q.cut('g_rot');await q.pointer(true);await q.glide('[data-go="rotate:1"]',.9);await q.run(1.2);await q.click('[data-go="rotate:1"]',.2);await q.run(4.6)
 },
 async g_plan(q){
  await q.put({c:start('S',{camp:5,day:18,acc:7400,stam:88,slot:1,ice:52,bal:55}),s:null});if(!await q.visible('#side'))await q.key('Tab');await q.skip(.4);await q.go('next',0).catch(()=>q.p.click('#next'));await q.skip(.4);console.log((await q.p.$$eval('#sheet [data-go]',a=>a.map(e=>e.dataset.go+(e.disabled?'!':'')))).join(' '))
  await q.cut('g_plan');await q.pointer(true);await q.run(.6);const l=await q.p.$$eval('#sheet [data-go^="plan:turn"]',a=>a.map(e=>e.dataset.go));for(const g of l){await q.go(g,.7);await q.run(.9)}await q.run(2)
 },
 async g_walk(q){
  const v=leg(start('S',{day:15,acc:7000}),3,{i:2,d:24,stamina:46,warm:52,wind0:9}),g=field(v.s);let at=6,low=9;for(let d=3;d<62;d++){let m=0;for(let k=0;k<17;k++)m=Math.max(m,mistAt(g,d+k));for(const f of [41,...v.s.hap.map(h=>h.d)])if(f>d-1&&f<d+17)m+=1;if(m<low-.01){low=m;at=d}}console.log('clear from',at,low);v.s.d=at;v.s.x=g.lane(at);v.s.hap=[];await q.put(v);await q.peek('P.look.y=.03');await q.cut('g_walk');await q.down('KeyW');await turn(q,.35,.03,3);await turn(q,-.12,0,3.4);await q.run(2);await q.up('KeyW')
  await q.cut('g_bag');await q.key('KeyB');await q.pointer(true);await q.run(1);await q.click('[data-use="2"]',.9);await q.run(1.1);await q.click('[data-use="1"]',.7);await q.run(2);await q.cb(0,.6);await q.pointer(false);await q.down('KeyW');await q.run(2);await q.up('KeyW')
 },
 async g_down(q){
  const v=climb(high({day:16}),{i:6,d:52,dir:-1,peak:true,warm:58,stamina:44,wind0:13},{going:['mingma','pasang']});v.s.clock=1440+8*60+20;await q.put(v);await q.peek('P.look.y=-.02');await q.cut('g_down');await q.down('KeyW');await turn(q,.2,-.05,4);await turn(q,-.1,0,4);await q.up('KeyW')
 },
 // Two pictures for the covers: the same play without the interface, looking up a little so that the title has sky.
 async covers(q){
  const bare=()=>q.p.addStyleTag({content:'#hud,#camp{opacity:0!important}'})
  const v=climb(high({day:16}),{i:6,d:52,dir:-1,peak:true,warm:58,stamina:44,wind0:13},{going:['mingma','pasang']});v.s.clock=1440+8*60+20;await q.put(v);await bare();await q.peek('P.look.y=.30;P.look.x=.06');await q.cut('cover_down');await q.down('KeyW');await q.run(3.2);await q.run(1);await q.up('KeyW')
 },
 async covers2(q){
  await q.put(leg(start('N',{day:15,acc:7000}),3,{i:2,d:21,nextDrop:999}));await q.p.addStyleTag({content:'#hud,#camp{opacity:0!important}'});await q.peek('P.look.y=.34');await q.cut('cover_wall');await q.down('KeyW');await q.run(2);await q.run(1);await q.up('KeyW')
 }
}
async function hit(q){for(let k=0;k<240;k++){const x=await q.p.evaluate(()=>{const e=document.querySelector('#catcher');if(!e)return .5;const a=e.getBoundingClientRect(),b=document.querySelector('#track');return (a.left+2.5-b.getBoundingClientRect().left)/b.offsetWidth});if(Math.abs(x-.5)<.05){await q.key('Space');if(!await q.visible('#cover')||!await q.p.locator('#catcher').count())return;await q.cb().catch(()=>{});return}await q.run(1/30)}}

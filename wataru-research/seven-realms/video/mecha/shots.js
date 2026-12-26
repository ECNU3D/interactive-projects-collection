// 机甲和首领战的镜头。写法同 ../shots.js：run 是生成器，每 yield 一次录一帧；h.rate 小于 1 就是慢动作。
window.SHOTS=(()=>{
const A=lab,R=()=>lab.raw,P=()=>lab.raw.player,B=()=>lab.raw.boss,PI=Math.PI,d2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const h={cam:null,rate:1,
 tap(k){A.keyOn(k);A.up(k)},hold(...k){k.forEach(x=>A.keyOn(x))},free(...k){k.forEach(x=>A.up(x))},
 *wait(s,f){for(let i=0;i<s*30;i++){f?.(i/30,i);yield}},
 bare(on=true){document.body.classList.toggle('bare',on);document.getElementById('announce').style.visibility=on?'hidden':''},
 face(){P().face=P().head=Math.atan2(B().pos.x-P().pos.x,B().pos.z-P().pos.z)},
 // 摆位置：两台机甲相距 gap，站在场地中间一条线上
 stage(gap=6,a=0,x=0,z=-648){const p=P().pos,b=B().pos;p.set(x-Math.sin(a)*gap/2,0,z-Math.cos(a)*gap/2);b.set(x+Math.sin(a)*gap/2,0,z+Math.cos(a)*gap/2);B().angle=a+PI;h.face();P().motion='idle';P().remaining=0;P().hp=P().cap;P().st=100;B().action=null;B().stun=0;B().timer=1},
 // 环绕镜头：以某台机甲或两者中点为中心
 orbit(at,{a=0,da=.3,r=8,dr=0,y=2,dy=0,ly=2.4,fov=46}){let t=0;h.cam=c=>{const q=at(),e=t,k=a+da*e;c.position.set(q.x+Math.sin(k)*(r+dr*e),y+dy*e,q.z+Math.cos(k)*(r+dr*e));c.fov=fov;c.lookAt(q.x,ly,q.z);c.updateProjectionMatrix();c.updateMatrixWorld()};return ()=>{t+=1/30}},
 mid(k=.5){const p=P().pos,b=B().pos;return {x:p.x+(b.x-p.x)*k,z:p.z+(b.z-p.z)*k}},
 // 受击和出招时的白光减弱，慢动作里不会整屏发白
 soft(k=.22,screen=.3){const b=B(),g=b.glow;b.glow=v=>g(v*k);document.getElementById('flash').style.filter=`opacity(${screen})`;document.getElementById('skip').style.display='none'},
 // 照顾好状态：不会死、体力够
 keep(){P().hp=Math.max(P().hp,P().cap*.72);P().st=Math.max(P().st,60)},
 // 走近并连斩
 press(){if(d2(P().pos,B().pos)>4.7){h.free('j');h.hold('w')}else{h.free('w');h.hold('j')}},
 // 等首领放出大招，预警圈亮起后翻滚躲开
 *dodge(side='d',lead=.34){B().skill=0;B().timer=0;B().stun=0;let n=0;while(!B().action&&n++<60){h.keep();yield}const a=B().action;if(!a)return;n=0;while(B().action===a&&a.remaining>a.t/2+lead&&n++<90){h.keep();yield}h.hold(side);h.tap('space');yield* h.wait(.42,h.keep);h.free(side)}
}
const at=n=>R().camera&&(()=>n==='p'?P().pos:n==='b'?B().pos:h.mid(.5))
const L=[1,2,3,4,5,6,7],each=(name,f)=>Object.fromEntries(L.map(l=>[name+l,f(l)]))
return {h,list:{
 // 变身：龙神丸出场，光柱以后换成这一层的形态
 ...each('form',l=>({level:l,arena:true,reveal:true,*run(){h.bare();h.soft(.22,.6);h.rate=.8;let t=0;const o=h.orbit(()=>P().pos,{a:PI+.75,da:-.42,r:6.6,dr:.28,y:.75,dy:.32,ly:2.15,fov:50});for(;;){if(document.getElementById('cinema').hidden)break;o();yield}h.rate=.7;for(;;){o();yield}}})),
 // 首领亮相：低机位慢慢推近
 ...each('foe',l=>({level:l,arena:true,*run(){h.bare();h.stage(27);h.soft();P().body.root.visible=false;B().timer=.35;B().skill=0;const o=h.orbit(()=>B().pos,{a:PI+.55,da:-.16,r:8.6,dr:-.55,y:.8,dy:.25,ly:2.9,fov:48});for(;;){o();yield}}})),
 // 首领放大招，翻滚躲开后贴上去连斩（游戏原本的镜头和界面）
 ...each('duel',l=>({level:l,arena:true,*run(){h.soft(.3,.5);h.stage(l===3?5:9);B().hp=B().cap*.96;P().en=20;yield* h.wait(.3);yield* h.dodge('d',l===3?-.1:.34);for(;;){h.keep();h.press();B().hp=Math.max(B().hp,B().cap*.7);yield}}})),
 // 绝技：侧面机位，出招时放慢，打倒首领
 ...each('ult',l=>({level:l,arena:true,*run(){h.bare();h.soft();document.getElementById('veil').style.visibility='hidden';h.stage([0,6.5,6,10.5,5.5,10.5,6.5,6][l]);P().en=100;B().hp=l===7?B().cap*.95:40;const o=h.orbit(()=>h.mid(.55),{a:PI/2+.5,da:-.2,r:9.6,dr:-.35,y:1.5,dy:.25,ly:2.4,fov:52});yield* h.wait(.35,o);h.face();h.tap('q');h.rate=.55;yield* h.wait(2.3,o);h.rate=.75;for(;;){o();if(l===7){h.keep();B().timer=1}yield}}})),
 // 连斩近景
 ...each('combo',l=>({level:l,arena:true,*run(){h.bare();h.soft();h.stage(4.6);B().hp=B().cap*.9;const o=h.orbit(()=>h.mid(.5),{a:PI/2+.9,da:-.34,r:7.6,y:1.4,dy:.15,ly:2.3,fov:52});for(;;){o();h.keep();B().timer=1;B().hp=Math.max(B().hp,B().cap*.7);if(d2(P().pos,B().pos)>5){h.free('j');h.hold('w')}else{h.free('w');h.hold('j')}yield}}})),
 // 举盾弹开：挨打前一瞬间防御，首领愣住，接着连斩
 parry:{level:1,arena:true,*run(){h.soft(.3,.5);h.stage(4.2);B().hp=B().cap*.95;P().en=30;yield* h.wait(.25);B().skill=1;B().timer=0;while(!B().action)yield;const a=B().action;while(a.remaining>a.t/2+.16&&B().action===a){h.keep();yield}h.hold('k');yield* h.wait(.5);h.free('k');for(;;){h.keep();h.press();B().hp=Math.max(B().hp,B().cap*.7);yield}}},
 // 雷神双爪轰让星尘停住，接着连斩
 stun:{level:6,arena:true,*run(){h.soft(.3,.5);h.stage(8);B().hp=B().cap*.98;P().en=100;yield* h.wait(.35,()=>{B().timer=1});h.tap('q');yield* h.wait(1);for(;;){h.press();h.keep();B().hp=Math.max(B().hp,B().cap*.6);yield}}},
 // 进入第二阶段：血量过半，首领跳开再放招
 phase:{level:4,arena:true,*run(){h.soft(.3,.5);h.stage(4.4);B().hp=B().cap*.5+14;P().en=30;yield* h.wait(.5);h.hold('j');while(!B().enraged)yield;h.free('j');yield* h.wait(1.2,h.keep);yield* h.dodge('a');for(;;){h.keep();h.press();yield}}},
 // 基础形态和绝技“登龙剑 · 破天”
 base:{level:1,arena:true,*run(){h.soft(.3,.5);h.stage(6);yield* h.wait(.3);h.tap('f');yield* h.wait(.7,()=>{h.keep();B().timer=1});P().en=72;while(P().en<100){h.press();h.keep();B().timer=1;yield}h.free('j','w');while(P().remaining)yield;h.tap('q');for(;;){h.keep();B().timer=1;yield}}},
 // 第七层结尾：铠甲裂开，收剑举盾，救出善心
 heart:{level:7,arena:true,*run(){h.soft(.3,.45);h.stage(4.6);B().hp=B().cap*.15+20;yield* h.wait(.4);h.hold('j');let n=0;while(A.snapshot.state!=='heart'&&n++<150){h.keep();B().timer=1;yield}h.free('j');yield* h.wait(1.9);h.hold('w');while(d2(P().pos,B().pos)>5)yield;h.free('w');h.hold('k');for(;;)yield}},
 // 结尾：正面，上方留出放字的位置
 final:{level:7,arena:true,*run(){h.bare();B().body.root.visible=false;h.stage(22,PI);const o=h.orbit(()=>P().pos,{a:PI+.36,da:-.045,r:8.8,dr:-.05,y:1,ly:3.5,fov:46});yield* h.wait(.2,o);for(;;){o();B().timer=1;yield}}},
 // 全身展示：七种形态依次出现时用
 ...each('pose',l=>({level:l,arena:true,*run(){h.bare();B().body.root.visible=false;h.stage(22,PI);const o=h.orbit(()=>P().pos,{a:PI+.75,da:-.32,r:6.4,dr:-.12,y:.8,dy:.28,ly:2.2,fov:46});yield* h.wait(.2,o);for(;;){o();B().timer=1;yield}}}))
}}
})()

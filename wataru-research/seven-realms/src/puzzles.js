import * as T from 'three';

// The visible state follows the rules immediately. Animations never gate input.
const TAU=Math.PI*2, sin=Math.sin, cos=Math.cos;
const GOLD=0xffbe43, SUN=0xffef9a, MILK=0xfff9de, NIGHT=0x172657, NAVY=0x263f82,
      SKY=0x50caff, CYAN=0x46fff1, TEAL=0x10bcae, JADE=0x72ffd2, CORAL=0xff6352,
      IRIS=0xb887ff, ROSE=0xff73ac, ICE=0xc8eeff, LIME=0x95dd62;
const up=new T.Vector3(0,1,0), v=(x,y,z)=>new T.Vector3(x,y,z);
const ease=(x,y,dt,k=7)=>T.MathUtils.damp(x,y,k,dt);
const nms=['一','二','三','四','五','六','七','八'];

// Small state graphs. Hints walk the graph from the current state, never assume
// a fresh run. Kept within the hint callback, not the render loop.
function path(start,goal,actions){
  const todo=[[start,[]]],seen=new Set([JSON.stringify(start)]);
  for(const [state,route] of todo){
    if(goal(state))return route;
    for(const [id,next] of actions(state)){
      const key=JSON.stringify(next);if(seen.has(key))continue;
      seen.add(key);todo.push([next,route.concat([id])]);
    }
  }
  return null;
}

export function createPuzzle(scene,level,api){
  if(!Number.isInteger(level)||level<1||level>7)throw new RangeError('界层 1–7');
  const root=new T.Group();root.name='创界山 · '+level+' · 机关';scene.add(root);
  const points=[],stations=[],ticks=[],labels=[],geo=new Map(),batches=new Map(),paints=new Map();
  let timer=0,closed=false,solved=false,winAge=-1,rule,flashes=[];
  const group=(parent,x=0,y=0,z=0)=>{
    const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;
  };
  // All ornaments, petals and light trails use instanced primitives. The small
  // transform nodes below never generate separate WebGL draw calls.
  function primitive(type){
    if(geo.has(type))return geo.get(type);
    let g;
    switch(type){
      case 'cyl':g=new T.CylinderGeometry(1,1,1,24);break;
      case 'taper':g=new T.CylinderGeometry(.72,1,1,12);break;
      case 'cone':g=new T.ConeGeometry(1,1,8);break;
      case 'orb':g=new T.SphereGeometry(1,16,10);break;
      case 'ring':g=new T.TorusGeometry(1,.045,6,40);break;
      case 'rim':g=new T.TorusGeometry(1,.13,8,32);break;
      case 'gem':g=new T.OctahedronGeometry(1,0);break;
      case 'box':g=new T.BoxGeometry();break;
      case 'star':case 'moon':case 'heart':{
        const s=new T.Shape();
        if(type==='star'){
          for(let j=0;j<10;j++){
            const a=j*Math.PI/5,r=j%2 ? .465:1;
            s[j?'lineTo':'moveTo'](r*sin(a),r*cos(a));
          }
        }else if(type==='moon'){
          s.moveTo(.51,.91);s.bezierCurveTo(-.35,.54,-.22,-.64,.8,-.55);
          s.bezierCurveTo(.06,-1.46,-1.06,-.76,-.92,.16);
          s.bezierCurveTo(-.87,.88,-.01,1.17,.51,.91);
        }else{
          s.moveTo(0,-.88);s.bezierCurveTo(-1.61,.22,-.67,1.39,0,.65);
          s.bezierCurveTo(.67,1.39,1.61,.22,0,-.88);
        }
        s.closePath();
        g=new T.ExtrudeGeometry(s,{depth:.23,bevelEnabled:true,bevelThickness:.045,bevelSize:.044,bevelSegments:2,curveSegments:12});
        g.translate(0,0,-.115);break;
      }
    }
    geo.set(type,g);return g;
  }
  function item(parent,type,c,x,y,z,w,h=w,d=w,finish='enamel'){
    const key=type+'/'+finish;
    if(!batches.has(key))batches.set(key,{type,finish,items:[]});
    const o=group(parent,x,y,z);o.scale.set(w,h,d);o.ink=c;
    batches.get(key).items.push(o);return o;
  }
  const disk=(g,x,y,z,r,h,c,f)=>item(g,'cyl',c,x,y,z,r,h,r,f);
  const jewel=(g,x,y,z,r,c)=>item(g,'gem',c,x,y,z,r,r*1.58,r);
  function ring(g,x,y,z,r,c,vertical=false,f='enamel',fat=false){
    const o=item(g,fat?'rim':'ring',c,x,y,z,r,r,r,f);
    if(!vertical)o.rotation.x=-Math.PI/2;return o;
  }
  function strut(g,a,b,r,c,f='enamel',type='cyl'){
    const A=v(...a),B=v(...b),delta=B.clone().sub(A);
    const o=item(g,type,c,(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2,r,delta.length(),r,f);
    o.quaternion.setFromUnitVectors(up,delta.normalize());return o;
  }
  function paint(f){
    if(!paints.has(f)){
      const m=f==='glow'?new T.MeshBasicMaterial():
        f==='glass'?new T.MeshBasicMaterial({transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide}):
        new T.MeshStandardMaterial({metalness:.22,roughness:.4});
      paints.set(f,m);
    }
    return paints.get(f);
  }
  function freeze(){
    for(const b of batches.values()){
      b.draw=new T.InstancedMesh(primitive(b.type),paint(b.finish),b.items.length);
      b.draw.frustumCulled=false;b.draw.instanceMatrix.setUsage(T.DynamicDrawUsage);
      b.draw.name='机关 · '+b.type+' · '+b.finish;root.add(b.draw);
    }
  }
  const inv=new T.Matrix4(),temp=new T.Matrix4(),rgb=new T.Color();
  function upload(){
    root.updateWorldMatrix(true,true);inv.copy(root.matrixWorld).invert();
    for(const b of batches.values()){
      let colors=false;
      b.items.forEach((o,i)=>{
        b.draw.setMatrixAt(i,temp.multiplyMatrices(inv,o.matrixWorld));
        if(o.cached!==o.ink){
          o.cached=o.ink;b.draw.setColorAt(i,rgb.setHex(o.ink));colors=true;
        }
      });
      b.draw.instanceMatrix.needsUpdate=true;
      if(colors)b.draw.instanceColor.needsUpdate=true;
    }
  }
  function tag(parent,x,y,z,width=2.2){
    if(typeof document==='undefined')return ()=>{};
    const canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=144;
    const ctx=canvas.getContext('2d');if(!ctx)return ()=>{};
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const mat=new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
    const badge=new T.Sprite(mat);badge.position.set(x,y,z);badge.scale.set(width,width*.28125,1);
    badge.renderOrder=3;parent.add(badge);labels.push(badge);
    let last='';
    return (text,highlight=false)=>{
      if(last===text+highlight)return;last=text+highlight;
      ctx.clearRect(0,0,512,144);ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(8,8,496,128,52);else ctx.rect(8,8,496,128);
      ctx.fillStyle=highlight?'#0a515c':'#142954';ctx.fill();
      ctx.lineWidth=7;ctx.strokeStyle=highlight?'#84ffe4':'#ffd67e';ctx.stroke();
      ctx.font='bold 74px "Microsoft YaHei","PingFang SC",sans-serif';
      ctx.fillStyle='#fff8db';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(text,256,77,442);map.needsUpdate=true;
    };
  }
  // Gilded basalt sockets visually unify the seven mechanisms; each includes
  // a ground halo that changes size at exactly the host's interaction radius.
  function socket(g,r=1){
    disk(g,0,.087,0,1.11*r,.16,NIGHT);
    disk(g,0,.183,0,1.049*r,.085,GOLD);
    item(g,'taper',NAVY,0,.316,0,r,.216,r);
    disk(g,0,.437,0,.813*r,.06,NIGHT);
    ring(g,0,.474,0,.783*r,GOLD);
    for(let j=0;j<8;j++){
      const a=TAU*j/8;
      item(g,'gem',SUN,.91*r*sin(a),.3,.91*r*cos(a),.12*r,.112,.12*r);
    }
  }
  function station(x,z,label,r=1){
    const g=group(root,x,0,z),i=points.length,p={x,z,label,active:true,done:false};
    points.push(p);socket(g,r);
    const halo=ring(g,0,.102,0,1.363*r,SUN,false,'glow');
    const cursor=group(g);for(let j=0;j<4;j++){
      const pivot=group(cursor);pivot.rotation.y=TAU*j/4;
      item(pivot,'gem',SUN,0,.113,1.557*r,.137,.06,.294,'glow');
    }
    const station={p,g,halo,cursor,r,f:0};stations.push(station);
    ticks.push((dt,t,player)=>{
      const near=p.active && Math.hypot(player.x-x,player.z-z)<2.7;
      const ft=station.f=Math.max(0,station.f-dt*1.65);
      halo.ink=p.done||solved?CYAN:near?MILK:GOLD;
      const size=r*(1.32+(near ? .13:.034)*sin(t*4+i)+ft*.366);
      halo.scale.setScalar(size);
      cursor.rotation.y=t*(near ? .86:.118)+i;
      cursor.scale.setScalar(near?1.063:p.active ? .884:.001);
    });
    return station;
  }
  function msg(text,tone='switch'){api.sfx(tone);api.say(text);}
  function complete(text){
    if(solved)return;
    solved=true;winAge=0;
    for(const p of points){p.active=false;p.done=true;}
    api.sfx('ok');api.say(text);api.solve();
  }
  function groundPath(a,b,c=GOLD,r=.063,y=.101){
    return strut(root,[a[0],y,a[1]],[b[0],y,b[1]],r,c,'glow');
  }
  function arrow(a,b,t=.59,c=SUN,h=.16){
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
    const x=a[0]+t*dx,z=a[1]+t*dz;
    const g=group(root,x,h,z);g.rotation.y=Math.atan2(dx,dz);
    return [-1,1].map(k=>strut(g,[.29*k,0,-.242],[0,0,.122],.08,c,'glow'));
  }
  function lane(a,b,y=.24,count=3){
    const beads=Array.from({length:count},()=>item(root,'orb',MILK,0,y,0,.103,.103,.103,'glow'));
    const state={on:false};
    ticks.push((_,time)=>{
      beads.forEach((o,i)=>{
        const f=(time*.42+i/count)%1;
        o.position.set(a[0]+(b[0]-a[0])*f,y+.034*sin(f*TAU),a[1]+(b[1]-a[1])*f);
        o.scale.setScalar(state.on ? .101:.0001);
      });
    });
    return state;
  }
  function stars(g,r,n=6,y=.5,c=SUN){
    for(let j=0;j<n;j++){
      const a=TAU*j/n;
      const o=item(g,'star',c,r*sin(a),y,r*cos(a),.17,.17,.17,'glow');
      o.rotation.x=-Math.PI/2;
    }
  }
  const hooks={};

  hooks[1]=()=>{
    const weights=[1,2,4,5],sent=[false,false,false,false],plates=[],coins=[];
    const stand=group(root,0,0,-4);
    socket(stand,1.7);
    item(stand,'taper',NAVY,0,1.977,0,.786,3.114,.786);
    for(let j=0;j<5;j++)ring(stand,0,.7+.55*j,0,.799-.036*j,GOLD);
    // Lion crest at a carnival balance's fulcrum.
    const lion=group(stand,0,3.64,.59);
    for(let i=0;i<12;i++){
      const a=TAU*i/12;
      const stone=jewel(lion,.806*sin(a),.806*cos(a),0,.347,i%2?CORAL:GOLD);
      stone.rotation.z=-a;
    }
    item(lion,'orb',GOLD,0,0,.182,.91,.91,.622);
    for(const s of [-1,1]){
      const ear=jewel(lion,s*.691,.66,.271,.252,SUN);ear.rotation.z=-s*.56;
      item(lion,'orb',NIGHT,s*.332,.119,.739,.093,.157,.07);
      item(lion,'orb',MILK,s*.156,-.19,.767,.244,.18,.093);
    }
    item(lion,'gem',NIGHT,0,-.082,.892,.147,.103,.075);
    const bar=group(stand,0,3.689,0);
    item(bar,'box',GOLD,0,0,0,13.89,.273,.432);
    item(bar,'box',CORAL,0,0,.218,13.718,.119,.051);
    for(let i=-5;i<=5;i++){
      const flag=item(bar,'cone',i%2?SKY:CORAL,i,-.401,0,.329,.539,.19);
      flag.rotation.z=Math.PI;
    }
    for(const s of [-1,1]){
      const swing=group(bar,s*6.217,0,0);
      jewel(swing,0,.074,0,.319,SUN);
      for(const u of [-1,1])for(const w of [-1,1]){
        strut(swing,[0,0,0],[u*1.181,-1.866,w*.816],.042,SUN);
      }
      disk(swing,0,-1.977,0,1.591,.19,NAVY);
      ring(swing,0,-1.879,0,1.563,GOLD);
      plates.push({swing,badge:tag(swing,0,.932,0,2.748)});
    }
    const marks=weights.map((w,i)=>{
      const {g}=station([-9,-3,3,9][i],5.3,'移星石');
      const top=group(g,0,1.504,0);
      const fill=item(top,'star',SUN,0,0,0,.715,.715,.67);
      ring(top,0,0,0,.799,GOLD,true,'enamel',true);
      ring(top,0,0,0,.965,NAVY,true);
      const badge=tag(g,0,2.978,0,2.46);
      const coin=item(stand,'star',GOLD,0,1.9,0,.382,.382,.382);
      coins.push(coin);
      stars(g,.624,w);
      return {g,fill,badge,top};
    });
    const right=()=>weights.reduce((s,w,i)=>s+(sent[i]?w:0),0);
    const refresh=()=>{
      const r=right();plates[0].badge('左盘 '+(12-r),r===6);plates[1].badge('右盘 '+r,r===6);
      marks.forEach(({fill,badge},i)=>{
        fill.ink=sent[i]?CYAN:SUN;badge(weights[i]+' 星 '+(sent[i]?'→':'←'),sent[i]);
        points[i].label='把 '+weights[i]+' 星移到'+(sent[i]?'左':'右')+'盘';
        points[i].done=sent[i];
      });
    };
    refresh();
    ticks.push((dt,t)=>{
      bar.rotation.z=ease(bar.rotation.z,(6-right())*.025,dt,5);
      plates.forEach(({swing})=>swing.rotation.z=-bar.rotation.z);
      coins.forEach((o,i)=>{
        const side=sent[i]?1:-1;
        const x=side*6.217*cos(bar.rotation.z)+(i%2===0?-.499:.499);
        o.position.x=ease(o.position.x,x,dt,5);
        o.position.y=3.689+side*6.217*sin(bar.rotation.z)-1.396+.14*(i>>1)+.106*Math.abs(x-o.position.x);
        o.position.z=(i>>1) ? .542:-.491;
        marks[i].top.rotation.y=.294*sin(t*1.45+i);
      });
    });
    return {
      act(i){
        sent[i]=!sent[i];refresh();const r=right();
        if(r===6)return complete('两盘平衡！光之狮子唤醒了倾斜的乐园。');
        msg('左盘 '+(12-r)+'，右盘 '+r+'。'+(r<6?'左':'右')+'边还重些。');
      },
      objective:()=>'移星配平 · 左 '+(12-right())+' 右 '+right(),
      hint(){
        const mask=sent.reduce((v,s,i)=>v|(s<<i),0);
        const seq=path(mask,m=>m===9||m===6,m=>weights.map((w,i)=>[i,m^(1<<i)]));
        const i=seq[0];
        return '两盘各要 6 星。每座星台都能往返移动。先把 '+weights[i]+' 星移到'+(sent[i]?'左':'右')+'盘。';
      }
    };
  };

  hooks[2]=()=>{
    const colors=[CORAL,GOLD,SUN,LIME,SKY,IRIS];
    const positions=colors.map((_,i)=>[8.4*sin(TAU*i/6),8.4*cos(TAU*i/6)]);
    // Each press flips exactly two flowers, the current bud and its linked bud.
    const flip=(mask,i)=>mask^(1<<i)^(1<<((i+1)%6));
    let mask=0b010001;
    const lit=i=>Boolean(mask&(1<<i));
    const vines=positions.map((a,i)=>{
      const b=positions[(i+1)%6];groundPath(a,b,TEAL,.121,.147);arrow(a,b,.49,SUN,.255);
      return lane(a,b,.345);
    });
    const blooms=positions.map(([x,z],i)=>{
      const {g}=station(x,z,'翻转第'+nms[i]+'和第'+nms[(i+1)%6]+'花');
      item(g,'taper',TEAL,0,.984,0,.176,1.032,.176);
      for(const s of [-1,1]){
        const leaf=item(g,'orb',LIME,.463*s,.843,0,.586,.128,.28);leaf.rotation.z=.542*s;
      }
      const petals=[];
      for(let j=0;j<8;j++){
        const r=group(g,0,1.138,0);r.rotation.y=TAU*j/8;
        const arm=group(r,0,0,.103);arm.rotation.x=-1.07;
        item(arm,'orb',colors[i],0,0,.575,.418,.227,.729);
        item(arm,'orb',MILK,0,.17,.307,.212,.074,.318);
        petals.push(arm);
      }
      const ovary=item(g,'orb',GOLD,0,1.393,0,.467,.379,.467);
      const spark=item(g,'star',SUN,0,1.812,.093,.267,.267,.267,'glow');
      return {g,petals,ovary,spark,badge:tag(g,0,2.975,0,2.096)};
    });
    const altar=group(root);socket(altar,1.58);
    const fruit=group(altar,0,1.38,0);
    item(fruit,'orb',CORAL,0,0,0,.711,.891,.711);
    ring(fruit,0,0,0,.865,GOLD,true);
    for(let j=0;j<6;j++){
      const r=group(fruit);r.rotation.y=TAU*j/6;
      jewel(r,0,.654,.245,.215,GOLD).rotation.x=.721;
    }
    for(const side of [-1,1])for(let j=0;j<4;j++){
      const f=jewel(fruit,side*(.825+.264*j),.215+j*.216,0,.438-j*.042,j%2?SUN:GOLD);
      f.rotation.z=-side*(.911-j*.09);f.scale.y=.85;
    }
    const number=()=>points.filter(p=>p.done).length;
    function refresh(){
      blooms.forEach((b,i)=>{
        const on=lit(i);points[i].done=on;vines[i].on=on;
        b.badge(nms[i]+' · '+(on?'开':'合'),on);
        b.ovary.ink=on?GOLD:NAVY;b.spark.scale.setScalar(on ? .279:.001);
      });
    }
    refresh();
    ticks.push((dt,t)=>{
      blooms.forEach((b,i)=>{
        for(const p of b.petals)p.rotation.x=ease(p.rotation.x,lit(i)?-.139:-1.208,dt,8.6);
        b.spark.rotation.y=.39*sin(t*2+i);
      });
      fruit.position.y=ease(fruit.position.y,1.346+number()*.138+.137*sin(t*1.7),dt);
      fruit.rotation.y=.45*sin(t);
    });
    return {
      act(i){
        mask=flip(mask,i);refresh();
        if(mask===63)return complete('六朵花同时盛开！凤凰果实点亮了虹之蕾。');
        msg('第'+nms[i]+'花和第'+nms[(i+1)%6]+'花一同翻转。已开 '+number()+'/6。');
      },
      objective:()=>'沿藤翻转两花 · 已开 '+number()+'/6',
      hint(){
        const next=path(mask,m=>m===63,m=>colors.map((_,i)=>[i,flip(m,i)]))[0];
        return '每次都会把这朵和箭头指向的下一朵同时翻转。已开的也能按。现在试第'+nms[next]+'花。';
      }
    };
  };

  function sword(g,scale=1){
    const h=group(g);h.scale.setScalar(scale);
    const blade=item(h,'gem',ICE,0,0,0,.279,1.54,.113);
    item(h,'box',SKY,0,.043,.085,.055,1.486,.06,'glow');
    item(h,'box',GOLD,0,1.019,0,1.418,.145,.225);
    for(const s of [-1,1])jewel(h,.667*s,1.078,0,.179,GOLD).rotation.z=-s*.378;
    disk(h,0,1.391,0,.101,.755,NAVY);
    for(let j=0;j<4;j++)ring(h,0,1.17+.146*j,0,.116,GOLD);
    jewel(h,0,1.901,0,.184,CORAL);jewel(h,0,1.019,.154,.21,CYAN);
    return h;
  }

  hooks[3]=()=>{
    const ps=[[-12.8,5],[-6.5,5],[-6.5,-4.5],[3.3,-4.5],[3.3,5],[11.8,5]];
    const src=group(root,ps[0][0],0,ps[0][1]);
    socket(src,1.24);tag(src,0,3.197,0,2.692)('圣泉');
    for(let j=-1;j<=1;j++){
      const c=jewel(src,.484*j,1.579-.292*Math.abs(j),0,.691-.224*Math.abs(j),j===0?CYAN:SKY);
      c.rotation.z=-.355*j;
    }
    const dst=group(root,ps[5][0],0,ps[5][1]);socket(dst,1.34);
    const blade=sword(dst);blade.rotation.z=-.19;blade.position.y=.758;
    const goal=ring(dst,0,.578,0,1.09,IRIS);tag(dst,0,4.371,0,2.82)('剑王之剑');
    const armNames=['东','南','西','北'],angles=[1,2,0,1],target=[2,0,1,3];
    const joints=angles.map((turn,i)=>{
      const {g}=station(...ps[i+1],'转动第'+nms[i]+'水闸',1.272);
      disk(g,0,.543,0,.846,.109,NAVY);
      const rotor=group(g);rotor.rotation.y=-turn*Math.PI/2;
      const flow=[];
      for(let j=0;j<2;j++){
        const r=group(rotor);r.rotation.y=-j*Math.PI/2;
        for(const side of [-1,1])item(r,'box',GOLD,.712,.683,.218*side,1.294,.198,.112);
        flow.push(item(r,'box',SKY,.587,.757,0,1.511,.122,.298,'glow'));
        item(r,'gem',SUN,1.315,.724,0,.279,.25,.274);
      }
      disk(g,0,.862,0,.324,.347,GOLD);const crystal=jewel(g,0,1.302,0,.388,CYAN);
      return {rotor,flow,crystal,badge:tag(g,0,2.414,0,2.46)};
    });
    const canals=ps.slice(1).map((b,i)=>{
      const a=ps[i],h=a[0]===b[0];
      const left=h ? .31:0,side=h?0:.31;
      [-1,1].forEach(s=>groundPath([a[0]+s*left,a[1]+s*side],[b[0]+s*left,b[1]+s*side],GOLD,.072,.101));
      const run=groundPath(a,b,SKY,.224,.137);
      const sign=arrow(a,b,.48,SUN,.407);
      return {run,sign,stream:lane(a,b,.459)};
    });
    let depth=0;
    const ports=i=>armNames[angles[i]%4]+'、'+armNames[(angles[i]+1)%4];
    function refresh(){
      depth=0;
      while(depth<4&&angles[depth]%4===target[depth])depth++;
      joints.forEach(({flow,badge,crystal},i)=>{
        const on=i<depth;points[i].done=on;
        crystal.ink=on?CYAN:i===depth?CORAL:IRIS;
        for(const o of flow)o.ink=on?CYAN:SUN;
        badge(nms[i]+' '+ports(i),on);
      });
      canals.forEach(({run,sign,stream},i)=>{
        stream.on=i<=depth;run.ink=i<=depth?SKY:NAVY;
        sign.forEach(o=>o.ink=i<=depth?MILK:GOLD);
      });
      goal.ink=depth===4?CYAN:IRIS;
    }
    refresh();
    ticks.push((dt,t)=>{
      joints.forEach(({rotor,crystal},i)=>{
        rotor.rotation.y=ease(rotor.rotation.y,-angles[i]*Math.PI/2,dt,13);
        crystal.rotation.y=t*.71+i;
      });
      blade.position.y=ease(blade.position.y,solved?2.108+.082*sin(t*3):.774,dt,4.2);
    });
    return {
      act(i){
        const before=depth;angles[i]++;refresh();
        if(depth===4)return complete('泉水穿过四座水闸，剑王之剑重现锋芒！');
        msg('第'+nms[i]+'闸朝'+ports(i)+'。水流到第'+nms[depth]+'闸。',depth>before?'ok':'switch');
      },
      objective:()=>'旋转双口水闸，引水入剑 · '+depth+'/4',
      hint(){
        const i=depth,steps=(target[i]+4-angles[i]%4)%4;
        return '看蓝色水流的尽头，把两只金色闸口转向来水和去水的槽。第'+nms[i]+'闸还需转 '+steps+' 次。';
      }
    };
  };

  hooks[4]=()=>{
    const ids=[0,1,2,1,2,0],name=['弯月','六芒雪','晨星'];
    let open=[],hits=0;
    const mirrors=ids.map((kind,i)=>{
      const {g}=station((i%3-1)*7.92,i<3?4.932:-5.044,'照亮第'+nms[i]+'面镜',1.143);
      const panel=group(g,0,2.116,0);
      for(const s of [-1,1]){
        const wing=jewel(g,s*.969,1.131,0,.325,SKY);
        wing.scale.y=.941;wing.rotation.z=-s*.25;
      }
      const outer=ring(panel,0,0,0,1.176,GOLD,true,'enamel',true);
      const plate=disk(panel,0,0,0,1.122,.22,NAVY);plate.rotation.x=Math.PI/2;
      ring(panel,0,0,.117,1.011,ICE,true,'glow');
      const shape=group(panel,0,0,.202);
      if(kind===1){
        for(let j=0;j<6;j++){
          const r=group(shape);r.rotation.z=j*TAU/6;
          strut(r,[0,0,0],[0,.811,0],.076,CYAN,'glow');
          for(const s of [-1,1])strut(r,[0,.391,0],[s*.215,.591,0],.055,ICE,'glow');
        }
      }else item(shape,kind===2?'star':'moon',kind===2?GOLD:SUN,0,0,0,.843);
      const cover=group(panel,0,0,.224);
      ring(cover,0,0,0,.567,SKY,true);
      item(cover,'gem',IRIS,0,0,0,.247,.498,.157);
      // Paired mirrors share the number of crystal drops under the frame.
      const drops=group(g,0,.619,.361);
      for(let j=0;j<=kind;j++)jewel(drops,(j-kind/2)*.375,.159,0,.155,ICE);
      return {shape,cover,outer,plate,panel,badge:tag(g,0,3.98,0,2.21)};
    });
    function refresh(){
      mirrors.forEach(({badge,plate,outer},i)=>{
        const p=points[i],show=p.done||open.includes(i);
        p.label=open.includes(i)&&open.length===1?'合上冰镜':'翻开第'+nms[i]+'面镜';
        p.active=!p.done;
        badge(show?name[ids[i]]:nms[i]+' · 冰镜',p.done);
        plate.ink=p.done?TEAL:NAVY;
        outer.ink=p.done?CYAN:show?(open.length>1?CORAL:SUN):GOLD;
      });
    }
    refresh();
    ticks.push((dt,t)=>{
      mirrors.forEach(({cover,shape,panel},i)=>{
        const show=points[i].done||open.includes(i);
        shape.scale.setScalar(ease(shape.scale.x,show?1:.0001,dt,13));
        cover.scale.setScalar(ease(cover.scale.x,show ? .0001:1,dt,13));
        panel.position.y=2.116+.074*sin(t*1.39+i*.768);
      });
    });
    return {
      act(i){
        if(open.length===2)open=[];
        if(open[0]===i){
          open=[];refresh();return msg('镜面重新合拢，已找回的记忆仍在。');
        }
        open.push(i);
        if(open.length===1){
          refresh();return msg('镜中是'+name[ids[i]]+'，再翻一面相同的镜。');
        }
        if(ids[open[0]]!==ids[i]){
          refresh();return msg('这两段记忆不同。翻下一面时它们会合上。','bad');
        }
        for(const n of open)points[n].done=true;
        hits++;open=[];refresh();
        if(hits===3)return complete('三对记忆重合，月光破开了冰封的幻象。');
        msg('记忆接上了！还剩 '+(3-hits)+' 对。','ok');
      },
      objective:()=>'翻开两面同图冰镜 · 已配对 '+hits+'/3',
      hint(){
        const pick=open.length===1?open[0]:points.findIndex(p=>!p.done);
        const mate=ids.findIndex((n,i)=>i!==pick&&n===ids[pick]);
        return '看看镜框下挂着几颗水晶。坠子数量相同的两面是一对。试试第'+nms[pick]+'和第'+nms[mate]+'面。';
      }
    };
  };

  hooks[5]=()=>{
    const names=['工坊','中转','星塔'],sizes=['','小','中','大'],radii=[0,.679,1.012,1.362];
    const colors=[0,SKY,ROSE,GOLD];
    let stacks=[[3,2,1],[],[]],hand=0,origin=-1;
    const towers=[-6.3,0,6.3].map((x,i)=>{
      const {g}=station(x,i===1?-2.76:2.04,'取最上层星环',1.512);
      disk(g,0,2.077,0,.167,3.288,NAVY);
      for(let j=0;j<5;j++)ring(g,0,.883+.59*j,0,.185,GOLD);
      jewel(g,0,3.801,0,.301,i===2?CYAN:GOLD);
      for(let j=0;j<12;j++){
        const spoke=group(g);spoke.rotation.y=TAU*j/12;
        item(spoke,'box',GOLD,0,.204,1.652,.299,.182,.297);
      }
      const light=ring(g,0,.463,0,1.448,i===2?CYAN:SKY,false,'glow');
      return {g,light,badge:tag(g,0,4.72,0,2.81)};
    });
    const hoops=[null,...[1,2,3].map(n=>{
      const g=group(root);
      ring(g,0,0,0,radii[n],colors[n],false,'enamel',true).scale.z*=2.1;
      for(const side of [-1,1])ring(g,0,side*.142,0,radii[n]*1.041,GOLD);
      for(let j=0;j<8;j++){
        const bar=group(g);bar.rotation.y=TAU*j/8;
        item(bar,'box',colors[n],0,0,radii[n]*.59,.164,.191,radii[n]*.785);
      }
      disk(g,0,0,0,.266,.245,NAVY);
      item(g,'star',MILK,0,0,radii[n]+.139,.254);
      return g;
    })];
    // A little brass cat marks the destination; the beacon is the only peg
    // whose cap carries a pair of ears and a luminous star.
    const cat=group(towers[2].g,0,3.847,0);
    item(cat,'orb',GOLD,0,0,0,.526,.417,.416);
    for(const s of [-1,1]){
      item(cat,'cone',GOLD,.319*s,.352,0,.187,.411,.209).rotation.z=-s*.21;
      item(cat,'orb',NIGHT,s*.193,.044,.38,.055,.088,.038);
      for(let j=0;j<2;j++)strut(cat,[s*.175,-.102,.401],[s*.603,-.067-j*.129,.395],.016,SUN);
    }
    item(cat,'gem',ROSE,0,-.048,.42,.078,.061,.029);
    const top=a=>a[a.length-1]||0;
    const legal=(peg,n)=>n&&(!top(peg)||n<top(peg));
    const goal=a=>a[2].length===3;
    const nexts=a=>{
      const moves=[];
      for(let i=0;i<3;i++)for(let j=0;j<3;j++){
        if(i===j||!legal(a[j],top(a[i])))continue;
        const b=a.map(x=>x.slice());b[j].push(b[i].pop());moves.push([[i,j],b]);
      }
      return moves;
    };
    function refresh(snap=false){
      towers.forEach(({g,light,badge},i)=>{
        const t=stacks[i],ok=hand?legal(t,hand):t.length;
        badge(names[i]+(i===2?' ★':''),i===2);
        light.ink=i===origin?SUN:ok?CYAN:CORAL;
        points[i].label=hand?(origin===i?'放回原处':'放下'+sizes[hand]+'环'):(t.length?'提起'+sizes[top(t)]+'环':'检查空塔');
        for(let j=0;j<t.length;j++){
          const h=hoops[t[j]];h.target=v(g.position.x,.879+.735*j,g.position.z);
          if(snap)h.position.copy(h.target);
        }
      });
      points[2].done=goal(stacks);
    }
    refresh(true);
    ticks.push((dt,t,player)=>{
      hoops.forEach((o,i)=>{
        if(!o)return;
        if(i===hand){
          const to=v(player.x,3.106+.119*sin(t*2),player.z);
          const length=Math.hypot(to.x,to.z);
          if(length>14){to.x*=14/length;to.z*=14/length;}
          o.target=to;
        }
        o.position.lerp(o.target,1-Math.exp(-8*dt));
        o.rotation.y=ease(o.rotation.y,i===hand ? .315*sin(t):0,dt);
      });
    });
    return {
      act(i){
        const peg=stacks[i];
        if(!hand){
          if(!peg.length)return msg('这是空塔。先从别处提起最上面一环。');
          hand=peg.pop();origin=i;refresh();return msg('提起'+sizes[hand]+'环。可以放在空塔或更大的环上。');
        }
        if(!legal(peg,hand))return msg('大环压不住小环。换一座塔，或原处放回。','bad');
        const reset=i===origin;peg.push(hand);hand=0;origin=-1;refresh();
        if(goal(stacks))return complete('三枚星环就位！小玉引出了冰牙白虎。');
        msg(reset?'放回原塔，重新选择。':'星环已归位，下一步提起顶部的环。',reset?'switch':'ok');
      },
      objective:()=>hand?'放下'+sizes[hand]+'环 · 只能放到空塔或大环上':'把三环移至猫星塔 · 大环在下',
      hint(){
        const base=stacks.map(a=>a.slice());
        if(hand)base[origin].push(hand);
        const seq=path(base,goal,nexts);
        if(!seq?.length)return '把手上的星环放回星塔。';
        const [i,j]=seq[0];
        if(hand&&i!==origin)return '先把这一环放回'+names[origin]+'。再将'+names[i]+'的顶环移到'+names[j]+'。';
        return '每次只能提起顶环。'+(hand?'把手上的'+sizes[hand]+'环放到'+names[j]+'。':'下一步，把'+names[i]+'的'+sizes[top(base[i])]+'环移到'+names[j]+'。');
      }
    };
  };

  hooks[6]=()=>{
    const pos=[[-7.5,5.6],[7.5,5.6],[-7.5,-4.1],[7.5,-4.1],[0,-10.9]];
    const routes=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3],[2,4],[3,4]];
    const beams=routes.map(([a,b],i)=>{
      const y=.11+i*.012;
      const thread=groundPath(pos[a],pos[b],SKY,.082,y);
      const sparks=lane(pos[a],pos[b],.31,4);
      return {thread,sparks};
    });
    const trail=[];
    const edge=(i,j)=>routes.findIndex(([a,b])=>a===i&&b===j||a===j&&b===i);
    const used=()=>trail.slice(1).reduce((mask,n,i)=>mask|(1<<edge(trail[i],n)),0);
    const here=()=>trail[trail.length-1];
    const goal=([mask,at])=>mask===255&&at===1;
    function nexts([mask,at]){
      const moves=[];
      for(let i=0;i<5;i++){
        const j=edge(at,i);
        if(j>=0&&!(mask&(1<<j)))moves.push([i,[mask|(1<<j),i]]);
      }
      return moves;
    }
    const nodes=pos.map(([x,z],i)=>{
      const {g}=station(x,z,'连向第'+nms[i]+'星');
      const star=item(g,'star',SKY,0,1.621,0,.801);
      const rim=ring(g,0,1.621,0,1.079,GOLD,true);
      for(let j=0;j<6;j++){
        const a=TAU*j/6;
        jewel(g,.718*sin(a),.71,.718*cos(a),.112,ICE);
      }
      return {star,rim,badge:tag(g,0,3.238,0,2.273)};
    });
    // Yellow whale, tail flukes and spray. The chart's crossing is just a
    // crossing, so no node or interaction can accidentally appear there.
    const whale=group(root,0,2.014,.707);
    item(whale,'orb',GOLD,0,0,0,1.598,.856,.846);
    item(whale,'orb',MILK,.277,-.235,0,1.294,.651,.755);
    for(const s of [-1,1]){
      item(whale,'orb',NIGHT,.921,.116,.673*s,.101,.139,.074);
      item(whale,'orb',GOLD,.076,-.291,.851*s,.633,.132,.281).rotation.z=.31;
    }
    const tail=group(whale,-1.137,.064,0);
    item(tail,'orb',GOLD,-.433,.118,0,.848,.424,.431).rotation.z=-.367;
    for(const s of [-1,1])item(tail,'orb',GOLD,-1.134,.525,s*.365,.337,.138,.566).rotation.y=-s*.611;
    const drop=[];
    for(let j=-1;j<=1;j++){
      drop.push(jewel(whale,.355+j*.287,1.121,0,.096,CYAN));
    }
    function refresh(){
      const mask=used(),at=here();
      const options=trail.length?nexts([mask,at]).map(x=>x[0]):[0];
      beams.forEach(({thread,sparks},i)=>{
        sparks.on=!!(mask&(1<<i));thread.ink=sparks.on?SUN:SKY;
      });
      nodes.forEach(({star,rim,badge},i)=>{
        const p=points[i],current=i===at,ok=options.includes(i);
        p.done=trail.includes(i)&&!current&&!nexts([mask,i]).length;
        p.label=current?'撤回上一步':!trail.length&&i===0?'从一星启航':'连向第'+nms[i]+'星';
        rim.ink=current?CORAL:ok?CYAN:NAVY;
        star.ink=current?GOLD:ok?CYAN:ICE;
        badge(current?nms[i]+' · 撤':i===0?'一 · 起':i===1?'二 · 终':nms[i]+' 星',ok);
      });
    }
    refresh();
    ticks.push((dt,t)=>{
      nodes.forEach(({star,rim},i)=>{
        star.position.y=rim.position.y=1.694+.12*sin(t*1.8+i);
        star.rotation.y=.324*sin(t+i);
      });
      whale.position.y=ease(whale.position.y,2.014+.18*sin(t*1.6)+(solved?1:0),dt);
      whale.rotation.y=-.344+.257*sin(t*.674);tail.rotation.z=.302*sin(2.8*t);
      drop.forEach((o,i)=>o.position.y=1.124+.231*sin(3*t+i*.71));
    });
    return {
      act(i){
        if(i===here()){
          trail.pop();refresh();return msg(trail.length?'已撤回一段，回到第'+nms[here()]+'星。':'航线已清空。从第一星出发。');
        }
        if(!trail.length&&i!==0)return msg('先找到标着「起」的第一星。','bad');
        if(trail.length){
          const e=edge(i,here());
          if(e<0)return msg('这两星之间没有航路。只能沿蓝线前进。','bad');
          if(used()&(1<<e))return msg('金线已经走过。在当前星再按一次可撤步。','bad');
        }
        trail.push(i);refresh();
        const state=[used(),here()];
        if(goal(state))return complete('航路完整！黄鲸找到了通向虹之祠的蓝星。');
        if(!path(state,goal,nexts))return msg('这条路会走到死角。在当前星按一次撤回。','bad');
        msg('已连 '+(trail.length-1)+'/8 段。沿蓝线继续，金线不能重走。','ok');
      },
      objective:()=>trail.length?'每条蓝线只走一次 · '+(trail.length-1)+'/8 段':'第一星启航，走遍蓝线到第二星',
      hint(){
        if(!trail.length)return '从第一星开始。走过的线变成金色。每条线只走一次，星星可以再访。';
        const n=path([used(),here()],goal,nexts);
        if(!n)return '回到第'+nms[here()]+'星，按 E 撤回一步，再查看提示。';
        return '从第'+nms[here()]+'星出发，下一站是第'+nms[n[0]]+'星。两线相交处不能换线。';
      }
    };
  };

  hooks[7]=()=>{
    const max=[8,5,3],initial=[8,0,0],names=['日','月','星'];
    const loc=[[-7.44,5.01],[7.44,5.01],[3.063,-7.972]];
    let sand=initial.slice(),last=-1,flow=0;
    const balanced=a=>a[0]===4&&a[1]===4;
    const pour=(a,i)=>{
      const j=(i+1)%3,b=a.slice(),n=Math.min(a[i],max[j]-a[j]);
      b[i]-=n;b[j]+=n;return b;
    };
    const tracks=loc.map((a,i)=>{
      const b=loc[(i+1)%3];
      groundPath(a,b,TEAL,.11,.113);arrow(a,b,.38);arrow(a,b,.67);
      return lane(a,b,.28,7);
    });
    const urns=loc.map(([x,z],i)=>{
      const {g}=station(x,z,'引沙 · '+names[i]+'→'+names[(i+1)%3],1.206);
      const hue=[GOLD,IRIS,SKY][i];
      disk(g,0,3.769,0,1.017,.161,NAVY);
      for(const y of [.586,3.672])ring(g,0,y,0,.991,GOLD,false,'enamel',true);
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2+Math.PI/4;
        disk(g,.942*sin(a),2.104,.942*cos(a),.065,3.041,GOLD);
      }
      for(const s of [-1,1]){
        const chamber=item(g,'cone',ICE,0,2.133+.752*s,0,.891,1.54,.891,'glass');
        if(s>0)chamber.rotation.x=Math.PI;
      }
      const fill=item(g,'cone',hue,0,.638,0,.738,1.34,.738);
      item(g,'heart',hue,0,3.124,.056,.388);
      ring(g,0,2.114,0,.209,hue,false,'glow',true);
      const sign=i===0?'orb':i===1?'moon':'star';
      item(g,sign,hue,0,4.164,0,.333);
      return {fill,hue,badge:tag(g,0,5.101,0,3.04)};
    });
    const shrine=station(0,.994,'收剑 · 救出伙伴',1.255);
    const blade=sword(shrine.g,1.042);blade.position.y=2.448;
    const scabbard=item(shrine.g,'taper',NAVY,0,.974,0,.415,1.117,.271);
    scabbard.rotation.z=Math.PI;
    ring(shrine.g,0,1.441,0,.429,GOLD);
    const mark=tag(shrine.g,0,5.107,0,3.886);
    const hearts=[-1,1].map(s=>item(shrine.g,'heart',IRIS,s*.875,2.18,0,.338));
    function refresh(){
      const ready=balanced(sand);
      shrine.p.active=ready;
      mark(ready?'放下剑':'日 四 · 月 四',ready);
      hearts.forEach((o,i)=>o.ink=sand[i]===4?ROSE:IRIS);
      urns.forEach(({badge},i)=>{
        points[i].done=sand[i]===(i===2?0:4);points[i].active=!ready;
        badge(names[i]+' '+sand[i]+' / '+max[i],points[i].done);
      });
    }
    refresh();
    ticks.push((dt,t)=>{
      flow=Math.max(0,flow-dt);
      tracks.forEach((o,i)=>o.on=last===i&&flow>0);
      urns.forEach(({fill},i)=>{
        const depth=Math.max(.0001,1.397*sand[i]/max[i]);
        fill.scale.y=ease(fill.scale.y,depth,dt,9);
        fill.position.y=.627+fill.scale.y*.5;
        fill.scale.x=fill.scale.z=ease(fill.scale.x,sand[i] ? .763:.0001,dt,11);
      });
      hearts.forEach((o,i)=>o.position.y=2.39+.175*sin(t*2+i)+(solved?1.117:0));
      blade.position.y=ease(blade.position.y,solved ? .357:2.431,dt,5);
      blade.rotation.y=.293*sin(1.21*t);
    });
    return {
      act(i){
        if(i===3){
          if(balanced(sand))return complete('剑已归鞘。善心平分，伙伴们走出了沙漏！');
          return msg('日和月各需要四份善心。');
        }
        const next=pour(sand,i),j=(i+1)%3,n=sand[i]-next[i];
        if(!n)return msg(sand[i]?'下一只沙漏已满。先从'+names[j]+'漏引走一些。':names[i]+'漏已经空了，换另一个试试。','bad');
        sand=next;last=i;flow=1.67;refresh();
        if(balanced(sand))return msg('日月各得四份！回中央把剑收入鞘中。','ok');
        msg(names[i]+'漏流向'+names[j]+'漏 '+n+' 份。日 '+sand[0]+'，月 '+sand[1]+'，星 '+sand[2]+'。');
      },
      objective:()=>balanced(sand)?'回中央放下剑，救出伙伴':'顺箭头倒沙 · 日、月各分四份',
      hint(){
        if(balanced(sand))return '善心已平分，回中央的剑台收剑，别去伤害伙伴。';
        const seq=path(sand,balanced,a=>names.map((_,i)=>[i,pour(a,i)]));
        if(!seq)return '按日、月、星顺序找能倒沙的沙漏。';
        const i=seq[0];
        return '每次倒到源头空或下一杯满。下一步去「'+names[i]+'」漏，把沙引到「'+names[(i+1)%3]+'」漏。';
      }
    };
  };

  rule=hooks[level]();
  const glints=Array.from({length:24},(_,i)=>item(root,'gem',i%2?SUN:JADE,0,-2,0,.001,.001,.001,'glow'));
  ticks.push((dt,t)=>{
    if(solved)winAge+=dt;
    glints.forEach((o,i)=>{
      const age=solved?winAge:flashes.length?timer-flashes[0].start:2;
      if(age>1.42){o.scale.setScalar(.0001);return;}
      const p=solved?points[i%points.length]:points[flashes[0].index];
      const f=age/1.42,a=TAU*i/17+f*1.736,r=.927+f*(solved?1.219:.738);
      o.position.set(p.x+cos(a)*r,.547+f*(2.723+(i%5)*.482),p.z+sin(a)*r);
      const size=.091*(1-f)*(solved?1.62:1);
      o.scale.set(size,size*2.017,size);
    });
  });
  freeze();
  function update(dt,time){
    if(closed)return;
    dt=Math.min(.11,Math.max(0,dt||0));
    timer+=dt;
    const player=api.player?.()||{x:0,z:18};
    for(const tick of ticks)tick(dt,Number.isFinite(time)?time:timer,player);
    upload();
  }
  update(0,0);
  return {
    points,update,
    interact(i){
      if(closed||solved||!Number.isInteger(i)||!points[i]?.active)return false;
      stations[i].f=1;flashes=[{index:i,start:timer}];rule.act(i);return true;
    },
    hint(){return solved?'机关已经解开。':rule.hint();},
    objective(){return solved?'机关已解开':rule.objective();},
    dispose(){
      if(closed)return;closed=true;root.removeFromParent();
      for(const {draw} of batches.values())draw.dispose();
      for(const g of geo.values())g.dispose();
      for(const m of paints.values())m.dispose();
      for(const badge of labels){badge.material.map.dispose();badge.material.dispose();}
      root.clear();ticks.length=0;
    }
  };
}

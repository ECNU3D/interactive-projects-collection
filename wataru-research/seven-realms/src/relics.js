import * as T from 'three';

// World-space mechanical miniatures. All geometry and text are local.
// Cardinal angles are clockwise as viewed from +Z, the side of the town square.
const TAU=2*Math.PI, Q=TAU/4, {sin,cos}=Math;
const INK=0x152646, BLUE=0x274780, COBALT=0x2063ad, BLACK=0x211e3d, STEEL=0x7194bd,
      HONEY=0xe99332, GOLD=0xffc759, PALE=0xffeda5, RUBY=0xd63b44, JADE=0x26d5c5,
      SKY=0x48bfff, ICE=0xc2fbff, MINT=0x85ffd2, WHITE=0xfff9da, PURPLE=0x9e62e4;
const palette=[0xff6754,0x4dbafd,0xffcc4a,0xba79ff],keys='甲乙丙丁',symbols='日月星云';
const point=(x,y,z)=>new T.Vector3(x,y,z);
const node=(g,x=0,y=0,z=0)=>{
  const a=new T.Group();a.position.set(x,y,z);g.add(a);return a;
};
const lerp=(x,b,t)=>x+(b-x)*t;
const ease=(x,b,dt,k=11)=>lerp(x,b,1-Math.exp(-dt*k));
const smooth=t=>t*t*(3-2*t);
const primitives=new Map();

// Only the small CPU-side primitive library is shared. Baked GPU resources have
// a single owner and can be disposed immediately when leaving a town.
function model(id){
  if(primitives.has(id))return primitives.get(id);
  let geo;
  switch(id){
    case 'box':geo=new T.BoxGeometry();break;
    case 'post':geo=new T.CylinderGeometry(1,1,1,12);break;
    case 'barrel':geo=new T.CylinderGeometry(1,1,1,24);break;
    case 'hip':geo=new T.CylinderGeometry(.63,1,1,8);break;
    case 'wall':geo=new T.CylinderGeometry(.76,1,1,18);break;
    case 'roof':geo=new T.CylinderGeometry(.36,1,1,6);break;
    case 'fan':geo=new T.CylinderGeometry(.33,1,1,4,1,false,Math.PI/4);break;
    case 'spire':geo=new T.ConeGeometry(1,1,8);break;
    case 'gem':geo=new T.OctahedronGeometry();break;
    case 'ball':geo=new T.SphereGeometry(1,12,8);break;
    case 'ring':geo=new T.TorusGeometry(1,.057,5,30);break;
    case 'band':geo=new T.TorusGeometry(1,.14,6,22);break;
    case 'star':case 'moon':case 'pointer':{
      const h=new T.Shape();
      if(id==='pointer'){
        h.moveTo(0,.97);h.lineTo(.17,.388);h.lineTo(.058,.443);
        h.lineTo(.053,-.24);h.lineTo(-.053,-.24);h.lineTo(-.058,.443);h.lineTo(-.17,.388);
      }else if(id==='moon'){
        h.moveTo(.54,.89);h.bezierCurveTo(-.44,.55,-.19,-.64,.846,-.472);
        h.bezierCurveTo(.209,-1.36,-1.028,-.857,-.967,.11);
        h.bezierCurveTo(-.905,.757,-.303,1.226,.54,.89);
      }else for(let i=0;i<10;i++){
        const r=i%2 ? .497:1;h[i?'lineTo':'moveTo'](r*sin(i*TAU/10),r*cos(i*TAU/10));
      }
      h.closePath();
      geo=new T.ExtrudeGeometry(h,{depth:.18,bevelEnabled:true,bevelThickness:.033,bevelSize:.022,bevelSegments:1,curveSegments:10});
      geo.translate(0,0,-.09);break;
    }
    default:throw new Error('Unknown relic primitive '+id);
  }
  primitives.set(id,geo);return geo;
}

// Bake all rigid subparts of a mechanical assembly into one indexed mesh per finish.
// The child objects that remain correspond to animated hinges, spindles and trim.
function studio(scene,x,y,z,name){
  const root=node(scene,x,y,z);root.name=name;
  const batches=new Map(),materials=new Map(),resources=[],badges=[];
  let disposed=false;
  const p=new T.Vector3(),n=new T.Vector3(),rgb=new T.Color(),mat=new T.Matrix4(),norm=new T.Matrix3();
  function part(parent,id,color,x,y,z,sx,sy=sx,sz=sx,euler=[],finish=0){
    let slots=batches.get(parent);
    if(!slots){slots=new Map();batches.set(parent,slots);}
    if(!slots.has(finish))slots.set(finish,{pos:[],col:[],nr:[],ind:[]});
    const {pos,col,nr,ind}=slots.get(finish);
    const g=model(id),a=g.attributes,k=pos.length/3;
    mat.compose(point(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(...euler)),point(sx,sy,sz));
    norm.getNormalMatrix(mat);rgb.setHex(color);
    for(let i=0;i<a.position.count;i++){
      p.fromBufferAttribute(a.position,i).applyMatrix4(mat);
      n.fromBufferAttribute(a.normal,i).applyNormalMatrix(norm);
      pos.push(p.x,p.y,p.z);nr.push(n.x,n.y,n.z);col.push(rgb.r,rgb.g,rgb.b);
    }
    if(g.index)for(let i=0;i<g.index.count;i++)ind.push(k+g.index.getX(i));
    else for(let i=0;i<a.position.count;i++)ind.push(k+i);
  }
  const box=(g,c,x,y,z,w,h,d,ro,f)=>part(g,'box',c,x,y,z,w,h,d,ro,f);
  const cyl=(g,c,x,y,z,r,h,ro,f)=>part(g,'post',c,x,y,z,r,h,r,ro,f);
  const band=(g,c,x,y,z,r,up=false,bold=false,f=0)=>part(g,bold?'band':'ring',c,x,y,z,r,r,r,up?[]:[Q],f);
  const gem=(g,c,x,y,z,r,f=0)=>part(g,'gem',c,x,y,z,r,r*1.41,r,[],f);
  const ball=(g,c,x,y,z,r,f=0)=>part(g,'ball',c,x,y,z,r,r,r,[],f);
  const star=(g,c,x,y,z,r,f=0)=>part(g,'star',c,x,y,z,r,r,r,[],f);
  function bake(){
    for(const [parent,slots] of batches)for(const [finish,data]of slots){
      const g=new T.BufferGeometry();
      for(const [k,arr]of [['position',data.pos],['normal',data.nr],['color',data.col]])g.setAttribute(k,new T.Float32BufferAttribute(arr,3));
      g.setIndex(data.ind);g.computeBoundingSphere();
      if(!materials.has(finish)){
        const m=finish===1?new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}):
          new T.MeshStandardMaterial({vertexColors:true,metalness:finish===2 ? .47:.105,roughness:finish===2 ? .319:.63});
        materials.set(finish,m);resources.push(m);
      }
      const o=new T.Mesh(g,materials.get(finish));o.name=name+' · '+(parent.name||'基座');
      parent.add(o);resources.push(g);
    }
    batches.clear();
  }
  function label(g,x,y,z,width,tall=false){
    if(typeof document==='undefined')return ()=>{};
    const canvas=document.createElement('canvas');canvas.width=tall?768:512;canvas.height=tall?260:132;
    const ctx=canvas.getContext('2d');if(!ctx)return ()=>{};
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const material=new T.SpriteMaterial({map,toneMapped:false,depthWrite:false,transparent:true});
    const sprite=new T.Sprite(material);sprite.scale.set(width,width*canvas.height/canvas.width,1);
    sprite.position.set(x,y,z);sprite.renderOrder=4;g.add(sprite);
    resources.push(map,material);badges.push(sprite);
    let old='';
    return (text,lit=false,subtitle='')=>{
      if(old===text+lit+subtitle)return;
      old=text+lit+subtitle;
      const w=canvas.width,h=canvas.height;
      ctx.clearRect(0,0,w,h);ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(7,7,w-14,h-14,tall?49:56);else ctx.rect(7,7,w-14,h-14);
      ctx.fillStyle=lit?'#053f48':'#122446';ctx.fill();ctx.lineWidth=8;
      ctx.strokeStyle=lit?'#75ffdb':'#ffda81';ctx.stroke();
      const write=(v,ry,size,ink)=>{ctx.fillStyle=ink;ctx.font='bold '+size+'px "Microsoft YaHei","PingFang SC",sans-serif';
        ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(v,w/2,ry,w-52);};
      if(tall){
        write(text,79,65,lit?'#88ffe9':'#ffdf83');write(subtitle,176,76,'#fffbea');
      }else write(text,70,68,'#fffcee');
      map.needsUpdate=true;
    };
  }
  function dispose(){
    if(disposed)return;disposed=true;root.removeFromParent();
    for(const r of resources)r.dispose();
    resources.length=0;root.clear();badges.length=0;
  }
  // Two overlapping vertex-faded shafts, capped by animated diamond sparks.
  function beam(g,y,color,r,h){
    const a=node(g,0,y,0),q=new T.CylinderGeometry(r,r*.58,h,16,1,true);
    const ca=new T.Color(color),rgba=[];
    for(let i=0;i<q.attributes.position.count;i++){
      rgba.push(ca.r,ca.g,ca.b,q.attributes.position.getY(i)>0?0:.637);
    }
    q.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
    const m=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,toneMapped:false});
    const light=new T.Mesh(q,m);light.position.y=h*.5;a.add(light);
    resources.push(q,m);
    const bits=node(a);
    for(let i=0;i<10;i++){
      const k=i*2.399,radius=(.427+.4*(i%3)*.46)*r;
      gem(bits,i%2?WHITE:color,radius*cos(k),(.15+i*.077)*h,radius*sin(k),.033+(i%3)*.013,1);
    }
    return (size,time)=>{
      a.visible=size>.003;if(!a.visible)return;
      a.scale.set(1,size*(.934+.066*sin(time*2)),1);
      bits.rotation.y=time*.837;bits.position.y=.068*sin(time*3);
    };
  }
  return {root,part,box,cyl,band,gem,ball,star,bake,label,badges,beam,dispose};
}

// Puzzle state transitions are pure. The hint finder and the play path use
// the very same transitions so an unexpected move cannot invalidate the hint.
function shortest(start,goal,actions){
  const todo=[[start,[]]],seen=new Set([String(start)]);
  for(const [a,steps]of todo){
    if(goal(a))return steps;
    for(const [choice,next]of actions(a)){
      const key=String(next);if(seen.has(key))continue;
      seen.add(key);todo.push([next,steps.concat(choice)]);
    }
  }
  return null;
}
const DIALS=[
  // Target glyphs, starting glyphs and clockwise quarter-turns per press.
  ['012','301',['100','010','001']],
  ['231','112',['110','011','001']],
  ['302','111',['130','013','001']],
  ['1302','3110',['1000','1100','0110','0011']],
  ['2130','0211',['1020','0102','2010','0201']],
  ['0312','1021',['1300','0130','0013','0001']],
  ['3210','1133',['1230','0321','0012','0003']]
];
const BELLS=[
  ['正序敲响','102',[0,1,2]],
  ['从右往左','2012',[3,2,1,0]],
  ['来回 · 不重复末音','210',[0,1,2,1,0]],
  ['每两个音互换','1302',[1,0,3,2]],
  ['先奇数位，再偶数位','302130',[0,2,4,1,3,5]],
  ['两端交替，右边先敲','13021',[4,0,3,1,2]],
  ['中间起，向外先左后右','1032013',[3,2,4,1,5,0,6]]
];
// A lock can only read *other* lanterns. Every legal move can thus be undone.
// Positive gate IDs require a flame; negative IDs require a dark lantern.
const LAMPS=[
  [0,[[3],[1],[]]],
  [0,[[],[1],[-1,2]]],
  [0,[[2,-3],[3],[]]],
  [0,[[-2,4],[],[1,-4],[2]]],
  [0,[[2],[3],[],[-2,1]]],
  [2,[[4],[-1,4],[1,-2,-4],[]]],
  [0,[[],[1],[-1,2],[-1,-2,3]]]
];
function dialState(level){
  const [want,begin,rule]=DIALS[level-1],rot=rule.map(s=>Array.from(s,Number));
  const next=(a,i)=>a.map((v,j)=>(v+rot[i][j])%4);
  const route=a=>shortest(a,s=>s.join('')===want,s=>rot.map((_,i)=>[i,next(s,i)]));
  return {initial:Array.from(begin,Number),target:Array.from(want,Number),rot,next,route};
}
function lampState(level){
  const [initial,locks]=LAMPS[level-1],target=(1<<locks.length)-1;
  const open=(a,i)=>locks[i].every(k=>!!(a&(1<<(Math.abs(k)-1)))===(k>0));
  const next=(a,i)=>open(a,i)?a^(1<<i):a;
  const route=a=>shortest(a,s=>s===target,s=>locks.map((_,i)=>[i,next(s,i)]));
  return {initial,locks,target,open,next,route};
}
function score(level){
  const [caption,marks,order]=BELLS[level-1];
  return {caption,marks:Array.from(marks,Number),sequence:order.map(j=>+marks[j])};
}

export function makeDevice(scene,site,level,type,done,api){
  const name=['星纹转盘','回音钟','灵灯锁'][type];
  if(!name||!Number.isInteger(level)||level<1||level>7)throw new RangeError('无效的机关或界层');
  const {root,part,box,cyl,band,gem,ball,star,label,bake,beam,badges,dispose:release}=
    studio(scene,site.x,site.y??0,site.z-4,name);
  const state=[dialState,score,lampState][type](level);
  const count=type===0?state.target.length:type===1?Math.max(...state.sequence)+1:state.locks.length;
  const slots=count===3?[[-2.03,1.239],[0,-2.237],[2.03,1.239]]:
    [[-1.564,1.557],[-2.147,-1.682],[1.568,-1.682],[2.134,1.557]];
  const points=slots.map(([x,z])=>({x:site.x+x,z:site.z-4+z,active:!done,done:!!done,label:''}));
  const motion=[],ready=points.map(()=>false),pulse=points.map(()=>0);
  let solved=!!done,gone=false,clock=0,near=-1,age=done?3:0;
  const base=slots.map(([x,z],i)=>{
    const g=node(root,x,0,z);
    part(g,'hip',INK,0,.13,0,.956,.249,.956);
    cyl(g,GOLD,0,.251,0,.812,.077,[],2);
    part(g,'hip',BLUE,0,.316,0,.795,.131,.795);
    for(let j=0;j<8;j++){
      let a=j*TAU/8;gem(g,j%2?GOLD:ICE,.869*sin(a),.13,.869*cos(a),.064);
    }
    const halo=node(g);band(halo,JADE,0,.078,0,1.064,false,false,1);
    const crown=node(g);
    for(let j=0;j<4;j++){
      const a=TAU*j/4;gem(crown,PALE,1.088*sin(a),.139,1.088*cos(a),.095,1);
    }
    const ok=node(g);band(ok,JADE,0,.371,0,.659,false,false,1);
    const rear=z<0;
    const tag=label(g,0,(type===0?2.812:3.038)+(rear ? .473:0),0,type===2?2.282:1.875);
    motion.push((dt,t)=>{
      halo.visible=!solved&&ready[i];halo.scale.setScalar(1+.034*sin(3.7*t+i)+.087*pulse[i]);
      crown.visible=!solved&&near===i;crown.rotation.y=t*1.492;ok.visible=points[i].done;
    });
    return {g,tag};
  });
  const win=beam(root,.133,PALE,1.09,3.297);
  const feedback=(text,tone='switch')=>{api.sfx?.(tone);api.say?.(text);};
  const finish=text=>{
    if(solved)return;
    solved=true;age=0;
    for(const p of points){p.active=false;p.done=true;}
    feedback(text,'ok');api.solve();
  };
  function glyph(g,n,c,x,y,z,r,f=1){
    if(n===0){
      ball(g,c,x,y,z,r*.561,f);band(g,c,x,y,z,r*.87,true,false,f);
    }else if(n===1)part(g,'moon',c,x,y,z,r,r,r,[],f);
    else if(n===2)star(g,c,x,y,z,r,f);
    else{
      ball(g,c,x,y+.019,z,r*.662,f);
      for(const u of [-1,1])ball(g,c,x+r*.579*u,y-.02,z,r*.472,f);
    }
  }
  function dial(){
    const {initial,target,rot,next,route}=state;
    let values=solved?[...target]:initial.slice(),turns=values.slice();
    const adjust=rot.map(row=>row.map((n,i)=>n?keys[i]+['','顺','半圈','逆'][n]:'').filter(Boolean).join(' '));
    const faces=base.map(({g},i)=>{
      cyl(g,GOLD,0,.726,0,.139,.712);
      for(const s of [-1,1]){
        const arm=node(g,.595*s,.899,0);arm.rotation.z=-s*.446;
        part(arm,'hip',BLUE,0,0,0,.179,1.118,.196);
        gem(arm,GOLD,0,.517,0,.183);gem(arm,JADE,0,.826,0,.089,1);
      }
      const disk=node(g,0,1.437,0);disk.rotation.x=-.28;
      part(disk,'barrel',BLUE,0,0,0,.908,.245,.908,[Q],2);
      band(disk,GOLD,0,0,.096,.903,true,false,2);
      band(disk,HONEY,0,0,.131,.524,true);
      for(let j=0;j<16;j++){
        const a=j*TAU/16,x=sin(a),y=cos(a);
        if(j%4===0)glyph(disk,j/4,palette[j/4],.704*x,.704*y,.149,.133);
        else box(disk,PALE,.744*x,.744*y,.147,.026,.077,.04,[0,0,-a],2);
      }
      const needle=node(disk,0,0,.189);
      needle.rotation.z=-turns[i]*Q;
      part(needle,'pointer',GOLD,0,0,0,.663,.635,.303,[],2);
      cyl(needle,GOLD,0,0,.056,.163,.126,[Q]);
      gem(needle,SKY,0,0,.18,.098,1);
      const flash=node(disk);
      band(flash,JADE,0,0,.152,.876,true,false,1);
      motion.push(dt=>{needle.rotation.z=ease(needle.rotation.z,-turns[i]*Q,dt,15);});
      return flash;
    });
    const match=()=>values.filter((v,i)=>target[i]===v).length;
    function refresh(){
      base.forEach(({tag},i)=>{
        const p=points[i];ready[i]=true;p.done=values[i]===target[i];faces[i].visible=p.done;
        p.label='转'+keys[i]+'盘 · '+adjust[i];tag(keys[i]+' '+symbols[values[i]]+'→'+symbols[target[i]],p.done);
      });
    }
    refresh();
    return {
      act(i){
        values=next(values,i);
        rot[i].forEach((n,j)=>{turns[j]+=n===3?-1:n;if(n)pulse[j]=1;});
        refresh();
        if(match()===count)return finish('所有指针均已对准，星纹盘解锁！');
        feedback(adjust[i]+'。纹盘相合 '+match()+'/'+count+'。');
      },
      hint(){
        const i=route(values)[0];
        return '牌上左边是当前纹，右边是目标。顺、逆各转一格。下一步转'+keys[i]+'盘，'+adjust[i]+'。';
      },
      objective:()=>'对准箭头右边的纹样 · '+match()+'/'+count
    };
  }
  function bell(){
    const {caption,marks,sequence}=state;
    let progress=solved?sequence.length:0,history=solved?sequence.slice():[];
    const scoreText=marks.map(j=>symbols[j]).join(' ');
    const board=label(root,0,4.716,-.751,4.687,true);
    const waves=base.map(({g,tag},i)=>{
      const hue=palette[i];
      for(const s of [-1,1]){
        cyl(g,RUBY,.721*s,1.371,0,.085,2.046);
        for(const y of [.461,.737,2.129])cyl(g,GOLD,.721*s,y,0,.128,.126,[],2);
        box(g,BLUE,.81*s,2.264,0,.45,.094,.281,[0,0,s*.443]);
      }
      box(g,GOLD,0,2.274,0,1.853,.115,.322);
      box(g,INK,0,2.417,0,1.987,.163,.386);
      for(const s of [-1,1])gem(g,hue,.854*s,2.577,0,.124);
      band(g,GOLD,0,2.067,0,.144,true,true);
      const rotor=node(g,0,2.069,0);rotor.name=keys[i]+'钟';
      const z=1-i*.066;rotor.scale.set(z,z,z);
      part(rotor,'ball',HONEY,0,-.522,0,.457,.457,.457,[],2);
      part(rotor,'wall',GOLD,0,-.847,0,.588,.787,.588,[],2);
      part(rotor,'wall',HONEY,0,-1.222,0,.674,.19,.674,[],2);
      for(const [h,r]of [[-.463,.465],[-.602,.493],[-1.113,.57],[-1.31,.674]]){
        band(rotor,PALE,0,h,0,r,false,false,2);
      }
      cyl(rotor,INK,0,-1.332,0,.615,.037);
      cyl(rotor,hue,0,-1.438,0,.05,.227);
      gem(rotor,hue,0,-1.595,0,.134);
      cyl(rotor,INK,0,-.849,.513,.243,.104,[Q]);
      glyph(rotor,i,hue,0,-.849,.609,.162);
      const wave=node(g,0,1.137,0);band(wave,hue,0,0,0,.75,false,false,1);
      motion.push(()=>{
        rotor.rotation.z=.467*pulse[i]*sin((1-pulse[i])*12);
        wave.visible=pulse[i]>.089;wave.scale.setScalar(.933+.58*(1-pulse[i]));
      });
      points[i].label='敲响'+symbols[i]+'钟';tag(symbols[i]+'钟');ready[i]=true;
      return wave;
    });
    function refresh(){
      board(caption,progress===sequence.length,scoreText);
      for(let i=0;i<count;i++){
        points[i].done=history.includes(i)&&!sequence.slice(progress).includes(i);
        base[i].tag(symbols[i]+'钟',points[i].done);
      }
    }
    refresh();
    return {
      act(i){
        if(typeof api.chime==='function')api.chime(i);else api.sfx?.('switch');
        const hit=sequence[progress]===i;
        history.push(i);
        // Retain a valid suffix. After an error the last sound may itself
        // already be the beginning of the tune.
        while(history.some((n,j)=>sequence[j]!==n))history.shift();
        progress=history.length;refresh();
        if(progress===sequence.length)return finish('钟声合成一曲，沉睡的宝印醒了！');
        if(!hit)return feedback('音序不合。'+(progress?'已接上开头 '+progress+' 音。':'从第一音重新开始。'),'bad');
        api.say?.('敲响'+symbols[i]+'钟 · '+progress+'/'+sequence.length+' 音');
      },
      hint(){
        return '原谱是「'+marks.map(j=>symbols[j]).join('')+'」。'+caption+'。第 '+(progress+1)+' 音请敲'+symbols[sequence[progress]]+'钟。';
      },
      objective:()=>caption+' · '+progress+'/'+sequence.length+' 音'
    };
  }
  function lamps(){
    const {initial,target,locks,open,next,route}=state;
    let lit=solved?target:initial;
    const gates=locks.map(a=>a.map(s=>keys[Math.abs(s)-1]+(s>0?'亮':'灭')).join(''));
    const glow=base.map(({g},i)=>{
      const body=node(g);body.rotation.y=Math.PI/6;
      part(body,'hip',INK,0,.611,0,.526,.481,.526);
      cyl(body,GOLD,0,.857,0,.584,.149);
      part(body,'roof',HONEY,0,.994,0,.656,.229,.656,[Math.PI]);
      part(body,'post',0x573947,0,1.572,0,.569,1.088,.569);
      for(let k=0;k<6;k++){
        const a=k*TAU/6,dx=sin(a),dz=cos(a);
        cyl(body,BLUE,.632*dx,1.587,.632*dz,.057,1.151);
        ball(body,PALE,.763*dx,2.137,.763*dz,.074);
        gem(body,HONEY,.753*dx,1.958,.753*dz,.079);
      }
      part(body,'roof',GOLD,0,2.126,0,.859,.194,.859);
      part(body,'roof',BLUE,0,2.277,0,.8,.26,.8,[],2);
      cyl(body,GOLD,0,2.461,0,.148,.152);
      gem(body,palette[i],0,2.646,0,.145);
      const fire=node(body,0,1.576,0);fire.name=keys[i]+'灯火';
      cyl(fire,0xffb537,0,0,0,.586,1.014,[],1);
      for(let j=0;j<6;j++){
        const a=TAU*(j+.5)/6;
        part(fire,'gem',WHITE,.567*sin(a),0,.567*cos(a),.151,.439,.156,[],1);
      }
      const aura=node(g);band(aura,PALE,0,2.631,0,.341,false,false,1);
      motion.push((_,t)=>{aura.position.y=.055*sin(t*2.47+i);});
      return {fire,aura};
    });
    function refresh(){
      base.forEach(({tag},i)=>{
        const p=points[i];p.done=!!(lit&(1<<i));ready[i]=open(lit,i);
        glow[i].fire.visible=glow[i].aura.visible=p.done;
        p.label=ready[i]?(p.done?'熄灭':'点亮')+keys[i]+'灯':keys[i]+'灯需'+gates[i];
        tag(keys[i]+' · '+(gates[i]||'自由'),ready[i]);
      });
    }
    refresh();
    return {
      act(i){
        if(!open(lit,i))return feedback(keys[i]+'灯锁住了。先让'+gates[i]+'。','bad');
        lit=next(lit,i);refresh();
        if(lit===target)return finish('所有灯笼同时点亮，灵灯锁打开了！');
        feedback(keys[i]+'灯已'+(points[i].done?'点亮':'熄灭')+'。青色光圈表示可以操作。');
      },
      hint(){
        const i=route(lit)[0];
        return '牌上写着开关条件，有时要暂时熄灯。现在去'+(points[i].done?'熄灭':'点亮')+keys[i]+'灯。';
      },
      objective:()=>'按牌示同时点亮 '+points.filter(p=>p.done).length+'/'+count+' 盏灯'
    };
  }
  const logic=[dial,bell,lamps][type]();bake();
  if(solved)for(const p of points){p.active=false;p.done=true;}
  function update(dt,time){
    if(gone)return;
    dt=Math.max(0,Math.min(.25,dt||0));clock+=dt;
    const t=Number.isFinite(time)?time:clock;
    const player=api.player?.();let best=2.601;near=-1;
    if(player){
      const here=Math.hypot(player.x-root.position.x,player.z-root.position.z);
      for(const o of badges)o.visible=here<24;
      if(here>38)return;
      points.forEach((p,i)=>{
        const dist=Math.hypot(player.x-p.x,player.z-p.z);
        if(dist<best){best=dist;near=i;}
      });
    }
    for(let i=0;i<count;i++)pulse[i]=Math.max(0,pulse[i]-dt*1.483);
    for(const fn of motion)fn(dt,t);
    if(solved)age+=dt;
    win(solved?Math.max(0,1-age*.461):0,t);
  }
  update(0,0);
  return {
    points,update,
    interact(i){
      if(gone||solved||!points[i]?.active||!Number.isInteger(i))return false;
      pulse[i]=1;logic.act(i);return true;
    },
    objective:()=>solved?name+'已解开':logic.objective(),
    hint:()=>solved?'这里的'+name+'已经解开。':logic.hint(),
    dispose(){gone=true;release();}
  };
}

export function makeChest(scene,x,y,z,open=false,rare=false){
  const kit=studio(scene,x,y,z,rare?'虹金宝箱':'铜锁宝箱');
  const {root,box,part,cyl,gem,ball,band,star,bake,beam}=kit;
  const trim=rare?GOLD:0xcf8447,glint=rare?PALE:0xffc490;
  const wood=rare?[0x782543,0x9d3550,0xb74453]:[0x824229,0xad592d,0xc16c37];
  const frame=rare?0x391b47:0x382e34;
  const lid=node(root,0,.795,-.566);lid.name='弧盖 · 后铰链';
  const depth=1.156;
  box(root,frame,0,.099,0,1.871,.162,depth);
  for(let i=0;i<3;i++){
    const py=.263+i*.199;
    for(const s of [-1,1]){
      box(root,wood[i],0,py,s*.52,1.815,.193,.086);
      box(root,wood[2-i],s*.848,py,0,.093,.193,1.003);
    }
  }
  for(const py of [.135,.741])box(root,trim,0,py,0,1.911,.091,1.172,[],2);
  // Recessed interior and hinge pins, with a matching arch on the moving lid.
  box(root,frame,0,.799,0,1.679,.031,.929);
  for(const s of [-1,1]){
    cyl(root,frame,s*.638,.794,-.568,.092,.326,[0,0,Q],2);
    for(const a of [-1,1]){
      const px=s*.707;
      box(root,trim,px,.447,a*.577,.181,.645,.054,[],2);
      for(const h of [.241,.637])ball(root,glint,px,h,a*.617,.036);
    }
    band(root,trim,.967*s,.392,0,.144,true,true,2);
    box(root,trim,s*.931,.488,0,.1,.113,.345,[],2);
  }
  const r=.56;
  box(lid,frame,0,.055,.566,1.879,.112,1.139);
  for(let j=0;j<9;j++){
    const a=(j-4)*Math.PI/9;
    const py=.099+r*cos(a)*.727,pz=.566+r*sin(a),angle=Math.atan(.727*Math.tan(a));
    const width=.384*r*Math.hypot(cos(a),.727*sin(a));
    box(lid,wood[(j+1)%3],0,py,pz,1.812,.088,width,[angle]);
    for(const s of [-1,1])box(lid,trim,.704*s,py+.033*cos(a),pz+.025*sin(a),.188,.14,width*1.08,[angle],2);
  }
  for(const s of [-1,1]){
    part(lid,'barrel',wood[0],s*.894,.086,.565,.403,.097,.557,[0,0,Q]);
    box(lid,trim,s*.928,.07,.566,.105,.145,1.167,[],2);
    box(lid,trim,0,.062,.564+s*.564,1.91,.122,.088,[],2);
  }
  box(root,trim,0,.566,.61,.445,.343,.142,[],2);
  box(lid,glint,0,-.081,1.251,.256,.341,.047,[],2);
  box(lid,frame,0,-.082,1.289,.233,.233,.066,[0,0,Math.PI/4]);
  gem(lid,rare?JADE:SKY,0,-.08,1.334,.117,1);
  if(rare){
    for(let j=0;j<5;j++){
      const px=(j-2)*.223;
      gem(lid,j===2?JADE:RUBY,px,.606, .569,j===2 ? .249:.172);
    }
    for(const s of [-1,1]){
      box(root,GOLD,s*.39,.416,.579,.073,.408,.048,[0,0,-s*.71],2);
      star(root,PALE,s*.432,.452,.625,.139);
    }
  }
  const treasure=node(root);treasure.name='宝物';
  for(let j=0;j<17;j++){
    const a=2.399*j,t=Math.sqrt(j/17);
    cyl(treasure,j%2?PALE:GOLD,.671*t*sin(a),.889-.084*t,.373*t*cos(a),.154,.051,[.167*cos(a),0,.132*sin(a)],2);
  }
  for(let j=-1;j<=1;j++)gem(treasure,j?SKY:RUBY,j*.391,.901,.027,j ? .129:.195);
  const rays=beam(root,.843,rare?PALE:ICE,1.12,2.378);
  let active=!!open,age=open?4:0,clock=0;
  function update(dt,t){
    const step=Math.max(dt||0,0);clock+=step;
    if(active)age+=step;
    const f=active?smooth(Math.min(1,age/.641)):0;
    lid.rotation.x=-1.907*f-.077*sin(Math.PI*f);
    treasure.visible=f>.081;
    treasure.position.y=-.413*(1-f);
    rays(f*Math.max(.104,1.182-age*.227),Number.isFinite(t)?t:clock);
  }
  bake();update(0,0);
  return {update,unlock(){if(active)return false;active=true;age=0;return true;},dispose:kit.dispose};
}

export function makeParcel(scene,x,y,z){
  const kit=studio(scene,x,y,z,'星蓝道具匣');
  const {root,part,gem,box,ball,band,star,cyl,beam}=kit;
  const parcel=node(root,0,.932,0);parcel.name='浮空匣';
  part(parcel,'box',COBALT,0,0,0,.911,.582,.729);
  for(const s of [-1,1]){
    box(parcel,INK,0,.283*s,0,.966,.106,.778);
    box(parcel,SKY,0,.328*s,0,.997,.066,.802,[],1);
    for(const w of [-1,1]){
      box(parcel,PALE,s*.409,0,.355*w,.087,.643,.091,[],2);
      ball(parcel,JADE,s*.409,.331,w*.355,.065,1);
    }
    box(parcel,GOLD,0,0,.389*s,.135,.641,.08,[],2);
  }
  band(parcel,PALE,0,.353,0,.213,true,true);
  cyl(parcel,INK,0,0,.439,.241,.102,[Q]);
  band(parcel,JADE,0,0,.496,.221,true,false,1);
  star(parcel,ICE,0,0,.516,.168,1);
  const circ=node(root,0,.081,0);
  band(circ,SKY,0,0,0,.661,false,false,1);
  for(let j=0;j<4;j++)gem(circ,ICE,.661*sin(j*Q),0,.661*cos(j*Q),.072,1);
  const rays=beam(root,.096,SKY,.731,2.213);
  kit.bake();let clock=0;
  const update=(dt,t)=>{
    clock+=dt||0;const a=Number.isFinite(t)?t:clock;
    parcel.position.y=.992+.144*sin(2.4*a+x);
    parcel.rotation.set(.082*sin(a),a*.83,.108*sin(1.92*a));
    circ.rotation.y=-a*.926;rays(1,a);
  };
  update(0,0);return {update,dispose:kit.dispose};
}

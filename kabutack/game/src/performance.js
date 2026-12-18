import * as T from 'three';

// Names refer to the moving groups in the Blender rigs. A missing ankle
// or wrist means that the boot or claw is part of its parent mesh.
// Each row is hip, knee, ankle, shoulder, elbow, wrist and optional head.
export function anatomy(id,superMode){
  switch(id){
    case 'B01':return superMode
      ? ['S.Thigh','S.Shin','S.Foot','S.Upper','S.Fore','S.Hand','S.Helmet']
      : ['N.Hip','N.Shank','N.Sole','N.Upper','N.Fore','N.Hand'];
    case 'B02':return ['Leg.Thigh','Leg.Shin','Leg.Foot','Upper','Fore','Wrist',superMode?'Helmet':null];
    case 'B04':return ['Leg.Socket','Leg.Shin','Leg.Foot','Arm.Mount','Arm.Fore','Arm.Wrist',superMode?'Helmet':null];
    case 'B05':return superMode
      ? ['Leg.Socket','Leg.Shin','Leg.Plate','Arm.Mount','Arm.Fore','Arm.Wrist','Helmet']
      : ['Arm.Mount','Arm.Fore','Arm.Boot','Leg.Socket','Leg.Shin','Leg.Plate'];
    case 'B06':return ['Thigh','Calf','Boot','Shoulder','Cuff','Hand',superMode?'Head':null];
    case 'B07':return superMode
      ? ['Leg','Boot',null,'Pod','Glove','Digits','Head']
      : ['Pod','Glove','Flip','Upper','Fore','Palm','Frog'];
    case 'B08':return ['Leg.Thigh','Leg.Shin','Leg.Foot','Arm.Mount','Arm.Fore','Arm.Wrist',superMode?'Helmet':null];
    case 'B09':return ['Leg','Hinge','Boot','Upper','Elbow','Hand',superMode?'Diver':null];
    case 'B10':
    case 'AP717':return ['Thigh','Calf','Shoe','Upper','Fore','Hand','Head'];
    case 'REF':return ['Thigh','Shin','Boot','Upper','Fore','Hand','Head'];
    case 'DK':return superMode?['Pin','Track',null,'Arm','Wrist',null,'Helmet']:null;
    case 'TJ':return ['Thigh','Shin','Foot','Shoulder','Elbow','Hand','Mask'];
    case 'EARTH':return ['Leg','Shin','Boot','Arm','Fore','Hand','Head'];
    case 'SKY':
    case 'SEA':return ['Leg','Boot',null,'Arm','Fore','Hand','Head'];
  }
}

// Targets for upper and lower arm directions in the torso's coordinate
// system. Solve these once per arm per form, then blend at the joints.
export function armPoses(pose,{shoulder,elbow,wrist},id){
  const width=Math.abs(shoulder.x);
  const reach=shoulder.distanceTo(elbow)+elbow.distanceTo(wrist);
  const radius={B04:.22,B06:.165,B08:.105,EARTH:.15,TJ:.14}[id]??.06;
  const pull=T.MathUtils.clamp((width-radius)/reach,.12,.78);
  return {
    reach:pose(.29,.09,1,.15,.31,1),
    load:pose(.45,-.88,-.32,-.12,.24,1),
    block:pose(.27,-.72,.69,-.71,.74,.67),
    lowBlock:pose(.42,-.9,.46,-.25,-.25,1),
    toss:pose(.65,.46,-.4,.07,1,-.54),
    release:pose(.13,.76,1,.06,.78,1),
    follow:pose(.05,-.21,1,-.55,-.23,.92),
    catch:pose(.11,-.4,1,-.28,.16,1),
    scoop:pose(.14,-.73,.5,-.21,-.43,.87),
    open:pose(1,-.2,.16,1,.15,.39),
    high:pose(.88,.86,.37,.29,1,.39),
    wave:pose(.95,.12,.4,.67,1,.22),
    waveIn:pose(.94,.21,.34,-.28,1,.28),
    point:pose(.9,.04,.79,.92,.13,.71),
    clapOpen:pose(.56,-.27,.89,.2,.36,1),
    clap:pose(-.48*pull,-.49,1,-2.1*pull,.22,.56),
    across:pose(-.25,-.1,1,-.99,.24,.26)
  };
}

const smooth=T.MathUtils.smoothstep;
const neutral={
  phase:0,hold:0,impact:0,jump:0,crouch:0,lift:0,step:0,wind:0,kick:0,
  lean:0,twist:0,roll:0,nod:0,look:0,grip:0,left:null,right:null
};

// Phase is normalized over one player action. Contact is early (30–40%)
// to match the games' timing. Timed loops use the actor's stride clock.
export function gesture({motion,phase},cycle,time){
  if(!motion||motion==='idle'||motion==='run')return neutral;
  // Held poses (e.g. the goalkeeper) have no timed event. A held guard
  // stays up while a dance or celebration repeats until the next event.
  const sustained=motion==='brace'||motion==='point'||motion==='reach';
  const f=T.MathUtils.clamp(phase??(sustained?.41:(time*.83)%1),0,1);
  const pulse=(a,b,c,d)=>smooth(f,a,b)*(1-smooth(f,c,d));
  const hold=pulse(0,.22,.64,1), wind=pulse(0,.15,.16,.34);
  const drive=pulse(.14,.34,.45,.84), follow=pulse(.4,.6,.67,1);
  const beat=Math.sin(f*4*Math.PI);
  const g={...neutral,phase:f,hold,impact:pulse(0,.1,.18,.84)};
  switch(motion){
    case 'jump':{
      const flight=T.MathUtils.clamp((f-.13)/.72,0,1);
      g.jump=pulse(.1,.3,.61,.86);
      g.lift=.86*flight*(1-flight);
      g.crouch=.66*pulse(0,.11,.14,.28)+.55*pulse(.72,.86,.87,1);
      g.lean=.29*g.crouch;
      g.left=['high',.82*g.jump];g.right=['open',g.jump];
      break;
    }
    case 'kick':
      g.wind=wind;g.kick=drive;
      g.lean=.22*wind-.24*drive;
      g.twist=-.26*wind+.39*drive;
      g.roll=.2*drive;
      g.left=['open',.8*hold];g.right=['block',.84*hold];
      break;
    case 'throw':
      g.twist=.62*wind-.62*drive-.29*follow;
      g.lean=-.17*wind+.33*drive+.17*follow;
      g.crouch=.44*wind+.26*follow;
      g.left=['toss',wind,'release',drive,'follow',follow];
      g.right=['reach',wind,'load',drive];
      g.grip=wind;
      break;
    case 'swing':
      g.twist=.83*wind-.95*drive-.54*follow;
      g.lean=.2*hold;g.crouch=.44*hold;g.grip=hold;
      g.left=['open',wind,'reach',drive,'across',follow];
      g.right=['across',wind,'catch',drive,'open',follow];
      break;
    case 'clap':{
      const contact=pulse(.17,.3,.34,.48)+pulse(.49,.62,.68,.82);
      g.left=g.right=['clapOpen',hold,'clap',contact];
      g.lean=.12*contact;g.crouch=.23*contact;
      break;
    }
    case 'cheer':
      g.crouch=.52*wind+.37*follow;
      g.left=g.right=['block',wind,'high',hold*(.9-.1*beat)];
      g.lift=.11*drive;g.grip=.8*hold;
      g.lean=-.12*hold;g.nod=-.13*hold;
      break;
    case 'wave':
      g.left=['wave',hold,'waveIn',(.5+.5*beat)*hold];
      g.roll=.095*hold;g.look=.14*hold;
      break;
    case 'point':
      g.left=['point',hold];g.right=['load',.54*hold];
      g.look=.4*hold;g.twist=.32*hold;g.roll=-.08*hold;
      break;
    case 'nod':
      g.nod=.37*drive-.12*follow;g.lean=.28*drive-.07*follow;
      g.crouch=.21*drive;
      break;
    case 'dance':
      g.step=hold*beat;g.crouch=.33*hold*(1-beat*beat);
      g.left=['open',hold,'high',.5*hold*(1+beat)];
      g.right=['open',hold,'high',.5*hold*(1-beat)];
      g.roll=.24*g.step;g.twist=.38*hold*Math.cos(f*4*Math.PI);
      break;
    case 'bend':
      g.crouch=.78*hold;g.lean=.54*hold;g.nod=.24*hold;
      g.left=g.right=['scoop',hold];
      break;
    case 'reach':
      g.lean=.27*hold;g.crouch=.28*hold;
      g.left=g.right=['catch',hold];
      break;
    case 'skate':
      g.step=.72*Math.cos(cycle);g.crouch=.45;
      g.lean=.21;g.twist=.24*g.step;g.roll=-.2*g.step;
      g.left=['open',.8-.18*g.step];g.right=['open',.8+.18*g.step];
      break;
  }
  return g;
}

// Non-humanoid rigs have their own mechanical constraints. Reuse the
// authored two-arm tool grip and synchronized pistons where appropriate.
export function machinery(id,superMode,base,pivots,names,parents,dest,sample){
  const body=new T.Matrix4(), parts={};
  const pivot=new T.Vector3(), euler=new T.Euler();
  const turn=(out,p,x=0,y=0,z=0)=>{
    out.makeRotationFromEuler(euler.set(x,y,z,'YXZ'));
    return out.setPosition(pivot.copy(p).applyMatrix4(out).negate().add(p));
  };
  for(const name of names)if(/^(Wheel|Roller|Eye\.|Aerial\.|Wing\.|Rider\.|Claw\.|Cockpit|Helmet|Leg\.)/.test(name)){
    parts[name]=new T.Matrix4();
  }
  const offsets=[];
  names.forEach((name,i)=>offsets.push(parts[name]??offsets[parents[i]]??body));
  let roll=0;
  return (cycle,s,state,time,dt)=>{
    const {motion,air}=state;
    const g=gesture(state,cycle,time), beat=Math.sin(time*3.25);
    const active=motion==='hit'?-g.impact:g.hold;
    const lift=air?0:g.lift;
    if(id==='WORK'||id==='ARENA'){
      const raise=Math.abs(active);
      const sweep=id==='WORK'?131:167;
      sample(dest,superMode?300-raise*(300-sweep):sweep*raise);
      if(id==='WORK'){
        turn(body,pivots.Body,.022*beat+.17*active,-.23*active,g.roll);
        turn(parts.Helmet,pivots.Helmet,g.nod+.06*beat,.15*Math.sin(time*1.9)).premultiply(body);
        for(const side of ['.L','.R']){
          const key='Leg'+side;
          turn(parts[key],pivots[key],(side==='.L'?1:-1)*.34*s*Math.cos(cycle));
        }
      }else{
        body.identity();
      }
      body.elements[13]+=lift;
      if(id==='WORK')for(const key of ['Helmet','Leg.L','Leg.R'])parts[key].elements[13]+=lift;
      for(let i=0;i<dest.length;i++)dest[i].premultiply(offsets[i]);
      return;
    }
    if(id==='SUP'){
      roll=(roll+dt*6.7*s)%(2*Math.PI);
      turn(body,pivots.Frame,0,.19*active,.09*g.step);
      body.elements[13]+=lift;
      turn(parts.Wheel,pivots.Wheel,roll).premultiply(body);
      turn(parts.Roller,pivots.Roller,roll*6).premultiply(body);
    }else if(id==='B03'){
      turn(body,pivots.Chassis,.14*s+.18*active,.11*beat,.16*active+.06*beat);
      body.elements[13]+=lift+.035*(1+beat)+.09*s;
    }else{
      body.identity();
      turn(parts.Cockpit,pivots.Cockpit,.045*beat+.21*active,.17*active);
    }
    for(const side of ['.L','.R']){
      const sign=side==='.L'?1:-1;
      if(id==='SUP'){
        const key='Eye'+side, antenna='Aerial'+side;
        turn(parts[key],pivots[key],.16*active,0,sign*(.45*active+.09*beat)).premultiply(body);
        turn(parts[antenna],pivots[antenna],-.38*active+.08*beat).premultiply(body);
      }else if(id==='B03'){
        const key='Wing'+side, arm='Rider'+side;
        turn(parts[key],pivots[key],0,0,sign*(.26*active+.1*beat)).premultiply(body);
        turn(parts[arm],pivots[arm],-.78*active,0,sign*.42*active).premultiply(body);
      }else{
        const key='Claw'+side;
        turn(parts[key],pivots[key],-1.28*active-.08*beat);
      }
    }
    for(let i=0;i<dest.length;i++)dest[i].multiplyMatrices(offsets[i],base[i]);
  };
}

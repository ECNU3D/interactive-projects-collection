// Small silhouettes use a common 100-unit-high drawing space. Paths stay
// immutable. All motion is articulated around local pivots. The caller owns
// the ground shadow, vital bars and projectiles. Positive teams face right.
const paths = new Map(), brushes = new WeakMap();
const sides = [-1,1], frontFirst = [1,-1];
export function drawActor(ctx, kind, team, x, y, size, pose = {}) {
  let render = brushes.get(ctx);
  if (!render) brushes.set(ctx, render = artist(ctx));
  render(kind, team, x, y, size, pose);
}

function artist(c) {
  const ink = '#201438', deep = '#3d2259', white = '#fffffa', gold = '#ffcd69', shine = '#fff6b6';
  const {sin, cos, PI} = Math;
  const grad = (y1,y2,...colors) => {
    const g = c.createLinearGradient(0,y1,0,y2);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  };
  const amber = grad(-17,19,shine,gold,'#b55637');
  const rose = grad(-17,19,'#ffbda5','#fd547f','#962554');
  const sea = grad(-17,19,'#a4fff3','#3ad4ff','#284bb7');
  const dusk = grad(-17,19,'#9d96ff','#6338b7','#321558');
  const pearl = grad(-20,20,'#fffefa','#ffeeda','#e07085');
  const obsidian = grad(-21,20,'#9277db','#39245e','#170d36');
  const obsLight = grad(-21,20,'#bbd7ff','#87a2f7','#5955c5');
  const moonSteel = grad(-20,25,'#fff9cd','#c4ffff','#75adff','#394070');
  const twilight = grad(-26,21,'#6551de','#312972','#171c49','#0b0a23');
  const ice = grad(-23,28,'#fffffe','#bef8ff','#73b4ff','#837acf');
  const iris = grad(-20,20,'#ffadfc','#ff3888','#b022af','#491083');
  const abyss = grad(-21,22,'#582976','#2b134d','#180b37','#0b081e');
  const violet = grad(-26,30,'#fff3f6','#de9fff','#8b4ae9','#742680');
  const flame = grad(-17,24,'#fff9b9','#ffbe5a','#dd5d4b','#873150');
  const mint = grad(-17,19,'#e0fff7','#4de8d6','#187c90');
  const blush = grad(-14,20,'#f4a286','#fff0cf','#ffc1a4');
  const indigoHair = grad(-21,12,'#dbd5ff','#9088ff','#5141ac','#3f1b77');
  const starMetal = grad(-19,16,'#ffe2a0','#ffffde','#ffd464','#bd6330','#ffd87a');
  // Glow ramps are shared between frames. Scaling around their origin avoids
  // allocating a new gradient or blurring the entire canvas per particle.
  const halo = color => {
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'#fffffff0');g.addColorStop(.17,color+'cf');
    g.addColorStop(.53,color+'55');g.addColorStop(1,color+'00');
    return g;
  };
  const goldGlow=halo('#ffae2b'),cyanGlow=halo('#47eeff');
  const pinkGlow=halo('#ff438e'),voidGlow=halo('#b747ff');
  let t, w, a, h, phase, gait, run, pulse, blink, evil, elite;
  let twist, enraged, promoted, wind, recoil, beat, glint, style, kindName;
  let edge, rim, coat, accent, metal, bright, jewel, light;
  const p = (d,f,l=ink,z=2.6) => {
    let shape = paths.get(d);
    if (!shape) paths.set(d, shape = new Path2D(d));
    if (f) {c.fillStyle=f;c.fill(shape)}
    if (l) {c.strokeStyle=l;c.lineWidth=z;c.stroke(shape)}
  };
  const fill = (d,f) => p(d,f,null);
  const line = (d,l,z=1.7) => p(d,null,l,z);
  // Most of the eye highlights, shield studs and rivets are identical
  // between units. Keep a bounded local cache of those small ellipses.
  const dots = new Map();
  const o = (x,y,rx,ry,f,l=null,z=2.4) => {
    let shape, key;
    if(x>=-32 && x<32 && y>=-32 && y<32 && rx<16 && ry<16 &&
        Number.isInteger(x*100) && Number.isInteger(y*100) &&
        Number.isInteger(rx*100) && Number.isInteger(ry*100)) {
      key=(((x*100+3200)*6400+(y*100+3200))*1600+rx*100)*1600+ry*100;
      shape=dots.get(key);
    }
    if (!shape) {
      shape=new Path2D();shape.ellipse(x,y,rx,ry,0,0,2*PI);
      if(key!==undefined && dots.size<144) dots.set(key,shape);
    }
    if (f) { c.fillStyle=f; c.fill(shape) }
    if (l) { c.strokeStyle=l;c.lineWidth=z;c.stroke(shape) }
  };
  const at = (x,y,r,fn,sx=1,sy=sx) => {
    c.save();c.translate(x,y);
    if (r) c.rotate(r);
    if (sx!==1 || sy!==1) c.scale(sx,sy);
    fn();c.restore();
  };
  const glow = (x,y,r,brush) => {
    if(r<.25) return;
    c.save(); c.translate(x,y); c.scale(r,r);
    c.fillStyle=brush; c.fillRect(-1,-1,2,2); c.restore();
  };
  const charge = (x,y,scale=1,brush=glint) => {
    const energy=wind+.55*a;
    if(energy<.045)return;
    at(x,y,t*3,()=>{
      glow(0,0,18,brush);at(0,0,0,twinkle,.64);
      for(let i=0;i<3;i++)at(0,0,i*2.0944,()=>{
        line('M-4-9Q0-11 3-10',white,1.4);
        o(0,-15+5*wind,1.3,1.5,bright);
      });
    },scale*energy);
  };
  const gem = (x,y,s,r=0,color=jewel) => at(x,y,r,()=>{
    p('M0-8L6 0 0 8 -6 0Z',color,edge,2.5);
    fill('M0-6L4 0H0L-4 0Z',color===iris?'#ff83c1':color===mint?'#baffff':light);
    fill('M-4 0L0 6 0 0Z','#30155472');
    o(-1,-3,1.35,1.35,white);
  },s);
  const crown = () => {
    p('M-13-11L-5-5 0-16 5-5 13-11 10 1Q0 6-10 1Z',amber,ink,2);
    line('M-8 0Q0 3 8 0',shine,1.6);gem(0,-3,.68,0,evil?'#fd478d':'#fb374f');
  };
  const twinkle = () => fill('M0-10Q1-1 7 0Q1 1 0 10Q-1 1-7 0Q-1-1 0-10',white);
  const horn = () => {
    p('M0 0Q-19-2-14-24Q-12-12 6-10L9 2Z',obsidian);
    line('M-13-16Q-11-8 3-6',rim,2);
    line('M-6-3L-3-11',edge,2.6);
  };
  const eyes = (angry=false) => {
    const irisTone=evil?jewel:kindName==='archer'?'#19ad99':kindName==='mage'?'#ab73ff':kindName==='cat'?'#d65b22':kindName==='guard'?'#3c9bcd':'#fc5499';
    for (const s of sides) at(s*10,0,angry?s*-.29:s*wind*-.2,()=>{
      if (h>.48) {line(s<0?'M-3-4L4 0-3 4':'M3-4L-4 0 3 4',evil?bright:ink,2.8);return}
      if (blink) {line('M-4 1Q0-3 4 1',evil?bright:ink,2.7);return}
      if(evil){
        p('M-5-4Q-2-8 5-6L4 3Q2 9-3 6Q-5 2-5-4Z','#184b9b',jewel,1.7);
        fill('M-4-3L4-5 2 5-2 6Z',wind>.54?'#ff4bf1':jewel);
        o(.8,-.5,1.3,4,ink);
        at(-1.65,-2,.07,twinkle,.4);
      } else {
        o(0,.1,4.95,7.05,'#fffefa',ink,1.15);
        o(.52,.14,4.1,6.7,'#311d4c');
        o(.78,2.6,3.45,3.7,irisTone);
        o(.95,.35,2.15,3.72,ink);
        o(-1.45,-2.64,1.93,2.05,white);
        o(2.1,3.82,1.08,1.04,white);
        line(s===1?'M-4-4Q-1-8 4-5L6-7':'M-6-7L-4-5Q-1-9 4-5',ink,2.22);
      }
    });
  };
  const wisp = () => {
    at(0,53+4*sin(4*t+phase)-6*a+6*wind,-.08-.28*a+.16*wind,()=>{
      at(-16,22,.19*beat+.13*run+.18*a,()=>{
        p('M6 0Q-14-8-19 9Q-23 16-32 12Q-28 25-15 18L-20 24Q-3 24 1 9Z',coat,ink,2.6);
        line('M-23 17Q-10 17-8 7',rim,1.8);
      });
      at(-19,-8,-.2+.2*pulse,horn,1.2);
      at(19,-8,.15-.2*pulse,horn,-1.2,1.2);
      p('M-21 28Q-44 22-35-7Q-30-27-8-28Q-18-33-10-45Q-10-37 4-33C34-30 38-11 37 4Q37 29 13 34Q-4 40-21 28Z',evil?obsidian:rose,ink,3.4);
      line('M-33-6Q-27-24-8-25M9-28Q24-26 30-15',rim,2.8);
      fill('M-24 5Q-26-14 1-12Q31-17 30 5C29 30-22 29-24 5',evil?'#100b2d':'#ffddbf');
      at(5,4,0,()=>eyes(true),1.5);
      line('M-1 13Q2 18 5 14Q9 18 12 12',evil?rim:ink,2);
      fill('M11 14L10 20L6 15',white);
      if(promoted) at(4,-24,.1*run,laurels);
      line('M-26 12Q-13 27 5 24Q21 25 28 14',edge,2);
      gem(3,25,.65,0,iris);
      gem(4,-16,1.1);
      at(-31-3*a,16+pulse*3,.18*pulse,()=>o(0,0,8,10,coat,ink));
      at(31+15*a,14-12*a-pulse*4,-.2,()=>o(0,0,8,10,coat,ink));
      charge(36+15*a,13-12*a,1.04);
    },1+.14*a+.1*wind,1-.12*a-.16*wind);
  };

  function foot(s,far,cat) {
    const step=run*s, lift=w*Math.max(0,s*cos(gait));
    at(s*6+step*6,75-6*lift,-.19*step-.12*a+.24*lift,()=>{
      p('M-6 0L6 0 6 14Q14 14 13 21Q13 24-7 23L-8 14Z',far?deep:obsidian);
      p('M-8 7L1 10 8 7 7 13 1 16-7 13Z',far?accent:coat,ink,1.7);
      line('M-7 8L1 11 7 8',edge,1.8);
      line('M-6 21L10 21',far?accent:edge,1.8);
      if(cat) o(5,18,6.5,3,evil?dusk:pearl);
    });
  }
  const cape = () => {
    p('M0 0Q-20 3-28 16Q-38 28-45 22Q-43 35-32 36L-38 41Q-20 43-10 33Q-6 39 1 40L10 4Z',coat);
    line('M-40 30Q-35 36-26 31L-30 37Q-17 35-10 27',edge,2.2);
    fill('M-19 20L-27 27Q-22 10-5 8Z',light);
    fill('M-35 28Q-18 27-14 17L-8 10Q-15 30-35 28Z',accent);
    line('M-24 19Q-19 15-13 13',rim,1.35);
    if(promoted) {
      p('M-7 9L-4 29Q-10 42-32 45L-26 39-36 40Q-17 33-7 9Z',starMetal,ink,1.8);
      gem(-22,38,.53,.46,mint);
    }
  };
  const body = (robe,cat) => {
    p(robe?'M-10-17L10-17Q8 0 23 12Q21 16 14 16L10 20 3 19-3 22-9 19-17 18-25 12Q-10 0-10-17Z':'M-12-15H11L13 2 18 9Q0 16-18 10L-12 2Z',coat);
    if(robe) fill('M-15 14L-8-2-8 15-2 5 4 16 9 1 13 14 16 7 21 12 10 19-1 18Z',accent);
    if(robe) line('M-20 11Q-8 21 0 16Q10 18 19 11',edge,2.3);
    else line('M-15 8Q0 13 15 7',edge,2.4);
    p('M-10-13L1-7 11-14 7 0 1 4-7 0Z',metal,ink,1.9);
    line('M-8 1Q2 5 10 1',ink,4.6);
    gem(2,2,.64,0,jewel);
    if(cat) o(2,-10,5.6,5.6,style,ink,2);
    if(promoted) at(-11,-9,.2,plate,.8);
  };
  const mitt = () => {
    o(0,0,6.8,7.3,metal,ink);
    line('M-3-4Q0-6 3-4',white,1.5);
  };
  const sleeve = () => {
    p('M-6 0Q-10 7-6 15L-9 19Q0 23 8 19L7 3Z',coat);
    p('M-7 0Q-8-7-1-8Q6-9 9 1L6 7Q-2 4-9 7Z',metal,ink,1.9);
    line('M-8 6Q0 4 7 6M-6 15H6',edge,2);
  };
  const arm = (x,y,r,item,scale=1) => at(x,y,r,()=>{
    sleeve();
    at(0,19,0,()=>{if(item)item();mitt()});
  },scale);
  const face = (hair,cat=false,angry=false) => {
    p('M-22-10Q-17-24 7-21Q24-20 23-1Q26 20 1 20Q-23 19-22-10Z',evil?'#17112e':cat?'#fff4d3':blush);
    fill('M-19 1Q-12-13 10-8L21-2 16-18-15-16Z',evil?'#211538':'#ef9d85');
    for (const i of sides)o(4+i*14,9,4.6,2.6,evil?'#5c3b9b':'#ff988e');
    if(!evil) line('M-12 8L-11 7M-9 9L-8 8M17 9L18 8',white,1);
    at(4,3,0,()=>eyes(angry||evil||wind>.2),1,1-.14*wind);
    if(cat){
      fill('M1 8H7Q4 14 1 8',evil?edge:'#a44355');
      line('M-2 11Q0 15 4 11Q8 15 10 11',evil?rim:ink,1.35);
      line('M-23 6L-15 8M-22 13L-15 11M22 6L28 4M22 10L28 12',evil?edge:'#904158',1.5);
    }else if(a>.36||h>.28) o(5,12,2.7,2.9,'#b13656',ink,1);
    else line('M1 11Q5 14 9 10',evil?rim:'#6a2b49',1.5);
    if(!hair)return;
    p('M-22 7Q-30-5-22-18Q-13-30 9-25Q29-23 24 4Q18 0 17-10Q11-4 5-4L8-12Q4-6-8-3L-6-9Q-16-5-15 9Q-20 6-22 1Z',hair,ink,1.95);
    fill('M-22-10Q-21 2-16 6Q-20 4-20-7M-12-12Q-10-20 2-19L-7-14Z',evil?'#473b94':'#b258583f');
    line('M-21-5Q-15-7-13-14M-5-9Q1-11 3-17M12-9Q16-10 17-14',evil?'#b6acff':'#fff0ba',1.3);
    at(-21,-7,-.15+.11*beat+.16*run,()=>{
      p('M0 0Q-6 9-2 17Q-1 20-5 20Q4 23 4 13L2 1Z',hair,ink,1.45);
      line('M-1 5L-2 10',rim,1.45);
    });
    line('M-16-11Q-14-14-9-15M-6-16L2-17M13-15L17-13',evil?rim:shine,2.6);
  };
  const plume = () => {
    p('M0-1Q-7-14-17-10Q-29-5-42-12Q-41-4-34-1L-43 1Q-33 13-20 4Q-14 0-5 6Z',coat);
    line('M-5-3Q-12-9-23-4Q-31-1-35-5',light,2.6);
    line('M-27 4L-22 1',rim,1.6);
    line('M-17-2Q-33 5-43-3',edge,1.35);
  };
  const shield = () => {
    if(promoted) for(const side of sides)at(side*13,-13,side*-.1,heroWing,-side*.72,.72);
    if(evil){
      p('M0-24L11-18 21-22 19 0 22 6 0 27-20 7-18 0-21-22-12-17Z',obsidian,ink,2.8);
      line('M-17-16L0-7 17-16 13 4 0 21-12 5Z',edge,2.3);
      p('M-16-9L-7-3 0-7 8-3 15-9 9 4 4 5 0 14-4 5-10 4Z',dusk,ink,1.4);
      fill('M-10-3L-3 0-4 3-9 1M10-3L3 0 4 3 9 1',bright);
      gem(0,-10,.79,0,iris);
      charge(0,1,.95);
      return;
    }
    p('M0-24Q8-17 20-16Q23 14 0 26Q-23 14-20-16Q-8-17 0-24Z',amber,ink,3);
    p('M0-19L16-12Q16 10 0 20Q-16 10-16-12Z',coat,ink,1.8);
    fill('M-13-10L0-16V16Q-12 7-13-10',accent);
    line('M-17-14L0-21 16-14M-16 5L-12 11',shine,2.4);
    fill('M0-16L4-4 14-2 4 2 0 16-4 2-14-2-4-4Z',rim);
    gem(0,-2,promoted?1.12:.88,0,promoted?mint:sea);
    charge(0,-2,.97);
  };
  const guard = () => {
    foot(-1,true); foot(1,false);
    at(0,-Math.abs(run)*3+1.5*pulse,0,()=>{
      at(-6,50,.16+.32*w-.13*pulse,cape);
      at(0,68,0,()=>body(false));
      arm(10,56,-.74-.5*a);
      at(0,34,-.06*run+.14*a,()=>{
        if(promoted)at(-9,-18,-.42+.24*beat+.22*run,plume,.96);
        at(-5,-19,-.09*pulse+.16*run,plume);
        face(null,false,true);
        p('M-26 13C-39-18-24-28-2-28Q29-28 27-4Q16-9-1-7Q-21-5-17 17L-26 18Z',metal,ink,3);
        fill('M-26 13Q-33-17-9-25Q-23-18-21 11Z',evil?'#5f4fbb':'#e1959c');
        line('M-26-9Q-24-18-16-20M-12-22L-7-23',white,3.5);
        p('M-25 0Q-14-11 1-12L-1-27L7-28 10-12Q28-12 30-5L28-2Q3-8-21 5Z',amber,ink,1.7);
        gem(5,-10,1.12,.08);
        p('M-30-5L-43-12Q-41-1-33 1L-39 0Q-35 9-24 9L-19-2Z',metal,ink,2);
        o(-24,5,6,6,amber,ink,2);
        if(evil)at(-22,-9,-.32,horn,.78);
        if(promoted)at(5,-13,.04,laurels,1.01);
      });
      arm(-12,57,-.87-.21*run-.54*a);
      if(a>.18) at(20+27*a,61,-.15,twinkle,1.03*a);
      at(11+17*a-run*2-8*wind,70-6*a+run*.9+3*wind,-.17-.12*run+.27*a-.19*wind,shield,1+.07*wind);
    });
  };

  const lock = () => {
    p('M0 0Q-3 10-16 18Q-27 29-17 37Q-10 44-19 50Q-4 51 4 37Q9 27 8 6Z',evil?dusk:amber,ink,2.5);
    line('M-9 20Q-18 26-13 33M-11 36L-11 40',rim,2.7);
    line('M2 10C3 25-12 24-12 37M-19 32Q-17 23-6 19',evil?'#a477ff':'#ffce76',2);
    gem(-1,7,.8);
  };
  const feather = () => {
    p('M0 0Q-10 1-16-11L-9-8Q-23-20-21-30Q1-25 2-9Z',metal,ink,2.2);
    line('M-16-23L0 0',edge,2);
  };
  const bow = () => {
    for(const s of sides)at(0,0,0,()=>{
      line('M-8-30Q9-25 6-14Q4-5 0 0',ink,7);
      line('M-8-30Q9-25 6-14Q4-5 0 0',amber,4);
      p('M6-8Q7-18 15-18L13-11 10-8 15-10Q15-3 3 2Z',metal,ink,1.6);
      if(evil) p('M-11-30L-14-27-13-35-7-38 4-32-5-30Z',dusk,edge,1.6);
      if(promoted) at(-9,-29,.69,heroWing,.59);
      gem(-9,-30,promoted ? .88:.59,0,evil?iris:jewel);
    },1,s);
    gem(8,0,.78);
    charge(15,0,.99);
  };
  const archer = () => {
    foot(-1,true);foot(1,false);
    at(0,-2.8*Math.abs(run)+pulse,-.03*run,()=>{
      at(-9,52,.13*run+.26*w-.19*pulse,cape,.88);
      at(-22,45,-.68+.12*run,()=>{
        for(let i=0;i<3;i++)at(6*i-5,3*i-4,.17*i,()=>{
          line('M0-5V25',ink,4);line('M0-5V25',edge,1.6);
          p('M-3-10L0-7 3-10V-2L0 0-3-2Z',coat,ink,1.2);
        });
        p('M-10 8H11L8 31H-8Z',obsidian,ink,1.9);
        line('M-9 10H9',edge,2);
      });
      at(-18,34,.16+.16*run+.13*pulse+.23*wind,lock);
      at(0,68,0,()=>body(true));
      at(1,34,-.05*run-.08*a,()=>{
        p('M-24 10Q-32-13-16-24L-30-26Q-20-38 3-29Q29-26 26-2Q19-14 12-7L-13 7Z',coat,ink,2.8);
        line('M-20-26Q-5-33 16-21',edge,2.6);
        for(const s of sides)at(18*s,0,0,()=>{
          p('M0-2L21-9Q14 8 1 8Z',evil?obsidian:'#ffdbb4',ink,2.4);
          fill('M5 1L15-5 7 4Z',evil?jewel:'#df837a');
          o(10,4,2.5,3,edge,ink,1.2);
        },s,1);
        face(evil?indigoHair:amber);
        at(-18,-4,-.1+.13*pulse,feather);
        at(-17,-5,.42+.14*pulse,feather,.76);
        gem(-17,-4,1.15,-.3);
        line('M-16-8Q4-16 19-10',edge,2.4);
        gem(4,-11,.75);
        if(promoted)at(3,-15,0,laurels,1.09);
      });
      arm(10,58,-1.52+.08*run-.08*wind,null,1.21);
      at(38+4*a+2*wind,60+run*2-3*wind,.12+.12*run-.27*a-.09*wind,()=>{
        const string=new Path2D();
        string.moveTo(-9,-30);string.lineTo(-28+20*a-12*wind,0);string.lineTo(-9,30);
        c.strokeStyle=bright;c.lineWidth=1.55;c.stroke(string);
        if(a<.52) at(-12*wind,0,0,()=>{
          line('M-28 0H19',ink,4);line('M-28 0H19',shine,1.8);
          p('M23 0L14-5 16 0 14 5Z',jewel,edge,1.8);
          line('M-28 0L-31-3M-28 0L-31 3',edge,1.9);
        });
        bow();
      });
      at(-10-5*wind,58,-1.46+.43*a-.2*wind,()=>{sleeve();at(0,16-5*wind,0,mitt)},.88);
    });
  };
  const catEar = () => {
    p('M0 0Q-6-10-2-25Q10-21 19-7L15 3Z',evil?obsidian:'#ff965f',ink,3);
    fill('M3-3L1-19Q8-15 13-5Z',evil?jewel:'#ee5470');
    fill('M-2-2L2-10 5-6 9-9 8 0Z',evil?rim:white);
  };
  const dagger = () => {
    if(promoted || evil) {
      p('M-4-5Q-10-32 8-48L6-32 13-37Q4-24 4-5Z',evil?obsLight:ice,ink,2.2);
      fill('M-2-12Q-5-25 5-41L0-17Z',evil?'#ec79ff':'#4dbebc');
      line('M2-14L5-22',white,1.3);
    } else p('M-3-5L-5-22Q-3-33 6-41L4-19 3-5Z',metal,ink,2.3);
    line('M-1-10L2-30',white,1.8);
    p('M-10-11L0-8 10-11 7-5H-7Z',amber,ink,1.9);
    gem(0,-7,.64);
    charge(3,-34,.65);
  };
  const tail = () => {
      p('M0-5C-31 6-15-27-30-31C-48-35-51-9-39-11Q-34-14-37-19C-29-19-37 14 0 6Z',evil?dusk:'#ffab68',ink,3.2);
      fill('M-30-29C-45-33-49-11-40-13Q-35-14-39-21Q-35-23-33-19Z',evil?rim:shine);
      line('M-23-17L-31-13M-21-9L-29-4',accent,3.5);
  };
  const cat = () => {
    if(promoted) at(-13,71,-.74+.15*beat+.1*run,tail,.91);
    at(-9,75,(promoted ? .14:-.19)+.22*pulse+.19*run-.18*wind,tail);
    foot(-1,true,true);foot(1,false,true);
    at(0,-4*Math.abs(run)+1.6*pulse+6*wind-3*recoil,.08*run+.12*wind,()=>{
      if(promoted)at(-13,61,-.27+.12*beat,heroWing,.97);
      at(-9,56,.36+.2*pulse+.19*w,plume,.88);
      at(1,67,0,()=>body(false,true));
      arm(10,56,-1.2-.42*run-.6*a);
      at(0,32,-.09*run-.09*a,()=>{
        at(-23,-4,.12*pulse,catEar);
        at(23,-4,-.09*pulse,catEar,-1,1);
        p('M-26-2Q-27-20-3-21Q22-22 25-4L31 4L26 5L31 11L20 15Q-4 29-25 12L-32 12L-26 5L-31 3Z',evil?dusk:'#ffa15c',ink,3);
        face(null,true,true);
        fill('M-20-8Q-17-19-3-20Q16-23 21-10L13-6 7-8 3-3-5-9-12-6Z',evil?dusk:'#ffa15c');
        line('M-4-16L-3-12M4-17L4-10M12-15L11-12',evil?edge:'#b95136',2.9);
        gem(-19,-5,.74,-.28);
        if(promoted) at(3,-14,.04,laurels,1.04);
        if(evil) { line('M-17-6L-12-9M14-8L19-4',edge,2.3);fill('M6 13L10 12 9 17',white); }
      });
      at(0,55,0,()=>{p('M-14-3Q3 3 16-3L14 4Q-3 10-14 4Z',coat,ink,2);o(5,6,5,5,amber,ink,1.5);o(5,7,1.7,1.7,ink)});
      at(-10,60,-.40-.47*run-1.07*a+.83*wind,()=>{
        sleeve();at(0,20,1.66+.29*run+1.67*a-1.27*wind,()=>{
          if(a>.12) {
            const opacity=c.globalAlpha;
            c.globalAlpha=opacity*a;
            fill('M5-40Q-23-36-36-13Q-15-35 6-35Z',bright);
            line('M-29-21Q-22-32-9-35',light,1.5);
            c.globalAlpha=opacity;
          }
          dagger();mitt();
        });
      });
    });
  };
  const wand = () => {
    line('M0-32V22',ink,6);line('M0-32V22',edge,3);
    gem(0,20,.7);
    at(0,-36,.19*pulse-.6*a,()=>{
      if(promoted) {
        for(const s of sides)at(s*12,0,s*.38,heroWing,-s*.55,.55);
        o(0,-2,16,16,null,shine,1.4);
      }
      if(evil) {
        p('M-3-21L11-10 8 5 0 10-14 2-15-14-8-9Z',obsidian,ink,2.4);
        gem(-1,-4,1.35,.04,iris);
        line('M-9-11L-11-1-1 7 6 2',edge,1.9);
      } else p('M-7-14C-34 1 5 31 15-4Q-5 10-7-14Z',amber,ink,2.6);
      if(!evil) {
        line('M-10-7Q-13 7 2 10',shine,2.4);
        gem(4,-5,1.14+.1*pulse,.34);
      }
      charge(3,-4,1.36,evil?voidGlow:glint);
      at(4,-5,-.3,twinkle,.4+a);
    });
    mitt();
  };
  const mage = () => {
    foot(-1,true);foot(1,false);
    at(0,-2.3*Math.abs(run)+1.3*pulse,0,()=>{
      at(-11,56,.12*run+.12*pulse,cape,.77);
      at(0,70,0,()=>body(true));
      arm(-12,62,.25+.44*run+.12*pulse);
      at(11,59,-.93-.6*a-.18*wind,()=>{sleeve();at(0,20,1.57+1.0*a-.11*wind,wand)});
      at(0,40,-.08*run+.11*a,()=>{
        o(0,3,26,21,evil?dusk:obsLight,ink,3);
        face(evil?ice:indigoHair);
        at(-19,5,-.12*pulse+.17*run,()=>{
          p('M-4-2Q-11 11-3 12Q-8 17 1 22Q9 17 4 12Q9 7 4-2Z',dusk,ink,1.9);
          gem(0,15,.8,.2);
        });
        at(-2,-9,.06+.11*run+.04*pulse+.09*a-.15*wind,()=>{
          p('M-40-6Q-32 1-24-5Q-10-43 13-27Q4-27 9-22Q17-18 22-7Q29-5 38-10Q39-1 28 4L9-2Q-44 12-40-6Z',evil?obsidian:dusk,ink,3.2);
          p('M-24-6L-20-14Q0-19 17-14L22-6Z',coat,edge,1.9);
          line('M-37-3Q-28 1-7-4Q20-7 31-1',edge,2.2);
          at(13,-27,.2*pulse,()=>{line('M0 0V8',edge,1.7);gem(0,9,.61)});
          if(promoted) {
            at(-18,-10,.13*beat,heroWing,.87);
            at(-6,-10,.06,laurels,.84);
          } else gem(-9,-9,1.17,-.15);
          if(evil)at(-24,-7,-.19,horn,.61);
          line('M-32 0Q-28 4-20 2M20-5L28-6',rim,1.45);
          at(-5,-22,.4,twinkle,.6);
        });
      });
    });
  };

  const wing = (night=false) => {
    if(night) {
      p('M0 0Q-11-25-41-32L-36-23Q-51-21-57-2Q-42-10-40 6Q-24 0-23 16Q-12 10-3 21Z',obsidian,ink,3);
      fill('M-4 1Q-12-13-36-22Q-25-13-23 7Q-20 1-11 7Z',accent);
      line('M-5-2Q-13-17-36-25M-37-21Q-29-16-24 11M-39-19Q-41-14-41 0',edge,1.9);
      gem(-36,-21,.62,-.28);
    } else {
      p('M0-2C-12-14-32-9-48-32Q-54-14-38-5L-44-6Q-40 5-27 6L-35 7Q-29 16-15 13L-19 17Q-4 22 2 10Z',pearl,ink,2.8);
      line('M-40-14Q-28-3-16-4M-33-2Q-24 3-16 2M-24 7L-15 7','#e09791',1.8);
      line('M-7-3Q-32-5-45-23',white,3.3);
      p('M-1-3Q-8-10-24-8Q-19-4-14-3L-20-1Q-15 4-10 4L-13 6Q-7 12 0 9Z',coat,edge,1.7);
      gem(-11,-2,.53);
    }
  };
  const bird = () => {
    const beat=sin(8*t+phase), flap=.41*beat+.23*a-.43*wind;
    at(0,5*pulse-3*beat-4*a,-.075+.16*a,()=>{
      if(promoted) for(const s of sides)at(s*13,53,-s*(flap+.7),()=>wing(false),-s*.87,.77);
      for (const s of sides) at(12*s,51,-s*flap,()=>wing(evil),-s*.84,.9);
      for(const s of sides) at(s*6,67,-s*(.34+.24*pulse),()=>{
        p('M-6 0Q-14 15 0 23Q8 8 4 0Z',coat,ink,2.2);
        line('M-6 11L0 16 3 12',edge,1.85);
      });
      at(0,60,0,()=>body(true),.84);
      for (const s of sides) at(s*11,52,-s*(.47+.26*beat+.9*a),()=>{
        sleeve();at(0,18,0,mitt);charge(0,22,.84);
      },.72);
      at(0,34,-.12*beat-.1*a,()=>{
        o(0,-1,26,23,coat,ink,3);
        at(0,-17,-.08*pulse,()=>{
          p('M-12 3L-16-14Q-7-9-3-3L1-19Q10-14 9 0L15-9Q18 4 9 7Z',coat,ink,2.3);
          gem(0,-4,.7);
        });
        face(evil?dusk:rose);
        for (const s of sides) {
          at(20*s,-2,.4*s-.2*beat,evil?horn:feather,-.76*s,.67);
          o(21*s,0,4.8,4.8,amber,ink,1.9);
          gem(21*s,6,.63);
        }
        line('M-17-10Q3-6 18-11',edge,2);
        if(promoted)at(2,-9,.04,laurels,.84);else gem(2,-8,.81);
      });
      if(!evil){
        at(-9,19+1.5*pulse,-.16,()=>{
          o(0,0,22,5,null,ink,4);
          o(0,0,22,5,null,shine,2.5);
          if(promoted) o(0,-6,14,3.5,null,white,1.8);
          at(16,-3,.2,twinkle,.72);
        });
      }
    });
  };
  const rockBoot = () => {
    p('M-11-15L10-13 10-5 15 2 12 6H-14L-15 0Z',metal,ink,3);
    p('M-9-4L4-6 12-2 10 2-9 3Z',accent,ink,1.6);
    line('M-9-5L3-7 10-4',edge,2.2);
  };
  const fist = () => {
    p('M-10-16L7-19 17-10 17 9 11 17H-10L-17 10-17-7Z',metal,ink,3.3);
    p('M-13-9L-6-14 8-14 13-7 10 6 1 12-12 6Z',obsidian,ink,1.8);
    gem(0,-2,1.16,0);
    line('M-10-7L-6-2-9 2M10-7L6-2 9 2',rim,1.6);
    charge(0,-2,1.02);
    line('M-16 5L-10 11H11L15 6',edge,2.6);
    line('M-3 12V16M4 12V16',ink,2);
  };
  const golem = () => {
    const stride=run*.82;
    for (const s of sides)at(s*(14+stride*7),92-5*Math.max(0,s*stride),-.07*s*run,rockBoot);
    at(0,-3*Math.abs(run)+1.3*pulse-a*4,.045*run,()=>{
      p('M-24 43L-17 32H17L24 43 20 71 12 84H-13L-22 70Z',obsidian,ink,3.4);
      at(0,56,0,()=>{
        p('M-23-13L0-5 24-13 17 4 8 15 0 18-17 7Z',metal);
        p('M-23-11L0-2 22-10 12 0 0 9-14-1Z',coat,ink,2);
        gem(1,3,1.4+.08*pulse);
      });
      at(0,26,.06*run+.09*a,()=>{
        for(const s of sides)at(s*20,-3,0,horn,-s*.87,.9);
        p('M-25-5L-12-18H10L26-6 24 14 16 21H-16L-25 13Z',metal,ink,3.2);
        p('M-20-2L0 1 22-2 18 13 8 16-13 15-21 8Z','#150d32',ink,2.3);
        line('M-20-5L0-1 21-5',edge,2);
        gem(0,-6,1.26);
        if(promoted) at(0,-10,0,laurels,1.18);
        else line('M-20-8L-13-15-7-15M8-15L13-15 20-8',rim,1.8);
        for(const s of sides) at(s*10,7,-.28*s,()=>{
          o(0,0,4.7,blink?1:5.9,jewel);
          o(.9,-.5,2,blink ? .5:3.5,bright);
        });
      });
      for (const s of frontFirst) at(s*24,48+3*wind,-s*.27+run*.17-(s===1?1.18:-.52)*a+s*.21*wind,()=>{
        o(0,12,9.2,14.4+(s===1?9*a:0),obsidian,ink,3);
        p('M-15 1L-10-11 7-13 16-3 13 7-13 11Z',coat,ink,3);
        line('M-10 6L12 2M-9-9L6-11',edge,2.4);
        if(promoted)at(0,-5,.06,plate,.92);
        at(1,23+2*sin(4*t+s+phase)+(s===1?11:0)*a-6*wind,-.12*s+run*.13,fist,s,s===1?1:.94);
      });
    });
  };
  const greatHorn = () => {
    p('M0 3C-18 3-35-10-26-33Q-19-15-5-18L8-11Z',obsidian,ink,3);
    line('M-26-28Q-20-16-12-16L-5-16',edge,2.5);
    line('M-25-16L-20-20M-20-7L-14-17M-12-4L-7-15','#a677f5',3);
    line('M-15-4L-10-16',shine,1.8);
    gem(-10,-5,.68,.22);
  };
  const claw = () => {
    p('M-10-9L-9-19-2-13 5-19 9-10 8 1 2 7-8 4Z',obsidian,ink,2.5);
    line('M-7-11Q0-6 7-11',edge,2);
    p('M-8 0L-8 11-4 7 0 15 5 5 11 11 8-2Z',metal,ink,2);
    gem(0,-4,.68);
  };
  const boss = () => {
    const float=2.6*pulse+2.2*run;
    at(0,float-.8-4*a,.03*run,()=>{
      for (const s of sides)at(s*18,51,s*(-.18-.26*cos(t*4+phase)+.47*a-.26*wind),()=>wing(true),-s*.89,.92);
      for(const s of sides)at(s*13,58,s*.13*pulse,()=>{
        p('M0 0Q26 0 31 16Q35 26 44 20Q44 28 36 29L42 35Q27 36 21 24Q18 12 1 11Z',coat,ink,2.2);
        line('M6 4Q22 5 27 19Q30 32 37 32',edge,1.6);
      },s,1);
      at(0,68,.07*pulse,()=>{
        p('M-19-21L19-21Q32 6 41 12Q30 13 27 9L31 22 18 16 15 23 9 20 0 31-10 21-21 26-20 18-36 21-31 9-41 12Q-25-1-19-21Z',obsidian,ink,3);
        p('M-21-15L19-16Q15 4 22 15L11 10 0 24-10 11-22 17Q-13-1-21-15Z',coat,edge,2.1);
        p('M-14-12L0 2 15-12 6 6 0 18-9 3Z',obsidian,ink,1.7);
        gem(0,7,.74);
        for (const s of sides)at(20*s,-10,s*.21,()=>{
          p('M-6-10L0-13 22-18 17-6 21-1 8 6-4 4Z',metal,ink,2.5);
          line('M-1-9L10-5 19-13',edge,2);
        },s,1);
      });
      for (const s of sides)at(s*26,57,-s*.21-(s===1?1.69*a:-.58*a),()=>{
        line('M0 0V17',ink,12);
        at(0,18+s*2*pulse,0,claw,1.03);
        if(s===1)charge(0,20,1.19);
        if(s===1 && a>.2) at(0,23,t*4,()=>{
          o(0,0,12,12,evil?dusk:rose,edge,1.9);
          o(0,0,8,8,jewel,bright,1);
          twinkle();
        },a);
      });
      at(0,33,.04*pulse+.12*a,()=>{
        for(const s of sides)at(s*22,4,0,greatHorn,-s,1);
        p('M-24 8Q-33-15-13-20L0-27L12-20Q36-16 25 10L29 16 14 23 0 29-14 23-30 16Z',obsidian,ink,3.1);
        p('M-20-5L1 3 22-5 20 8 10 17 1 20-13 16-20 9Z','#0c0923',ink,2);
        for (const s of sides)at(s*11,6,-.22*s,()=>{
          p('M-8 2L-3-5 7-3 4 5-6 4Z',jewel,light,1.4);
          o(0,0,2.1,4,white);
        },1,blink ? .14:1);
        p('M-23-14L-9-8 0-26 9-8 23-14 19-6 10-2 0 7-10-2-19-6Z',amber,ink,1.8);
        gem(0,-7,1.25,0,evil?'#ff428a':sea);
        line('M-7 12L0 15 8 11',rim,1.8);
        fill('M-5 12L-2 18 0 14 4 13 6 17 8 11',white);
      });
      line('M-19 56Q-17 68 1 58Q18 67 19 56',edge,1.45);
      gem(1,58,1.07+.12*pulse,0,evil?'#ff428a':sea);
    });
  };

  // A new rank adds physical costume pieces. Their hinges ride the body
  // rather than the HUD, so crests and trailing feathers follow each step.
  const laurels = () => {
    for(const s of sides)at(0,0,0,()=>{
      p('M0 2L5-6 8-5 16-13 15-7 20-10Q17 3 5 4L0 6Z',starMetal,ink,1.8);
      line('M4 2L14-4',white,1.5);
    },s,1);
    gem(0,-1,1.04,0,mint);
    at(-2,-4,.18,twinkle,.43+.07*beat);
  };
  const mantle = kind => {
    if(kind==='bird'||kind==='cat')return;
    at(kind==='golem'?-21:-15,55+1.4*pulse-.9*Math.abs(run),.14+.16*beat-.15*run-.31*wind,()=>{
      p('M6-8Q-20-3-33-24Q-41-12-35-1L-43-7Q-42 7-30 13L-37 10Q-36 25-10 16L2 10Z',starMetal,ink,2.5);
      fill('M-31-15Q-17-3 0-6L-5 6Q-29 9-31-15Z',pearl);
      line('M-36-6Q-27 11-12 9M-32 9Q-24 15-16 12',white,2);
      at(-28,3,.3,twinkle,.47);
    },kind==='golem'?1.1:.93);
  };
  const heroWing = () => {
    p('M0 7L-10 4-6 2Q-19 1-19-14L-13-8-15-20Q-4-16 2-6Z',starMetal,ink,2.2);
    line('M-12-15Q-8-6-3-4M-13-4L-6 0',white,1.8);
  };
  const plate = () => {
    p('M1-10L13-12 10-7 16-7Q14 7 2 9L-11 3-5-6Z',starMetal,ink,2);
    line('M-5 1Q4 5 11-4',white,1.9);
    gem(0,-3,.61,.14,mint);
  };
  const flare = () => {
    p('M-5-5Q-22-6-32-25Q-25-21-18-22L-24-32Q-7-24-6-13L-8-25Q6-19 4-7Z',iris,ink,2.3);
    line('M-28-22Q-16-11-10-12M-19-27Q-6-22-6-12',shine,1.8);
    gem(-8,-9,.83,.44,iris);
  };

  // Moon tribunal • veiled crescent knight, rear train and swept polearm.
  // Blade, fan and long ribbon use separate axes so the silhouette opens
  // as the knight braces, then closes around the scythe's stroke.
  const sickle = () => {
    line('M0 32V-31',ink,6);line('M0 32V-31',moonSteel,3);
    line('M0 22V12M0-8V-24',gold,3.2);
    gem(0,32,.72,0,sea);
    at(0,-31,-.06,()=>{
      p('M-10-5Q15-23 30 3Q34 12 33 26Q25 2 11 4Q6 6 4 14L-6 8-10 10L-6 0Z',moonSteel,ink,2.6);
      fill('M-4-5Q21-16 29 9Q19-3 6 0L-3 7Z',enraged?iris:twilight);
      line('M1-9Q25-15 32 18',white,2.1);
      line('M7 6Q13-3 24 6',gold,1.5);
      p('M-4 4L-14-12-6-10-1-16 6-8 5 4Z',starMetal,ink,1.7);
      gem(0,-2,1.09,0,enraged?iris:sea);
      at(-2,-4,.35,twinkle,.46+.36*wind);
      charge(12,-5,1.12,enraged?pinkGlow:cyanGlow);
    });
    at(1,0,0,mitt,.88);
  };
  const moonFan = () => {
    for(let i=3;i>=0;i--) {
      at(3*i,0,-.15-.35*i+.23*beat+.14*run-.43*wind,()=>{
        p('M0 0Q-14-2-27 5Q-35 12-43 10Q-34 23-17 16L-20 20Q-6 19 5 5Z',i%2?(enraged?iris:ice):twilight,ink,2.3);
        line('M-35 13Q-14 12-6 4',i%2?white:gold,1.5);
      },1-i*.066);
    }
  };
  const courtRibbon = () => {
    p('M2 1Q-18 0-24 21C-28 32-45 27-50 16Q-51 32-37 36L-44 39Q-22 47-15 26Q-9 11 4 12Z',twilight,ink,2.2);
    line('M-46 27Q-25 44-19 18Q-14 5-3 3',gold,1.6);
    fill('M-22 22L-21 29-28 35-28 29Z',ice);
  };
  const moonLord = () => {
    const sway=sin(4.4*t+phase);
    at(-4,1+2*pulse+run-4*a,.025*run-.04*wind,()=>{
      glow(2,40,50,enraged?pinkGlow:cyanGlow);
      if(enraged) {
        // An eclipsed disk, with opposing crescents clocked to its rim.
        at(-5,42,-.32+.16*pulse,()=>{
          o(0,0,37,37,'#151239da','#f7ce74',2.2);
          o(0,0,34,34,null,'#f276cd',1.8);
          for(const s of sides) at(0,0,s===1?0:PI,()=>{
            p('M-39 10Q-44-23-16-36Q-36-18-31 4L-33 1Z',starMetal,ink,1.6);
            gem(-37,5,.69,.15,iris);
          });
        });
      }
      if(enraged)at(-16,36,-.17+.12*sway,flare,1.25,.97);
      at(-16,43,.26+.21*sway-.23*a,moonFan,.91);
      at(-9,51,.03+.2*pulse+.14*w,courtRibbon,.89);
      at(-8,39,-.25+.16*run+.14*sway,()=>{
        p('M-4-13Q-22-15-25 0Q-23 16-40 18Q-31 22-27 20Q-33 27-42 27Q-21 40-14 20L-13 28Q3 21 3 1Z',ice,ink,2.6);
        line('M-19-1Q-21 20-31 24M-14 9Q-18 27-25 28',white,2.1);
      });
      at(1,68,.075*sway,()=>{
        p('M-15-20L13-20Q17 5 31 16L17 14 20 19 5 18-4 30-19 20-29 22-26 16-38 16Q-18 6-15-20Z',twilight,ink,3);
        p('M-11-16L12-17Q10 1 17 11L5 10-3 23-11 11-25 12Q-11 1-11-16Z',enraged?iris:ice,ink,2);
        fill('M-2 18L-8-10 8-12Z',twilight);
        line('M-31 14L-18 12-5 26 4 14 21 13',gold,1.85);
        p('M-18-17L2-4 17-16 16-4 2 3-16-4Z',starMetal,ink,2);
        gem(1,-4,.94,.08,enraged?iris:sea);
        gem(-3,15,.55,.05,sea);
      });
      at(-17,49,.61+.25*sway-.58*wind,()=>{
        p('M-7 2Q-11 9-12 24L0 21 8 28 11 10 5-1Z',twilight);
        line('M-9 15Q-3 11 8 17',gold,2.3);
        at(0,18,-.2,mitt,.88);
      });
      at(12,48,-.98+.18*wind-.38*a,()=>{
        p('M-6-2L6 0Q13 11 9 24L0 18-10 23Q-16 10-6-2Z',twilight);
        line('M-9 13L0 10 9 15',gold,2.4);
      });
      for(const s of sides)at(s*14,49,-s*.12,()=>{
        p('M0 3Q13 0 17-12L16 1 21-3Q21 6 9 10Z',starMetal,ink,2);
        gem(10,4,.52,.35,sea);
      },s,1);
      at(-1,30,.06*sway+.15*a-.1*wind,()=>{
        p('M-23 10Q-30-21 1-23Q27-20 21 6Q17 20 3 22Q-19 21-23 10Z',twilight,ink,3);
        p('M-18-4Q-5 0 12-6L19-10Q27 4 13 16L5 21-8 15-17 4Z','#100f2f',ink,1.8);
        for(const s of sides) at(3+9*s,6,-.25*s,()=>{
          p('M-6-3Q-2-6 6-2Q4 6-4 4Z',enraged?'#ff559e':'#60f5ff',enraged?'#ffd9ba':white,1);
          o(0,0,1.35,3,white);
        },.92,blink ? .15:.83);
        p('M-18 10C-39-1-17-29 6-22Q25-18 22-3L15-9Q7-2-1 2L2-6Q-6 1-11 1L-13 15Z',ice,ink,2);
        line('M-18-4Q-16-12-9-13M-6-15L5-17',white,2.8);
        p('M-14-20Q-18-1 4-5Q15-7 18-23Q24-10 13 0L4 4-9-1Q-19-7-14-20Z',starMetal,ink,1.8);
        gem(4,-6,1.06,.08,enraged?iris:sea);
        p('M-19 10L-34-11-25-6-21-17-14-7-13 9Z',twilight,ink,2);
        line('M-30-7L-20 1-16-6',gold,1.8);
        if(enraged)at(-19,-1,.13*beat,flare,.71,.74);
        at(-18,8,.13+.23*pulse,()=>{gem(0,0,.82,.07,sea);line('M0 4V9',gold,1.4);gem(0,11,.55,0,iris)});
        line('M-6 13L2 17 12 12',gold,1.6);
      });
      at(29-3*wind+4*a,57-7*wind+2*a,.13+.06*pulse-.24*wind+1.16*a,()=>{
        if(a>.09) {
          c.globalAlpha*=a;
          fill('M30-14Q10-40-43-32Q-2-46 32-26Z','#c1ffffc9');
          line('M28-24Q7-49-21-41',enraged?'#ff84cf':white,2);
        }
      });
      at(29-3*wind+4*a,57-7*wind+2*a,.13+.06*pulse-.24*wind+1.16*a,sickle);
    });
  };

  // Null ward • an articulated obsidian shell. The innermost iris is carried
  // by a gimbal; the shields and hooked blades move independently outside it.
  const voidFin = () => {
    p('M0 8C-22 5-33-18-18-39Q-18-23-12-19L-8-31Q-4-15 8-10L9 0Z',abyss,ink,2.8);
    fill('M-19-33Q-21-6-2-2L-12-10-10-16Q-10-9 5-7L-1 1Z',enraged?iris:violet);
    line('M-21-28Q-28-6-3 5',enraged?gold:'#ed9fff',2.1);
    line('M-16-17L-14-10-10-6',white,1.5);
    at(-6,-2,.28,()=>gem(0,0,.73,-.17,iris));
  };
  const irisBlade = () => {
    p('M-4-12L8-6 12 4Q13 17-7 29L0 13-8 18-3 6-10-1Z',abyss,ink,2.2);
    fill('M-7 14L2 1 9-6 6 9-3 21 1 11Z',enraged?iris:violet);
    line('M6-4Q16 10-4 25',enraged?gold:'#ebc4ff',1.6);
    gem(0,-2,.86,.2,iris);
  };
  const nullEye = (amount) => {
    p('M-21 0Q-2-22 21 0Q2 23-21 0Z','#ff66cd',ink,2.2);
    fill('M-21 0Q-4-10 21 0Q-2 11-21 0Z',white);
    o(0,0,10,11,iris,'#5c0a51',1.5);
    o(0,0,8.5,8.5,null,enraged?shine:'#fff2fc',1.4);
    at(3+amount,-.3*pulse,0,()=>{
      p('M0-9Q7 0 0 9Q-7 0 0-9Z',ink,null);
      o(-2.4,-3.9,2.4,2.65,white);o(1.8,3,1.1,1.25,white);
    });
    line('M-19-3Q0-21 18-4',enraged?gold:'#fff2f1',1.75);
  };
  const lantern = () => {
    p('M-10-7L1-15 10-9 12 6 2 19-12 6Z',abyss,ink,2.5);
    p('M-7-4L0-9 8-3 7 4 0 12-8 4Z',iris,enraged?gold:'#f6b4ff',1.8);
    at(0,1,.23*pulse,twinkle,.89);
    line('M-10 0L-4 8 0 16 5 10',gold,1.5);
  };
  const voidLord = () => {
    const flutter=sin(t*3.1+phase);
    const open=enraged ? 1 : .18;
    const hue=enraged?'#ffd879':'#f5b3ff';
    at(0,49+2.9*pulse+1.5*run-3*a,.03*run,()=>{
      glow(0,0,enraged?69:50,voidGlow);
      at(0,0,-t*.35,()=>{
        o(0,0,37,37,'#260b4480',hue,1.8);
        o(0,0,34,34,null,'#d34fb9',1);
        for(let i=0;i<4;i++)at(0,0,i*PI/2,()=>{
          line('M-8-37L0-43 8-37',hue,1.8);
          gem(0,-37,.75,0,iris);
          o(24,-26,1.7,1.7,white);
        });
      });
      if(enraged) {
        at(0,0,.57*t,()=>{
          for(let i=0;i<6;i++)at(0,0,i*PI/3,()=>{
            p('M-6-35L-4-43 0-51 5-43 8-35 0-40Z',iris,ink,1.6);
            line('M0-49L2-42 0-40',white,1.5);
          });
        });
      }
      for(const s of sides){
        at(s*(18+5*open),-6+3*flutter,-s*(.19+.12*flutter+.18*wind),voidFin,-s,1);
        if(enraged)at(28*s,-7+flutter,s*(.73+.16*flutter),voidFin,-s*.82,.91);
        at((23+6*open)*s,15-4*a,-s*(.07+.16*beat+.37*wind),irisBlade,-s,1);
      }
      at(0,29+2*beat,.04*flutter,()=>{
        p('M-16-5L-6 14 0 22 9 11 15-8 1-2Z',abyss,ink,2);
        line('M-11-1L-6 9 0 18 6 9 10 1',hue,1.6);
        gem(0,7,.98,.04,iris);
      });
      at(0,-2,.07*flutter-.05*wind,()=>{
        p('M0-32L16-21 28-17 25 8 18 24 0 30-21 21-27 2-26-20-11-23Z',abyss,ink,2.9);
        o(0,1,24,23,'#100823',hue,1.4);
        at(0,1,t*.67,()=>{
          for(let j=0;j<4;j++)at(0,0,j*PI/2,()=>{
            line('M-12-16Q0-25 10-18',enraged?'#ff4d9b':'#ae70fd',3);
            o(14,-15,1.45,1.45,white);
          });
        });
        glow(0,1,24+12*wind,pinkGlow);
        at(0,1,-.03*flutter,()=>nullEye(.7*beat+2*wind),1.06,(blink||h>.71) ? .13 : 1+.21*a-.24*wind);
        for(const s of sides){
          at(s*7,-11-5*open-2*wind,.12*s*flutter,()=>{
            p('M-9 0L-6-17 1-9 14-14 26-28 21-9 14 3 8 0 3 5Z',enraged?violet:abyss,ink,2.3);
            fill('M-7 0L-4-11 3-5 14-10 23-21 16-6 6-3 2 1Z',iris);
            line('M-6 0L9-4 18-10',hue,1.9);
          },s,1);
          at(s*9,14+4*open-2*a,.14*s*beat,()=>{
            p('M-8 7L8 1 18-12 16 2 13 10-4 14Z',abyss,ink,2.3);
            line('M-6 8L10 3 15-5',hue,2.3);
          },s,1);
        }
        gem(0,-22-2*open,1.15,.05,iris);
        if(enraged) at(0,-27,.1*flutter,()=>{
          p('M-6 3L-8-4 0-13 8-4 6 3 0-3Z',starMetal,ink,1.7);
          gem(0,-5,.69,0,iris);
        });
        gem(0,23+3*open,.77,.03,iris);
      });
      for(const s of sides){
        const push=s===1 ? 17*a-5*wind : -6*a;
        at(s*(37+7*open+push),5+s*5*flutter-6*a,-s*.25,()=>{
          glow(0,0,19+7*wind,pinkGlow);
          lantern();
          if(s===1)charge(2,1,1.55,pinkGlow);
        },enraged?1:.87);
      }
      at(0,2,.15*cos(t+phase),()=>{
        line('M-36 0Q-10 12 14 11Q32 10 38 1',hue,1.15);
        o(-17,8,1.3,1.3,white);o(18,10,1.3,1.3,white);
      });
    });
  };

  // The star reader. Her ponytail, shawl, rabbit and astrolabe each keep
  // independent time: soft pieces trail a step, while the wand leads it.
  const lagoon = grad(-24,14,'#e6fff3','#7ce4d3','#348f9d','#1e516e');
  const tide = grad(-12,31,'#d6fcde','#6fd7c5','#297e8c','#183d68');
  const peacock = grad(-17,17,'#331f5f','#1a2e61','#126681','#38b9b4');
  const silk = grad(-11,14,'#fff9ef','#fffdf9','#ffd4db','#cb9fc1');
  const ruby = grad(-9,9,'#ff86a1','#e73168','#98134d','#621e53');
  const spark = () => {
    p('M0-9L2-2 8 0 2 2 0 9-2 2-8 0-2-2Z',shine,'#ca773b',1.2);
    at(0,0,0,twinkle,.55);
  };
  const bunnyEar = () => {
    p('M0 2Q-2-4-8-13Q-15-19-9-22Q-1-24 3-2L3 2Z',white,ink,1.65);
    fill('M-7-18Q0-11 1-2Q-2-4-7-18Z','#ffa8be');
    fill('M-4-18Q-7-20-11-18Q-12-25-4-18Z','#90a5ff');
  };
  const bunny = () => {
    const flap=sin(t*10+phase);
    for(const s of sides)at(s*6,4,-.1+s*.34*flap,()=>{
      p('M0 4Q-16 3-15-10L-8-5-9-10 1-3Z',silk,ink,1.8);
      line('M-10-4L-2 1',gold,1.6);
    },-s,1);
    o(-8,11,4.7,4.4,white,ink,1.65);
    o(-2,9,7.2,8,silk,ink,2);
    o(-5,15,4.2,2.8,white,ink,1.5);
    o(3,15,3.6,2.7,white,ink,1.5);
    at(-6,-8,-.32+.1*beat-.35*w-.28*wind,bunnyEar);
    at(4,-9,.74+.19*beat-.25*w-.17*wind,bunnyEar,.95);
    p('M-11-4Q-9-12-1-12Q9-13 11-5Q15 6 2 7Q-13 8-11-4Z',silk,ink,2.1);
    for(const s of sides){
      const x=1+s*4.8;
      if(h>.55||blink) line(s<0?'M-6-1Q-4-4-2-1':'M4-1Q6-4 8-1',ink,1.5);
      else {o(x,-2,1.9,2.8,'#25396f');o(x-.4,-3,.85,1.07,white)}
      o(x+s*2,1.3,1.7,1.1,'#ff9dab');
    }
    fill('M-1 1Q0 6 3 1Z','#db476c');
    at(0,-11,0,spark,.48);
    gem(0,7,.59,.1,ruby);
    if(promoted) at(0,-13,.03*pulse,crown,.43);
    if(wind>.22 || a>.28)at(15,-6,.32,twinkle,.75*(a+wind));
  };
  const ponytail = () => {
    at(-14,4,-.06+.18*beat+.17*w+.19*a,()=>{
      p('M9-10Q-14-17-21 4T-46 17Q-36 32-19 21Q-13 17-9 10Q-12 28-27 32Q-2 36 6 13Z',tide,ink,2.4);
      line('M2-4Q-10 0-19 15Q-29 26-39 21M-7 22Q-16 30-21 30','#83f2df',1.7);
    });
    p('M0 5Q-4-12-16-13Q-32-14-37-1Q-43 10-50 7Q-45 16-33 12Q-40 20-47 18Q-28 30-18 12L-19 17Q-8 14-6 3Z',tide,ink,2.5);
    fill('M-4-1Q-17-10-30 1Q-15-2-6 5Z','#277589');
    line('M-27-7Q-16-13-8-5M-36 6L-32 0M-26 16Q-16 11-15 6','#ebffdf',2.4);
    at(-14,9,.16*beat+.23*run,()=>{
      p('M3-3Q-6 0-9 11Q-11 20-18 21Q-12 24-4 19L2 7Z',silk,'#794466',1.6);
      line('M0 1Q-3 12-7 16',gold,1.3);
    });
  };
  const lily = () => {
    for(let i=0;i<5;i++)at(0,0,i*PI*.4,()=>{
      p('M0 1Q-6-4-3-10Q4-9 0 1Z',silk,'#95547a',1.15);
    });
    o(0,0,3,3,gold,ink,1);
    o(-.6,-1,1.35,1.4,white);
  };
  const starCirclet = () => {
    o(0,-1,16,4,null,ink,3.6);
    o(0,-1,16,4,null,gold,1.9);
    p('M-16-4L-18-12-9-6-6-12 0-6 7-13 10-7 18-12 16-4Q0 2-16-4Z',starMetal,ink,1.5);
    line('M-14-5Q4 0 15-5',shine,1.5);
    at(2,-9,.04*pulse,spark,promoted?1.21:.93);
    gem(2,-5,.59,0,ruby);
    if(promoted)for(const s of sides)at(14*s,-9,.28*s,spark,.72);
  };
  const heroHead = () => {
    p('M-23 13Q-36-9-18-21Q-10-28 3-26Q23-26 26-8Q29 10 16 15Z',lagoon,ink,2.8);
    p('M-20-9Q-11-21 11-17Q23-14 22 1Q24 17 4 20Q-17 20-19 8Q-26 7-24 1L-20-1Z',blush,ink,1.95);
    for(const side of sides) {
      const x=5+side*9.6;
      o(x+side*3,8,4.4,2.6,'#ff9d9e');
      at(x,3,-.1*wind*side,()=>{
        if(h>.48 || blink) {
          line(side>0?'M4-3L-3 0 4 3':'M-4-3L3 0-4 3',deep,2.05);
          return;
        }
        o(0,0,5.35,6.7,white,'#5d2a3d',1.3);
        o(.8,.1,4.55,6.53,'#5a2830');
        o(.9,1.9,3.8,4.5,'#e47229');
        fill('M-2 4Q2 2 4 4Q1 8-2 4Z','#ffdf57');
        o(1.2,-.2,2.06,3.9,'#331939');
        o(-1.28,-2.4,2,2.26,white);
        o(2.5,2,1.05,1.1,white);
        line(side>0?'M-4-4Q-1-8 4-5L7-7':'M-7-7L-5-5Q-1-8 4-5','#462038',2.43);
      },1,1-.11*wind);
    }
    if(wind>.13 || a>.1 || h>.24) o(5,12,2.45,2.7,'#a1294e',ink,1);
    else p('M1 11Q5 12 9 10Q6 17 1 11Z','#ff8295','#9b3649',1.05);
    p('M-21 8Q-31-12-15-20Q0-30 17-20Q27-13 24 3Q21-8 12-12Q11-5 16-4Q10-3 6-11L9-5Q-1-5-4-16Q-11-8-7-4Q-13-4-13-8Q-18-4-17 11Z',lagoon,ink,1.85);
    line('M-18-7Q-18-14-10-16M-4-17Q-3-11 2-10M9-17L14-15M17-13L21-9','#d5ffe6',2.13);
    at(-17,-3,-.04+.15*run+.09*beat,()=>{
      p('M2-2Q-5 7-1 14Q2 18-2 22Q6 19 3 12Q0 7 3 4Z',tide,ink,1.55);
      line('M-1 3L-1 8','#beffda',1.6);
      gem(-6,14,.69,.11,ruby);
    });
    at(2,-19,.05+.04*beat,starCirclet,.95);
    at(-20,-13,.12*beat,lily,1.04);
    at(-24,-4,-.33,lily,.64);
  };
  const starRod = () => {
    line('M0 20V-28',ink,5.9);line('M0 20V-28',starMetal,3.2);
    line('M0 6V-8',ruby,3);
    gem(0,19,.68,.03,ruby);
    at(0,-32,.28*beat+1.6*a+.95*wind,()=>{
      if(promoted){
        glow(0,0,21,goldGlow);
        for(const s of sides)at(10*s,0,.25*s,heroWing,-s*.42,.46);
      }
      o(0,0,11,11,twilight,ink,4.2);
      o(0,0,11,11,null,gold,2.8);
      o(0,0,7,13,null,shine,1.08);
      at(0,0,.1,spark,1.16);
      gem(0,0,.66,.12,ruby);
      for(const s of sides)at(0,12*s,.18,twinkle,.4);
      charge(0,0,1.28,wind?goldGlow:pinkGlow);
    });
  };
  const dressBow = () => {
    for(const s of sides) {
      at(1,0,s*(.14*beat+.18*run),()=>{
        p('M0-1Q8-4 12 8L17 13 9 13 6 17 0 3Z',ruby,ink,1.7);
        line('M6 12L14 10',gold,1.25);
      },s,1);
      at(0,0,s*.12*beat,()=>{
        p('M0 0Q7-9 15-8L13-1 16 5Q7 8 0 1Z',ruby,ink,1.9);
        line('M5-1L11-4',light,1.8);
      },s,1);
    }
    o(0,0,5.6,6.5,ruby,gold,1.9);o(-1.3,-2.8,1.51,1.61,white);
  };
  const starDress = () => {
    p('M-14-17H9Q13 1 25 10L20 14 15 13 12 17 5 15-1 18-8 16-14 18-17 14-23 14-27 9Q-14-4-14-17Z',silk,ink,2.5);
    p('M-14-15H9Q14 2 22 7Q0 18-23 6Q-13-2-14-15Z',peacock,ink,1.7);
    line('M-19 6Q-2 15 19 7M-11-2Q0 3 10-2',gold,1.8);
    line('M-13 5L-10 1M7 3L10 8','#8bffef',1.65);
    gem(-10,3,.54,0,mint);
  };
  const hero = () => {
    const bob=1.14*pulse-3*Math.abs(run)-3*recoil+2.4*wind;
    for(const s of sides)at(s*5,78-3*w*Math.max(0,s*cos(gait)),-.17*s-.42*run*s,()=>{
      p('M-5 0L6 0 5 11Q14 13 11 19Q4 22-6 20L-7 14Z',silk,ink,2.3);
      p('M-7 10L1 14 6 10Q12 11 13 19L-7 20Z',peacock,ink,1.8);
      line('M-5 17L10 17',gold,1.9);
      gem(1,12,.47,0,ruby);
    });
    at(0,bob,.03*run-.045*wind,()=>{
      at(-15,19+.91*beat,.03+.17*pulse+.16*run+.15*w+.23*a,ponytail,.8-.09*h,.96);
      at(-9,54,.08+.15*pulse+.18*run+.27*w,()=>{
        p('M2-2Q-14 1-24 15Q-33 27-44 19Q-42 31-30 31L-37 35Q-10 40 5 15Z',peacock,ink,2.45);
        line('M-38 26Q-24 36-12 17M-9 13L-4 9',gold,1.87);
        gem(-22,24,.64,.54,mint);
      });
      if(promoted)for(const s of sides)at(13*s,54,s*(.21+.12*beat),heroWing,-s*.96,.9);
      at(0,69,.08*run,starDress);
      at(-12,56,.37+.43*run+.71*wind+.14*a,()=>{
        p('M-7-1Q-8 10-10 14L-5 13-3 17 3 15 9 16 6 0Z',silk,ink,1.9);
        p('M-9 5Q-7-8 2-6L8 0 7 7Q1 3-9 5Z',twilight,ink,1.8);
        line('M-8 5L6 6',gold,1.45);at(0,17,-.1,()=>o(0,0,5.4,5.6,silk,ink,1.9));
      });
      at(11,58,-1.08-.74*a+.04*run-.09*wind,()=>{
        p('M-7 1L5-2 6 16-6 17Z',silk,ink,1.9);
        line('M-6 13L5 13',gold,2.25);
        at(0,19,1.49+.05*beat+1.17*a-.16*wind,()=>{
          at(0,0,0,starRod,.96-.08*a);o(0,0,5.6,6.4,silk,ink,2);
          line('M-3-3L0-1','#d39698',1.2);
        });
      });
      at(0,34,-.067*run-.11*wind+.09*a,heroHead,1.035);
      at(3,59,.04*beat+.04*run,dressBow,promoted?1.13:1);
    });
    at(-41-3*beat+9*a+6*h,65+3.1*sin(4.7*t+phase)-4*wind+.26*bob,.085*beat+.1*w-.1*wind,bunny,.82);
  };

  const draw = {wisp,guard,archer,cat,mage,bird,golem,boss,hero};
  return (kind,team,x,y,size,pose) => {
    t=pose.time ?? pose.age ?? 0;
    w=pose.walk ?? 0;
    a=pose.attack ?? pose.fire ?? 0;
    h=pose.hit ?? 0;
    phase=(pose.seed ?? pose.id ?? 0)*13.17;
    evil=team<0;elite=pose.elite;kindName=kind;
    promoted=!evil&&!!pose.promoted;enraged=!!pose.enraged;
    twist=pose.twist===6 ? 6 : pose.twist===7 || enraged ? 7 : 0;
    // Animate the final quarter-second of an attack cooldown independently
    // of the impact impulse (attack 1 -> 0). No charge while incapacitated.
    const ready=pose.cd==null || pose.stun>0 || pose.sleep>0 || w>.5 ? 0 : 1-pose.cd/.25;
    const q=a>.01 ? 0 : Math.min(1,Math.max(0,pose.charge ?? ready));
    wind=q*q*(3-2*q); recoil=a*a;beat=sin(t*6.3+phase);
    glint=evil?cyanGlow:promoted?goldGlow:pinkGlow;
    style=promoted?starMetal:evil?obsLight:amber;
    gait=t*12+phase;run=sin(gait)*w;pulse=sin(3.4*t+phase);
    blink=(t+(phase%4)+4)%3.93<.092&&!a&&!h;
    edge=evil?'#8ddaff':gold;rim=evil?'#b7bdff':shine;
    coat=evil?dusk:rose;metal=evil?obsLight:pearl;
    accent=evil?'#59369a':'#a82960';bright=evil?'#c9fffb':shine;
    jewel=evil?'#21e7ff':'#fa4571';light=evil?'#aefff9':'#ffa593';
    if(promoted) {
      edge='#ffde73';rim='#ffffd8';metal=starMetal;bright='#fff2c2';
      jewel='#20c9c5';light='#b9fff7';accent='#aa2655';
    }
    c.save();
    c.translate(x,y);c.scale((evil?-1:1)*size/100,size/100);
    c.lineJoin='round';c.lineCap='round';
    c.rotate(-h*(kind==='hero' ? .095 : .19)-.045*wind);
    c.translate(5*a-5*h-2*wind,-100-h*3);
    if(promoted) mantle(kind);
    if(kind==='boss' && twist) (twist===6?moonLord:voidLord)();
    else (draw[kind]||wisp)();
    if(elite && !promoted && !(kind==='boss'&&twist)) at(kind==='boss'?0:-10,9+1.4*pulse,kind==='boss'?0:-.17,crown,.95);
    if(promoted && kind==='boss') at(0,11,.03*beat,laurels,1.05);
    if(h>.12) at(18,44,.2,twinkle,h*2);
    c.restore();
  };
}

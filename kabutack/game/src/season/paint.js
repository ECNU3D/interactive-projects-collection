export function brushes(ctx){
 function fill(color,stroke,w){
   if(color){ctx.fillStyle=color;ctx.fill()}
   if(stroke&&w){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}
 }
 function box(x,y,w,h,c,r=18,s,sw=3){ctx.beginPath();ctx.roundRect(x,y,w,h,Math.max(0,r));fill(c,s,sw)}
 function disc(x,y,r,c,s,sw=3){ctx.beginPath();ctx.arc(x,y,Math.max(r,0),0,Math.PI*2);fill(c,s,sw)}
 function line(x,y,a,b,c,w=4){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);fill(null,c,w)}
 function star(x,y,r,col='#ffd438'){
   ctx.save();ctx.translate(x,y);ctx.beginPath();
   for(let i=0;i<10;i++){
     const a=Math.PI*i/5,d=r*(i%2?.49:1);ctx.lineTo(Math.sin(a)*d,-Math.cos(a)*d);
   }
   ctx.closePath();fill(col,'#fff4a7',r*.102);
   ctx.globalAlpha*=.43;ctx.beginPath();ctx.moveTo(0,-r*.89);ctx.lineTo(0,0);ctx.lineTo(-.84*r,-.27*r);ctx.lineTo(-.26*r,-.38*r);fill('#fff');ctx.restore();
 }
 function text(s,x,y,size=28,c='#fff',align='center'){
   ctx.save();ctx.font='900 '+size+'px "Microsoft YaHei UI","PingFang SC",sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';
   if(/^#[c-f]/i.test(c)){ctx.strokeStyle='#04204165';ctx.lineWidth=Math.max(1.8,.102*size);ctx.strokeText(s,x,y+1)}
   ctx.fillStyle=c;ctx.fillText(s,x,y);ctx.restore();
 }
 function btn(s,x,y,w,h,color='#18588a'){
   const r=Math.min(18,h*.32);
   box(x,y+5,w,h,'#0b2548',r);box(x,y,w,h,color,r,'#fff',3);
   box(x+3,y+3,w-6,h*.42,'#ffffff18',r*.75);
   text(s,x+w/2,y+h/2,Math.min(32,h*.46,(w-15)/Math.max(1,String(s).length)));
 }
 return {box,disc,text,line,ctx,star,btn};
}
function gradient(c,end,colors){
 const g=c.createLinearGradient(0,0,0,end);colors.forEach((x,i)=>g.addColorStop(i/(colors.length-1),x));return g;
}
function art(canvas,type,poster){
 const c=canvas.getContext('2d'),{box,disc,line,star}=brushes(c);
 c.setTransform(canvas.width/960,0,0,canvas.height/540,0,0);
 let seed=551;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 const night=type==='night'||type==='space',dusk=type==='sunset',stadium=type==='stadium',indoor=['workshop','school','arcade'].includes(type);
 const colors=night?['#0e2351','#4342a5','#e795e1']:dusk?['#5d418e','#ea7780','#ffcc75']:indoor?['#123459','#286395','#4a9cab']:['#0860ba','#23b8fb','#c4edff'];
 box(0,0,960,540,gradient(c,318,colors),0);
 if(indoor){
   for(let x=0;x<1000;x+=118){
     box(x-5,-8,108,313,'#001c4f3a',6,'#afe5ff24');
     for(let y=0;y<300;y+=58)box(x+5,y,87,49,type==='school'?'#d4fff51a':'#80ddff14',3);
   }
   for(let j=0;j<6;j++)box(j*175-26,24,130,10,'#b0f7ff90',4);
 }else{
   disc(766,108,46,'#fffbbc');
   disc(766,108,62,'#fffdda3a');
   if(night||poster)for(let i=0;i<90;i++){const x=rnd()*960,y=rnd()*300;
     if(i%12)disc(x,y,.6+rnd()*1.5,'#ffffffa6');else star(x,y,rnd()*6+4,'#fffde8')
   }
   if(!night)for(let i=0;i<12;i++){
     const x=rnd()*1060-80,y=rnd()*172+67,r=8+22*rnd();
     c.save();c.globalAlpha=.34;box(x,y,5*r,r,'#fff',r);disc(x+1.7*r,y,r,'#fff');disc(x+3*r,y,.72*r,'#fff');c.restore();
   }
   if(type!=='space'&&type!=='sky'){
    for(let i=0;i<26;i++){
      const x=i*40,r=31+rnd()*72;disc(x,317,r,type==='snow'?'#a8d4ed':night?'#475493':'#548ebbaa');
    }
    if(!['forest','beach','snow'].includes(type))for(let i=0,x=-12;x<960;i++){
      const w=rnd()*35+24,h=25+rnd()*83+(i%8?0:47);
      box(x,327-h,w,h,night?'#182d63':dusk?'#794276':'#357fb2',1);
      for(let u=6;u<w-6;u+=12)for(let j=7;j<h;j+=14)
        box(x+u,327-h+j,6,8,rnd()<.42?(night||dusk?'#ffcf7a':'#9ed6ff'):'#20336635',1);
      x+=w+2;
    }
    if(!night&&type!=='beach'&&!stadium)for(let x=-8;x<991;x+=42){
      disc(x,304,38,type==='snow'?'#cde6fc':'#309f89');disc(x+21,319,35,type==='snow'?'#e7fbff':'#40c088');
    }
   }
 }
 if(stadium||type==='snow'){
   box(0,226,960,101,'#224677',0);
   for(let i=0;i<900;i++)disc(rnd()*960,231+rnd()*88,3.2,['#fff','#67acff','#ff8c61','#ffe474'][i%4]);
   for(let j=0;j<3;j++)box(0,267+j*32,960,6,'#072449b3',0);
   for(const x of [64,896]){
     box(x-4,113,8,119,'#3566a6',0);box(x-46,92,92,51,'#123667',5);
     for(let i=0;i<8;i++)disc(x-30+i%4*20,107+20*(i>>2),7,'#fff9de');
   }
 }
 const floor={beach:'#ebb869',park:'#3caf84',forest:'#288667',stadium:'#27a479',snow:'#8ec7e4',street:'#436e93',sky:'#4ab8ed',sunset:'#7b4678'}[type]||'#1c4471';
 if(type==='beach'){box(0,222,960,100,'#138cb6',0);for(let i=0;i<28;i++)box(rnd()*960,231+rnd()*80,46,3,'#b2f5ff',3)}
 if(!['space','sky'].includes(type)){
   box(0,314,960,230,floor,0);
   box(0,309,960,7,'#c8f6ffaf',0);
   for(let i=0;i<5;i++)box(0,317+Math.pow(i,2)*12,960,2+i*.43,'#ebfaff24',0);
   for(let i=-9;i<=9;i++)line(480+i*57,314,480+i*126,540,'#f5feff21',2);
 }
 if(type==='space'){
   box(0,300,960,240,gradient(c,540,['transparent','#88579e','#252974']),0);
   for(let j=0;j<110;j++)disc(960*rnd(),540*rnd(),rnd()*2,'#f1e6ffbd');
 }
 if(poster){
   c.save();c.translate(290,235);for(let i=0;i<19;i++){c.rotate(2*Math.PI/19);c.beginPath();c.moveTo(0,0);c.lineTo(-68,-880);c.lineTo(68,-880);c.fillStyle='#fff1';c.fill()}c.restore();
   const g=c.createLinearGradient(310,0,735,10);g.addColorStop(0,'#0b284100');g.addColorStop(1,'#091b43b3');box(0,0,960,540,g,0);
 }
}
export function backdrop(type,poster=false){
 const layer=document.createElement('canvas');layer.width=1440;layer.height=810;art(layer,type,poster);return layer;
}

// A ball in front of the player's hands and an opponent behind them must
// stay on opposite sides of the WebGL canvas. Keep the same board coordinates
// for both layers, even for draw routines that capture g.ctx at creation.
export function boardLayers(canvas,glass){
  const back=canvas.getContext('2d',{alpha:false}),front=glass.getContext('2d');
  let active=back,used=false;
  const methods=new Map();
  const ctx=new Proxy(back,{
    get(_,key){
      if(typeof active[key]!=='function')return active[key];
      if(!methods.has(key))methods.set(key,(...args)=>active[key](...args));
      return methods.get(key);
    },
    set(_,key,value){active[key]=value;return true}
  });
  function begin(){
    if(used)front.clearRect(0,0,glass.width,glass.height);
    used=false;
    back.save();back.setTransform(1.5,0,0,1.5,0,0);back.lineJoin=back.lineCap='round';
  }
  function overlay(draw){
    used=true;front.save();front.setTransform(back.getTransform());
    front.lineJoin=front.lineCap='round';active=front;
    try{draw()}finally{active=back;front.restore()}
  }
  return {ctx,begin,overlay,end(){back.restore();if(glass.hidden===used)glass.hidden=!used}};
}

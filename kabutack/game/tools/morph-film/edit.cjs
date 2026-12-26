// Compose the 84.8-second film at 60 fps from the recorded game frames.
// node edit.cjs 12.5 30     writes proofs;  node edit.cjs part K  encodes one of six parts;
// node edit.cjs join        joins the parts and adds the sound.
const fs=require('node:fs'),path=require('node:path'),{spawn,spawnSync}=require('node:child_process'),{once}=require('node:events');
const root=path.resolve(__dirname,'../..'),tmp=path.join(root,'test-results/morph'),dest=path.resolve(root,'../release/morph');
const {createCanvas,loadImage,GlobalFonts}=require(path.join(root,'test-results/launch/modules/node_modules/@napi-rs/canvas'));
const {names,drag}=require('./shots.cjs');
const W=1920,H=1080,FPS=60,FRAMES=5088,PARTS=6;
const canvas=createCanvas(W,H),c=canvas.getContext('2d');
const captions=JSON.parse(fs.readFileSync(tmp+'/captions.json','utf8'));
const joints=JSON.parse(fs.readFileSync(tmp+'/rushes/B01.json','utf8'));
const ink='#07142e',white='#fffef6',gold='#ffe14a',ice='#c6f6ff',red='#ff3b4e';
const FONT='"Noto Sans SC","HarmonyOS Sans SC","Microsoft YaHei"';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),out=x=>1-(1-clamp(x))**3,mix=(a,b,k)=>a+(b-a)*k;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const pop=x=>{x=clamp(x);return x>=1?1:1-Math.pow(2,-9*x)*Math.cos(x*9)};

function poly(color,...p){c.fillStyle=color;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()}
function box(x,y,w,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function grad(x,y,X,Y,...stops){const g=c.createLinearGradient(x,y,X,Y);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g}
function text(s,x,y,px,fill,{align='left',outline=0,stroke=ink,drop=0,lean=0,limit=0,weight=900}={}){
  c.save();c.translate(x,y);c.transform(1,0,lean,1,0,0);
  c.font=`${weight} ${px}px ${FONT}`;c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';
  const w=c.measureText(s).width;if(limit&&w>limit)c.scale(limit/w,1);
  if(outline){c.strokeStyle=stroke;c.lineWidth=outline*2;if(drop)c.strokeText(s,0,drop);c.strokeText(s,0,0)}
  c.fillStyle=fill;c.fillText(s,0,0);c.restore();return Math.min(w,limit||w)}
function hero(s,x,y,px,{align='center',limit=1700,edge='#b5310b',fill}={}){
  // Television-style lettering: dark shadow, white rim, coloured rim, bright face.
  const o={align,lean:-.12,limit};
  text(s,x,y,px,ink,{...o,outline:px*.15,drop:px*.09});
  text(s,x,y,px,white,{...o,outline:px*.095,stroke:white});
  text(s,x,y,px,edge,{...o,outline:px*.05,stroke:edge});
  text(s,x,y,px,fill||grad(0,-px*.45,0,px*.45,'#fffde0','#ffe54d','#ffb01e'),o)}
let cache=new Map();
async function img(name){
  if(cache.has(name))return cache.get(name);
  const im=await loadImage(`${tmp}/rushes/${name}.jpg`);
  if(cache.size>10)cache.delete(cache.keys().next().value);cache.set(name,im);return im}
function draw(im,zoom=1,fx=.5,fy=.5,X=0,Y=0,w=W,h=H){
  const sw=im.width/zoom,sh=im.height/zoom,sx=clamp(fx*im.width-sw/2,0,im.width-sw),sy=clamp(fy*im.height-sh/2,0,im.height-sh);
  c.drawImage(im,sx,sy,sw,sh,X,Y,w,h)}
function flash(k,color='255,255,255'){if(k>0)c.fillStyle=`rgba(${color},${clamp(k)})`,c.fillRect(0,0,W,H)}
function speed(t,x,y,strength,color='255,255,255'){
  if(strength<=0)return;c.save();c.translate(x,y);
  for(let i=0;i<64;i++){const a=i*2.39996+Math.floor(t*30)*.7,r=430+((i*97)%260),w=.004+((i*31)%10)*.0013;
    c.fillStyle=`rgba(${color},${strength*(.25+((i*53)%50)/100)})`;c.beginPath();c.moveTo(Math.cos(a)*r,Math.sin(a)*r);
    c.lineTo(Math.cos(a-w)*2200,Math.sin(a-w)*2200);c.lineTo(Math.cos(a+w)*2200,Math.sin(a+w)*2200);c.fill()}
  c.restore()}
function key(label,x,y,press,word){
  const d=press*9;box(x-62,y-54+13,124,118,22,'#8b98b5');box(x-62,y-60+d,124,114,22,grad(0,y-60,0,y+54,'#ffffff','#dfe8f8'));
  text(label,x,y-4+d,74,ink,{align:'center'});
  if(word)text(word,x+88,y,56,gold,{outline:7,drop:5})}
function cursor(x,y,down){
  if(down){c.strokeStyle='rgba(255,225,74,.95)';c.lineWidth=8;c.beginPath();c.arc(x+4,y+4,44,0,7);c.stroke()}
  c.save();c.translate(x,y);c.scale(1.05,1.05);c.beginPath();[0,0,2,66,18,51,32,82,48,75,34,45,57,43].forEach((v,i,a)=>{if(i%2===0)c.lineTo(v,a[i+1])});c.closePath();
  c.lineWidth=9;c.lineJoin='round';c.strokeStyle=ink;c.stroke();c.fillStyle=white;c.fill();c.restore()}
function chip(s,x,y,px,bg,fg,k=1,align='left'){
  if(k<=0)return;c.save();c.font=`900 ${px}px ${FONT}`;const w=c.measureText(s).width+px*1.1,h=px*1.62;
  c.globalAlpha=clamp(k*1.6);c.translate(align==='center'?x:x-(1-out(k))*120,y);const X=align==='center'?-w/2:0;
  c.transform(1,0,-.14,1,0,0);box(X+4,-h/2+7,w,h,9,'rgba(4,12,32,.8)');box(X,-h/2,w,h,9,bg);
  text(s,X+w/2,1,px,fg,{align:'center'});c.restore()}

const cast={
 B02:{at:16,len:5.6,c:['#0f7a45','#07402a'],e:'#0c5b34',tag:'超级变换形态',steps:[[1.35,'双拳相碰'],[2.5,'头顶掀开'],[3.65,'徽章扣上'],[4.35,'头盔升起']],end:4.62},
 B05:{at:21.6,len:4.8,c:['#e09a00','#3a2500'],e:'#6b3d00',tag:'超级变换形态',steps:[[.35,'倒立翻身'],[1.95,'红脸转到腰后'],[3.0,'肩甲展开'],[3.55,'头盔升起']],end:3.97},
 B04:{at:26.4,len:4.0,c:['#7c3fc4','#2f1258'],e:'#4c1b8c',tag:'超级变换形态',steps:[[.25,'双钳举起'],[1.05,'钳壳打开'],[1.95,'拳头伸出'],[3.05,'出拳亮相']],end:2.62},
 B08:{at:30.4,len:4.0,c:['#2b4fd0','#0c1c5c'],e:'#14309a',tag:'超级变换形态',steps:[[.1,'背甲打开'],[.5,'头盔升起'],[1.05,'左右踢腿'],[1.95,'小腿伸长']],end:2.27},
 B09:{at:34.4,len:4.8,c:['#c3162c','#1d1014'],e:'#7c0a1c',tag:'超级变换形态',steps:[[.2,'鲨口开合'],[1.3,'鲨鱼头后翻'],[2.9,'露出面罩'],[4.0,'举拳亮相']],end:3.87},
 B06:{at:39.2,len:4.0,c:['#d6381d','#2a0d08'],e:'#8c1d0b',tag:'超级变换形态',steps:[[.4,'收腿缩身'],[1.25,'合成车轮'],[1.85,'原地滚动'],[2.75,'展盾起身']],end:2.97},
 B07:{at:43.2,len:3.2,c:['#3f9d10','#12380a'],e:'#276b08',tag:'超级变换形态',steps:[[.12,'跃起翻身'],[.85,'双腿展开'],[1.55,'脚蹼翻腕'],[2.05,'潜水盔升起']],end:2.42},
 DK:{at:46.4,len:6.4,c:['#c81624','#4a060c'],e:'#86101a',tag:'工程机变人形',steps:[[.6,'护目镜抬起'],[1.45,'头部分离'],[2.2,'单脚侧翻'],[4.2,'舱门打开'],[5.05,'卡布达入舱']],end:5.77},
 TJ:{at:52.8,len:4.8,c:['#27457f','#0a1530'],e:'#142a5c',tag:'鲨形变人形',steps:[[.75,'鲨鱼头弹起'],[1.35,'双鳍飞出'],[2.1,'左臂接盾'],[3.0,'双鳍合刀']],end:2.97},
};
function panel(id,t){
  const r=cast[id],k=out(t/.24),away=smooth((t-r.len+.16)/.16),dx=-760*(1-k)-760*away;
  c.save();c.translate(dx,0);
  poly('rgba(3,9,26,.55)',0,0,690,0,525,H,0,H);
  poly(r.c[0],0,0,664,0,500,H,0,H);
  poly(grad(0,0,560,H,r.c[0],r.c[1]),0,0,650,0,486,H,0,H);
  c.save();c.beginPath();c.moveTo(0,0);c.lineTo(650,0);c.lineTo(486,H);c.lineTo(0,H);c.clip();
  for(let j=0;j<24;j++)for(let i=0;i<16;i++){const s=clamp((j-9)/15)*(1-i*.035)*10;if(s>.4){c.fillStyle='rgba(255,255,255,.075)';c.beginPath();c.arc(20+i*38+(j%2)*19,120+j*42,s,0,7);c.fill()}}
  c.restore();
  poly(gold,664,0,680,0,516,H,500,H);
  chip(r.tag,64,132,34,'rgba(3,10,28,.72)',gold,out((t-.12)/.25));
  const n=names[id],px=n.length>4?100:n.length===3?142:116;
  const z=1+.55*(1-out((t-.05)/.2));c.save();c.translate(60,250);c.scale(z,z);c.globalAlpha=clamp((t-.03)*9);
  hero(n,0,0,px,{align:'left',limit:510,edge:r.e});c.restore();
  r.steps.forEach(([at,s],i)=>{
    const y=392+i*(r.steps.length>4?98:108),on=t>=at,next=r.steps[i+1]?.[0]??99,now=on&&t<next,q=out((t-at)/.22);
    c.save();c.translate(64-y*.03,y);
    c.globalAlpha=on?1:.42;
    if(now||on&&q<1){c.globalAlpha=1;box(-18,-42,mix(80,430,q),84,14,'rgba(255,225,74,.96)')}
    c.fillStyle=now?ink:on?gold:'rgba(255,255,255,.5)';c.beginPath();c.arc(20,0,25,0,7);c.fill();
    text(String(i+1),20,1,32,now?gold:ink,{align:'center'});
    text(s,64,1,47,now&&q>.55?ink:white,{limit:340});
    c.restore()});
  c.restore()}

const cuts={B01:[1.18,2.38,6.6,7.38],B02:[1.1,2.4,4.6],B05:[1.78,2.92,3.95],B04:[.88,2.6],B08:[.85,2.25],B09:[1.12,2.75,3.85],B06:[1.7,2.95],B07:[1.48,2.4],DK:[1.4,4.02,5.75],TJ:[.9,2.95]};
async function robot(id,t){
  const r=cast[id];draw(await img(`${id}-${Math.min(Math.round(r.len*FPS)-1,Math.floor(t*FPS+.001))}`));
  const e=t-r.end;if(e>=0)speed(t,1200,560,.75*(1-out(e/.7)));
  for(const x of cuts[id])flash(.42*(1-(t-x)/.09)*(t>=x));
  panel(id,t);
  flash(.75*(1-t/.12))}

function wipe(t,at,a,b){
  const p=(t-at+.15)/.3;if(p<=0||p>=1)return;const x=mix(-1500,2700,p);
  poly(b,x-90,0,x+1130,0,x+640,H,x-580,H);poly(a,x,0,x+1040,0,x+550,H,x-490,H);poly(gold,x+1060,0,x+1090,0,x+600,H,x+570,H)}
function caption(t){
  const it=captions.find(([a,b])=>t>=a&&t<b);if(!it||t<2.4||t>=77.6)return;
  const [a,b,s]=it,panelOn=t>=16&&t<57.6,x=panelOn?1208:960;
  c.save();c.globalAlpha=clamp((t-a)*14+.35);c.font=`900 58px ${FONT}`;
  const w=Math.min(panelOn?1290:1720,c.measureText(s).width);
  box(x-w/2-34,958,w+68,92,18,'rgba(4,12,32,.80)');
  text(s,x,1005,58,white,{align:'center',limit:w});c.restore()}
function follow(j,from,to,label,color,k){
  if(k<=0)return;const [x,y]=j,X=clamp(x,120,W-120),Y=clamp(y,70,900);
  c.save();c.globalAlpha=clamp(k);c.strokeStyle=color;c.lineWidth=7;c.beginPath();c.arc(X,Y,58,0,7);c.stroke();
  const side=X<960?-1:1,bx=X+side*150;c.beginPath();c.moveTo(X+side*58,Y);c.lineTo(bx-side*60,Y);c.stroke();
  chip(label,bx+(side<0?-70:70),Y,50,color,color===gold?ink:white,1,'center');c.restore()}
async function windowed(im,x,y,w,h,zoom,fx,fy){
  // A plain browser window: this is a web game.
  c.save();c.shadowColor='rgba(0,8,30,.65)';c.shadowBlur=50;c.shadowOffsetY=22;box(x,y-58,w,h+58,20,'#e9eef8');c.restore();
  [['#ff5f57',0],['#febc2e',1],['#28c840',2]].forEach(([k,i])=>{c.fillStyle=k;c.beginPath();c.arc(x+32+i*32,y-29,10,0,7);c.fill()});
  box(x+140,y-47,w-190,36,18,'#ffffff');text('bilibili.com/toy',x+166,y-28,24,'#51607d',{weight:600});
  c.save();c.beginPath();c.roundRect(x,y,w,h,[0,0,20,20]);c.clip();draw(im,zoom,fx,fy,x,y,w,h);c.restore()}

async function paint(n){
  const t=n/FPS,at=(a)=>Math.floor((t-a)*FPS+.001);
  c.resetTransform();c.globalAlpha=1;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.fillStyle=ink;c.fillRect(0,0,W,H);
  if(t<8){
    const shake=t<2.4?(Math.max(0,1-(t%.93)/.22))*7:0;
    c.save();c.translate(Math.sin(n*2.1)*shake,Math.cos(n*2.7)*shake);draw(await img('B01-'+Math.min(479,n)),shake?1.012:1);c.restore();
    for(const x of cuts.B01)flash(.5*(1-(t-x)/.1)*(t>=x));
    if(t<2.4){
      speed(t,960,520,.55*(1-out((t-.93)/.8))*(t>.93)+.3*(1-t/.4)*(t<.4));
      c.save();c.fillStyle=grad(0,600,0,H,'rgba(5,12,36,0)','rgba(5,12,36,.85)');c.fillRect(0,600,W,480);
      if(t<1.0){const z=1+.8*(1-out((t-.12)/.18));c.globalAlpha=clamp((t-.1)*12);c.translate(960,860);c.scale(z,z);c.rotate(-.035);hero('启动！',0,0,210)}
      else{const z=1+.9*(1-out((t-.95)/.18));c.translate(960,860);c.scale(z,z);c.rotate(-.035);hero('超级变换形态！',0,0,206,{limit:1560})}
      c.restore()
    }else{
      if(t<4.2){key('F',170,170,t<2.75?1:0,'变身')}
      const j=joints[Math.min(479,n)];
      const a=smooth((t-5.0)/.2)*(1-smooth((t-6.28)/.16)),b=smooth((t-6.34)/.18)*(1-smooth((t-7.32)/.1));
      if(j){for(const s of ['L','R']){if(a>0)follow(j['S.Foot.'+s],0,0,'手变成脚',gold,a);if(b>0)follow(j['S.Hand.'+s],0,0,'脚变成手',red,b)}}
      if(t>=7.38)speed(t,960,540,.8*(1-out((t-7.38)/.6)));
    }
    flash(1-t/.1);
  }else if(t<11.2){
    const q=t-8,k=smooth(q/.55),im=q<.3?await img('B01-479'):await img('run-'+Math.min(209,Math.floor((q-.3)*60)+14));
    c.fillStyle=grad(0,0,W,H,'#ff8a1f','#e0262b','#7a0d2c');c.fillRect(0,0,W,H);
    c.save();c.translate(1180,560);c.rotate(t*.03);for(let i=0;i<36;i++){c.rotate(Math.PI/18);if(i%2)poly('rgba(255,240,190,.10)',0,0,2300,-120,2300,110)}c.restore();
    await windowed(im,mix(0,752,k),mix(58,262,k),mix(W,1080,k),mix(1080,607,k),1,.5,.5);
    flash(.7*(1-Math.abs(q-.3)/.1)*(q>.2));
    const z=out((q-.45)/.3);c.save();c.translate(384-700*(1-z),0);c.rotate(-.04);
    hero('铁甲小宝',0,390,150,{limit:600});hero('和平星大作战',0,545,96,{limit:600,edge:'#123f96',fill:grad(0,-50,0,50,'#ffffff','#e3f8ff','#7fd8ff')});c.restore();
    chip('网页游戏  点开就玩',384,690,42,ink,gold,out((q-.8)/.3),'center');chip('非官方同人',384,776,32,'rgba(7,20,46,.55)',white,out((q-1)/.3),'center');
    flash(.6*(1-q/.12));
  }else if(t<16){
    draw(await img('wall-'+Math.min(287,at(11.2))),1);
    const q=t-11.2,z=1+.7*(1-out(q/.2)),o=1-smooth((q-1.25)/.25);
    if(o>0){c.save();c.globalAlpha=o;c.fillStyle='rgba(4,14,44,.55)';c.fillRect(0,0,W,H);c.translate(960,500);c.rotate(-.04);c.scale(z,z);hero('12 台机器人都能变形',0,0,150,{limit:1600});c.restore()}
    flash(.7*(1-q/.14));
  }else if(t<57.6){
    const id=Object.keys(cast).find(id=>t>=cast[id].at-1e-6&&t<cast[id].at+cast[id].len-1e-6);await robot(id,t-cast[id].at);
  }else if(t<60){
    const f=Math.min(143,at(57.6)),q=(t-57.6)%.4;draw(await img('flash-'+f),1+.12*q);
    speed(t,960,540,.5*(1-q/.3));
    c.fillStyle='#000';c.fillRect(0,0,W,86);c.fillRect(0,H-150,W,150);flash(.95*(1-q/.12));
  }else if(t<64.8){
    const q=t-60;
    if(q<.95){
      const k=smooth((q-.35)/.5),z=mix(1.22,1.75,k);draw(await img('cast-'+Math.min(71,at(60))),z,mix(.5,.5,k),mix(.5,.46,k));
      const sx=(960-960)*z+960,by=.46*1080; // B08's card sits at the centre of the page.
      cursor(mix(1500,sx,smooth(q/.7)),mix(820,(482-(mix(.5,.46,k)*1080))*z+540,smooth(q/.7)),q>.74);flash(.8*(1-q/.14));
    }else{
      const u=q-.95,fr=Math.min(287,Math.floor(u*60)),d=drag(fr/60);draw(await img('drag-'+fr));
      const down=u>.22&&u<3.6;cursor(mix(560,1330,d.k),690+Math.sin(d.k*3)*26,down);
      chip('按住鼠标，左右拖动',72,430,50,gold,ink,out((u-.2)/.3));
      chip('正面  侧面  背面，都能看',72,532,38,'rgba(5,14,38,.85)',white,out((u-1.4)/.3));
      flash(.7*(1-u/.12));
    }
  }else if(t<72.8){
    const f=Math.min(479,at(64.8)),q=f/60,anim=f>=186&&f<270,im=await img('match-'+f);
    let z=1.32,fx=.5,fy=.54;
    if(!anim){const s=f<186?0:1;z=s?mix(1.3,1.5,smooth((f-270)/70)):1.34;fx=s?.46:.53;fy=f>380?.62:.52;draw(im,z,fx,fy)}else draw(im,1);
    if(f>=344)speed(t,900,520,.9*(1-out((f-344)/40)));
    if(f>=77)flash(.35*(1-(f-77)/7)*(f<90));
    if(f<100)chip('星被抢走了？',72,140,56,red,white,out((q-1.32)/.25));
    else if(f<186)chip('2 对 2  抢和平星',72,140,56,ink,gold,out((q-1.75)/.25));
    if(f>=150&&f<215)key('F',170,300,f>=184?1:0,'变身');
    if(f>=276)chip('跑速 +50%',72,140,60,gold,ink,out((f-276)/16));
    if(f>=344)chip('击退 ×2',72,254,60,red,white,out((f-344)/14));
    if(f>=446)chip('先得 3 分就赢',72,368,48,ink,gold,out((f-446)/14));
    flash(.7*(1-q/.12));
  }else if(t<77.6){
    const q=t-72.8;
    const eps=[[0,'ep22',56,'第 22 集','沙滩救援球'],[1.2,'ep2',118,'第 2 集','三线破门'],[2.4,'ep46',62,'第 46 集','飞翔全垒打']];
    if(q<3.3){
      const e=eps.findLast(e=>q>=e[0]-1e-6),im=await img(e[1]+'-'+(e[2]+Math.floor((q-e[0])*60+.001)));
      c.fillStyle=grad(0,0,W,H,'#0d2f7c','#071a47');c.fillRect(0,0,W,H);
      // Board and footer of the episode screen, with its own transform button.
      const k=out((q-e[0])/.18);c.save();c.translate((1-k)*220,0);
      c.save();c.shadowColor='rgba(0,6,24,.7)';c.shadowBlur=40;box(624,84,1272,808,26,'#0b2358');c.restore();
      c.save();c.beginPath();c.roundRect(628,88,1264,800,24);c.clip();c.drawImage(im,213,111,1540,975,628,88,1264,800);c.restore();
      if(q>2.75){const r=60+8*Math.sin(q*16);c.strokeStyle=gold;c.lineWidth=9;c.beginPath();c.ellipse(1636,848,r*1.5,r*.72,0,0,7);c.stroke();cursor(1666,858,q>3.05)}
      c.restore();
      poly(grad(0,0,560,H,'#ff9a1f','#d5232f'),0,0,640,0,476,H,0,H);poly(gold,652,0,668,0,504,H,488,H);
      const z=1+.5*(1-out(q/.2));c.save();c.translate(286,250);c.scale(z,z);c.rotate(-.05);hero('52 集',0,0,170,{limit:470});c.restore();
      text('每一集都是',56,410,56,white,{outline:6});text('一个小游戏',56,486,56,white,{outline:6});
      chip(e[3],54,650,42,ink,gold,k);chip(e[4],38,744,52,white,ink,k);
    }else{
      const f=Math.min(479,Math.floor((q-3.3)*60*1.05)+392);draw(await img('B01-'+f));if(q>4.05)speed(t,960,540,.7*(1-out((q-4.05)/.5)));if(q<4.2)key('F',170,170,q<3.6?1:0,'变身')}
    for(const x of [1.2,2.4,3.3])flash(.6*(1-(q-x)/.12)*(q>=x));
    flash(.7*(1-q/.12));
  }else if(t<80.8){
    const q=t-77.6;draw(await img('run-'+Math.min(209,20+at(77.6))),1.35,.55,.5);c.fillStyle='rgba(6,16,46,.72)';c.fillRect(0,0,W,H);
    speed(t,960,470,.16);
    const z=1+.6*(1-out(q/.22));c.save();c.translate(960,330);c.scale(z,z);c.rotate(-.035);hero('铁甲小宝',0,-70,190);hero('和平星大作战',10,105,128,{edge:'#123f96',fill:grad(0,-60,0,60,'#ffffff','#e3f8ff','#7fd8ff')});c.restore();
    const b=pop((q-.7)/.5),press=q>2.1&&q<2.35?.94:1;
    if(q>.7){c.save();c.translate(960,690);c.scale(b*press,b*press);box(-430,-76+12,860,152,76,'#8a4a00');box(-430,-76,860,152,76,grad(0,-76,0,76,'#fff28a','#ffc21f'));text('点视频旁边的 Toy 入口',0,2,68,ink,{align:'center'});c.restore();
      cursor(mix(1750,1345,smooth((q-1.1)/.8)),mix(1000,722,smooth((q-1.1)/.8)),q>2.1&&q<2.5)}
    text('不用下载  ·  电脑手机都能玩',960,838,50,ice,{align:'center',outline:6});
    flash(.8*(1-q/.12));
  }else{
    const q=t-80.8;draw(await img('wall-'+Math.min(287,150+Math.floor(q*34))),1);
    Object.values(names).forEach((s,i)=>chip(s,160+i%6*320,506+Math.floor(i/6)*420,32,'rgba(5,14,38,.88)',white,out((q-.1-i*.035)/.25),'center'));
    const z=1+.6*(1-out(q/.22));c.save();c.translate(960,1024);c.scale(z,z);c.fillStyle='rgba(4,12,32,.86)';c.fillRect(-1000,-68,2000,140);hero('你最想先看谁变身？',0,2,82);c.restore();
    text('非官方同人游戏',1890,28,24,'rgba(255,255,255,.85)',{align:'right',weight:700});
    flash(.8*(1-q/.12));if(q>3.6)flash((q-3.6)/.38,'5,12,32');
  }
  caption(t);
  wipe(t,8,'#e0262b','#7a0d2c');wipe(t,16,cast.B02.c[0],cast.B02.c[1]);wipe(t,46.4,cast.DK.c[0],cast.DK.c[1]);wipe(t,64.8,'#1a51c8','#0b2266');wipe(t,77.6,'#e0262b','#7a0d2c');
}
module.exports={paint,canvas,FRAMES};
if(require.main===module)(async()=>{
  const a=process.argv.slice(2);fs.mkdirSync(tmp+'/proof',{recursive:true});fs.mkdirSync(dest,{recursive:true});
  if(a[0]==='join'){
    fs.writeFileSync(tmp+'/parts.txt',[...Array(PARTS).keys()].map(i=>`file part${i}.mp4`).join('\n'));
    const r=spawnSync('ffmpeg',['-y','-v','error','-f','concat','-i',tmp+'/parts.txt','-i',tmp+'/mix.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','320k','-ar','48000','-movflags','+faststart','-metadata','title=铁甲小宝 和平星大作战 变身篇',dest+'/Kabutack-Morph.mp4'],{stdio:'inherit'});process.exit(r.status)}
  if(a[0]!=='part'){for(const s of a){await paint(Math.round(+s*FPS));fs.writeFileSync(`${tmp}/proof/${s}.jpg`,canvas.toBuffer('image/jpeg',92))}return}
  const k=+a[1],per=Math.ceil(FRAMES/PARTS/FPS)*FPS,from=k*per,to=Math.min(FRAMES,from+per);
  const ff=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pix_fmt','rgba','-s','1920x1080','-r','60','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','fast','-crf','16','-threads','4','-g','120','-profile:v','high','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-video_track_timescale','60000',`${tmp}/part${k}.mp4`],{stdio:['pipe','ignore','inherit']});
  const done=once(ff,'close');
  for(let n=from;n<to;n++){await paint(n);if(!ff.stdin.write(Buffer.from(canvas.data())))await once(ff.stdin,'drain')}
  ff.stdin.end();const [status]=await done;console.log('part',k,from,to,status);process.exitCode=status;
})().catch(e=>{console.error(e);process.exitCode=1});

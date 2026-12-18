// Render the launch film at 30 fps. Source frames are recorded by record.cjs and duel.cjs.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events');
const tmp=path.resolve(__dirname,'../../test-results/launch'),dest=path.resolve(__dirname,'../../../release/launch');
const {createCanvas,loadImage}=require(tmp+'/modules/node_modules/@napi-rs/canvas');
const W=1920,H=1080,screen=createCanvas(W,H),c=screen.getContext('2d');
const captions=JSON.parse(fs.readFileSync(tmp+'/captions.json','utf8'));
const deep='#081937',yellow='#ffe450',ice='#c3faff',pink='#ff4165',mint='#48efd5',white='#fffdf3';
const clamp=x=>Math.max(0,Math.min(x,1)),ease=x=>1-(1-clamp(x))**3;
const pi=Math.PI;
function block(x,y,w,h,bg,r=0){
 c.fillStyle=bg;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function grad(x,y,X,Y,colors){
 const g=c.createLinearGradient(x,y,X,Y);
 colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
}
function star(x,y,size,color,a=0){
 c.save();c.translate(x,y);c.rotate(a);c.beginPath();
 for(let i=0;i<10;i++){let r=i%2?size*.48:size;c.lineTo(r*Math.sin(i*pi/5),-r*Math.cos(i*pi/5))}
 c.closePath();c.fillStyle=color;c.fill();c.restore();
}
function type(str,x,y,px,fill,opts={}){
 const {outline=0,offset=0,stroke=deep,align='center',weight='bold',lean=0,extra=0,face='Microsoft YaHei',limit=1800}=opts;
 c.save();c.translate(x,y);c.transform(1,0,lean,1,0,0);
 c.font=weight+' '+px+'px "'+face+'"';c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';c.lineCap='round';
 const width=c.measureText(str).width;if(width>limit)c.scale(limit/width,1);
 if(outline>0){
  c.strokeStyle=stroke;c.lineWidth=outline*2;
  if(offset){c.strokeText(str,0,offset);c.fillStyle=stroke;c.fillText(str,0,offset)}
  c.strokeText(str,0,0)
 }
 c.fillStyle=fill;if(extra){c.strokeStyle=fill;c.lineWidth=extra;c.strokeText(str,0,0)}c.fillText(str,0,0);c.restore();
}
function shout(str,x,y,px,limit,color='gold'){
 c.save();c.translate(x,y);let col=color==='gold'?grad(0,-px*.45,0,px*.48,['#ffffdf','#ffe75d','#ffab20']):color==='ice'?grad(0,-px*.45,0,px*.48,['#ffffff','#f6fdff','#80ddff']):color;
 let opt={lean:-.105,limit,outline:px*.114,extra:px*.027};
 type(str,0,0,px,white,{...opt,stroke:deep,outline:px*.148,offset:px*.092});
 type(str,0,0,px,col,{...opt,stroke:color==='gold'?'#ac310e':'#154f97',outline:px*.066});
 c.restore()
}
function ribbon(str,x,y,w,h,color=yellow,ink=deep,px=33){
 c.save();c.translate(x,y);c.transform(1,0,-.16,1,0,0);
 block(-w/2+2,-h/2+6,w,h,deep,7);block(-w/2,-h/2,w,h,color,7);
 type(str,0,-1,px,ink,{extra:1,limit:w-22});c.restore()
}
function field(clock,reverse=false){
 block(0,0,W,H,grad(0,0,W,H,reverse?['#081632','#123e81','#117aab']:['#0b2050','#1457ad','#23a5dd']));
 c.save();c.translate(reverse?1530:1280,520);c.rotate(clock*.034);
 for(let i=0;i<36;i++){
  c.rotate(pi/18);c.fillStyle=i%2?'#f7fdff0b':'#f7fdff16';
  c.beginPath();c.lineTo(0,0);c.lineTo(2600,-120);c.lineTo(2600,100);c.fill()
 }
 c.restore();c.save();c.transform(1,0,-.33,1,0,0);
 block(8,0,450,1100,'#04153245');block(500,0,6,1100,'#eefcff2a');block(1740,0,640,1100,'#03172b48');
 for(let k=0;k<20;k++)block(11+k*125,0,60,10,k%2?pink:yellow);
 c.restore();
 for(let j=0;j<14;j++)for(let i=0;i<22;i++){
  const size=clamp(1-i*.037-j*.03)*9;
  if(size>0)block(12+i*29,H-20-j*29,size,size,'#edf7ff4c',size/2)
 }
}
function slideImg(im,s=1,cx=960,cy=540,x=960,y=540){
 c.drawImage(im,x-cx*s,y-cy*s,im.width*s,im.height*s);
}
function note(t,a,b,title,detail,col=yellow,side='left',height=398){
 let phase=Math.min(ease((t-a)/.23),ease((b-t)/.17));
 if(phase<=0)return;
 const right=side==='right',width=Math.max(title.length*50+71,detail.length*30+71,290);
 c.save();c.translate(right?W-width-58+(1-phase)*240:58-(1-phase)*240,height);c.globalAlpha=phase;
 c.transform(1,0,-.08,1,0,0);
 block(0,8,width,118,'#0a173395',8);block(0,0,width,118,'#081831f5',8);block(0,0,11,118,col,6);
 type(title,30,36,46,col,{align:'left',extra:1.2,limit:width-43});type(detail,30,87,28,white,{align:'left',limit:width-42});
 c.restore()
}
function caption(t){
 const item=captions.find(([a,b])=>t>=a&&t<b);if(!item)return;
 let [a,b,txt]=item;
 // Keep the arena, replay controls and face-to-face player controls visible.
 const mobile=t>=10.75&&t<14.1;
 const end=t>=60;
 const y=mobile?857:end?897:(t>=17.99&&t<24)?876:t>=50&&t<56?900:946;
 const x=mobile?615:end?589:960;
 c.save();c.translate(x,y);c.globalAlpha=Math.min(1,.62+clamp((t-a)*12));
 const px=mobile||end?55:58;
 c.font='bold '+px+'px "Microsoft YaHei"';let w=Math.min(mobile?1010:1690,c.measureText(txt).width)+60;
 block(-w*.5,-43,w,89,'#07162cdb',18);
 type(txt,0,0,px,white,{outline:3,extra:1.1,limit:w-55});
 c.restore()
}
function transition(t){
 for(const at of [2,6,10.75,14.1,18,24,32,42,46,50,53,56,60]){
  let p=(t-at+.122)/.26;
  if(p>0&&p<1){
   let x=-1100+p*4350;
   c.save();c.transform(1,0,-.44,1,0,0);block(x-350,0,28,H,'#fff9a3');block(x-300,0,450,H,deep);
   block(x+150,0,155,H,yellow);block(x+305,0,28,H,white);block(x+370,0,60,H,pink);c.restore();
  }
 }
}
let cache=new Map();
async function img(name){
 if(cache.has(name))return cache.get(name);
 const image=await loadImage(tmp+'/rushes/'+name+'.jpg');
 if(cache.size>=6)cache.delete(cache.keys().next().value);cache.set(name,image);return image;
}
function touch(x,y,progress){
 if(progress<0||progress>1)return;
 c.save();c.globalAlpha=1-progress*.92;c.beginPath();c.arc(x,y,17+progress*65,0,pi*2);
 c.strokeStyle=yellow;c.lineWidth=10;c.stroke();c.beginPath();c.arc(x,y,14,0,pi*2);c.fillStyle=white;c.fill();c.restore()
}
function demoMenu(im,t,heading,sub,side,choices,selected,progress){
 field(t,true);let fly=ease(progress/.36);
 const h=864,s=h/805;
 c.save();c.translate(1325+(1-fly)*250,511);c.rotate((1-fly)*.053);
 c.shadowColor='#03132a9e';c.shadowBlur=40;c.shadowOffsetY=20;
 block(-450,-h/2,900,h,deep,36);c.shadowColor='transparent';
 c.beginPath();c.roundRect(-447,-h/2,894,h,36);c.clip();c.drawImage(im,544,133,832,805,-447,-h/2,894,h);c.restore();
 c.save();c.translate(440-(1-fly)*240,465);
 ribbon(heading,0,-268,404,73,pink,white,41);shout(sub,0,-107,121,744);
 type(side,0,28,41,ice,{extra:1});choices.forEach((title,i)=>{
   ribbon(title,(i-1)*238,174,220,78,i===selected?yellow:'#153162',i===selected?deep:white,36)
 });c.restore()
}
function pointer(x,y){
 c.save();c.translate(x,y);c.beginPath();c.moveTo(0,0);c.lineTo(4,73);c.lineTo(23,56);c.lineTo(40,88);
 c.lineTo(59,77);c.lineTo(42,45);c.lineTo(67,42);c.closePath();c.lineWidth=9;c.lineJoin='round';c.strokeStyle=deep;c.stroke();c.fillStyle=yellow;c.fill();c.restore();
}
async function paint(n){
 const t=n/30,sec=a=>t-a,idx=a=>n-a*30;
 c.resetTransform();c.globalAlpha=1;c.fillStyle=deep;c.fillRect(0,0,W,H);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 if(t<2){
   let i=22+n;
   slideImg(await img('link-'+i),1.45+.10*t,960,560+115*t);
   if(t<1.53)ribbon('双人接力  /  最后一传',362,108,554,78,yellow,deep,42)
 }else if(t<4){
   slideImg(await img('transform-'+(n-48)),1.05,960,540);
   const k=ease(sec(2)*3);c.save();c.translate(309-450*(1-k),506);c.rotate(-.077);shout('铁甲',0,-80,146,475,'ice');shout('小宝',0,86,146,475);c.restore();
   ribbon('非官方同人游戏',1578,164,404,66,deep,white,36)
 }else if(t<6){
   const q=sec(4),pop=ease(q/.24);
   slideImg(await img('street-'+(idx(4)+15)),1.56-.16*q,960,528);
   block(0,0,W,H,'#06204c66');
   c.save();c.translate(960,439);c.rotate(-.046);c.scale(.65+.35*pop,.65+.35*pop);
   star(-710,0,90,yellow,-.2+q*.3);star(715,142,68,white,.2-q*.35);
   ribbon('铁甲小宝  ·  和平星大作战',0,-211,790,93,deep,white,50);
   shout('B 站 Toy',0,-72,157,1000,'ice');shout('正式上线！',38,145,214,1320);c.restore()
 }else if(t<10.75){
   let i=1+Math.round(idx(6)*1.23);slideImg(await img('desktop-'+i));
   note(t,6,10.73,'同屏对战','红蓝各带一名队友',yellow,'left',403);
   if(t>8)note(t,8,10.73,'共用键盘','WASD  /  方向键',mint,'right',415)
 }else if(t<14.1){
   let q=sec(10.75);field(t);
   let i=1+Math.round((q/3.35)*176),u=ease(q/.27);
   c.save();c.translate(1480+(1-u)*430,540);
   block(-286,-515,572,1030,'#091c3d',58);block(-279,-506,558,1012,'#c2eaff',53);block(-274,-501,548,1002,deep,51);
   c.beginPath();c.roundRect(-265,-474,530,948,31);c.clip();c.drawImage(await img('phone-'+i),-265,-474,530,948);c.restore();
   ribbon('同屏对战  /  移动端',595,210,525,81,pink,white,43);
   shout('一台手机',589,397,151,988,'ice');shout('面对面开打',583,591,150,1012);
   type('上下两套摇杆  ·  各自控制一队',590,741,43,white,{extra:1})
 }else if(t<18){
   let sel=t<14.82?0:1;
   demoMenu(await img('menu-'+sel),t,'自由赛  /  2V2','双人接力','每次夺星都要传接一次',['经典抢星','限时冲分','双人接力'],sel===1?2:0,sec(14.1));
   touch(1593,450,(t-14.82)*1.8)
 }else if(t<21){
   slideImg(await img('need-'+idx(18)));
   note(t,18,20.95,'还差一次传接','直接进圈不计分',yellow,'left',432)
 }else if(t<24){
   slideImg(await img('link-'+idx(21)));
   note(t,21,22.13,'按 E 传星','让队友接住',yellow,'left',428);
   note(t,22.13,24,'接力成功','带星回红圈',mint,'left',428)
 }else if(t<28){
   slideImg(await img('run-'+idx(24)));
   note(t,24,28,'接应','队友提前跑位',mint,'left',397);
   touch(130,281,(t-24.2)*1.64)
 }else if(t<32){
   slideImg(await img('press-'+idx(28)),1+.27*ease(sec(28)/3));
   note(t,28,32,'紧逼','按 R 切换战术',yellow,'left',395)
 }else if(t<36){
   slideImg(await img('start-'+idx(32)));
   note(t,32,36,'限时冲分','60 秒内比得分',yellow,'left',405)
 }else if(t<40){
   slideImg(await img('tie-'+idx(36)));
   note(t,36,39,'比分持平','时间即将耗尽',yellow,'right',431);
   note(t,39,40,'金星加时','比赛继续',mint,'right',431)
 }else if(t<42){
   const u=sec(40);
   slideImg(await img('tie-'+(59+idx(40))),1.15+.65*ease(u/2));block(0,0,W,H,'#0b15377d');
   c.save();c.translate(960,460);c.rotate(-.06);
   ribbon('金 星 加 时',0,-177,432,90,pink,white,48);
   shout('下一分定胜负',0,47,146+18*ease(u*3),1640);c.restore()
 }else if(t<46){
   let sel=t<43.55?0:t<44.97?1:2;
   demoMenu(await img('cup-'+sel),t,'三轮挑战','星光杯',['轻松  ·  经典抢星','标准  ·  双人接力','王牌  ·  限时冲分'][sel],['入围赛','半决赛','决赛'],sel,sec(42))
 }else if(t<49.5){
   slideImg(await img('final-'+idx(46)));
   note(t,46,49.4,'星光杯决赛','王牌  /  限时冲分',yellow,'left',405)
 }else if(t<53){
   const u=ease(sec(49.5)/.41);
   field(t,true);c.save();c.translate(1281+250*(1-u),502);
   c.beginPath();c.roundRect(-441,-383,882,766,44);c.clip();c.drawImage(await img('final-122'),543,183,834,715,-441,-383,882,766);c.restore();
   ribbon('赛后战报',428,238,405,75,pink,white,43);
   shout('点击比分',419,431,131,715,'ice');shout('慢放得分',420,600,130,715);
   type('传接  ·  抢断  ·  持星时间',428,759,41,ice,{extra:1});
   let p=ease(sec(51.5)*1.45);
   if(t>51.5)pointer(1540-p*263,753-p*74);
   touch(1286,676,(t-52.32)*1.6)
 }else if(t<56){
   slideImg(await img('replay-'+(idx(53)+4)));
   ribbon('得分回放',255,121,347,74,yellow,deep,42)
 }else if(t<60){
   slideImg(await img('sunset-'+idx(56)));
   note(t,56,60,'晚霞商店街','街景  /  选择晚霞',yellow,'right',382)
 }else{
   let u=sec(60);
   const scale=1.72+.035*u;
   slideImg(await img('sunset-'+idx(56)),scale,948,657,1417,602);
   block(0,0,W,H,grad(0,0,1380,0,['#061838ff','#0c2358ef','#071932b0','#10205600']));
   c.save();c.translate(568,448);c.rotate(-.042);
   ribbon('B 站 Toy  正式上线',0,-241,578,83,pink,white,48);
   shout('和平星大作战',0,-58,134,1013,'ice');
   shout('换你上场！',26,143,153,1027);
   c.restore();
   type('铁甲小宝   /   非官方同人游戏',575,730,42,white,{extra:1});
   if(t>63.65)block(0,0,W,H,'rgba(6,17,40,'+clamp((t-63.65)/.345)+')')
 }
 caption(t);transition(t);
}
(async()=>{
 const tests=process.argv.slice(2);
 if(tests.length){
  fs.mkdirSync(tmp+'/proof',{recursive:true});
  for(const second of tests){await paint(Math.round(Number(second)*30));fs.writeFileSync(tmp+'/proof/'+second+'.jpg',screen.toBuffer('image/jpeg',93))}
  return
 }
 const encode=spawn('ffmpeg',['-loglevel','warning','-y','-f','rawvideo','-pix_fmt','rgba','-s','1920x1080','-r','30','-i','-','-i',tmp+'/mix.wav','-map','0:v:0','-map','1:a:0','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','h264_nvenc','-preset','p5','-tune','hq','-rc','vbr','-cq','16','-b:v','15M','-maxrate','26M','-bufsize','40M','-profile:v','high','-g','60','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-ar','48000','-movflags','+faststart',dest+'/Kabutack-Toy.mp4'],{stdio:['pipe','ignore','inherit']});
 const done=once(encode,'close');
 for(let n=0;n<1920;n++){
   await paint(n);
   if(!encode.stdin.write(Buffer.from(screen.data())))await once(encode.stdin,'drain');
   if(n%240===0)console.log('Encoded',n/30,'seconds');
   if(n%24===0 && global.gc)global.gc();
 }
 encode.stdin.end();const [status]=await done;if(status)throw Error('encode '+status);
})().catch(e=>{console.error(e);process.exitCode=1})


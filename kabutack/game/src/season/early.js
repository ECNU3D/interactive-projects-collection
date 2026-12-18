// The first outings on Asahi Street. All hit regions are in 960 × 540 board space.
const ink='#13274a',paper='#fff8dd',lemon='#ffda46',mint='#65f5cb',coral='#ff765f',blue='#56cfff',white='#ffffff';
const tau=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*clamp(t);
const near=(x,y,cx,cy,r)=>Math.hypot(x-cx,y-cy)<=r;
const inside=(x,y,cx,cy,w,h)=>Math.abs(x-cx)<=w/2&&Math.abs(y-cy)<=h/2;
function poly(c,points,fill,stroke=ink,width=4){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function oval(c,x,y,w,h,color){
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill();
}
function arc(c,x,y,r,start,end,color,width=6){
  c.beginPath();c.arc(x,y,r,start,end);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}

function tag(g,text,x,y,w=245,color=white){
  g.box(x-w/2,y-26,w,52,'#122442ed',23,'#aecfea',2);
  g.text(text,x,y,26,color);
}
function soccer(g,x,y,r){
  g.disc(x,y,r,white,ink,3);
  const dot=(i,d)=>[x+Math.sin(i*tau/5)*d,y-Math.cos(i*tau/5)*d];
  poly(g.ctx,Array.from({length:5},(_,i)=>dot(i,r*.48)),ink,null);
  for(let i=0;i<5;i++)g.line(...dot(i,r*.4),...dot(i,r*.92),ink,r*.16);
}
function pill(g,label,x,y,w,color='#175997'){
  g.btn(label,x-w/2,y-35,w,70,color);
}
function shine(g,x,y,r,t){
  g.disc(x,y,r+6+4*Math.sin(t*4),'#fff67e42',lemon,3);
}
export default {
2:{name:'三线破门',scene:'stadium',rule:'点亮圈传球，只能直传或斜传一格。避开对手，射进两球！',hint:'看上方两排的站位。过掉最后一名后卫时，尽量把球送到中路。',create(g){
  const lanes=[230,480,730],ys=[449,317,197,79];
  const defense=[[1,2,1],[2,0,2]];
  const rivals=['B04','B05','B08'];
  let p=1,row=0,goals=0,pass;
  return {draw(t,dt){
    g.box(62,29,836,492,'#1a9168',24,white,4);
    for(let y=135;y<491;y+=93)g.box(66,y,828,46,'#41b86866',0);
    g.line(64,260,896,260,white,4);
    arc(g.ctx,480,260,116,0,tau,'#eafffc',4);
    g.box(133,15,694,122,'#20556f',14,white,7);
    for(let k=0;k<22;k++)g.line(146+k*32,20,146+k*32,132,'#dcefff7d',2);
    for(let k=0;k<4;k++)g.line(137,32+k*29,822,32+k*29,'#dcefff7d',2);
    for(let i=1;i<=3;i++){
      const shooting=pass?.ty===ys[3],x=lanes[defense[(goals-Number(shooting))%2][i-1]];
      oval(g.ctx,x,ys[i]+43,47,10,'#06233c77');
      g.robot(rivals[i-1],x,ys[i]-6,109,true,i===row+1?'brace':'idle');
      if(!shooting&&goals<2&&i===row+1)for(let k=0;k<3;k++)if(Math.abs(k-p)<=1&&lanes[k]!==x){
        g.line(lanes[p],ys[row],lanes[k],ys[i],'#faffaeaa',5);
        shine(g,lanes[k],ys[i],39,t);
        g.text(i===3?'射门':'传球',lanes[k],ys[i],27,white);
      }
    }
    const x=lanes[p],y=ys[row],active=row===1?'B02':'B01';
    g.control?.(active);
    let px=x,py=y+17;
    if(pass){
      pass.age+=dt;
      const f=clamp((pass.age-.13)/.29);
      px=lerp(pass.x,pass.tx,f);py=lerp(pass.y+17,pass.ty+17,f)-36*Math.sin(f*Math.PI);
      if(pass.age>.55){if(goals===2)g.win();else pass=null}
      if(pass)g.robot(pass.id,pass.x-57,pass.y-14,112);
    }
    if(!pass||active!==pass.id)g.robot(active,x-57,y-14,112);
    g.overlay?.(()=>{soccer(g,px,py,29);tag(g,'进球 '+goals+' / 2',810,484,208,lemon)});
  },tap(x,y){
    if(goals===2)return;
    const k=lanes.findIndex(u=>Math.abs(x-u)<116);
    if(k<0||Math.abs(y-ys[row+1])>62)return;
    if(Math.abs(k-p)>1)return g.note('传球距离太远',false);
    const id=row===1?'B02':'B01';
    g.act?.(id,'kick',.51);
    if(k===defense[goals%2][row]){
      g.act?.(rivals[row],'brace',.68);
      pass=null;p=1;row=0;return g.note('被拦截，重新组织进攻',false);
    }
    pass={id,x:lanes[p],y:ys[row],tx:lanes[k],ty:ys[row+1],age:0};
    g.act?.(rivals[row],row===2?'brace':'reach',.56);
    p=k;row++;g.sfx('jump');
    if(row===3){
      goals++;row=0;p=1;
      if(goals===2)return;
      g.note('球进了！再来一球');
    }
  }}
}},
3:{name:'咖喱小厨房',scene:'workshop',rule:'照订单点食材，加好后选择火候。做出两锅咖喱。',hint:'不分下锅顺序。食材旁的数字是还差几份，所有勾选好再选火。',create(g){
  const orders=[[2,1,1,2],[1,1,2,0]],names=['土豆','胡萝卜','洋葱'],colors=['#ffb832','#fa6631','#bc77df'];
  let order=0,pan=[];
  const left=i=>orders[order%2][i]-pan.filter(k=>k===i).length;
  function veg(i,x,y,r){
    if(i===1){
      poly(g.ctx,[[x-r,y+r],[x-r*.18,y-r],[x+r,y-r*.2]],colors[i],ink,3);
      for(let a=0;a<3;a++)g.line(x+r*.3,y-r*.5,x+r*(.4+a*.44),y-r*(1.4-a*.4),'#26925c',7);
    }else{
      g.disc(x,y,r,colors[i],ink,3);
      if(i===2)for(let k=1;k<=2;k++)arc(g.ctx,x,y,r*.32*k,0,tau,'#fff4c6',3);
      else oval(g.ctx,x-r*.35,y-r*.36,r*.28,r*.18,'#fff9bf');
    }
  }
  const xs=[174,390,606],fire=['小火','中火','大火'];
  return {draw(t){
    g.box(34,119,892,388,'#af5d37',33,ink,5);
    g.box(34,108,892,380,'#f1bc77',33,paper,5);
    tag(g,'订单 '+(order+1)+' / 2    '+fire[orders[order%2][3]]+'咖喱',260,58,390,lemon);
    xs.forEach((x,i)=>{
      g.box(x-97,134,194,156,paper,23,ink,3);
      veg(i,x,188,31);
      g.text(names[i]+(left(i)?' ×'+left(i):' ✓'),x,248,27,left(i)?ink:'#177452');
      pill(g,fire[i],x,418,188,['#19799f','#b25818','#c83537'][i]);
    });
    g.robot('B10',810,124,178,true);
    g.overlay?.(()=>{g.box(734,173,146,65,'#734029',9,ink,4);g.text('美味轩',807,205,28,paper)});
    for(let i=0;i<5;i++)oval(g.ctx,807+32*Math.sin(t+i),262-((t*48+i*17)%82),16,28,'#fff8e263');
    g.box(714,267,186,151,'#3e5e83',42,ink,5);
    oval(g.ctx,807,265,95,43,'#edf6ff');oval(g.ctx,807,267,86,35,'#af4e11');
    pan.forEach((k,i)=>veg(k,748+(i*41),266+7*Math.sin(t*3+i),18));
    g.text(pan.length+' / 4',807,356,32,paper);
    g.text(pan.length<4?'备菜完成后选火候':'食材齐了，选'+fire[orders[order%2][3]]+'！',390,334,28,ink);
  },tap(x,y){
    const i=xs.findIndex(v=>Math.abs(x-v)<102);if(i<0)return;
    if(y>115&&y<300){
      if(!left(i))return g.note('这个已经够啦',false);
      g.act?.('B10','reach',.49);pan.push(i);g.sfx('collect');
    }else if(Math.abs(y-418)<52){
      if(pan.length<4)return g.note('还有食材没下锅',false);
      if(i!==orders[order][3])return g.note('看看订单上的火候',false);
      g.act?.('B10','clap',.83);
      if(++order===2)return g.win();
      pan=[];g.note('第一锅出餐！');
    }
  }}
}},
4:{name:'借力过肩摔',scene:'school',rule:'先逆着红箭头稳住，再顺着蓝箭头转身。连续完成三次过肩摔。',hint:'红色是对方用力方向，按相反方向。蓝色是你自己的转身方向。',create(g){
  const pushes=[0,1,1],turns=[1,1,0];
  let bout=0,turn=false,toss=0;
  return {draw(t,dt){
    toss=Math.max(0,toss-dt*2.5);
    const i=bout%3,d=turn?turns[i]:pushes[i],s=d?1:-1;
    oval(g.ctx,480,376,380,107,'#895329');oval(g.ctx,480,360,380,107,'#f7cc83');oval(g.ctx,480,360,331,91,'#fdf3c8');
    for(let i=-4;i<=4;i++)g.line(480+i*70,331,480+i*70,388,'#e3b96b',3);
    tag(g,'一本  '+bout+' / 3',818,52,198,lemon);
    tag(g,turn?'蓝色 · 顺势转身':'红色 · 反向站稳',220,52,320,turn?blue:coral);
    const arc=Math.sin(toss*Math.PI);
    g.robot('B08',580+s*35*(turn?0:1)+126*arc,269-88*arc,218,true,turn?'brace':'idle');
    g.robot('B01',turn?448:392+51*arc,267,226,false,turn?'brace':'idle');
    const h=turn?'#227dd0':'#bf3442',x=480+s*(135+10*Math.sin(t*7));
    g.overlay?.(()=>poly(g.ctx,[[480-s*118,96],[x-s*64,96],[x-s*64,70],[x,117],[x-s*64,164],[x-s*64,138],[480-s*118,138]],h,white,4));
    pill(g,'◀   向左',247,461,320);pill(g,'向右   ▶',713,461,320);
  },tap(x,y){
    if(y<398||Math.abs(x-480)<40)return;
    if(Number(x>480)!==(turn?turns[bout]:1-pushes[bout])){g.act?.('B01','hit',.5);turn=false;return g.note('重心不稳，再试这个回合',false)}
    turn=!turn;
    if(turn){g.act?.('B01','brace',.58);g.act?.('B08','reach',.5);return g.sfx('click')}
    g.act?.('B01','throw',.51);g.act?.('B08','hit',.52);
    toss=1;g.sfx('hit');
    if(++bout===3)g.win();else g.note('漂亮的一本！');
  }}
}},
5:{name:'街道追轮赛',scene:'street',rule:'点三条车道前进，每次最多换一条。避开路障，追上车轮滚滚。',hint:'上方预告下一排路障。必要时提前变道，别被堵在边线。',create(g){
  const route=['1','02','12','2','02','01','0','02','12'];
  let lane=1,step=0,px=480;
  const xs=[275,480,685];
  return {draw(t,dt){
    g.box(165,-8,630,556,'#364b65',0,ink,7);
    for(const x of [378,582])for(let k=-1;k<10;k++)g.line(x,k*64+t*80%64,x,k*64+30+t*80%64,white,6);
    for(const x of [156,804])for(let k=0;k<11;k++)g.box(x-12,k*54,24,54,k%2?coral:paper,1);
    for(let n=0;n<2;n++){
      const block=route[n+step];if(!block)continue;
      xs.forEach((x,i)=>{
        const y=n?166:296,s=n?.68:1;
        if(block.includes(i+'')){
          g.box(x-s*79,y-s*39,s*158,s*78,coral,9,ink,5);
          for(let l=-1;l<=1;l++)g.line(x+s*(l*44-14),y+s*25,x+s*(l*44+14),y-s*25,white,16*s);
        }else if(!n&&Math.abs(i-lane)<=1){
          g.box(x-90,248,180,98,'#12846b',19,mint,4);
          g.text('前进',x,y,30);
        }
      });
    }
    px=lerp(px,xs[lane],dt*13);
    g.robot('SUP',480+120*Math.sin(t*2),66,114,Math.cos(t*2)<0,'skate');
    for(let j=-1;j<=1;j++)g.line(px+j*27,468,px+j*27,512+26*Math.sin(t*9+j),lemon,9);
    g.control?.('B01');
    g.robot('B01',px,438,148,px>xs[lane]+1,'run');
    tag(g,'预告',868,163,126,white);
    tag(g,'当前',868,296,126,mint);
    tag(g,step+' / 9',115,58,175,lemon);
  },tap(x,y){
    const k=xs.findIndex(u=>Math.abs(u-x)<=103);
    if(k<0||y<213)return;
    if(Math.abs(k-lane)>1)return g.note('一次只能换一条车道',false);
    if(route[step].includes(k+'')){g.act?.('B01','hit',.52);return g.note('前面有路障！',false)}
    if(route[step+1]&&[0,1,2].every(i=>Math.abs(k-i)>1||route[step+1].includes(i+'')))return g.note('下一排会被堵住，换条路',false);
    if(k!==lane)g.act?.('B01','jump',.38);
    g.act?.('SUP','skate',.61);
    lane=k;g.sfx('dash');if(++step===9)g.win();
  }}
}},

6:{name:'吉他回声',scene:'night',rule:'记住谱子，点开始后依次拨弦。完整弹出两段旋律。',hint:'每个颜色对应一个音。忘记时点重看乐谱，可从这段开头重来。',create(g){
  const songs=[[0,2,1,3],[3,1,0,2,1]],labels=['哆','来','咪','嗦'],colors=[coral,lemon,mint,blue];
  let verse=0,pos=0,show=true,flash=-1,beat=0,echo=-.25,played=-1;
  return {draw(t,dt){
    const song=songs[verse%2];
    beat=Math.max(0,beat-dt*2.8);
    if(show){
      echo+=dt;
      const step=Math.floor(echo/.59)%(song.length+2);
      if(step>=0&&step<song.length&&played!==step){
        g.act?.(null,'nod',.5);
        played=step;beat=1;flash=song[step];g.sfx('song'+[0,1,2,4][flash]);
      }
    }
    g.box(46,26,868,145,'#102040eb',30,'#a8ccff',4);
    g.text('第 '+(verse+1)+' 段',154,71,28,paper);
    g.text(show?'记旋律':'拨琴弦',154,120,28,mint);
    song.forEach((k,i)=>{
      const x=302+i*120,visible=show||i<pos;
      g.disc(x,97,show&&played===i?50:43,visible?colors[k]:ink,show?played===i?lemon:white:i===pos?lemon:white,4);
      g.text(visible?labels[k]:'?',x,98,32,visible?ink:white);
    });
    g.disc(604,342,174,'#be6728',ink,6);g.disc(751,335,151,'#ef9d48',ink,6);
    g.box(165,239,494,204,'#8f4328',18,ink,6);
    g.disc(689,338,88,ink,paper,6);
    for(let j=0;j<4;j++){
      const x=230+j*154;
      g.line(x,246,x,436,'#dfac80',6);
    }
    labels.forEach((s,i)=>{
      const y=246+64*i,d=i===flash?Math.sin(beat*24)*beat*12:0;
      g.line(126,y,515,y+d,colors[i],9);g.line(515,y+d,822,y,colors[i],9);
      g.disc(126,y,30,colors[i],ink,3);g.text(s,126,y,27,ink);
    });
    pill(g,show?'开始演奏':'重看乐谱',730,480,260,show?'#137965':'#375493');
  },tap(x,y){
    if(inside(x,y,730,480,260,70)){show=!show;pos=0;played=-1;echo=-.12;g.sfx('click');return}
    const k=Math.round((y-246)/64);
    if(k<0||k>3||x<80||x>866)return;
    g.act?.(null,k%2?'swing':'dance',.53);
    flash=k;beat=1;g.sfx('song'+[0,1,2,4][k]);
    if(show)return;
    if(k!==songs[verse][pos]){pos=0;show=true;echo=-.25;played=-1;return g.note('再听一次，记住顺序',false)}
    if(++pos===songs[verse].length){
      pos=0;show=true;echo=-.25;played=-1;
      if(++verse===2)g.win();else g.note('旋律对上了，换一段！');
    }
  }}
}},
7:{name:'神社零钱阵',scene:'park',rule:'每轮选三枚铜钱，凑出木牌上的数。点已选铜钱可以拿回。',hint:'从面额较大的开始试，先算出剩下两枚的和。选错了可以随时换钱。',create(g){
  const rounds=[[16,3,4,6,7,9],[23,8,5,6,12,3],[31,9,16,8,6,11]];
  let round=0,taken=[];
  const sum=()=>taken.reduce((a,i)=>a+rounds[round%3][i+1],0);
  const xs=[150,315,480,645,810];
  return {draw(t){
    const r=rounds[round%3];
    for(const x of [160,800])g.box(x-33,55,66,295,'#e3492d',8,ink,4);
    g.box(60,15,840,40,'#902a2d',12,ink,5);g.box(96,58,768,28,'#f85931',7,ink,4);
    g.box(283,25,394,101,'#742f25',12,lemon,6);g.text('第 '+(round+1)+' 番   凑满 '+r[0]+' 文',480,76,34,paper);
    g.box(225,142,510,181,'#b35b30',22,ink,5);
    for(let i=0;i<7;i++)g.line(250+i*75,151,250+i*75,315,'#884221',7);
    g.box(204,176,552,59,'#6c3626',13,ink,4);g.box(263,188,434,24,'#331e26',12);
    g.robot('B10',118,211,179);
    tag(g,taken.length+' / 3 枚     合计 '+sum()+' 文',480,278,390,sum()>r[0]?coral:mint);
    xs.forEach((x,i)=>{
      const on=taken.includes(i),y=on?383:432+Math.sin(t*3+i)*5;
      if(on)shine(g,x,y,67,t);
      g.disc(x,y+8,62,'#b76523',ink,4);g.disc(x,y,62,on?mint:lemon,ink,4);
      arc(g.ctx,x,y,51,0,tau,on?'#279d78':'#e09323',4);
      g.text(r[i+1]+'',x,y,42,ink);
      if(on)g.text('✓',x,481,43,white);
    });
  },tap(x,y){
    const i=xs.findIndex(u=>Math.abs(u-x)<=76);if(i<0||y<319)return;
    if(taken.includes(i)){g.act?.('B10','bend',.51);taken=taken.filter(k=>k!==i);return g.sfx('click')}
    if(taken.length===3)return g.note('点选中的铜钱可以拿回',false);
    g.act?.('B10','throw',.5);taken.push(i);g.sfx('collect');
    if(taken.length<3)return;
    if(sum()!==rounds[round][0])return g.note(sum()>rounds[round][0]?'钱太多，换一枚':'还不够，换一枚',false);
    g.act?.('B10','clap',.8);taken=[];if(++round===3)g.win();else g.note('分文不差！');
  }}
}},
8:{name:'幸福邮路',scene:'street',rule:'看信封上的指路暗号，从红色邮筒出发，点选收件人住的房子。送完四封信。',hint:'每封信都从正中央重新出发。先横着数，再竖着数，箭头一个算一栋。',create(g){
  const addresses=[[1,1],[-2,-1],[-1,1],[2,-1]],done=[];
  const xy=(i,j)=>[480+i*168,301+j*138];
  return {draw(t){
    const [dx,dy]=addresses[done.length%4];
    g.box(37,94,886,421,'#d5eaba',22,ink,5);
    for(let i=-2;i<=2;i++)g.line(...xy(i,-1),...xy(i,1),'#8e9aab',53);
    for(let j=-1;j<=1;j++)g.line(...xy(-2,j),...xy(2,j),'#8e9aab',53);
    tag(g,'从邮筒出发',182,51,240);
    g.box(329,12,302,77,paper,17,ink,4);
    g.text((dx>0?'→':'←').repeat(Math.abs(dx))+'  '+(dy>0?'↓':'↑'),480,49,51,'#254269');
    tag(g,'已送 '+done.length+' / 4',779,51,240,lemon);
    for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
      const [x,y]=xy(i,j);
      if(i===0&&j===0){
        const v=y+4*Math.sin(t*5);
        g.box(x-42,v-55,84,110,'#e1483b',15,ink,5);
        g.box(x-53,v-54,106,25,'#ff6d54',10,ink,4);
        g.box(x-27,v-18,54,11,ink,4);
        g.text('邮',x,v+22,32);
        continue;
      }
      const received=done.some(([a,b])=>a===i&&b===j);
      const roof=['#bf7337','#217e99','#fb7251','#148d79'][(i+2+2*(j+1))%4];
      g.box(x-51,y-13,102,67,paper,6,ink,4);
      poly(g.ctx,[[x-65,y-9],[x,y-54],[x+65,y-9]],roof,ink,4);
      g.box(x-14,y+12,28,42,'#9e5138',5);
      for(const k of [-1,1])g.box(x+34*k-10,y+6,20,24,blue,5,ink,2);
      if(received){g.disc(x,y,36,'#10866f',white,4);g.text('✓',x,y,40)}
    }
  },tap(x,y){
    const i=Math.round((x-480)/168),j=Math.round((y-301)/138);
    if(!inside(x,y,...xy(i,j),156,133)||Math.abs(i)>2||Math.abs(j)>1)return;
    const [dx,dy]=addresses[done.length];
    if(i!==dx||j!==dy)return g.note('再对照一下信上的箭头',false);
    g.act?.(null,'run',.75);
    done.push([i,j]);g.sfx('collect');if(done.length===4)g.win();else g.note('送到了！再从邮筒出发');
  }}
}},
9:{name:'飞行抛投',scene:'sky',rule:'调力度让虚线落进篮筐，再点投篮。投中两次。',hint:'白点是篮球的轨迹，黄色点要落在红色篮圈。篮架换位置后重新调力度。',create(g){
  let level=0,power=2,flight=-1,over=false,windup=0;
  const hoop=()=>level===0?675:845;
  const point=u=>[199+(221+power*85)*u,312-106*u-622*u*(1-u)];
  return {draw(t,dt){
    const x=hoop();
    g.box(x+59,138,19,263,'#368ac4',6,ink,3);
    g.box(x+45,100,24,122,paper,4,ink,3);
    for(let d=-2;d<=2;d++)g.line(x+d*24,206,x+d*14,275,white,6);
    g.line(x-40,243,x+40,243,white,5);
    g.line(x-55,206,x+58,206,'#e34b35',11);
    tag(g,'命中  '+level+' / 2',148,53,224,lemon);
    g.control?.('B01');
    g.robot('B03',97,184+Math.sin(t*4)*8,116);
    g.robot('B01',142,321,137);
    for(let i=1;i<=15;i++)g.disc(...point(i/16),5,white,'#2a73a3',2);
    g.disc(...point(1),15,lemon,ink,4);
    const pos=point(Math.max(flight,0));
    g.equip?.('basket',...pos,Math.max(0,flight));
    g.box(42,397,876,116,'#14315de3',23,'#def7ff',3);
    pill(g,'−',132,456,106);pill(g,'＋',568,456,106);pill(g,'投 篮',755,456,215,'#bf452d');
    for(let i=0;i<5;i++)g.box(226+i*52,462-i*8,39,20+i*8,i<power?lemon:'#506c90',6);
    if(flight>=0&&!over){
      if(windup>0)windup=Math.max(0,windup-dt);
      else flight+=dt*1.35;
      if(flight>=1.08){
        flight=-1;
        if(Math.abs(point(1)[0]-x)>38)return g.note('调整一下力度！',false);
        if(++level===2){over=true;g.win()}else g.note('空心入网，篮筐移远了！');
      }
    }
  },tap(x,y){
    if(y<380||flight>=0||over)return;
    if(x<220)power=clamp(power-1,1,5);
    else if(x<500)power=clamp(Math.round((x-246)/52)+1,1,5);
    else if(x<635)power=clamp(power+1,1,5);
    else{g.act?.('B01','throw',.53);g.act?.('B03','jump',.69);windup=.14;flight=0;return g.sfx('throw')}
    g.sfx('click');
  }}
}},

10:{name:'怪兽的星甲',scene:'sunset',rule:'趁怪兽露出金色弱点时点击。击中五次打破外壳，再取走和平星。',hint:'弱点会沿着装甲顺时针移动。错过就等下一格，命中过的次数不会减少。',create(g){
  const pts=Array.from({length:7},(_,i)=>[480+192*Math.sin(i*tau/7),289-168*Math.cos(i*tau/7)]);
  let hits=0,now=0,crack=-1,at=-1;
  const target=()=>Math.floor(now/1.55)%7;
  return {draw(t){
    const c=g.ctx,mask=hits<5;now=t;
    for(const d of [-1,1]){
      poly(c,[[480+d*120,152],[480+d*269,47],[480+d*241,215]],'#774f96',ink,7);
      g.disc(480+d*213,338,97,'#734897',ink,6);
      oval(c,480+d*199,451,102,42,ink);oval(c,480+d*199,444,96,41,'#53286b');
      for(let i=0;i<3;i++)poly(c,[[480+d*(202+35*i),373],[480+d*(215+35*i),422],[480+d*(237+35*i),395]],paper,ink,4);
    }
    g.box(274,18,412,446,'#674381',123,ink,8);
    for(const d of [-1,1]){
      const x=480+d*98;
      oval(c,x,81,58,26,lemon);oval(c,x+d*6,82,12,24,ink);
      g.line(x-d*61,83,x+d*53,42,ink,12);
    }
    oval(c,480,289,206,179,ink);
    pts.forEach(([x,y],i)=>{
      const lit=mask&&i===target()&&(i!==crack||now-at>=1.55),hit=i===crack&&now-at<.34;
      if(lit)shine(g,x,y,58,t);
      g.disc(x,y,50,lit?'#e4841c':'#3187bf',ink,5);
      g.disc(x,y-5,40,lit?lemon:'#43c9fb',white,3);
      if(lit)arc(c,x,y,52,-Math.PI/2,tau*(1-(t/1.55)%1)-Math.PI/2,coral,6);
      if(hit)g.star(x,y-5,47,white);
      else g.text(lit?'!':'•',x,y-5,44,ink);
    });
    g.disc(480,285,90,'#283b67',mask?'#875aaa':lemon,8);
    if(!mask)shine(g,480,285,76,t);
    g.star(480,274,61,mask?'#8a94ae':lemon);
    g.text(mask?'封印':'取星',480,345,25);
    tag(g,'击中 '+hits+' / 5',122,52,209,lemon);
    g.robot('B01S',108,382,186);
    if(now-at<.23&&crack>=0)g.line(152,359,...pts[crack],lemon,9);
  },tap(x,y){
    if(near(x,y,480,289,106))return hits<5?g.note('先击中五次金色弱点',false):g.win();
    const k=pts.findIndex(p=>near(x,y,...p,64));if(k<0)return;
    if(hits>=5)return;
    if(k!==target())return g.note('追着金色弱点打！',false);
    if(k===crack&&now-at<1.55)return g.note('下一块装甲会亮起来',false);
    g.act?.('B01S','punch',.48);crack=k;at=now;hits++;g.sfx('hit');
    if(hits===5)g.note('封印解除了，拿星！');
  }}
}},
11:{name:'鲤旗相扑',scene:'park',rule:'对手正往左推！点鲤鱼旗分配力气，红箭头对准金圈时推掌。成功三回合。',hint:'三面旗分别加一格、两格、四格。点亮或收回旗子让推力刚好到位。',create(g){
  const targets=[3,6,5];
  let n=0,force=0,pushed=0;
  return {draw(t,dt){
    pushed=Math.max(0,pushed-dt*2);
    const u=targets[n%3],off=(force-u)*10;
    oval(g.ctx,480,293,362,102,'#a56639');oval(g.ctx,480,277,352,95,'#f9d780');
    oval(g.ctx,480,277,293,72,white);oval(g.ctx,480,277,284,66,'#ffdd89');
    for(let k=0;k<18;k++){
      const a=k*tau/18;
      oval(g.ctx,480+Math.sin(a)*320,277+Math.cos(a)*81,19,8,'#c88f35');
    }
    const thrust=Math.sin(pushed*Math.PI);
    g.robot('B02',393+off+68*thrust,229,188,false,'brace');
    g.robot('B08',566+off+120*thrust,229-19*thrust,189,true,'brace');
    g.box(57,18,640,100,ink,28,white,3);
    const spot=i=>122+i*72;
    g.disc(spot(u),68,32,'#f1ab33',lemon,6);
    for(let i=0;i<8;i++){
      g.line(spot(i),43,spot(i),61,white,4);
      g.text(i+'',spot(i),85,25,white);
    }
    const fx=spot(force);
    poly(g.ctx,[[fx-17,26],[fx+17,26],[fx,61]],coral,white,3);
    tag(g,'推掌 '+n+' / 3',827,67,205,lemon);
    [0,1,2].forEach(i=>{
      const x=140+205*i,y=452+Math.sin(t*4+i)*4,on=force&(1<<i),color=[coral,mint,blue][i];
      g.box(x-97,387,194,131,on?'#115955':ink,20,on?lemon:paper,on?6:3);
      const wave=11*Math.sin(t*7+i);
      poly(g.ctx,[[x+39,y],[x+80,y-36+wave],[x+68,y+wave],[x+80,y+36+wave]],color,white,3);
      oval(g.ctx,x-12,y,65,40,color);g.disc(x-53,y-10,12,white);g.disc(x-54,y-10,6,ink);
      g.text('+'+(1<<i),x,y,31,ink);
    });
    pill(g,'推 掌',784,451,226,'#b6392b');
  },tap(x,y){
    if(y<371)return;
    if(x<655){
      const k=Math.round((x-140)/205);if(k<0||k>2)return;
      g.act?.('B02','brace',.53);force^=1<<k;g.sfx('click');return;
    }
    if(force!==targets[n])return g.note(force>targets[n]?'太猛了，收一收':'力气还不够',false);
    g.act?.('B02','punch',.53);g.act?.('B08','hit',.6);
    pushed=1;force=0;g.sfx('hit');if(++n===3)g.win();else g.note('漂亮！再来一掌');
  }}
}},
12:{name:'失物吸力场',scene:'street',rule:'吸尘器卷来了杂物！只点漂浮的贵重物品，救回钥匙、信件和奖杯各两件。',hint:'看物品的图案。纸团和空罐是垃圾，点错会被吸回一件。',create(g){
  const objects=[0,3,1,4,2,4,3,2,0,3,4,1];
  const rescued=[],names=['钥匙','信件','奖杯'];
  function item(k,x,y){
    switch(k){
      case 0:
        g.line(x-20,y-17,x+25,y+27,lemon,15);g.line(x+25,y+27,x+34,y+19,lemon,13);
        g.disc(x-18,y-17,21,lemon);g.disc(x-18,y-17,10,ink);break;
      case 1:
        g.box(x-36,y-25,72,50,paper,5,ink,3);poly(g.ctx,[[x-36,y-24],[x,y+5],[x+36,y-24]],'#ffa884',ink,3);
        g.disc(x,y+5,7,'#ee4136');break;
      case 2:
        g.disc(x,y-16,24,lemon);g.box(x-24,y-33,48,20,lemon,5);
        for(const d of [-1,1])arc(g.ctx,x+d*21,y-18,13,0,tau,lemon,6);
        g.line(x,y,x,y+26,lemon,9);g.line(x-24,y+29,x+24,y+29,lemon,10);
        g.star(x,y-16,13,white);break;
      case 3:
        g.box(x-22,y-34,44,68,'#91acb9',10,ink,4);
        g.box(x-21,y-21,42,39,'#c64436',4);g.text('空',x,y,23);break;
      default:
        poly(g.ctx,[[x-37,y],[x-21,y-33],[x+22,y-27],[x+37,y+11],[x-5,y+34],[x-29,y+22]],'#c3d4df',ink,4);
        g.line(x-16,y-28,x-4,y+11,'#7d919f',6);g.line(x+25,y-12,x-4,y+11,'#7d919f',6);
    }
  }
  const xy=(i,t)=>[151+(i%4)*163+11*Math.sin(t*2+i),149+Math.floor(i/4)*140+10*Math.cos(t*2+i)];
  let now=0;
  return {draw(t){
    now=t;
    names.forEach((s,i)=>tag(g,s+' '+rescued.filter(j=>objects[j]===i).length+' / 2',156+i*213,49,192,mint));
    g.box(783,155,144,290,'#b73839',36,ink,6);g.box(730,226,80,114,'#6e92af',13,ink,6);
    poly(g.ctx,[[695,130],[753,212],[753,350],[695,461]],'#2597af',ink,7);
    g.disc(825,446,43,ink);g.disc(825,446,18,blue);g.disc(900,446,30,ink);
    g.robot('B05',839,113,173,true);
    for(let i=0;i<12;i++){
      const x=95+((t*357+131*i)%580),y=123+((61*i)%330);
      g.line(x-25,y,x+30,y,white,3);
    }
    objects.forEach((k,i)=>{
      if(rescued.includes(i))return;
      const [x,y]=xy(i,t);
      g.disc(x,y,56,'#162d50df',paper,3);item(k,x,y);
    });
  },tap(x,y){
    const i=objects.findIndex((_,j)=>!rescued.includes(j)&&near(x,y,...xy(j,now),67));
    if(i<0)return;
    if(objects[i]>2){
      g.act?.('B05','hit',.49);const lost=rescued.pop();
      return g.note(lost===undefined?'这个不用捡！':'手滑！有一件又被吸走了',false);
    }
    g.act?.('B05','reach',.53);rescued.push(i);g.sfx('collect');if(rescued.length===6)g.win();
  }}
}},
13:{name:'粉笔接龙',scene:'school',rule:'每个空格要接上一个词的尾字。点下方词卡，把「和平」一直连到「星空」。',hint:'按「平、台、风、车、轮、流」的顺序找开头。点已写的词可退回那一步。',create(g){
  const words=['车轮','平台','风车','平安','流星','台灯','台风','风铃','轮流','车站'];
  const path=[];
  const end=()=>path.length?words[path.at(-1)][1]:'平';
  const xy=i=>i<4?[175+i*200,116]:[775-(i-4)*200,234];
  return {draw(){
    g.box(32,22,896,490,'#236454',16,'#803b23',14);
    g.text('语文课  ·  接龙',480,60,27,paper);
    for(let i=0;i<8;i++){
      if(i<7)g.line(...xy(i),...xy(i+1),'#f4fffb',5);
    }
    for(let i=0;i<8;i++){
      const [x,y]=xy(i),s=i===0?'和平':i===7?'星空':words[path[i-1]];
      g.box(x-75,y-38,150,76,'#115143',11,path.length+1===i?lemon:'#d4fff3',3);
      g.text(s||'?',x,y,34,s?paper:lemon);
      if(i<7){
        const p=xy(i+1);g.text(i===3?'▼':i<3?'▶':'◀',(x+p[0])/2,(y+p[1])/2,25,lemon);
      }
    }
    words.forEach((s,i)=>{
      const x=151+i%5*164,y=345+88*Math.floor(i/5);
      if(path.includes(i)){g.text('✓',x,y,40,mint);return}
      g.box(x-73,y-35,146,70,paper,11,ink,3);g.text(s,x,y,32,ink);
    });
    g.line(79,495,180,495,paper,12);g.line(212,495,279,495,coral,12);
  },tap(x,y){
    if(y<300){
      for(let i=0;i<path.length;i++)if(inside(x,y,...xy(i+1),164,88)){path.length=i;g.sfx('click');return}
      return;
    }
    const i=words.findIndex((_,i)=>inside(x,y,151+i%5*164,345+88*Math.floor(i/5),156,83));
    if(i<0||path.includes(i))return;
    if(words[i][0]!==end())return g.note('找「'+end()+'」开头的词',false);
    g.act?.(null,'point',.56);path.push(i);g.sfx('click');
    if(end()==='星'&&path.length===6)g.win();
    else if(!words.some((w,k)=>!path.includes(k)&&w[0]===end()))g.note('接不下去，点上面的词擦掉',false);
  }}
}},

14:{name:'给小爱的星图',scene:'night',rule:'对照左边的星星，每排点一个圆圈。用左右对称的星光拼出两张图案。',hint:'沿中线把星图对折。左边的星离中线越近，右边也要越近。每排都可以改选。',create(g){
  const figures=[[1,0,2],[0,2,1]];
  let n=0,picks=[-1,-1,-1];
  const coords=(row,col,d=1)=>[480+d*(col+1)*113,130+row*114];
  return {draw(t){
    const c=g.ctx,fig=figures[n%2];
    for(let k=0;k<80;k++)g.disc((k*179)%960,(k*89)%482,1.8+Math.sin(t*3+k),'#fff7bf');
    const top=[480,n?220:48],bottom=[480,n?478:424];
    c.save();c.setLineDash([12,14]);g.line(480,0,480,540,'#d7fdff7d',4);c.restore();
    for(const side of [-1,1]){
      const marks=[top,...(side<0?fig:picks).map((col,row)=>col<0?null:coords(row,col,side)),bottom];
      c.save();c.shadowBlur=17;c.shadowColor='#ffb343';
      for(let i=1;i<marks.length;i++)if(marks[i-1]&&marks[i])g.line(...marks[i-1],...marks[i],side<0?lemon:mint,7);
      c.restore();
      if(side<0)poly(c,marks,'#eab74c23',null);
    }
    g.star(...top,31,lemon);g.star(...bottom,31,lemon);
    for(let i=0;i<3;i++){
      g.star(...coords(i,fig[i],-1),33+3*Math.sin(t*4+i),lemon);
      for(let j=0;j<3;j++){
        const [x,y]=coords(i,j),on=picks[i]===j;
        g.disc(x,y,42,on?'#1b6351':'#1b305bbc',on?mint:paper,4);
        if(on)g.star(x,y,30,mint);
      }
    }
    tag(g,'星图 '+(Math.min(2,n+1))+' / 2',141,48,213,lemon);
    g.robot('B01',107,435,155);
    tag(g,'右边每排一颗星',745,473,300,mint);
  },tap(x,y){
    const i=Math.round((y-130)/114),j=Math.round((x-480)/113)-1;
    if(i<0||i>2||j<0||j>2||!near(x,y,...coords(i,j),56))return;
    g.act?.('B01','point',.52);picks[i]=j;g.sfx('song'+j);
    if(picks.includes(-1))return;
    const mismatch=figures[n].findIndex((v,k)=>v!==picks[k]);
    if(mismatch>=0)return g.note('再看第 '+(mismatch+1)+' 排的距离',false);
    if(++n===2)return g.win();
    picks=[-1,-1,-1];g.note('流星划过，再拼一幅！');
  }}
}},
15:{name:'石门字谜',scene:'workshop',rule:'根据石碑谜面，点两块偏旁拼成一个字。解开三道石门。',hint:'第一道是日月同辉，第二道是人靠着树，最后一道要把太阳放在「生」的上方。',create(g){
  const glyphs='日生亻水木月手口',riddles=[['白天的光，夜里的光','左右相伴，照亮长廊','明',0,5],['行人倚在树旁','停下脚步，乘凉片刻','休',2,4],['上面太阳，下面生命','天黑之后，挂满夜空','星',0,1]];
  const pieces=[];let round=0;
  return {draw(t){
    const [a,b]=riddles[round%3];
    g.box(49,26,862,475,'#996342',25,ink,6);
    for(let i=0;i<11;i++)g.box(59+77*i,38,72,450,i%2?'#bf8757':'#e2ae74',11);
    g.box(118,61,725,155,'#42334b',19,lemon,5);
    g.text(a,480,108,34,paper);g.text(b,480,164,31,lemon);
    for(let i=0;i<2;i++){
      const x=419+122*i;
      if(i===pieces.length)shine(g,x,294,51,t);
      g.box(x-47,245,94,95,'#594660',16,paper,4);
      g.text(glyphs[pieces[i]]||'?',x,294,52,lemon);
    }
    tag(g,'石门 '+(round+1)+' / 3',226,293,211);
    if(pieces.length)g.text('点石块撤回',703,294,25,ink);
    [...glyphs].forEach((s,i)=>{
      const x=133+99*i;
      g.box(x-42,383,84,96,'#97613a',12,ink,3);
      g.box(x-42,375,84,92,pieces.includes(i)?mint:paper,12,ink,3);
      g.text(s,x,420,48,ink);
    });
  },tap(x,y){
    if(inside(x,y,480,294,286,119)){pieces.pop();return}
    const i=Math.round((x-133)/99);
    if(y<356||i<0||i>=8||pieces.includes(i))return;
    g.act?.(null,'reach',.53);pieces.push(i);g.sfx('click');
    if(pieces.length<2)return;
    const [, ,answer,k,l]=riddles[round];
    const correct=pieces.includes(k)&&pieces.includes(l);pieces.length=0;
    if(!correct)return g.note('石门没有反应，换个组合',false);
    g.act?.(null,'punch',.59);g.note('拼出了「'+answer+'」！');
    if(++round===3)g.win();
  }}
}},
16:{name:'三色团子铺',scene:'park',rule:'点一串，再点另一串，移动最上面的团子。每串最多三颗，把同色串在一起。',hint:'从左数第一串的顶端先搬到空签。空签能暂存团子，一共只需要四次搬运。',create(g){
  const sticks=[[0,0,1],[1,1,2],[2,2,0],[]],colors=['#ff929b','#94d486','#fff6d6'],xs=[203,390,577,764];
  let selected=-1;
  return {draw(t){
    g.box(56,171,848,317,'#855736',22,ink,4);g.box(56,156,848,305,'#f7bf79',22,ink,5);
    g.robot('B06',807,99,151,true);
    tag(g,selected===-1?'点竹签，夹起最上面的团子':'再点一串，放下团子',335,68,482,lemon);
    sticks.forEach((stack,k)=>{
      const x=xs[k];
      oval(g.ctx,x,429,81,34,ink);oval(g.ctx,x,423,80,32,selected===k?mint:paper);
      g.line(x,188,x,430,'#884722',16);g.line(x,188,x,430,'#fff3b6',8);
      stack.forEach((i,j)=>{
        const top=selected===k&&j===stack.length-1,y=381-j*82-(top?49+6*Math.sin(t*5):0);
        if(top)shine(g,x,y,50,t);
        g.disc(x,y,46,colors[i],ink,4);
        oval(g.ctx,x-20,y-24,14,8,'#ffffffa8');
        for(const d of [-1,1])g.disc(x+16*d,y-2,4,ink);
        arc(g.ctx,x,y,10,.1,3,ink,3);
      });
    });
  },tap(x,y){
    const k=xs.findIndex(u=>Math.abs(u-x)<92);if(k<0||y<124)return;
    if(selected<0){if(sticks[k].length){g.act?.('B06','reach',.49);selected=k;g.sfx('click')}return}
    if(k===selected){selected=-1;return}
    if(sticks[k].length>=3)return g.note('这根竹签满了',false);
    g.act?.('B06','bend',.47);sticks[k].push(sticks[selected].pop());selected=-1;g.sfx('collect');
    if(sticks.every(s=>!s.length||s.length===3&&s.every(i=>i===s[0])))g.win();
  }}
}},
17:{name:'友情百人阵',scene:'stadium',rule:'从左上角扩展队伍。点一种颜色，收编紧挨队伍的同色方格，集齐百人！',hint:'金色格子是队友。看队伍的上下左右边缘，尽量一次邀到更多同色伙伴。',create(g){
  const color=['#e3565b','#2788ca','#179b73','#8863cc'],name=['红','蓝','绿','紫'];
  // Alternating columns open branches at the frontier. Teams connect orthogonally.
  const base=[[0,1,2,3,0],[2,2,3,1,1],[2,0,1,2,3],[3,0,1,3,0],[1,2,3,0,2]];
  const field=Array.from({length:100},(_,k)=>base[Math.floor(k/20)][Math.floor(k%10/2)]);
  const team=new Set([0]);
  function recruit(i){
    for(const p of team)for(const q of [p+1,p-1,p-10,p+10]){
      if(Math.abs(p%10-q%10)>1||field[q]!==i)continue;
      team.add(q);
    }
  }
  recruit(0);
  return {draw(t){
    g.box(39,14,512,512,ink,23,paper,4);
    field.forEach((id,k)=>{
      const x=75+49*(k%10),y=50+49*Math.floor(k/10),on=team.has(k);
      g.box(x-22,y-22,44,44,on?lemon:color[id],9);
      if(on)g.star(x,y,14,ink);else g.text(name[id],x,y,23);
    });
    tag(g,'伙伴 '+team.size+' / 100',745,56,306,lemon);
    g.robot('B01S',682,178,161);g.robot('B06',821,179,164,true);
    name.forEach((n,i)=>pill(g,n+' 队',662+i%2*166,332+108*Math.floor(i/2),148,color[i]));
  },tap(x,y){
    const i=name.findIndex((_,k)=>inside(x,y,662+k%2*166,332+108*Math.floor(k/2),156,94));
    if(i<0)return;
    const old=team.size;recruit(i);
    if(old===team.size)return g.note('这支队伍还没挨到你',false);
    g.act?.('B01S','wave',.84);g.act?.('B06','clap',.78);
    g.sfx('collect');if(team.size===100)g.win();else g.note('又有 '+(team.size-old)+' 位伙伴加入');
  }}
}}
};

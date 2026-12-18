// The autumn tournament through the skating finals. All coordinates in stage space.
const ink='#102644',navy='#122d51ed',paper='#fff8e5',gold='#ffdc57',mint='#5df2d3',red='#e65351',ice='#b1eaff',blue='#14619d',green='#087b71',purple='#674bb9';
const {sin,cos,PI,abs,hypot,min,max,round}=Math, tau=2*PI;
const inside=(x,y,l,t,w,h)=>x>=l&&x<l+w&&y>=t&&y<t+h;
const near=(x,y,u,v,r)=>hypot(x-u,y-v)<=r;
const bound=(x,a,b)=>max(a,min(b,x));
function label(g,str,x,y,w,color=paper,size=27){
  g.box(x-w/2,y-26,w,52,navy,20,'#ffffff87',2);g.text(str,x,y,size,color);
}
function shadow(g,x,y,r){
  const c=g.ctx;c.beginPath();c.ellipse(x,y,r,r*.2,0,0,tau);c.fillStyle='#15273855';c.fill();
}
function poly(g,pts,fill,stroke,w=3){
  const c=g.ctx;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
  c.fillStyle=fill;c.fill();if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
}
function arc(g,x,y,r,from,to,color,width=6){
  const c=g.ctx;c.beginPath();c.arc(x,y,r,from,to);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function pulse(g,x,y,t,color=mint){
  arc(g,x,y,37+5*sin(t*6),0,tau,color,4);
}
function bad(g,msg){g.sfx('hit');g.note(msg,false)}
function ok(g,msg){g.sfx('lamp');if(msg)g.note(msg)}
function pip(g,x,y,n,completed){
  for(let i=0;i<n;i++)g.disc(x+(i-(n-1)/2)*34,y,11,i<completed?gold:'#354c71',paper,2);
}
function pick(x,y,pts,r=49){return pts.findIndex(([u,v])=>near(x,y,u,v,r))}
const games={
35:{
  name:'白队跨栏接力',scene:'stadium',
  rule:'黄栏进入绿色起跳区时点击画面。帮白队三名选手各跨一栏。',
  hint:'盯住栏架的中心杆。太早或太晚都可以等它下一次经过，前面的成绩会保留。',
  create(g){
    let lap=0,x=900,flight=-1,base=0,takeoff=0;
    const ids=['B01','B02S','B10'];
    return {
      draw(t,dt){
        if(flight>=0){
          flight+=dt;
          if(flight>=1.12){
            flight=-1;base=t;lap++;
            if(lap===3)g.win();
            else ok(g,'交棒成功！下一位准备');
          }
        }
        const idx=min(lap,2),v=1+.12*idx;
        if(flight<0)x=920-((t-base)*235*v)%1110;
        else x=flight<.56?takeoff+(269-takeoff)*flight/.56:269-(flight-.56)*582;
        g.box(0,265,960,275,'#bd4d44',0);
        for(const y of [280,338,462,518])g.line(0,y,960,y,'#ffe5c5',5);
        for(let j=0;j<11;j++){
          const u=j*108-(t*235*v)%108;
          g.line(u,487,u+37,487,'#ffc28c',7);
        }
        g.box(319,343,222,114,'#229679',0);
        g.line(321,344,321,455,mint,6);g.line(539,344,539,455,mint,6);
        g.text('起 跳 区',430,426,26,paper);
        for(let i=0;i<3;i++){
          const a=278+i*202;g.box(a-91,22,182,76,i===idx?paper:navy,22,ice);
          g.robot(ids[i],a-49,60,66);g.text(i<lap?'完成':'第 '+(i+1)+' 棒',a+27,60,24,i===idx?ink:i<lap?mint:paper);
        }
        const active=flight<0&&x>=319&&x<=541;
        label(g,lap===3?'冲线！':flight>=0?'飞跃！':active?'快跳！':'等待栏架',480,169,220,active?mint:gold,31);
        const f=flight<0?0:flight/1.12;
        shadow(g,269,426,67);
        const lift=flight<0?0:sin(f*PI)*119;
        for(let j=0;j<4;j++){
          const z=204-((t*530+j*81)%131),h=311+j*24-lift;
          g.line(z-48,h,z,h,flight>=0?gold:'#fff7',4);
        }
        g.control?.(ids[idx]);
        g.robot(ids[idx],269,337-lift,178,false,flight<0?'run':'idle');
        g.overlay?.(()=>{
          g.line(x,414,x,304,ink,13);g.line(x-34,414,x+34,414,ink,12);
          g.box(x-47,286,94,30,gold,6,ink,4);
          for(let j=-1;j<=1;j++)g.line(x+j*27-6,309,x+j*27+6,293,red,10);
          if(active)pulse(g,x,301,t,gold);
        });
      },
      tap(){
        if(flight>=0||lap>=3)return;
        if(x<319||x>541)return bad(g,x>541?'太早了，等黄栏进绿区':'错过啦，等下一栏');
        g.act?.(ids[lap],'jump',1.12);g.sfx('jump');flight=0;takeoff=x;
      }
    }
  }
},
36:{
  name:'星空演唱会',scene:'night',
  rule:'从左到右读谱，点钢琴键为小让伴奏。弹完两句旋律。',
  hint:'音符和琴键上都有音名，按金色框里的音符。弹错了只要再试这个音。',
  create(g){
    const names=['哆','来','咪','发','嗦'],colors=['#d2415b','#cf721e','#137c79','#256fb4','#6b46b8'];
    const song=[[0,2,4,3,2],[1,3,4,1,0]];
    let i=0,last=-1,flash=0;
    return {
      draw(t,dt){
        flash=max(flash-dt,0);
        for(let j=0;j<2;j++){
          let x=j?902:58;
          poly(g,[[x,0],[x-260+70*sin(t+j),514],[x+75+70*sin(t+j),514]],'#fff7cc21');
          g.robot(j?'B10':'B01',j?864:96,214,164,!!j,'dance');
        }
        const phrase=min(1,Math.floor(i/5));
        label(g,'第 '+(phrase+1)+' 句   •   '+i+' / 10',480,53,320,gold);
        g.box(171,108,618,182,navy,26,ice);
        for(let k=0;k<5;k++)g.line(188,142+k*28,772,142+k*28,'#a3c6ff78',2);
        song[phrase].forEach((note,j)=>{
          const x=244+j*118,y=254-note*28,b=phrase*5+j;
          if(i===b)g.box(x-43,114,86,170,'#ffde5735',16,gold,4);
          g.disc(x,y,30,i>b?mint:colors[note],paper,3);g.text(i>b?'✓':names[note],x,y,28,i>b?ink:paper);
        });
        g.box(96,321,768,192,ink,23);
        names.forEach((name,k)=>{
          const x=114+148*k;
          g.box(x,335,139,159,k===last&&flash?gold:paper,12);
          g.box(x+16,411,107,66,colors[k],12);
          g.text(name,x+69,444,34);g.text(String(k+1),x+69,369,24,ink);
          if(k&&k!==3)g.box(x-28,333,48,67,ink,7);
        })
      },
      tap(x,y){
        if(!inside(x,y,114,328,740,177)||i>=10)return;
        const k=Math.floor((x-114)/148);
        if(k!==song[Math.floor(i/5)][i%5])return bad(g,'再看看金框里的音名');
        g.act?.('B01',k%2?'nod':'dance',.63);g.act?.('B10',k%2?'dance':'clap',.76);
        flash=.25;last=k;
        g.sfx('song'+k);
        if(++i===10)g.win();else if(i===5)g.note('副歌来了！');
      }
    }
  }
},
37:{
  name:'洋馆调查簿',scene:'workshop',
  rule:'打开三个房间的线索，核对出入记录，找出拿走和平星的人。',
  hint:'要同时满足时间、楼层和通道三条线索。任意一项不符合，都能排除。',
  create(g){
    const suspects=[['B05','蜘蛛侦探','19:20','二楼','东门'],['B10','田德莉娜','19:20','二楼','西门'],['B08','蟑螂恶霸','19:40','二楼','西门'],['B04','蝎子莱莱','19:20','一楼','西门']];
    const seen=new Set(),excluded=new Set();
    let found=false;
    return {
      draw(t){
        ['钟楼','楼梯间','花园'].forEach((s,j)=>{
          const x=36+300*j;
          g.box(x,30,286,154,seen.has(j)?paper:'#583d62',16,gold,4);
          if(!seen.has(j)){
            g.line(x+17,86,x+269,86,'#a97853',4);
            g.text('调查'+s,x+143,59,27,paper);
            g.disc(x+143,134,31,'#2e2348',gold,3);
            const a=x+143,b=134+3*sin(t*5);
            if(!j){
              g.disc(a,b,22,'#ffe1a4');
              g.line(a,b,a-9,b+5,ink,5);g.line(a,b,a,b-14,ink,5)
            }else if(j===1){
              for(let k=0;k<4;k++)g.box(a-24+k*12,b+12-k*11,11,12+k*11,gold,3)
            }else{
              g.line(a,b-12,a,b+24,mint,4);
              g.disc(a-10,b+13,9,mint);g.disc(a+9,b+4,7,mint);
              for(let k=0;k<6;k++)g.disc(a+11*sin(k*PI/3),b-10+11*cos(k*PI/3),8,'#ffa499');
              g.disc(a,b-10,8,gold)
            }
          }else{
            g.text(s+'  ✓',x+143,72,25,green);
            g.text(['停在 19:20','二楼有脚印','穿过西门'][j],x+143,128,30,ink)
          }
        });
        label(g,seen.size<3?'搜寻线索   '+seen.size+' / 3':'谁的记录全部吻合？',480,230,412,ice);
        suspects.forEach(([id,s,time,floor,door],j)=>{
          const x=42+j*222,off=excluded.has(j);
          g.box(x,282,210,229,off?'#605a60':found&&j===1?green:navy,20,off?'#aaa':found&&j===1?gold:ice);
          g.robot(id,x+105,342,108);g.text(s,x+105,414,26,gold);
          g.text(time,x+105,449,24);g.text(floor+' · '+door,x+105,482,25);
          if(off)g.overlay?.(()=>{g.line(x+10,298,x+196,494,red,9);g.line(x+196,298,x+10,494,red,9)});
        })
      },
      tap(x,y){
        if(inside(x,y,36,28,900,164)){
          const clue=Math.floor((x-36)/300);
          for(const [id] of suspects)g.act?.(id,['nod','bend','point'][clue],.57);
          seen.add(clue);return ok(g);
        }
        if(!inside(x,y,42,280,888,237))return;
        if(seen.size<3)return g.note('先打开上面的三个房间',false);
        const j=Math.floor((x-42)/222);
        g.act?.(suspects[j][0],j===1?'wave':'hit',.59);
        if(j===1){found=true;return g.win()}
        excluded.add(j);bad(g,['东门不符合','','时间晚了','楼层不符'][j])
      }
    }
  }
},
38:{
  name:'铜像擂台',scene:'street',
  rule:'读懂对手的意图。格挡进攻来充能，趁对手蓄力时推他出界。',
  hint:'只需一格能量就能反推。进攻时要格挡，蓄力时才有空档。出界后自动再开一局。',
  create(g){
    let pos=0,energy=0,turn=0,kick=0;
    const pattern=[1,0,1,1,0,0,1,0];
    return {
      draw(t,dt){
        kick=max(0,kick-dt*3);
        const hit=pattern[turn%8],u=480+pos*105;
        label(g,'能量',122,58,172);pip(g,122,116,2,energy);
        label(g,hit?'对手准备进攻！':'对手正在蓄力',679,75,370,hit?'#ff9984':gold,30);
        g.box(42,325,876,63,'#73513b',14,ink,5);
        for(let i=0;i<9;i++){
          const x=60+i*105;
          g.line(x,331,x,376,abs(i-4)===3?red:'#edbe7e',i===1||i===7?13:5);
          if(i===1||i===7)g.text('界',x,354,26);
        }
        g.star(u,355,22,gold);
        for(const d of [-1,1]){
          const x=u+d*(97+kick*24);
          shadow(g,x,323,78);
          g.robot(d<0?'B01S':'B08S',x,223,195,d>0);
        }
        g.overlay?.(()=>{
          if(kick>0){g.star(u,220,58*kick,gold);return}
          g.disc(u,220,29,hit?red:purple,paper);
          g.text(hit?'◀':'…',u,220,30,paper);
        });
        g.btn('格挡充能',135,417,320,91,blue);
        g.btn('反推  −1',505,417,320,91,energy?red:'#5c6776');
      },
      tap(x,y){
        if(!inside(x,y,135,408,690,108))return;
        const hit=pattern[turn%8],attack=x>=480;
        if(attack&&!energy)return bad(g,'能量不足，先格挡');
        g.act?.('B01S',attack?(hit?'hit':'punch'):'brace',.56);
        g.act?.('B08S',hit?'punch':attack?'hit':'brace',.56);
        if(attack)energy--;
        if(hit&&attack){pos--;bad(g,'迎面碰撞，退一格！')}
        else if(hit){energy=min(2,energy+1);ok(g,'防住了！能量上升')}
        else if(attack){pos++;kick=1;ok(g,'漂亮！前进一格')}
        else g.note('对手在蓄力，可以反推',false);
        turn++;
        if(pos>=3)g.win();
        if(pos<=-3){pos=turn=energy=0;g.note('出界了，再来一局',false)}
      }
    }
  }
},
39:{
  name:'冬眠木头人',scene:'snow',
  rule:'呱呱蛙睡着时点下一片带星的荷叶。醒来就停手，过六片荷叶上岸。',
  hint:'看顶部的眼睛和倒计时。闭眼时可以连跳多次，睁眼时点荷叶会滑回一格。',
  create(g){
    const path=[[80,367],[218,420],[333,308],[466,390],[574,258],[715,346],[852,219]];
    let step=0,time=0,jump=0,old=0;
    return {
      draw(t,dt){
        time=t%4.4;jump=max(0,jump-dt*3.6);
        const sleep=time<2.7;
        g.box(0,243,960,303,'#2b80a6',0);
        for(let j=0;j<25;j++){
          const x=(j*59+sin(t+j)*22)%960,y=258+(j*107)%266;
          g.line(x,y,x+52,y,'#78dfff88',5);
        }
        g.robot('B07',106,113,177,false,sleep?'nod':'idle');
        g.box(249,38,476,134,sleep?'#104976':'#b43445',30,paper,4);
        for(const x of [304,374]){
          g.disc(x,96,29,paper);
          if(sleep)g.line(x-14,100,x+14,100,ink,5);
          else g.disc(x,96,15,ink)
        }
        g.text(sleep?'睡着了 • 快跳':'醒了 • 停住',553,96,34,sleep?mint:paper);
        g.box(282,142,400,11,ink,6);
        g.box(282,142,400*(sleep?1-time/2.7:(4.4-time)/1.7),11,gold,6);
        label(g,step+' / 6',843,79,141);
        path.forEach(([x,y],i)=>{
          shadow(g,x,y+46,58);
          g.disc(x,y,58,'#1c6c61','#90e49f',4);g.disc(x,y-5,55,i<=step?'#53b78a':'#34857c');
          poly(g,[[x,y],[x+56,y-15],[x+59,y+15]],'#2b80a6');
          if(i===step+1){g.star(x,y,28,gold);pulse(g,x,y,t,sleep?mint:red)}
          else if(i!==step)g.text(i<step?'✓':i+'',x,y,28,paper)
        });
        const [x,y]=path[step],[px,py]=path[old];
        g.robot('B01',x+(px-x)*jump,y+(py-y)*jump-35-41*sin(jump*PI),125)
      },
      tap(x,y){
        const next=path[step+1];if(!next||y<148)return;
        if(time>=2.7){g.act?.('B07','point',.55);g.act?.('B01','hit',.47);old=step;step=max(0,step-1);jump=1;return bad(g,'被看到了，等它睡着')}
        if(!near(x,y,...next,75))return g.note('跳到带星的荷叶上',false);
        g.act?.('B01','jump',.34);old=step++;jump=1;g.sfx('jump');
        if(step===6)g.win()
      }
    }
  }
},
40:{
  name:'果岭推杆',scene:'park',
  rule:'点击草地向落点推球，每杆最远到白圈。绕过水塘和沙坑，把球送入红旗洞。',
  hint:'试试从上方绕过第一片水塘，再穿过下方的缺口。碰到沙坑或水会退回上一杆。',
  create(g){
    const traps=[[244,212,115,281,0],[467,100,111,219,1],[668,277,111,216,0]],hole=[862,156];
    let x=95,y=415,travel=null,n=0,trace=[],won=false,golferX=x,golferY=y;
    const blocked=(x,y)=>traps.some(([u,v,w,h])=>inside(x,y,u-9,v-9,w+18,h+18));
    return {
      draw(t,dt){
        if(travel){
          const a=travel;a.f=min(1,a.f+dt*2.9);
          const k=1-(1-max(0,(a.f-.3)/.7))**2;
          x=a.x+(a.tx-a.x)*k;y=a.y+(a.ty-a.y)*k;
          if(a.f===1){
            travel=null;
            if(a.bad){x=a.x;y=a.y;bad(g,'差一点，换个落点')}
            else if(near(x,y,...hole,41)){won=true;g.win()}
            else{trace.push([a.x,a.y]);g.sfx('click')}
          }
        }
        label(g,'第 '+(n+1)+' 杆',143,50,220,gold);label(g,'白圈内任选落点',714,50,348);
        g.box(25,91,910,420,'#2b8055',34,ink,5);
        for(let i=0;i<10;i++)g.box(44+88*i,103,87,395,i%2?'#67bd73':'#74c97b',12);
        traps.forEach(([u,v,w,h,s])=>{
          g.box(u,v,w,h,s?'#f1cf8a':'#328eab',30,s?'#c89f58':'#14638d',5);
          for(let j=0;j<7;j++){
            let z=v+34+(h-54)*j/7,m=u+23+(s?0:sin(t+j)*7);
            g.line(m,z,m+57,z,s?'#c7a161':'#96e2f3',4);
          }
        });
        const [hx,hy]=hole;
        g.disc(hx,hy,37,'#f9ffd844',paper);g.disc(hx,hy,22,ink);
        g.line(hx,hy,hx,hy-79,ink,5);poly(g,[[hx,hy-79],[hx+46,hy-63],[hx,hy-47]],red,paper);
        for(let i=0;i<trace.length;i++){
          let [a,b]=trace[i],[u,v]=trace[i+1]||[x,y];
          g.line(a,b,u,v,'#fffbd86f',4);g.disc(a,b,5,paper);
        }
        if(!travel){
          g.ctx.save();g.ctx.beginPath();g.ctx.rect(25,91,910,420);g.ctx.clip();g.ctx.setLineDash([13,11]);
          arc(g,x,y,230,0,tau,paper,4);g.ctx.restore()
        }
        const step=min(1,travel?max(0,travel.f-.45)*dt*14:dt*17);
        golferX+=(x-golferX)*step;golferY+=(y-golferY)*step;
        const u=max(44,golferX-46),v=max(57,golferY-42);
        shadow(g,u,v+43,29);
        g.robot('B09',u,v,90,false,!travel&&hypot(golferX-x,golferY-y)>4?'run':'idle');
        const swing=travel?sin(travel.f*PI)*18:0;
        g.equip?.('putter',golferX-11+swing,golferY-5-swing);
        g.overlay?.(()=>{
          shadow(g,x,y+14,22);g.disc(x,y,15,'#f9fcff',ink,3);
        });
      },
      tap(u,v){
        if(won||travel)return;
        if(!inside(u,v,42,110,877,378))return g.note('请点果岭上的落点',false);
        if(near(u,v,...hole,43))[u,v]=hole;
        const d=hypot(u-x,v-y);if(d<8)return;
        const a=min(1,230/d);
        const tx=x+(u-x)*a,ty=y+(v-y)*a;
        let bad=false;
        for(let j=1;j<=100;j++)if(blocked(x+(tx-x)*j/100,y+(ty-y)*j/100)){bad=true;break}
        g.act?.('B09','swing',.47);travel={x,y,tx,ty,bad,f:0};n++;g.sfx('dash')
      }
    }
  }
},
41:{
  name:'十字水幕',scene:'street',
  rule:'点击窗户，切换本格和上下左右的火焰。帮呱呱蛙熄灭所有火苗。',
  hint:'水幕会让已灭的火复燃。重开后试试左上、第二排第三格，以及下面两角。',
  create(g){
    let state=0b101101100111,last=-1,splash=0;
    const history=[];
    function cross(i){
      let mask=0;
      for(let j=0;j<12;j++)if(abs(i%4-j%4)+abs((i>>2)-(j>>2))<=1)mask|=1<<j;
      return mask
    }
    return {
      draw(t,dt){
        splash=max(0,splash-dt*2.8);
        g.box(34,37,603,472,'#985147',21,ink,5);
        for(let i=0;i<12;i++){
          let x=122+i%4*143,y=126+(i>>2)*148,lit=state&(1<<i);
          g.box(x-61,y-62,122,124,lit?'#592940':'#16506c',15,paper,6);
          if(lit){
            const a=sin(t*8+i)*7;
            g.disc(x,y+12,36,'#ff7837');
            poly(g,[[x-36,y+12],[x-31,y-23],[x-10,y-9],[x+a,y-47],[x+34,y+4],[x+19,y+24]],'#ff7837');
            g.disc(x,y+23,19,gold);poly(g,[[x-19,y+23],[x-a,y-14],[x+19,y+23]],gold);
          }else{
            g.disc(x,y+10,22,mint);poly(g,[[x-22,y+9],[x,y-37],[x+22,y+9]],mint);
          }
          if(splash&&cross(last)&(1<<i))arc(g,x,y,16+40*(1-splash),0,tau,ice,7)
        }
        label(g,'水幕   '+history.length+' 次',791,82,255,ice);
        g.robot('B07S',795,248,219,true);
        if(splash){
          const x=122+last%4*143,y=126+(last>>2)*148;
          for(let i=1;i<9;i++){
            const f=bound((1-splash)*2-i*.08,0,1);
            g.disc(736+(x-736)*f,248+(y-248)*f-55*sin(f*PI),10-i*.75,'#8febff',paper,2);
          }
        }
        g.btn('撤销一步',678,394,232,86,blue);
      },
      tap(x,y){
        if(inside(x,y,672,385,250,104)){
          if(history.length){last=history.pop();state^=cross(last);splash=1;g.sfx('click')}
          return;
        }
        const a=round((x-122)/143),b=round((y-126)/148);
        if(a<0||a>=4||b<0||b>=3)return;
        g.act?.('B07S','reach',.48);
        last=a+4*b;history.push(last);state^=cross(last);splash=1;g.sfx('dash');
        if(!state)g.win()
      }
    }
  }
},
42:{
  name:'史前铅球场',scene:'sunset',
  rule:'调整仰角和力度，跨过火山口，把铅球投进两处金色落点。',
  hint:'看白点预估落地位置。先调到 45° 和 5 档，第二轮再加三档力度。',
  create(g){
    const goal=[530,824];let roundId=0,angle=30,power=4,flight=null;
    const path=()=>{const a=angle*PI/180,v=200+power*42;
      return [v*v*sin(a*2)/410,v*v*sin(a)**2/820]};
    return {
      draw(t,dt){
        const [range,h]=path(),gx=goal[min(roundId,1)];
        // Release at the hand, keeping the selected launch angle and landing mark.
        const altitude=a=>252-4*h*a*(1-a)+66*a*a;
        label(g,'第 '+min(roundId+1,2)+' 轮  /  2',141,54,238,gold);
        g.box(0,338,960,202,'#5a3548',0);
        poly(g,[[274,338],[306,265],[360,265],[418,338]],'#904a41',ink);
        poly(g,[[292,294],[306,264],[360,264],[382,300],[347,285],[326,313],[319,285]],'#ff8538');
        for(let i=0;i<6;i++)g.disc(309+i*10,258-abs(sin(t*2+i))*20,6,gold);
        g.robot('B01S',75,248,180);
        g.box(gx-56,324,112,23,gold,10,paper,4);g.star(gx,281,27+4*sin(t*4),gold);
        let stop=1;
        // Stop at the near edge of the crater if a low arc hits the rim.
        for(let i=0;i<=60;i++){
          const a=i/60,u=116+a*range,v=altitude(a);
          if(u>=290&&u<=376&&v>=242){stop=a;break}
        }
        for(let i=0;i<=24;i++){
          const a=i/24*stop;
          g.disc(116+a*range,altitude(a),i===24?12:4,i===24?(stop<1?red:mint):paper);
        }
        let f=0;
        if(flight!==null){
          flight=min(stop,flight+dt*1.33);f=max(0,flight);
          if(f>=stop){
            flight=null;
            if(stop<1)bad(g,'碰到山了，调高角度');
            else if(abs(116+range-gx)<=56){
              if(++roundId===2)g.win();else ok(g,'命中！挑战更远的落点')
            }else bad(g,116+range>gx?'远了，降低力度':'太近了，增加力度');
          }
        }
        const x=116+range*f,y=altitude(f);
        g.equip?.('shot',x,y,f);
        g.box(0,378,960,162,navy,0);
        [angle+'°',power+' 档'].forEach((s,i)=>{
          const u=23+i*345;
          g.btn('−',u,405,81,93,blue);g.btn('＋',u+235,405,81,93,blue);
          g.text(i?'力度':'仰角',u+158,431,25,ice);g.text(s,u+158,476,32,gold);
        });
        g.btn('投  出',720,405,214,93,red)
      },
      tap(x,y){
        if(flight!==null||y<391||roundId>1)return;
        if(x>=710){g.act?.('B01S','throw',.65);flight=-.2;g.sfx('jump');return}
        g.act?.('B01S',x<345?'point':'brace',.47);
        if(x<345)angle=bound(angle+(x<181?-15:15),15,60);
        else power=bound(power+(x<526?-1:1),2,8);
        g.sfx('click')
      }
    }
  }
},
43:{
  name:'福引年糕坊',scene:'street',
  rule:'选一个步数，让小木槌顺时针转到金色年糕上。完成三轮。',
  hint:'每次可转 2、3、4 格。第一轮需要 5 格；差 1 格时绕一圈凑 9 格也可以。',
  create(g){
    const slots=[5,4,2];let pos=0,roundId=0,angle=0,move=0;
    const point=(step,r=178)=>[259+r*sin(step*PI/4),266-r*cos(step*PI/4)];
    return {
      draw(t,dt){
        if(move){
          angle=min(pos,angle+dt*8);
          if(angle===pos){
            move=0;
            if(pos%8===slots[roundId]){
              if(++roundId===3)g.win();else ok(g,'年糕打好了！')
            }
          }
        }
        g.disc(259,266,242,'#a85537',ink,6);g.disc(259,266,226,'#de955a',gold,4);
        for(let i=0;i<8;i++){
          const [x,y]=point(i),target=i===slots[roundId];
          g.disc(x,y,49,target?gold:'#863c38',paper,3);
          if(target){
            g.box(x-37,y-13,74,43,paper,20,'#cc8834',3);
            g.star(x,y-17,17,red);
            arc(g,x,y,54+sin(t*5)*4,0,tau,paper,4)
          }else g.text(String(i+1),x,y,29);
        }
        g.disc(259,266,94,'#5f2f36',gold,4);g.text('顺时针',259,249,28);
        g.text('↻',259,300,49,gold);
        const [x,y]=point(angle),[hx,hy]=point(angle,103),c=g.ctx;
        g.line(hx,hy,x,y,ink,20);g.line(hx,hy,x,y,ice,11);
        c.save();c.translate(x,y);c.rotate(angle*PI/4);
        g.box(-47,-24,94,48,'#ffb73b',11,ink,4);g.box(-23,-22,46,44,red,4);c.restore();
        g.box(538,33,384,472,navy,28,paper);
        g.text('福引大挑战',730,82,35,gold);pip(g,730,136,3,roundId);
        g.robot('B04',730,248,169,true);
        [2,3,4].forEach((v,j)=>g.btn('+'+v,563+115*j,368,104,94,blue));
      },
      tap(x,y){
        if(move||!inside(x,y,560,355,345,119))return;
        const step=2+Math.floor((x-560)/115);
        g.act?.('B04','swing',.53);pos+=step;move=1;g.sfx('dash')
      }
    }
  }
},
44:{
  name:'新春风筝王',scene:'sky',
  rule:'选拉线方向，让风筝飞进上方金环。每次先按方向移一格，再按风向漂移一格。',
  hint:'风会额外带你走一格。要原地升高，向风的反方向拉。无风时直接选择方向。',
  create(g){
    const gates=[2,4,3,2,0],wind=[1,1,0,-1,-1];
    let col=2,stage=0,from=2,to=2,flight=0;
    const cx=i=>182+i*149;
    return {
      draw(t,dt){
        const n=min(stage,4),w=wind[n];
        let x=cx(col),y=327;
        if(flight){
          flight=min(1,flight+dt*1.6);
          const f=min(1,flight*1.5);
          x=cx(from+(to-from)*min(1,f*2)+w*max(0,f*2-1));
          y-=f*188;
          if(flight===1){
            flight=0;
            if(to+w===gates[n]){
              col=to+w;
              if(++stage===5)g.win();else ok(g,'穿环！注意下一阵风');
            }else bad(g,'偏了，再把风算进去');
          }
        }
        for(let j=0;j<5;j++){
          const u=cx(j);
          g.line(u,83,u,383,'#d6f6ff94',3);
          g.disc(u,139,41,'#e7fbff50','#ffffff8f');
          if(j===gates[n]){
            g.disc(u,139,58,'#ffd84c4d',ink,15);arc(g,u,139,58,0,tau,gold,9);
            g.star(u,139,20,gold)
          }
        }
        label(g,w===0?'无风':'风向  '+(w>0?'→ 右':'← 左')+' 1 格',454,43,318,w?gold:mint);
        label(g,stage+' / 5',822,43,158);g.robot('B01',66,336,114);
        g.line(88,311,x,y,paper,3);
        for(let j=0;j<4;j++){
          const l=x+19*sin(t*6+j*.6),u=y+56+j*9;
          g.line(l,u,x+19*sin(t*6+(j+1)*.6),u+9,j%2?gold:red,6)
        }
        const c=g.ctx;c.save();c.translate(x,y);c.rotate(.1*sin(t*4));
        const p=[[0,-70],[61,-13],[0,69],[-61,-13]];
        poly(g,p,red,ink,5);
        poly(g,[p[0],p[1],[0,-13]],gold);poly(g,[p[3],[0,-13],p[2]],gold);
        g.line(0,-65,0,68,ink,3);g.line(-57,-13,58,-13,ink,3);
        g.star(0,-13,22,paper);c.restore();
        ['↖  左拉','↑  不拉','↗  右拉'].forEach((s,j)=>g.btn(s,119+j*248,422,226,86,blue));
      },
      tap(x,y){
        if(flight||stage===5||!inside(x,y,110,412,744,112))return;
        from=col;to=col+Math.floor((x-110)/248)-1;
        g.act?.('B01',to===from?'reach':'brace',.61);flight=.001;g.sfx('dash')
      }
    }
  }
},
45:{
  name:'发簪时光轮',scene:'sunset',
  rule:'点击下方按钮，每次让对应的两个表盘顺时针转一格。让三根发簪都指向顶部。',
  hint:'每圈只有六格。重开后，先点两次左边，再点一次中间，最后点两次右边。',
  create(g){
    const steps=[2,3,3],pairs=[[0,1],[1,2],[2,0]],centers=[185,480,775];
    let angles=[...steps],turn=0;
    return {
      draw(t,dt){
        label(g,'时光校准   •   '+turn+' 次',480,52,374,gold,29);
        centers.forEach((x,i)=>{
          const y=240;
          g.disc(x,y,136,navy,gold,5);arc(g,x,y,116,0,tau,'#b17e55',3);
          for(let j=0;j<6;j++){
            const a=j*tau/6,u=x+sin(a)*110,v=y-cos(a)*110;
            if(!j)g.star(u,v,20,gold);else g.disc(u,v,9,paper);
          }
          angles[i]=min(steps[i],angles[i]+dt*6);
          const a=angles[i]*tau/6,complete=!(steps[i]%6);
          const color=complete?mint:'#ff8ca4';
          const u=x+sin(a)*83,v=y-cos(a)*83;
          g.line(x-sin(a)*57,y+cos(a)*57,u,v,color,11);
          g.disc(x,y,27,paper,color,5);g.text(['春','夏','秋'][i],x,y,28,ink);
          for(let j=0;j<5;j++)g.disc(u+13*sin(tau*j/5),v+13*cos(tau*j/5),10,color);
          g.disc(u,v,9,gold);
          if(complete)arc(g,x,y,144+sin(t*4)*2,0,tau,mint,4);
        });
        ['春  ↻  夏','夏  ↻  秋','秋  ↻  春'].forEach((s,j)=>g.btn(s,63+j*295,413,245,86,purple))
      },
      tap(x,y){
        if(!inside(x,y,40,394,885,124))return;
        const pair=pairs[Math.floor((x-40)/295)];
        g.act?.(null,'swing',.54);pair.forEach(i=>steps[i]++);turn++;g.sfx('click');
        if(steps.every(s=>s%6===0)){angles=[...steps];g.win()}
      }
    }
  }
},
46:{
  name:'飞翔全垒打',scene:'stadium',
  rule:'盯住来球。球心进入金框时点击球，把三种球路全部打回去。',
  hint:'来球从右到左。先把手指移到金框的中心，球进框就点。漏接会重投。',
  create(g){
    const heights=[239,345,153],contact=.275;
    let ballX=864,ballY=239,roundId=0,base=0,hit=0,fromX,fromY,strike;
    return {
      draw(t,dt){
        const i=min(2,roundId),cy=heights[i];
        if(hit){
          const previous=hit;
          hit=min(1,hit+dt*1.65);
          if(previous<contact&&hit>=contact){hit=contact;g.sfx('hit')}
          const approach=min(1,hit/contact),out=max(0,hit-contact-.055);
          ballX=fromX+(strike-fromX)*approach+out*1000;
          ballY=fromY+(cy-fromY)*approach-out*795+out*out*380;
          if(hit===1){
            hit=0;base=t;
            g.act?.('B09','throw',.68);
            if(++roundId===3)g.win();else ok(g,'漂亮！下一球来了')
          }
        }else{
          const slide=((t-base)*(310+i*29))%1000;
          ballX=883-slide;ballY=cy+(261-cy)*bound((ballX-364)/519,0,1)+sin(slide/1000*tau)*(i?18:0);
        }
        label(g,'击中  '+roundId+' / 3',182,51,255,gold);
        g.box(0,415,960,130,'#c27547',0);
        g.line(0,510,960,430,paper,9);
        poly(g,[[262,443],[393,443],[393,472],[327,502],[262,472]],paper,ink,3);
        g.robot('B01',106,326,216);
        g.control?.('B01');
        const swing=hit?sin(PI*.5*min(1,hit/contact))**2*max(0,1-((max(0,hit-.34))/.48)**2):0;
        g.equip?.('bat',189+((strike||322)-199)*swing,177+(cy-177)*swing);
        g.robot('B09',864,300,244,true);
        g.robot('B03',633,90+10*sin(t*5),115);
        for(let j=0;j<3;j++){
          const y=heights[j];
          g.box(206,y-43,225,86,i===j?'#ffba2a70':'#1b41654f',13,i===j?gold:paper,i===j?7:2);
        }
        const armed=!hit&&abs(ballX-318)<114&&abs(ballY-cy)<45;
        g.overlay?.(()=>{
          if(hit>=contact&&hit<contact+.22){
            const a=(hit-contact)/.22,dist=34+33*a;
            for(let j=0;j<12;j++){
              const u=Math.cos(j*PI/6),v=sin(j*PI/6),outer=dist+(1-a)*(j%2?29:49);
              g.line(strike+u*dist,cy+v*dist,strike+u*outer,cy+v*outer,j%2?paper:gold,6*(1-a));
            }
          }
          if(armed)pulse(g,ballX,ballY,t,mint);
          g.disc(ballX,ballY,30,'#fffcf5',ink,4);
          for(const j of [-1,1])arc(g,ballX+j*36,ballY,23,j===1?PI-.97:-.97,j===1?PI+.97:.97,red,4);
        });
        label(g,hit?(hit<contact?'挥棒！':'全垒打！'):armed?'击球！':['直球','低球','高球'][i],672,467,222,armed?mint:gold)
      },
      tap(x,y){
        if(hit||roundId>2)return;
        const cy=heights[roundId];
        if(abs(ballX-318)>114||abs(ballY-cy)>45)return bad(g,ballX>432?'早了，等球心入框':'漏接了，等下一球');
        if(!inside(x,y,180,cy-81,279,162))return bad(g,'点亮着的那个框');
        g.act?.('B01','swing',.52);g.act?.('B03','jump',.62);
        fromX=ballX;fromY=ballY;strike=bound(ballX-15,246,332);hit=.001
      }
    }
  }
},
47:{
  name:'机器人抢答赛',scene:'school',
  rule:'读题后点选对应的机器人。答对五道题，赢得机智问答赛。',
  hint:'观察机器人的原型和职责。答错后能排除一个选项，已拿到的分数不会扣。',
  create(g){
    const rounds=[
      ['谁负责主持和平星比赛？',['B05','REF','B08'],1],
      ['谁的伙伴是吉祥寺藏之助？',['B02','B01','B06'],0],
      ['谁可以缩成一颗圆球？',['B09','B10','B06'],2],
      ['谁能和卡布达一起飞向天空？',['SUP','B03','B05'],1],
      ['谁曾在洞穴里沉睡，特别在意牙齿？',['B09','B04','B07'],0]
    ];
    const names={B01:'卡布达',B02:'金龟次郎',B03:'飞翔机器人',B04:'蝎子莱莱',B05:'蜘蛛侦探',B06:'丸子龙',B07:'呱呱蛙',B08:'蟑螂恶霸',B09:'鲨鱼辣椒',B10:'田德莉娜',REF:'蜻蜓队长',SUP:'车轮滚滚'};
    let roundId=0,excluded=new Set(),correct=null;
    return {
      draw(t){
        const [q,candidates]=rounds[min(roundId,4)];
        g.box(52,21,856,154,'#155453',19,'#ce9d62',8);
        pip(g,480,61,5,roundId);g.text(q,480,119,33,paper);
        if(correct)g.robot(correct,115,90,97);
        candidates.forEach((id,i)=>{
          const x=58+291*i,off=excluded.has(i);
          g.box(x,213,262,290,off?'#665863':navy,24,off?red:paper,5);
          g.disc(x+131,326,92,off?'#463741':'#25558b',off?red:ice,3);
          g.robot(id,x+131,326,181,i===2);
          g.text(off?'已排除':names[id],x+131,458,31,off?ice:gold);
          if(off)g.overlay?.(()=>{g.line(x+67,260,x+195,392,red,10);g.line(x+195,260,x+67,392,red,10)});
        })
      },
      tap(x,y){
        if(!inside(x,y,40,195,873,323)||roundId===5)return;
        const i=Math.floor((x-40)/291);
        const id=rounds[roundId][1][i];
        if(rounds[roundId][2]!==i){g.act?.(id,'hit',.55);excluded.add(i);return bad(g,'排除这个选项，再想想')}
        correct=id;g.act?.(id,'wave',.91);
        excluded.clear();
        if(++roundId>=rounds.length)g.win();else ok(g,'回答正确！')
      }
    }
  }
},
48:{
  name:'围住红鬼',scene:'street',
  rule:'点空地撒豆，挡住红鬼。每撒一次它走一步，堵住右侧两个出口。',
  hint:'优先封住两扇门正左侧、正上方和正下方的空格。出口不能撒豆，红鬼若逃跑会从头再来。',
  create(g){
    const start=[8,14,20],blocked=new Set(start),doors=[5,29];
    const cx=i=>98+(i%6)*103,cy=i=>72+Math.floor(i/6)*99;
    let demon=12,from=12,motion=0;
    function next(){
      const q=[[demon,-1]],seen=new Set([demon]);
      for(let k=0;k<q.length;k++){
        const [i,first]=q[k];
        if(doors.includes(i))return first;
        for(const j of [i+1,i-6,i+6,i-1]){
          if(j<0||j>=30||abs(i%6-j%6)>1||seen.has(j)||blocked.has(j))continue;
          q.push([j,first<0?j:first]);seen.add(j)
        }
      }
      return -1
    }
    function oni(x,y){
      for(let s of [-1,1]){
        poly(g,[[x+s*11,y-24],[x+s*33,y-41],[x+s*31,y-10]],gold,ink);
      }
      g.disc(x,y,35,red,ink);
      for(let s of [-1,1]){
        g.disc(x+13*s,y-4,8,paper);g.disc(x+14*s,y-4,4,ink);
        g.line(x+4*s,y-10,x+21*s,y-18,ink,5)
      }
      g.line(x-14,y+14,x+14,y+14,ink,5)
    }
    return {
      draw(t,dt){
        motion=max(0,motion-dt*4.5);
        g.box(41,17,625,507,navy,27,paper,4);
        for(let i=0;i<30;i++){
          const x=cx(i),y=cy(i),door=doors.includes(i);
          g.box(x-46,y-44,92,88,door?green:'#f8dfac',14,door?mint:'#af7f47',3);
          if(door)g.text('出口',x,y,25,mint);
          if(blocked.has(i)){
            g.box(x-40,y-39,80,78,'#805436',12);
            for(let j=0;j<3;j++)g.disc(x+20*sin(j*tau/3),y-19*cos(j*tau/3),14,gold,'#f6b139',3)
          }
        }
        oni(cx(demon)+(cx(from)-cx(demon))*motion,cy(demon)+(cy(from)-cy(demon))*motion+sin(t*5)*4);
        g.robot('AP717',812,227,225,true);
        label(g,'撒豆围堵',812,379,229,mint);
        label(g,'右侧有两扇门',812,453,239,gold)
      },
      tap(x,y){
        const a=round((x-98)/103),b=round((y-72)/99);
        if(a<0||a>5||b<0||b>4)return;
        const i=6*b+a;
        if(blocked.has(i)||i===demon||doors.includes(i))return g.note('点空地撒豆',false);
        g.act?.('AP717','throw',.51);blocked.add(i);g.sfx('click');
        const j=next();
        if(j===-1)return g.win();
        if(doors.includes(j)){
          demon=12;motion=0;blocked.clear();start.forEach(k=>blocked.add(k));
          return bad(g,'红鬼跑了，先封出口')
        }
        from=demon;demon=j;motion=1
      }
    }
  }
},
49:{
  name:'东大鬼脸课',scene:'school',
  rule:'记住黑板上的鬼脸，点「我记住了」。轮换眼睛、鼻子和嘴巴，模仿两次。',
  hint:'调整时可以再看一眼。每个部位有三种样式，点三次会回到原来的表情。',
  create(g){
    const faces=[[1,2,1],[2,1,2]];
    let n=0,study=true,parts=[0,0,0];
    function face(x,y,[eyes,nose,mouth]){
      g.disc(x,y,147,'#ffc338',ink,7);g.disc(x,y-9,140,'#ffdf6c');
      for(const s of [-1,1]){
        const u=x+54*s,v=y-53;
        g.disc(x+94*s,y+19,21,'#ff9974');
        if(eyes===0){g.disc(u,v,27,paper);g.disc(u,v,15,ink);g.disc(u+4,v-4,6,paper)}
        if(eyes===1){g.line(u+24*s,v-18,u-17*s,v,ink,9);g.line(u-17*s,v,u+24*s,v+18,ink,9)}
        if(eyes===2){g.disc(u,v,32,paper);g.disc(u-15*s,v+4,19,ink);g.disc(u-13*s,v-2,6,paper)}
      }
      if(!nose)g.disc(x,y,18,'#df8427');
      if(nose===1){g.disc(x,y,25,red);g.disc(x-7,y-8,8,paper)}
      if(nose===2){g.box(x-32,y-17,64,34,'#ff9581',14,ink,4);for(const s of [-1,1])g.disc(x+s*12,y,6,ink)}
      if(mouth===0)g.line(x-42,y+63,x+42,y+63,ink,9);
      if(mouth===1){arc(g,x,y+25,59,.29,PI-.29,ink,10);g.box(x-19,y+82,38,35,'#fa6063',16,ink,4)}
      if(mouth===2){g.disc(x,y+73,32,ink);g.disc(x,y+86,13,'#f15f75')}
    }
    return {
      draw(t){
        g.box(31,22,896,496,'#165350',24,'#bd8450',9);
        face(274,268,study?faces[min(1,n)]:parts);
        g.text((study?'记住表情':'照着模仿')+'   '+min(2,n+1)+' / 2',706,88,34,gold);
        if(study){
          g.robot('B01',705,248,207,true);
          g.btn('我记住了',535,382,342,88,blue)
        }else{
          g.robot('B01',124,426,132);
          ['眼 睛','鼻 子','嘴 巴'].forEach((s,i)=>g.btn('换'+s,537,147+83*i,337,70,blue));
          g.btn('再看一眼',494,413,185,72,purple);g.btn('交卷',699,413,177,72,red)
        }
      },
      tap(x,y){
        if(n>=2)return;
        if(study){if(inside(x,y,526,365,371,117)){g.act?.('B01','nod',.54);study=false;g.sfx('click')}return}
        if(inside(x,y,518,140,373,249)){
          const i=Math.floor((y-140)/83);g.act?.('B01',['nod','point','clap'][i],.61);
          parts[i]=(parts[i]+1)%3;g.sfx('jump');return
        }
        if(!inside(x,y,482,398,417,100))return;
        if(x<689){study=true;g.sfx('click');return}
        const mismatch=parts.findIndex((p,i)=>p!==faces[n][i]);
        if(mismatch>=0)return bad(g,['眼睛还不一样','再换换鼻子','嘴巴还不对'][mismatch]);
        g.act?.('B01','dance',.95);
        if(++n===2)g.win();else{parts=[0,0,0];study=true;ok(g,'逗笑啦！换个表情')}
      }
    }
  }
},
50:{
  name:'心意巧克力',scene:'workshop',
  rule:'先选右侧巧克力，再点盒子放下带星的一格。拼满礼盒。点已放的块可取出。',
  hint:'试把红色放左上、薄荷色放右上、紫色放左下。黄色的星在它自己最上面。',
  create(g){
    const tiles=[
      {color:red,shape:[0,1,2,5],name:'草莓'},
      {color:'#0e9c88',shape:[0,1,6,11],name:'薄荷'},
      {color:'#cd7838',shape:[0,1,2,6],name:'焦糖'},
      {color:purple,shape:[0,1,5,6],name:'莓果'},
      {color:'#edac27',shape:[0,5,4,6],name:'蜂蜜'}
    ];
    const positions=[-1,-1,-1,-1,-1],tray=[[660,112],[836,112],[660,277],[836,277],[660,445]];
    let selected=0;
    function tile(i,x,y,size){
      const {color,shape}=tiles[i];
      shape.forEach(offset=>{
        const dx=offset===4?-1:offset%5,dy=offset===4?1:Math.floor(offset/5);
        const u=x+dx*size,v=y+dy*size;
        g.box(u-size*.465,v-size*.465,size*.93,size*.93,color,size*.14,ink,2);
        g.box(u-size*.34,v-size*.34,size*.68,size*.68,'#ffffff15',size*.12,'#ffffff66',2);
        if(offset===0)g.star(u,v,size*.3,paper);
      })
    }
    return {
      draw(){
        label(g,'礼盒   '+positions.filter(p=>p>=0).length+' / 5',288,53,321,gold);
        g.box(27,96,527,418,'#713c32',26,paper,6);
        for(let i=0;i<20;i++)g.box(43+i%5*100,109+Math.floor(i/5)*98,95,93,'#442638',10,'#ae765e',3);
        positions.forEach((j,i)=>{if(j>=0)tile(i,90+j%5*100,155+Math.floor(j/5)*98,99)});
        tray.forEach(([x,y],i)=>{
          const done=positions[i]>=0;
          g.box(x-76,y-74,152,149,done?'#315961':navy,22,selected===i?gold:ice,selected===i?7:2);
          g.text(tiles[i].name,x,y+48,24,selected===i?gold:paper);
          if(done)g.text('✓',x,y-15,59,mint);
          else tile(i,x+[-34,-16,-34,-16,0][i],y+[-31,-46,-31,-31,-31][i],34);
        });
        g.robot('B10',833,445,141,true)
      },
      tap(x,y){
        if(x>561){
          const k=tray.findIndex(([u,v])=>inside(x,y,u-80,v-80,160,160));
          if(k>=0&&positions[k]===-1){g.act?.('B10','reach',.49);selected=k;g.sfx('click')}
          return
        }
        const a=round((x-90)/100),b=round((y-155)/98);
        if(a<0||a>4||b<0||b>3)return;
        const j=5*b+a;
        const owner=n=>positions.findIndex((p,i)=>p>=0&&tiles[i].shape.includes(n-p));
        const held=owner(j);
        if(held>=0){positions[held]=-1;selected=held;g.sfx('click');return}
        if(selected<0)return g.note('先选右边的巧克力',false);
        if(tiles[selected].shape.some(d=>j+d>19||a+(d===4?-1:d%5)>4||a+(d===4?-1:d%5)<0||owner(j+d)>=0))
          return bad(g,'放不下，换个位置试试');
        g.act?.('B10','bend',.51);positions[selected]=j;selected=-1;ok(g);
        if(positions.every(p=>p>=0))g.win()
      }
    }
  }
},
51:{
  name:'冰舞星轨',scene:'snow',
  rule:'点相邻星点沿虚线滑行，每条线只能滑一次。依次描完两幅冰舞图案。',
  hint:'先绕完两旁的环路，再走通向终点的边。走进死胡同时，点右侧「退一步」。',
  create(g){
    const layouts=[
      {pts:[[110,254],[333,86],[550,254],[335,440],[686,425]],route:[0,1,2,3,0,2,4]},
      {pts:[[86,269],[235,90],[373,263],[238,435],[527,92],[666,269],[526,435],[671,84]],route:[0,1,2,3,0,2,4,5,6,2,5,7]}
    ];
    let n=0,path=[0],edges=[],pts=[],glide=0;
    function reset(){
      path=[0];glide=0;pts=layouts[n].pts;
      const r=layouts[n].route;
      edges=r.slice(1).map((v,i)=>[r[i],v]);
    }
    reset();
    const used=(a,b)=>path.some((v,i)=>i>0&&((v===a&&path[i-1]===b)||(v===b&&path[i-1]===a)));
    const available=j=>edges.some(([a,b])=>(a===path.at(-1)&&b===j||b===path.at(-1)&&a===j)&&!used(a,b));
    return {
      draw(t,dt){
        glide=max(0,glide-dt*4.5);
        g.box(21,28,704,484,'#bbecffde',59,paper,7);
        const c=g.ctx;
        for(const [a,b] of edges){
          const [x,y]=pts[a],[u,v]=pts[b],traced=used(a,b);
          c.save();if(!traced)c.setLineDash([12,12]);
          g.line(x,y,u,v,traced?'#29afac':'#28529c',traced?12:7);
          if(traced)g.line(x,y,u,v,paper,3);c.restore()
        }
        pts.forEach(([x,y],i)=>{
          g.disc(x,y,31,available(i)?'#1965a1':'#68779f',paper,4);
          g.star(x,y,23,available(i)?gold:ice);
          if(available(i))pulse(g,x,y,t,blue)
        });
        const [x,y]=pts[path.at(-1)],[u,v]=pts[path.at(-2)??0];
        const skater=n?'B09S':'B01',a=glide*glide;
        g.control?.(skater);
        g.robot(skater,x+(u-x)*a,y+(v-y)*a-17,106,x<u,glide?'skate':'idle');
        g.box(745,31,195,477,navy,25,paper,4);
        g.text('冰舞 '+(n+1)+'/2',842,81,28,gold);
        g.robot('REF',842,211,167,true);g.text('轨迹',842,320,24,ice);
        g.text((path.length-1)+' / '+edges.length,842,361,33);
        g.btn('退一步',763,405,159,78,blue);
      },
      tap(x,y){
        if(inside(x,y,743,390,188,108)){
          if(path.length>1){glide=0;path.pop();g.sfx('click')}
          return
        }
        const i=pick(x,y,pts,65);
        if(i<0||n>=2)return;
        if(!available(i))return g.note('沿虚线点闪烁的金星',false);
        g.act?.(n?'B09S':'B01','skate',.49);g.act?.('REF','point',.55);
        path.push(i);glide=1;g.sfx('song'+(path.length%5));
        if(path.length===edges.length+1){
          if(n===1)return g.win();
          n++;reset();ok(g,'第一曲完成，再跳一曲！')
        }else if(!pts.some((_,j)=>available(j)))g.note('还有虚线，退一步再试',false)
      }
    }
  }
}
};

// The host freezes the canvas on victory. Give the last tap its completed
// board (the full gift box, the last edge of the ice figure, etc.) first.
for(const id of [36,37,38,39,41,45,47,48,49,50,51]){
  const create=games[id].create;
  games[id].create=g=>{
    let finished=false;
    const board=create(Object.assign(Object.create(g),{win(){finished=true}}));
    return {
      tap(x,y){if(!finished)board.tap(x,y)},
      draw(t,dt){
        board.draw(t,finished?.4:dt);
        if(finished)g.win()
      }
    }
  }
}
export default games;

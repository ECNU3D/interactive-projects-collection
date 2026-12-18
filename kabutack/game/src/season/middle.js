// Episodes 18–34. All motion is driven by the campaign clock and pauses with it.
const navy='#132b4c', ink='#092341', white='#fffdf2', gold='#ffd44d', coral='#ff7265', mint='#66f2cd', sky='#60ccff';
const colors=['#147bb6','#d14643','#118775','#7149bf','#b25a16','#57498b'];
const near=(x,y,a,b,r)=>Math.hypot(x-a,y-b)<=r;
const inside=(x,y,a,b,w,h)=>x>=a&&x<=a+w&&y>=b&&y<=b+h;
const clamp=(a,b=0,c=1)=>Math.max(b,Math.min(c,a));
const mix=(a,b,t)=>a+(b-a)*t;
function arc(g,x,y,r,a,b,c,w=5){
  const p=g.ctx;p.beginPath();p.arc(x,y,r,a,b);p.lineWidth=w;p.strokeStyle=c;p.stroke();
}
function shape(g,pts,fill,stroke,width=3){
  const c=g.ctx;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
  c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function badge(g,label,x=480,y=46,w=360,color=gold){
  g.box(x-w/2,y-27,w,54,navy,25,'#e5f5ff',3);g.text(label,x,y,27,color);
}
function meter(g,x,y,w,value,max,c,h=24){
  g.box(x,y,w,h,ink,h/2,white,3);
  if(value>0)g.box(x+5,y+5,(w-10)*clamp(value/max),h-10,c,(h-10)/2);
}
function bot(g,id,x,y,h,t=0,flip=false,motion){
  const c=g.ctx;c.beginPath();c.ellipse(x,y+h*.46,h*.33,h*.067,0,0,Math.PI*2);c.fillStyle='#061b3644';c.fill();
  g.robot(id,x,y,h,flip,motion);
}
function dotted(g,x1,y1,x2,y2,n,c,r=4){
  for(let i=1;i<n;i++)g.disc(mix(x1,x2,i/n),mix(y1,y2,i/n),r,c);
}
function mark(g,x,y,label,c=gold,r=27){
  g.disc(x,y,r,c,white);g.text(String(label),x,y,Math.min(32,r),ink);
}
const middle={
  18:{
    name:'预言的下一页',scene:'night',
    rule:'从太阳起，按相同图案首尾相接。把六张预言都用上，最后接到星星。',
    hint:'先走太阳到雨云，再由雨云经过水滴回到太阳。点书签可以退回一步。',
    create(g){
      const cards=[[0,3],[2,0],[4,5],[3,4],[0,1],[1,2]],order=[];
      function glyph(k,x,y){
        g.disc(x,y,28,['#ffeb95','#cee6f7','#b0e8ff','#ead3ff','#c5f7c6','#f6d2c7'][k],navy);
        if(k===0){
          for(let i=0;i<8;i++){const a=i*Math.PI/4;g.line(x+14*Math.cos(a),y+14*Math.sin(a),x+20*Math.cos(a),y+20*Math.sin(a),'#e57420',4)}
          g.disc(x,y,10,'#f79913');
        }else if(k===1){
          for(const [u,v,r] of [[-10,4,9],[0,-3,12],[11,4,9]])g.disc(x+u,y+v,r,'#4377af');
        }else if(k===2){
          g.disc(x,y+6,12,'#1466b2');shape(g,[[x,y-18],[x-11,y+2],[x+11,y+2]],'#1466b2');
        }else if(k===3){g.disc(x-2,y+2,16,'#6746a2');g.disc(x+6,y-4,14,'#ead3ff')}
        else if(k===4)shape(g,[[x,y-19],[x+15,y],[x,y+19],[x-15,y]],'#1d8762');
        else g.star(x,y,21,'#fc8d1d');
      }
      function end(){return order.length?cards[order[order.length-1]][1]:0}
      return {
        draw(t){
          for(let i=0;i<2;i++)g.box(26+i*447,84,461,175,'#fff1be',22,'#b37032',6);
          g.line(480,92,480,246,'#ddac73',6);
          badge(g,'预言残页    '+order.length+' / 6',480,43,300);
          g.btn('退一页',763,10,154,63,'#584873');
          for(let i=0;i<7;i++){
            const x=84+i*132;
            if(i<6)g.text('➜',x+66,171,32,i<order.length?'#bd6927':'#caae7e');
            if(i<=order.length){
              if(i===order.length)g.disc(x,171,37+2*Math.sin(t*4),gold,'#f78b1b');
              glyph(i?cards[order[i-1]][1]:0,x,171);
            }else if(i===6){glyph(5,x,171);g.text('终点',x,222,22,ink)}
            else{g.disc(x,171,24,'#f5df9e');g.text('?',x,171,31,'#966436')}
          }
          cards.forEach(([a,b],i)=>{
            const x=72+i%3*280,y=286+Math.floor(i/3)*122,used=order.includes(i);
            g.box(x,y,250,99,used?'#14203ba6':'#ffe9af',15,used?'#546486':white,4);
            if(used){g.text('第 '+(order.indexOf(i)+1)+' 页',x+125,y+50,28,'#cde1ff');return}
            glyph(a,x+53,y+50);g.text('→',x+125,y+50,42,ink);glyph(b,x+196,y+50);
          });
        },
        tap(x,y){
          if(inside(x,y,755,0,180,80)){if(order.length){order.pop();g.sfx('click')}return}
          const i=cards.findIndex((_,j)=>inside(x,y,72+j%3*280,286+Math.floor(j/3)*122,250,99));
          if(i<0||order.includes(i))return;
          if(cards[i][0]!==end()){g.note('左边的图案要接上前一页',false);return}
          g.act?.(null,'reach',.52);order.push(i);g.sfx('lamp');
          if(order.length===6)g.win();
          else if(!cards.some(([v],j)=>v===end()&&!order.includes(j)))g.note('走到死路，试试退一页',false);
        }
      };
    }
  },
  19:{
    name:'舞台追光步',scene:'arcade',
    rule:'点亮起的舞台键开始。音符落进白框时按对应键，完成八个舞步。',
    hint:'看落下的音符，贴近白框就能按。错过会重新落下，已完成的舞步保留。',
    create(g){
      const notes=[0,2,1,1,0,1,2,0],symbol=['◀','◆','▶'],lights=[sky,coral,mint];
      let count=0,age=0,started=false,effect=0;
      return {
        draw(t,dt){
          if(started){
            age+=dt;
            if(age>1.65){age=.12;g.note('跟上节拍，再来这一步',false)}
          }
          effect=Math.max(0,effect-dt);
          g.box(239,0,482,540,'#0c1139c9',12);
          for(let k=0;k<3;k++){
            const x=330+k*150;
            g.box(x-63,45,126,480,lights[k]+'21',22);
            for(let j=0;j<5;j++)g.box(x-51,65+(j*80+t*65)%395,102,4,lights[k]+'55',2);
            g.box(x-63,389,126,120,lights[k]+'45',24,white,5);
            g.text(symbol[k],x,452,46,white);
          }
          const pos=started?clamp(age/1.11)*340+108:448,k=notes[count]??0;
          const x=330+k*150;
          g.disc(x,pos,48,lights[k],white,5);g.text(symbol[k],x,pos,42,ink);
          if(!started)badge(g,'点亮起的舞台键',480,240,279);
          for(let i=0;i<2;i++){
            const px=i?830:130;
            shape(g,[[px,0],[px-140,487],[px+140,487]],i?'#ff87bd3a':'#6edaff33');
            bot(g,i?'B04':'B10',px+Math.sin(t*4)*14,301-30*effect,208,t,!!i,started?'dance':'idle');
            for(let h=0;h<4;h++)g.star(px-70+h*46,438,17,i*4+h<count?gold:'#3d4f80');
          }
          badge(g,'舞步   '+count+' / 8',480,41,246);
        },
        tap(x,y){
          if(x<245||x>714||y<350)return;
          if(Math.abs(x-330-notes[count]*150)>74||started&&age<.84){g.note('等音符落到同列白框',false);return}
          for(const id of ['B04','B10'])g.act?.(id,notes[count]===1?'jump':'dance',.93);
          started=true;count++;age=0;effect=.5;g.sfx('lamp');
          if(count===8)g.win();
        }
      };
    }
  },
  20:{
    name:'并肩破板',scene:'stadium',
    rule:'两位伙伴各选一张力卡，合计等于木板数字就能击破。每张只能用一次。',
    hint:'先用 2 和 7，然后 5 和 6，最后留给 7 和 3。选错可重选。',
    create(g){
      const hands=[[5,7,2],[3,7,6]],targets=[9,11,10],used=[[],[]];
      let choice=[-1,-1],n=0,flash=0;
      return {
        draw(t,dt){
          flash=Math.max(0,flash-dt);
          badge(g,'默契合击   '+n+' / 3');
          for(let j=0;j<2;j++){
            const x=j?783:177;
            bot(g,j?'B05':'B01',x+(j?-1:1)*Math.sin(flash/.55*Math.PI)*91,206,226,t,!!j);
            badge(g,j?'蜘蛛侦探':'卡布达',x,340,218,white);
            hands[j].forEach((v,i)=>{
              const a=53+j*532+i*113,b=399,sel=choice[j]===i;
              g.box(a,b,97,108,used[j].includes(i)?'#213654a3':sel?gold:colors[j],16,white,4);
              g.text(used[j].includes(i)?'✓':v+'',a+49,b+53,44,sel?ink:white);
            });
          }
          g.text('+',480,451,60,gold);
          for(let i=2;i>=n;i--){
            const h=134-(i-n)*17;
            g.box(344,h,272,123,'#c97c38',13,'#613820',5);
            for(let j=0;j<4;j++)g.line(358,h+18+j*29,600,h+22+j*29,'#ebac60',6);
          }
          mark(g,480,196,targets[n]??'✓',gold,51);
          badge(g,choice.map((a,i)=>a<0?'?':hands[i][a]).join('  +  ')+'  =  '+(targets[n]??'✓'),480,303,249);
          if(flash)for(let i=0;i<8;i++)g.star(480+Math.sin(i*2)*(1-flash)*171,183+Math.cos(i*2)*(1-flash)*114,28*flash,gold);
        },
        tap(x,y){
          const j=x>480?1:0,i=Math.floor((x-53-532*j)/113);
          if(i<0||i>2||y<382||used[j].includes(i))return;
          g.act?.(j?'B05':'B01','brace',.58);
          choice[j]=i;g.sfx('click');if(choice.includes(-1))return;
          if(hands[0][choice[0]]+hands[1][choice[1]]===targets[n]){
            for(const id of ['B01','B05'])g.act?.(id,'punch',.55);
            used.forEach((a,k)=>a.push(choice[k]));n++;flash=.55;g.sfx('hit');
            if(n===3)g.win();else g.note('默契合击！');
          }else g.note('合力没对上，再配一次',false);
          choice=[-1,-1];
        }
      };
    }
  },
  21:{
    name:'雨中蜗牛跑',scene:'forest',
    rule:'点相邻荷叶带蜗牛爬到爱心。经过所有花朵，踩过的叶子会下沉。',
    hint:'向上到第二排紫花，再从顶排绕向中间黄花，走底排去找红花。',
    create(g){
      const route=[10],flowers=[5,7,9],holes=[6,8];
      const px=i=>132+i%5*174,py=i=>135+Math.floor(i/5)*148;
      function next(j){
        const q=route[route.length-1];
        return !holes.includes(j)&&!route.includes(j)&&
          Math.abs(q%5-j%5)+Math.abs(Math.floor(q/5)-Math.floor(j/5))===1;
      }
      function blossom(x,y,color){
        for(let i=0;i<6;i++)g.disc(x+Math.cos(i*1.047)*15,y+Math.sin(i*1.047)*15,13,color);
        g.disc(x,y,11,gold);
      }
      return {
        draw(t){
          g.box(0,77,960,463,'#14698be3',0);
          for(let i=0;i<32;i++){
            const x=(i*93+t*63)%960,y=94+(i*41+t*231)%422;
            g.line(x+6,y-16,x,y,'#cdeeff66',3);
          }
          const last=route[route.length-1];
          for(let i=0;i<15;i++){
            const x=px(i),y=py(i)+Math.sin(t*3+i)*4;
            if(holes.includes(i)||route.includes(i)&&i!==last){
              g.line(x-37,y,x+37,y,'#8ee8ff66',6);
              g.line(x-17,y+15,x+17,y+15,'#8ee8ff44',4);continue;
            }
            g.disc(x,y+7,58,'#125548');
            g.disc(x,y,58,next(i)?'#7edc64':'#45aa75',next(i)?gold:mint,4);
            shape(g,[[x+12,y+2],[x+57,y-18],[x+56,y+12]],'#247463');
            if(i===last){
              g.box(x-40,y+11,80,24,'#ffe3a1',12,ink);
              g.disc(x-8,y-4,29,'#f38642',ink);
              arc(g,x-8,y-4,14,0,5,gold,7);
              for(const a of [23,39]){g.line(x+30,y+11,x+a,y-26,white,5);g.disc(x+a,y-26,6,ink,white)}
            }else if(flowers.includes(i))blossom(x,y,['#edbeff',gold,coral][flowers.indexOf(i)]);
            else if(i===4)g.text('♥',x,y,58,'#ef4c5e');
          }
          badge(g,'花朵   '+flowers.filter(i=>route.includes(i)).length+' / 3',210,39,250);
          g.btn('退一步',722,6,174,62,'#156378');
        },
        tap(x,y){
          if(x>714&&y<76){if(route.length>1)route.pop();g.sfx('click');return}
          for(let j=0;j<15;j++)if(near(x,y,px(j),py(j),72)){
            if(!next(j)){g.note('只能去金边的相邻荷叶',false);return}
            if(j===4&&!flowers.every(i=>route.includes(i))){g.note('还有花没收齐',false);return}
            g.act?.(null,flowers.includes(j)?'cheer':'jump',.55);
            route.push(j);g.sfx('jump');if(j===4)g.win();
            else if(!Array.from({length:15},(_,i)=>i).some(next))g.note('没路啦，试试退一步',false);
            return;
          }
        }
      };
    }
  },
  22:{
    name:'沙滩救援球',scene:'beach',
    rule:'先点左场金环接球，再点右场空位扣球。避开拦网，赢下三分。',
    hint:'金环是球的落点，先让队员到位。看对手守在哪个区域，选另一个区域。',
    create(g){
      const land=[1,0,2],guard=[1,0,1],left=i=>105+i*138,right=i=>625+i*222;
      let round=0,phase=0,hand=-1,target=0,age=0;
      let playerX=245,setY=224;
      function ball(x,y,t){
        g.disc(x,y,31,white,ink);
        for(let i=0;i<3;i++){
          const a=t*3+i*2.094;
          arc(g,x,y,23,a,a+1.57,i===1?'#3264b4':'#ff9c20',12);
        }
      }
      return {
        draw(t,dt){
          age+=dt;
          if(phase===2&&age>.62){
            if(target===guard[round]){g.note('拦网！瞄准另一块空地',false);phase=1;age=0}
            else{round++;if(round===3){g.win();phase=3}else{phase=0;age=0;hand=-1;g.note('落地得分！')}}
          }
          g.box(23,310,914,179,'#f4bb66',9,white,6);
          g.line(480,184,480,468,navy,14);
          g.line(479,181,479,329,'#f1faff',6);
          g.line(452,184,508,184,white,12);
          for(let i=0;i<3;i++){
            const x=left(i);
            g.disc(x,400,57,'#fff3bd70',phase===0&&i===land[round]?gold:white,6);
            if(phase===0&&i===land[round]){g.disc(x,400,40+4*Math.sin(t*6),'#ffd54a99',navy,3);g.text('接',x,400,35,navy)}
          }
          for(let j=0;j<2;j++){
            const x=right(j),guarded=j===guard[round];
            g.box(x-85,355,170,93,guarded?'#e5814e':'#66dcc4',19,white);
            if(guarded)bot(g,'B04',x,326,172,t,true,'brace');
            else if(phase===1)g.text('扣球',x,401,32,navy);
          }
          const strike=left(land[round]??1);
          const dest=hand===-1?245:left(hand);
          playerX=mix(playerX,dest,clamp(dt*18));
          const leap=phase===2?Math.sin(Math.PI*clamp(age/.44)):0;
          bot(g,'B02',playerX,hand===-1?237:315-75*leap,154,t,false,Math.abs(playerX-dest)>5?'run':'idle');
          g.overlay?.(()=>{
            if(phase===0){
              const a=clamp(age/1.15);
              ball(mix(847,strike,a),mix(195,303,a)-134*Math.sin(Math.PI*a)+Math.sin(t*5)*6,t);
            }else if(phase===1)ball(strike,174+Math.cos(age*3)*50,t);
            else if(phase===2){
              const a=clamp((age-.14)/.48),contact=clamp(age/.14);
              ball(mix(strike+41*contact,right(target),a),mix(mix(setY,224,contact),351,a)-147*Math.sin(Math.PI*a),t);
            }
          });
          badge(g,'标本箱救援    '+Math.min(round,3)+' / 3',185,47,318);
          badge(g,phase===0?'第一拍   接球':'第二拍   扣球',764,47,301,white);
        },
        tap(x,y){
          if(phase===0&&x<458&&y>313){
            hand=clamp(Math.round((x-105)/138),0,2);
            if(hand===land[round]){g.act?.('B02','reach',.54);phase=1;age=0;g.sfx('jump')}
            else g.note('金环才是落点！',false);
          }else if(phase===1&&x>490&&y>271){
            g.act?.('B02','swing',.53);g.act?.('B04','jump',.61);
            setY=174+Math.cos(age*3)*50;
            target=x<736?0:1;phase=2;age=0;g.sfx('hit');
          }
        }
      };
    }
  },
  23:{
    name:'水球救火网',scene:'stadium',
    rule:'点球场调整虚线，再点发球扑灭三处火苗。水球碰边会反弹。',
    hint:'看虚线终点。中间火苗前有挡板，点右边线的下半段，让球借右墙绕过去。',
    create(g){
      const fires=[202,701,449],sx=480,sy=441;
      let aim=315,index=0,elapsed=-1;
      const fold=x=>816-Math.abs(((x-144)%1344+1344)%1344-672);
      const path=f=>[fold(mix(sx,aim,f)),mix(sy,115,f)];
      const blocked=()=>index===2&&Math.abs(path(.5)[0]-465)<126;
      return {
        draw(t,dt){
          g.box(141,71,678,409,'#18867c',8,white,7);
          for(const y of [167,277,392])g.line(148,y,810,y,'#b1ffec',4);
          g.line(480,74,480,475,'#b1ffec',4);
          if(index===2)g.box(356,263,216,29,'#893c36',8,'#ffceb3',4);
          const x=fires[index];
          if(x){
            g.disc(x,114,51,'#ff7042b0',white,4);
            for(let j=-1;j<2;j++){
              const cx=x+j*21;
              const h=36+(1-Math.abs(j))*23+Math.sin(7*t+j)*8;
              shape(g,[[cx-21,121],[cx,125-h],[cx+21,121]],coral);
              g.disc(cx,121,20,'#ff7836');g.disc(cx,125,12,gold);
            }
          }
          for(let j=1;j<=24;j++){
            const [u,v]=path(j/24);
            g.disc(u,v,5,blocked()&&j>11?coral:white);
          }
          g.disc(path(1)[0],115,21,'#68ddfe55',mint,4);
          bot(g,'B07',sx+(aim<sx?43:-43),471,113,t,aim<sx);
          g.btn('发球',760,424,173,92,'#1263b4');
          badge(g,'灭火   '+index+' / 3',208,36,220);
          if(elapsed>=0){
            elapsed+=dt;const f=clamp((elapsed-.1)/.43),[u,v]=path(f);
            g.overlay?.(()=>{g.disc(u,v,21,sky,white);g.disc(u-6,v-6,7,white)});
            if(f>=.5&&blocked()){g.note('挡板拦住了水球！',false);elapsed=-1}
            else if(f===1){
              if(Math.abs(u-x)<=65){g.sfx('collect');index++;if(index===3)g.win();else g.note('火苗熄灭！')}
              else g.note('让虚线终点对准火苗',false);
              elapsed=-1;
            }
          }
        },
        tap(x,y){
          if(elapsed>=0)return;
          if(y>=407&&x>=735){g.act?.('B07','swing',.46);elapsed=0;g.sfx('hit');return}
          g.act?.('B07','point',.47);
          aim=clamp(sx+(x-sx)*326/Math.max(70,sy-y),-320,1280);g.sfx('click');
        }
      };
    }
  },

  24:{
    name:'海湾大鱼王',scene:'beach',
    rule:'收线把鱼拉到岸边。下一次拉力会加到张力条上，超过 8 前先放松。',
    hint:'放松能减掉四格张力，不会丢掉鱼。盯住下次拉力，余量不够就放松。',
    create(g){
      const loads=[3,4,2,5,4,3,5];
      let n=0,pull=0,swim=0,reel=0;
      return {
        draw(t,dt){
          swim=mix(swim,n,clamp(dt*6));
          g.box(0,257,960,283,'#117bbdeb',0);
          for(let j=0;j<23;j++){
            const x=(j*143+25*t)%995-50,y=268+(j*31)%158;
            arc(g,x,y,32,.34*Math.PI,.66*Math.PI,'#c1edff72',4);
          }
          g.box(0,228,251,121,'#684132',5);
          g.box(0,219,259,33,'#c78650',8,ink);
          bot(g,'B02',141,131,188,t);
          const px=835-swim*77,py=345+Math.sin(t*4)*13;
          reel=Math.max(0,reel-dt);
          const lift=Math.sin(Math.PI*reel/.54);
          g.line(340-24*lift,75-56*lift,px-51,py,white,4);
          g.equip?.('rod',340-24*lift,75-56*lift);
          shape(g,[[px+29,py],[px+95,py-51],[px+91,py+30]],'#ff8748',ink);
          g.box(px-66,py-39,133,78,'#ffb637',40,ink,5);
          g.disc(px-41,py-6,13,white);g.disc(px-43,py-6,7,ink);
          for(let i=0;i<3;i++)arc(g,px-22+i*22,py,22,-1.1,1.1,'#ee6630',6);
          g.box(408,25,519,167,navy,22,white);
          g.text('张力   '+pull+' / 8',532,66,29,white);
          g.text('下次  +'+(loads[n]||0),797,66,29,gold);
          for(let i=0;i<8;i++)g.box(437+58*i,104,48,54,i<pull?(i<5?mint:coral):'#405779',9,white,2);
          badge(g,'收线   '+n+' / 7',174,397,237);
          g.btn('放松   −4',137,443,301,81,'#175994');
          g.btn('收  线',520,443,301,81,'#bd471a');
        },
        tap(x,y){
          if(y<427||x<105||x>850)return;
          if(x<480){g.act?.('B02','bend',.51);pull=Math.max(0,pull-4);g.sfx('click')}
          else if(pull+loads[n]>8){
            g.act?.('B02','hit',.53);n=Math.max(0,n-1);pull=0;g.note('鱼挣脱一步，留点余量',false);
          }else{g.act?.('B02','brace',.54);reel=.54;pull+=loads[n];n++;g.sfx('collect');if(n===7)g.win()}
        }
      };
    }
  },
  25:{
    name:'呼机传信赛',scene:'street',
    rule:'按密码本翻译来信，在右侧键盘输入对应的数字。两封信都要送到。',
    hint:'先在左页找到「海」，下面的 3 就是第一个按键。第二封信要重新查密码本。',
    create(g){
      const msgs=['海边集合','友情第一'],books=['火边海合一情信集友','情集海边火友第信一'];
      let r=0,dial='';
      return {
        draw(t){
          g.box(22,19,453,481,'#fff5d9',20,'#884b3e',6);
          for(let i=0;i<8;i++)g.box(9,41+i*60,35,11,navy,6);
          g.text('密码本   0'+(r+1),240,70,35,'#804d31');
          [...books[r]].forEach((s,i)=>{
            const x=111+i%3*132,y=163+Math.floor(i/3)*121;
            g.box(x-54,y-54,111,110,'#ebd8ac',15,white);
            g.text(s,x,y-15,39,ink);
            g.text(String(i+1),x,y+26,29,'#a43824');
          });
          g.box(510,15,421,502,navy,44,'#91afcb',7);
          g.box(540,46,359,157,'#bfe89a',16,'#0a1834',6);
          g.text([...msgs[r]].join('  '),718,90,39,'#1f513c');
          for(let i=0;i<4;i++)g.text(dial[i]||(i===dial.length&&Math.sin(t*6)>0?'▮':'—'),619+i*66,162,35,'#193e33');
          for(let i=0;i<9;i++)g.btn(String(i+1),545+i%3*121,223+Math.floor(i/3)*94,106,78,'#315a80');
        },
        tap(x,y){
          const i=Math.floor((x-538)/121),j=Math.floor((y-216)/94);
          if(i<0||j<0||i>2||j>2)return;
          const num=3*j+i;
          if(books[r][num]!==msgs[r][dial.length]){g.note('查查「'+msgs[r][dial.length]+'」的号码',false);return}
          g.act?.(null,dial.length===3?'run':'point',dial.length===3 ? .8 : .46);
          dial+=String(num+1);g.sfx('lamp');
          if(dial.length===4){
            if(r===1)g.win();
            else{g.note('信已送到，换本新密码');r=1;dial=''}
          }
        }
      };
    }
  },
  26:{
    name:'幽灵的西瓜摊',scene:'night',
    rule:'记住幽灵藏在哪个西瓜下。点洗牌，等交换结束，再找出幽灵两次。',
    hint:'盯着带幽灵的西瓜，观察它换到了哪里。交叉时两只西瓜会走不同的弧线。',
    create(g){
      const start=[0,1],swaps=[[[0,2],[0,1],[1,2]],[[1,2],[0,2],[0,1],[1,2],[0,2]]];
      let n=0,phase=0,age=0,idx=0,places=[0,1,2];
      function melon(x,y){
        g.disc(x,y,100,'#5eb463',ink,6);
        for(let k=-1;k<=1;k++){
          const c=g.ctx;c.beginPath();c.moveTo(x,y-93);
          c.bezierCurveTo(x+88*k,y-50,x+88*k,y+51,x,y+93);
          c.strokeStyle='#175d46';c.lineWidth=14;c.stroke();
        }
        g.line(x,y-98,x+21,y-117,'#659644',14);
        g.disc(x-48,y-48,10,'#ffffff93');
      }
      return {
        draw(t,dt){
          if(phase===1){
            age+=dt;
            if(age>=.78){
              const [a,b]=swaps[n][idx];
              [places[a],places[b]]=[places[b],places[a]];
              g.act?.(null,'nod',.49);age-=.78;idx++;g.sfx('click');
              if(idx===swaps[n].length)phase=2;
            }
          }
          for(let i=0;i<8;i++){
            const x=55+i*121;
            g.line(x,0,x,50,gold,4);g.box(x-34,33,68,87,'#d44939',25,'#ff926d');
            for(let j=0;j<3;j++)g.line(x-27,52+j*23,x+27,52+j*23,'#ff9774',4);
          }
          badge(g,'夏夜庙会    '+(n+1)+' / 2',480,70,283);
          g.box(0,374,960,166,'#603545',0);
          g.box(0,368,960,28,'#db8459',4,ink);
          for(let i=0;i<3;i++){
            const x=188+i*292;
            const [a,b]=swaps[n][idx]||[-1,-1];
            const m=phase===1&&(i===a||i===b),f=(1-Math.cos(age/.78*Math.PI))/2;
            const cx=m?mix(x,188+(i===a?b:a)*292,f):x;
            const y=276+(m?(i===a?-109:109)*Math.sin(f*Math.PI):0);
            melon(cx,y);
            if(phase===0&&i===start[n]){
              const h=y-15+8*Math.sin(t*5);
              g.box(cx-46,h-40,92,98,white,37,ink);
              for(let j=-1;j<=1;j++)g.disc(cx+j*29,h+47,16,white);
              for(const a of [-16,16])g.disc(cx+a,h,7,navy);
            }
          }
          if(phase===0)g.btn('开始洗牌',316,427,328,87,'#bf4935');
          else badge(g,phase===2?'幽灵藏在哪？':'换位    '+(idx+1)+' / '+swaps[n].length,480,480,325);
        },
        tap(x,y){
          if(phase===0&&y>400){g.act?.(null,'wave',.72);phase=1;age=0;g.sfx('jump');return}
          if(phase!==2||y<99||y>419)return;
          const k=Math.round((x-188)/292);
          if(k<0||k>2)return;
          if(places[k]===start[n]){
            g.act?.(null,'cheer',.94);
            if(n===1){g.win();return}
            n++;g.note('找到啦！再追踪一次');g.sfx('collect');
          }else{g.note('看清幽灵，再来一次',false)}
          phase=idx=0;places=[0,1,2];
        }
      };
    }
  },
  27:{
    name:'纸翼穿风门',scene:'sky',
    rule:'点升、平、降调整一格，再叠加下一列的风力，驾驶纸飞机穿过金环。',
    hint:'向上风让纸飞机额外升一格，下风相反。第一步平飞，第二步下降。',
    create(g){
      const wind=[0,-1,1,1,-1,0,-1,1],gate=[2,1,3,3,2,1,1,2];
      let n=0,px=0,py=2;
      const col=i=>104+i*108,row=i=>132+i*67;
      return {
        draw(t,dt){
          px=mix(px,n,clamp(12*dt));py=mix(py,gate[n],clamp(12*dt));
          for(let i=0;i<8;i++){
            const x=col(i),v=wind[i];
            g.box(x-48,93,96,343,i===n+1?'#ffed978f':'#163c653e',16,i===n+1?gold:'#fff7',3);
            for(let j=0;j<5;j++)g.disc(x,row(j),5,'#fff9');
            if(i===0){mark(g,x,53,'风',white);continue}
            g.box(x-41,19,82,64,navy,17);
            g.text(['↑','—','↓'][v+1],x,51+v*Math.sin(t*4)*3,41,v<0?mint:v>0?'#ff9a86':white);
            g.disc(x,row(gate[i]),30,'#16447765',i<=n?mint:gold,8);
            if(i<n)g.text('✓',x,row(gate[i]),28,mint);
          }
          const x=col(px),y=row(py);
          shape(g,[[x-49,y-32],[x+55,y],[x-49,y+34],[x-22,y]],white,ink,4);
          shape(g,[[x-22,y],[x+55,y],[x-49,y+34]],sky,ink,3);
          ['上升','平飞','下降'].forEach((s,i)=>g.btn(s,129+i*244,453,214,73,colors[i]));
        },
        tap(x,y){
          const k=Math.floor((x-118)/244);
          if(y<441||k<0||k>2||n>=7)return;
          const dest=gate[n]+k-1+wind[n+1];
          if(dest===gate[n+1]){g.act?.(null,['jump','skate','bend'][k],.54);g.sfx('dash');n++;if(n===7)g.win()}
          else g.note(dest>gate[n+1]?'偏低了，再往上些':'偏高了，再往下些',false);
        }
      };
    }
  },
  28:{
    name:'鲨齿检修站',scene:'workshop',
    rule:'点牙齿切换亮暗，相邻两颗也会跟着变化。把七颗牙全部修亮。',
    hint:'初始从左数，先按第一颗。然后从左向右检查，哪颗暗就按它右边那颗。',
    create(g){
      const row=[0,1,0,0,0,1,1];
      let last=-1,spark=0;
      return {
        draw(t,dt){
          spark=Math.max(0,spark-dt);
          bot(g,'B09',481,120,209,t);
          badge(g,'修复   '+row.reduce((a,b)=>a+b)+' / 7',163,73,225);
          g.box(34,225,892,267,'#507e9d',80,navy,9);
          g.box(52,242,856,224,'#892e46',71,'#c9e5f8',6);
          g.box(76,281,808,121,'#3b142a',37);
          row.forEach((s,i)=>{
            const x=144+i*112,y=294+14*Math.cos(i*1.046);
            const flash=spark>0&&Math.abs(i-last)<2;
            shape(g,[[x-50,y],[x+50,y],[x+43,y+59],[x,y+136],[x-43,y+59]],s?white:'#496480',flash?gold:ink,5);
            if(s)g.star(x,y+44,18,'#18a488');
            else g.line(x-13,y+33,x+13,y+60,'#a8bedb',8);
            if(flash)g.disc(x,448,8+12*spark,gold);
          });
          g.line(399,489,561,489,ink,17);
        },
        tap(x,y){
          const i=Math.round((x-144)/112);
          if(i<0||i>6||y<237||y>466)return;
          for(let j=0;j<7;j++)if(Math.abs(j-i)<=1)row[j]^=1;
          g.act?.('B09',row[i]?'nod':'hit',.54);
          last=i;spark=.38;g.sfx('lamp');if(row.every(Boolean))g.win();
        }
      };
    }
  },
  29:{
    name:'雷达骰子盘',scene:'workshop',
    rule:'点相邻格滚动骰子。依次抵达金圈格子，顶面要与格子上的点数一致。',
    hint:'金圈亮起后再去下一个。先右再上得到 2，接着向右滚两次，再往上滚。',
    create(g){
      const trail=[[0,2,1,3,2,0]],targets=[[1,1,2],[3,1,5],[3,0,3]];
      const cx=i=>149+i*149,cy=j=>112+j*154;
      function die(x,y,n,s,fill=white){
        g.box(x-s/2,y-s/2,s,s,fill,s*.2,ink,4);
        const dots=[];
        if(n%2)dots.push([0,0]);
        if(n>1)dots.push([-1,-1],[1,1]);
        if(n>=4)dots.push([1,-1],[-1,1]);
        if(n===6)dots.push([-1,0],[1,0]);
        for(const [a,b] of dots)g.disc(x+a*s*.28,y+b*s*.28,s*.082,n===1?coral:navy);
      }
      return {
        draw(t){
          const [x,y,top,right,front,k]=trail[trail.length-1];
          g.box(51,24,628,494,navy,25,white,5);
          for(let i=0;i<4;i++)for(let j=0;j<3;j++){
            const a=cx(i),b=cy(j),id=targets.findIndex(q=>q[0]===i&&q[1]===j);
            g.box(a-67,b-68,134,136,id>=0&&id<k?'#187776':'#254769',16);
            if(id>=k){
              g.disc(a,b,56,'#08243a',id===k?gold:'#6182a7',6);
              g.text(String(targets[id][2]),a,b,37,id===k?gold:'#9db8d0');
            }else if(Math.abs(i-x)+Math.abs(j-y)===1){
              const n=i>x?7-right:i<x?right:j>y?7-front:front;
              g.text(String(n),a,b,32,mint);
            }else if(id>=0)g.text('✓',a,b,41,mint);
          }
          die(cx(x),cy(y)+Math.sin(t*3)*3,top,108);
          badge(g,'雷达 '+k+' / 3',814,70,200);
          g.box(718,144,198,221,navy,22,white);
          g.text('下个点数',817,186,27,white);
          die(817,278,targets[k]?.[2]||6,103,gold);
          g.btn('退一步',715,407,203,85,'#265389');
        },
        tap(x,y){
          if(x>699&&y>392){if(trail.length>1)trail.pop();g.sfx('click');return}
          const [i,j,a,b,c,k]=trail[trail.length-1];
          const p=Math.round((x-149)/149),q=Math.round((y-112)/154);
          if(p<0||p>3||q<0||q>2||Math.abs(p-i)+Math.abs(q-j)!==1)return;
          const roll=p>i?[7-b,a,c]:p<i?[b,7-a,c]:q>j?[7-c,b,a]:[c,b,7-a];
          let n=k;
          if(targets[k]&&targets[k][0]===p&&targets[k][1]===q){
            if(roll[0]===targets[k][2]){n++;g.sfx('collect')}
            else{g.note('点数不同，可以退一步',false);g.sfx('click')}
          }else g.sfx('click');
          g.act?.(null,n>k?'clap':'throw',.53);trail.push([p,q,...roll,n]);if(n===3)g.win();
        }
      };
    }
  },
  30:{
    name:'换手摔跤赛',scene:'stadium',
    rule:'每招花一格体力。对手突进时闪避，防守时背摔。换手能回体力，拿五分。',
    hint:'同伴休息时会恢复一格。换手不会改变对手的动作，体力不够时放心换。',
    create(g){
      const moves=[0,1,1,0,1],energy=[2,2];
      let hero=0,n=0,kick=0;
      return {
        draw(t,dt){
          kick=Math.max(0,kick-dt);
          const f=Math.sin(kick/.46*Math.PI);
          g.box(32,293,898,110,'#438cc8',25,ink,7);
          for(let j=0;j<2;j++)g.box(49+844*j,181,24,193,'#30435b',5,white);
          for(let j=0;j<3;j++)g.line(62,200+j*52,903,200+j*52,[coral,white,sky][j],8);
          badge(g,(hero?'蟑螂恶霸':'卡布达')+'   '+energy[hero]+' / 2',170,49,300,mint);
          badge(g,'得分   '+n+' / 5',484,49,227);
          badge(g,moves[n]?'对手防守':'对手突进',796,49,251,'#ffb89f');
          g.control?.(hero?'B08':'B01');
          bot(g,hero?'B01S':'B08S',127,279,147,t);
          bot(g,hero?'B08S':'B01S',338+f*98,229-25*f,236,t);
          bot(g,'B09S',664+f*85-(moves[n]?0:Math.sin(t*6)*34),227-24*f,242,t,true,moves[n]?'brace':'run');
          if(moves[n])g.overlay?.(()=>g.disc(595,249,56,'#51d8ff66',white,6));
          else g.text('◀ ◀',518,233,33,gold);
          for(let j=0;j<2;j++)g.disc(110+j*34,382,11,j<energy[1-hero]?mint:ink,white);
          meter(g,258,364,167,energy[hero],2,mint);
          if(f>.2)g.star(529,241,60*f,gold);
          for(let j=0;j<3;j++)g.btn(['闪避','背摔','换手'][j],71+j*279,428,254,90,colors[j]);
        },
        tap(x,y){
          const i=Math.floor((x-60)/279);
          if(i<0||i>2||y<412)return;
          if(i===2){
            g.act?.(hero?'B01S':'B08S','run',.48);g.act?.(hero?'B08S':'B01S','wave',.68);
            energy[hero]=Math.min(2,energy[hero]+1);hero=1-hero;g.sfx('dash');return;
          }
          if(!energy[hero]){g.note('体力用完了，换手！',false);return}
          energy[hero]--;energy[1-hero]=Math.min(2,energy[1-hero]+1);
          const id=hero?'B08S':'B01S';
          if(i!==moves[n]){g.act?.(id,'hit',.5);g.note(moves[n]?'背摔可以破防':'对手突进，快闪避',false);return}
          g.act?.(id,i?'throw':'bend',.52);g.act?.('B09S',i?'hit':'punch',.54);
          n++;kick=.46;g.sfx('hit');if(n===5)g.win();
        }
      };
    }
  },
  31:{
    name:'合力拔河赛',scene:'stadium',
    rule:'指针进入绿色力区时点拉绳，连续把红旗向左拉到终点。抢拉会往回滑。',
    hint:'指针每次重新从左边出发，进入绿色区再拉。停下来观察也不会丢分。',
    create(g){
      const zones=[.42,.63,.36,.57,.47];
      let n=0,age=0,pos=0,flash=0;
      const pointer=()=>1-Math.abs((age%2.9)/1.45-1);
      return {
        draw(t,dt){
          age+=dt;flash=Math.max(0,flash-dt);
          pos=mix(pos,n,clamp(9*dt));
          const x=565-pos*42;
          badge(g,'团队拉力   '+n+' / 5');
          g.line(355,105,355,330,white,7);
          g.box(0,283,960,68,'#995a40',0);
          for(let j=0;j<21;j++)g.line(j*48,284,j*48,300+j%2*21,'#ffdb89',6);
          bot(g,'B02S',151-pos*15,195,172,t);bot(g,'B01S',284-pos*15,180,196,t);
          bot(g,'TJ',840-pos*33,172,209,t,true);
          g.overlay?.(()=>{
            g.line(57,213,903,213,ink,18);g.line(57,213,903,213,'#f7c987',12);
            dotted(g,55-pos*12,213,978-pos*12,50,'#b97d3d',5);
            shape(g,[[x-29,206],[x+29,206],[x+24,267],[x,247],[x-24,267]],'#ec3d43',white);
          });
          g.line(x,157,x,207,navy,6);g.star(x,140-flash*45,22,gold);
          g.box(70,369,562,83,navy,25,white,4);
          const a=zones[n]||.5;
          g.box(102+497*(a-.22),379,497*.44,63,'#2fbf85',11);
          const u=102+497*pointer();
          g.line(u,366,u,459,gold,11);
          g.text('拉力计',353,495,27,white);
          g.btn('拉  绳',672,364,222,129,'#cf5030');
        },
        tap(x,y){
          if(!inside(x,y,644,337,302,184))return;
          const good=Math.abs(pointer()-zones[n])<=.22;
          for(const id of ['B01S','B02S'])g.act?.(id,good?'brace':'hit',.56);
          g.act?.('TJ',good?'hit':'brace',.56);
          if(good){
            n++;flash=.35;g.sfx('hit');if(n===5)g.win();
          }else{n=Math.max(0,n-1);g.note('进绿区再拉！',false)}
          age=0;
        }
      };
    }
  },
  32:{
    name:'巨人配重台',scene:'workshop',
    rule:'依次给三个支点分配 1、2、3 号配重。每项力矩等于重量乘距离，合计追平对手。',
    hint:'重物放得越远总力矩越大。第一局把 3、2、1 从近到远放置，第二局对调前两个。',
    create(g){
      const goals=[10,11,14],loads=[];
      let stage=0,tilt=0;
      const total=()=>loads.reduce((s,v,i)=>s+v*(1+i),0);
      return {
        draw(t,dt){
          const sum=total(),target=goals[stage]||14;
          tilt=mix(tilt,clamp((target-sum)*.018,-.13,.13),clamp(dt*5));
          badge(g,'我方力矩   '+sum,156,46,262,mint);
          badge(g,'平衡   '+stage+' / 3',480,46,248);
          badge(g,'目标   '+target,799,46,244,'#ffa692');
          const y=x=>311+tilt*(x-480);
          shape(g,[[480,291],[414,371],[546,371]],'#ffba29',ink,6);
          g.line(49,y(49),911,y(911),ink,32);
          g.line(49,y(49),911,y(911),'#8cb6d9',15);
          g.disc(480,311,15,white,navy,4);
          bot(g,'TJ',806,y(806)-147,233,t,true);
          bot(g,'DK',579,y(579)-128,219,t);
          for(let i=0;i<3;i++){
            const x=370-127*i,placed=loads[i],h=placed?placed*20+27:62;
            g.box(x-51,y(x)-h-15,102,h,placed?colors[placed-1]:navy,12,i===loads.length?gold:white,4);
            g.text(placed?String(placed):i===loads.length?'↓':'·',x,y(x)-h/2-15,32,white);
            badge(g,'× '+(i+1),x,y(x)+49,103,white);
          }
          if(loads.length===3){
            g.btn('重新分配',278,417,405,97,'#145785');
            badge(g,sum>target?'力矩大了':'力矩小了',254,130,234);
          }else for(let j=1;j<=3;j++){
            const x=134+(j-1)*241;
            if(loads.includes(j)){g.box(x,418,210,93,'#193553aa');g.text('已放置',x+105,464,29,white)}
            else g.btn(j+' 号配重',x,418,210,93,colors[j-1]);
          }
        },
        tap(x,y){
          if(y<395)return;
          if(loads.length===3){if(x>259&&x<715){loads.length=0;g.sfx('click')}return}
          const k=Math.floor((x-120)/241)+1;
          if(k<1||k>3)return;
          if(loads.includes(k)){g.note('放过了，选另一块',false);return}
          g.act?.('DK','bend',.51);g.act?.('TJ','brace',.56);g.sfx('hit');loads.push(k);
          if(loads.length===3&&total()===goals[stage]){
            g.act?.('DK','cheer',.94);stage++;if(stage===3)g.win();
            else {loads.length=0;g.note('稳住了，下一组！');g.sfx('collect')}
          }
        }
      };
    }
  },
  33:{
    name:'红色裁判席',scene:'stadium',
    rule:'看回放，盯住脚下圆点。点先出界的选手或下方红蓝按钮，判对三场。',
    hint:'看脚下圆点的中心，别被上半身骗了。看漏可以点回放重新观察。',
    create(g){
      const loses=[1,0,0],ids=[['B02','B04'],['B08','B01'],['B06','B09']];
      let n=0,started=false,elapsed=0;
      const positions=[367,593];
      return {
        draw(t,dt){
          if(started)elapsed+=dt;
          const r=Math.min(n,2),t0=clamp(elapsed/1.7);
          badge(g,'判罚   '+n+' / 3',180,43,237);
          bot(g,'REF',480,90,142,t);
          const c=g.ctx;c.beginPath();c.ellipse(480,278,318,113,0,0,Math.PI*2);c.fillStyle='#c28a52';c.fill();
          c.strokeStyle=white;c.lineWidth=12;c.stroke();
          for(const i of [0,1]){
            const d=i?1:-1,bad=i===loses[r];
            const a=bad?t0:clamp((elapsed-1.2)/1.6);
            const motion=bad?263*a:Math.sin(a*Math.PI)*243;
            const x=480+d*(113+motion);positions[i]=x;
            bot(g,ids[r][i],x,188,154,t,!!i,a>0&&a<1?'run':'brace');
            g.disc(x,278,17,i?sky:coral,ink,4);
            mark(g,x,330,i?'蓝':'红',i?sky:coral,25);
          }
          if(started&&elapsed>1.6)badge(g,'谁先出界？',480,284,218);
          g.btn('红方出界',45,415,262,97,'#bb403c');
          g.btn('回  放',353,415,254,97,'#506086');
          g.btn('蓝方出界',652,415,263,97,'#196dad');
        },
        tap(x,y){
          if(y>394&&x>328&&x<630){g.act?.('REF','wave',.82);started=true;elapsed=0;g.sfx('dash');return}
          const side=y>394?Number(x>480):positions.findIndex(cx=>Math.abs(cx-x)<90&&y>=92&&y<=363);
          if(side<0)return;
          if(!started||elapsed<1.35){g.note('先回放，看清谁出了白线',false);return}
          if(side===loses[n]){
            g.act?.('REF','point',.78);g.sfx('lamp');n++;started=false;elapsed=0;
            if(n===3)g.win();else g.note('判罚正确！下一场');
          }else{g.note('再看一遍脚下的圆点',false);elapsed=0}
        }
      };
    }
  },
  34:{
    name:'老铺接七局',scene:'school',
    rule:'把手牌接到同花色的 7 两侧。每次只可接相邻数字，出完十二张牌。',
    hint:'先找红心和黑桃的 6、8，再向两侧扩展。颜色相同也不能跳过数字。',
    create(g){
      const hand=[6,16,4,9,18,20,14,8,10,15,19,5],laid=new Set([7,17]);
      function card(x,y,k,small=false){
        const red=k<=10,s=red?'♥':'♠',v=red?k:k-10,c=red?'#be273b':ink;
        const w=small?99:122,h=small?96:115;
        g.box(x-w/2,y-h/2,w,h,white,13,'#092e47',4);
        g.text(String(v),x-16,y-13,31,c);
        g.text(s,x+19,y+14,small?35:42,c);
      }
      return {
        draw(t){
          g.box(15,11,930,247,'#116e5e',23,'#ffdd82',6);
          for(let i=0;i<2;i++){
            const y=78+i*114;
            g.text(i?'♠':'♥',78,y,45,i?ink:'#ff8995');
            for(let j=0;j<7;j++){
              const k=i*10+4+j,x=173+111*j;
              if(laid.has(k))card(x,y,k,true);
              else{
                g.box(x-46,y-44,92,88,'#085248',12,'#5dba99',2);
                if(laid.has(k+1)||laid.has(k-1))g.text(String(j+4),x,y,31,'#c3dec6');
              }
            }
          }
          for(let i=0;i<hand.length;i++){
            const x=116+i%6*146,y=337+Math.floor(i/6)*133,v=hand[i];
            if(!laid.has(v))card(x,y+Math.sin(i+t*2)*2,v);
            else{g.box(x-56,y-55,112,110,'#0e284f80');g.text('✓',x,y,33,mint)}
          }
        },
        tap(x,y){
          const i=Math.round((x-116)/146),j=Math.round((y-337)/133);
          if(i<0||i>=6||j<0||j>1)return;
          const k=hand[j*6+i];
          if(laid.has(k))return;
          if(laid.has(k+1)||laid.has(k-1)){
            g.act?.(null,'throw',.49);laid.add(k);g.sfx('click');if(laid.size===14)g.win();
          }else g.note('同花色的相邻数字才能接',false);
        }
      };
    }
  }
};
export default middle;

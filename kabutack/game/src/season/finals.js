const navy='#102855',gold='#ffda40',mint='#35f6ce',white='#fffbe7';
const tau=2*Math.PI;
export default {
  1:{name:'时钟接力赛',scene:'sky',rule:'指针进入金色扇区时点一下，连续穿过三道时钟门。',hint:'指针亮绿时，点画面任意位置都行。错过可以等一圈，失误后目标会变宽。',create(g){
    const {ctx:c,disc,line,text,star,box,robot}=g;
    const X=319,Y=270;
    let rot=0,stage=0,miss=0,wait=0,flash=0;
    const target=()=>[2.09,4.71,1.05][stage],radius=()=>Math.min(1.2,[.57,.48,.4][stage]+miss*.15);
    const on=()=>Math.cos(rot-target())>=Math.cos(radius());
    function at(angle,d){return [X+Math.sin(angle)*d,Y-Math.cos(angle)*d]}
    return {draw(t,dt){
      if(stage>=3)return;
      wait=Math.max(0,wait-dt);flash=Math.max(0,flash-dt);
      if(!wait)rot=(rot+dt*[1.39,1.65,1.92][stage])%tau;
      const good=on();
      for(const s of [-1,1]){
        const x=X+s*154;
        disc(x,89,65,navy);disc(x,89,57,'#fe473b',white,4);
        disc(x-8,75,30,'#ff7f50');line(x,Y,X,Y,navy,22);
      }
      disc(X,Y+9,242,'#0c2453');disc(X,Y,242,'#237dc8',navy,8);disc(X,Y,221,white,'#76eaff',8);
      disc(X,Y,204,'#102857');disc(X,Y,150,'#164884');disc(X,Y,118,'#2762a0');
      c.save();c.translate(X,Y);c.rotate(target()-Math.PI/2);
      c.beginPath();c.moveTo(0,0);c.arc(0,0,204,-radius(),radius());c.closePath();c.fillStyle=good?'#22e3a8':'#fea515';c.fill();
      c.beginPath();c.arc(0,0,206,-radius(),radius());c.strokeStyle=good?mint:gold;c.lineWidth=11;c.stroke();c.restore();
      for(let i=0;i<60;i++){
        const a=i*tau/60;line(...at(a,i%5?193:181),...at(a,200),white,i%5?2:6);
        if(i%5===0)text(i/5||12,...at(a,162),29,white);
      }
      star(...at(target(),112),32+Math.sin(t*4)*3);
      line(X,Y,...at(rot,187),navy,20);line(X,Y,...at(rot,187),good?mint:white,10);
      disc(...at(rot,187),12,good?mint:white,navy,4);disc(X,Y,29,'#e94132',navy,6);disc(X,Y,13,gold);
      box(593,59,319,76,navy,30,white);
      for(let j=0;j<3;j++){
        if(j)line(661+98*(j-1),96,648+98*j,96,'#63a3d4',5);
        const x=655+j*98;disc(x,96,30,j<stage?'#139988':j===stage?'#38559c':navy,j===stage?gold:'#5a8fce',3);
        if(j<stage)star(x,96,20);else text(j+1,x,96,29,j===stage?gold:white);
      }
      c.beginPath();c.ellipse(748,393,104,17,0,0,tau);c.fillStyle='#1347837a';c.fill();
      robot(stage===2?'B01S':'B01',748,272,238,true);
      box(577,416,346,85,navy,27,white,4);
      box(583,421,334,73,good?'#00a887':flash?'#c5424c':'#2357a1',22);
      text(wait?'穿过了！':good?'现在，跳！':flash?'再试一次':'等待金色区域',750,459,34,good?white:gold);
    },tap(){
      if(wait||stage>=3)return;
      if(!on()){g.act?.('B01','hit',.46);miss++;flash=.48;g.note('跟着白色指针看金色区域',false);return}
      g.act?.('B01','jump',.55);
      stage++;miss=flash=0;wait=.28;g.sfx('jump');
      if(stage===3)g.win();else g.note('第 '+stage+' 道门通过！');
    },key(code){if(code==='Space')this.tap()}};
  }},
  52:{name:'雪地友情达阵',scene:'snow',rule:'点队友传球，点持球者冲刺。避开盯防和雪堆，全员接球后达阵！',hint:'雪人会追着原持球者跑。传给前方没有雪堆的同伴，再点他冲刺。三个人都要接过球。',create(g){
    const {ctx:c,disc,line,text,star,box,robot}=g;
    const ids=['B02S','B01S','B09S'],names=['金龟次郎','卡布达','鲨鱼辣椒'];
    const y=i=>155+i*146;
    const drifts=[-1,1,0,0,1,1,0];
    let run=0,holder=1,guard=1,seen=new Set([1]),old=1,f=0,pos=0,freeze=0,finish=0;
    function ball(x,y){
      c.save();c.translate(x,y);c.rotate(-.43);c.beginPath();c.ellipse(0,0,31,18,0,0,tau);c.fillStyle='#d47331';c.fill();c.strokeStyle=white;c.lineWidth=4;c.stroke();
      line(-13,0,13,0,white,3);for(let i=-9;i<=9;i+=6)line(i,-4,i,4,white,2);c.restore();
    }
    return {draw(t,dt){
      f=Math.max(0,f-dt*4.6);freeze=Math.max(0,freeze-dt);
      const scored=run===7;
      if(scored)finish+=dt;
      pos+=(1-Math.exp(-dt*12))*(run-pos);
      box(18,72,924,450,'#91d5ef',25,white,5);
      for(let i=0;i<7;i++){
        const x=150+i*112;
        box(x,78,56,438,'#b7edff',0);line(x,82,x,512,'#fff9',3);
        text((7-i)*10,x,95,20,navy);
      }
      box(868,77,68,440,'#339993',14);
      for(let i=0;i<3;i++)star(902,y(i),22);
      g.control?.(ids[holder]);
      const x=150+pos*112-Math.max(0,pos-6)*50;
      const xx=i=>x-(i===holder?0:47);
      if(!scored){
      const lane=drifts[run];
      if(lane>=0&&lane!==guard){
        const sx=x+108,sy=y(lane);
        box(sx-54,sy-54,108,109,'#3e76aa66',18,'#ffffffc9',3);
        for(const [px,py,r] of [[-20,3,23],[19,1,23],[0,-14,26]])disc(sx+px,sy+py,r,'#fff','#86b9ee',3);
        text('雪堆',sx,sy+25,21,navy);
      }
      box(x+54,y(guard)-55,109,116,'#ff5a6077',15,'#d1374b',4);
      const d=x+108;
      disc(d,y(guard)+18,32,white,'#729ad2');disc(d,y(guard)-22,25,white,'#729ad2');
      box(d-31,y(guard)-5,62,12,'#ef4336',4);
      disc(d-10,y(guard)-22,4,navy);disc(d+7,y(guard)-22,4,navy);
      text('盯防',d,y(guard)+24,20,'#b11e22');
      }
      for(let i=0;i<3;i++){
        if(i!==holder)line(xx(i),y(i),xx(holder),y(holder),'#0676a6',5);
      }
      for(let i=0;i<3;i++){
        const yy=y(i),active=i===holder,blocked=guard===i||i===drifts[run];
        disc(xx(i),yy,59,active?'#ffe86caa':'#1568a466',active?gold:white,4);
        robot(ids[i],xx(i),yy-12,108,false,scored?'cheer':run-pos>.03?'run':active?'brace':'idle');
        g.overlay?.(()=>{
          box(xx(i)-50,yy+39,100,32,scored?'#0c695e':active?(blocked?'#a52939':'#0a785d'):navy,15);
          text(scored?'达阵！':active?(blocked?'被挡住':'冲刺'):'传球',xx(i),yy+54,22,white);
          if(seen.has(i))star(xx(i)-41,yy-37,15);
        });
      }
      const transfer=Math.min(f,1);
      const arc=(old>holder?68:-122)*Math.sin(transfer*Math.PI);
      g.overlay?.(()=>ball(xx(holder)+35-transfer*48+arc,y(holder)+(y(old)-y(holder))*transfer-10));
      box(14,7,932,56,navy,20,white,2);
      for(let i=0;i<3;i++)text((seen.has(i)?'✓ ':'')+names[i],105+160*i,34,25,seen.has(i)?mint:'#a9bad9');
      text('还差 '+(7-run)*10+' 米',831,34,28,gold);
      text(scored?'全员达阵':guard===holder||holder===drifts[run]?'传给队友':'点持球者',609,34,26,white);
      if(scored&&finish>.24){
        const elapsed=finish-.24;
        for(let j=0;j<21;j++){
          const r=elapsed*(180+17*(j%10));
          const fx=880+r*Math.cos(j*2.4),fy=y(holder)+r*Math.sin(j*2.4)+65*elapsed*elapsed;
          if(Math.abs(fx-882)>61||Math.abs(fy-y(holder))>73)star(fx,fy,5+j%8,j%2?gold:mint);
        }
        box(260,224,363,94,navy,30,white,4);
        text('友情达阵！',441,269,54,gold);
        if(finish>1.18)g.win();
      }
      for(let i=0;i<47;i++)disc((i*125+t*36)%960,(i*47+t*55)%535,2+i%3,'#ffffffa0');
    },tap(x,y0){
      if(freeze>0||run===7)return;
      const i=Math.round((y0-155)/146);
      if(i<0||i>2||Math.abs(x-(150+pos*112-(i===holder?0:47)))>96)return;
      old=holder;
      if(i!==holder){
        g.act?.(ids[holder],'throw',.44);g.act?.(ids[i],'reach',.54);
        guard=holder;holder=i;seen.add(i);f=1.42;freeze=.19;g.sfx('throw');return;
      }
      if(guard===holder||holder===drifts[run])g.act?.(ids[i],'hit',.43);
      if(guard===holder){g.note('被盯防了，先传给伙伴！',false);return}
      if(holder===drifts[run]){g.note('前面有雪堆，传给空位的队友',false);return}
      if(run===6&&seen.size<3){g.note('还有伙伴没接球',false);return}
      run++;freeze=.25;guard=holder;g.sfx('dash');
      for(const id of ids)g.act?.(id,run===7?'cheer':'run',run===7?1.25:.38);
      if(run===7)g.sfx('score');
    }};
  }}
};

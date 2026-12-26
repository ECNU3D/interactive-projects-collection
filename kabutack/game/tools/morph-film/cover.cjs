// Three moments of one transformation, cut out from the game, for both covers.
const {open,root}=require('./stage.cjs');const fs=require('fs'),path=require('path');
const {createCanvas,loadImage}=require(path.join(root,'test-results/launch/modules/node_modules/@napi-rs/canvas'));
const tmp=root+'/test-results/morph/',dest=path.resolve(root,'../release/morph');
const FONT='"Noto Sans SC","Microsoft YaHei"';
(async()=>{
  const {page,browser}=await open({ids:['B01']});const shots=[];
  try{
    await page.evaluate(()=>{morph.open('B01');document.getElementById('closeUp').style.cssText='background:transparent!important';
      const s=document.createElement('style');s.textContent='html,body{background:transparent!important}*{visibility:hidden!important}#modelStage,#modelStage *{visibility:visible!important}dialog::backdrop{background:transparent!important;backdrop-filter:none!important}';document.head.append(s)});
    for(const o of [{p:.02,yaw:.28,cam:[560,0,.8]},{p:.415,yaw:.05,cam:[470,.05,1.25]},{p:.86,yaw:-.12,cam:[470,0,1.5]}]){
      await page.evaluate(o=>morph.pose({...o,at:[960,540]}),o);
      shots.push(await loadImage(await page.screenshot({type:'png',omitBackground:true})))}
  }finally{await browser.close()}
  for(const [tag,W,H] of [['16',1920,1080],['43',1440,1080]]){
    const cv=createCanvas(W,H),c=cv.getContext('2d'),wide=W>1500;
    const g=c.createRadialGradient(W*.62,430,40,W*.6,470,W*.72);[['#fffbd0',0],['#ffd52e',.2],['#ff7a14',.5],['#d4141f',.78],['#6b0820',1]].forEach(([a,b])=>g.addColorStop(b,a));c.fillStyle=g;c.fillRect(0,0,W,H);
    c.save();c.translate(W*.62,450);for(let i=0;i<72;i++){c.rotate(Math.PI/36);c.fillStyle=i%2?'rgba(255,255,220,.17)':'rgba(120,0,20,.10)';c.beginPath();c.moveTo(120,0);c.lineTo(2300,-50-(i*37%60));c.lineTo(2300,40+(i*53%50));c.fill()}c.restore();
    const put=(im,x,y,s,a=1)=>{c.save();c.globalAlpha=a;c.shadowColor='rgba(60,0,10,.6)';c.shadowBlur=34;c.shadowOffsetY=16;c.drawImage(im,x-960*s,y-540*s,1920*s,1080*s);c.restore()};
    put(shots[0],W*(wide?.14:.145),440,wide?.76:.62);put(shots[1],W*(wide?.43:.418),wide?385:425,wide?.74:.54);put(shots[2],W*(wide?.775:.79),490,wide?.98:.82);
    const arrow=(x,y,s)=>{c.save();c.translate(x,y);c.scale(s,s);c.beginPath();[-60,-22,10,-22,10,-58,78,0,10,58,10,22,-60,22].forEach((v,i,a)=>{if(i%2===0)c.lineTo(v,a[i+1])});c.closePath();c.lineJoin='round';c.lineWidth=26;c.strokeStyle='#2a0510';c.stroke();c.lineWidth=12;c.strokeStyle='#fff';c.stroke();c.fillStyle='#ffe14a';c.fill();c.restore()};
    arrow(W*(wide?.272:.282),470,wide?.85:.6);arrow(W*(wide?.592:.592),470,wide?.85:.6);
    const f=c.createLinearGradient(0,600,0,H);f.addColorStop(0,'rgba(40,2,16,0)');f.addColorStop(.7,'rgba(40,2,16,.86)');f.addColorStop(1,'rgba(30,0,12,.95)');c.fillStyle=f;c.fillRect(0,600,W,480);
    const logo=(s,x,y,px,limit,edge,top)=>{c.save();c.translate(x,y);c.rotate(-.035);c.transform(1,0,-.13,1,0,0);c.font=`900 ${px}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
      const w=c.measureText(s).width;if(w>limit)c.scale(limit/w,1);
      for(const [l,col,dy] of [[px*.34,'#1a0410',px*.08],[px*.34,'#1a0410',0],[px*.21,'#fff',0],[px*.11,edge,0]]){c.lineWidth=l;c.strokeStyle=col;c.strokeText(s,0,dy)}
      const k=c.createLinearGradient(0,-px*.45,0,px*.45);top.forEach((a,i)=>k.addColorStop(i/(top.length-1),a));c.fillStyle=k;c.fillText(s,0,0);c.restore()};
    logo('超级变换形态！',W/2,wide?850:845,wide?245:215,W-(wide?230:130),'#c22a08',['#fffde0','#ffe54d','#ffae18']);
    c.font=`900 ${wide?58:48}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';
    const line='对着原剧还原变身  ·  不用下载，点开就能玩';c.lineWidth=12;c.lineJoin='round';c.strokeStyle='#1a0410';c.strokeText(line,W/2,1022);c.fillStyle='#fff';c.fillText(line,W/2,1022);
    const tagw=wide?470:400;c.save();c.translate(48,44);c.transform(1,0,-.14,1,0,0);c.fillStyle='#1a0410';c.fillRect(12,0,tagw,82);c.restore();
    c.font=`900 ${wide?50:43}px ${FONT}`;c.fillStyle='#ffe14a';c.fillText('铁甲小宝 网页游戏',48+tagw/2+6,87);
    c.font=`700 30px ${FONT}`;c.textAlign='right';c.lineWidth=7;c.strokeText('非官方同人',W-36,52);c.fillStyle='#fff';c.fillText('非官方同人',W-36,52);
    fs.writeFileSync(`${dest}/cover-${tag}.jpg`,cv.toBuffer('image/jpeg',94));
  }
})().catch(e=>{console.error(e);process.exit(1)});

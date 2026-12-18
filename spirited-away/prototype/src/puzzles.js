// All puzzles are local to an open dialogue. Cancelling never consumes an item.
const choices={
 ask:[['先回家，等明天再来','请让我在这里工作','用金子换回父母'],1,'白龙说过，只有在油屋找到工作，才有机会救回爸爸妈妈。','汤婆婆摊开一张纸，笔尖停在最下面的一行。'],
 heal:[['把药分成两半，喂白龙一半','把整颗苦丸都用掉','用金子和印章交换'],0,'别忘了宴席上还有一个吞下许多东西的客人。','白龙吐出了印章和一条黑虫。我一脚踩破咒语，锅炉爷爷把白龙安顿在炉边。'],
 release:[['收下金子换车票','再上一桌菜','把剩下的半颗苦丸给他'],2,'留在口袋里的半颗药，可以让他吐出吞下去的东西。','无脸男一路追到门口，吐出了所有吃下的东西。伙计们平安无事，他也安静了下来。'],
 stop:[['第四站 · 水面','第五站 · 林间','第六站 · 沼底'],2,'把票孔从左往右数一遍。','车掌在票角剪了一个小口。我和无脸男坐到了窗边。'],
 river:[['海原电铁','琥珀川','油屋水道'],1,'落水时那条消失的河，名字和金黄色的树脂有关。','我记起来了。小时候救过我的，就是琥珀川。'],
 trial:[['左栏那一对','中栏的两头','右栏靠墙的两头','他们都不在这里'],3,'别因为有三栏，就认定父母一定在其中。想想你刚才的观察。','纸上的字飘散了。契约解除，父母也恢复了原样。']
}
export function puzzle(id,host,done,response){
 let clean=true
 const q=s=>host.querySelector(s)
 const all=s=>[...host.querySelectorAll(s)]
 const render=html=>{host.innerHTML=html+'<p class="reply" role="status"></p>'}
 const say=s=>{
  const reply=q('.reply')
  reply.textContent=s
  const dialog=host.closest('dialog')
  if(!dialog)return
  const hidden=reply.getBoundingClientRect().bottom-dialog.getBoundingClientRect().bottom
  if(hidden>0)dialog.scrollTop+=hidden+16
 }
 const ok=message=>{
  host.innerHTML='<p class="solved">✦　'+message+'</p><button class="accept" data-continue>继续　›</button>'
  q('.accept').onclick=()=>done(clean)
  response?.()
 }
 if(choices[id]){
  const [a,k,note,out]=choices[id]
  render((id==='stop'?'<div class="ticketcard">海 原 電 鉄　　◉　◉　◉　◉　◉　◉</div>':'')+'<div class="choices">'+a.map((s,i)=>'<button data-answer="'+i+'"><kbd>'+(i+1)+'</kbd>'+s+'</button>').join('')+'</div>')
  all('[data-answer]').forEach((b,i)=>b.onclick=()=>{if(i===k)ok(out);else{b.classList.add('miss');say(note)}})
 }else if(id==='name'){
  render('<div class="signing"></div><div class="tiles">'+[...'寻千野荻'].map((s,i)=>'<button data-answer="'+i+'" data-key="'+(i+1)+'">'+s+'</button>').join('')+'</div><div class="mini"><button id="letter">翻看花卡</button><button id="undo">重写</button></div>')
  let ink=''
  const reset=()=>{ink='';q('.signing').textContent='□　□　□　□';all('.tiles button').forEach(b=>b.disabled=false)}
  reset();q('#letter').onclick=()=>say('卡片上的字是「荻野千寻」。签下全名，记住它。')
  q('#undo').onclick=reset
  all('.tiles button').forEach(b=>b.onclick=()=>{
   ink+=b.textContent;b.disabled=true;q('.signing').textContent=[...ink].join('　')
   if(ink.length===4){
    if(ink==='荻野千寻')ok('墨迹被吸走了三个字。汤婆婆给我的新名字是「千」。')
    else {say('墨水散开了。翻看花卡，先写姓，再写名字。');reset()}
   }
  })
 }else if(id==='sugar'){
  let counts=[0,0,0]
  const solution=[2,1,3]
  render('<div class="sweets"></div><div class="trays">'+solution.map((n,i)=>'<div><div class="soot">'+('<i></i>'.repeat(n))+'</div><strong></strong><button aria-label="取回糖果">−</button><button aria-label="分给这组" data-add="'+i+'">＋</button></div>').join('')+'</div>')
  function adjust(k,d){
   const left=6-counts.reduce((a,b)=>a+b,0)
   if(d<0&&!counts[k]||d>0&&!left){say('可以用减号把糖取回。');return}
   counts[k]+=d
   q('.sweets').textContent='掌心的金平糖　'+'✦ '.repeat(left-d)
   all('.trays strong').forEach((el,i)=>el.textContent=counts[i]+' 颗')
   if(counts.every((n,i)=>n===solution[i]))ok('每只精灵都抱到了一颗糖。它们一起把煤块送进了炉火。')
   else say(left-d===0?'有一组还没分够。每双眼睛算一只。':'一只一颗，六颗刚好分完。')
  }
  all('.trays button').forEach((b,i)=>b.onclick=()=>adjust(i>>1,i%2?1:-1));adjust(0,0)
 }else if(id==='pipes'){
  // N E S W bits. Trace both halves of every connection, rejecting loose ends.
  let map=[6,12,9,6,3,10,9,10,6]
  render('<div class="flow"><span>泉<br>眼</span><div class="pipes"></div><span>浴<br>池</span></div><div class="mini"><button id="pipeHint">看管线图</button><button id="pipeReset">复位</button></div>')
  function redraw(){
   const wet=new Set(map[0]&8?[0]:[])
   for(const i of wet)for(const [a,b,d,can] of [[1,4,-3,i>=3],[2,8,1,i%3<2],[4,1,3,i<6],[8,2,-1,i%3>0]]){
    if(can&&(map[i]&a)&&(map[i+d]&b))wet.add(i+d)
   }
   q('.pipes').innerHTML=map.map((m,i)=>{
    const path=['M24 0V24','M48 24H24','M24 48V24','M0 24H24'].filter((_,j)=>m&(1<<j)).join('')
    return '<button class="'+(wet.has(i)?'wet':'')+'" data-pipe="'+i+'" aria-label="旋转第'+(i+1)+'根管"><svg viewBox="0 0 48 48"><path d="'+path+'" stroke="#805939" stroke-width="16"/><path d="'+path+'" stroke="currentColor" stroke-width="10"/></svg></button>'
   }).join('')
   all('[data-pipe]').forEach((el,i)=>el.onclick=()=>{map[i]=(map[i]<<1&15)|(map[i]>>3);redraw()})
   if(wet.has(8)&&(map[8]&2))ok('水流穿过了整条管线。药汤冲开淤泥，有一样硬东西从泥里露了出来。')
  }
  q('#pipeHint').onclick=()=>say('从左上进水，依次向下、右、上、右、下、下，最后朝右出水。')
  q('#pipeReset').onclick=()=>{map=[6,12,9,6,3,10,9,10,6];redraw()}
  say('点一下，顺时针转四分之一圈。青色表示药汤已经流到这里。');redraw()
 }else if(id==='pull'){
  render('<div class="taut"><i></i><b></b></div><div class="mini"><button id="slow">放慢节奏</button><button id="pull" data-continue>拉绳　0 / 3</button></div>')
  let score=0
  const needle=q('.taut b')
  q('#slow').onclick=()=>{clean=false;needle.style.animationDuration='3.6s';q('#slow').textContent='已放慢'}
  q('#pull').onclick=()=>{
   const f=needle.getBoundingClientRect(),bar=q('.taut').getBoundingClientRect()
   const u=(f.left+f.width/2-bar.left)/bar.width
   if(u>.338&&u<.662){score++;say('绳子收紧了！');q('#pull').textContent='拉绳　'+score+' / 3'}
   else {clean=false;say('再等等，金色指针经过绿色区域时用力。')}
   if(score===3)ok('车轮和一长串废物被拖了出来。原来客人是一位河神！他留下了一颗苦丸。')
  }
  say('指针经过中间的绿色区域时按 E 或点「拉绳」，合力拉三次。')
 }else if(id==='weave'){
  const seq=[0,2,0,2,0,2],dyes=['枣红','藕紫','浅金'],cols=['#a8423d','#94668c','#d1a759']
  const goal=[0,1,2],pattern=seq.map(i=>{const k=goal[i];goal[i]=goal[1];goal[1]=k;return k})
  let yarn=[0,1,2],step=0
  render('<div class="braid"></div><div class="threads"></div><div class="mini"><button id="weaveReset">拆开重编</button></div>')
  function draw(){
   q('.braid').innerHTML=pattern.map((k,i)=>'<span style="--dye:'+cols[k]+'" class="'+(i<step?'woven':i===step?'nextThread':'')+'">'+dyes[k]+'</span>').join('')
   q('.threads').innerHTML=yarn.map((k,i)=>'<button style="--dye:'+cols[k]+'" data-yarn="'+i+'" '+(i===1?'disabled':'')+'>'+dyes[k]+(i===1?' · 中':'')+'</button>').join('')
   all('[data-yarn]').forEach((el,i)=>el.onclick=()=>{
    if(yarn[i]!==pattern[step]){clean=false;say('看看上方框住的颜色，把那股线压到中间。');return}
    ;[yarn[i],yarn[1]]=[yarn[1],yarn[i]];step++
    if(step===seq.length)ok('三股丝线编成了一根发绳。小鼠把最后一个结系紧了。')
    else {draw();say('下一股用'+dyes[pattern[step]]+'。')}
   })
  }
  q('#weaveReset').onclick=()=>{clean=false;step=0;yarn=[0,1,2];draw();say('从枣红开始。')}
  say('照上方花样从左向右，依次点两侧的线，把它压到中间。');draw()
 }
}

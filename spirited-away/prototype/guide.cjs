// Build the eighth-edition travel guide from the existing illustrated
// walkthrough. New illustrations are actual game frames from the QA runs.
const fs=require('node:fs'),path=require('node:path')
process.chdir(path.resolve(__dirname,'..'))
const source='output/第七版-旅途手记.html',dest='output/第八版-旅途手记.html'
const img=name=>'data:image/jpeg;base64,'+fs.readFileSync('.cache/v8-'+name+'.jpg').toString('base64')
const score='data:audio/mpeg;base64,'+fs.readFileSync('output/第八版-逐灯.mp3').toString('base64')
const features=`<section id="extras">
<div class="v8tabs"><button data-page="0">海原灯赛</button><button data-page="1">油屋夜班</button><button data-page="2">旅途新玩法</button></div>
<div class="v8content">
<div><img src="${img('desk-dock')}" alt="夕阳下的纸舟与三条竞渡航线"><audio controls preload="none" aria-label="逐灯 · 三条航线的配乐选段" src="${score}"></audio><small>试听《逐灯》　暮潮 / 月渡 / 朝岚</small></div>
<div><h2><span>按 L 或点「灯赛」</span>先抢金灯，还是留下护盾？</h2>
<p>第一次选「暮潮」和青竹舟。纸舟自动前进，左右滑动或点箭头换道。键盘用 A、D 或方向键，按空格或点「乘风」消耗两格能量加速。</p>
<p>金灯值 100 分，蓝灯值 40 分并补一格能量。连击让下一盏灯多值 10 分，最多加 80。乘风时每盏再加 80，漏灯会断连。撞礁时先消耗一层护盾，再用一格能量抵挡。两样都用尽才会减速、断连。</p>
<details class="answer"><summary>选船、对手与回放</summary><div class="solution">青竹有两层免费护盾。赤鲤的乘风能从 3 秒延长到 4.5 秒。白鹭从第 5 连起，每盏金灯再得 40 分。单人先追领航舟，之后追本机最佳。轮赛时一号完赛后把设备交给二号，两人使用相同的船和航线。按总分排名，同分看用时。点「排行」可回放前五名的航迹，支持半速、原速和双倍速。每日航线按北京时间零点更新。</div></details>
</div></div>
<div class="v8content" hidden>
<div class="phonePair"><img src="${img('chrome-shift')}" alt="三位客人等候入浴"><img src="${img('chrome-intro')}" alt="手机端林间隧道起点"></div>
<div><h2><span>按 Y 或点「手记」里的油屋夜班</span>只剩最后一份药草</h2>
<p>柜台前有三位客人。先看谁快等不及了，再看每位客人需要多少煤和药草。每回合接待一位，或停下来补一次货。客人等不及离开，每位扣 5 点口碑。</p>
<p>连续接待的第二、三、四位分别多得 2、4、6 点，此后每位多得 6 点。补货打断连客。别忘了看下一位客人的需求。</p>
<details class="answer"><summary>怎么少浪费一次补货？</summary><div class="solution">煤和药草各能存 8 份。添煤或采药单项加 4，备货两样各加 2。只缺一种时先单补，一种接近上限时避免混补。第十二回合结束后，点「同局再试」可以用另一种接待顺序挑战原来的客人。中途关掉面板，下次还可接班。</div></details></div></div>
<div class="v8content" hidden>
<div><img src="${img('desk-story')}" alt="林间隧道的光影与路标"></div>
<div><h2><span>画质 · 声音 · 操作</span>在隧道前停一会儿</h2>
<p>在一般探索路段，点金色路标朝向目标，长按向路标走，松手就停。触屏上双指捏合可调整远近。点右上角菜单选自动、流畅或精细画质。</p>
<p>点扬声器或按 O，自选七首配乐中的一首。可以拖动进度，也可以切回跟随剧情。灯赛的《逐灯》会随连击、加速和航程改变，回到旅途后续播原曲。</p>
<details class="answer"><summary>第七章的青灯和金灯有什么区别？</summary><div class="solution">青灯会替你挡一次逆风。每段风羽值 50 分，每个记忆光环值 100 分。顺利避开逆风或用青灯抵挡，并且第一次就穿过光环，青灯路线多得 40 分，金灯路线多得 100 分。通关只需要找齐三段记忆。自由漫游也能练习飞行，挑战 750 分。</div></details></div></div>
</section>`
const css=`
#extras{padding:20px 4.5% 28px;background:#f5f0e4;border-bottom:1px solid var(--rule)}
.v8tabs{display:flex;gap:clamp(14px,3vw,38px);border-bottom:1px solid #d1c6ac}
.v8tabs button{padding:8px 0;font:bold 19px/1.65 var(--serif);color:var(--soft);border-bottom:3px solid transparent}
.v8tabs button[aria-pressed=true]{border-color:var(--red);color:var(--red)}
.v8content:not([hidden]){display:grid;grid-template-columns:1.07fr 1fr;gap:4%;align-items:center;margin-top:22px}
.v8content p,.v8content .solution{font-size:15px;line-height:1.84;margin-top:10px}
.v8content img{width:100%;height:auto;border-radius:5px;display:block}
.v8content h2{font-size:24px}.v8content audio{width:100%;height:38px;display:block;margin:15px 0 5px}
.v8content small{display:block;color:var(--soft);text-align:center;letter-spacing:.06em}
.v8content>div{min-width:0}.phonePair{display:flex;gap:3%;justify-content:center}.phonePair img{width:min(46%,185px)}
@media(max-width:780px){.v8content:not([hidden]){grid-template-columns:1fr;gap:20px}.v8tabs button{font-size:16px}.v8content h2{font-size:21px}.v8content p{font-size:14px}.v8content small{font-size:12px}.v8content img{max-width:480px;margin:auto}}
@media(max-width:380px){.v8tabs button{font-size:14px}}
`
const js=`<script>
const topics=[...document.querySelectorAll('.v8tabs button')]
function selectTopic(i){
 topics.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)))
 document.querySelectorAll('.v8content').forEach((el,j)=>el.hidden=i!==j)
 if(i!==0)document.querySelector('#extras audio').pause()
}
topics.forEach((button,i)=>button.onclick=()=>selectTopic(i))
selectTopic(0)
</script>`
const html=fs.readFileSync(source,'utf8').replaceAll('第七版','第八版')
 .replace('</style>',css+'</style>')
 .replace('<main>',()=>features+'<main>')
 .replace('</body>',js+'</body>')
 .replace('<a href="#story">','<a href="#extras">新玩法</a><a href="#story">')
 .replace('<dt><kbd>K</kbd>','<dt><kbd>L</kbd> <kbd>Y</kbd></dt><dd>海原灯赛 / 油屋夜班</dd><dt><kbd>K</kbd>')
 .replace('建议横屏。用左下摇杆移动','横竖屏均可。双指捏合调整镜头，用左下摇杆移动')
fs.writeFileSync(dest,html)
console.log(dest)

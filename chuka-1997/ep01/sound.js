// 第一集 · 默认播放本地动画配乐，角色配音与操作音效分轨。
(() => {
'use strict';
const score=window.KitchenAudio, voice=new Audio();
const $=s=>document.querySelector(s), query=new URLSearchParams(location.search);
const profile=window.parent!==window&&query.get('campaign')==='1'?(['1','2'].includes(query.get('profile'))?query.get('profile'):'0'):null;
const key='chuka.ep01.audio.1'+(profile===null?'':'.profile.'+profile);
const prefs={master:true,voice:true,music:true,effects:true,auto:false,level:36};
try {Object.assign(prefs, JSON.parse(localStorage.getItem(key)||'{}'))} catch {}
if(!Number.isFinite(prefs.level)||prefs.level<0||prefs.level>100)prefs.level=36;
let live=false, scene='story', paused=false, speaking=false, token=0, current='', lastEnd=null;
let index=0,tracks=[],local=false,previewing=false;
const album={
 '03':['vow','復讐の誓い'], '04':['great-wall','万里の長城'],
 '06':['mother','優しく偉大な母さん'], '07':['restaurant','菊下楼'],
 '08':['hope','明日への希望'], '17':['mystery','妖艶']
};
// 先识别曲名，再读 CD 曲号。允许只替换一部分配乐。
const titles={
 '02':/手がかり|寻找线索/, '03':/復[讐習]の誓|复仇的誓/,
 '04':/[万萬]里の?[长長]城/, '06':/優しく偉大|温柔.*母/,
 '07':/菊下[楼樓]/, '08':/明日への希望|明天的希望/, '10':/スピード|速度与技巧/,
 '13':/敵対心/, '17':/妖[艶艳豔]/, '19':/勝者はどっち/, '21':/[勝胜]利と[栄荣]光|胜利与荣光/
};
function identify(title){
 const text=title.normalize('NFKC');
 const match=Object.keys(titles).find(k=>titles[k].test(text));
 return match||text.match(/^(?:track[ _-]*)?(\d{1,2})\D/i)?.[1]?.padStart(2,'0')
}
// [场景名、曲号、合成配乐兜底、导入音轨优先顺序、起始秒数]
const cues={
 story:   ['开场','07','story',['07'],17.15],
 rival:   ['绍安挑战','03','story',['03','13','07']],
 memory:  ['回忆阿贝','06','story',['06','07']],
 market:  ['翻篮备料','08','market',['02','08']],
 kitchen: ['黄金炒饭','07','kitchen',['10','07'],0],
 tasting: ['提督试味','17','ending',['19','17','21']],
 reveal:  ['蛋衣揭晓','04','ending',['04','21']],
 ending:  ['本集结算','08','ending',['21','08'],26.6]
};
// 上一版本的本机预览仅开放美术和配音目录。沿用该地址的存档时，由新版服务提供音乐。
const bgmRoot=location.origin==='http://127.0.0.1:19771'?'http://127.0.0.1:19772/ep01/bgm/':'bgm/';
const library=Object.fromEntries(Object.entries(album).map(([id,[file,name]])=>[id,{
 url:bgmRoot+id+'-'+file+'.mp3',title:name,id
}]));
const matchScene=()=>cues[scene][3].map(id=>tracks.findIndex(t=>t.id===id)).find(n=>n>=0)??-1;
const choice=()=>local?tracks[index]:library[cues[scene][1]];
const soundOn=()=>live&&prefs.master&&!document.hidden;
const musicOn=()=>soundOn()&&prefs.music&&!previewing;
function store(){try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}}

// 每次换曲只保留当前和上一条音轨。反复点跳过也不会叠播。
// 直接播放相对路径，解压后用 file:// 打开也可工作。
let front=null,back=null,fade=0,failed=false;
function release(deck){
 if(!deck)return;
 const a=deck.el;a.onended=a.onerror=null;a.pause();
 a.removeAttribute('src');a.load()
}
function envelope(){
 cancelAnimationFrame(fade);
 if(!musicOn()||failed){
  if(front){front.el.pause();front.el.volume=0}
  release(back);back=null;return
 }
 if(!front)return;
 const a=front.el,b=back?.el;
 const from=a.volume,old=b?.volume||0;
 const to=prefs.level/100*(speaking?.40:1);
 const span=b?680:(speaking?150:400);
 const t=performance.now();
 function tick(now){
  const f=Math.max(0,Math.min(1,(now-t)/span));
  a.volume=from+(to-from)*Math.sin(f*Math.PI/2);
  if(b)b.volume=old*Math.cos(f*Math.PI/2);
  if(f<1)fade=requestAnimationFrame(tick);
  else {release(back);back=null}
 }
 fade=requestAnimationFrame(tick)
}
function failTrack(deck){
 if(deck!==front)return;
 cancelAnimationFrame(fade);
 const custom=local;
 release(front);release(back);front=back=null;
 if(custom)local=false;
 else failed=true;
 apply();window.dispatchEvent(new CustomEvent('musicerror',{detail:{custom}}))
}
function syncMusic(){
 score.music(prefs.music&&!previewing&&failed);
 if(!musicOn()||failed){envelope();return}
 const track=choice();
 if(!front||front.url!==track.url){
  release(back);back=front;
  const el=new Audio(),deck={el,url:track.url};front=deck;
  el.volume=0;
  el.onerror=()=>failTrack(deck);
  el.onended=()=>{if(deck===front&&local)select(index+1)};
  el.src=deck.url;
  if(!local&&cues[scene][4])el.currentTime=cues[scene][4];
 }
 const deck=front;
 deck.el.loop=!local||tracks.length===1||index===matchScene();
 if(deck.el.paused){
  deck.el.play().catch(err=>{
   if(deck!==front||err.name==='AbortError'||err.name==='NotAllowedError')return;
   failTrack(deck)
  });
 }
 envelope()
}
function duck(on){
 if(speaking===on)return;
 speaking=on;score.duck(on);envelope();
 document.getElementById('game').classList.toggle('talking',on)
}
function apply(){
 score.music(prefs.music&&!previewing&&failed);
 score.effects(prefs.effects);
 score.setEnabled(soundOn());score.scene(cues[scene][2]);
 if(!soundOn()||!prefs.voice)stop();
 syncMusic();store()
}
function stop(){
 token++;voice.pause();voice.onended=voice.onerror=null;lastEnd=null;duck(false)
}
function say(id,done){
 stop();current=id;lastEnd=done;
 if(!prefs.master||!prefs.voice||!id||document.hidden||paused){done?.(false);return}
 let n=token;voice.src='voice/'+id+'.mp3?v=2';voice.volume=.98;
 function finish(ok){
  if(n!==token)return;
  token++;lastEnd=null;voice.onended=voice.onerror=null;duck(false);done?.(ok)
 }
 voice.onended=()=>finish(true);voice.onerror=()=>finish(false);
 duck(true);voice.play().catch(()=>finish(false))
}
function set(name,value){
 prefs[name]=value;
 if(!prefs.master||name==='music')closePreview();
 if(name==='voice'&&value||name==='music'&&value||name==='effects'&&value)prefs.master=true;
 if(name==='music'&&value)failed=false;
 apply()
}
function pause(b){
 paused=b;
 if(paused)voice.pause();
 else if(speaking&&prefs.voice&&prefs.master&&current&&!document.hidden)voice.play().catch(()=>{const f=lastEnd;stop();f?.(false)})
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){voice.pause();score.setEnabled(false);closePreview();envelope()}
 else{apply();pause(paused)}
});
function select(n){
 if(!tracks.length)return;
 index=n%tracks.length;local=true;failed=false;
 closePreview();apply()
}
function add(files){
 const audio=[...files].filter(f=>f.type.startsWith('audio/')||/\.(mp3|m4a|wav|ogg|aac|flac|opus)$/i.test(f.name));
 if(!audio.length)return false;
 tracks.forEach(t=>URL.revokeObjectURL(t.url));
 tracks=audio.map(f=>({title:f.name,id:identify(f.name),url:URL.createObjectURL(f)}));
 prefs.music=true;prefs.master=true;select(Math.max(0,matchScene()));return true
}
function closePreview(){
 const el=$('#player');el.innerHTML='';el.hidden=true;previewing=false
}
function preview(meta){
 const el=$('#player');closePreview();
 previewing=true;apply();el.hidden=false;
 el.innerHTML=`<div><a href="${meta.link}" target="_blank" rel="noreferrer">原版${meta.what} · ${meta.name} ↗</a><button data-do="closePreview" aria-label="关闭试听">×</button></div>
  <iframe title="Apple Music 试听 ${meta.name}" height="150" allow="autoplay *; encrypted-media *; fullscreen *" sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-top-navigation-by-user-activation" src="${meta.embed}"></iframe>`
}
window.Sound={
 profile,
 prefs,stop,say,duck,set,add,select,pause,preview,closePreview,
 begin(){if(!live){live=true;apply()}else if(musicOn()&&front?.el.paused)syncMusic()},
 scene(v){
  if(scene===v||!Object.hasOwn(cues,v))return;
  scene=v;failed=false;score.scene(cues[scene][2]);
  const n=matchScene();
  if(local&&n!==-1)index=n;
  syncMusic()
 },
 play(k){if(live&&prefs.master&&prefs.effects)score.play(k)},
 resetMusic(){local=false;set('music',true)},
 get label(){return failed?'备用配乐':local?choice().title:choice().id+' · '+choice().title},
 get cue(){return cues[scene][0]},
 volume(value){prefs.level=Math.max(0,Math.min(100,value));envelope();store()},
 get local(){return local}, get tracks(){return tracks}, get index(){return index},
 get speaking(){return speaking}
};
})();

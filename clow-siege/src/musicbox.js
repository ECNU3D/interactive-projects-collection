import {tracks} from './sound.js'
import {arrangements,Arranged,arrangementCredits} from './arranged.js'
const scenes={menu:'标题',choose:'契约',map:'夜行地图',garden:'樱花庭院',reward:'收服',win:'希望结局',lose:'失守',elite:'精英挑战',stage0:'影灵潮',stage1:'月下猎场',stage2:'深绿回廊',stage3:'风之桥',stage4:'双生钟楼',stage5:'苍蓝雾海',stage6:'月之审判',stage7:'无之领域'}
export class MusicBox{
 constructor(score,memory){
  this.score=score;this.memory=memory
  this.arr=new Arranged(score)
  this.selected=null;this.location='menu';this.library='auto'
  this.mapping={menu:'B04',choose:'B48',map:'B01',garden:'B22',win:'B16',stage0:'B26',stage1:'B30',stage2:'B27',stage4:'B42',stage6:'B43',stage7:'B28',reward:'B32'}
 }
 scene(key){
  this.location=key;this.selected=null
  this.sync()
 }
 expected(key){
  if(this.memory.original)return key
  const favorite=this.memory.songs?.[key];if(arrangements[favorite]||tracks[favorite])return favorite
  return arrangements[this.mapping[key]]?this.mapping[key]:key
 }
 sync(){
  const id=this.selected??this.expected(this.location),midi=!!arrangements[id]
  if(midi){this.score.external(true);if(this.score.ctx&&this.memory.sound)this.arr.play(id)}
  else{this.arr.stop();this.score.scene(id);this.score.external(false)}
  this.playing=id
 }
 unlock(){
  const old=this.score.ctx;this.score.unlock()
  if(!old&&this.score.ctx)this.sync()
 }
 label(){return arrangements[this.playing]||tracks[this.playing]||''}
 panel(btn){
  const m=this.memory,range=(k,t)=>'<label>'+t+'<input type="range" min="0" max="100" data-volume="'+k+'" value="'+m[k]+'"><b id="v'+k+'">'+m[k]+'%</b></label>'
  const library=this.library
  const tabs=['auto','score','midi'].map((k,i)=>btn('shelf-'+i,['场景配乐','原创曲','本地编曲'][i],'tab '+(k===library?'on':''))).join('')
  const list=library==='midi'?Object.keys(arrangements):Object.keys(scenes)
  return '<div class="bookH"><h2>星夜音乐盒</h2>'+tabs+'</div>'+
  '<div class="jukebox"><div class="mix"><div class="disc '+(m.sound?'':'off')+'"><span class="crest"></span></div>'+
  '<b>'+this.label()+'</b><p>'+(this.selected?'试听中 · 关闭后回到场景曲':scenes[this.location]+'　·　'+(arrangements[this.playing]?'本地 MIDI 编曲':'原创配乐'))+'</p>'+
  btn('pin',m.songs?.[this.location]===this.playing?'恢复默认曲目':'设为「'+scenes[this.location]+'」配乐','tab')+
  range('bgm','配乐')+range('sfx','音效')+
  '<div>'+btn('audio',m.sound?'静音':'开启声音','tab')+btn('calm',m.calm?'恢复震动':'减少震动','tab')+'</div></div>'+
  '<div class="musicRight"><div class="musicList">'+list.map((key,i)=>{
    let id=library==='auto'?this.expected(key):key
    return btn('listen-'+id,'<em>'+(this.playing===id?'♫':String(i+1).padStart(2,'0'))+'</em><span>'+ (arrangements[id]||tracks[id])+'</span><small>'+(library==='auto'?scenes[key]:arrangements[id]?'MIDI':scenes[key])+'</small>','song '+(this.playing===id?'playing':''))
   }).join('')+'</div><div class="musicPrefs">'+btn('mix-0','场景混播','tab '+(!m.original?'on':''))+btn('mix-1','仅原创','tab '+(m.original?'on':''))+'</div>'+
   '<p>'+(arrangements[this.playing]?'MIDI　·　'+(arrangementCredits[this.playing]||'未署名'):'原创配乐　·　随战况变化')+'</p></div></div>'
 }
}

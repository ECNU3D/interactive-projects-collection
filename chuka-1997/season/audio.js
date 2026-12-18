(() => {
'use strict';
const bgms={inn:'07-restaurant',vow:'03-vow',memory:'06-mother',road:'04-great-wall',danger:'17-mystery',hope:'08-hope'};
let prefs={},played=false,current='',track,voice,fading=new Map(),sleep=false,restore=false;
const fx=window.KitchenAudio;
fx.music(false);
function play(a){return a.play().catch(()=>{})}
function fade(a,level,stop=false){
 if(!a)return;
 clearInterval(fading.get(a));
 const start=performance.now(),from=a.volume;
 const id=setInterval(()=>{
  const t=Math.min(1,(performance.now()-start)/390);
  a.volume=Math.max(0,Math.min(1,from+(level-from)*t));
  if(t===1){clearInterval(id);fading.delete(a);if(stop)a.pause()}
 },25);
 fading.set(a,id)
}
function sync(){
 const on=played&&!sleep&&!prefs.mute;
 fx.effects(!!prefs.fx);
 fx.setEnabled(on&&prefs.fx);
 if(!track)return;
 if(on&&prefs.music){
  if(track.paused)play(track);
  fade(track,voice ? .25*.45 : .25)
 }else{track.pause();clearInterval(fading.get(track));fading.delete(track)}
}
function activate(){if(played)return;played=true;sync()}
function tune(name){
 if(name===current){sync();return}
 if(track)fade(track,0,true);
 current=name;track=null;
 if(name){
  track=new Audio('../ep01/bgm/'+bgms[name]+'.mp3');track.loop=true;track.volume=0;
 }
 sync()
}
function stop(){
 if(voice){voice.onended=voice.onerror=null;voice.pause();voice=null;restore=false;sync()}
}
function say(src,done){
 stop();
 if(!prefs.voice||prefs.mute||sleep)return false;
 const v=voice=new Audio(src);
 function finish(){if(v!==voice)return;stop();done?.()}
 v.onended=finish;v.onerror=finish;sync();v.play().catch(finish);return true
}
function configure(obj){
 prefs=obj;
 if(prefs.mute||!prefs.voice)stop();
 if(prefs.mute||!prefs.music)for(const a of fading.keys())a.pause();
 sync()
}
function pause(flag){
 if(sleep===flag)return;sleep=flag;
 if(flag){restore=!!voice&&!voice.paused;voice?.pause();for(const a of fading.keys())a.pause()}
 else if(voice&&restore)play(voice);
 sync()
}
function sound(k){if(!sleep&&!prefs.mute&&prefs.fx)fx.play(k)}
window.Orchestra={tune,say,stop,configure,pause,sound,activate,get speaking(){return !!voice}};
})();

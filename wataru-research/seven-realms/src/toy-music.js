// Toy 版的配乐播放。手机上 <audio> 的音量不能用脚本调，淡入淡出会失效，
// 所以改用 Web Audio 播放，对外的用法和 <audio> 元素一致。
import {bytes} from './files.js'
const ready=new Map()
function decode(ac,id){
 let p=ready.get(id)
 if(!p){p=bytes(id+'.mp3').then(b=>ac.decodeAudioData(b));p.catch(()=>ready.delete(id));ready.set(id,p)
  // 解码后的曲子占内存，只留最近三首
  while(ready.size>3)ready.delete(ready.keys().next().value)}
 return p
}
export function track(id,context){
 let buf=null,node=null,gain=null,from=0,begun=0,vol=0,loop=false,want=false,busy=false,gone=false
 const a={ended:false,onended:null,
  get paused(){return !want},
  get duration(){return buf?.duration||0},
  get currentTime(){const ac=context();return node&&ac?(from+ac.currentTime-begun)%(buf.duration||1):from},
  set currentTime(v){from=v;if(node){stop();begin()}},
  get volume(){return vol},set volume(v){vol=v;if(gain)gain.gain.value=v},
  get loop(){return loop},set loop(v){loop=v;if(node)node.loop=v},
  set src(_){gone=true;want=false;stop()},
  play(){want=true;a.ended=false;begin();return Promise.resolve()},
  pause(){if(node)from=a.currentTime;want=false;stop()}
 }
 function stop(){if(!node)return;node.onended=null;try{node.stop()}catch{}node.disconnect();node=null}
 function begin(){
  const ac=context();if(!ac||!want||node||gone||busy)return
  if(!buf){busy=true;decode(ac,id).then(b=>{buf=b},()=>{want=false}).finally(()=>{busy=false;begin()});return}
  if(!gain){gain=ac.createGain();gain.connect(ac.destination)}
  gain.gain.value=vol;node=ac.createBufferSource();node.buffer=buf;node.loop=loop;node.connect(gain)
  node.onended=()=>{node=null;from=0;want=false;a.ended=true;a.onended?.()}
  begun=ac.currentTime;node.start(0,from)
 }
 return a
}

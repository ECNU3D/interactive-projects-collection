// Recorded lines, one small file each beside the page (tools/voices.py). They are
// fetched when first needed; without them the game still shows every line as text.
// Lines go through the game's own audio context: iPhones refuse sound elements that
// start without a tap, and ignore their volume. A page opened from disk cannot
// fetch, so it falls back to a plain sound element.
export function Voices(){
 let now=null,level=.9,shout=null,ctx=null,out=null,turn=0
 const plain=globalThis.location?.protocol==='file:',kept=new Map()
 const fetched=id=>{
  if(!kept.has(id)){
   if(kept.size>24)kept.delete(kept.keys().next().value)
   kept.set(id,fetch('./voice/'+id+'.mp3').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>ctx.decodeAudioData(b,ok,no))).catch(e=>{kept.delete(id);throw e}))
  }
  return kept.get(id)
 }
 function stop(){turn++;if(now){const a=now;now=null;a.halt()}shout?.(false)}
 const ended=a=>{if(now===a){now=null;shout?.(false)}}
 function element(id){
  const a=new Audio('./voice/'+id+'.mp3');a.volume=level;now={halt:()=>a.pause(),level:v=>a.volume=v};const me=now;shout?.(true)
  a.onended=a.onerror=()=>ended(me);a.play().catch(()=>ended(me))
 }
 return {
  use(context){if(ctx===context)return;ctx=context;out=ctx.createGain();out.gain.value=level;out.connect(ctx.destination)},
  level(v){level=v;if(out)out.gain.value=v;now?.level?.(v)},stop,busy:()=>!!now,
  // Lower the music while someone is talking.
  duck(f){shout=f},
  say(id){
   stop();if(!level||!window.Audio)return
   if(plain||!ctx)return element(id)
   const mine=turn
   fetched(id).then(buffer=>{
    // The player has moved on, or the page is in the background.
    if(mine!==turn||ctx.state!=='running')return
    const a=ctx.createBufferSource(),me={halt:()=>{try{a.stop()}catch{}}};a.buffer=buffer;a.connect(out);a.onended=()=>ended(me);now=me;shout?.(true);a.start()
   }).catch(()=>{})
  }
 }
}

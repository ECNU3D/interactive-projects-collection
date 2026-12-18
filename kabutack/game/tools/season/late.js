// Public controls only. All waits refer to the running game's own clock.
async function press(a,points){for(const p of points)await a.tap(...p)}
async function after(a,dt){await a.at((await a.time())+dt)}
export default {
  35:async a=>{
    await a.at(2.04);await a.tap(425,342);
    for(const dt of [2.97,2.8]){await after(a,dt);await a.tap(425,342)}
    await after(a,1.2);
  },
  36:a=>press(a,[0,2,4,3,2,1,3,4,1,0].map(i=>[i*148+183,453])),
  37:a=>press(a,[[181,102],[479,111],[783,120],[356,406]]),
  38:a=>press(a,[0,1,0,0,1,1].map(i=>[295+i*370,464])),
  39:async a=>{
    for(const p of [[218,420],[333,308],[466,390],[574,258],[715,346],[852,219]]){
      const t=await a.time();if(t%4.4>=2.34)await a.at(t+4.47-t%4.4);
      await a.tap(...p);
    }
  },
  40:async a=>{
    for(const p of [[120,188],[220,151],[418,150],[418,377],[608,377],[608,181],[836,173],[862,156]]){
      if(await a.done())break;
      await a.tap(...p);await after(a,.43)
    }
  },
  41:a=>press(a,[0,6,8,11].map(i=>[122+i%4*143,126+Math.floor(i/4)*148])),
  42:async a=>{
    await press(a,[[291,450],[643,450],[820,456]]);await after(a,.96);
    await press(a,[[643,450],[643,450],[643,450],[820,456]]);await after(a,.96)
  },
  43:async a=>{
    for(const k of [2,3,3,4,3,3]){await a.tap(615+115*(k-2),410);await after(a,k/8+.07)}
  },
  44:async a=>{
    for(const k of [0,2,0,1,0]){await a.tap(230+248*k,466);await after(a,.73)}
  },
  45:a=>press(a,[0,0,1,2,2].map(i=>[185+i*295,454])),
  46:async a=>{
    await a.at(1.77);await a.tap(316,239);
    await after(a,2.18);await a.tap(319,345);
    await after(a,2.07);await a.tap(320,153);await after(a,.7)
  },
  47:a=>press(a,[1,0,2,1,0].map(i=>[189+i*291,349])),
  48:a=>press(a,[4,11,28,23].map(i=>[98+i%6*103,72+Math.floor(i/6)*99])),
  49:async a=>{
    for(const f of [[0,1,1,2],[0,0,1,2,2]]){
      await a.tap(703,431);await press(a,f.map(i=>[710,183+i*83]));await a.tap(796,445);
    }
  },
  50:a=>press(a,[[90,155],[836,112],[390,155],[660,277],[190,253],[836,277],[90,351],[660,445],[390,351]]),
  51:a=>press(a,[[333,86],[550,254],[335,440],[110,254],[550,254],[686,425],
    [235,90],[373,263],[238,435],[86,269],[373,263],[527,92],[666,269],[526,435],[373,263],[666,269],[671,84]])
}

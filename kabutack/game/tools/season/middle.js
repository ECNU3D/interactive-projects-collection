// Click-only walkthroughs. Waits track the playfield's own clock.
async function taps(a,points){for(const [x,y] of points)await a.tap(x,y)}
const hold=async(a,t)=>a.at(await a.time()+t);
export default {
 18:a=>taps(a,[4,5,1,0,3,2].map(i=>[197+i%3*280,336+122*Math.floor(i/3)])),
 19:async a=>{
   await a.tap(330,447);
   for(const i of [2,1,1,0,1,2,0]){await hold(a,1.02);await a.tap(330+i*150,447)}
 },
 20:a=>taps(a,[2,4,0,5,1,3].map(i=>[101+(i>=3?532:0)+113*(i%3),454])),
 21:a=>taps(a,[5,0,1,2,7,12,13,14,9,4].map(i=>[132+i%5*174,135+Math.floor(i/5)*148])),
 22:async a=>{
   for(const [i,j] of [[1,0],[0,1],[2,0]]){
     await a.tap(105+i*138,400);await a.tap(625+j*222,400);
     if(i!==2)await hold(a,.75);
   }
   await a.wait(900);
 },
 23:async a=>{
   for(const [x,y] of [[202,115],[701,115],[720,330]]){
     await a.tap(x,y);await a.tap(835,465);
     if(y!==330)await hold(a,.66);
   }
   await a.wait(850);
 },
 24:async a=>{
   let sum=0;
   for(const load of [3,4,2,5,4,3,5]){
     while(sum+load>8){await a.tap(283,480);sum=Math.max(0,sum-4)}
     await a.tap(677,480);sum+=load;
   }
 },
 25:a=>taps(a,[3,2,8,4,6,1,7,9].map(n=>[598+(n-1)%3*121,262+94*Math.floor((n-1)/3)])),
 26:async a=>{
   await a.tap(480,474);await hold(a,2.5);await a.tap(480,276);
   await a.tap(480,474);await hold(a,4.1);await a.tap(188,276)
 },
 27:a=>taps(a,[1,2,0,1,0,2,1].map(i=>[236+244*i,489])),
 28:a=>taps(a,[0,2,5,6].map(i=>[144+i*112,333])),
 29:a=>taps(a,[[1,2],[1,1],[2,1],[3,1],[3,0]].map(([x,y])=>[149+x*149,112+y*154])),
 30:a=>taps(a,[0,1,2,1,0,2,1].map(i=>[198+279*i,472])),
 31:async a=>{
   const t=await a.time(),phase=t%2.9;
   const when=phase<.59 ? .6 : phase<2.27 ? 2.28 : 3.5;
   await a.at(t-phase+when);
   await a.tap(778,445);
   for(const f of [.63,.36,.57,.47]){await hold(a,1.45*f-.04);await a.tap(778,445)}
 },
 32:a=>taps(a,[3,2,1,2,3,1,1,2,3].map(i=>[239+(i-1)*241,467])),
 33:async a=>{
   for(const [x,y] of [[845,183],[178,456],[118,278]]){await a.tap(480,457);await hold(a,1.67);await a.tap(x,y)}
 },
 34:a=>taps(a,[0,1,4,7,3,10,11,9,2,6,5,8].map(i=>[116+i%6*146,337+Math.floor(i/6)*133]))
};

// Browser walkthrough of episodes 2–17. Coordinates are in the game canvas.
async function press(a,ps){for(const p of ps)await a.tap(...p)}
export default {
  2:a=>press(a,[[230,317],[480,197],[730,79],[480,317],[480,197],[230,79]]),
  3:a=>press(a,[[174,180],[174,180],[390,180],[606,180],[606,418],[174,180],[390,180],[606,180],[606,180],[174,418]]),
  4:a=>press(a,[1,1,0,1,0,0].map(k=>[k?713:247,461])),
  5:a=>press(a,[0,1,0,1,1,2,2,1,0].map(k=>[275+k*205,296])),
  6:async a=>{for(const part of [[0,2,1,3],[3,1,0,2,1]]){await a.tap(730,480);await press(a,part.map(i=>[250,246+64*i]))}},
  7:a=>press(a,[1,0,4,1,2,3,1,3,0].map(i=>[150+165*i,430])),
  8:a=>press(a,[[648,439],[144,163],[312,439],[816,163]]),
  9:async a=>{await a.tap(568,456);await a.tap(755,456);await a.wait(1250);await a.tap(568,456);await a.tap(568,456);await a.tap(755,456);await a.wait(1250)},
  10:async a=>{
    // The next exposed plate is available every 1.55 game seconds.
    let step=Math.floor((await a.time())/1.55)+1;
    for(let k=0;k<5;k++,step++){
      await a.at(step*1.55+.15);
      await a.tap(480+192*Math.sin(step*Math.PI*2/7),289-168*Math.cos(step*Math.PI*2/7));
    }
    await a.tap(480,289);
  },
  11:a=>press(a,[0,1,3,1,2,3,0,2,3].map(k=>[140+205*k,451])),
  12:a=>press(a,[0,2,4,7,8,11].map(i=>[151+i%4*163,149+Math.floor(i/4)*140])),
  13:a=>press(a,[1,6,2,0,8,4].map(i=>[151+i%5*164,345+88*Math.floor(i/5)])),
  14:a=>press(a,[1,0,2,0,2,1].map((v,i)=>[480+(v+1)*113,130+i%3*114])),
  15:a=>press(a,[0,5,2,4,0,1].map(k=>[133+99*k,420])),
  16:a=>press(a,[0,3,2,0,1,2,3,1].map(k=>[203+187*k,362])),
  17:a=>press(a,[1,2,3,0,1,2,3,0,2].map(k=>[662+k%2*166,332+108*Math.floor(k/2)]))
};

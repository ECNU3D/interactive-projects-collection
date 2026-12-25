// Bagh-Chal, the Nepali board game: 4 tigers against 20 goats on a 5x5 board.
// Points are numbered 0-24. A line runs along rows and columns everywhere and
// along the diagonals through points whose row and column add up to an even number.
export const links=[],jumps=[]
for(let p=0;p<25;p++){
 const x=p%5,y=p/5|0;links[p]=[];jumps[p]=[]
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
  if(dx&&dy&&(x+y)%2)continue
  const on=(k)=>x+dx*k>=0&&x+dx*k<5&&y+dy*k>=0&&y+dy*k<5
  if(on(1))links[p].push(p+dx+5*dy)
  if(on(2))jumps[p].push([p+dx+5*dy,p+2*dx+10*dy])
 }
}
export const LOST=5
export const start=()=>{const at=Array(25).fill(0);for(const p of [0,4,20,24])at[p]=2;return {at,hand:20,eaten:0,turn:1}} // 1 goat, 2 tiger
export function tigerMoves(g){
 const out=[]
 for(let p=0;p<25;p++)if(g.at[p]===2){for(const q of links[p])if(!g.at[q])out.push([p,q]);for(const [m,q] of jumps[p])if(g.at[m]===1&&!g.at[q])out.push([p,q,m])}
 return out
}
export function goatMoves(g){
 const out=[]
 if(g.hand){for(let p=0;p<25;p++)if(!g.at[p])out.push([-1,p]);return out}
 for(let p=0;p<25;p++)if(g.at[p]===1)for(const q of links[p])if(!g.at[q])out.push([p,q])
 return out
}
export const moves=g=>g.turn===1?goatMoves(g):tigerMoves(g)
export function play(g,[from,to,over]){
 const at=[...g.at];at[to]=g.turn;if(from>=0)at[from]=0;if(over!==undefined)at[over]=0
 return {at,hand:g.hand-(from<0?1:0),eaten:g.eaten+(over!==undefined?1:0),turn:3-g.turn}
}
// '' while playing, otherwise who won.
export const winner=g=>g.eaten>=LOST?'tiger':!tigerMoves({...g,turn:2}).length?'goat':g.turn===1&&!goatMoves(g).length?'tiger':''
function worth(g){
 const w=winner(g);if(w)return w==='tiger'?900:-900
 let free=0,shut=0,hang=0
 for(let p=0;p<25;p++)if(g.at[p]===2){const n=links[p].filter(q=>!g.at[q]).length,j=jumps[p].filter(([m,q])=>g.at[m]===1&&!g.at[q]).length;free+=n;hang+=j;if(!n&&!j)shut++}
 return g.eaten*70+free*1.6+hang*(g.turn===2?22:7)-shut*24
}
function search(g,depth,a,b){
 if(!depth||winner(g))return worth(g)
 const max=g.turn===2;let best=max?-1e9:1e9
 for(const m of moves(g)){
  const v=search(play(g,m),depth-1,a,b)
  if(max){if(v>best)best=v;if(v>a)a=v}else{if(v<best)best=v;if(v<b)b=v}
  if(a>=b)break
 }
 return best
}
// The opponent looks `depth` moves ahead and now and then picks the second best.
export function pick(g,depth=2,random=Math.random){
 const sign=g.turn===2?1:-1,list=moves(g).map(m=>({m,v:sign*search(play(g,m),depth-1,-1e9,1e9)+random()*1.5})).sort((x,y)=>y.v-x.v)
 return (random()<.14&&list[1]&&list[0].v-list[1].v<30?list[1]:list[0])?.m
}

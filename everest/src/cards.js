// Callbreak as played at base camp, cut to five cards: four players, spades are
// trumps, follow suit, beat the trick when you can. Pure logic.
export const suits=['♠','♥','♣','♦'],names={11:'J',12:'Q',13:'K',14:'A'}
export const label=c=>suits[c.s]+(names[c.v]||c.v)
export function deal(random=Math.random){
 const deck=[];for(let s=0;s<4;s++)for(let v=2;v<=14;v++)deck.push({s,v})
 for(let i=51;i>0;i--){const j=Math.floor(random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 const hands=[0,1,2,3].map(k=>deck.slice(k*5,k*5+5).sort((a,b)=>a.s-b.s||b.v-a.v))
 return {hands,table:[],lead:Math.floor(random()*4),won:[0,0,0,0],over:false}
}
const beats=(a,b)=>a.s===b.s?a.v>b.v:a.s===0
export function best(table){let k=0;for(let i=1;i<table.length;i++)if(beats(table[i].c,table[k].c))k=i;return table[k]}
export function legal(g,p){
 const h=g.hands[p];if(!g.table.length)return h
 const led=g.table[0].c.s,top=best(g.table).c,same=h.filter(c=>c.s===led)
 const pool=same.length?same:h.filter(c=>c.s===0).length?h.filter(c=>c.s===0):h
 const up=pool.filter(c=>beats(c,top));return up.length?up:pool
}
export const turnOf=g=>(g.lead+g.table.length)%4
export function play(g,p,c){
 const h=g.hands[p],i=h.findIndex(x=>x.s===c.s&&x.v===c.v);h.splice(i,1);g.table.push({p,c})
 if(g.table.length<4)return null
 const w=best(g.table).p;g.won[w]++;return w
}
export function clear(g,w){g.table=[];g.lead=w;g.over=!g.hands[0].length}
export function pick(g,p){
 const all=legal(g,p),low=[...all].sort((a,b)=>(a.s===0)-(b.s===0)||a.v-b.v)
 if(!g.table.length){const high=all.filter(c=>c.v>=13);return high[0]||low[0]}
 // Win cheaply when playing last, otherwise only with a strong card.
 const top=best(g.table).c,win=low.filter(c=>beats(c,top))
 return win.length&&(g.table.length===3||win[win.length-1].v>=12)?(g.table.length===3?win[0]:win[win.length-1]):low[0]
}

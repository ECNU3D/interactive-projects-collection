// Simulation uses 60 Hz ticks. A ghost is a tiny input log, independent
// of rendering, the player's frame rate, and the browser's audio clock.
export const boats=[
 {name:'青竹',color:'#218c85',detail:'自带两次护盾，撞礁也能保住连击。'},
 {name:'赤鲤',color:'#c94d36',detail:'乘风延长到 4.5 秒，适合连续抢灯。'},
 {name:'白鹭',color:'#6d63ad',detail:'从第 5 连起，每盏金灯再得 40 分。'}
]
export const titles=['暮潮','月渡','朝岚','每日']
const random=seed=>()=>((seed=seed*16807%2147483647)/2147483647)
export function course(index,now=Date.now()){
 const daily=index===3, date=new Date(now+8*3600000).toISOString().slice(0,10)
 const seed=daily?Number(date.replaceAll('-','')):[8408,2144,6742][index]
 const theme=daily?seed%3:index, difficulty=daily?1:index
 const count=[34,46,58][difficulty], pace=[14,16,18][difficulty]
 const rng=random(seed), rows=[]
 let lane=1, at=36
 for(let i=0;i<count;i++){
  // A suggested line always moves at most one lane, even at full speed.
  // Side routes offer either fuel or a more valuable gold lamp.
  let step=i<2?0:(rng()>.47-difficulty*.11?(rng()>.5?1:-1):0)
  if(lane+step<0||lane+step>2)step*=-1
  lane+=step
  const cells=['','',''],fuel=i===1||i%5===3||rng()<.13
  // A predictable gold, blue introduction on every course.
  cells[lane]=i>0&&fuel?'blue':'gold'
  const alternate=(lane+(rng()<.5?1:2))%3
  if(i>=2&&rng()<.54)cells[alternate]=fuel?'gold':'blue'
  else if(i>=4&&rng()<.32+difficulty*.21)cells[alternate]='rock'
  if(i>=3&&rng()<.51+difficulty*.21)cells[3-lane-alternate]='rock'
  rows.push({at,cells,lane})
  at+=Math.round((18.5+2*rng()-2*i/count-difficulty*.8)*10)/10
 }
 return {index,id:daily?'day-'+date:'course'+index,theme,seed,pace,rows,
  name:daily?date.slice(5).replace('-','/')+' · '+titles[theme]:titles[index],
  grade:['入门','进阶','高手'][difficulty],length:Math.round(at+5),count}
}
export const medals=['完赛','铜章','银章','金章']
export const tiers=[65,120,175]
export const rank=(score,count)=>tiers.filter(t=>score>=count*t).length
export const order=(a,b)=>b.score-a.score||a.ticks-b.ticks
export function voyage(track,boat,emit=()=>{}){
 const v={boat,x:0,lane:1,distance:0,speed:0,ticks:0,score:0,combo:0,best:0,energy:2,
  gold:0,blue:0,guards:boat===0?2:0,blocks:0,hits:0,boost:0,slow:0,bursts:0,
  row:0,bonus:0,done:false,log:[]}
 function hit(kind){
  if(kind==='rock'){
   if(v.guards||v.energy){
    if(v.guards)v.guards--
    else v.energy--
    v.blocks++
    emit('guard')
   }else{
    v.combo=0;v.slow=75;v.hits++;v.boost=0
    emit('hit')
   }
  }else if(kind){
   v[kind]++
   v.combo++
   v.best=Math.max(v.best,v.combo)
   if(kind==='blue')v.energy=Math.min(4,v.energy+1)
   const value=(kind==='gold'?100:40)+Math.min(8,v.combo-1)*10+(v.boost?80:0)
    +(kind==='gold'&&v.boat===2&&v.combo>=5?40:0)
   v.score+=value
   emit(kind,value)
  }else{v.combo=0;emit('miss')}
 }
 function input(code){
  if(v.done)return false
  if(code===0){
   if(v.boost>0||v.energy<2)return false
   v.energy-=2;v.boost=boat===1?270:180;v.slow=0;v.bursts++
   emit('boost')
  }else{
   const lane=Math.min(2,Math.max(0,v.lane+code))
   if(lane===v.lane)return false
   v.lane=lane
  }
  v.log.push(v.ticks,code)
  return true
 }
 function tick(){
  if(v.done)return
  v.ticks++
  const dx=(v.lane-1)*4-v.x
  v.x+=Math.sign(dx)*Math.min(Math.abs(dx),.27)
  const pace=track.pace+3*v.distance/track.length
  const target=pace*(v.boost?1.43:v.slow?.54:1)
  v.speed+=(target-v.speed)*.12
  v.distance+=v.speed/60
  const row=track.rows[v.row]
  if(row&&v.distance>=row.at){
   const lane=Math.round(v.x/4)+1
   hit(row.cells[lane])
   v.row++
  }
  if(v.boost)v.boost--
  if(v.slow)v.slow--
  if(v.distance>=track.length){
   v.distance=track.length
   v.done=true
   v.bonus=Math.max(0,Math.round((track.length/track.pace-v.ticks/60)*40))
   v.score+=v.bonus
  }
 }
 return Object.assign(v,{input,tick})
}
// Build a reproducible pace boat with the same movement limits and fuel
// costs as a player. It chooses its line shortly before each buoy.
export function pilot(track){
 const v=voyage(track,0)
 const rng=random(track.seed+331)
 for(const row of track.rows){
  while(v.distance<row.at-12)v.tick()
  if(rng()<[.36,.48,.61,.48][track.index]){
   const count=row.lane-v.lane
   for(let i=0;i<Math.abs(count);i++)v.input(Math.sign(count))
  }
  if(v.energy>=3)v.input(0)
 }
 while(!v.done)v.tick()
 return result(v)
}
export function result(v){
 const {score,ticks,boat,log,best,gold,blue,hits,blocks,bonus,bursts}=v
 return {score,ticks,boat,log,best,gold,blue,hits,blocks,bonus,bursts}
}
export function replay(track,record,emit){
 const v=voyage(track,record.boat,emit)
 let i=0
 return {v,step(){
  while(record.log[i]===v.ticks){v.input(record.log[i+1]);i+=2}
  v.tick()
 }}
}
const slot='kohaku.regatta.8'
export function ledger(){
 let data={},stored=true
 try{const raw=JSON.parse(localStorage.getItem(slot));if(raw&&typeof raw==='object'&&!Array.isArray(raw))data=raw}catch{stored=false}
 function list(track){
  const rows=data[track.id]
  if(!Array.isArray(rows))return []
  return rows.filter(r=>r&&Number.isInteger(r.score)&&Number.isInteger(r.ticks)&&r.ticks>0&&
   Number.isInteger(r.boat)&&boats[r.boat]&&Number.isInteger(r.best)&&r.best>=0&&
   Array.isArray(r.log)&&r.log.length%2===0&&r.log.every((v,i)=>Number.isInteger(v)&&(i%2?Math.abs(v)<=1:v>=0)))
   .sort(order).slice(0,5)
 }
 function add(track,entry){
  const rows=list(track)
  const improved=!rows.length||order(entry,rows[0])<0
  rows.push(entry)
  data[track.id]=rows.sort(order).slice(0,5)
  // Keep a fortnight of daily boards, plus the three permanent courses.
  Object.keys(data).filter(k=>k.startsWith('day-')).sort().reverse().slice(14).forEach(k=>delete data[k])
  try{localStorage.setItem(slot,JSON.stringify(data));stored=true}catch{stored=false}
  return improved
 }
 return {list,add,get stored(){return stored}}
}

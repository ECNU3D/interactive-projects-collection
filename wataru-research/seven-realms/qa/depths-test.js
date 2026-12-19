// Standalone test logic for every cavern. It never writes positions in a running game.
// Bundle in memory for Node or the browser with the same Three alias as build.cjs.
import * as T from 'three'
import {createDepths,depthNames} from '../src/depths.js'
import {makePlan} from '../src/depths-plan.js'
const routes=[
 ['AB','BC'],['BA','CAB'],['ABB','BCCC'],['AB','ABC'],['AAB','ABBCC'],['AB','CBA'],['AB','BAC']
]
const V=(x=0,z=0)=>new T.Vector3(x,0,z)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function check(ok,note){if(!ok)throw new Error(note)}
export function walkthrough(level,large){
 const plan=makePlan(level,large),{secret,nodes}=plan
 const list=[],move=(p)=>list.push({kind:'go',x:p.x,z:p.z}),act=k=>list.push({kind:k}),approach=(p,x=0,z=2.24)=>move({x:p.x+x,z:p.z+z})
 let node=nodes.S
 function link(to){
   const seen=new Set([node]),stack=[[node]]
   for(const route of stack){
     const q=route.at(-1)
     if(q===to)return route
     for(let p of q.links)if(!seen.has(p)){
       stack.push([...route,p]);seen.add(p)
     }
   }
   throw Error('No route')
 }
 function nav(to){
   if(node===to)return
   const route=link(to)
   for(let i=1;i<route.length;i++){
     const from=route[i-1],next=route[i]
     const dx=Math.sign(next.x-from.x),dz=Math.sign(next.z-from.z)
     // Enter each room centre along the driving direction. The harness routes
     // around the central pedestal using 1/2-metre A* walkable samples.
     move({x:next.x-dx*2.16,z:next.z-dz*2.16})
   }
   node=to
 }
 nav(nodes.K);act('E')
 const secretFront=nodes.X.links[0],dx=Math.sign(nodes.X.x-secretFront.x),dz=Math.sign(nodes.X.z-secretFront.z)
 nav(secretFront)
 approach(secret,-dx*2.26,-dz*2.26)
 list.push({kind:'wall',x:secret.x,z:secret.z})
 nav(nodes.X);act('E')
 const seq=routes[level-1][+large]
 for(const id of seq){
   nav(nodes[id]);act('E')
   if(level===6)act('hold')
   if(level===7){nav(nodes.S);approach({x:-3.34,z:-2.77},1.24,1);act('E')}
 }
 nav(nodes.F)
 if(large)list.push({kind:'golem',x:nodes.F.x,z:nodes.F.z})
 const q=nodes.F,a=nodes.F.links[0]
 const chestX=large?q.x-Math.sign(a.x-q.x)*4.61:q.x,chestZ=large?q.z-Math.sign(a.z-q.z)*4.61:q.z-1.943
 approach({x:chestX,z:chestZ},1.41,.4);act('E')
 nav(nodes.S);move({x:0,z:3.2});act('E')
 return list
}
export function makeWalker(room,plan){
 const off=[[-.5,0],[.5,0],[0,-.5],[0,.5]]
 function safe(x,z){
    if(!plan.cell(x,z))return false
    const p=V(x,z)
    room.confine(p)
    return Math.abs(p.x-x)+Math.abs(p.z-z)<.000001
 }
 function path(p,to){
    const seen=new Set(),open=[]
    function put(x,z,prev,cost){
      const k=x*8192+z
      if(seen.has(k)||!safe(x,z))return
      seen.add(k)
      const h=Math.abs(x-to.x)+Math.abs(z-to.z)
      open.push({x,z,prev,cost,f:cost+h*1.08})
    }
    put(Math.round(p.x*2)/2,Math.round(p.z*2)/2,null,0)
    while(open.length){
       let m=0
       for(let i=1;i<open.length;i++)if(open[i].f<open[m].f)m=i
       const cur=open[m]
       open[m]=open.at(-1);open.pop()
       if(dist(to,cur)<.49){
         const path=[]
         for(let q=cur;q;q=q.prev)path.push([q.x,q.z])
         return path.reverse()
       }
       for(const [dx,dz] of off)put(cur.x+dx,cur.z+dz,cur,cur.cost+.5)
    }
    throw Error('Unreachable '+p.x+' '+p.z+' -> '+to.x+' '+to.z+' '+room.goal())
 }
 return path
}
export function runDepthTests(){
 const results=[],bag={meal:0,herb:0,fruit:0,seals:0,wind:0}
 for(let level=1;level<=7;level++){
   const rec={}
   for(const large of [false,true]){
     const id=large?'dungeon':'cave',name=depthNames[level][id],entry={id,name,kind:id}
     const scene=new T.Scene(),player={hp:500,en:0,guard:0,combo:0},pos=V(),P=()=>pos
     const api={P,player,bag,save(){},say(){},announce(){},sound:{sfx(){},chime(){}},modal(){},resume(){},damage(n){player.hp-=n},exit(){exited=true}}
     let room=createDepths(scene,level,entry,rec,api)
     const s=rec.depths[id]
     pos.copy(room.start)
     const plan=makePlan(level,large),route=walkthrough(level,large),walker=makeWalker(room,plan)
     let t=0,metres=0,exited=false
     const tick=(n=.05)=>{t+=n;room.update(n,t)}
     tick()
     const gate=plan.gate,front=plan.nodes.F.links[0]
     const xDir=Math.sign(gate.x-front.x),zDir=Math.sign(gate.z-front.z)
     const stop=V(gate.x-xDir*.61,gate.z-zDir*.61)
     room.confine(stop)
     check(dist(stop,gate)>.86,name+' gate is not sealed')
     check(!room.map.markers.some(m=>m.type==='secret'),name+' early secret marker')
     for(const op of route){
        if(op.kind==='go'){
           const path=walker(pos,op)
           for(let [x,z] of path){
             const previous=pos.clone()
             for(let j=1;j<=2;j++){
               pos.lerpVectors(previous,V(x,z),j/2);room.confine(pos);tick(.04167)
             }
             check(dist(pos,{x,z})<.02,name+' collision')
             metres+=dist(previous,pos)
           }
        }else if(op.kind==='E'){
           const opts=[]
           room.near((q,text,fn,r)=>{if(dist(pos,q)<r)opts.push({d:dist(pos,q),fn,text})})
           opts.sort((a,b)=>a.d-b.d)
           check(opts.length,name+' missing E at '+pos.x+','+pos.z+' · '+room.goal())
           opts[0].fn();tick()
        }else if(op.kind==='hold'){
           player.guard=1;for(let i=0;i<55;i++)tick(1/30);player.guard=0
        }else{
           const count=op.kind==='wall'?2:6
           for(let i=0;i<count;i++){
             room.strike(pos,Math.atan2(op.x-pos.x,op.z-pos.z),3.4,false)
             for(let j=0;j<10;j++)tick(.05)
           }
           check(op.kind==='wall'?s.broken:s.guardGone,name+' failed strike')
        }
     }
     check(exited&&s.cleared&&s.solved&&s.broken&&s.opened.length===3&&s.guardGone,name+' incomplete '+JSON.stringify(s))
     const prev=JSON.stringify(bag)
     room.dispose();check(scene.children.length===0,name+' dispose failed')
     room=createDepths(scene,level,entry,rec,api);tick()
     check(room.map.markers.every(m=>['exit','note'].includes(m.type)),name+' marker leak')
     check(JSON.stringify(bag)===prev,name+' duplicate reward')
     room.dispose()
     results.push({name,metres:Math.round(metres),rooms:Object.keys(plan.nodes).length,chests:s.opened.length})
   }
 }
 check(bag.wind===7&&bag.meal===84&&bag.herb===42&&bag.fruit===70,'reward tally')
 return {results,bag}
}

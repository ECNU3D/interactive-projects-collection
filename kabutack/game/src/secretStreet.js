import * as T from 'three';
import {PI,TAU,group,box,batch,mesh,canvasMap,radial} from './art.js';
import {floorHeight} from './street.js';

// Stable save IDs 0–4. The third reel sits on the descending side of a pad jump.
export const streetFilm=[
  {name:'街尾留影',clue:'从出发点回头，找找能冲印照片的店。',x:5.05,y:.98,z:40.25},
  {name:'面包香气',clue:'红色售货机旁，顺着面包香往拱门方向绕。',x:-5.35,y:.86,z:23.45},
  {name:'空中定格',clue:'踩上弹跳垫，飞起来后继续往西。',x:-15.1,y:3,z:16},
  {name:'木箱背面',clue:'绕过木箱，去东边小路尽头的树篱旁。',x:17.75,y:.81,z:14.35},
  {name:'街机彩蛋',clue:'赛场附近，蓝色售货机和游戏厅之间有一抹亮光。',x:5.38,y:.96,z:5.05}
];

// One double-sided enamel frame for all five reels. The perforations and
// faceted star are baked into a shared texture, including the reflected light.
function filmBox(){
  const body=new T.Group();
  box(body,0x092a49,.675,.482,.148,0,0,0);
  for(const side of [-1,1]){
    box(body,0x047787,.018,.418,.15,.34*side,0,0);
    for(const sign of [-1,1]){
      box(body,0xffbb36,.662,.026,.034,0,.234*side,.062*sign);
      box(body,0xffcf63,.026,.447,.036,.333*side,0,.061*sign);
      box(body,0x61f4ea,.016,.068,.046,.346*side,.099*sign,0);
    }
  }
  batch(body,false,false);
  const label=canvasMap(448,320,c=>{
    const rect=(x,y,w,h,r,color)=>{
      c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
    };
    rect(0,0,448,320,20,'#091f42');
    rect(5,5,438,310,18,'#ffd461');
    rect(12,12,424,296,14,'#0c2442');
    for(let i=0;i<9;i++)for(const y of [23,269]){
      rect(24+i*46,y,32,26,5,'#9eebf8');
      rect(25+i*46,y+2,30,11,3,'#eeffff');
    }
    const tint=c.createLinearGradient(100,60,230,250);
    for(const [p,s] of [[0,'#0876a7'],[.4,'#06c4c5'],[1,'#154d87']])tint.addColorStop(p,s);
    rect(22,59,404,201,8,tint);
    rect(28,63,392,4,1,'#9affed');
    c.save();c.transform(1,0,-.54,1,130,0);
    for(const x of [41,80,285])c.fillRect(x,68,x===80?10:28,188);
    c.restore();
    c.translate(224,161);c.rotate(.13);
    const pts=Array.from({length:10},(_,i)=>{
      const a=TAU*i/10,r=i%2?46:93;
      return [r*Math.sin(a),-r*Math.cos(a)];
    });
    c.lineJoin='round';c.beginPath();
    for(const [x,y] of pts)c.lineTo(x,y);
    c.closePath();c.strokeStyle='#15415c';c.lineWidth=20;c.stroke();
    c.lineWidth=9;c.strokeStyle='#fffcc9';c.stroke();
    for(let i=0;i<10;i++){
      c.beginPath();c.moveTo(0,0);c.lineTo(...pts[i]);c.lineTo(...pts[(i+1)%10]);
      c.fillStyle=i%2?'#ffe763':'#ffaf19';c.fill();
    }
  });
  const face=new T.MeshBasicMaterial({map:label,alphaTest:.4});
  const plate=new T.PlaneGeometry(.68,.486);
  for(const side of [-1,1])mesh(body,plate,face,0,0,side*.082).rotation.y=side>0?0:PI;
  return body;
}

export function secretStreet(parent,save,onPick){
  const prototype=filmBox();
  const shimmer=new T.SpriteMaterial({
    map:radial(['#44ffef92','#22faff68','#36daf323','#2be3ef00']),
    blending:T.AdditiveBlending,depthWrite:false
  });
  const ring=new T.RingGeometry(.245,.279,40);
  const rim=new T.MeshBasicMaterial({color:0x61ffed,transparent:true,opacity:.58,depthWrite:false});
  const films=streetFilm.map(({x,y,z})=>{
    const base=group(parent,x,0,z);
    const item=prototype.clone();
    const aura=new T.Sprite(shimmer);
    aura.scale.setScalar(1.41);
    base.add(item,aura);
    mesh(base,ring,rim,0,floorHeight(x,z)+.02,0).rotation.x=-PI/2;
    item.position.y=aura.position.y=y;
    return {base,item,aura};
  });
  return function update(dt,time,w,isInTown){
    if(!isInTown)return;
    const p=w.players[w.controlled];
    films.forEach(({base,item,aura},id)=>{
      const {x,y,z}=streetFilm[id];
      const distance=Math.hypot(p.x-x,p.z-z);
      base.visible=distance<23&&!save.films.includes(id);
      if(!base.visible)return;
      const phase=2.7*time+id*1.57;
      item.position.y=aura.position.y=y+.074*Math.sin(phase);
      item.rotation.set(.09*Math.cos(phase),-Math.sign(x)*.95+.48*Math.sin(.53*phase),.13);
      if(dt>0&&distance<1.04&&Math.abs(p.y+.9-y)<1.12){
        base.visible=false;onPick(id);
      }
    });
  };
}

import {PI,TAU,clamp} from './art.js';
import {shards,booths,mail,gateZ,observatory} from './street.js';
import {boxes,pads} from './match.js';

export function radar(canvas){
  const c=canvas.getContext('2d');
  const navy='#162f51',red='#f53c42',blue='#1182ff';
  function draw(fill,stroke,width){
    c.fillStyle=fill;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function rect(x,z,w,h,col,r=.4){
    c.beginPath();c.roundRect(x-w/2,z-h/2,w,h,r);draw(col);
  }
  function dot(x,z,r,col,stroke,width=.28){
    c.beginPath();c.arc(x,z,r,0,TAU);draw(col,stroke,width);
  }
  function star(x,z,r){
    c.beginPath();
    for(let i=0;i<10;i++){
      const a=i*PI/5,d=i%2?r*.51:r;
      c.lineTo(x+Math.sin(a)*d,z-Math.cos(a)*d);
    }
    c.closePath();draw('#ffde31','#aa5809',.42);draw('#ffde31','#fffbdc',.185);
  }
  function arrow(p,r){
    c.save();c.translate(p.x,p.z);c.rotate(-p.yaw+PI);
    c.beginPath();c.moveTo(0,-r);c.lineTo(.8*r,r*.76);c.lineTo(0,.46*r);c.lineTo(-.8*r,r*.76);c.closePath();
    draw(red,navy,.86);draw(red,'white',.42);c.restore();
  }
  return (m,w,angle,t)=>{
    const g=m||w,p=g.players[g.controlled];
    c.save();c.lineJoin='round';c.translate(180,180);
    if(m){
      c.scale(9.25,9.25);c.translate(0,13);
      rect(0,-13,41,41,'#1f5861');rect(0,-13,26.4,26.4,'#fbf8e8');rect(0,-13,25.6,25.6,'#56c4ac');
      rect(0,-13,26,.26,'white');dot(0,-13,3,'#39bca4','white');
      for(const b of boxes)rect(b.x,b.z,b.w,b.d,'#a66644');
      for(const a of pads)dot(a.x,a.z,a.r,'#ffe455');
      for(const [i,z] of [-2,-24].entries())dot(0,z,2.25,i?blue:red,'white');
      if(m.claw.phase!=='idle')dot(m.claw.x,m.claw.z,2.1,'#ff232770','#ff3636');
      for(const o of m.players)if(o!==p)dot(o.x,o.z,1,o.id<2?red:blue,'white');
      arrow(p,1.56);star(m.star.x,m.star.z-(m.star.owner<0?0:1.8),1.54);
    }else{
      c.scale(7.26,7.26);c.rotate(angle);c.translate(0,-19.6);
      rect(0,19.6,74,74,'#79cf9a',0);
      for(const s of [-1,1]){
        for(const [i,z] of [2.5,8,23,29,35,41].entries()){
          rect(s*10,z,6.6,5.05,'#56a77f');rect(s*10,z-.49,6.6,4.73,['#f69967','#ffe2a5','#76b8cf','#f2c172'][i%4]);
        }
        for(let i=0;i<4;i++)for(const z of [9,23])dot(s*(14.9+i*3.6),z,1.75,'#4fb481','#63c98e',.5);
      }
      for(const [col,extra] of [['#ffeac6',3.5],['#fffbef',1.5],['#979fb2',0]]){
        rect(0,21,9+extra,42+extra,col);
        rect(0,16,38+extra,7+extra,col);
      }
      for(let z=3;z<41;z+=3)rect(0,z,.26,1.34,'#fff');
      for(const [x,z] of booths)rect(x,z,1.56,1.9,'#0096d5');
      rect(...mail,1.3,1.3,red);
      dot(...observatory,1.48,'#6843b5','#fff');
      c.beginPath();c.moveTo(observatory[0]-.67,observatory[1]+.67);c.lineTo(observatory[0]+.67,observatory[1]-.67);
      c.strokeStyle='#9bffff';c.lineWidth=.44;c.stroke();
      dot(0,gateZ,2.15,navy,'white');
      c.save();c.translate(0,gateZ);c.rotate(-angle);
      for(let i=0;i<3;i++)for(let j=0;j<2;j++)rect(-.77+i*.82,(j-.5)*.84,.85,.85,(i+j)%2?'#2783af':'#fff',0);
      c.restore();
      shards.forEach((s,i)=>{if(!w.obtained[i])star(s.x,s.z,1.9+.1*Math.sin(t*5))});
      c.save();c.translate(p.x,p.z);c.rotate(-angle);
      c.beginPath();c.moveTo(0,0);c.lineTo(-5,-9);c.lineTo(5,-9);draw('#fff9');c.restore();
      arrow(p,2.24);
      c.save();c.translate(0,-1.95);c.rotate(-angle);dot(0,0,1.6,navy,'white',.2);
      c.font='bold 2.2px Arial';c.fillStyle='white';c.textAlign='center';c.textBaseline='middle';c.fillText('N',0,.05);c.restore();
    }
    c.restore();
  }
}

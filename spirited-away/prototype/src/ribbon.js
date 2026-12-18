import * as T from '../lib/three.module.js'
import {group,halo,obj,PI} from './art.js'

// Three threads woven round the animated ponytail, with a small knot on
// each side. Keep the new braid outside the original thin elastic.
export function ribbon(girl){
 const knot=group(girl.root.getObjectByName('马尾'),0,0,-.015)
 knot.name='钱婆婆的发绳'
 const threads=[0xa03d72,0xd195e8,0xffcf87]
 for(let i=0;i<3;i++){
  const path=[]
  for(let j=0;j<96;j++){
   const a=PI*j/48,p=a*8+i*PI*2/3,r=.039+.0027*Math.cos(p)
   path.push(new T.Vector3(r*Math.cos(a),r*Math.sin(a),.007*Math.sin(p)))
  }
  obj(knot,new T.TubeGeometry(new T.CatmullRomCurve3(path,true),96,.0042,5,true),new T.MeshBasicMaterial({color:threads[i]}))
 }
 const spark=halo(knot,-.047,.017,-.037,.14,'#ffe9cd',.78)
 const gem=obj(knot,new T.OctahedronGeometry(.009),new T.MeshBasicMaterial({color:'#ffefdf'}),-.042,.011,-.021)
 return (t,visible,ending=false)=>{
  knot.visible=visible
  const glint=(.5+.5*Math.sin(3.8*t))**9
  spark.material.opacity=ending?.14+.84*glint:.13+.34*glint
  gem.scale.set(1,1+glint,1)
  gem.rotation.y=t*1.5
 }
}

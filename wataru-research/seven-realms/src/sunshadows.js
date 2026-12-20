import * as T from 'three'

// Keep the painted ground independent of lighting. A translucent surface sharing
// its triangles receives just the moving shadows inside the player's view.
export function sunShadows(scene,renderer,enabled){
 const light=scene.children.find(o=>o.name.startsWith('Realm ')).children.find(o=>o.isDirectionalLight)
 const mat=new T.ShadowMaterial({color:0x172343,opacity:.24,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})
 const shadows=new T.Group(),tiles=[]
 const target=light.target
 scene.add(shadows,target)
 light.shadow.mapSize.set(1536,1536)
 const cam=light.shadow.camera
 Object.assign(cam,{left:-29,right:29,bottom:-29,top:29,near:1,far:158})
 cam.updateProjectionMatrix();light.shadow.bias=-.00032;light.shadow.normalBias=.028;light.shadow.radius=2
 renderer.shadowMap.type=T.PCFSoftShadowMap
 scene.traverse(o=>{
   if(!o.isMesh)return
   if(/^(Upland|Seal of seven)/.test(o.name)){
     if(!o.geometry.attributes.normal)o.geometry.computeVertexNormals()
     const clone=new T.Mesh(o.geometry,mat)
     clone.position.copy(o.position);clone.quaternion.copy(o.quaternion)
     clone.position.y+=.043;clone.receiveShadow=true;clone.renderOrder=-5
     const center=o.geometry.boundingSphere?.center||clone.position
     tiles.push({clone,center});shadows.add(clone)
   }else if(o.isSkinnedMesh||/^(Roofs|Monument|Orchards|Windmill sails|Skywheel|Gondola|Cliffs · settlements|Market|Houses|Stalls|Forest)/.test(o.name)||o.material?.isMeshLambertMaterial){
      o.castShadow=true
   }
 })
 const local=new T.Vector3()
 function toggle(v){
    light.castShadow=renderer.shadowMap.enabled=shadows.visible=enabled=v
 }
 toggle(enabled)
 function update(p,hour){
   if(!enabled)return
   const a=(hour-6)*Math.PI/12
   mat.opacity=.115+.175*Math.max(0,Math.sin(a))
   const x=Math.round(p.x*4)/4,z=Math.round(p.z*4)/4
   target.position.set(x,p.y,z)
   light.position.set(-52*Math.cos(a),27+34*Math.abs(Math.sin(a)),28).add(target.position)
   for(const {clone,center} of tiles){
     local.copy(center);local.y=p.y
     clone.visible=local.distanceToSquared(p)<64*64
   }
 }
 function dispose(){
   light.castShadow=renderer.shadowMap.enabled=false
   target.removeFromParent();shadows.removeFromParent()
   mat.dispose();light.shadow.dispose()
 }
 return {toggle,update,dispose}
}

// Stills for the collectible photo album only. The game uses rigged meshes.
const path=require('node:path'),fs=require('node:fs');
const paths=[path.resolve(__dirname,'..'),path.resolve(__dirname,'../../../tiangong')];
const mod=n=>require(require.resolve(n,{paths}));
const {chromium}=mod('playwright');
const root=path.resolve(__dirname,'../assets/season');
fs.mkdirSync(root,{recursive:true});
const ids='B01 B02 B03 B04 B05 B06 B07 B08 B09 B10 SUP AP717 REF DK TJ WORK ARENA EARTH SEA SKY'.split(' ');
const js=mod('esbuild').buildSync({bundle:true,write:false,nodePaths:paths.map(p=>path.join(p,'node_modules')),stdin:{resolveDir:__dirname,contents:`
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
const scene=new T.Scene();
const pm=new T.PMREMGenerator(r);
scene.environment=pm.fromScene(new RoomEnvironment(),.03).texture;
scene.environmentIntensity=.84;
scene.add(new T.HemisphereLight(0xfff9fa,0xcaddff,1.42));
for(const [x,y,z,a,c] of [[3,7,5,2.05,0xfff2de],[-4,3,-4,3,0xaadfff],[-4,0,5,.76,0xdaf6ff]]){
 const s=new T.DirectionalLight(c,a);s.position.set(x,y,z);scene.add(s);
}
window.render=async (str,angle,h)=>{
 const buf=Uint8Array.from(atob(str),c=>c.charCodeAt(0));
 const model=(await new GLTFLoader().parseAsync(buf.buffer,'')).scene;
 model.rotation.y=angle;model.rotation.x=.07;
 scene.add(model);model.updateMatrixWorld();
 const b=new T.Box3().setFromObject(model,true),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
 const cam=new T.OrthographicCamera(-s.x*.51,s.x*.51,s.y*.51,-s.y*.51,.001,s.z*6+12);
 cam.position.set(c.x,c.y,c.z+s.z*2+2);cam.lookAt(c);cam.updateProjectionMatrix();
 const scale=Math.min(h/s.y,840/s.x);
 r.setSize(Math.round(s.x*scale),Math.round(s.y*scale));
 r.render(scene,cam);
 const data=r.domElement.toDataURL('image/webp',.94);
 scene.remove(model);
 model.traverse(n=>{if(n.isMesh){n.geometry.dispose();n.material.dispose()}});
 return data.split(',')[1];
};`}}).outputFiles[0].text;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage();
  await p.addScriptTag({content:js});
  for(const id of ids){
   if(process.argv.length>2&&!process.argv.includes(id))continue;
   for(const form of ['normal',...(['B01','B02','B04','B05','B06','B07','B08','B09','B10'].includes(id)?['super']:[])]){
    const dir=id==='B01'?'':id.toLowerCase();
    const file=path.resolve(__dirname,'../../review',dir,'models',form+'.glb');
    const src=fs.readFileSync(file).toString('base64');
    const data=await p.evaluate(([s,a])=>window.render(s,a,600),[src,form==='super'?.37:.24]);
    fs.writeFileSync(path.join(root,id+(form==='super'?'S':'')+'.webp'),Buffer.from(data,'base64'));
    console.log(id,form,data.length);
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

// Rebuild the offline play models from the complete cast of rigged review GLBs.
// Run with Node 22+ and meshoptimizer 1.1.1. Coordinates in metres.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const assert = require('node:assert/strict');
const paths = [__dirname, path.resolve(__dirname, '../../../tiangong')];
const { MeshoptSimplifier: simplify } = require(require.resolve('meshoptimizer', {paths}));
const { Box3, Matrix4, Quaternion, Vector3 } = require(require.resolve('three', {paths}));
// The other models have action or costume clips instead of a change of form.
const transforms = new Set(['B01','B02','B03','B04','B05','B06','B07','B08','B09','DK','TJ','EARTH']);
const scalars={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};

// Compute the framing once at build time on the actual deformed vertices.
// Stored limbs are scaled down but still present in the GLB. Counting them
// would raise some actors above the floor and pull the camera far back.
function measure(joints,parents,pose,bind,positions,bones,count){
  const matrices=joints.map(()=>new Matrix4());
  const inverse=joints.map((_,i)=>new Matrix4().fromArray(bind,i*16));
  const skin=joints.map(()=>new Matrix4()), active=[];
  const point=new Vector3(),rotation=new Quaternion(),scale=new Vector3();
  const bounds=[],radii=[],clip=new Box3(),box=new Box3();
  let sweep=0;
  const coords=b=>[...b.min.toArray(),...b.max.toArray()].map(x=>+x.toFixed(5));
  for(let t=0;t<count;t++){
    box.makeEmpty();
    let radiusSq=0;
    for(let i=0;i<joints.length;i++){
      const off=(t*joints.length+i)*8;
      const world=matrices[i].compose(point.fromArray(pose,off),rotation.fromArray(pose,off+3),scale.setScalar(pose[off+7]));
      if(parents[i]>=0)world.premultiply(matrices[parents[i]]);
      skin[i].multiplyMatrices(world,inverse[i]);
      const window=joints[i].extras?.active;
      active[i]=(!window || t>=Math.round(window[0]*30) && t<=Math.round(window[1]*30)) &&
        world.getMaxScaleOnAxis()>.005;
    }
    for(let v=0;v<bones.length;v++){
      const i=bones[v];
      if(!active[i])continue;
      box.expandByPoint(point.fromArray(positions,v*3).multiplyScalar(.0001).applyMatrix4(skin[i]));
      radiusSq=Math.max(radiusSq,point.x*point.x+point.z*point.z);
    }
    assert(!box.isEmpty() && coords(box).every(Number.isFinite));
    sweep=Math.max(sweep,radiusSq);
    if(t===0||t===count-1){
      bounds.push(coords(box));
      radii.push(+Math.sqrt(radiusSq).toFixed(5));
    }
    clip.union(box);
  }
  // Camera clearance for an arbitrary yaw while dragging a close-up.
  radii.push(+Math.sqrt(sweep).toFixed(5));
  return {bounds,clipBounds:coords(clip),radii};
}

function pack(id) {
  const source=path.resolve(__dirname,'../../review', id==='B01'?'':id.toLowerCase(), 'models/change.glb');
  const glb=fs.readFileSync(source);
  const header=glb.readUInt32LE(12);
  const doc=JSON.parse(glb.subarray(20,20+header));
  function get(index){
    const a=doc.accessors[index], b=doc.bufferViews[a.bufferView];
    assert(!b.byteStride);
    return new scalars[a.componentType](glb.buffer, glb.byteOffset+28+header+(b.byteOffset||0)+(a.byteOffset||0), a.count*sizes[a.type]);
  }
  const skin=doc.skins[0], anim=doc.animations[0];
  const joints=skin.joints.map(j=>doc.nodes[j]);
  const count=get(anim.samplers[0].input).length;
  assert.equal(count,301);
  const parents=Array(joints.length).fill(-1);
  joints.forEach((n,i)=>n.children?.forEach(child=>{
    const j=skin.joints.indexOf(child);
    assert(j>i,'Expected parent-first bone order');
    parents[j]=i;
  }));
  const pose=new Float32Array(joints.length*8*count);
  const stride=joints.length*8;
  for(let i=0;i<joints.length;i++){
    const n=joints[i];
    assert(n.scale.every(s=>s===n.scale[0]));
    const base=[...n.translation,...n.rotation,n.scale[0]];
    for(let t=0;t<count;t++)pose.set(base,i*8+t*stride);
  }
  for(const c of anim.channels){
    const t=c.target, sampler=anim.samplers[c.sampler];
    const data=get(sampler.output), w=data.length/count, offset=skin.joints.indexOf(t.node)*8;
    assert(offset>=0 && w===(t.path==='rotation'?4:3));
    assert.equal(get(sampler.input).length,count);
    if(t.path==='scale')assert(data.every((v,i)=>v===data[i-i%3]));
    assert.equal(sampler.interpolation,'LINEAR');
    for(let i=0;i<count;i++){
      const j=i*stride+offset+({translation:0,rotation:3,scale:7})[t.path];
      for(let k=0;k<(t.path==='scale'?1:w);k++)pose[j+k]=data[i*w+k];
    }
  }
  // Independent passes per joint and finish preserve hard kinetic boundaries.
  const positions=[], normals=[], bones=[], surfaces=[], indices=[];
  const materials=doc.materials.map(m=>{
    const p=m.pbrMetallicRoughness;
    return [...p.baseColorFactor.slice(0,3),p.roughnessFactor,p.metallicFactor,...(m.emissiveFactor||[0,0,0])];
  });
  const budgets={B01:54000,B02:46000,B04:45500,B05:44500,B07:44000,B08:47000,DK:45000};
  const total=doc.meshes[0].primitives.reduce((n,p)=>n+get(p.indices).length/3,0);
  const ratio=(budgets[id]??Math.min(37000,total*.23))/total;
  for (const {attributes:a,indices:faces,material} of doc.meshes[0].primitives) {
    const p=get(a.POSITION), n=get(a.NORMAL), j=get(a.JOINTS_0), sourceIndices=get(faces);
    const weights=get(a.WEIGHTS_0);
    for(let i=0;i<weights.length;i+=4)assert.equal(weights[i],1);
    const chunks=new Map();
    for(let i=0;i<sourceIndices.length;i+=3){
      const a=sourceIndices[i],b=sourceIndices[i+1],c=sourceIndices[i+2];
      const joint=j[4*a];
      assert(joint===j[4*b] && joint===j[4*c]);
      if(!chunks.has(joint))chunks.set(joint,[]);
      chunks.get(joint).push(a,b,c);
    }
    for (const [joint,chunk] of chunks){
      const tris=new Uint32Array(chunk);
      const [ordered,size]=simplify.compactMesh(tris);
      const points=new Float32Array(3*size), attr=new Float32Array(3*size);
      for(let i=0;i<ordered.length;i++){
        const k=ordered[i]; if(k>=size)continue;
        for(let dim=0;dim<3;dim++){
          points[k*3+dim]=p[i*3+dim];attr[k*3+dim]=n[i*3+dim];
        }
      }
      const important=/eye|pupil|spark|glint|visor|optic|cyan|seal|signal|vermili|warm/i.test(doc.materials[material].name);
      const hand=/thumb|digit/i.test(joints[joint].name);
      const target=Math.max(16,Math.round(chunk.length/3*Math.min(1, ratio*(hand?.54:important?1.6:1))));
      const [out]=simplify.simplifyWithAttributes(tris,points,3,attr,3,[.19,.19,.19],null,
        Math.min(target*3,tris.length),.075,['Permissive','ErrorAbsolute']);
      assert(out.length>0);
      const remap=new Map();
      for (const i of out){
        let k=remap.get(i);
        if(k===undefined){
          k=bones.length;remap.set(i,k);
          positions.push(points[3*i],points[3*i+1],points[3*i+2]);
          normals.push(attr[3*i],attr[3*i+1],attr[3*i+2]);
          bones.push(joint);surfaces.push(material);
        }
        indices.push(k);
      }
    }
  }
  assert(bones.length<65536 && joints.length<256 && materials.length<256);
  assert(positions.every(v=>Math.abs(v)<3.2767));
  const attrs={};
  const output=[];
  let offset=0;
  function field(key,arr){
    attrs[key]=[offset,arr.length]; output.push(Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength));
    offset+=arr.byteLength;
  }
  const bind=get(skin.inverseBindMatrices);
  const packed=Int16Array.from(positions,x=>Math.round(10000*x));
  field('poses',pose);
  field('bind',bind);
  field('positions',packed);
  field('indices',new Uint16Array(indices));
  field('normals',Int8Array.from(normals,x=>Math.round(127*x)));
  field('bones',new Uint8Array(bones));
  field('surfaces',new Uint8Array(surfaces));
  const meta={joints:joints.map(n=>n.name),parents,materials,attrs,transforms:transforms.has(id),
    ...measure(joints,parents,pose,bind,packed,bones,count)};
  const data=zlib.gzipSync(Buffer.concat(output), {level:9}).toString('base64');
  const script='(globalThis.GaniranModels ||= {})["'+id+'"]=['+JSON.stringify(meta)+',"'+data+'"];\n';
  fs.mkdirSync(path.resolve(__dirname,'../assets/actors'),{recursive:true});
  fs.writeFileSync(path.resolve(__dirname,'../assets/actors/'+id+'.js'),script);
  console.log(id,total,'->',indices.length/3,'triangles',bones.length,'verts',Math.round(script.length/1024),'KiB');
}
Promise.all([simplify.ready,import('../src/season/story.js')]).then(([, {cast}])=> {
  for(const id of process.argv.length>2?process.argv.slice(2):Object.keys(cast)){
    assert(Object.hasOwn(cast,id),'Unknown character '+id);
    pack(id);
  }
});


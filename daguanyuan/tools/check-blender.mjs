/* Release checks for the actual static assets used by the walk, independent of a WebGL device. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GardenClock, DAY_SECONDS, sunDirection } from '../js/daylight.js';
import { FIGURES, GROUPS } from '../js/people.js';
import { castMarkers } from '../js/cast-markers.js';
import { INTERIORS } from '../js/interior.js';
import { RONG_DEFS } from '../js/data/rong.js';
import { NING_DEFS } from '../js/data/ning.js';
import { YUAN_DEFS } from '../js/data/yuan.js';
const directory=new URL('../assets/garden/',import.meta.url);
const read=name=>fs.readFileSync(new URL(name,directory));
const w=JSON.parse(read('world.json'));
for (const file of ['cover.jpg','textures/sky.jpg','textures/face-female.jpg','textures/face-male.jpg',
  'textures/ripples-n.jpg','textures/folium.jpg','textures/ceramic-n.jpg','textures/brocade.jpg',
  'textures/eave-seal-n.jpg','textures/window-glow.jpg',...['ceramic','stone','mandi','wood','plaster','brick','bark','cobble','costume'].map(k=>'textures/'+k+'-surface.jpg')]) {
  assert.equal(read(file).readUInt16BE(0),0xffd8,file);
}
for (const file of ['plaque','couplet','fern_02','grass_medium_01','shrub_03','woodland_leaves']) {
  assert.equal(read('textures/'+file+'.png').readUInt32BE(0),0x89504e47,file);
}
const checked=new Map();
const finishes=new Set();
function nodes(name) {
  if (checked.has(name)) return checked.get(name);
  const bytes=read(name+'.glb');
  assert.equal(bytes.toString('ascii',0,4),'glTF',name);
  assert.equal(bytes.readUInt32LE(8),bytes.length,name);
  const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  for(const material of doc.materials) finishes.add(material.name);
  assert(doc.meshes.length && doc.meshes.every(m=>m.primitives.length),name);
  for(const mesh of doc.meshes) for(const p of mesh.primitives) {
    const a=doc.accessors[p.attributes.POSITION];
    assert(a.count>0 && [...a.min,...a.max].every(Number.isFinite),name);
    assert(doc.accessors[p.indices].count%3===0,name);
  }
  const names=new Set(doc.nodes.map(n=>n.name));
  checked.set(name,names);
  return names;
}
const zones=new Set();
for (const b of w.blocks) {
  assert(b.bounds.every(Number.isFinite),b.name);
  const files=[b.name];
  if (b.name.startsWith('court-')) files.push(b.name+'-far');
  for(const file of files) for(const zone of b.zones) {
    assert(nodes(file).has(zone),file+' / '+zone);zones.add(zone);
  }
}
const templates=new Set();
for(const [key,i,x,y,z,s,angle] of w.specimens) {
  assert([x,y,z,s,angle].every(Number.isFinite) && s>0,key);
  templates.add(key+'_'+i);
  for(const file of w.libraries[key]) assert(nodes(file).has(key+'_'+i),file);
}
for(const def of [...RONG_DEFS,...NING_DEFS,...YUAN_DEFS,...INTERIORS]) assert(zones.has(def.id),def.id);
for(const person of [...FIGURES,...GROUPS]) assert(nodes('figures').has('fig_'+(person.id??person.key)));
for (const role of Object.keys(castMarkers)) {
  for (const chart of ['portrait', 'profile']) {
    const material = 'cast-' + chart + '-' + role;
    assert(finishes.has(material), role + ' ' + chart + ' material');
    assert.equal(read('textures/' + material + '.jpg').readUInt16BE(0), 0xffd8, material + ' atlas');
  }
}
assert.equal(w.interiors.length,INTERIORS.length);
assert(nodes('landscape').has('QinfangWater'));
for(const m of ['window-paper','window-dim','lantern-ivory','lantern-silk','brocade','eave-seal']) assert(finishes.has(m),m);
assert(w.lamps.length>100 && w.lamps.every(row=>row.length===4 && row.every(Number.isFinite) && row[3]>0));
const clock=new GardenClock(23.75);
clock.advance(DAY_SECONDS/48);
assert.equal(clock.time,'00:15');
assert.equal(clock.period,'子时');
clock.select(18.2);clock.advance(20);assert.equal(clock.time,'18:12');
clock.running=true;clock.advance(DAY_SECONDS);assert.equal(clock.time,'18:12');
assert(sunDirection(6).x>0 && sunDirection(18).x<0);
assert(sunDirection(0).y<0 && sunDirection(12).y>.85 && sunDirection(12).z>0);
console.log(`Verified ${checked.size} GLBs, ${zones.size} scene units, ${templates.size} specimen variants and ${FIGURES.length+GROUPS.length} character models.`);

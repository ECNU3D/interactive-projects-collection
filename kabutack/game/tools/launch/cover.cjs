// Render both launch covers from the game's local rigs, without image inputs.
// node tools/launch/cover.cjs
const fs = require('node:fs');
const path = require('node:path');
const game = path.resolve(__dirname,'../..');
const dest = path.resolve(game,'../release/launch');
const paths = [game, path.resolve(game,'../../tiangong')];
const mod = name => require(require.resolve(name,{paths}));

async function render(width,height) {
  const H = 1080, W = H*width/height, cx = W/2, wide = W > 1500;
  const renderer = new T.WebGLRenderer({antialias:true, preserveDrawingBuffer:true});
  renderer.setSize(width,height);
  renderer.toneMapping=T.NeutralToneMapping;
  const world = new T.Scene();
  const camera = new T.OrthographicCamera(-cx,cx,H/2,-H/2,1,8000);
  camera.position.z = 4000;

  // Both vector paintings live in the scene. Draw at twice the export
  // resolution for clear borders and text even in the 4:3 composition.
  function layer(z, paint){
    const canvas = document.createElement('canvas');
    canvas.width = width*2; canvas.height = height*2;
    const ctx = canvas.getContext('2d');
    ctx.scale(canvas.height/H,canvas.height/H);
    paint(ctx);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    const surface = new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({
      map:texture,transparent:z>0,depthWrite:false,toneMapped:false
    }));
    surface.position.z=z;
    surface.renderOrder=z;
    world.add(surface);
  }
  function polygon(c,color,...points){
    c.fillStyle=color;
    c.beginPath();
    for(let k=0;k<points.length;k+=2)c.lineTo(points[k],points[k+1]);
    c.closePath();c.fill();
  }
  function gradient(g,stops){
    for(const [position,color] of stops)g.addColorStop(position,color);
    return g;
  }
  const rng=random(1952);
  const split=[cx+126,0,cx-33,367,cx+49,344,cx-83,579,cx+22,545,cx-138,H];
  function backdrop(c) {
    const sky=(palette,clip)=>{
      c.save();
      if(clip){
        polygon(c,'#fff',...split,W,H,W,0);
        c.clip();
      }
      c.fillStyle=gradient(c.createRadialGradient(cx,484,80,cx,484,W*.58),palette);
      c.fillRect(0,0,W,H);
      c.translate(cx,475);
      for(let i=0;i<180;i++){
        c.rotate(rng()*.096);
        const d=180+rng()*420;
        polygon(c,'rgba(255,255,255,'+(.045+rng()*.22)+')',d,0,W,rng()*98+5,W,0);
      }
      c.restore();
    };
    sky([[0,'#efffff'],[.23,'#31ffff'],[.59,'#0870fb'],[1,'#190f70']],false);
    sky([[0,'#fff45e'],[.3,'#ffb00c'],[.65,'#f54c10'],[1,'#86071d']],true);
    c.save();
    c.lineJoin='miter';c.miterLimit=4;
    c.beginPath();
    for(let i=0;i<split.length;i+=2)c.lineTo(split[i],split[i+1]);
    for(const [lineWidth,color] of [[42,'#122449'],[28,'#47cfff'],[18,'#ffffff']]){
      c.strokeStyle=color;c.lineWidth=lineWidth;c.stroke();
    }
    c.restore();
  }

  // Position the faces by their actual animated joints. This keeps the
  // gazes level while letting each arm use a different in-game action.
  async function fighter(id,yaw,roll,motion,phase,scale,x,y){
    const hero = await createActor(id);
    hero.root.rotation.y=yaw;
    hero.update(0,{motion,phase,time:0});
    const rig=new T.Group();
    rig.add(hero.root);
    rig.rotation.z=roll;
    rig.scale.setScalar(scale);
    const anchor=id==='B01'?[0,1.09,.199]:[0,1.307,.202];
    const joint=hero.mesh.skeleton.getBoneByName(id==='B01'?'N.Shell':'Frame');
    const point=new T.Vector3(...anchor).applyMatrix4(
      new T.Matrix4().multiplyMatrices(joint.matrix,hero.mesh.skeleton.boneInverses[hero.mesh.skeleton.bones.indexOf(joint)])
    );
    rig.updateMatrixWorld(true);
    hero.root.localToWorld(point);
    rig.position.set(x-cx,H/2-y,0).sub(point);
    world.add(rig);
  }

  // Draw several concentric cuts, from the deep shadow to the bright face.
  function logo(c,content,x,y,w,h,angle,style) {
    c.save();
    c.translate(x,y);c.rotate(angle);c.transform(1,0,-.15,1,0,0);
    c.font=style==='vs'?'220px Impact':'1000 220px "Noto Sans SC","Microsoft YaHei",sans-serif';
    c.textAlign='center';c.textBaseline='alphabetic';
    const m=c.measureText(content);
    const th=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
    c.scale(w/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight),h/th);
    const u=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2;
    const v=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
    c.lineJoin='round';
    const silver=style==='chrome', onFire=style==='vs';
    const ink='#0d122b', accent= silver?'#1445ae':'#d02707';
    function lettering(stroke,dy=0) {
      const draw=stroke?'strokeText':'fillText';
      if(onFire){
        c[draw]('V',u-m.width*.265,v+dy);
        c[draw]('S',u+m.width*.265,v+dy);
      } else c[draw](content,u,v+dy);
    }
    for(const [dy,line,stroke] of [
      [17,44,ink],[0,44,ink],[0,32,'#ffffff'],[10,24,ink],[0,24,ink],
      [10,14,accent],[0,14,accent],[0,6,silver?'#7cdcff':'#ff8924']
    ]){
      c.lineWidth=line;c.strokeStyle=stroke;lettering(true,dy);
    }
    c.fillStyle=gradient(c.createLinearGradient(0,-th*.5,0,th*.5),silver?
      [[0,'#fff'],[.48,'#fff'],[.5,'#85d8ff'],[1,'#f8ffff']]:
      [[0,'#fffde2'],[.25,'#fff98c'],[.49,'#ffed19'],[.5,onFire?'#ff7815':'#ffbc00'],[1,onFire?'#ff2700':'#fff468']]);
    lettering(false);
    c.restore();
  }
  function label(c,str,x,y,size,bg,ink,align){
    c.save();
    c.font='900 '+size+'px "Noto Sans SC","Microsoft YaHei",sans-serif';
    c.translate(x,y);
    const w=c.measureText(str).width;
    c.transform(1,0,-.15,1,0,0);
    if(align==='right') c.translate(-w,0);
    c.fillStyle=bg;c.fillRect(-20,-size*.82,w+40,size*1.64);
    c.fillStyle=ink;c.fillText(str,0,size*.37);
    c.restore();
  }
  function front(c){
    c.save();
    c.translate(cx,456);
    for(let i=0;i<105;i++){
      c.rotate(.16+rng()*.58);
      const r=175+rng()*W*.47;
      const length=16+rng()**3*148;
      const theta=Math.atan2(c.getTransform().b,c.getTransform().a);
      if(Math.abs(Math.sin(theta))>.6)
        polygon(c,['#fff7c0','#ff9c00','#fff','#ffc516'][i%4],r,0,r+length*.4,3+rng()*5,r+length,-1);
    }
    c.restore();
    c.fillStyle=gradient(c.createLinearGradient(0,605,0,H),[[0,'#02022000'],[.93,'#0a0631c4'],[1,'#0a0631ff']]);
    c.fillRect(0,605,W,H-605);
    logo(c,'铁甲小宝',cx,152,wide?790:655,185,-.045,'chrome');
    logo(c,'VS',cx-15,429,wide?280:222,161,-.115,'vs');
    c.save();c.translate(cx-13,581);c.rotate(-.088);
    label(c,'同屏双人',-95,0,47,'#0b122b','#fff');
    c.restore();
    logo(c,'现在能玩了！',cx,841,wide?1480:1235,254,-.056,'gold');
    label(c,'B站 Toy 上线',66,68,wide?46:37,'#f11862','#fff');
    label(c,'非官方同人',W-56,68,wide?38:33,'#101731da','#fff','right');
  }

  layer(-2800,backdrop);
  const environment=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.025);
  world.environment=environment.texture;
  world.environmentIntensity=.66;
  world.add(new T.HemisphereLight(0xfff8eb,0x94abff,.59));
  for(const [x,y,z,color,power] of [
    [-3,5,4,0xffeed6,1.56],[4,3,-4,0xffae52,5.2],[-4,1,-3,0x53dcff,4.1],[4,-1,4,0xadbcff,.36]
  ]){
    const lamp=new T.DirectionalLight(color,power);
    lamp.position.set(x,y,z);world.add(lamp);
  }
  await fighter('B01',.364,-.126,'punch',.665,wide?1620:1400,W*.258,469);
  await fighter('B08',-.399,.1,'brace',.49,wide?1130:1080,W*(wide?.765:.78),wide?388:403);
  layer(2850,front);
  renderer.render(world,camera);
  return renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1];
}

async function main(){
  const source=mod('esbuild').buildSync({
    bundle:true,write:false,nodePaths:paths.map(p=>path.join(p,'node_modules')),
    stdin:{resolveDir:__dirname,contents:[
      "import * as T from 'three';",
      "import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';",
      "import {createActor} from '../../src/actors.js';",
      "import {random} from '../../src/art.js';",
      'window.render = '+render.toString()
    ].join('\n')}
  }).outputFiles[0].text;
  fs.mkdirSync(dest,{recursive:true});
  const browser=await mod('playwright').chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage();
    for(const id of ['B01','B08']) await p.addScriptTag({path:path.join(game,'assets/actors',id+'.js')});
    await p.addScriptTag({content:source});
    for(const [tag,w,h] of [['16',1920,1080],['43',1200,900]]){
      const jpeg=await p.evaluate(([x,y])=>window.render(x,y),[w,h]);
      const file=path.join(dest,'cover-'+tag+'.jpg');
      fs.writeFileSync(file,Buffer.from(jpeg,'base64'));
      console.log(file, fs.statSync(file).size, 'bytes');
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});

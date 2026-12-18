// Run with Node from any directory. All artwork comes from the game scene.
const fs = require('node:fs');
const path = require('node:path');
const paths = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../../../tiangong')];
const mod = name => require(require.resolve(name, {paths}));
const {chromium} = mod('playwright');
const model = path.resolve(__dirname, '../../review/models/normal.glb');
const output = path.resolve(__dirname, '../../release/toy/icon.jpg');

const js = mod('esbuild').buildSync({
  bundle: true, write: false, nodePaths: paths.map(dir => path.join(dir, 'node_modules')),
  stdin: {resolveDir: __dirname, contents: `
    import * as T from 'three';
    import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
    import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
    import {star} from '../src/art.js';

    // A full-frame sky with softly tapered sunbeams behind the helmet.
    function sky(scene) {
      const panel = new T.Mesh(new T.PlaneGeometry(2,2), new T.ShaderMaterial({
        depthWrite:false, depthTest:false,
        vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
        fragmentShader: [
          'varying vec2 v;',
          'void main(){',
          '  vec2 p=v-vec2(.44,.38);',
          '  float r=length(p);',
          '  vec3 sky=mix(vec3(.56,1.,.97),vec3(.02,.48,.96),smoothstep(.24,.78,r));',
          '  float beam=smoothstep(.04,.16,cos(15.*atan(p.y,p.x)+.6));',
          '  gl_FragColor=vec4(sky+beam*vec3(.095,.052,.024),1.);',
          '}'
        ].join('\\n')
      }));
      panel.frustumCulled=false;
      panel.renderOrder=-1;
      scene.add(panel);
    }

    function sparkle(scene,x,y,r) {
      const s = new T.Shape();
      s.moveTo(0,1);
      s.quadraticCurveTo(.1,.12,.8,0);
      s.quadraticCurveTo(.1,-.12,0,-1);
      s.quadraticCurveTo(-.1,-.12,-.8,0);
      s.quadraticCurveTo(-.1,.12,0,1);
      const light = new T.Mesh(new T.ShapeGeometry(s), new T.MeshBasicMaterial({color:0xfffee4}));
      light.scale.setScalar(r);
      light.position.set(x,y,0);
      scene.add(light);
    }

    window.renderIcon = async base64 => {
      const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      const {scene:hero} = await new GLTFLoader().parseAsync(bytes.buffer, '');
      const renderer = new T.WebGLRenderer({antialias:true, preserveDrawingBuffer:true});
      renderer.setSize(500,500);
      const scene = new T.Scene();
      sky(scene);
      scene.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.03).texture;
      scene.environmentIntensity = .65;
      scene.add(new T.HemisphereLight(0xfff8ef,0x9cb3ed,.83));
      for(const [x,y,z,color,intensity] of [
        [-4,5,4,0xfff0d7,2.15], [3,3,-3,0xbdfcff,3.9], [4,0,4,0xffc3a1,.54]
      ]) {
        const light = new T.DirectionalLight(color,intensity);
        light.position.set(x,y,z);
        scene.add(light);
      }
      // Work in the GLB's original millimetres around the centre of the eyes.
      const portrait = new T.Group();
      hero.scale.setScalar(1/hero.children[0].scale.x);
      hero.position.set(0,-743,-138);
      portrait.add(hero);
      portrait.rotation.set(-.04,.23,.15,'ZXY');
      portrait.position.set(8,-54,0);
      scene.add(portrait);
      star(scene,45,99,81,0).rotation.set(-.16,-.32,-.22);
      sparkle(scene,64,132,11);
      sparkle(scene,139,41,7);
      sparkle(scene,-140,54,17);
      sparkle(scene,-151,88,7);
      const camera = new T.PerspectiveCamera(58.5,1,1,1300);
      camera.position.z = 312;
      renderer.render(scene,camera);
      return renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1];
    };
  `}
}).outputFiles[0].text;

(async () => {
  const browser = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage();
    await page.addScriptTag({content:js});
    const jpeg = await page.evaluate(data => window.renderIcon(data), fs.readFileSync(model,'base64'));
    fs.mkdirSync(path.dirname(output), {recursive:true});
    fs.writeFileSync(output, Buffer.from(jpeg,'base64'));
    console.log(output, fs.statSync(output).size, 'bytes');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

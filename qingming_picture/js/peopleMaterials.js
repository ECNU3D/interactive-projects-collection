// 和 blender/people.py 共享 UV 标记。X 为关节组，Y 为面料编号。
// 步态、重心、视线和呼吸只传一次实例属性。阴影和主画面共用同一套变形。
import * as THREE from 'three';
import { getTexture } from './textures.js';

const rig = `
attribute vec4 stride; // 摆腿、提膝、前倾、呼吸
attribute vec3 expression; // 转头、肤色明度、桥面坡度
attribute vec4 poseCue; // 招手或捧物、点头、柜内暖光、空出的手
void pivot(inout vec2 p, inout vec2 n, vec2 centre, float angle) {
  float c = cos(angle), s = sin(angle);
  mat2 rot = mat2(c, s, -s, c);
  p = centre + rot * (p - centre);
  n = rot * n;
}
void pose(inout vec3 p, inout vec3 n) {
  float part = abs(uv.x);
  float side = part == 3.0 ? sign(uv.x) : sign(p.x);
  float walk = stride.x;
  float idle = stride.w;
  float dip = -0.039 * walk * walk;
  if (part >= 7.0) {
    // 驴马、犬、猪等沿局部 X 轴前行。stride.z 为其腿长。
    if (part == 8.0) {
      float h = stride.z;
      float leg = sign(p.z*p.x);
      float w = 1.0-smoothstep(0.0,h*1.17,p.y);
      p.x += leg*walk*w*h*.36;
      p.y += w*h*.144*max(leg*stride.y,0.0);
      p.y += expression.z*dot(p.xz,vec2(instanceMatrix[0].x,instanceMatrix[2].x))*w;
    } else if (part == 9.0) {
      p.y += stride.z*(.032*idle+.045*walk);
      p.z += stride.z*.032*idle;
    } else if (part == 10.0) {
      p.z += .116*idle*stride.z;
    }
    return;
  }
  if (part == 3.0) {
    // 摆动腿屈膝，支撑腿伸直。脚掌补偿髋部旋转，保持落地。
    float bend = 0.41 * max(0.0, side * stride.y);
    float thigh = -side * walk * .315 - bend;
    float ankle = 1.0 - smoothstep(.08,.22,p.y);
    float shin = 1.0 - smoothstep(.38,.54,p.y);
    pivot(p.yz,n.yz,vec2(.072,0.),-(thigh+2.0*bend)*ankle);
    pivot(p.yz,n.yz,vec2(.455,.018),2.0*bend*shin);
    pivot(p.yz,n.yz,vec2(.865,0.),thigh*(1.-smoothstep(.82,.92,p.y)));
    // 鞋底随桥拱斜率抬升，过渡到膝下一带，肩部仍保持竖直。
    float dx = dot(p.xz,vec2(instanceMatrix[0].x,instanceMatrix[2].x));
    p.y += expression.z*dx*(1.-smoothstep(.095,.68,p.y));
  } else if (part == 4.0) {
    // 下襕随膝盖及步伐起伏
    float loose = 1.-smoothstep(.17,.91,p.y);
    float across = clamp(p.x*7.,-1.,1.);
    float lift = max(across*stride.y,0.);
    float knee = 1.-smoothstep(.56,.91,p.y);
    p.z *= 1. + .46*abs(walk)*loose;
    p.z += (.101*walk*across + .012*idle)*loose + .116*lift*knee;
    float dx = dot(p.xz,vec2(instanceMatrix[0].x,instanceMatrix[2].x));
    p.y += expression.z*dx*(1.-smoothstep(.19,.68,p.y));
    p.y += (.034*abs(walk)+.068*lift)*loose;
  } else {
    if (part == 1.0) {
      pivot(p.xz,n.xz,vec2(0.),expression.x);
      pivot(p.yz,n.yz,vec2(1.415,0.),.033*idle-.38*stride.z+poseCue.y);
    } else if (part == 2.0) {
      if (side*poseCue.w>0. && poseCue.x>0.) {
        float elbow = 1.-smoothstep(1.025,1.185,p.y);
        pivot(p.yz,n.yz,vec2(1.09,-.034),-1.04*elbow*poseCue.x);
        pivot(p.yz,n.yz,vec2(1.31,0.),-.78*poseCue.x);
        if (poseCue.w<1.5) pivot(p.xz,n.xz,vec2(.256*side,0.),.19*idle*poseCue.x*side);
      }
      pivot(p.yz,n.yz,vec2(1.31,0.),side*(.30*walk+.04*idle));
    } else if (part == 5.0) {
      pivot(p.yz,n.yz,vec2(1.42,0.),.05*walk-stride.z);
    } else if (part == 6.0) {
      pivot(p.yz,n.yz,vec2(1.09,.05),.11*idle-.15*poseCue.x);
    } else if (part == 0. && poseCue.x < -1.) {
      // 前手离肩膀约一尺，握把处向轿杠斜度靠拢。
      p.y += expression.z * instanceMatrix[2].x * p.z * smoothstep(.10,.25,p.z);
    } else if (part == 0. && poseCue.x<0. && poseCue.x>=-1.) {
      // 抬起托盘或账册，靠手肘处平滑过渡，肩部保持原位。
      float grip = smoothstep(.147,.205,p.z);
      p.y -= .071*grip*poseCue.x;
      p.z -= .034*grip*poseCue.x;
    }
    if (poseCue.x>=-1.) {
      pivot(p.yz,n.yz,vec2(1.,0.),stride.z+.008*idle);
      p.y += .005*idle*clamp((p.y-1.)*3.,0.,1.);
    }
  }
  if (poseCue.x>=-1.) {
    p.x += .02*walk*min(1.,p.y*1.2);
    p.y += dip;
  } else if (part==3.) {
    p.y += dip*(1.-smoothstep(.1,.76,p.y));
  }
}
`;

function prepareSurface(shader) {
  shader.vertexShader =
    rig +
    `
    varying vec3 garment;
  ` +
    shader.vertexShader
      .replace(
        '#include <beginnormal_vertex>',
        `
      #include <beginnormal_vertex>
      vec3 figure = position;
      pose(figure, objectNormal);
    `,
      )
      .replace('#include <begin_vertex>', 'vec3 transformed = figure;')
      .replace(
        '#include <color_vertex>',
        `
      vColor = color;
      if (uv.y == 1.0 || uv.y == 3.0) vColor.rgb *= instanceColor;
      if (uv.y == 2.0) vColor.rgb *= expression.y;
      vColor.rgb *= vec3(1.) + vec3(.33,.19,.08)*poseCue.z*smoothstep(.35,1.42,position.y);
      garment = vec3(position.x + .68*position.z, position.y, uv.y);
    `,
      );
  shader.uniforms.hemp = { value: getTexture('robe') };
  shader.uniforms.brocade = { value: getTexture('brocade') };
  shader.fragmentShader =
    `
    varying vec3 garment;
    uniform sampler2D hemp, brocade;
  ` +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    if (abs(garment.z-1.) < .1) diffuseColor.rgb *= texture2D(hemp, garment.xy * 3.3).rgb * 1.58;
    if (garment.z > 2.9) diffuseColor.rgb *= texture2D(brocade, garment.xy * 1.6).rgb * 1.66;
  `,
    );
}

export function peopleMaterials() {
  const surface = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 });
  surface.shadowSide = THREE.DoubleSide;
  surface.onBeforeCompile = prepareSurface;
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (shader) => {
    shader.vertexShader =
      rig +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 figureNormal = normal;
      pose(transformed, figureNormal);
    `,
      );
  };
  return { surface, depth };
}

// 柔和的脚底遮蔽。人物进入建筑阴影、实时投影变浅时仍能看清与地面的接触。
export function contactShadows(count) {
  const pixels = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 4096; i++) {
    const x = ((i % 64) - 31.5) / 32,
      z = (Math.floor(i / 64) - 31.5) / 32;
    pixels[4 * i + 3] = Math.round(136 * Math.max(0, 1 - x * x - z * z) ** 2.5);
  }
  const map = new THREE.DataTexture(pixels, 64, 64);
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const patches = new THREE.InstancedMesh(plane, mat, count);
  patches.name = '脚底接触阴影';
  patches.frustumCulled = false;
  patches.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  patches.count = 0;
  return patches;
}

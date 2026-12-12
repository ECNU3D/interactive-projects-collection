import * as THREE from 'three';
import { castMarkers } from './cast-markers.js';

// Coordinates refer to the individual sitter's eye corners, lids and resting lip seam.
export function castExpression(id, model, height) {
  const marks=castMarkers[id];
  if (!marks) return null;
  const expression={ value:new THREE.Vector4() };
  const material=model.material.find(m=>m.name==='cast-portrait-'+id);
  const uniforms={
    expression, headPivot:{value:marks.neck*height/1.66}, headScale:{value:height/1.66},
    leftLid:{value:new THREE.Vector4(...marks.left)}, rightLid:{value:new THREE.Vector4(...marks.right)},
    lipSeam:{value:new THREE.Vector4(...marks.mouth)}
  };
  function moveHead(shader) {
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader='uniform vec4 expression;uniform float headPivot,headScale;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 pivot=vec3(0.,headPivot,0.);
      float neck=smoothstep(-.043*headScale,.056*headScale,position.y-headPivot);
      float yaw=neck*expression.z,pitch=neck*expression.w;
      vec3 p=transformed-pivot;
      p.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*p.xz;
      p.yz=mat2(cos(pitch),sin(pitch),-sin(pitch),cos(pitch))*p.yz;
      transformed=p+pivot;`);
  }
  const profile=model.material.find(m=>m.name==='cast-profile-'+id);
  profile.onBeforeCompile=moveHead;
  profile.customProgramCacheKey=()=>'garden-portrait-profile-v1';
  material.onBeforeCompile=shader=>{
    moveHead(shader);
    shader.fragmentShader=`uniform vec4 expression,leftLid,rightLid,lipSeam;
      vec3 eyelid(sampler2D portrait,vec3 base,vec2 uv,vec4 mark,float shut){
        vec2 local=(uv-mark.xy)/mark.zw;
        float curve=sqrt(max(0.,1.-local.x*local.x));
        float band=(1.-smoothstep(.90,1.09,abs(local.x)))*(1.-smoothstep(.96,1.32,abs(local.y)/max(.05,curve)));
        float line=mix(-1.12,.97,shut)*curve;
        float cover=(1.-smoothstep(line-.12,line+.12,local.y))*band*smoothstep(.02,.38,shut);
        vec3 skin=texture2D(portrait,vec2(uv.x,mark.y-mark.w*(1.25+.35*curve))).rgb;
        float crease=exp(-pow((local.y-line)/.15,2.))*shut;
        return mix(base,skin*(1.-.42*crease),cover);
      }\n`+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 uv=vMapUv;
      vec2 rel=(uv-lipSeam.xy)/lipSeam.zw;
      float span=pow(max(0.,1.-rel.x*rel.x),.72);
      float opening=.32*expression.x*span;
      float region=(1.-smoothstep(.85,1.32,abs(rel.x)))*(1.-smoothstep(.65,1.72,abs(rel.y)));
      vec2 moved=uv;
      moved.y-=sign(rel.y)*min(abs(rel.y),opening)*lipSeam.w*region;
      vec3 dye=texture2D(map,moved).rgb;
      float gap=(1.-smoothstep(opening-.075,opening+.09,abs(rel.y)))*region*expression.x;
      dye=mix(dye,vec3(.068,.016,.018),gap*.88);
      dye=eyelid(map,dye,uv,leftLid,expression.y);
      dye=eyelid(map,dye,uv,rightLid,expression.y);
      diffuseColor.rgb*=dye;`);
    // The reference contains a diffuse studio exposure. Keep the garden's colour
    // and time of day while avoiding a second hard shadow over the eye sockets.
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 eyeCentre=(leftLid.xy+rightLid.xy)*.5;
      vec2 radius=vec2(abs(rightLid.x-leftLid.x)*1.23,(lipSeam.y-eyeCentre.y)*1.94);
      float complexion=1.-smoothstep(.73,1.1,length((vMapUv-eyeCentre-vec2(0.,radius.y*.07))/radius));
      vec3 illumination=ambientLightColor;
      #if NUM_HEMI_LIGHTS > 0
        illumination+=hemisphereLights[0].skyColor;
      #endif
      #if NUM_DIR_LIGHTS > 0
        illumination+=directionalLights[0].color*.38;
      #endif
      vec3 softLight=clamp(.32+illumination*.36,vec3(.43),vec3(1.04));
      outgoingLight=mix(outgoingLight,diffuseColor.rgb*softLight,complexion*.88);
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=>'garden-portrait-expression-v1';
  return expression;
}

// Combine short-radius contact shading and aerial light in one HDR pass.
// On phones and WebGL1 the ordinary, multisampled Three.js canvas is enough.
import * as THREE from 'three';
import { solar } from './daylight.js';

export function finishing(renderer, scene, camera) {
  const capable = renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float');
  const dims = new THREE.Vector2(),
    sunUV = new THREE.Vector3();
  let rt,
    level = 0;
  const post = new THREE.Scene(),
    flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const material = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      frame: { value: null },
      depth: { value: null },
      dims: { value: dims },
      sunUV: { value: sunUV },
      clip: { value: new THREE.Vector2(camera.near, camera.far) },
      heat: { value: 1 },
    },
    vertexShader: `
      varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader: `
      uniform sampler2D frame, depth;
      uniform vec2 dims, clip;
      uniform vec3 sunUV;
      uniform float heat;
      varying vec2 v;
      float distanceAt(vec2 uv){
        float z=texture2D(depth,uv).r;
        return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
      }
      // Symmetric pairs cancel planar slopes. Suppress responses at silhouettes.
      float crease(vec2 offset,float d,float radius){
        vec2 h=(d-vec2(distanceAt(v+offset),distanceAt(v-offset)))/radius;
        vec2 s=h*inversesqrt(h*h+1.);
        float valid=1.-smoothstep(.52,1.65,radius*max(abs(h.x),abs(h.y)));
        return valid*max(0.,s.x+s.y-.065);
      }
      void main(){
        vec3 c=texture2D(frame,v).rgb;
        float d=distanceAt(v);
        float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(d<66.){
          float ao=0.;
          float r=clamp(dims.y*.25/d,3.,40.);
          vec2 a=vec2(cos(noise*1.3),sin(noise*1.3));
          for(int i=0;i<7;i++){
            float span=1.+(float(i)+.35)*r/7.;
            ao+=crease(round(a*span)/dims,d,span*d*1.18/dims.y);
            a=mat2(.6235,.7818,-.7818,.6235)*a;
          }
          c*=1.-min(.44,ao*.11)*(1.-smoothstep(25.,66.,d));
        }
        // Sun visibility taken from the depth buffer, including trees and roof lines.
        if(sunUV.z>0.){
          vec2 toSun=sunUV.xy-v;
          float range=length(toSun*vec2(dims.x/dims.y,1.));
          float scatter=0.;
          for(int i=0;i<16;i++){
            float f=(float(i)+noise)*.058;
            vec2 p=v+toSun*f;
            float sky=step(.999975,texture2D(depth,p).r);
            scatter+=sky*(1.-f*.64);
          }
          float glow=exp(-3.6*range);
          c+=vec3(1.,.63,.27)*glow*scatter*.039*sunUV.z*heat;
        }
        // Skylight in shadows, warm direct light and a soft shoulder for bright water.
        float l=dot(c,vec3(.2126,.7152,.0722));
        c+=vec3(.003,.009,.013)*max(0.,1.-l*5.);
        c*=mix(vec3(.88,.985,1.055),vec3(1.075,1.,.925),smoothstep(.04,.55,l)*heat);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(noise-.5)/255.;
      }`,
  });
  post.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  function resize(value) {
    level = capable ? value : 0;
    if (rt) {
      rt.dispose();
      rt = null;
    }
    if (!level) return;
    renderer.getDrawingBufferSize(dims);
    rt = new THREE.WebGLRenderTarget(dims.x, dims.y, {
      type: THREE.HalfFloatType,
      samples: Math.min(level === 2 ? 4 : 2, renderer.capabilities.maxSamples),
      depthTexture: new THREE.DepthTexture(dims.x, dims.y, THREE.UnsignedIntType),
    });
    material.uniforms.frame.value = rt.texture;
    material.uniforms.depth.value = rt.depthTexture;
  }
  return {
    resize,
    render(period) {
      if (!level) {
        renderer.render(scene, camera);
        return;
      }
      const v = solar.clone().transformDirection(camera.matrixWorldInverse);
      sunUV.copy(v).applyMatrix4(camera.projectionMatrix).multiplyScalar(0.5).addScalar(0.5);
      sunUV.z = THREE.MathUtils.smoothstep(-v.z, 0.42, 0.74);
      material.uniforms.heat.value = [1, 0.23, 1.13, 0][period];
      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(post, flat);
    },
  };
}

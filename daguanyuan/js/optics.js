import * as THREE from 'three';

// The walking camera's depth and colour are captured together. Water retains its own reflection pass.
const triangleVertex=`
  varying vec2 screenUV;
  void main() { screenUV=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }
`;
function screenMaterial(fragmentShader,uniforms) {
  return new THREE.ShaderMaterial({vertexShader:triangleVertex,fragmentShader,uniforms,
    depthTest:false,depthWrite:false});
}

export class GardenCamera {
  constructor(renderer,touch) {
    this.renderer=renderer;
    this.enabled=renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float');
    if(!this.enabled) return;
    this.frame=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:true});
    this.frame.samples=touch?0:Math.min(2,renderer.capabilities.maxSamples);
    this.frame.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
    this.glow=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:false});
    this.pixel=new THREE.Vector2();this.size=new THREE.Vector2();
    this.screenCamera=new THREE.Camera();
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
    this.extract=screenMaterial(`
      uniform sampler2D frame;
      uniform vec2 pixel;
      varying vec2 screenUV;
      vec3 lights(vec2 uv){
        vec3 c=texture2D(frame,uv).rgb;
        float v=dot(c,vec3(.24,.66,.10));
        return c*smoothstep(.75,2.15,v);
      }
      void main(){
        vec2 r=pixel*1.45;
        gl_FragColor=vec4(.25*(lights(screenUV+r)+lights(screenUV-r)+lights(screenUV+vec2(r.x,-r.y))+lights(screenUV+vec2(-r.x,r.y))),1.);
      }`,{frame:{value:this.frame.texture},pixel:{value:this.pixel}});
    this.finish=screenMaterial(`
      uniform sampler2D frame,depths,glow;
      uniform vec2 pixel,focal,clip;
      varying vec2 screenUV;
      vec3 viewPos(vec2 uv) {
        float d=texture2D(depths,uv).r;
        float z=(clip.x*clip.y)/(clip.y-d*(clip.y-clip.x));
        return vec3((uv*2.-1.)*focal*z,-z);
      }
      float cavity(vec3 p,vec3 n) {
        float dist=-p.z;
        float radius=clamp(dist*.029,.38,1.18);
        vec2 extent=radius/(2.*max(.55,dist)*focal);
        float occ=0.;
        for(int i=0;i<SAMPLES;i++) {
          float s=(float(i)+.65)/float(SAMPLES);
          float theta=float(i)*2.39996;
          vec2 tap=clamp(screenUV+vec2(cos(theta),sin(theta))*sqrt(s)*extent,pixel,1.-pixel);
          vec3 offset=viewPos(tap)-p;
          float len=length(offset);
          float angular=max(0.,dot(n,offset)/max(.001,len)-.075);
          occ+=angular*(1.-smoothstep(.15*radius,1.55*radius,len));
        }
        return clamp(1.-occ*(2.7/float(SAMPLES))*(1.-smoothstep(24.,65.,dist)),.58,1.);
      }
      void main(){
        vec3 p=viewPos(screenUV);
        vec3 n=cross(dFdx(p),dFdy(p));n/=max(length(n),.000001);
        vec3 hdr=texture2D(frame,screenUV).rgb;
        if(-p.z<65.) hdr*=cavity(p,n);
        vec3 halo=vec3(0.);
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
          float w=(i==0?2.:1.)*(j==0?2.:1.);
          halo+=w*texture2D(glow,screenUV+vec2(float(i),float(j))*pixel*6.3).rgb;
        }
        gl_FragColor=vec4(hdr+halo*.006,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replaceAll('SAMPLES',touch?'5':'10'),{
        frame:{value:this.frame.texture},depths:{value:this.frame.depthTexture},glow:{value:this.glow.texture},
        pixel:{value:this.pixel},focal:{value:new THREE.Vector2()},clip:{value:new THREE.Vector2()},
      });
    this.screen=new THREE.Mesh(geometry,this.extract);
    this.screen.frustumCulled=false;
    this.effects=new THREE.Scene();this.effects.add(this.screen);
  }
  render(scene,camera) {
    const renderer=this.renderer;
    if(!this.enabled) {renderer.render(scene,camera);return;}
    renderer.getDrawingBufferSize(this.size);
    const {x:w,y:h}=this.size;
    if(this.frame.width!==w || this.frame.height!==h) {
      this.frame.setSize(w,h);this.glow.setSize(Math.max(1,Math.ceil(w/4)),Math.max(1,Math.ceil(h/4)));
      this.pixel.set(1/w,1/h);
    }
    const uniforms=this.finish.uniforms;
    uniforms.focal.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);
    uniforms.clip.value.set(camera.near,camera.far);
    const reset=renderer.info.autoReset;
    renderer.info.autoReset=false;renderer.info.reset();
    renderer.setRenderTarget(this.frame);renderer.render(scene,camera);
    this.screen.material=this.extract;
    renderer.setRenderTarget(this.glow);renderer.render(this.effects,this.screenCamera);
    this.screen.material=this.finish;
    renderer.setRenderTarget(null);renderer.render(this.effects,this.screenCamera);
    renderer.info.autoReset=reset;
  }
}

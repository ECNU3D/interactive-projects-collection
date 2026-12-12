import * as THREE from 'three';

// The same dome is drawn by both the walking camera and the creek's reflected camera.
export function gardenSky(panorama) {
  const uniforms = {
    photo:{value:panorama}, solar:{value:new THREE.Vector3()}, lunar:{value:new THREE.Vector3()},
    sunHeight:{value:1}, cloudDrift:{value:0}, morning:{value:0},hazeColor:{value:new THREE.Color()},
  };
  const material = new THREE.ShaderMaterial({
    uniforms, side:THREE.BackSide, depthWrite:false, depthTest:false, extensions:{derivatives:true},
    vertexShader:`
      varying vec3 bearing;
      void main(){
        bearing=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:`
      uniform sampler2D photo;
      uniform vec3 solar,lunar,hazeColor;
      uniform float sunHeight,cloudDrift,morning;
      varying vec3 bearing;
      const float pi=3.14159265;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float stars(vec2 uv,vec2 grid){
        vec2 p=uv*grid;
        vec2 cell=floor(p);
        float seed=hash(cell);
        vec2 center=.18+.64*vec2(hash(cell+3.),hash(cell+7.));
        float d=length(fract(p)-center);
        float radius=.043+.051*seed;
        float aa=clamp(fwidth(p.x)*.45,.014,.13);
        return step(.979,seed)*(1.-smoothstep(radius-aa,radius+aa,d))*(.12+.66*pow(hash(cell+21.),2.));
      }
      void main(){
        vec3 dir=normalize(bearing);
        vec2 uv=vec2(atan(dir.z,dir.x)/(2.*pi)+.5,asin(clamp(dir.y,-1.,1.))/pi+.5);
        float h=clamp(dir.y,0.,1.);
        float day=smoothstep(-.025,.38,sunHeight);
        float twilight=smoothstep(-.24,.045,sunHeight);
        float night=1.-smoothstep(-.235,-.045,sunHeight);
        float sunAngle=length(dir-solar), moonAngle=length(dir-lunar);
        float facing=dot(dir,solar)*.5+.5;
        float band=exp(-h*3.6);
        vec3 daySky=mix(vec3(.60,.76,.88),vec3(.075,.245,.55),pow(h,.52));
        vec3 nightSky=mix(vec3(.034,.060,.114),vec3(.0045,.012,.035),pow(h,.55));
        vec3 dusk=mix(mix(vec3(.57,.27,.255),vec3(.59,.41,.39),morning),vec3(.025,.055,.165),pow(h,.52));
        dusk+=vec3(1.42,.33,.024)*pow(facing,4.)*band;
        dusk+=morning*vec3(.12,.045,.10)*band;
        vec3 sky=mix(nightSky,mix(dusk,daySky,day),twilight);
        vec2 cloudUV=vec2(fract(uv.x+cloudDrift),max(.507,uv.y));
        vec3 cloudPhoto=texture2D(photo,cloudUV, fwidth(cloudUV.x)>.5 ? -12. : 0.).rgb;
        float ratio=cloudPhoto.r/max(.018,cloudPhoto.b);
        float coverage=smoothstep(.40,.91,ratio)*smoothstep(-.035,.055,dir.y);
        float detail=smoothstep(.21,.92,dot(cloudPhoto,vec3(.26,.64,.10)));
        vec3 noonCloud=mix(vec3(.39,.45,.54),vec3(1.46,1.49,1.47),detail);
        vec3 duskCloud=mix(vec3(.115,.095,.16),mix(vec3(.57,.295,.305),vec3(1.33,.48,.185),pow(facing,2.)),detail);
        vec3 darkCloud=mix(vec3(.013,.020,.043),vec3(.061,.078,.113),detail);
        vec3 cloud=mix(darkCloud,mix(duskCloud,noonCloud,day),twilight);
        sky=mix(sky,cloud,coverage*.94);
        sky=mix(hazeColor,sky,smoothstep(-.015,.034,dir.y));
        sky+=vec3(1.0,.57,.23)*exp(-sunAngle*(11.+day*7.))*twilight*(1.-coverage*.74);
        float disk=1.-smoothstep(.006,.010,sunAngle);
        sky+=disk*vec3(9.,5.9,3.4)*twilight*(1.-coverage*.86)*smoothstep(-.02,.01,dir.y);
        float star=stars(uv,vec2(590.,275.))+.48*stars(uv+vec2(.12,.24),vec2(321.,164.));
        sky+=vec3(.60,.70,.84)*star*night*(1.-coverage*.96)*smoothstep(.035,.25,h);
        float moon=1.-smoothstep(.010,.014,moonAngle);
        vec3 mEast=normalize(cross(vec3(0.,1.,0.),lunar));
        vec2 m=vec2(dot(dir,mEast),dot(dir,cross(lunar,mEast)))/.012;
        float maria=.81+.12*sin(m.x*9.+sin(m.y*5.))+.055*cos(m.y*18.+m.x*7.);
        sky+=(vec3(.71,.84,1.)*exp(-moonAngle*26.)*.14+vec3(2.3,2.23,2.0)*moon*maria)
                *night*(1.-coverage*.90)*smoothstep(-.018,.025,dir.y);
        gl_FragColor=vec4(sky,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),material);
  dome.frustumCulled=false;dome.renderOrder=-1000;dome.name='园中天幕';
  return dome;
}

import * as T from 'three'
// 地形与草丛着色器共用的 uniform：火烧贴图、玩家位置（压草）、云影时间。
// 贴图覆盖直径 1,248 米的野外，R 通道是烧焦程度，G 通道是正在燃烧的亮度。
const blank=new T.DataTexture(new Uint8Array([0,0]),1,1,T.RGFormat);blank.needsUpdate=true
export const scorch={map:{value:blank},player:{value:new T.Vector3(0,-99,0)},time:{value:0},cloud:{value:1}}
export const SCORCH_SPAN=1248
export const scorchGLSL=`uniform sampler2D scorchMap;uniform vec3 scorchPlayer;uniform float scorchTime,scorchCloud;
vec2 scorchUv(vec2 p){return vec2(.5+p.x/${SCORCH_SPAN}.,.5+p.y/${SCORCH_SPAN}.);}
float cloudShade(vec2 p){
 vec2 w=p*.0052+vec2(scorchTime*.011,scorchTime*.0047);
 float n=sin(w.x*3.1+sin(w.y*2.3))*sin(w.y*2.7+sin(w.x*1.7))+.5*sin(w.x*6.3-w.y*4.1+1.7);
 return smoothstep(.18,.7,n)*scorchCloud;
}
`
export function bindScorch(sh){
 sh.uniforms.scorchMap=scorch.map;sh.uniforms.scorchPlayer=scorch.player;sh.uniforms.scorchTime=scorch.time;sh.uniforms.scorchCloud=scorch.cloud
}

import * as T from 'three'
// 地形与草丛着色器共用的 uniform：火烧贴图、玩家位置（压草）、云影时间。
// 贴图覆盖直径 1,248 米的野外，R 通道是烧焦程度，G 通道是正在燃烧的亮度。
const blank=new T.DataTexture(new Uint8Array([0,0]),1,1,T.RGFormat);blank.needsUpdate=true
const blankCut=new T.DataTexture(new Uint8Array([0]),1,1,T.RedFormat);blankCut.needsUpdate=true
// cut：割草贴图（R 通道为 1 表示这一格的草被砍掉了）；gust：出剑扬起的风，xyz 为位置，w 为强度
// sun：太阳方向，w 为白天程度，地形按它算明暗
export const scorch={map:{value:blank},cut:{value:blankCut},gust:{value:new T.Vector4(0,-99,0,0)},sun:{value:new T.Vector4(0,1,0,1)},player:{value:new T.Vector3(0,-99,0)},time:{value:0},cloud:{value:1}}
export const CUT_N=1024
export const SCORCH_SPAN=1248
export const scorchGLSL=`uniform sampler2D scorchMap,scorchCut;uniform vec3 scorchPlayer;uniform vec4 scorchGust,scorchSun;uniform float scorchTime,scorchCloud;
vec2 scorchUv(vec2 p){return vec2(.5+p.x/${SCORCH_SPAN}.,.5+p.y/${SCORCH_SPAN}.);}
float cloudShade(vec2 p){
 vec2 w=p*.0052+vec2(scorchTime*.011,scorchTime*.0047);
 float n=sin(w.x*3.1+sin(w.y*2.3))*sin(w.y*2.7+sin(w.x*1.7))+.5*sin(w.x*6.3-w.y*4.1+1.7);
 return smoothstep(.18,.7,n)*scorchCloud;
}
`
export function bindScorch(sh){
 sh.uniforms.scorchMap=scorch.map;sh.uniforms.scorchCut=scorch.cut;sh.uniforms.scorchGust=scorch.gust;sh.uniforms.scorchSun=scorch.sun;sh.uniforms.scorchPlayer=scorch.player;sh.uniforms.scorchTime=scorch.time;sh.uniforms.scorchCloud=scorch.cloud
}

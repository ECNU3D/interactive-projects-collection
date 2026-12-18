import {
	Color,
	FrontSide,
	Matrix4,
	Mesh,
	PerspectiveCamera,
	Plane,
	ShaderMaterial,
	UniformsLib,
	UniformsUtils,
	Vector3,
	Vector4,
	WebGLRenderTarget
} from 'three';

/**
 * Work based on :
 * https://github.com/Slayvin: Flat mirror for three.js
 * https://home.adelphi.edu/~stemkoski/ : An implementation of water shader based on the flat mirror
 * http://29a.ch/ && http://29a.ch/slides/2012/webglwater/ : Water shader explanations in WebGL
 */

class Water extends Mesh {

	constructor( geometry, options = {} ) {

		super( geometry );

		this.isWater = true;

		const scope = this;

		const textureWidth = options.textureWidth !== undefined ? options.textureWidth : 512;
		const textureHeight = options.textureHeight !== undefined ? options.textureHeight : 512;

		const clipBias = options.clipBias !== undefined ? options.clipBias : 0.0;
		const alpha = options.alpha !== undefined ? options.alpha : 1.0;
		const time = options.time !== undefined ? options.time : 0.0;
		const normalSampler = options.waterNormals !== undefined ? options.waterNormals : null;
		const sunDirection = options.sunDirection !== undefined ? options.sunDirection : new Vector3( 0.70707, 0.70707, 0.0 );
		const sunColor = new Color( options.sunColor !== undefined ? options.sunColor : 0xffffff );
		const waterColor = new Color( options.waterColor !== undefined ? options.waterColor : 0x7F7F7F );
		const eye = options.eye !== undefined ? options.eye : new Vector3( 0, 0, 0 );
		const distortionScale = options.distortionScale !== undefined ? options.distortionScale : 20.0;
		const side = options.side !== undefined ? options.side : FrontSide;
		const fog = options.fog !== undefined ? options.fog : false;

		//

		const mirrorPlane = new Plane();
		const normal = new Vector3();
		const mirrorWorldPosition = new Vector3();
		const cameraWorldPosition = new Vector3();
		const rotationMatrix = new Matrix4();
		const lookAtPosition = new Vector3( 0, 0, - 1 );
		const clipPlane = new Vector4();

		const view = new Vector3();
		const target = new Vector3();
		const q = new Vector4();

		const textureMatrix = new Matrix4();

		const mirrorCamera = new PerspectiveCamera();

		const renderTarget = new WebGLRenderTarget( textureWidth, textureHeight );
		const previousCamera = new Vector3(), previousKey = new Vector3(), previousDirection = new Vector3();
		const cameraDirection = new Vector3();
		const mirrorOffset = new Vector3();
		let previousDraw = -Infinity, previousFocal = 0;

		const simPars = /* glsl */ `
        uniform sampler2D waveState;
        uniform vec4 simRect;
        uniform vec2 simPixel;
        uniform float simCell,activeGrid,waveLead;
        // The solver runs at 24/36 Hz. Its G channel is vertical velocity:
        // advance only the fractional time left after the last fixed step.
        float waveHeight(vec2 p) {
            return dot(texture2D(waveState,p).rg,vec2(1.,waveLead))*activeGrid;
        }
    `;
    const mirrorShader = {

			name: 'MirrorShader',

			uniforms: UniformsUtils.merge( [
				UniformsLib[ 'fog' ],
				UniformsLib[ 'lights' ],
				{
					'normalSampler': { value: null },
					'bedSampler': { value: null },
					'mirrorSampler': { value: null },
					'alpha': { value: 1.0 },
					'time': { value: 0.0 },
					'size': { value: 1.0 },
					'distortionScale': { value: 20.0 },
					'textureMatrix': { value: new Matrix4() },
					'sunColor': { value: new Color( 0x7F7F7F ) },
					'sunDirection': { value: new Vector3( 0.70707, 0.70707, 0 ) },
					'eye': { value: new Vector3() },
					'waterColor': { value: new Color( 0x555555 ) }
				}
			] ),

			vertexShader: simPars + /* glsl */`
				uniform mat4 textureMatrix;
				uniform vec3 eye,mirrorOffset;
				attribute float bankDepth;
				varying float streamDepth;
				uniform float time;

				varying vec4 mirrorCoord;
				varying vec4 worldPosition;

				#include <common>
				#include <fog_pars_vertex>
				#include <shadowmap_pars_vertex>
				#include <logdepthbuf_pars_vertex>

				void main() {
					vec4 worldPositionFlat=modelMatrix*vec4(position,1.);
                    vec2 p=worldPositionFlat.xz;
                    vec2 uv=(p-simRect.xy)/simRect.zw;
                    float height=waveHeight(uv)
                         +.032*sin(dot(p,vec2(1.42,.82))+time*1.61)
                         +.016*sin(dot(p,vec2(-.75,2.41))+time*2.04);
                    worldPosition = worldPositionFlat;
                    worldPosition.y+=height*smoothstep(-.2,.34,bankDepth);
                    streamDepth=bankDepth+height;
                    // Reproject the cached reflection from the current viewpoint.
                    // Near the skiff the reflected objects sit just above water,
                    // while longer rays generally see the banks and tall bridge.
                    vec2 ray=p-eye.xz;
                    float eyeHeight=max(.25,eye.y-worldPositionFlat.y);
                    float objectHeight=mix(1.1,6.,smoothstep(9.,196.,dot(ray,ray)));
                    float parallax=objectHeight/(objectHeight+eyeHeight+mirrorOffset.y);
                    worldPositionFlat.xz+=(mirrorOffset.xz+mirrorOffset.y*ray/eyeHeight)*parallax;
                    mirrorCoord=textureMatrix*worldPositionFlat;
                    vec4 mvPosition=viewMatrix*worldPosition;
                    gl_Position=projectionMatrix*mvPosition;

				#include <beginnormal_vertex>
				#include <defaultnormal_vertex>
				#include <logdepthbuf_vertex>
				#include <fog_vertex>
				#include <shadowmap_vertex>
			}`,

			fragmentShader: simPars + /* glsl */`
				uniform sampler2D mirrorSampler;
				uniform sampler2D bedSampler;
				varying float streamDepth;
				uniform float alpha;
				uniform float time;
				uniform float size;
				uniform float distortionScale;
				uniform vec4 hull[4], course[4], blade[4];
				uniform sampler2D foamNoise;
				uniform sampler2D normalSampler;
				uniform vec3 sunColor;
				uniform vec3 sunDirection;
				uniform vec3 eye;
				uniform vec3 waterColor;

				varying vec4 mirrorCoord;
				varying vec4 worldPosition;

				vec4 getNoise( vec2 uv ) {
					vec2 crosswind = mat2(.78,.625,-.625,.78)*uv;
					vec2 uv0 = uv / 7.3 + vec2(.007,-.011)*time;
					vec2 uv1 = crosswind / 13.7 + vec2(-.004,.008)*time;
					vec2 uv2 = uv / vec2(30.,37.) + vec2(.002,.004)*time;
					vec2 uv3 = crosswind / vec2(43.,31.) + vec2(-.002,.003)*time;
					vec4 noise = texture2D( normalSampler, uv0 ) +
						texture2D( normalSampler, uv1 ) +
						texture2D( normalSampler, uv2 ) +
						texture2D( normalSampler, uv3 );
					return noise * 0.5 - 1.0;
				}

				
				#include <common>
				#include <packing>
				#include <bsdfs>
				#include <fog_pars_fragment>
				#include <logdepthbuf_pars_fragment>
				#include <lights_pars_begin>
				#include <shadowmap_pars_fragment>
				#include <shadowmask_pars_fragment>

				void main() {

					#include <logdepthbuf_fragment>
                    if(streamDepth<-.45) discard;
                    vec2 p=worldPosition.xz;
                    vec3 toEye=eye-worldPosition.xyz;
                    float viewDist=length(toEye);
                    vec3 ray=toEye/max(.01,viewDist);
                    float nearField=1.-smoothstep(85.,198.,viewDist);
                    vec2 drift=p+vec2(.07,.42)*time;
                    vec3 fine=texture2D(foamNoise,drift*.143).rgb;
                    vec3 silk=texture2D(foamNoise,(drift+vec2(fine.r,fine.g)*.59)*vec2(.093,.057)).rgb;
                    vec3 mud=texture2D(foamNoise,p*vec2(.013,.007)+vec2(0.,time*.002)).rgb;
                    vec4 noise=getNoise((p+vec2(.011,.138)*time+silk.rg*.17)*size);
                    vec2 slope=noise.xy*mix(.54,1.17,mud.g);
                    // Long swells refract the reflections in the same directions as the mesh.
                    slope-=vec2(1.42,.82)*.032*cos(dot(p,vec2(1.42,.82))+time*1.61)
                          +vec2(-.75,2.41)*.016*cos(dot(p,vec2(-.75,2.41))+time*2.04);
                    float shore=smoothstep(.0,1.4,streamDepth);
                    vec2 uv=(p-simRect.xy)/simRect.zw;
                    vec2 wiggle=(fine.rg-.5)*.34+(silk.gb-.5)*.29;
                    vec4 pool=texture2D(waveState,uv+wiggle/simRect.zw)*activeGrid;
                    vec2 dx=vec2(simPixel.x,0.), dz=vec2(0.,simPixel.y);
                    vec2 gradient=vec2(
                        waveHeight(uv+dx)-waveHeight(uv-dx),
                        waveHeight(uv+dz)-waveHeight(uv-dz)
                    )*(.5/simCell);
                    slope-=gradient*1.67;
                    float turbulence=pool.a, bubbles=pool.b;
                    // Pressure ridge along either shoulder of the hull. The persistent
                    // grid continues these crests along the *previous* course downstream.
                    for(int i=0;i<4;i++){
                        vec4 boat=hull[i],f=course[i];
                        vec2 r=p-boat.xy;
                        if(dot(r,r)>1156.)continue;
                        vec2 side=vec2(f.y,-f.x);
                        float along=dot(r,f.xy), lateral=dot(r,side);
                        float x=abs(lateral), y=boat.w-along;
                        float v=f.z, beam=boat.z;
                        // Skip the expensive wave train outside its envelope.
                        if(y < -1. || y > boat.w*2.+14. || x > beam+7.+.235*max(y,0.))continue;
                        float front=smoothstep(-.21,beam*.72,y);
                        float falloff=1.-smoothstep(boat.w*1.16,boat.w*2.+14.,y);
                        float expanded=beam*.72+max(y,0.)*.235;
                        float halfWidth=mix(beam*sqrt(max(.0,1.-along*along/(boat.w*boat.w))),expanded,smoothstep(0.,boat.w*.76,y));
                        float band=x-halfWidth+wiggle.y*.92;
                        float activeWake=front*falloff*v;
                        float phase=band*6.5+.54*sin(y*1.73-time*1.64)+1.2*silk.g;
                        float rollers=(.3+.7*smoothstep(-4.,-.25,band))*exp(-abs(band)*.95);
                        slope-=activeWake*rollers*(side*sign(lateral)+f.xy*.24)*(.17*cos(phase)+.056*sin(phase*1.66));
                        float ridge=exp(-band*band*10.3);
                        float breaker=activeWake*ridge*(.72+.45*cos(phase));
                        float skirt=exp(-abs(x-beam*.91)*4.9)*(1.-smoothstep(.31,.85,abs(along)/boat.w));
                        float curl=exp(-max(y,0.)*.105)*front;
                        // Only the bow breaks continuously. Further out, the wave
                        // shoulders throw glints but no solid white strips.
                        bubbles+=curl*(activeWake*(.57*ridge+.26*rollers)+.4*breaker)+skirt*.17*v;
                        // Secondary crests fall away behind the two divergent arms.
                        float ripple=sin(phase*1.21+1.74*sin(y*1.36-.79*time+f.w)+2.1*fine.g);
                        float arms=activeWake*exp(-abs(band+.74)*.67);
                        bubbles+=arms*max(.0,ripple)*.34;
                        slope+=side*ripple*arms*.127*sign(lateral);
                        turbulence+=rollers*activeWake*.64;
                        // Eddies left by the scull as it breaks the surface.
                        vec2 fromBlade=p-blade[i].xy;
                        float d=length(fromBlade);
                        float scale=blade[i].z*exp(-d*1.72);
                        slope+=fromBlade/max(.09,d)*sin(13.*d-8.*time)*scale*.43;
                        bubbles+=scale*.92;
                    }
                    // Close to the shore capillary ripples run along the wet silt band.
                    float edge=exp(-abs(streamDepth)*3.7);
                    slope.x+=edge*.082*sin(streamDepth*19.+time*2.9+fine.r);
                    slope+=turbulence*(noise.yx*.95+(fine.gb-.5)*.22);
                    vec3 surfaceNormal=normalize(vec3(slope.x,1.,slope.y));
                    vec3 reflected=reflect(-ray,surfaceNormal);
                    float sun=max(dot(reflected,sunDirection),0.);
                    float light=pow(sun,86.)*.49+pow(sun,590.)*3.25+pow(sun,2200.)*8.4;
                    float shadow=mix(.49,1.,getShadowMask());
                    vec2 screen=mirrorCoord.xy/mirrorCoord.w;
                    vec2 offset=slope*(.013+.082/max(viewDist,1.))*distortionScale;
                    vec3 reflection=texture2D(mirrorSampler,clamp(screen+offset,.001,.999)).rgb;
                    float theta=clamp(dot(ray,surfaceNormal),0.,1.);
                    float fresnel=.082+.87*pow(1.-theta,4.6);
                    float beach=1.-smoothstep(.02,1.58,streamDepth+fine.r*.09);
                    vec3 stones=texture2D(bedSampler,p*.38+slope*.13).rgb;
                    vec3 silt=mix(vec3(.055,.096,.077),vec3(.18,.155,.067),mud.r*.76+beach*.23);
                    vec3 body=mix(waterColor,silt,.63)*(.82+.28*mud.g+.19*silk.g);
                    body=mix(body,stones*vec3(.86,.9,.61),beach*.58);
                    body*=.77+.26*dot(surfaceNormal,sunDirection);
                    body+=vec3(.029,.058,.043)*clamp(turbulence,0.,1.);
                    vec3 water=mix(body*shadow,reflection,fresnel)+sunColor*light*shadow;
                    float fleck=.39*fine.r+.28*fine.g+.33*silk.b;
                    float foamSample=texture2D(foamNoise,drift*.54+wiggle*.3).b;
                    float broken=smoothstep(.422,.606,fleck*.46+foamSample*.54);
                    float crest=smoothstep(.06,.16,pool.r)*.28;
                    float air=1.-exp(-bubbles*1.64-crest-edge*.16);
                    float foam=air*(.081+.88*broken)+smoothstep(.71,.85,air*.46+fleck*.26+foamSample*.35)*min(1.,air*2.)*.52;
                    vec3 cap=vec3(.81,.88,.77)*(.66+.49*foamSample)*shadow;
                    vec3 outgoingLight=mix(water,cap,min(.92,foam)*nearField*(.65+.35*shore));
                    gl_FragColor=vec4(outgoingLight,alpha);

					#include <tonemapping_fragment>
					#include <colorspace_fragment>
					#include <fog_fragment>	
				}`

		};

		const material = new ShaderMaterial( {
			name: mirrorShader.name,
			uniforms: UniformsUtils.clone( mirrorShader.uniforms ),
			vertexShader: mirrorShader.vertexShader,
			fragmentShader: mirrorShader.fragmentShader,
			lights: true,
			side: side,
			fog: fog
		} );

		material.uniforms[ 'mirrorSampler' ].value = renderTarget.texture;
		material.uniforms[ 'textureMatrix' ].value = textureMatrix;
		material.uniforms[ 'alpha' ].value = alpha;
		material.uniforms[ 'time' ].value = time;
		material.uniforms[ 'normalSampler' ].value = normalSampler;
		material.uniforms[ 'bedSampler' ].value = options.bedSampler;
		material.uniforms[ 'sunColor' ].value = sunColor;
		material.uniforms[ 'waterColor' ].value = waterColor;
		material.uniforms[ 'sunDirection' ].value = sunDirection;
		material.uniforms[ 'distortionScale' ].value = distortionScale;

		material.uniforms[ 'eye' ].value = eye;
		material.uniforms.mirrorOffset = { value: mirrorOffset };

		scope.material = material;
		scope.setQuality = function(level) {
			const w = [320, 640, 1024][level];
			renderTarget.setSize(w, w * .625);
			scope.userData.refreshMs = [140, 75, 40][level];
			previousDraw = -Infinity;
		};

		scope.onBeforeRender = function ( renderer, scene, camera ) {

			const now = performance.now();
			// Only the offscreen scene is rate-limited. Stale eye coordinates
			// would make close glints and Fresnel shading jump every few frames.
			eye.setFromMatrixPosition( camera.matrixWorld );
			camera.getWorldDirection( cameraDirection );
			const focal = camera.projectionMatrix.elements[ 0 ];
			if ( now - previousDraw < ( scope.userData.refreshMs ?? options.refreshMs ?? 0 ) && previousFocal === focal &&
				previousCamera.distanceToSquared( eye ) < .032 && cameraDirection.dot( previousDirection ) > .9996 &&
				previousKey.distanceToSquared( sunDirection ) < .00008 ) {
				mirrorOffset.subVectors( previousCamera, eye );
				return;
			}
			mirrorOffset.set( 0, 0, 0 );
			previousCamera.copy( eye ); previousDirection.copy( cameraDirection );
			previousKey.copy( sunDirection ); previousFocal = focal; previousDraw = now;
			mirrorWorldPosition.setFromMatrixPosition( scope.matrixWorld );
			cameraWorldPosition.copy( eye );

			rotationMatrix.extractRotation( scope.matrixWorld );

			normal.set( 0, 0, 1 );
			normal.applyMatrix4( rotationMatrix );

			view.subVectors( mirrorWorldPosition, cameraWorldPosition );

			// Avoid rendering when mirror is facing away

			if ( view.dot( normal ) > 0 ) return;

			view.reflect( normal ).negate();
			view.add( mirrorWorldPosition );

			rotationMatrix.extractRotation( camera.matrixWorld );

			lookAtPosition.set( 0, 0, - 1 );
			lookAtPosition.applyMatrix4( rotationMatrix );
			lookAtPosition.add( cameraWorldPosition );

			target.subVectors( mirrorWorldPosition, lookAtPosition );
			target.reflect( normal ).negate();
			target.add( mirrorWorldPosition );

			mirrorCamera.position.copy( view );
			mirrorCamera.up.set( 0, 1, 0 );
			mirrorCamera.up.applyMatrix4( rotationMatrix );
			mirrorCamera.up.reflect( normal );
			mirrorCamera.lookAt( target );

			mirrorCamera.far = camera.far; // Used in WebGLBackground

			mirrorCamera.updateMatrixWorld();
			mirrorCamera.projectionMatrix.copy( camera.projectionMatrix );

			// Update the texture matrix
			textureMatrix.set(
				0.5, 0.0, 0.0, 0.5,
				0.0, 0.5, 0.0, 0.5,
				0.0, 0.0, 0.5, 0.5,
				0.0, 0.0, 0.0, 1.0
			);
			textureMatrix.multiply( mirrorCamera.projectionMatrix );
			textureMatrix.multiply( mirrorCamera.matrixWorldInverse );

			// Now update projection matrix with new clip plane, implementing code from: http://www.terathon.com/code/oblique.html
			// Paper explaining this technique: http://www.terathon.com/lengyel/Lengyel-Oblique.pdf
			mirrorPlane.setFromNormalAndCoplanarPoint( normal, mirrorWorldPosition );
			mirrorPlane.applyMatrix4( mirrorCamera.matrixWorldInverse );

			clipPlane.set( mirrorPlane.normal.x, mirrorPlane.normal.y, mirrorPlane.normal.z, mirrorPlane.constant );

			const projectionMatrix = mirrorCamera.projectionMatrix;

			q.x = ( Math.sign( clipPlane.x ) + projectionMatrix.elements[ 8 ] ) / projectionMatrix.elements[ 0 ];
			q.y = ( Math.sign( clipPlane.y ) + projectionMatrix.elements[ 9 ] ) / projectionMatrix.elements[ 5 ];
			q.z = - 1.0;
			q.w = ( 1.0 + projectionMatrix.elements[ 10 ] ) / projectionMatrix.elements[ 14 ];

			// Calculate the scaled plane vector
			clipPlane.multiplyScalar( 2.0 / clipPlane.dot( q ) );

			// Replacing the third row of the projection matrix
			projectionMatrix.elements[ 2 ] = clipPlane.x;
			projectionMatrix.elements[ 6 ] = clipPlane.y;
			projectionMatrix.elements[ 10 ] = clipPlane.z + 1.0 - clipBias;
			projectionMatrix.elements[ 14 ] = clipPlane.w;

			// Render

			const currentRenderTarget = renderer.getRenderTarget();

			const currentXrEnabled = renderer.xr.enabled;
			const currentShadowAutoUpdate = renderer.shadowMap.autoUpdate;

			scope.visible = false;

			renderer.xr.enabled = false; // Avoid camera modification and recursion
			renderer.shadowMap.autoUpdate = false; // Avoid re-computing shadows

			renderer.setRenderTarget( renderTarget );

			renderer.state.buffers.depth.setMask( true ); // make sure the depth buffer is writable so it can be properly cleared, see #18897

			if ( renderer.autoClear === false ) renderer.clear();
			renderer.render( scene, mirrorCamera );

			scope.visible = true;

			renderer.xr.enabled = currentXrEnabled;
			renderer.shadowMap.autoUpdate = currentShadowAutoUpdate;

			renderer.setRenderTarget( currentRenderTarget );

			// Restore viewport

			const viewport = camera.viewport;

			if ( viewport !== undefined ) {

				renderer.state.viewport( viewport );

			}

		};

	}

}

export { Water };

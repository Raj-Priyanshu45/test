import * as T from 'three';
import { EffectComposer, RenderPass, ShaderPass } from 'three-stdlib';
export function optics(gl: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, high: boolean) {
  const surface = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: true });
  if (high) surface.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType);
  const composer = new EffectComposer(gl, surface),
    render = new RenderPass(scene, camera);
  const finish = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      depthMap: { value: null },
      pixel: { value: new T.Vector2() },
      focus: { value: 5 },
      aperture: { value: 0 },
    },
    defines: high ? { LOUPE: 1 } : {},
    vertexShader:
      'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vUv;uniform sampler2D tDiffuse,depthMap;uniform vec2 pixel;uniform float focus,aperture;
void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 axis=vUv-.5;vec2 spread=2.*pixel;
#ifdef LOUPE
float depth=texture2D(depthMap,vUv).r;float distance=.018*60./(60.-depth*(60.-.018));float coc=aperture*min(1.,abs(distance-focus)/max(focus,.45));spread+=pixel*2.2*coc;
c.r=mix(c.r,texture2D(tDiffuse,vUv+axis*pixel*1.4).r,.48);c.b=mix(c.b,texture2D(tDiffuse,vUv-axis*pixel*1.4).b,.48);
#endif
vec3 halo=(texture2D(tDiffuse,vUv+spread).rgb+texture2D(tDiffuse,vUv-spread).rgb+texture2D(tDiffuse,vUv+vec2(spread.x,-spread.y)).rgb+texture2D(tDiffuse,vUv+vec2(-spread.x,spread.y)).rgb)*.25;
#ifdef LOUPE
c.rgb=mix(c.rgb,halo,.56*coc);
#endif
c.rgb=(c.rgb+max(halo-vec3(.68),0.)*.18)*(1.-.23*dot(axis,axis));gl_FragColor=c;
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  composer.addPass(render);
  composer.addPass(finish);
  return {
    size(width: number, height: number, dpr: number) {
      composer.setPixelRatio(dpr);
      composer.setSize(width, height);
      finish.uniforms.pixel.value.set(1 / (width * dpr), 1 / (height * dpr));
    },
    frame(delta: number, focus: number, aperture: number) {
      if (high) finish.uniforms.depthMap.value = composer.readBuffer.depthTexture;
      finish.uniforms.focus.value = focus;
      finish.uniforms.aperture.value = aperture;
      composer.render(delta);
    },
    dispose() {
      render.dispose();
      finish.dispose();
      composer.dispose();
    },
  };
}

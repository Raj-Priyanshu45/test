import { Vector2 } from 'three';

export const fieldUniforms = () => ({
  uTime: { value: 0 },
  uGrade: { value: 0 },
  uExposure: { value: 1 },
  uGrain: { value: 0.003 },
  uPointer: { value: new Vector2() },
});
export const fieldVertex = `varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy, .99999, 1.);}`;
export const fieldFragment = `varying vec2 vUv;uniform float uTime,uGrade,uExposure,uGrain;uniform vec2 uPointer;
void main(){vec2 p=(vUv-vec2(.59,.56))*vec2(2.6,1.7)-.046*uPointer;float t=uTime*.10;
float fold=sin(p.x*3.+p.y*2.4+t+.78*sin(p.y*3.6-t));float ribbon=pow(1.-abs(sin(fold+p.y*1.8)),8.);
float pool=exp(-dot(p,p)*1.35);float fine=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
vec3 ink=vec3(.055,.066,.059), metal=mix(vec3(.067,.132,.128),vec3(.164,.108,.059),uGrade);
gl_FragColor=vec4(pow((ink+metal*pool*(.34+ribbon*.46))*uExposure+fine*uGrain,vec3(2.2)),1.);}`;

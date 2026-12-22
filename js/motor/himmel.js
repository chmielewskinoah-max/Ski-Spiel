import * as THREE from '../../lib/three.js';
import { DUNST_GLSL, dunstUniforms } from './dunst.js';

export function himmel(szene, L) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: dunstUniforms(L),
    vertexShader: 'varying vec3 vR; void main(){ vR = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `${DUNST_GLSL}
varying vec3 vR;
float hz(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float rz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hz(i), hz(i+vec2(1,0)), f.x), mix(hz(i+vec2(0,1)), hz(i+vec2(1,1)), f.x), f.y); }
void main(){
  vec3 r = normalize(vR);
  vec3 c = himmel(r);
  // zarte Schleierwolken, vom Höhenwind langgezogen
  if (r.y > 0.02) {
    vec2 p = r.xz / (r.y + 0.12) * vec2(1.0, 2.3);
    p = mat2(0.86, -0.5, 0.5, 0.86) * p;
    float w = 0.0, a = 0.5; vec2 q = p * 0.8;
    for (int i = 0; i < 5; i++) { w += a * rz(q); q = q * vec2(2.1, 2.4) + vec2(w * 0.7, 3.1); a *= 0.5; }
    w = smoothstep(0.5, 0.86, w) * smoothstep(0.02, 0.28, r.y) * 0.42;
    c = mix(c, vec3(1.0, 0.97, 0.94) * 1.05, w);
  }
  float s = dot(r, uSonnenrichtung);
  c += uSonne * (smoothstep(0.99985, 0.99995, s) * 6.0 + pow(max(s, 0.0), 900.0) * 0.7);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  const k = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), m);
  k.frustumCulled = false; k.renderOrder = -10; szene.add(k);
  return k;
}

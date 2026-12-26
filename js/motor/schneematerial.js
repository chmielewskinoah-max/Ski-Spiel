// Aussehen des Bodens: Schnee in Sonne und Schatten, Fels an steilen Stellen, Dunst in der Ferne.
import * as THREE from '../../lib/three.js';
import { DUNST_GLSL, dunstUniforms } from './dunst.js';
import { WELT } from '../data/berg.js';
import { zufall } from '../welt/rauschen.js';

/** nahtloses Rauschbild: R grob, G mittel, B fein, A Körnung */
function rauschbild() {
  const n = 256, d = new Uint8Array(n * n * 4), kanal = (f, okt, nr) => {
    const a = new Float32Array(n * n); let amp = 1;
    for (let o = 0; o < okt; o++, f *= 2, amp *= 0.6) {
      const w = (i, j) => zufall(((i % f) + f) % f + nr * 97 + o * 31, ((j % f) + f) % f + nr * 13) * 6.2832;
      const p = (i, j, x, y) => { const q = w(i, j); return Math.cos(q) * x + Math.sin(q) * y; };
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const X = i / n * f, Y = j / n * f, xi = X | 0, yi = Y | 0, x = X - xi, y = Y - yi, u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10);
        a[j * n + i] += amp * ((p(xi, yi, x, y) * (1 - u) + p(xi + 1, yi, x - 1, y) * u) * (1 - v) + (p(xi, yi + 1, x, y - 1) * (1 - u) + p(xi + 1, yi + 1, x - 1, y - 1) * u) * v);
      }
    }
    if (nr === 4) return a.map((_, k) => zufall(k, 77));
    let lo = 1e9, hi = -1e9; for (const q of a) { lo = Math.min(lo, q); hi = Math.max(hi, q); }
    return a.map((q) => (q - lo) / (hi - lo));
  };
  const K = [kanal(4, 5, 1), kanal(8, 4, 2), kanal(16, 3, 3), kanal(128, 1, 4)];
  for (let k = 0; k < n * n; k++) for (let c = 0; c < 4; c++) d[k * 4 + c] = 255 * K[c][k];
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

export function schneematerial(L, licht) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...dunstUniforms(L), uAuge: { value: new THREE.Vector3() }, uFaktor: { value: 1.5 }, uLicht: { value: licht }, uRausch: { value: rauschbild() }, uSteil: { value: 0 },
      uWelt: { value: new THREE.Vector4(WELT.x0, WELT.z0, 1 / (WELT.x1 - WELT.x0), 1 / (WELT.z1 - WELT.z0)) },
    },
    vertexShader: /* glsl */`
uniform vec3 uAuge; uniform float uFaktor;
attribute vec2 aH; attribute vec4 aN;
centroid varying vec3 vP; centroid varying vec3 vN;
void main() {
  float s = modelMatrix[0][0];
  vec2 xz = position.xz * s + modelMatrix[3].xz;
  float d = max(distance(xz, uAuge.xy), uAuge.z);
  // kurz bevor die gröbere Stufe übernimmt, hat diese Stufe schon deren Form
  float m = clamp((d / (uFaktor * 2.0 * s) - 0.72) / 0.26, 0.0, 1.0);
  float h = mix(aH.x, aH.y, m);
  vec2 n = mix(aN.xy, aN.zw, m);
  vN = vec3(n.x, sqrt(max(0.0, 1.0 - dot(n, n))), n.y);
  vP = vec3(xz.x, h, xz.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(xz.x, h - position.y * s * 0.06, xz.y, 1.0);
}`,
    fragmentShader: /* glsl */`
${DUNST_GLSL}
uniform sampler2D uLicht, uRausch; uniform vec4 uWelt; uniform float uSteil;
centroid varying vec3 vP; centroid varying vec3 vN;
vec3 steilfarbe(float g) {
  vec3 c = vec3(0.75, 0.9, 0.8);
  c = mix(c, vec3(0.16, 0.45, 0.9), smoothstep(0.10, 0.13, g));
  c = mix(c, vec3(0.9, 0.16, 0.14), smoothstep(0.25, 0.28, g));
  c = mix(c, vec3(0.1, 0.1, 0.13), smoothstep(0.40, 0.43, g));
  return mix(c, vec3(0.62, 0.2, 0.75), smoothstep(0.75, 0.8, g));
}
void main() {
  vec3 N = normalize(vN), weg = vP - cameraPosition;
  float dist = length(weg); vec3 V = -weg / dist;
  vec4 r1 = texture2D(uRausch, vP.xz / 610.0), r2 = texture2D(uRausch, vP.xz / 83.0), r3 = texture2D(uRausch, vec2(vP.x * 0.8 + vP.z * 0.6, vP.z * 0.8 - vP.x * 0.6) / 9.7);
  float g = sqrt(max(0.0, 1.0 - N.y * N.y)) / max(N.y, 0.05);
  // Fels: wo es steil ist, unregelmäßig gebrochen. Von zwei Seiten aufgelegt, damit nichts verzerrt.
  vec2 a2 = abs(N.xz) + 0.001; float wx = a2.x * a2.x / dot(a2, a2);
  vec4 fg = mix(texture2D(uRausch, vP.xy / 173.0), texture2D(uRausch, vP.zy / 173.0 + 0.37), wx);
  vec4 fw = mix(texture2D(uRausch, vec2(vP.x * 0.83 + vP.y * 0.56, (vP.y * 0.83 - vP.x * 0.56) * 0.62) / 67.0), texture2D(uRausch, vec2(vP.z * 0.77 - vP.y * 0.64, (vP.y * 0.77 + vP.z * 0.64) * 0.62) / 71.0 + 0.61), wx);
  vec4 ff = mix(texture2D(uRausch, vec2(vP.x - vP.y * 0.4, vP.y) / 11.3), texture2D(uRausch, vec2(vP.z + vP.y * 0.3, vP.y) / 11.3 + 0.13), wx);
  vec4 fk = texture2D(uRausch, vec2(dot(vP.xz, vec2(0.8, -0.6)), vP.y * 0.8) / 431.0);
  float grenze = g + (r1.r - 0.5) * 0.7 + (r2.g - 0.5) * 0.2 + (fg.g - 0.5) * 0.4 + (fw.r - 0.5) * (0.12 + 0.3 * exp(-dist / 500.0)) + (fk.r - 0.5) * 0.7;
  float fels = smoothstep(0.94, 1.1, grenze + (ff.g - 0.5) * 0.3 * exp(-dist / 180.0));
  float nah = exp(-dist / 90.0), mittel = exp(-dist / 700.0);
  // feine Unebenheiten im Schnee
  vec2 e = vec2(1.0 / 256.0, 0.0);
  vec2 q = vec2(vP.x * 0.94 + vP.z * 0.34, (vP.z * 0.94 - vP.x * 0.34) * 2.6) / 13.0;
  float h0 = texture2D(uRausch, q).g;
  vec2 b = vec2(texture2D(uRausch, q + e.xy * 3.0).g - h0, texture2D(uRausch, q + e.yx * 3.0).g - h0);
  vec2 k1 = texture2D(uRausch, vP.xz / 2.3).ga - 0.5;
  vec3 Ns = normalize(N + vec3(k1.x, 0.0, k1.x * 0.6 + k1.y * 0.25) * 0.16 * exp(-dist / 14.0) + vec3(-b.x, 0.0, -b.y) * 0.55 * nah + vec3(r2.r - 0.5, 0.0, r2.b - 0.5) * 0.16 * mittel);
  vec3 Nf = normalize(N + (mix(vec3(fk.r, fk.g, r1.g), vec3(fw.r, fg.b, fg.r), mittel) - 0.5) * 1.1 + (vec3(ff.r, ff.b, ff.g) - 0.5) * 0.9 * exp(-dist / 400.0));
  vec4 li = texture2D(uLicht, (vP.xz - uWelt.xy) * uWelt.zw);
  vec2 rand = abs((vP.xz - uWelt.xy) * uWelt.zw - 0.5);
  if (max(rand.x, rand.y) > 0.497) li = vec4(1.0);
  float sonne = li.r, offen = li.g;
  vec3 S = uSonnenrichtung;
  // Schnee: Licht dringt etwas ein, darum weicher Übergang
  float ls = clamp((dot(Ns, S) + 0.05) / 1.05, 0.0, 1.0);
  vec3 himmelslicht = uHimmel * (0.62 + 0.38 * Ns.y) * (0.45 + 0.65 * offen);
  vec3 rueck = vec3(0.30, 0.32, 0.36) * (1.0 - N.y) * 0.9;
  vec3 schnee = vec3(0.90, 0.925, 0.95) * (0.95 + 0.1 * (r2.r - 0.5) + 0.12 * (r1.r - 0.5));
  vec3 c = schnee * (uSonne * ls * sonne * 0.6 + himmelslicht * 0.95 + rueck * 0.16 * (0.25 + 0.75 * sonne));
  // Glitzern in der Sonne, nur ganz nah
  float korn = texture2D(uRausch, vP.xz * 1.7).a * texture2D(uRausch, vP.xz * 1.13 + V.xz * 0.35).a;
  vec3 Hh = normalize(S + V);
  c += uSonne * sonne * (smoothstep(0.86, 0.95, korn) * nah * 0.9 * pow(max(dot(Ns, Hh), 0.0), 6.0) + pow(max(dot(Ns, Hh), 0.0), 40.0) * 0.05);
  if (fels > 0.001) {
    vec3 stein = mix(vec3(0.07, 0.068, 0.072), vec3(0.24, 0.215, 0.19), smoothstep(0.3, 0.68, fg.r * mix(0.15, 0.4, mittel) + fw.r * 0.3 * mittel + fk.g * mix(0.55, 0.3, mittel) + r1.r * 0.3 * (1.0 - mittel)));
    stein *= 0.72 + 0.56 * smoothstep(0.0, 0.16, abs(ff.g - 0.5)) * (0.4 + 0.6 * exp(-dist / 350.0)) + 0.16 * (1.0 - exp(-dist / 350.0));
    // Schnee bleibt auf Absätzen und in Ritzen liegen
    stein = mix(stein, vec3(0.86, 0.89, 0.93), smoothstep(0.55, 0.72, fw.r * mix(0.06, 0.34, mittel) + fg.g * mix(0.2, 0.3, mittel) + fg.r * mix(0.44, 0.06, mittel) + mix(0.5, ff.r, exp(-dist / 180.0)) * 0.3 + (N.y - 0.62) * 1.5) * mix(0.6, 0.85, mittel));
    float lf = max(dot(Nf, S), 0.0);
    c = mix(c, stein * (uSonne * lf * sonne * 0.62 + himmelslicht * 0.85), fels);
  }
  if (uSteil > 0.5) c = mix(vec3(dot(c, vec3(0.33))), steilfarbe(g) * (0.35 + 0.65 * dot(c, vec3(0.33))), 0.72);
  c = dunst(c, weg, cameraPosition.y);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
}

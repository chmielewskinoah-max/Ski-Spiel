// Skispuren im Schnee. Jeder Ski zieht ein Band, so breit wie er quer zur Fahrt steht:
// geradeaus zwei schmale Linien, beim Rutschen ein breiter Streifen.
import * as THREE from '../../lib/three.js';
import { DUNST_GLSL, dunstUniforms } from '../motor/dunst.js';

const N = 5000, ABSTAND = 0.3, LANG = 1.5, BREIT = 0.1;     // Punkte je Ski (rund 1,5 km), Punktabstand, Skilänge, Skibreite

class Band {
  constructor(szene, material) {
    const g = this.geo = new THREE.BufferGeometry(), dyn = (n) => new THREE.BufferAttribute(new Float32Array(N * 2 * n), n).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', dyn(3)); g.setAttribute('aSeite', dyn(3)); g.setAttribute('aForm', dyn(3));
    // Ringspeicher: Verbindung vom letzten zum ersten Punkt gehört dazu; Lücken macht die Deckkraft 0
    const i = new Uint16Array(N * 6);
    for (let k = 0; k < N; k++) { const a = k * 2, b = ((k + 1) % N) * 2; i.set([a, a + 1, b, a + 1, b + 1, b], k * 6); }
    g.setIndex(new THREE.BufferAttribute(i, 1)); g.setDrawRange(0, 0);
    this.netz = new THREE.Mesh(g, material); this.netz.frustumCulled = false; this.netz.renderOrder = 1; szene.add(this.netz);
    this.k = 0; this.zahl = 0; this.weg = 0;
  }
  setze(k, x, z, sx, sz, halb, staerke, S) {
    const p = this.geo.attributes.position, s = this.geo.attributes.aSeite, f = this.geo.attributes.aForm;
    for (let e = 0; e < 2; e++) {
      const v = e ? 1 : -1, px = x + sx * halb * v, pz = z + sz * halb * v;
      p.setXYZ(k * 2 + e, px, S.g.boden(px, pz) + 0.012, pz); s.setXYZ(k * 2 + e, sx, sz, v); f.setXYZ(k * 2 + e, halb, staerke, this.weg);
    }
    for (const a of [p, s, f]) a.addUpdateRange(k * 2 * a.itemSize, 2 * a.itemSize), a.needsUpdate = true;
  }
}

export class Spuren {
  constructor(szene, gelaende, L, licht, welt) {
    this.g = gelaende;
    const m = new THREE.ShaderMaterial({
      uniforms: { ...dunstUniforms(L), uLicht: { value: licht }, uWelt: { value: welt } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
      vertexShader: /* glsl */`
attribute vec3 aSeite, aForm; varying vec3 vP, vS, vF;
void main() { vP = position; vS = aSeite; vF = aForm; vec4 p = viewMatrix * vec4(position, 1.0);
  p.xyz *= 1.0 - min(0.012, 0.0004 + 0.00006 * length(p.xyz));      // etwas zur Kamera, damit der Schnee die Spur nicht verdeckt
  gl_Position = projectionMatrix * p; }`,
      fragmentShader: /* glsl */`
${DUNST_GLSL}
uniform sampler2D uLicht; uniform vec4 uWelt; varying vec3 vP, vS, vF;
float z1(float n) { return fract(sin(n * 91.7) * 4375.5); }
float rau(float x) { float i = floor(x), f = fract(x); return mix(z1(i), z1(i + 1.0), f * f * (3.0 - 2.0 * f)); }
void main() {
  float halb = max(vF.x, 0.01), quer = vS.z * halb, d = length(vP - cameraPosition);
  float rand = (halb - abs(quer)), breit = smoothstep(0.09, 0.3, halb);
  float sonne = texture2D(uLicht, (vP.xz - uWelt.xy) * uWelt.zw).r;
  vec2 nS = vS.xy * sign(vS.z);
  // Wand der Rille: eine Seite liegt im Schatten, die andere fängt die Sonne
  float wand = 1.0 - smoothstep(0.0, mix(0.035, 0.09, breit), rand);
  float zur = dot(nS, normalize(uSonnenrichtung.xz));
  float hell = -zur * wand;
  // im Rutschstreifen: feine Riefen und lockerer Schnee
  float riefe = (rau(quer * 42.0 + 7.0) + rau(quer * 17.0) - 1.0) * breit;
  float dunkel = mix(0.42, 0.26, breit) + 0.34 * max(0.0, -hell) * sonne + 0.12 * riefe + 0.05 * (rau(vF.z * 3.0) - 0.5);
  float weiss = max(0.0, hell) * sonne * 0.55 + max(0.0, riefe) * 0.18 * sonne;
  vec3 c = mix(mix(vec3(0.035, 0.06, 0.14), vec3(0.17, 0.25, 0.45), sonne), vec3(0.98, 0.95, 0.9), clamp(weiss * 2.2, 0.0, 1.0));
  float a = clamp(max(dunkel, weiss), 0.0, 0.75) * vF.y;
  a *= smoothstep(0.0, 0.012, rand) * mix(1.0, 0.55, smoothstep(60.0, 500.0, d));
  c = dunst(c, vP - cameraPosition, cameraPosition.y);
  gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
    this.baender = [new Band(szene, m), new Band(szene, m)]; this.neu = true;
  }
  set sichtbar(v) { for (const b of this.baender) b.netz.visible = v; }
  /** Spur reißt ab (Sprung, neuer Startpunkt) */
  unterbrich() { this.neu = true; }

  aktualisiere(f) {
    const s = f.sicht || f, v = Math.hypot(f.vx, f.vz);
    if (f.luft || f.steil > 1.6) { this.unterbrich(); return; }
    const fx = Math.sin(s.richtung), fz = Math.cos(s.richtung);
    let dx = fx, dz = fz; if (v > 0.25) { dx = f.vx / v; dz = f.vz / v; }
    const sx = dz, sz = -dx;                                                  // quer zur Fahrt
    this.baender.forEach((b, i) => {
      const seite = i ? 1 : -1, w = s.richtung - seite * f.brems * 0.3 * (1 - f.quer), ax = Math.sin(w), az = Math.cos(w);
      const x = s.x + fz * seite * f.spurbreite, z = s.z - fx * seite * f.spurbreite;
      const quer = Math.abs(ax * sx + az * sz), halb = (BREIT * Math.sqrt(1 - quer * quer) + LANG * Math.max(0, quer - 0.035)) / 2;
      if (this.neu) { b.x = x; b.z = z; b.los = true; b.halb = halb; return; }
      const weg = Math.hypot(x - b.x, z - b.z);
      if (b.los && weg < 0.05) return;
      b.halb += (halb - b.halb) * 0.5;
      if (b.los) { if (b.zahl) { this.leeren(b, (b.k + 1) % N); b.k = (b.k + 1) % N; b.zahl++; } b.k = (b.k + 1) % N; b.setze(b.k, b.x, b.z, sx, sz, halb, 0, this); b.k = (b.k + 1) % N; b.zahl += 2; b.los = false; }
      // der neueste Punkt wandert mit dem Ski mit, bis der Abstand reicht
      b.setze(b.k, x, z, sx, sz, b.halb, 1, this);
      // der Punkt danach ist der älteste: ausblenden, damit das Ende keinen Strich zurück zieht
      const n = (b.k + 1) % N; if (b.zahl >= N - 6) { this.leeren(b, n); this.leeren(b, (n + 1) % N, false); }
      if (weg >= ABSTAND) { b.weg += weg; b.x = x; b.z = z; b.k = n; b.zahl++; b.setze(b.k, x, z, sx, sz, b.halb, 1, this); }
      b.geo.setDrawRange(0, b.zahl >= N - 6 ? Infinity : b.k * 6);
    });
    this.neu = false;
  }
  /** Punkt n unsichtbar machen, wahlweise an das Ende der Spur legen: so entsteht kein Strich quer über den Berg */
  leeren(b, n, verlegen = true) {
    const a = b.geo.attributes.aForm, p = b.geo.attributes.position;
    for (const e of [0, 1]) { a.setY(n * 2 + e, 0); if (verlegen) for (const c of [0, 1, 2]) p.setComponent(n * 2 + e, c, p.getComponent(b.k * 2 + e, c)); }
    for (const q of [a, p]) { q.addUpdateRange(n * 6, 6); q.needsUpdate = true; }
  }
}

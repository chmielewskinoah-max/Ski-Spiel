// Einfache Platzhalter-Figur. Später gegen ein richtiges Modell tauschbar: braucht nur stelle().
import * as THREE from '../../lib/three.js';

export class Figur {
  constructor(szene, L, S) {
    const g = this.g = new THREE.Group(), k = this.koerper = new THREE.Group(); g.add(k); szene.add(g);
    const M = (c) => new THREE.MeshLambertMaterial({ color: c });
    const rot = M(0xc4342a), dunkel = M(0x23283a), haut = M(0xd9a37c), hell = M(0xe8ecf2), gelb = M(0xe9a81c), brille = M(0x101722);
    const teil = (eltern, geo, mat, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); eltern.add(m); return m; };
    const kap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
    this.ski = []; this.beine = [];
    for (const s of [-1, 1]) {
      const b = new THREE.Group(); b.position.x = s * 0.17; g.add(b); this.ski.push(b);
      teil(b, new THREE.BoxGeometry(0.095, 0.03, 1.55), gelb, 0, 0.035, 0.05);
      teil(b, new THREE.BoxGeometry(0.095, 0.03, 0.22), gelb, 0, 0.075, 0.92, -0.4);
      teil(b, new THREE.BoxGeometry(0.12, 0.2, 0.31), dunkel, 0, 0.15, 0);
      const ober = teil(g, kap(0.105, 0.3), dunkel, 0, 0, 0), unter = teil(g, kap(0.085, 0.3), dunkel, 0, 0, 0); this.beine.push({ ober, unter, s });
      const arm = teil(k, kap(0.065, 0.28), rot, s * 0.31, 1.17, 0.2, -0.75, s * 0.28);
      teil(arm, kap(0.055, 0.22), rot, 0, -0.24, 0.12, -0.8);
      teil(arm, new THREE.SphereGeometry(0.075, 10, 8), dunkel, 0, -0.33, 0.24);
      teil(arm, new THREE.CylinderGeometry(0.011, 0.011, 1.15, 5), hell, 0, -0.42, -0.26, 1.35);
    }
    teil(k, new THREE.SphereGeometry(0.18, 12, 8), dunkel, 0, 0.92, -0.12).scale.set(1.1, 0.8, 0.95);
    teil(k, kap(0.19, 0.34), rot, 0, 1.18, 0.04, 0.42).scale.set(1.12, 1, 0.82);
    teil(k, new THREE.SphereGeometry(0.125, 14, 10), haut, 0, 1.58, 0.2);
    teil(k, new THREE.SphereGeometry(0.155, 16, 12), hell, 0, 1.62, 0.175);
    const br = teil(k, new THREE.SphereGeometry(0.135, 14, 8, 0, Math.PI, 1.1, 0.75), brille, 0, 1.61, 0.215); br.scale.set(1.02, 1, 1);
    // weicher Schatten in Sonnenrichtung
    const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), v = q.createRadialGradient(32, 32, 2, 32, 32, 31);
    v.addColorStop(0, 'rgba(20,38,84,.62)'); v.addColorStop(0.45, 'rgba(20,38,84,.4)'); v.addColorStop(1, 'rgba(20,38,84,0)'); q.fillStyle = v; q.fillRect(0, 0, 64, 64);
    const geo = new THREE.PlaneGeometry(1, 1, 6, 10); geo.rotateX(-Math.PI / 2);
    this.schatten = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, toneMapped: false, side: THREE.DoubleSide }));
    this.schatten.frustumCulled = false; szene.add(this.schatten); this.basis = Float32Array.from(geo.attributes.position.array);
    this.L = L; this.S = S;
  }

  set sichtbar(v) { this.g.visible = this.schatten.visible = v; }

  stelle(f, gelaende, dt = 1 / 60) {
    const s = f.sicht || f, n = f.n, g = this.g;
    g.position.set(s.x, s.y, s.z);
    this.oben ||= new THREE.Vector3(0, 1, 0);
    this.oben.lerp(new THREE.Vector3(...(f.luft ? [0, 1, 0] : n)), 0.22).normalize();
    const vor = new THREE.Vector3(Math.sin(s.richtung), 0, Math.cos(s.richtung)), re = new THREE.Vector3().crossVectors(this.oben, vor).normalize(); vor.crossVectors(re, this.oben);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(re, this.oben, vor));
    // Haltung: Der Körper steht aufrecht statt senkrecht zum Hang, die Ski kanten in den Berg, in der Kurve lehnt man sich hinein.
    const quer = f.luft ? 0 : Math.atan2(re.y, this.oben.y), a = Math.min(1, dt * 9), kurve = f.lage * 0.5;
    this.neig = (this.neig || 0) + (-quer * 0.95 + kurve - (this.neig || 0)) * a;
    this.kante = (this.kante || 0) + (-quer * 0.6 + f.lage * 0.55 - (this.kante || 0)) * a;
    const tief = 0.05 + 0.1 * Math.abs(f.lage) + 0.07 * f.brems, k = this.koerper;
    k.rotation.z = this.neig; k.rotation.x = 0.35 * Math.atan2(vor.y, this.oben.y) - f.brems * 0.1;
    k.position.set(0, -tief, 0);
    this.ski.forEach((b, i) => { const q = i ? 1 : -1; b.rotation.z = this.kante; b.rotation.y = -q * f.brems * 0.3 * (1 - f.quer); });
    // Beine: von der Hüfte zum Schuh, das Knie beugt nach vorn – das bergseitige Bein beugt sich mehr
    k.updateMatrix();
    for (const { ober, unter, s: q } of this.beine) {
      const H = new THREE.Vector3(q * 0.12, 0.93, -0.08).applyMatrix4(k.matrix), F = new THREE.Vector3(q * 0.17 - Math.sin(this.kante) * 0.24, 0.24 * Math.cos(this.kante), 0);
      const D = F.clone().sub(H), l = Math.min(D.length(), 0.83), mitte = H.clone().addScaledVector(D, 0.5), v = new THREE.Vector3(0, 0, 1).addScaledVector(D, -D.z / D.lengthSq()).normalize();
      const K = mitte.addScaledVector(v, Math.sqrt(Math.max(0, 0.42 * 0.42 - l * l / 4)));
      for (const [m, A, B] of [[ober, H, K], [unter, K, F]]) { m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), A.clone().sub(B).normalize()); }
    }
    const p = this.schatten.geometry.attributes.position, b = this.basis, lang = Math.min(4, 1.75 / (this.L.y / Math.hypot(this.L.x, this.L.z)));
    const hl = Math.hypot(this.L.x, this.L.z), rx = -this.L.x / hl, rz = -this.L.z / hl;
    for (let i = 0; i < p.count; i++) {
      const u = b[i * 3] * 1.15, t = (b[i * 3 + 2] + 0.5) * (lang + 0.9) - 0.6, x = s.x + rx * t - rz * u, z = s.z + rz * t + rx * u;
      p.setXYZ(i, x, gelaende.boden(x, z) + 0.05, z);
    }
    p.needsUpdate = true;
  }
}

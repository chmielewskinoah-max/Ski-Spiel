// Weiche Kurve durch Kontrollpunkte (Catmull-Rom, zentripetal) – beliebig viele Werte pro Punkt.

export function kurve(pts, schritt = 4) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p1 = pts[i], p2 = pts[i + 1];
    const p0 = pts[i - 1] || p1.map((v, k) => 2 * v - p2[k]);
    const p3 = pts[i + 2] || p2.map((v, k) => 2 * v - p1[k]);
    const l = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const m = Math.max(1, Math.round(l / schritt));
    const d0 = Math.sqrt(Math.hypot(p1[0] - p0[0], p1[1] - p0[1])) || 1;
    const d1 = Math.sqrt(l) || 1;
    const d2 = Math.sqrt(Math.hypot(p3[0] - p2[0], p3[1] - p2[1])) || 1;
    for (let k = i ? 1 : 0; k <= m; k++) {
      const t = k / m, t2 = t * t, t3 = t2 * t;
      const q = new Array(p1.length);
      for (let c = 0; c < p1.length; c++) {
        const m1 = p2[c] - p1[c] + d1 * ((p1[c] - p0[c]) / d0 - (p2[c] - p0[c]) / (d0 + d1));
        const m2 = p2[c] - p1[c] + d1 * ((p3[c] - p2[c]) / d2 - (p3[c] - p1[c]) / (d1 + d2));
        q[c] = (2 * t3 - 3 * t2 + 1) * p1[c] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[c] + (t3 - t2) * m2;
      }
      out.push(q);
    }
  }
  return out;
}

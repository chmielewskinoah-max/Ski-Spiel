// Farben von Himmel und Dunst – gemeinsam für Himmel, Gelände und alle Gegenstände.
import * as THREE from '../../lib/three.js';

export const FARBEN = {
  zenit: new THREE.Color(0.04, 0.125, 0.4), horizont: new THREE.Color(0.36, 0.55, 0.82), sonnenseite: new THREE.Color(1.0, 0.83, 0.62),
  sonne: new THREE.Color(1.0, 0.87, 0.7).multiplyScalar(2.55), himmelslicht: new THREE.Color(0.2, 0.31, 0.56), dichte: 0.00004,
};

/** GLSL: Himmelsfarbe in eine Richtung und Dunst über eine Strecke */
export const DUNST_GLSL = /* glsl */`
uniform vec3 uZenit, uHorizont, uSonnenseite, uSonne, uHimmel, uSonnenrichtung;
uniform float uDichte;
vec3 himmel(vec3 r) {
  float h = max(r.y, 0.0);
  float s = max(dot(r, uSonnenrichtung), 0.0);
  vec3 c = mix(uHorizont, uZenit, 1.0 - exp(-h * 3.6));
  c = mix(c, uSonnenseite, pow(s, 5.0) * exp(-h * 3.0) * 0.55);
  return c + uSonnenseite * pow(s, 60.0) * 0.22;
}
vec3 dunst(vec3 farbe, vec3 weg, float augeY) {
  float l = length(weg);
  vec3 r = weg / l;
  // unten im Tal liegt mehr Dunst als oben am Gipfel
  float k = 0.0011, dy = weg.y;
  float m = exp(-(augeY - 1400.0) * k);
  float menge = abs(dy) > 1.0 ? m * (1.0 - exp(-dy * k)) / (dy * k) : m;
  float t = 1.0 - exp(-uDichte * 2.0 * l * menge);
  return mix(farbe, himmel(normalize(vec3(r.x, max(r.y, 0.0) * 0.4 + 0.02, r.z))), t);
}`;

export function dunstUniforms(L) {
  const F = FARBEN;
  return { uZenit: { value: F.zenit }, uHorizont: { value: F.horizont }, uSonnenseite: { value: F.sonnenseite }, uSonne: { value: F.sonne }, uHimmel: { value: F.himmelslicht }, uSonnenrichtung: { value: L }, uDichte: { value: F.dichte } };
}

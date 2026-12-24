// Der "Allstoff": EIN Material für Figuren, Dinge, Bauten und Deko. Woraus ein Teil besteht, steht je Ecke im Attribut
// "ort" (x, y, z im Maß des Teils, w = Art + 1; fehlt es, setzt WebGL w = 1, also "matt"). Holz hat Maserung längs, Stein Körnung und Risse, Fell einen weichen Rand.
// So bleibt es bei einem Draw Call je Form, obwohl jede Fläche ihre eigene Oberfläche hat.
import * as THREE from 'three';
import { umbau, setze, FIGUREN } from './gemeinsam.js';

export const ART = { matt: 0, holz: 1, stein: 2, metall: 3, laub: 4, fell: 5, stoff: 6, licht: 7, glanz: 8, eis: 9, schnee: 10, stroh: 11, erde: 12, gold: 13, bluete: 14, haut: 15, ziegel: 16, blatt: 17, frucht: 18, lehm: 19, bild: 20 };
//            Rauheit, Metall, Buckel, Randschimmer
const WERTE = [[0.62, 0, 0.25, 0.05], [0.72, 0, 0.9, 0.05], [0.88, 0, 1.3, 0.05], [0.42, 0.32, 0.07, 0.1], [0.62, 0, 0.5, 0.18], [0.9, 0, 0.5, 0.75], [0.86, 0, 0.55, 0.4], [0.7, 0, 0, 0], [0.16, 0, 0, 0.05], [0.12, 0, 0.35, 0.4], [0.72, 0, 0.7, 0.22], [0.86, 0, 0.55, 0.3], [0.95, 0, 1.2, 0.05], [0.26, 0.55, 0, 0.5], [0.55, 0, 0.35, 0.35], [0.46, 0, 0.12, 0.22], [0.76, 0, 0.14, 0.05], [0.42, 0, 0.05, 0.12], [0.2, 0, 0.05, 0.12], [0.95, 0, 1.0, 0.05], [0.55, 0, 0.12, 0.05]];
//            Maßstab für Rauschen A (Wolken) und B (Zellen), je [quer, längs]
const MASS = [[1.1, 1.1, 2, 2], [1.3, 0.16, 4.2, 0.3], [0.55, 0.55, 0.9, 0.9], [1.2, 1.2, 5, 0.6], [1.6, 1.6, 2.2, 2.2], [4, 4, 9, 9], [3, 3, 14, 14], [1, 1, 1, 1], [1, 1, 1, 1], [0.7, 0.7, 0.8, 0.8], [0.7, 0.7, 2.4, 2.4], [2.6, 0.5, 6, 0.7], [1.1, 1.1, 1.8, 1.8], [1, 1, 1, 1], [2.4, 0.7, 5, 0.8], [1, 1, 2, 2], [1.2, 1.2, 2.2, 2.2], [1.4, 1.4, 2.6, 2.6], [1.2, 1.2, 9, 9], [0.5, 0.5, 1.3, 1.3], [1.1, 1.1, 2, 2]];
const vec = (l) => l.map((w) => 'vec4(' + w.map((v) => v.toFixed(3)).join(',') + ')').join(',');

// ---------- Aus der Farbe auf den Stoff schließen (für Bauten und Deko, die nur Farben nennen) ----------
const _c = new THREE.Color(), _h = { h: 0, s: 0, l: 0 };
export function artAus(farbe, umfeld) {
  _c.set(farbe); _c.getHSL(_h, THREE.SRGBColorSpace); const h = _h.h * 360, { s, l } = _h;
  if (umfeld === 'stroh' && h > 30 && h < 56) return ART.stroh;
  if (umfeld === 'erde' && h < 24 && s > 0.38 && l > 0.42) return ART.ziegel; // Tontöpfe sind glatt gebrannt
  if (s > 0.9 && l > 0.73 && l < 0.93 && h > 34 && h < 56) return ART.licht;
  if (h > 66 && h < 165 && s > 0.2) return ART.laub;
  if (h > 184 && h < 212 && l > 0.72 && s > 0.35 && umfeld !== 'figur') return ART.eis;
  if (l > 0.9 && s < 0.6) return umfeld === 'schnee' ? ART.schnee : ART.matt;
  if (h > 205 && h < 275 && s < 0.32 && l > 0.3 && l < 0.92) return umfeld === 'fels' ? ART.stein : ART.metall;
  if (s < 0.2 && l > 0.22 && l < 0.9) return ART.stein;
  if (h > 12 && h < 42 && s > 0.18 && s < 0.68 && l > 0.14 && l < 0.7) return umfeld === 'fels' ? ART.stein : umfeld === 'erde' ? ART.erde : umfeld === 'ziegel' ? ART.ziegel : ART.holz;
  if (h > 36 && h < 52 && s > 0.6) return umfeld === 'blech' ? ART.gold : ART.bluete;
  return ART.matt;
}

// ---------- Attribut "ort" ----------
const _v = new THREE.Vector3(), _g = new THREE.Vector3();
let teilNr = 0;
// Vor dem Verschieben eines Teils aufrufen: seine eigenen Maße, längs = y. Jedes Brett bekommt so seine eigene Maserung.
export function ortVorher(g, art, sk, f = 1) {
  if (art !== ART.holz && art !== ART.stroh && art !== ART.bluete && art !== ART.metall) return null;
  g.computeBoundingBox(); g.boundingBox.getSize(_g); g.boundingBox = null; const m = [_g.x * Math.abs(sk[0]), _g.y * Math.abs(sk[1]), _g.z * Math.abs(sk[2])], l = m[0] > m[1] && m[0] >= m[2] ? 0 : m[2] > m[1] ? 2 : 1;
  const p = g.attributes.position, n = p.count, o = new Float32Array(n * 4), z = ++teilNr * 0.618, zz = (z % 1) * 7, zy = (z * 1.7 % 1) * 5, q = [[1, 0, 2], [0, 1, 2], [0, 2, 1]][l];
  for (let i = 0; i < n; i++) { _v.fromBufferAttribute(p, i); const a = [_v.x * sk[0] * f, _v.y * sk[1] * f, _v.z * sk[2] * f]; o[i * 4] = a[q[0]] + zz; o[i * 4 + 1] = a[q[1]] + zy; o[i * 4 + 2] = a[q[2]] - zz; o[i * 4 + 3] = art + 1; }
  return o;
}
// Alle anderen Stoffe: der Ort nach dem Verschieben, dann laufen Risse und Flecken über Teile hinweg weiter
export function ortNachher(g, art) {
  const p = g.attributes.position.array, n = p.length / 3, o = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { o[i * 4] = p[i * 3]; o[i * 4 + 1] = p[i * 3 + 1]; o[i * 4 + 2] = p[i * 3 + 2]; o[i * 4 + 3] = art + 1; }
  return o;
}

// ---------- Shader ----------
export const GLITZER = `
// Schnee und Sand funkeln: winzige Spiegel in zufälliger Lage, sichtbar nur nah und im Sonnenlicht
float glitzer(vec3 p, vec3 blick, float dichte) {
  float l = length(blick); vec3 q = p * 26.0, z = floor(q); vec3 h = fract(sin(vec3(dot(z, vec3(127.1, 311.7, 74.7)), dot(z, vec3(269.5, 183.3, 246.1)), dot(z, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
  vec3 n = normalize(h * 2.0 - 1.0 + vec3(0.0, 0.6, 0.0)), r = normalize(hSonne - normalize(blick)); float g = pow(max(dot(n, r), 0.0), 90.0) * step(1.0 - dichte, h.x);
  return g * smoothstep(0.5, 0.12, length(fract(q) - 0.5)) * smoothstep(26.0, 6.0, l);
}`;
export const BUCKEL = `
vec3 buckel(vec3 p, vec3 n, float h, float st, float fd) {
  vec2 d = vec2(dFdx(h), dFdy(h)) * st; vec3 sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1) * fd;
  vec3 g = sign(det) * (d.x * r1 + d.y * r2) / max(abs(det), 1e-9); float l = length(g); g *= 1.0 / (1.0 + l * 1.05); // harte Kanten im Muster werden zu weichen Rundungen
  return normalize(n - g);
}`;
const FKOPF = `
#define LICHTNEBEL
varying vec3 vOrt, vWelt, vRueck, vNormalW; flat varying float vArt; float gTauA = 0.0;
#define HOCH_ORT vWelt
const vec4 WERTE[21] = vec4[21](${vec(WERTE)});
const vec4 MASS[21] = vec4[21](${vec(MASS)});
uniform float uFernklar, uGlut, uGold, uMoos, uNetz; uniform vec3 uMoosfarbe, uLaubton;
float gH; vec4 gA, gB; int gArt; float gGlanz;
${GLITZER}${BUCKEL}
`;
const FFARBE = `
  gArt = int(vArt + 0.5); gGlanz = 0.0;
  #ifndef OHNE_SCHNEE
  if (uNetz > 0.0 && gArt == 0 && diffuseColor.b > diffuseColor.r * 1.3) gArt = 2; // blaue Klumpen im Riff sind Fels
  #endif
  { vec4 M = MASS[gArt]; gA = texture(hRauschA, vOrt * M.xyx); gB = texture(hRauschB, vOrt * M.zwz + gA.r * 0.06); vec3 c = diffuseColor.rgb; float a = gA.r, z = gB.r, k = gB.g; gH = a;
    if (gArt == 1) { float ring = 0.5 + 0.5 * sin(a * 46.0 + vOrt.x * 9.0); c *= mix(0.84, 1.12, a) * (0.91 + 0.12 * z + 0.06 * ring); c = mix(c * vec3(0.6, 0.5, 0.44), c, smoothstep(0.0, 0.1, k)); gH = z * 0.55 + ring * 0.2 + smoothstep(0.0, 0.12, k) * 0.35; }
    else if (gArt == 2) { if (uNetz > 0.0) { float g0 = dot(c, vec3(0.3, 0.55, 0.15)); vec4 kr = textureLod(hRauschA, vWelt * 0.24, 0.0), kf = textureLod(hRauschA, vWelt * 1.3, STUFE(vWelt, 1.3)); c = mix(c, vec3(g0) * vec3(1.3, 1.08, 1.34), 0.62) * mix(0.86, 1.16, kf.r) * 1.12; float fl = smoothstep(0.58, 0.7, kr.g + (kf.g - 0.5) * 0.12); c = mix(c, mix(vec3(0.6, 0.26, 0.46), vec3(0.72, 0.42, 0.26), smoothstep(0.42, 0.58, kr.b)) * (0.75 + 0.5 * kf.b), fl * 0.38); /* ruhiger violetter Stein, der Bewuchs liegt nur als sanfter Hauch darauf */ gGlanz = 0.0; } // Krustenalgen und Polster auf dem Riff
      c *= mix(0.72, 1.24, a); c *= 0.94 + 0.12 * gB.a; float pn = smoothstep(3.0, 9.0, length(vWelt - cameraPosition)), po = mix(smoothstep(0.0, 0.07, k), 0.94, pn); /* feine Poren nur aus der Nähe, sonst rieselt es */ c = mix(c * 0.62, c, po); c = mix(c, c * vec3(1.06, 1.0, 0.92), gB.b); gH = a * 0.9 + mix(smoothstep(0.0, 0.09, k), 1.0, pn) * 0.35 + gB.a * 0.04;
      if (uMoosfarbe.r > 0.85) { vec4 gr = textureLod(hRauschA, vWelt * 0.07, 0.0); float lage = vWelt.y * 0.62 + vWelt.x * 0.1 + gr.g * 2.4 + a * 0.5, nr = floor(lage), e = fract(lage), fuge = smoothstep(0.1, 0.0, min(e, 1.0 - e)) * smoothstep(0.3, 0.6, gr.b + (a - 0.5) * 0.5); c *= 0.86 + 0.28 * fract(sin(nr * 12.7) * 437.5); c = mix(c, c * vec3(0.8, 0.81, 0.86), fuge); c = mix(c, vec3(0.86, 0.92, 1.0), smoothstep(0.66, 0.8, gB.b * 0.5 + a * 0.5) * 0.18 * smoothstep(-0.2, 0.5, vNormalW.y)); gH = gH * 0.8 - fuge * 0.2 + e * 0.08; } /* Gebirge: Schichten, Risse und Reif */ }
    else if (gArt == 3) { c *= 0.9 + 0.18 * a; gH = z; }
    else if (gArt == 4) { c *= mix(vec3(0.78, 0.9, 0.74), vec3(1.2, 1.1, 0.84), a); c *= (0.9 + 0.2 * z) * uLaubton; gH = z; }
    else if (gArt == 5) { c = min(vec3(1.0), c * 1.14 + 0.035) * (0.97 + 0.06 * z); gH = a * 0.4; }
    else if (gArt == 6) { float w = sin(vOrt.x * 260.0) * sin(vOrt.y * 260.0 + vOrt.z * 260.0); c *= 0.95 + 0.1 * a; c *= 1.0 + 0.05 * w; gH = a * 0.5; }
    else if (gArt == 9) { c = mix(c * vec3(0.72, 0.9, 1.0), c * 1.1, a); c = mix(vec3(1.0), c, smoothstep(0.0, 0.05, k) * 0.35 + 0.65); gH = a + z * 0.4; }
    else if (gArt == 10) { c *= mix(vec3(0.88, 0.93, 1.0), vec3(1.0), a); gH = a * 0.8 + z * 0.15; }
    else if (gArt == 11) { vec3 sn = abs(vNormalW), bi = (textureLod(hRauschA, vWelt * 0.5, 0.0).gba - 0.5) * 0.05, q1 = vWelt + bi, qs = sn.y > 0.7 ? vec3(0.9, 0.9, 6.4) : vec3(0.9, 6.4, 0.9); float st1 = STUFE(vWelt, 6.4) + 0.3, lw = q1.x + q1.z, sw = floor(lw * 1.7 + textureLod(hRauschA, vWelt * vec3(0.9, 1.6, 0.9), 0.0).r * 3.0), nw = (fract(sin(sw * 91.7) * 43.7) - 0.5) * 0.5; vec3 kippe = sn.y > 0.7 ? vec3(0.0, 0.0, q1.x) : vec3(0.0, lw, 0.0); float h1 = textureLod(hRauschA, (q1 + kippe * nw) * qs + sw * 0.13, st1).g, h2 = textureLod(hRauschA, (q1 - kippe * 0.34) * qs * 1.4 + 0.37, st1 + 0.4).b; h1 = max(h1, h2 * 0.96); h2 = textureLod(hRauschA, (q1 + kippe * 0.22) * qs * 1.9 + 0.71, st1 + 0.8).r; float bu = textureLod(hRauschA, vWelt * 0.42, 0.0).r, gr2 = smoothstep(0.36, 0.72, h1 * 0.7 + h2 * 0.3); z = mix(0.5, z, 0.35); k = max(k, 0.2); c = mix(vec3(dot(c, vec3(0.32, 0.56, 0.12))) * vec3(1.2, 1.0, 0.56), c, 0.85) * 1.3; c *= mix(0.86, 1.1, z) * mix(0.68, 1.24, gr2); c *= mix(vec3(0.74, 0.68, 0.6), vec3(1.14, 1.12, 1.06), smoothstep(0.3, 0.68, bu)); float eb = smoothstep(0.86, 0.98, max(sn.x, max(sn.y, sn.z))); c = mix(c * vec3(0.5, 0.38, 0.26), c, max(1.0 - eb, smoothstep(0.0, 0.2, k))) * vec3(1.17, 0.93, 0.86); gH = gr2 * 0.4 * (0.25 + 0.75 * eb) * smoothstep(3.0, 0.6, st1); }
    else if (gArt == 12) { c *= mix(0.7, 1.2, a) * (0.86 + 0.28 * z); gH = a * 0.6 + z * 0.5; }
    else if (gArt == 19) { // Lehmwand: weiche Erdschichten mit Krume
      float sch = textureLod(hRauschA, vec3(vOrt.x * 0.07, vOrt.y * 0.34 + (a - 0.5) * 0.12, vOrt.z * 0.07), 0.0).r;
      float kr = textureLod(hRauschB, vOrt * vec3(1.1, 1.3, 1.1) + (a - 0.5) * 0.25, STUFE(vWelt, 1.2)).g, kl = textureLod(hRauschA, vOrt * vec3(0.5, 0.7, 0.5), STUFE(vWelt, 0.5)).g; c *= mix(vec3(0.84, 0.8, 0.78), vec3(1.12, 1.08, 1.0), smoothstep(0.25, 0.75, sch)) * mix(0.8, 1.16, a) * (0.93 + 0.14 * z) * mix(0.86, 1.1, kl); c *= mix(0.92, 1.0, smoothstep(0.0, 0.16, kr)); gH = a * 0.9 + kl * 0.9 + z * 0.2 + smoothstep(0.0, 0.25, kr) * 0.08; float ly = vWelt.y * 1.15 + (textureLod(hRauschA, vWelt * 0.09, 0.0).g - 0.5) * 2.4 + (a - 0.5) * 0.22, li = floor(ly), lf = ly - li, l0 = fract(sin(li * 12.9898) * 437.585), l1 = fract(sin((li + 1.0) * 12.9898) * 437.585), seite = 1.0 - smoothstep(0.45, 0.75, abs(vNormalW.y)); float lm = mix(l0, l1, smoothstep(0.82, 1.0, lf)); c *= mix(vec3(1.0), mix(vec3(0.8, 0.7, 0.66), vec3(1.42, 1.2, 0.98), lm), seite * 0.85); gH += seite * smoothstep(0.66, 0.82, lf) * (1.0 - smoothstep(0.86, 0.99, lf)) * 0.3; } /* Krume und Risse statt flacher Steine */
    else if (gArt == 14) { c *= 0.9 + 0.2 * a; c = mix(c * vec3(0.92, 0.72, 0.5), c, smoothstep(0.0, 0.2, k) * 0.5 + 0.5); gH = z * 0.6; }
    else if (gArt == 15) { c *= 0.94 + 0.12 * a; }
    else if (gArt == 17) { c *= mix(vec3(0.86, 0.95, 0.84), vec3(1.12, 1.05, 0.88), a); gH = a; }
    else if (gArt == 18) { c *= mix(vec3(0.94, 0.84, 0.8), vec3(1.04, 1.1, 1.0), a); c = mix(c, c * 1.18 + 0.02, smoothstep(0.14, 0.04, z) * 0.5); }
    else if (gArt == 16) { c *= mix(0.8, 1.16, a) * (0.92 + 0.16 * gB.b); gH = a + smoothstep(0.0, 0.1, k) * 0.3; }
    else { c *= 0.96 + 0.08 * a; }
    #ifndef OHNE_SCHNEE
    c = mix(c, vec3(0.9, 0.95, 1.0), gTauA = gArt == 7 ? 0.0 : tauSchnee(vWelt, vNormalW) * (gArt == 4 ? mix(0.06, 1.0, smoothstep(0.86, 0.97, vNormalW.y)) : 1.0)); // der Kern einer Krone bleibt dunkel, den Schnee tragen die Zweige
    #endif
    #ifdef DURCHSICHT
    #ifndef WEIT
    #define WEIT 1.7
    #endif
    { float s = freieSicht(vWelt, WEIT); if (gArt == 1 || gArt == 4 || gArt == 17) s = min(s, smoothstep(1.4, 3.8, length(vWelt.xz - cameraPosition.xz)) + step(cameraPosition.y, vWelt.y - 2.0)); // steckt die Kamera in einer Krone, verschwindet der ganze Baum
    #ifdef NAHWEG
    s = min(s, smoothstep(4.2, 4.9, length(vWelt - cameraPosition))); // Steine direkt vor der Kamera lösen sich auf
    #endif
    #ifdef REST
    if (gArt == 1 && vWelt.y < hFigur[0].y + 1.15) s = 1.0; s = max(s, REST);
    #endif
    if (s < 0.03) discard; diffuseColor.a = s; }
    #endif
    diffuseColor.rgb = c; }`;
const FNORMAL = `
  { vec4 W = WERTE[gArt]; if (W.z > 0.0) { float weit = length(vViewPosition); normal = buckel(-vViewPosition, normal, gH, 0.035 * W.z * smoothstep(60.0, 8.0, weit) * smoothstep(1.0, 5.5, weit), faceDirection); }
    roughnessFactor = clamp(W.x + (gA.r - 0.5) * 0.16, 0.05, 1.0); metalnessFactor = W.y;
    if (gArt == 3) roughnessFactor = clamp(0.3 + gB.r * 0.22 + (gA.r - 0.5) * 0.3, 0.12, 0.8);
    if (gArt == 1 && hInnen > 0.0) roughnessFactor = mix(roughnessFactor, 0.42 + gB.r * 0.2, smoothstep(0.9, 0.98, vNormalW.y)); // gewachste Dielen
    // Moos oder Schnee auf der Oberseite von Stein
    
    #ifndef OHNE_SCHNEE
    if (gArt == 2 && uMoos > 0.0) { float hoch = mix(vNormalW.y, inverseTransformDirection(normal, viewMatrix).y, 0.25), m = (uMoosfarbe.r > 0.85 ? smoothstep(0.74, 0.84, vNormalW.y + (gA.r - 0.5) * 0.12) : smoothstep(0.55, 0.9, hoch + (gA.r - 0.5) * 0.34)) /* Schnee liegt ruhig obenauf, Moos wächst fleckig */ * uMoos * (1.0 - gTauA); diffuseColor.rgb = mix(diffuseColor.rgb, uMoosfarbe * (0.7 + 0.6 * gA.r), m); roughnessFactor = mix(roughnessFactor, 0.95, m); }
    #endif
  }`;
const FLICHT = `
  if (gArt == 7) { totalEmissiveRadiance += diffuseColor.rgb * uGlut; diffuseColor.rgb *= 0.25; }
  else if (gArt == 13) totalEmissiveRadiance += diffuseColor.rgb * uGold;
  else if (gArt == 20) { totalEmissiveRadiance += diffuseColor.rgb * 1.05; diffuseColor.rgb *= 0.5; } // Gemälde leuchten von selbst`;
// Nach dem Licht: Samtrand für Fell, Stoff und Blätter, Sonne scheint durch Laub, Schnee funkelt
const FENDE = `
  { vec4 W = WERTE[gArt]; float nv = saturate(dot(normal, geometryViewDir)), rand = pow(1.0 - nv, 3.0); vec3 himmel = (hemisphereLights[0].skyColor + hSonnenfarbe * 0.35 * (0.35 + 0.65 * gSchatten)) * RECIPROCAL_PI;
    outgoingLight += (material.diffuseColor * 0.75 + 0.12) * himmel * rand * W.w * 1.4;
    { float nz = max(uNetz, step(vWelt.y, hNass) * 0.8); if (nz > 0.0) outgoingLight += material.diffuseColor * hSonnenfarbe * lichtnetz(vWelt) * (gArt == 2 ? smoothstep(0.2, 0.95, vNormalW.y) * 0.7 : max(0.0, vNormalW.y * 0.7 + 0.3)) * (0.25 + 0.75 * gSchatten) * nz * 0.55; } // Lichtnetze unter Wasser
    if (gArt == 4 || gArt == 14 || gArt == 17) { vec3 l = directionalLights[0].direction; float durch = pow(saturate(dot(-l, geometryViewDir) * 0.6 + 0.4), 2.0) * saturate(0.55 - dot(normal, l) * 0.7); outgoingLight += material.diffuseColor * vec3(1.1, 1.05, 0.5) * hSonnenfarbe * RECIPROCAL_PI * durch * gSchatten * 0.8; }
    else if (gArt == 10) outgoingLight += hSonnenfarbe * glitzer(vWelt, vWelt - cameraPosition, 0.5) * gSchatten * 3.0;
    else if (gArt == 9) outgoingLight += mix(vec3(0.1, 0.32, 0.5), vec3(0.6, 0.85, 1.0), rand) * 0.32;
    #ifdef OHNE_SCHNEE
    outgoingLight = eigenfarbe(outgoingLight, diffuseColor.rgb);
    #endif
    #ifdef NASS
    if (gArt != 7 && gArt != 4 && gArt != 10 && gArt != 12 && vNormalW.y > 0.9) { // nasse Straße: Pfützen spiegeln klar, der Rest glänzt verwischt
      float p1 = textureLod(hRauschA, vec3(vWelt.x * 0.045, 0.2, vWelt.z * 0.045), 0.0).r, pf = smoothstep(0.5, 0.6, p1 + (textureLod(hRauschA, vWelt.xzy * 0.21, STUFE(vWelt, 0.21)).r - 0.5) * 0.18); vec3 v = normalize(vWelt - cameraPosition); vec2 w = (textureLod(hRauschA, vec3(vWelt.xz * 0.5, hZeit * 0.06), STUFE(vWelt, 0.5)).ga - 0.5) * mix(0.16, 0.03, pf); for (int i = 0; i < 2; i++) { vec2 q = vWelt.xz - hFigur[i].xz; float d = length(q), da = smoothstep(2.6, 0.2, d) * step(abs(vWelt.y - hFigur[i].y), 0.6) * pf; w += q / max(d, 0.05) * cos(d * 11.0 - hZeit * 8.0) * da * 0.09; }
      vec3 n = normalize(vec3(w.x, 1.0, w.y)), r = reflect(v, n); r.y = abs(r.y); float fr = mix(0.05, 1.0, pow(1.0 - max(0.0, dot(n, -v)), 4.0)); float an = clamp(fr * mix(0.4, 1.0, pf) + pf * 0.2, 0.0, 0.85); float ab = hBildAn > 1.5 ? 0.12 : 0.05; /* im geteilten Bild nur, wo man es deutlich sieht */ vec4 s = vec4(0.0); if (an > ab && distance(vWelt, cameraPosition) < 60.0) s = spiegelung(vWelt + vec3(0.0, 0.03, 0.0), r, 0.5); s.a *= smoothstep(ab, ab + 0.04, an) * smoothstep(60.0, 45.0, distance(vWelt, cameraPosition)) * (1.0 - smoothstep(4.0, 16.0, hWeg) * 0.85); vec3 h = mix(hemisphereLights[0].skyColor * 0.3, s.rgb, s.a); outgoingLight = mix(outgoingLight * mix(0.94, 0.66, pf), h, an); }
    #endif
  }`;
const VKOPF = 'attribute vec4 ort; varying vec3 vOrt, vWelt, vRueck, vNormalW; flat varying float vArt;\n';
// Rücklicht: Wer nah über dem Boden ist, bekommt von unten die Farbe der Wiese, des Schnees, des Sands ab
export const RUECK = `
  { vec2 u = (wP.xz - hBereich.xy) * hBereich.zw; float ab = max(0.0, wP.y - textureLod(hGelaende, u, 0.0).r), nah = exp(-ab * 0.55) * step(0.0, min(min(u.x, u.y), min(1.0 - u.x, 1.0 - u.y)));
    float unten = 0.5 - 0.5 * wN.y; vRueck = textureLod(hBodenbild, u, 2.0).rgb * hSonnenfarbe * hRueck * nah * unten * unten; }`;
// Weiche Pflanzen wiegen sich im Wind und weichen den Figuren aus (nur mit WIEGT, Wert = wie sehr)
const WIEGEN = `
#if defined( WIEGT ) && defined( USE_INSTANCING )
  { vec3 wo = instanceMatrix[3].xyz; float gr = length(instanceMatrix[0].xyz), h = max(0.0, transformed.y * gr); vec2 b = windBei(wo.xz) * WIEGT * h * min(h, 2.5) + vec2(sin(hZeit * 3.3 + wo.x * 3.0 + transformed.y * 2.0), cos(hZeit * 2.9 + wo.z * 3.0)) * 0.012 * min(h, 2.0);
    for (int i = 0; i < ${FIGUREN}; i++) { vec2 w = wo.xz - hFigur[i].xz; float d = length(w), n = (1.0 - smoothstep(hFigur[i].w * 0.4, hFigur[i].w * 2.4, d)) * step(abs(wo.y - hFigur[i].y), 1.2); b += w / max(d, 0.1) * n * min(h, 1.6) * 0.42; }
    vec3 q = vec3(b.x, -dot(b, b) / max(h, 0.3) * 0.5, b.y); transformed += (transpose(mat3(instanceMatrix)) * q) / (gr * gr); }
#endif`;
export function schatteVert(s) {
  s = VKOPF + s; s = setze(s, '#include <begin_vertex>', '#include <begin_vertex>' + WIEGEN);
  s = setze(s, '#include <worldpos_vertex>', '#include <worldpos_vertex>\n  vOrt = ort.xyz; vArt = ort.w - 1.0; { vec3 wP = worldPosition.xyz, wN = inverseTransformDirection(transformedNormal, viewMatrix); vWelt = wP; vNormalW = wN;' + RUECK + ' }');
  return s;
}
export function schatteFrag(s, { farbe = '', ende = '' } = {}) {
  s = setze(s, '#include <common>', '#include <common>' + FKOPF);
  s = setze(s, '#include <color_fragment>', '#include <color_fragment>' + FFARBE + farbe);
  s = setze(s, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + FNORMAL);
  s = setze(s, '#include <emissivemap_fragment>', FLICHT);
  s = setze(s, '#include <lights_fragment_maps>', 'irradiance += vRueck;\n#include <lights_fragment_maps>');
  return setze(s, '#include <opaque_fragment>', FENDE + ende + '\n#include <opaque_fragment>');
}

export const STOFF_U = { uFernklar: { value: 1 }, uGlut: { value: 2.1 }, uGold: { value: 0.45 }, uMoos: { value: 0 }, uNetz: { value: 0 }, uMoosfarbe: { value: new THREE.Color('#6f9a3c') }, uLaubton: { value: new THREE.Color(1, 1, 1) } };
// mehr: { name, vert(s), frag(s), farbe, ende } für Abwandlungen (Tau-Schnee auf dem Hof, Wind in Deko)
export function allstoff({ name = '', vert, farbe, ende, uniforms, defines, ...rest } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, ...rest });
  Object.assign(m.defines, defines); umbau(m, 'stoff' + name, (sh) => {
    Object.assign(sh.uniforms, STOFF_U, uniforms); sh.vertexShader = schatteVert(vert ? vert(sh.vertexShader) : sh.vertexShader); sh.fragmentShader = schatteFrag(sh.fragmentShader, { farbe, ende });
  });
  m.userData.allstoff = true; return m;
}

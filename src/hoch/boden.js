// Boden für "hoch": Wiese, Sand oder Schnee mit Struktur, Wege mit Kieseln, Felswände aus runden Steinen oder Schichten.
// Die Form kommt unverändert aus src/game/gelaende.js (Attribute weg und fels), hier wird nur gemalt.
// Dieselbe Farbrechnung malt auch das "Bodenbild" (von oben), aus dem Gras und Rücklicht ihre Farbe nehmen.
import * as THREE from 'three';
import { G, umbau, setze } from './gemeinsam.js';
import { GLITZER, BUCKEL, RUECK } from './stoffe.js';

const ARTEN = { gras: 0, sand: 1, schnee: 2 };
const FARBE = `
uniform vec3 uWeg, uF1, uF2, uF3, uMoosfarbe; uniform float uFelsAb, uFurche;
varying float vWeg, vFels; varying vec3 vWo, vWn;
float gBuck = 1.0, gHoehe, gRauh, gFunkel, gFels, gWegK, gTau;
float zuf(float k) { return fract(sin(k * 12.9898) * 43758.5); }
float gOben;
vec3 wurf3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
// Felsbrocken: in welchem runden Stein liegt q? x = Abstand zur Fuge, y = Zufall je Stein, rel = Weg zur Steinmitte
vec2 brocken(vec3 q, out vec3 rel) {
  vec3 z = floor(q), f = q - z; float f1 = 9.0, f2 = 9.0, id = 0.0; rel = vec3(0.0);
  for (int k = -1; k < 2; k++) for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec3 g = vec3(i, j, k), w = wurf3(z + g), r = g + w * 0.8 + 0.1 - f; float d = dot(r, r); if (d < f1) { f2 = f1; f1 = d; rel = r; id = fract(w.x * 7.0 + w.z * 3.0); } else f2 = min(f2, d); }
  return vec2(sqrt(f2) - sqrt(f1), id);
}
vec3 bodenfarbe(vec3 c) {
  const mat3 DREH = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6); // schräg zum Raster des Rauschens, sonst zeichnet es an Wänden ein Gewebe
  vec3 p = vWo; vec4 a1 = texture(hRauschA, p * 0.055), a2 = texture(hRauschA, DREH * p * 0.31 + 0.37), a3 = texture(hRauschA, DREH * p * 1.35 + 0.11), b1 = texture(hRauschB, vec3(p.x * 0.55, p.y * 0.3, p.z * 0.55)); gFunkel = 0.0; gRauh = 0.93;
  #if GRUND == 0
    c *= mix(vec3(0.74, 0.88, 0.72), vec3(1.16, 1.08, 0.82), smoothstep(0.3, 0.72, a1.r)); c *= 0.82 + 0.34 * a2.r; c *= 0.86 + 0.28 * a3.r;
    c = mix(c, c * vec3(1.12, 1.1, 0.8), smoothstep(0.55, 0.8, a2.b) * 0.5); float klee = smoothstep(0.62, 0.78, a2.g) * smoothstep(0.35, 0.6, a1.b); c = mix(c, c * vec3(0.72, 1.02, 0.78), klee * 0.6);
    float erde = smoothstep(0.7, 0.8, a1.a * 0.55 + a2.r * 0.5); c = mix(c, uWeg * (0.62 + 0.3 * a3.r), erde * 0.55);
    gHoehe = a2.r * 0.5 + a3.r * 0.35 + b1.r * 0.15;
  #elif GRUND == 1
    float lage = dot(p.xz, vec2(0.62, 0.78)) * 6.2 + a1.r * 13.0 + a2.r * 2.6, r = 0.5 + 0.5 * sin(lage); r = r * r * (3.0 - 2.0 * r); float wo = smoothstep(0.38, 0.62, a1.g + (a2.b - 0.5) * 0.4);
    c *= mix(vec3(0.9, 0.86, 0.8), vec3(1.07, 1.05, 1.0), a1.r); c *= 0.93 + 0.1 * a2.r; c *= mix(1.0, 0.9 + 0.13 * r, wo); c *= 0.95 + 0.1 * texture(hRauschB, p * 3.1).a;
    vec4 kv = texture(hRauschB, vec3(p.x * 0.7, 0.5, p.z * 0.7)); float k = kv.b, kf = kv.r; float mus = step(0.965, k) * smoothstep(0.2, 0.13, kf); c = mix(c, vec3(0.97, 0.9, 0.82), mus * 0.5);
    gHoehe = r * 0.42 * wo + a2.r * 0.6 + a3.r * 0.12 + mus * 0.5; gFunkel = 0.07; gRauh = 0.88;
  #else
    float d = a1.r * 0.7 + a2.r * 0.3; c *= mix(vec3(0.8, 0.88, 1.0), vec3(1.0), smoothstep(0.28, 0.62, d)); c *= 0.965 + 0.05 * a3.r; float weh = 0.5 + 0.5 * sin(dot(p.xz, vec2(0.8, -0.35)) * 3.1 + a1.r * 11.0 + a2.r * 3.0), wehe = textureLod(hRauschA, vec3(p.x * 0.021, 0.4, p.z * 0.034), 0.0).r; c *= mix(vec3(0.78, 0.86, 1.0), vec3(1.0), smoothstep(0.34, 0.56, wehe));
    gHoehe = d * 1.3 + a3.r * 0.16 + weh * 0.34 * smoothstep(0.42, 0.6, a1.g) + wehe * 5.0; gFunkel = 0.42; gRauh = 0.66;
  #endif
  // Weg: festgetreten, mit Kieseln, der Rand franst in die Wiese aus
  gWegK = 0.0;
  if (vWeg < 1.6) {
    vec4 k1 = textureLod(hRauschB, vec3(p.x * 0.34, 0.2, p.z * 0.34), STUFE(p, 0.34)), k2 = textureLod(hRauschB, vec3(p.x * 0.95, 0.7, p.z * 0.95), STUFE(p, 0.95)); float w = vWeg + (a2.r - 0.5) * 0.9 + (a3.r - 0.5) * 0.36;
    float k = smoothstep(0.34, 0.06, w), saum = smoothstep(0.85, 0.2, w) * (1.0 - k), spur = smoothstep(-0.35, -1.0, vWeg + (a2.g - 0.5) * 0.6);
    vec3 f = uWeg * mix(vec3(0.8, 0.77, 0.72), vec3(1.1, 1.07, 1.02), a2.r) * (0.9 + 0.2 * a3.r); f *= mix(1.0, 1.06, spur); f *= 0.96 + 0.08 * textureLod(hRauschB, p * 2.7, STUFE(p, 2.7)).a; f = mix(vec3(dot(f, vec3(0.3, 0.55, 0.15))), f, 0.84) * mix(0.84, 1.1, smoothstep(0.32, 0.66, a1.r)); { float gr = smoothstep(0.56, 0.7, a1.g * 0.55 + a2.a * 0.45); f = mix(f, f * vec3(0.74, 0.86, 0.6), gr * 0.7 * (1.0 - uFurche)); }
    float dort = smoothstep(0.42, 0.7, a1.b + (a2.a - 0.5) * 0.5), nahK = smoothstep(26.0, 10.0, distance(p, cameraPosition)), s1 = smoothstep(0.36, 0.16, k1.r) * step(0.84 - dort * 0.12, k1.b) * smoothstep(0.1, 0.3, k1.g) * nahK, s2 = smoothstep(0.34, 0.14, k2.r) * step(0.86 - dort * 0.3, k2.b) * smoothstep(0.1, 0.3, k2.g) * nahK; vec3 st = mix(uWeg, vec3(dot(uWeg, vec3(0.34))) * vec3(1.02, 1.0, 0.98), 0.55);
    f = mix(f, st * (0.74 + 0.6 * fract(k2.b * 7.0)), s2 * 0.75); f = mix(f, st * (0.8 + 0.5 * fract(k1.b * 9.0)), s1 * 0.9); 
    float acker = 0.0; if (uFurche > 0.0) { float se = sin(0.5 * (p.x * 0.94 + p.z * 0.34 + (a1.r - 0.5) * 0.5 + (a2.r - 0.5) * 0.09) * 4.6), fu = pow(se * se + 0.0001, 0.6), kr = smoothstep(0.06, 0.34, textureLod(hRauschB, p * 1.7, STUFE(p, 1.7)).r), kr2 = smoothstep(0.05, 0.3, textureLod(hRauschB, p * 4.1 + 0.3, STUFE(p, 4.1)).r), wo = uFurche * smoothstep(0.16, 0.5, a1.b * 0.85 + a2.g * 0.15 + 0.12); f *= mix(1.0, mix(0.58, 1.14, smoothstep(0.0, 0.95, fu)) * (0.8 + 0.4 * a3.r), wo); f = mix(f, f * vec3(1.06, 0.92, 0.8) * mix(1.2, 0.86, kr) * mix(1.12, 0.93, kr2), wo); acker = (fu - kr * 0.1 - kr2 * 0.045) * wo; } // gepflügtes Beet
    c = mix(c, c * vec3(0.72, 0.66, 0.58) , saum * 0.75); c = mix(c, f, k); gHoehe = mix(gHoehe, a2.r * 0.35 + a3.r * 0.25 + s1 * 0.3 + s2 * 0.05 + acker * 3.4, k); gRauh = mix(gRauh, 0.9, k); gFunkel *= 1.0 - k; gWegK = k;
  }
  // Fels: ab einer Steigung, mit Noise ausgefranst, oben hängt der Bewuchs über
  gFels = 0.0; gOben = 1.0;
  if (vFels > uFelsAb - 0.45) {
    bool quer = abs(vWn.x) > abs(vWn.z); float u = quer ? p.z : p.x, y = p.y + (a1.r - 0.5) * 0.9; float kante = vFels + (a2.r - 0.5) * 0.55 + (a3.r - 0.5) * 0.22; 
    #ifdef UNTERWASSER
    vec2 pw = p.xz + (a2.gb - 0.5) * 2.2 + (a3.gb - 0.5) * 0.7, q0 = (pw - hBereich.xy) * hBereich.zw, e0 = hBereich.zw * 0.8; vec2 sg = vec2(textureLod(hGelaende, q0 + vec2(e0.x, 0.0), 0.0).r - textureLod(hGelaende, q0 - vec2(e0.x, 0.0), 0.0).r, textureLod(hGelaende, q0 + vec2(0.0, e0.y), 0.0).r - textureLod(hGelaende, q0 - vec2(0.0, e0.y), 0.0).r) / 1.6; kante = max(min(length(sg), vFels + 0.35), uFelsAb + 1.0 * smoothstep(0.62, 0.5, vWn.y) - 0.2) + (a1.r - 0.5) * 0.3; float k = smoothstep(uFelsAb + 0.16, uFelsAb + 0.46, kante); // aus der Höhenkarte statt je Dreieck, sonst zackt der Übergang
    #else
    float k = smoothstep(uFelsAb - 0.05, uFelsAb + 0.07, kante);
    #endif
    #ifndef MAUER
    vec3 rel;
    #if GRUND == 2
    vec3 mb = vec3(0.105, 0.23, 0.105); float ver = 2.2;
    #else
    vec3 mb = vec3(0.31, 0.48, 0.31); float ver = 1.6;
    #endif
    vec2 br = brocken(p * mb + (textureLod(hRauschA, p * 0.045, 2.6).gba - 0.5) * ver + (textureLod(hRauschA, p * 0.16, 2.0).gba - 0.5) * 0.35, rel);
    #if GRUND != 2
    kante = mix(kante, vFels, 0.55) + (fract(br.y * 11.0) - 0.5) * 0.42 + (textureLod(hRauschA, p * vec3(0.034, 0.05, 0.034) + 0.37, 1.0).r - 0.5) * 1.5; float zone = smoothstep(uFelsAb + 0.42, uFelsAb + 0.05, kante); kante += zone * (min(br.x, 0.24) - 0.12) * 1.3 + (a3.r - 0.5) * 0.08; float kw = clamp(fwidth(kante) * 0.9, 0.03, 0.22); k = smoothstep(uFelsAb - kw, uFelsAb + kw, kante); /* am Übergang schauen einzelne runde Steine heraus, in den Fugen bleibt der Bewuchs */
    #endif
    #endif
    vec3 stein; float h, dunkel = 1.0;
    #ifdef MAUER
      float reihe = floor(y / 0.95), v = fract(y / 0.95), b = 1.25 + zuf(reihe + 3.0) * 0.7, q = u / b + zuf(reihe) * 7.0 + (a2.g - 0.5) * 0.16, nr = floor(q) + reihe * 17.0, e = fract(q); vec2 m = vec2(min(e, 1.0 - e) * b, min(v, 1.0 - v) * 0.95) + (a3.r - 0.5) * 0.07;
      float rund = min(m.x, m.y) - 0.11 * smoothstep(0.34, 0.0, max(m.x, m.y)), z = zuf(nr); h = smoothstep(0.0, 0.3, rund); float fuge = smoothstep(0.015, 0.085, rund); h = h * 0.9 + (zuf(nr + 9.0) - 0.5) * 0.2 * fuge;
      stein = mix(mix(uF1, uF2, step(0.55, z)), uF3, step(0.8, z)) * (0.84 + zuf(nr + 5.0) * 0.3); stein *= mix(vec3(0.8, 0.8, 0.84), vec3(1.14, 1.1, 1.0), a2.r) * (0.9 + 0.2 * a3.r); stein = mix(uF2 * 0.3, stein, fuge); gOben = smoothstep(0.45, 0.9, v) * smoothstep(0.4, 0.58, textureLod(hRauschA, p * vec3(0.11, 0.2, 0.11), 0.0).g + (zuf(nr + 9.0) - 0.5) * 0.3); h += a3.r * 0.16 + a2.r * 0.12; dunkel = fuge;
    #else
      float z = br.y, fuge = smoothstep(0.0, 0.17, br.x); gOben = smoothstep(0.3, -0.42, rel.y);
      stein = mix(mix(uF1, uF2, smoothstep(0.3, 0.5, z)), uF3, smoothstep(0.62, 0.85, z)) * (0.86 + 0.26 * fract(z * 5.0)); stein *= mix(vec3(0.8, 0.81, 0.86), vec3(1.16, 1.12, 1.03), a2.r) * (0.88 + 0.24 * a3.r) * (0.8 + 0.3 * gOben); stein *= mix(GRUND == 2 ? vec3(0.86, 0.87, 0.92) : vec3(0.62, 0.61, 0.64), vec3(1.0), fuge);
      h = smoothstep(0.0, 0.6, br.x) * 1.5 + a3.r * 0.22 + a2.r * 0.4;
      #ifdef UNTERWASSER
      stein = mix(stein, vec3(dot(stein, vec3(0.3, 0.55, 0.15))) * vec3(1.12, 1.0, 1.22), 0.5) * 1.12;
      #endif
      #if GRUND == 2
      vec3 rel2; vec2 b2 = brocken(DREH * p * 0.26 + (textureLod(hRauschA, p * 0.08, 2.0).gba - 0.5) * 0.9, rel2); float ritz = smoothstep(0.0, 0.07, b2.x); stein = mix(uF1, uF2, 0.3 + 0.4 * z) * (1.02 + 0.3 * fract(z * 5.0)) * (0.88 + 0.24 * fract(b2.y * 7.0)) * (0.86 + 0.28 * a2.r) * mix(0.84, 1.0, ritz) * mix(0.72, 1.0, fuge); h = smoothstep(0.0, 0.5, br.x) * 2.6 + smoothstep(0.0, 0.4, b2.x) * 0.5 + a3.r * 0.14; // große Blöcke, in kleinere zerklüftet
      #endif
      #if GRUND == 2
        float n1 = textureLod(hRauschA, p * vec3(0.016, 0.004, 0.016), 0.0).r, n2 = textureLod(hRauschA, p * 0.1, 1.0).r, sk = smoothstep(0.6, 0.7, vWn.y + (n2 - 0.5) * 0.36);
        float ly = p.y * 0.21 + 0.36 * sin(p.y * 0.43 + n1 * 6.0) + (n1 - 0.5) * 2.2 + (n2 - 0.5) * 0.3 + (a2.r - 0.5) * 0.12 + 0.03 * fract(z * 5.0), kw = max(0.03, fwidth(p.y) * 0.4), lf = fract(ly), dick = clamp((textureLod(hRauschA, vec3(p.x * 0.032, floor(ly) * 0.37, p.z * 0.032), 0.5).r - 0.5) * 2.0, 0.0, 0.3) + (n2 - 0.5) * 0.14, sims = smoothstep(0.0, kw, lf) * smoothstep(dick + 0.012, dick - 0.03, lf) * smoothstep(0.03, 0.09, dick), rund7 = sims * smoothstep(0.0, 0.1, lf) * smoothstep(dick, dick - 0.14, lf);
        stein *= mix(0.66, 1.0, smoothstep(1.0, 0.86, lf)) * mix(1.1, 0.96, lf); h += smoothstep(1.0, 0.9, lf) * 1.1; // Absätze im Fels, der Schnee darauf liegt als echte Haube auf den Blöcken (simse.js)
        stein = mix(stein, vec3(0.9, 0.94, 1.0) * mix(vec3(0.8, 0.87, 0.97), vec3(1.0), max(rund7, smoothstep(0.6, 0.7, vWn.y))), sk); h = mix(h, 1.6 + rund7 * 2.2, sk); // Schnee liegt nur oben auf den Blöcken
      #endif
      dunkel = fuge;
    #endif
    float moos = smoothstep(0.55, 0.75, a1.g * 0.45 + a2.b * 0.5 + (gOben - 0.6) * 0.3) * smoothstep(uFelsAb + 1.6, uFelsAb + 0.2, vFels);
    #ifdef UNTERWASSER
    moos *= 0.25;
    #endif
    stein = mix(stein, uMoosfarbe * (0.6 + 0.5 * a3.r), moos * 0.85);
    k *= smoothstep(hNass - 0.2, hNass + 0.2, p.y); c = mix(c * (1.0 - 0.35 * smoothstep(uFelsAb - 0.4, uFelsAb, kante) * (1.0 - k)), stein, k); gHoehe = mix(gHoehe, h * 1.9, k); gRauh = mix(gRauh, 0.86, k); gFunkel *= 1.0 - k; gFels = k; gBuck = 1.0 - 3.6 * k * (1.0 - k);
  }
  // Tauender Schnee (Hof), weich und mit Noise am Rand
  gTau = tauSchnee(p, vWn + vec3(0.0, 0.32, 0.0)) * (1.0 - gFels * smoothstep(0.75, 0.2, gOben + (a2.r - 0.5) * 0.3)); gTau = mix(gTau, smoothstep(0.3, 0.95, gTau + (a3.r - 0.5) * 0.1 + (gOben - 0.5) * 0.4), gFels); if (gTau > 0.0) { float wt = textureLod(hRauschA, vec3(p.x * 0.026, p.y * 0.05, p.z * 0.034), 0.0).r; c = mix(c, vec3(0.88, 0.94, 1.0) * mix(vec3(0.78, 0.86, 0.98), vec3(1.0), smoothstep(0.34, 0.58, wt)) * (0.92 + 0.1 * a2.r), gTau); gHoehe = mix(gHoehe, wt * 4.0 + a1.r * 1.2 + a2.r * 0.35, gTau); gFunkel = max(gFunkel, gTau * 0.4); gRauh = mix(gRauh, 0.68, gTau);
    if (vWn.y < 0.88) { // steiler Hang: runde Felsblöcke schauen aus dem Schnee, jeder mit einer Haube
      vec3 rr; vec2 bb = brocken(p * vec3(0.19, 0.36, 0.19) + (textureLod(hRauschA, p * 0.06, 2.0).gba - 0.5) * 1.7 + (textureLod(hRauschA, p * 0.2, 2.0).gba - 0.5) * 0.4, rr); float raus = step(0.46, bb.y) * smoothstep(0.88, 0.78, vWn.y), rund = smoothstep(0.02, 0.4, bb.x), haube = smoothstep(0.6, 0.72, smoothstep(0.36, -0.42, rr.y) + (a2.r - 0.5) * 0.36 + (a3.r - 0.5) * 0.12), fb = raus * smoothstep(0.03, 0.09, bb.x + (a3.r - 0.5) * 0.06) * (1.0 - haube) * gTau;
      c *= 1.0 - 0.24 * raus * gTau * smoothstep(0.12, 0.0, bb.x) * smoothstep(-0.1, 0.3, rr.y); c = mix(c, mix(uF1, uF2, fract(bb.y * 7.0)) * (0.62 + 0.3 * a2.r + 0.2 * a3.r) * mix(0.62, 1.06, smoothstep(0.45, -0.3, rr.y)), fb); gHoehe += raus * gTau * (rund * 2.2 + a3.r * 0.3 * (1.0 - haube)); gFunkel *= 1.0 - fb; } }
  // Nasses Ufer
  float nass = smoothstep(hNass + 0.42 + (a2.r - 0.5) * 0.3, hNass + 0.02, p.y); c *= 1.0 - nass * 0.34; gRauh = mix(gRauh, 0.32, nass * 0.8);
  return c;
}`;
export function baueBoden(gelaende, S, { unterwasser = false } = {}) {
  const g = gelaende, F = g.felsFarben, C = (f) => new THREE.Color(f);
  const u = { uWeg: { value: C(S.wegFarbe || g.wegFarbe) }, uF1: { value: C(F[0]) }, uF2: { value: C(F[1]) }, uF3: { value: C(F[2] || F[0]) }, uMoosfarbe: { value: C(S.moosfarbe) }, uFelsAb: { value: S.felsAb || g.felsAb }, uFurche: { value: S.furchen || 0 } };
  const defines = { GRUND: ARTEN[S.boden] ?? 0 }; if ((S.felsArt || g.felsArt) === 'mauer') defines.MAUER = 1; if (S.nahfrei) defines.NAHFREI = 1; if (unterwasser) defines.UNTERWASSER = 1;
  const name = 'boden' + defines.GRUND + (defines.MAUER || 0) + (unterwasser ? 'u' : '') + (defines.NAHFREI ? 'n' : ''), vert = (s) => 'attribute float weg, fels; varying float vWeg, vFels; varying vec3 vWo, vWn;\n' + setze(s, '#include <project_vertex>', 'vWeg = weg; vFels = fels; vWo = position; vWn = normal;\n#include <project_vertex>');
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }); Object.assign(m.defines, defines);
  umbau(m, name, (sh) => {
    Object.assign(sh.uniforms, u); sh.vertexShader = 'varying vec3 vRueck;\n' + setze(vert(sh.vertexShader), '#include <worldpos_vertex>', '#include <worldpos_vertex>\n vRueck = vec3(0.0); { vec2 q = (position.xz - hBereich.xy) * hBereich.zw; float st = 1.0 - normal.y; vRueck = textureLod(hBodenbild, q, 5.0).rgb * hSonnenfarbe * hRueck * st * 0.4; }'); let f = sh.fragmentShader;
    f = setze(f, '#include <common>', '#include <common>\n#define HOCH_ORT vWo\n#define HOCH_STREIF dot(normalize(vWn), hSonne)\nvarying vec3 vRueck;' + GLITZER + BUCKEL + FARBE);
    f = setze(f, '#include <color_fragment>', '#include <color_fragment>\n #ifdef NAHFREI\n if (length(vWo - cameraPosition) < 2.6 + textureLod(hRauschA, vWo * 0.9, 0.0).r * 0.8) discard; /* Rand der Arena direkt vor der Kamera */\n #endif\n diffuseColor.rgb = bodenfarbe(diffuseColor.rgb); vec4 gS = spurBei(vWo); if (gS.a > 0.0) { gHoehe -= gS.b * 1.5 * (GRUND == 0 ? 0.4 : 1.6); diffuseColor.rgb *= 1.0 - gS.b * (GRUND == 2 ? 0.12 : 0.2) * (1.0 - gFels); }');
    f = setze(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { float weit = length(vViewPosition); normal = buckel(-vViewPosition, normal, gHoehe, 0.085 * gBuck * smoothstep(75.0, 6.0, weit), faceDirection); roughnessFactor = gRauh; }');
    f = setze(f, '#include <lights_fragment_maps>', 'irradiance += vRueck;\n#include <lights_fragment_maps>');
    f = setze(f, '#include <opaque_fragment>', `{ float nv = saturate(dot(normal, geometryViewDir)); if (gFunkel > 0.0) outgoingLight += hSonnenfarbe * glitzer(vWo, vWo - cameraPosition, gFunkel) * gSchatten * 2.6;
      #if GRUND == 2
      outgoingLight += material.diffuseColor * vec3(0.32, 0.5, 0.85) * pow(1.0 - nv, 2.0) * 0.16;
      #endif
      #ifdef UNTERWASSER
      outgoingLight += material.diffuseColor * hSonnenfarbe * lichtnetz(vWo) * (0.4 + 0.6 * gSchatten) * smoothstep(0.25, 0.85, normal.y) * 0.4 * smoothstep(0.22, 0.6, textureLod(hRauschA, vWo * 0.021 + 0.4, 0.0).r) * mix(1.0, 0.55, smoothstep(14.0, 40.0, length(vViewPosition)));
      #else
      if (vWo.y < hNass) outgoingLight += material.diffuseColor * hSonnenfarbe * lichtnetz(vWo) * gSchatten * smoothstep(0.0, 0.5, hNass - vWo.y) * 0.4;
      #endif
      }\n#include <opaque_fragment>`);
    sh.fragmentShader = f;
  });
  // Bodenbild: die Farbe von oben, 1024 Punkte, mit Verkleinerungen für das Rücklicht
  function backe(renderer, mesh) {
    const bild = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.LinearSRGBColorSpace }), b = g.x1 - g.x0, t = g.z1 - g.z0, kam = new THREE.OrthographicCamera(-b / 2, b / 2, -t / 2, t / 2, 1, 900);
    kam.position.set((g.x0 + g.x1) / 2, 400, (g.z0 + g.z1) / 2); kam.up.set(0, 0, 1); kam.lookAt(kam.position.x, 0, kam.position.z); // z wächst im Bild nach oben (v = z)
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }); mat.defines = { ...defines };
    umbau(mat, name + 'b', (sh) => { Object.assign(sh.uniforms, u); sh.vertexShader = vert(sh.vertexShader); sh.fragmentShader = setze(setze(sh.fragmentShader, '#include <common>', '#include <common>' + FARBE), '#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = bodenfarbe(diffuseColor.rgb);'); });
    const sz = new THREE.Scene(), k = new THREE.Mesh(mesh.geometry, mat); k.frustumCulled = false; sz.add(k); const tau = G.hTau.value.w; G.hTau.value.w = 0; kam.left = -b / 2; kam.right = b / 2; kam.top = t / 2; kam.bottom = -t / 2; kam.updateProjectionMatrix();
    const ziel = renderer.getRenderTarget(), ton = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(bild); renderer.render(sz, kam); renderer.setRenderTarget(ziel); renderer.toneMapping = ton; G.hTau.value.w = tau; mat.dispose(); return bild;
  }
  return { material: m, backe };
}
void RUECK;

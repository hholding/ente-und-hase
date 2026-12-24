// Stufe "hoch" und "ultra" (nur Laptop): was sich alle Shader teilen. Dieses Verzeichnis wird am Fernseher nie geladen.
// - G: gemeinsame Uniforms. Jedes Material bekommt sie von selbst (richteEin), im Shader heißen sie wie hier.
// - Zwei Raum-Texturen mit Rauschen (kachelbar): daraus entstehen Holz, Stein, Fell, Boden, Wolkenschatten.
// - Geänderte Three.js-Bausteine: zwei Schattenkarten (nah scharf, fern weich), Dunst mit Höhe und Sonnenfarbe.
import * as THREE from 'three';
import { zufall } from '../game/gelaende.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const leer = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); leer.needsUpdate = true;
export const FIGUREN = 6; // so viele Körper drücken Gras zur Seite (zwei Figuren, dazu die nächsten Gegner)
export const G = {
  hZeit: { value: 0 },
  hWind: { value: new THREE.Vector4(0.86, 0.5, 1, 0) },      // Richtung x, z, Stärke, frei
  hRauschA: { value: null },                                  // Höhe, Gefälle x, y, z
  hRauschB: { value: null },                                  // Zellabstand, Zellkante, Zellwert, feines Korn
  hSonne: { value: v3(0, 1, 0) },                             // Richtung zur Sonne (Welt)
  hSonnenfarbe: { value: new THREE.Color('#fff') },           // Farbe mal Stärke
  hBodenbild: { value: leer }, hGelaende: { value: leer },    // Farbe des Bodens von oben; Höhe, Gras, Weg, Nässe
  hBereich: { value: new THREE.Vector4(0, 0, 1, 1) },         // x0, z0, 1/Breite, 1/Tiefe des Geländes
  hRueck: { value: 0 },                                       // Stärke des Rücklichts vom Boden
  hWolken: { value: new THREE.Vector4(0, 0.02, 0.5, 0) },     // Wolkenschatten: Stärke, Maßstab, Bedeckung
  hDunst: { value: new THREE.Vector4(0, 0.1, 0, 0) },         // Bodendunst: Dichte, Abnahme je Meter, Höhe, Sonnenglut im Nebel
  hFigur: { value: Array.from({ length: FIGUREN }, () => new THREE.Vector4(0, -99, 0, 0.5)) }, // x, y, z, Radius
  hSpur: { value: leer }, hSpurOrt: { value: new THREE.Vector4(0, 0, 1 / 48, 0) }, // Spurenkarte: Mitte x, z, 1/Kantenlänge, an
  hTau: { value: new THREE.Vector4(0, 0, 9999, 0) },          // Schnee ab diesem Abstand von (x, z): x, z, Radius, an
  hFleck: { value: 0 },                                       // Lichtflecken im Schatten (Wald, Dschungel)
  hKlar: { value: new THREE.Vector4(0.3, 1, 1, 0) },         // wie sehr Figuren und Eier ihre eigene Farbe behalten, Helligkeit, Anteil am Dunst; dasselbe für Pflanzen
  hTiefe: { value: new THREE.Vector4(0, 0, 0, 0) },           // Farbe des Abgrunds unter dem Horizont, Stärke (Fuchsopolis)
  hInnen: { value: 0 },                                       // Innenraum: wie hell es außerhalb der Fensterbahnen ist (0 = draußen)
  hFenster: { value: Array.from({ length: 7 }, () => new THREE.Vector4(0, -99, 0, 0)) }, // runde Fenster in Wänden quer zur x-Achse: Mitte, Radius
  hLampe: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, -99, 0, 0.01)) }, hLampenfarbe: { value: Array.from({ length: 5 }, () => new THREE.Color(0)) }, // Feuer, Kerzen, Laternen: Ort, Reichweite
  hNass: { value: -999 },                                     // Wasserhöhe (für Lichtnetze und nasse Ufer)
  hBildmass: { value: new THREE.Vector2(1920, 1080) },
  hBild: { value: leer }, hBildPV: { value: new THREE.Matrix4() }, hBildAn: { value: 0 }, // das letzte Bild (halbe Auflösung, Alpha = Entfernung) für Spiegelungen in Wasser und nassen Straßen
};

// ---------- Rauschen im Raum ----------
const N = 64;
function perlin(per, saat) { // glattes Rauschen mit "per" Zellen je Kachel
  const r = zufall(saat), gr = new Float32Array(per * per * per * 3);
  for (let i = 0; i < gr.length; i += 3) { const z = r() * 2 - 1, w = r() * 6.2832, s = Math.sqrt(1 - z * z); gr[i] = Math.cos(w) * s; gr[i + 1] = Math.sin(w) * s; gr[i + 2] = z; }
  const f = (t) => t * t * t * (t * (t * 6 - 15) + 10), aus = new Float32Array(N * N * N), sch = per / N;
  for (let k = 0, o = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, o++) {
    const x = i * sch, y = j * sch, z = k * sch, ix = x | 0, iy = y | 0, iz = z | 0, fx = x - ix, fy = y - iy, fz = z - iz, u = f(fx), v = f(fy), w = f(fz); let s = 0;
    for (let c = 0; c < 8; c++) { const a = c & 1, b = (c >> 1) & 1, d = c >> 2, q = (((iz + d) % per) * per * per + ((iy + b) % per) * per + ((ix + a) % per)) * 3; s += (gr[q] * (fx - a) + gr[q + 1] * (fy - b) + gr[q + 2] * (fz - d)) * (a ? u : 1 - u) * (b ? v : 1 - v) * (d ? w : 1 - w); }
    aus[o] = s;
  }
  return aus;
}
function textur3(daten) {
  const t = new THREE.Data3DTexture(daten, N, N, N); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function baueRauschen() {
  const a = perlin(4, 11), b = perlin(8, 12), c = perlin(16, 13), h = new Float32Array(N * N * N); let mi = 9, ma = -9;
  for (let i = 0; i < h.length; i++) { h[i] = a[i] + b[i] * 0.5 + c[i] * 0.26; if (h[i] < mi) mi = h[i]; if (h[i] > ma) ma = h[i]; }
  const A = new Uint8Array(N * N * N * 4), B = new Uint8Array(N * N * N * 4), an = (i, j, k) => h[((k + N) % N) * N * N + ((j + N) % N) * N + ((i + N) % N)], by = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let k = 0, o = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) {
    A[o] = by((an(i, j, k) - mi) / (ma - mi)); A[o + 1] = by(0.5 + (an(i + 1, j, k) - an(i - 1, j, k)) * 2); A[o + 2] = by(0.5 + (an(i, j + 1, k) - an(i, j - 1, k)) * 2); A[o + 3] = by(0.5 + (an(i, j, k + 1) - an(i, j, k - 1)) * 2);
  }
  // Zellen: 8 x 8 x 8 Punkte je Kachel
  const Z = 8, r = zufall(21), p = new Float32Array(Z * Z * Z * 4), kern = N / Z; for (let i = 0; i < p.length; i++) p[i] = r();
  for (let k = 0, o = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) {
    const x = i / kern, y = j / kern, z = k / kern, ix = x | 0, iy = y | 0, iz = z | 0; let f1 = 9, f2 = 9, wert = 0;
    for (let c = -1; c < 2; c++) for (let q = -1; q < 2; q++) for (let e = -1; e < 2; e++) {
      const s = (((iz + c + Z) % Z) * Z * Z + ((iy + q + Z) % Z) * Z + ((ix + e + Z) % Z)) * 4, dx = ix + e + p[s] - x, dy = iy + q + p[s + 1] - y, dz = iz + c + p[s + 2] - z, d = dx * dx + dy * dy + dz * dz;
      if (d < f1) { f2 = f1; f1 = d; wert = p[s + 3]; } else if (d < f2) f2 = d;
    }
    f1 = Math.sqrt(f1); f2 = Math.sqrt(f2); B[o] = by(f1); B[o + 1] = by((f2 - f1) * 1.4); B[o + 2] = by(wert); B[o + 3] = Math.floor(r() * 256);
  }
  G.hRauschA.value = textur3(A); G.hRauschB.value = textur3(B);
}

// ---------- Bausteine ----------
export const KOPF = `
#ifndef HOCH_KOPF
#define HOCH_KOPF
uniform highp sampler3D hRauschA, hRauschB;
uniform vec4 hFenster[7], hLampe[5]; uniform vec3 hLampenfarbe[5]; uniform float hInnen, hZeit, hRueck, hNass, hFleck; uniform vec4 hTau, hTiefe, hKlar, hWind, hBereich, hWolken, hDunst, hSpurOrt; uniform vec3 hSonne, hSonnenfarbe; uniform sampler2D hBodenbild, hSpur; uniform highp sampler2D hGelaende; uniform vec4 hFigur[${FIGUREN}]; uniform vec2 hBildmass; uniform highp sampler2D hBild; uniform mat4 hBildPV; uniform float hBildAn;
float gSchatten = 1.0;
// Wichtig: In Verzweigungen nie texture() nehmen. Direct3D rechnet dann immer beide Zweige. Deshalb hier überall textureLod mit eigener Stufe
#define STUFE(p, s) max(0.0, log2(max(distance(p, cameraPosition), 0.1) * (s) * 0.04))
float wolkenschatten(vec3 p) { if (hWolken.x <= 0.0) return 1.0; vec2 q = (p.xz - hSonne.xz / max(0.2, hSonne.y) * p.y) * hWolken.y + hZeit * vec2(0.006, 0.0035); float n = textureLod(hRauschA, vec3(q, 0.37), 0.0).r; return 1.0 - hWolken.x * smoothstep(hWolken.z, hWolken.z + 0.16, n); }
// Sonne, die durch ein Blätterdach fällt: weiche runde Flecken, die langsam wandern
float lichtfleck(vec3 p) { vec2 q = (p.xz - hSonne.xz / max(0.25, hSonne.y) * p.y) * 0.15; float l = STUFE(p, 0.3), n = textureLod(hRauschA, vec3(q, 0.3 + hZeit * 0.004), l).g * 0.62 + textureLod(hRauschA, vec3(q * 2.3, 0.7 - hZeit * 0.007), l).r * 0.38; return smoothstep(0.5, 0.63, n); }
// Sonne durch runde Fenster mit Kreuz: Strahl zur Sonne bis zur Wand verfolgen
float fensterlicht(vec3 p) { float l = 0.0; for (int i = 0; i < 7; i++) { vec4 f = hFenster[i]; if (f.w == 0.0) continue; float t = (f.x - p.x) / hSonne.x; if (t < 0.35) continue; /* die Fensterwand selbst bekommt kein Licht ab */ vec2 q = p.yz + hSonne.yz * t - f.yz; float w = 0.06 + t * 0.012; l = max(l, (f.w > 0.0 ? smoothstep(f.w + w, f.w - w, length(q)) : smoothstep(-f.w + w, -f.w - w, max(abs(q.x) * 1.25, abs(q.y)))) * smoothstep(0.05, 0.05 + w * 1.6, min(abs(q.x), abs(q.y)))); } return l; }
vec3 lampenlicht(vec3 p, vec3 n) { vec3 s = vec3(0.0); for (int i = 0; i < 5; i++) { vec3 l = hLampe[i].xyz - p; float d = length(l), k = max(0.0, 1.0 - d / hLampe[i].w); if (k <= 0.0) continue; s += hLampenfarbe[i] * k * k / (1.0 + d * d * 0.35) * (0.4 + 0.6 * max(0.0, dot(n, l / max(d, 0.01)))) * (0.94 + 0.06 * sin(hZeit * (7.0 + float(i)) + sin(hZeit * 11.0))); } return s; }
// Wind: breite Böen laufen über das Land, überall dieselben
vec2 windBei(vec2 p) {
  float b = 0.5 + 0.5 * sin(dot(p, vec2(0.13, 0.08)) - hZeit * 0.85); b = 0.25 + b * b * 0.9 + 0.22 * sin(dot(p, vec2(-0.29, 0.21)) - hZeit * 1.6);
  return hWind.xy * (b + 0.3 * sin(hZeit * 2.3 + p.x * 0.9 + p.y * 1.3)) * hWind.z;
}
// Schnee auf allem, was nach oben zeigt und weiter als hTau.z von (x, z) weg ist
float tauSchnee(vec3 p, vec3 n) {
  if (hTau.w <= 0.0) return 0.0; float r = textureLod(hRauschA, p * 0.23, STUFE(p, 0.23)).r, d = distance(p.xz, hTau.xy) + sin(p.x * 0.31) * 3.0 + sin(p.z * 0.27 + p.x * 0.13) * 3.0 + (r - 0.5) * 3.0;
  return smoothstep(hTau.z - 1.6, hTau.z + 1.6, d) * smoothstep(0.48, 0.7, n.y + (r - 0.5) * 0.16) * hTau.w;
}
// Figuren und Eier behalten ihre eigene Farbe (a), auch in blauem oder rosa Licht (l)
vec3 eigenfarbe(vec3 l, vec3 a) { vec3 g = vec3(0.3, 0.59, 0.11); return mix(l, a * dot(l, g) / max(dot(a, g), 0.03), hKlar.x) * hKlar.y; }
vec3 pflanzenfarbe(vec3 l, vec3 a) { if (hKlar.w <= 0.0) return l; vec3 g = vec3(0.3, 0.59, 0.11); return mix(l, a * dot(l, g) / max(dot(a, g), 0.03), hKlar.w) * (1.0 + hKlar.w * 0.25); }
// Freie Sicht: Was zwischen Kamera und Figur steht oder direkt vor der Kamera hängt, löst sich auf (1 = da, 0 = weg)
float freieSicht(vec3 p, float breit) { vec3 zu = p - cameraPosition; float s = smoothstep(1.0, 3.0, length(zu)); for (int i = 0; i < 2; i++) { vec3 zf = hFigur[i].xyz + vec3(0.0, 0.7, 0.0) - cameraPosition; float w = length(zf); if (w > 30.0 || p.y < hFigur[i].y + 0.1) continue; vec3 r = zf / w; float t = dot(zu, r); if (t < w - 0.8) s = min(s, smoothstep(breit * 0.45, breit, length(zu - r * t) + max(0.0, t - w + 2.0) * 0.5)); } return s; }
// Spurenkarte: xy = Richtung, z = Tiefe, w = innerhalb der Karte
vec4 spurBei(vec3 p) { if (hSpurOrt.w <= 0.0) return vec4(0.5, 0.5, 0.0, 0.0); vec2 u = (p.xz - hSpurOrt.xy) * hSpurOrt.z + 0.5; vec2 r = abs(u - 0.5); float an = smoothstep(0.5, 0.46, max(r.x, r.y)); if (an <= 0.0) return vec4(0.5, 0.5, 0.0, 0.0); vec4 s = textureLod(hSpur, fract(p.xz * hSpurOrt.z), 0.0); return vec4(s.rg, s.b, an); }
// Spiegelung: dem Strahl im letzten Bild folgen, bis er hinter etwas verschwindet. rgb = Farbe, a = wie sicher, hWeg = Länge des Strahls
float hWeg = 0.0;
vec4 spiegelung(vec3 p, vec3 r, float k) {
  if (hBildAn <= 0.0) return vec4(0.0); float s = 0.2 * (1.0 + 0.03 * k), vor = 0.0, f0 = hBildAn > 1.5 ? 1.5 : 1.31; int schritte = hBildAn > 1.5 ? 11 : 17; /* 2: im geteilten Bild größere Schritte */
  for (int i = 0; i < schritte; i++) { vec4 c = hBildPV * vec4(p + r * s, 1.0); if (c.w <= 0.1) break; vec2 u = c.xy / c.w * 0.5 + 0.5; if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) break; float d = c.w - textureLod(hBild, u, 0.0).a;
    if (d > c.w * 0.006) { if (d > (s - vor) * 1.3 + 0.08) { vor = s; s *= f0; continue; } float a = vor, b = s; for (int j = 0; j < 8; j++) { float m = (a + b) * 0.5; c = hBildPV * vec4(p + r * m, 1.0); u = c.xy / c.w * 0.5 + 0.5; if (c.w > textureLod(hBild, u, 0.0).a) b = m; else a = m; } if (c.w - textureLod(hBild, u, 0.0).a > 0.1 + c.w * 0.012) { vor = s; s *= f0; continue; } vec2 e = smoothstep(vec2(0.0), vec2(0.12, 0.1), u) * smoothstep(vec2(1.0), vec2(0.88, 0.9), u); vec2 o = (0.7 + 2.2 * min(1.0, b * 0.25)) / vec2(textureSize(hBild, 0)); hWeg = b; vec4 f = vec4(0.0); for (int j = 0; j < 4; j++) { vec2 v = j == 0 ? vec2(0.9, 0.35) : j == 1 ? vec2(-0.35, 0.9) : j == 2 ? vec2(-0.9, -0.35) : vec2(0.35, -0.9); vec4 t = textureLod(hBild, u + o * v, 0.0); f += vec4(t.rgb, 1.0) * step(abs(t.a - c.w), 0.25 + c.w * 0.03); } /* Nachbarn in anderer Tiefe zählen nicht: weiche Kanten statt Treppen */ return vec4(f.rgb / max(f.a, 1.0), f.a * 0.25 * e.x * e.y * smoothstep(0.12 + c.w * 0.014, 0.03 + c.w * 0.004, abs(c.w - textureLod(hBild, u, 0.0).a))); }
    vor = s; s *= f0; }
  return vec4(0.0);
}
// Lichtnetze unter Wasser: zwei Zellmuster, die durch die Zeit wandern
float lichtnetz(vec3 p) { vec3 a = vec3(p.x * 0.08 + p.y * 0.03, hZeit * 0.021, p.z * 0.08), b = vec3(p.z * 0.06 - 0.3, 0.5 - hZeit * 0.017, p.x * 0.06 + p.y * 0.03); a.xz += (textureLod(hRauschA, a * 0.8, 0.0).rg - 0.5) * 0.09; float x = 1.0 - smoothstep(0.0, 0.3, textureLod(hRauschB, a, 0.0).g), y = 1.0 - smoothstep(0.0, 0.36, textureLod(hRauschB, b, 0.0).g); return x * x * 0.7 + y * y * 0.45 + x * y * 1.6; }
#endif
`;
// Weicher Schatten aus zwei Karten: um die Figuren fein und scharf, weiter weg grob und weich
const SCHATTEN = `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2
  // Kasten von 3 Bildpunkten Breite. Erst die vier Ecken: Sind sie sich einig, spart das zwölf Blicke in die Karte
  float karte(sampler2D m, vec2 g, float neigung, vec4 ort) {
    vec3 c = ort.xyz / ort.w; c.z += neigung; if (c.z > 1.0 || min(c.x, c.y) < 0.0 || max(c.x, c.y) > 1.0) return 1.0;
    vec2 s = c.xy * g - 0.5, i0 = floor(s), f = s - i0; ivec2 i = ivec2(i0);
    #define BLICK(x, y) step(c.z, unpackRGBAToDepth(texelFetch(m, i + ivec2(x, y), 0)))
    float a = BLICK(-1, -1), b = BLICK(2, -1), d = BLICK(-1, 2), e = BLICK(2, 2), z = a + b + d + e; if (z < 0.5) return 0.0; if (z > 3.5) return 1.0;
    vec4 gx = vec4(1.0 - f.x, 1.0, 1.0, f.x), gy = vec4(1.0 - f.y, 1.0, 1.0, f.y);
    return (gy.x * dot(gx, vec4(a, BLICK(0, -1), BLICK(1, -1), b)) + dot(gx, vec4(BLICK(-1, 0), BLICK(0, 0), BLICK(1, 0), BLICK(2, 0))) + dot(gx, vec4(BLICK(-1, 1), BLICK(0, 1), BLICK(1, 1), BLICK(2, 1))) + gy.w * dot(gx, vec4(d, BLICK(0, 2), BLICK(1, 2), e))) / 9.0;
  }
  float sonnenschatten() {
    vec3 n = vDirectionalShadowCoord[0].xyz, r = abs(n - 0.5) * 2.0; float weit = max(max(r.x, r.y), r.z); // auch in der Tiefe: hinter der feinen Karte gilt die grobe
    DirectionalLightShadow s0 = directionalLightShadows[0], s1 = directionalLightShadows[1];
    float an = 1.0, nahS = 1.0, k = clamp((weit - 0.9) * 10.0, 0.0, 1.0);
    if (k < 1.0) nahS = karte(directionalShadowMap[0], s0.shadowMapSize, s0.shadowBias, vDirectionalShadowCoord[0]);
    if (k > 0.0) { vec3 f = abs(vDirectionalShadowCoord[1].xyz - 0.5) * 2.0; an = mix(karte(directionalShadowMap[1], s1.shadowMapSize, s1.shadowBias, vDirectionalShadowCoord[1]), 1.0, smoothstep(0.85, 1.0, max(max(f.x, f.y), f.z))); }
    return mix(nahS, an, k);
  }
#endif
`;
let fertig = false;
export function richteEin() {
  if (fertig) return; fertig = true; baueRauschen(); const C = THREE.ShaderChunk;
  C.common = C.common + KOPF;
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment + SCHATTEN;
  const von = C.lights_fragment_begin.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), bis = C.lights_fragment_begin.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'), alt = C.lights_fragment_begin.slice(von, bis);
  C.lights_fragment_begin = C.lights_fragment_begin.slice(0, von) + `
#if ( NUM_DIR_LIGHTS == 2 ) && ( NUM_DIR_LIGHT_SHADOWS == 2 ) && defined( RE_Direct ) && defined( USE_SHADOWMAP )
  { getDirectionalLightInfo(directionalLights[0], directLight); gSchatten = receiveShadow ? sonnenschatten() : 1.0;
    #ifdef HOCH_STREIF
    if (receiveShadow) gSchatten *= smoothstep(0.02, 0.17, HOCH_STREIF); // streift die Sonne den Hang nur, flimmert die Schattenkarte in Streifen
    #endif
    #ifdef HOCH_ORT
    if (hFleck > 0.0 && gSchatten < 0.99) gSchatten = max(gSchatten, hFleck * lichtfleck(HOCH_ORT));
    gSchatten *= wolkenschatten(HOCH_ORT); if (hInnen > 0.0) { gSchatten *= mix(hInnen, 1.0, fensterlicht(HOCH_ORT)); reflectedLight.directDiffuse += lampenlicht(HOCH_ORT, inverseTransformDirection(geometryNormal, viewMatrix)) * BRDF_Lambert(material.diffuseColor); }
    #endif
    directLight.color *= gSchatten; RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }
#else
` + alt + '\n#endif\n' + C.lights_fragment_begin.slice(bis);
  // Dunst: Entfernung wie bisher, dazu liegt er unten dichter und glüht zur Sonne hin
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth; varying vec3 vDunst;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\nvFogDepth = - mvPosition.z; vDunst = mvPosition.xyz * mat3(viewMatrix);\n#endif';
  C.fog_pars_fragment = KOPF + `#ifdef USE_FOG
  uniform vec3 fogColor; varying float vFogDepth; varying vec3 vDunst;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear, fogFar;
  #endif
  vec4 dunst() {
    float l = length(vDunst); vec3 r = vDunst / max(l, 0.001);
    float f = smoothstep(fogNear, fogFar, l) * 0.94;
    float y0 = cameraPosition.y - hDunst.z, dy = vDunst.y, k = hDunst.y; // Dichte fällt mit der Höhe: Weg durch den Bodendunst
    float weg = abs(dy) < 0.01 ? exp(-k * y0) : (exp(-k * y0) - exp(-k * (y0 + dy))) / (k * dy);
    if (hTiefe.a > 0.0) f = max(f, smoothstep(-9.0, -34.0, cameraPosition.y + vDunst.y)); f = 1.0 - (1.0 - f) * exp(-hDunst.x * max(0.0, l - 4.0) * clamp(weg, 0.0, 3.0));
    float s = max(0.0, dot(r, hSonne)); s = s * s; s = s * s;
    return vec4(mix(fogColor, hTiefe.rgb, hTiefe.a * smoothstep(0.0, -0.55, r.y)) * (1.0 + hTiefe.a * 0.35 * smoothstep(-0.25, -0.02, r.y)) + hSonnenfarbe * (s * hDunst.w), clamp(f, 0.0, 1.0));
  }
#endif`;
  C.fog_fragment = '#ifdef USE_FOG\n{ vec4 d = dunst();\n#ifdef LICHTNEBEL\nif (gArt == 7) d.a = 1.0 - pow(1.0 - d.a, 2.6); d.a = min(d.a, uFernklar);\n#endif\n#ifdef OHNE_SCHNEE\nd.a *= hKlar.z;\n#endif\ngl_FragColor.rgb = mix(gl_FragColor.rgb, d.rgb, d.a); }\n#endif';
  // Jedes Material ohne eigenen Umbau bekommt die gemeinsamen Uniforms von selbst
  THREE.Material.prototype.onBeforeCompile = function (sh) { Object.assign(sh.uniforms, G); };
}
// Für Materialien mit eigenem Umbau: erst die gemeinsamen Uniforms, dann der Umbau. name: gleiche Shader werden geteilt.
export function umbau(material, name, fn) {
  material.onBeforeCompile = (sh, r) => { Object.assign(sh.uniforms, G); fn(sh, r); };
  material.customProgramCacheKey = () => 'hoch-' + name;
  return material;
}
export const setze = (s, a, b) => { if (!s.includes(a)) throw new Error('Baustein fehlt: ' + a); return s.replace(a, () => b); };

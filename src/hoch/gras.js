// Gras: Die Grafikkarte pflanzt es selbst. Eine Kachel von 8 x 8 m trägt fertige Halme, gezeichnet wird sie nur dort, wo die
// Kamera hinsieht. Höhe und Dichte liest jeder Halm aus einer Karte, die Farbe aus dem Bodenbild: Gras und Boden passen immer zusammen.
// Je weiter weg, desto weniger und breitere Halme. Wind, Figuren und Spuren biegen sie.
import * as THREE from 'three';
import { umbau, setze, FIGUREN } from './gemeinsam.js';
import { zufall } from '../game/gelaende.js';

const K = 8;
//             bis (m), Anteil der Halme, Glieder je Halm
const STUFEN = [[15, 1, 3], [36, 0.42, 2], [92, 0.15, 1]];

function kachel(anzahl, voll, glieder, saat) {
  const r = zufall(saat), reihen = glieder * 2 + 1, pos = new Float32Array(anzahl * reihen * 3), halm = new Float32Array(anzahl * reihen * 4), idx = [];
  for (let i = 0; i < anzahl; i++) {
    const x = r() * K, z = r() * K, a = (i + 0.5) / voll, b = r(), o = i * reihen; // a: Rang des Halms. Halme mit kleinem Rang bleiben auch weit weg stehen
    for (let j = 0; j < reihen; j++) { const spitze = j === reihen - 1, y = spitze ? 1 : (j >> 1) / glieder; pos.set([spitze ? 0 : j & 1 ? 0.5 : -0.5, y, b], (o + j) * 3); halm.set([x, z, a, b], (o + j) * 4); }
    for (let j = 0; j < glieder; j++) { const q = o + j * 2; if (j === glieder - 1) idx.push(q, q + 1, q + 2); else idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  }
  return { pos, halm, idx };
}
const KOPF = (n) => `
attribute vec4 halm; attribute vec2 zelle; varying vec3 vOrtG; varying vec2 vHalm; uniform vec4 uGras, uGras2; uniform sampler2D uMaske; uniform vec3 uBluete[3]; uniform vec3 uWiese;
vec2 bieg(vec3 p, float h, out float druck) { vec2 b = vec2(0.0); druck = 0.0; for (int i = 0; i < ${FIGUREN}; i++) { vec2 w = p.xz - hFigur[i].xz; float d = length(w), r = hFigur[i].w, n = (1.0 - smoothstep(r * 0.4, r * 1.9, d)) * step(abs(p.y - hFigur[i].y), 1.0); b += w / max(d, 0.06) * n; druck = max(druck, n); } vec4 s = spurBei(p); b += (s.rg - 0.5) * 2.6 * s.b * s.a; druck = max(druck, s.b * s.a * 0.75); return b; }
float gHoeheG(ivec2 i) { ivec2 m = textureSize(hGelaende, 0) - 1; return texelFetch(hGelaende, clamp(i, ivec2(0), m), 0).r; }
#define GRAS_N ${n}
`;
const RECHNE = `
  vec3 gP, gN, gF; float gY = position.y; {
    #ifdef FEST
      vec2 w = halm.xy; float gr = 1.0, y0 = zelle.y, dichte = 1.0; vec3 nB = vec3(0.0, 1.0, 0.0); float r1 = halm.z, r2 = halm.w;
    #else
      vec2 w = zelle + halm.xy; vec2 u = (w - hBereich.xy) * hBereich.zw; float r1 = halm.z, r2 = halm.w;
      vec2 t = u * vec2(textureSize(hGelaende, 0) - 1); ivec2 i = ivec2(floor(t)); vec2 f = t - vec2(i); float h00 = gHoeheG(i), h11 = gHoeheG(i + 1), h10 = gHoeheG(i + ivec2(1, 0)), h01 = gHoeheG(i + ivec2(0, 1));
      float y0 = f.x > f.y ? h00 + f.x * (h10 - h00) + f.y * (h11 - h10) : h00 + f.y * (h01 - h00) + f.x * (h11 - h01); vec3 nB = normalize(vec3(h00 - h10 + h01 - h11, 2.0 / max(0.001, hBereich.z * float(textureSize(hGelaende, 0).x - 1)), h00 - h01 + h10 - h11));
      float maske = textureLod(uMaske, u, 0.0).r, bueschel = texture(hRauschA, vec3(w.x * 0.11, 0.4, w.y * 0.11)).r, fein = texture(hRauschA, vec3(w.x * 0.45, 0.8, w.y * 0.45)).r;
      float dichte = smoothstep(0.3, 0.75, maske + (r2 - 0.5) * 0.3) * mix(1.0, smoothstep(uGras.w, uGras.w + 0.12, bueschel * 0.8 + fein * 0.2), step(0.001, uGras.w)); float gr = (0.55 + 0.75 * bueschel + 0.35 * fein) * mix(0.55, 1.0, smoothstep(0.35, 0.95, maske));
    #endif
    vec3 fuss = vec3(w.x, y0 - 0.02, w.y); float weit = distance(fuss, cameraPosition);
    float rang = mix(1.0, uGras2.x, smoothstep(7.0, 15.0, weit)); rang = mix(rang, uGras2.y, smoothstep(18.0, 36.0, weit)); rang *= smoothstep(uGras2.w, uGras2.w * 0.72, weit); // so viele Halme stehen hier noch
    float da = smoothstep(0.0, 0.12 * rang + 0.01, rang * dichte - r1) * step(0.02, dichte) * (1.0 - 0.92 * smoothstep(0.35, 0.85, tauSchnee(fuss, vec3(0.0, 1.0, 0.0)) + (r2 - 0.5) * 0.25)); float breit = uGras.y * (0.7 + 0.6 * r2) * mix(1.0, 1.0 / sqrt(max(rang, 0.05)), 0.85);
    float h = uGras.x * gr * (0.6 + 0.8 * fract(r2 * 7.31)) * da, wi = r2 * 6.2832 * 5.0; for (int i = 0; i < 2; i++) { vec3 zf = hFigur[i].xyz - cameraPosition; float wf = length(zf); if (wf > 30.0 || hFigur[i].y < -900.0) continue; zf /= wf; vec3 zu = fuss + vec3(0.0, 0.15, 0.0) - cameraPosition; float tf = dot(zu, zf); if (tf > 0.0 && tf < wf - 0.25) h *= mix(0.3, 1.0, smoothstep(0.35, 1.1, length(zu - zf * tf))); } vec2 blickQ = normalize(vec2(-(cameraPosition.z - w.y), cameraPosition.x - w.x) + 1e-4), seite = normalize(mix(vec2(cos(wi), sin(wi)), blickQ * (dot(blickQ, vec2(cos(wi), sin(wi))) < 0.0 ? -1.0 : 1.0), 0.55));
    vec2 lehn = vec2(sin(wi), -cos(wi)) * (0.12 + 0.34 * fract(r2 * 3.7)) + windBei(w) * 0.42; float druck; vec2 bg = bieg(fuss, h, druck); lehn = lehn * (1.0 - druck * 0.7) + bg * 1.15; float ll = length(lehn); lehn *= min(1.0, 1.25 / max(ll, 0.001));
    float yy = gY * h, q = gY * gY; gP = fuss + vec3(lehn.x * h * q, yy * (1.0 - 0.32 * dot(lehn, lehn) * gY) * (1.0 - 0.35 * druck), lehn.y * h * q); gP.xz += seite * position.x * breit * (1.0 - 0.72 * q) * min(1.0, da * 3.0);
    vec3 nH = normalize(vec3(seite.y, 0.35, -seite.x) * (dot(vec2(seite.y, -seite.x), hSonne.xz) < 0.0 ? vec3(-1.0, 1.0, -1.0) : vec3(1.0))); gN = normalize(mix(nB, nH, 0.32) + vec3(seite.x, 0.0, seite.y) * position.x * 0.5);
    #ifdef FEST
      vec3 grund = color.rgb;
    #else
      vec3 grund = textureLod(hBodenbild, u, 1.0).rgb;
    #endif
    { float gruen = smoothstep(-0.02, 0.1, grund.g - max(grund.r, grund.b)); vec3 wi2 = uWiese * (0.5 + 1.2 * dot(grund, vec3(0.3, 0.6, 0.1))); grund = mix(mix(wi2, grund, 0.25), grund, gruen); } // auch am Wegrand wächst grünes Gras
    float tau = tauSchnee(fuss, vec3(0.0, 1.0, 0.0)); vec3 spitz = grund * vec3(1.2, 1.24, 0.98) + vec3(0.02, 0.04, 0.0); spitz = mix(spitz, spitz * vec3(1.22, 1.02, 0.6), smoothstep(0.72, 1.0, fract(r2 * 13.7)) * 0.7);
    gF = mix(grund * mix(0.86, 1.0, smoothstep(10.0, 40.0, weit)), spitz, smoothstep(0.0, 1.0, gY)); gF = mix(gF, vec3(0.92, 0.96, 1.0), tau * smoothstep(0.1, 0.8, gY)); gP.y -= tau * h * 0.55 * gY; vHalm = vec2(gY, r2); vOrtG = gP;
  }`;

function material(def, uniforms, name) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: false, roughness: 0.78, metalness: 0, side: THREE.DoubleSide }); Object.assign(m.defines, def);
  umbau(m, name, (sh) => {
    Object.assign(sh.uniforms, uniforms); let v = sh.vertexShader; v = setze(v, '#include <common>', '#include <common>\nvarying vec3 vGras;' + (def.FEST ? '\nattribute vec3 color;' : '') + KOPF(1));
    v = setze(v, '#include <beginnormal_vertex>', RECHNE + '\nvGras = gF; vec3 objectNormal = gN;'); v = setze(v, '#include <begin_vertex>', 'vec3 transformed = gP;'); v = setze(v, '#include <worldpos_vertex>', 'vec4 worldPosition = vec4(gP, 1.0);'); v = setze(v, '#include <project_vertex>', 'vec4 mvPosition = viewMatrix * vec4(gP, 1.0); gl_Position = projectionMatrix * mvPosition;'); sh.vertexShader = v;
    let f = sh.fragmentShader; f = setze(f, '#include <common>', '#include <common>\n#define HOCH_ORT vOrtG\nvarying vec3 vGras, vOrtG; varying vec2 vHalm;'); f = setze(f, '#include <color_fragment>', 'diffuseColor.rgb = vGras;'); f = setze(f, '#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    f = setze(f, '#include <opaque_fragment>', `{ vec3 l = directionalLights[0].direction; float durch = pow(saturate(dot(-l, geometryViewDir) * 0.5 + 0.5), 3.0) * vHalm.x; outgoingLight += material.diffuseColor * vec3(1.0, 1.1, 0.6) * hSonnenfarbe * RECIPROCAL_PI * durch * gSchatten * 1.1; outgoingLight *= mix(0.94, 1.12, smoothstep(0.0, 0.7, vHalm.x)); outgoingLight = pflanzenfarbe(outgoingLight, diffuseColor.rgb); }\n#include <opaque_fragment>`); sh.fragmentShader = f;
  });
  return m;
}
export function baueGras(gelaende, S, maske, { ultra = false } = {}) {
  const gr = S.gras, n0 = Math.round(gr.dichte * K * K * (ultra ? 1.5 : 1)), weit = ultra ? 120 : STUFEN[2][0], gruppe = new THREE.Group(); gruppe.name = 'gras'; gruppe.matrixAutoUpdate = false;
  const uniforms = { uGras: { value: new THREE.Vector4(gr.hoehe, gr.breite, 0, gr.flecken || 0) }, uGras2: { value: new THREE.Vector4(STUFEN[1][1], STUFEN[2][1], 0, weit) }, uMaske: { value: maske }, uWiese: { value: new THREE.Color(gr.farbe || (gelaende && gelaende.wiesenFarbe) || '#7fb84a') }, uBluete: { value: [0, 1, 2].map((i) => new THREE.Color((gr.blueten || [])[i] || '#ffffff')) } };
  const mat = material({}, uniforms, 'gras'), netze = STUFEN.map(([, anteil, glieder], s) => {
    const t = kachel(Math.round(n0 * anteil), n0, glieder, 91), g = new THREE.InstancedBufferGeometry(); // gleiche Saat: dieselben Halme, nur weniger
    g.setAttribute('position', new THREE.BufferAttribute(t.pos, 3)); g.setAttribute('halm', new THREE.BufferAttribute(t.halm, 4)); g.setIndex(t.idx); const z = new THREE.InstancedBufferAttribute(new Float32Array(2 * 700), 2); z.setUsage(THREE.DynamicDrawUsage); g.setAttribute('zelle', z); g.instanceCount = 0;
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.name = 'gras' + s; m.matrixAutoUpdate = false; gruppe.add(m); return m;
  });
  // Welche Kacheln haben überhaupt Gras, und wie hoch liegen sie?
  const zellen = [], G0 = gelaende || { x0: 0, x1: 0, z0: 0, z1: 0 }; for (let z = Math.floor(G0.z0 / K) * K; z < G0.z1; z += K) for (let x = Math.floor(G0.x0 / K) * K; x < G0.x1; x += K) {
    let da = false, y0 = 1e9, y1 = -1e9; const M = maske.image; for (let j = 0; j <= 8; j++) for (let i = 0; i <= 8; i++) { const px = x + i, pz = z + j, h = G0.hoehe(px, pz); if (h === -Infinity) continue; if (h < y0) y0 = h; if (h > y1) y1 = h; const u = Math.round((px - G0.x0) / (G0.x1 - G0.x0) * (M.width - 1)), v = Math.round((pz - G0.z0) / (G0.z1 - G0.z0) * (M.height - 1)); if (M.data[v * M.width + u] > 60) da = true; }
    if (da) zellen.push({ x, z, k: new THREE.Sphere(new THREE.Vector3(x + K / 2, (y0 + y1) / 2 + 0.2, z + K / 2), Math.hypot(K / 2, K / 2, (y1 - y0) / 2 + 0.4)) });
  }
  const PV = new THREE.Matrix4(), FR = new THREE.Frustum();
  return { mesh: gruppe, uniforms, material: mat,
    fuerKamera(kam, f = 1) {
      PV.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse); FR.setFromProjectionMatrix(PV); const zahl = [0, 0, 0], c = kam.position;
      for (const z of zellen) { const dx = Math.max(0, Math.abs(c.x - z.x - K / 2) - K / 2), dz = Math.max(0, Math.abs(c.z - z.z - K / 2) - K / 2), dy = Math.max(0, Math.abs(c.y - z.k.center.y) - z.k.radius + 5.6), d = Math.hypot(dx, dz, dy) * f; if (d > weit || !FR.intersectsSphere(z.k)) continue; const s = d < STUFEN[0][0] ? 0 : d < STUFEN[1][0] ? 1 : 2, a = netze[s].geometry.attributes.zelle, i = zahl[s]++; if (i >= a.count) { zahl[s]--; continue; } a.setXY(i, z.x, z.z); }
      netze.forEach((m, s) => { m.geometry.instanceCount = zahl[s]; m.visible = zahl[s] > 0; const a = m.geometry.attributes.zelle; a.clearUpdateRanges(); a.addUpdateRange(0, zahl[s] * 2); a.needsUpdate = true; });
    },
    // Gras auf Blöcken: flaechen [{ x, y, z, b, t | r, farbe }]
    aufBloecken(flaechen) {
      const pos = [], halm = [], zelle = [], farbe = [], idx = [], r = zufall(5), c = new THREE.Color(); let o = 0;
      for (const f of flaechen) { const fl = f.r ? Math.PI * f.r * f.r : f.b * f.t, um = f.r ? 6.283 * f.r : 2 * (f.b + f.t), innen = Math.round(fl * gr.dichte * 0.6), rand = Math.round(um * 22); c.set(f.farbe);
        for (let i = 0; i < innen + rand; i++) { let x, z; const am = i >= innen; if (f.r) { const w = r() * 6.283, q = am ? f.r + 0.04 : Math.sqrt(r()) * f.r; x = f.x + Math.sin(w) * q; z = f.z + Math.cos(w) * q; } else if (am) { const l = r() * um; if (l < 2 * f.b) { x = f.x + (l % f.b) - f.b / 2; z = f.z + (l < f.b ? 0.5 : -0.5) * (f.t + 0.08); } else { const e = l - 2 * f.b; z = f.z + (e % f.t) - f.t / 2; x = f.x + (e < f.t ? 0.5 : -0.5) * (f.b + 0.08); } } else { x = f.x + (r() - 0.5) * f.b; z = f.z + (r() - 0.5) * f.t; }
          const b = r(), a = r() * 0.95; for (let j = 0; j < 5; j++) { const s = j === 4; pos.push(s ? 0 : j & 1 ? 0.5 : -0.5, s ? 1 : (j >> 1) / 2, b); halm.push(x, z, a, b); zelle.push(am ? 1 : 0, f.y - (am ? 0.03 : 0)); farbe.push(c.r, c.g, c.b); } idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); o += 5; } }
      if (!o) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('halm', new THREE.Float32BufferAttribute(halm, 4)); g.setAttribute('zelle', new THREE.Float32BufferAttribute(zelle, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, material({ FEST: 1 }, uniforms, 'grasfest')); m.frustumCulled = false; m.receiveShadow = true; m.name = 'gras-bloecke'; gruppe.add(m);
    },
    entsorge() { mat.dispose(); } };
}
// Maske: 1 = hier wächst Gras. Aus der Wegkarte des Levels, ohne Flächen unter Blöcken und Bauten
export function baueMaske(gelaende, frei, raster = 0.5) {
  const g = gelaende, w = Math.round((g.x1 - g.x0) / raster) + 1, h = Math.round((g.z1 - g.z0) / raster) + 1, d = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = Math.min(g.x1 - 0.01, g.x0 + i * raster), z = Math.min(g.z1 - 0.01, g.z0 + j * raster); d[j * w + i] = frei(x, z) ? 255 : 0; }
  const e = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, n = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= w || y >= h) continue; const k = a || b ? 1 : 4; s += d[y * w + x] * k; n += k; } e[j * w + i] = s / n; }
  const t = new THREE.DataTexture(e, w, h, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

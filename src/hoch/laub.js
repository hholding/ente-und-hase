// Laub: Aus glatten Kugelkronen werden buschige Kronen (Idee aus laptop/src/game/laub.js). Der Maler merkt sich jede grüne
// Kugel, hier kommen Zweigbilder darauf. Ihre Normalen zeigen von der Kugelmitte weg, so bleibt das Licht weich und rund.
import * as THREE from 'three';
import { umbau, setze } from './gemeinsam.js';
import { zufall } from '../game/gelaende.js';

// Zweigbild: ein kleines Bündel Blätter, weiß (die Farbe kommt aus den Ecken). art: 'rund' | 'nadel'
function zweigbild(art) {
  const g = 256, c = document.createElement('canvas'); c.width = c.height = g; const x = c.getContext('2d'), r = zufall(art === 'nadel' ? 7 : 3); x.clearRect(0, 0, g, g);
  const blatt = (px, py, w, l, b, hell) => { x.save(); x.translate(px, py); x.rotate(w); const v = Math.round(hell * 255); x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(b, -l * 0.25, b * 0.9, -l * 0.75, 0, -l); x.bezierCurveTo(-b * 0.9, -l * 0.75, -b, -l * 0.25, 0, 0); x.fill(); x.strokeStyle = `rgba(${v * 0.72 | 0},${v * 0.72 | 0},${v * 0.72 | 0},0.8)`; x.lineWidth = art === 'nadel' ? 0 : 2.4; if (art !== 'nadel') { x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -l * 0.86); x.stroke(); } x.restore(); };
  if (art === 'nadel') { // Fächer aus runden, weichen Fingern: oben am Stamm schmal, unten hängen die Spitzen
    const finger = (w, l, b, dunkel) => { x.save(); x.translate(g / 2, g * 0.03); x.rotate(-w); const f = x.createLinearGradient(0, 0, 0, l); f.addColorStop(0, dunkel ? '#6a6a6a' : '#8c8c8c'); f.addColorStop(1, dunkel ? '#a8a8a8' : '#ffffff'); x.fillStyle = f; x.beginPath(); x.moveTo(-b * 0.35, 0); x.bezierCurveTo(-b * 0.9, l * 0.4, -b * 1.05, l * 0.84, -b * 0.42, l * 0.97); x.quadraticCurveTo(0, l * 1.04, b * 0.42, l * 0.97); x.bezierCurveTo(b * 1.05, l * 0.84, b * 0.9, l * 0.4, b * 0.35, 0); x.fill();
      x.lineCap = 'round'; for (let j = 0; j < 26; j++) { const t = 0.12 + j / 26 * 0.82, bb = b * (0.35 + 0.6 * Math.sin(Math.min(1, t * 1.15) * 2.2)); for (const s of [-1, 1]) { const v = (dunkel ? 90 : 150) + t * (dunkel ? 60 : 105) + (r() - 0.5) * 46; x.strokeStyle = `rgba(${v | 0},${v | 0},${v | 0},0.75)`; x.lineWidth = 3; x.beginPath(); x.moveTo(0, t * l - 8); x.lineTo(s * bb * 0.86, t * l + 9); x.stroke(); } } x.restore(); };
    for (const s of [-1, 1]) { finger(s * 0.78, g * 0.62, 21, true); finger(s * 0.5, g * 0.8, 23, true); finger(s * 0.17, g * 0.9, 24, true); } finger(0, g * 0.93, 25); for (const s of [-1, 1]) { finger(s * 0.33, g * 0.87, 24); finger(s * 0.64, g * 0.72, 22); } }
  else if (art === 'zacken') {
    const zweig = (x0, y0, w, l, n, nl) => { for (let j = 0; j < n; j++) { const t = j / n, px = x0 + Math.sin(w) * t * l, py = y0 - Math.cos(w) * t * l; for (const s of [-1, 1]) blatt(px, py, w + s * (0.8 - t * 0.35) + (r() - 0.5) * 0.2, nl * (1 - t * 0.45), 6.5, 0.66 + r() * 0.34); } };
    for (let i = 0; i < 9; i++) { const t = i / 9, y0 = g * 0.96 - t * g * 0.8; for (const s of [-1, 1]) zweig(g / 2, y0, s * (1.08 - t * 0.35), (1 - t * 0.82) * g * 0.46, Math.round(17 * (1 - t * 0.6)), 23); } zweig(g / 2, g * 0.98, 0, g * 0.84, 30, 24); }
  else for (let i = 0; i < 15; i++) { const w = i * 2.4, q = Math.sqrt(i / 15) * 74, px = g / 2 + Math.sin(w) * q, py = g / 2 + Math.cos(w) * q; blatt(px - Math.sin(w) * 16, py - Math.cos(w) * 16, Math.PI - w + (r() - 0.5) * 1.1, 58 + r() * 14, 23 + r() * 6, 0.7 + 0.3 * r()); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
let bilder = null;
const KOPF = 'attribute vec4 blatt; attribute vec3 mitte; varying vec2 vBlatt; varying float vLast; varying vec3 vOrtL, vMitte;\n'; // blatt: u, v, Zufall, Windstärke
export function laubMaterial(art = 'rund') {
  if (!bilder) bilder = {}; if (!bilder[art]) bilder[art] = zweigbild(art);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, alphaToCoverage: true });
  umbau(m, 'laub', (sh) => {
    sh.uniforms.uZweig = { value: bilder[art] }; sh.uniforms.uNadel = { value: art === 'nadel' ? 1 : 0 }; let v = KOPF + sh.vertexShader;
    v = setze(v, '#include <project_vertex>', `vBlatt = blatt.xy; vLast = floor(blatt.z * 0.5) * 0.5; // vLast: wie viel Schnee der Zweig trägt
      #ifdef USE_INSTANCING
        transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz; vec3 mW = (instanceMatrix * vec4(mitte, 1.0)).xyz; vec2 anker = instanceMatrix[3].xz; float fussL = instanceMatrix[3].y;
      #else
        vec3 mW = mitte; vec2 anker = floor(mitte.xz * 0.3) * 3.3; float fussL = mitte.y - 2.0;
      #endif
      { float hL = max(0.0, transformed.y - fussL); vec2 w = windBei(anker) * blatt.w * min(hL, 5.0); transformed.xz += w; transformed += vec3(0.6, 0.8, 0.5) * sin(hZeit * 4.3 + blatt.z * 40.0 + dot(transformed.xz, vec2(0.7, 0.9))) * 0.02 * hWind.z; }
      vOrtL = transformed; vMitte = mW; vec4 mvPosition = viewMatrix * vec4(transformed, 1.0); gl_Position = projectionMatrix * mvPosition;`);
    v = setze(v, '#include <worldpos_vertex>', 'vec4 worldPosition = vec4(transformed, 1.0);'); sh.vertexShader = v;
    let f = sh.fragmentShader; f = setze(f, '#include <common>', '#include <common>\n#define HOCH_ORT vOrtL\nuniform sampler2D uZweig; uniform float uNadel; varying vec2 vBlatt; varying float vLast; varying vec3 vOrtL, vMitte;');
    // Kronen vor der Kamera und zwischen Kamera und Figur werden durchsichtig: gespielt wird mit freier Sicht
    f = setze(f, '#include <color_fragment>', `#include <color_fragment>
      { vec4 z = texture2D(uZweig, vBlatt); diffuseColor.rgb *= 0.55 + 0.62 * z.r / max(z.a, 0.2); float a = z.a; vec2 g = fwidth(vBlatt) * 256.0; a *= 1.0 + max(g.x, g.y) * 0.22; a = clamp((a - 0.42) / max(fwidth(a), 0.02) + 0.5, 0.0, 1.0);
        a *= freieSicht(vOrtL, 1.9); if (a < 0.03) discard; diffuseColor.a = a;
        float ts = tauSchnee(vOrtL, normalize(vOrtL - vMitte)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.96, 1.0), ts * mix(1.0, smoothstep(0.2, 0.5, vBlatt.y + (z.r - 0.75) * 0.5), uNadel)); if (vLast > 0.1) { float w = textureLod(hRauschA, vOrtL * 0.7, 0.0).r; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.95, 1.0) * (0.95 + 0.06 * z.r), smoothstep(0.0, 0.2, vBlatt.y - 0.86 + vLast * 0.6 + (w - 0.5) * 0.5 + (z.r - 0.75) * 0.1)); } }`);
    f = setze(f, '#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    f = setze(f, '#include <opaque_fragment>', `{ vec3 l = directionalLights[0].direction; float durch = pow(saturate(dot(-l, geometryViewDir) * 0.55 + 0.45), 2.0) * saturate(0.75 - dot(normal, l)); outgoingLight += material.diffuseColor * vec3(1.15, 1.1, 0.45) * hSonnenfarbe * RECIPROCAL_PI * durch * gSchatten * 0.85; outgoingLight = pflanzenfarbe(outgoingLight, diffuseColor.rgb); }\n#include <opaque_fragment>`); sh.fragmentShader = f;
  });
  m.userData.bleibt = true; return m;
}
// Schatten der Blätter
export function laubTiefe(art = 'rund') {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  umbau(m, 'laubtiefe', (sh) => { sh.uniforms.uZweig = { value: bilder[art] }; sh.vertexShader = 'attribute vec4 blatt; varying vec2 vBlatt;\n' + setze(sh.vertexShader, '#include <project_vertex>', 'vBlatt = blatt.xy;\n#include <project_vertex>'); sh.fragmentShader = 'uniform sampler2D uZweig; varying vec2 vBlatt;\n' + setze(sh.fragmentShader, '#include <map_fragment>', 'if (texture2D(uZweig, vBlatt).a < 0.45) discard;'); });
  m.userData.bleibt = true; return m;
}
// kronen: [{ x, y, z, r (waagrecht), h (senkrecht), farbe (THREE.Color), art: 'kugel' | 'kegel' }] -> Geometrie mit Zweigen
export function zweige(kronen, { dicht = 1, gross = 1, saat = 7, wind = 0.012 } = {}) {
  const r = zufall(saat), alle = [], n = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Color(), hoch = new THREE.Vector3(0, 1, 0);
  const gruen = kronen.find((k) => k.art === 'kegel' && !k.schnee), winter = kronen.some((k) => k.schnee);
  for (const k of kronen) {
    const kegel = k.art === 'kegel', ausmass = Math.sqrt(k.r * Math.max(k.h, k.r * 0.5)), g0 = gross * (kegel ? 0.52 * Math.pow(k.r, 0.55) : 0.58 * Math.pow(ausmass, 0.62)), flaeche = kegel ? 3.3 * k.r * Math.hypot(k.r, k.h) : 12.57 * ausmass * k.r, zahl = Math.min(900, Math.round(flaeche / (g0 * g0) * 1.35 * dicht));
    for (let i = 0; i < zahl; i++) {
      let px, py, pz; const w = i * 2.39996 + r() * 0.6;
      if (kegel) { const q = Math.sqrt((i + 0.5) / zahl), hh = k.h * (1 - q); px = Math.sin(w) * k.r * q; pz = Math.cos(w) * k.r * q; py = hh - k.h / 2; n.set(Math.sin(w), 0.45, Math.cos(w)).normalize(); }
      else { const y = 1 - 1.86 * (i + 0.5) / zahl, q = Math.sqrt(1 - y * y); n.set(Math.sin(w) * q, y, Math.cos(w) * q); const s = 0.9 + r() * 0.12; px = n.x * k.r * s; py = n.y * k.h * s; pz = n.z * k.r * s; n.set(n.x / k.r, n.y / k.h, n.z / k.r).normalize(); }
      const x = k.x + px, y = k.y + py, z = k.z + pz; if (!kegel) { let innen = false; for (const o of kronen) if (o !== k && o.art !== 'kegel' && ((x - o.x) / o.r) ** 2 + ((y - o.y) / o.h) ** 2 + ((z - o.z) / o.r) ** 2 < 0.72) { innen = true; break; } if (innen) continue; }
      // Karte liegt schräg auf der Kugel, etwas gekippt
      const g = g0 * (0.75 + r() * 0.5); if (kegel) { t.set(Math.cos(w), 0, -Math.sin(w)); b.set(-Math.sin(w) * 0.8, 0.62, -Math.cos(w) * 0.8).normalize(); } else { t.copy(n).add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.15)).normalize(); b.copy(hoch).addScaledVector(t, -hoch.dot(t)); if (b.lengthSq() < 0.01) b.set(1, 0, 0); b.normalize(); const q = new THREE.Vector3().crossVectors(b, t), dr = r() * 6.283; b.multiplyScalar(Math.cos(dr)).addScaledVector(q, Math.sin(dr)); t.crossVectors(b, t).normalize(); }
      const oben = kegel ? py / k.h + 0.5 : py / k.h; c.copy(k.schnee && gruen ? gruen.farbe : k.farbe).multiplyScalar((kegel ? 0.86 : 0.94) + oben * 0.22 + (r() - 0.5) * 0.26); c.r *= 1 + r() * 0.26; if (k.schnee && !kegel && n.y > 0.35) c.set(0.92, 0.95, 1);
      alle.push({ x, y, z, tx: t.x * g, ty: t.y * g, tz: t.z * g, bx: b.x * g, by: b.y * g, bz: b.z * g, nx: n.x, ny: n.y, nz: n.z, r: c.r, g: c.g, b: c.b, z0: r() + (kegel && winter ? (k.schnee ? 4 : 2) : 0), k, s: r() });
    }
  }
  alle.sort((p, q) => p.s - q.s); // gemischt: von weitem reicht der vordere Teil der Liste
  const N = alle.length, pos = new Float32Array(N * 12), nor = new Float32Array(N * 12), col = new Float32Array(N * 12), bl = new Float32Array(N * 16), mi = new Float32Array(N * 12), idx = new Uint32Array(N * 6);
  alle.forEach((e, i) => { for (let j = 0; j < 4; j++) { const u = j & 1, v = j >> 1, o = i * 4 + j, a = (u - 0.5), q = (v - 0.5); pos.set([e.x + e.tx * a + e.bx * q, e.y + e.ty * a + e.by * q, e.z + e.tz * a + e.bz * q], o * 3); nor.set([e.nx + (e.tx * a + e.bx * q) * 0.35, e.ny + (e.ty * a + e.by * q) * 0.35, e.nz + (e.tz * a + e.bz * q) * 0.35], o * 3); col.set([e.r, e.g, e.b], o * 3); bl.set([u, v, e.z0, wind], o * 4); mi.set([e.k.x, e.k.y, e.k.z], o * 3); } idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('blatt', new THREE.BufferAttribute(bl, 4)); g.setAttribute('mitte', new THREE.BufferAttribute(mi, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.userData.zahl = N; return g;
}

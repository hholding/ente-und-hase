// Ferne: Silhouetten hinter dem Rand der Welt, je Eintrag aus stimmungen.js ein geschlossener Ring. Ohne Schatten,
// mit Sonnenseite, Muster und Luftperspektive: weiter hinten heller und blauer. Eine Reihe = ein Draw Call.
import * as THREE from 'three';
import { KOPF } from './gemeinsam.js';
import { zufall, rauschen } from '../game/gelaende.js';
import { schweisse } from './schweissen.js';

const PROFIL = {
  huegel: (w, r, s) => 0.45 + 0.4 * rauschen(w * 3.1 + s, s) + 0.18 * rauschen(w * 8 + s, 4.2),
  berge: (w, r, s) => { let h = 0, a = 0.62, f = 2.3; for (let i = 0; i < 5; i++) { h += a * (1 - Math.abs(rauschen(w * f + s * 3.7, i * 7.1 + s))); a *= 0.46; f *= 2.15; } return Math.pow(h * 0.92, 2.1); },
  wald: (w, r, s) => 0.62 + 0.24 * rauschen(w * 4 + s, s), hecke: (w, r, s) => 0.6 + 0.2 * rauschen(w * 5 + s, s), riff: (w, r, s) => { const h = 0.5 + 0.5 * rauschen(w * 6 + s, s) + 0.25 * rauschen(w * 17, s); return h * h * 0.9; },
  inseln: (w, r, s) => Math.max(-0.08, (rauschen(w * 2.4 + s, s) - 0.22) * 1.25 + 0.12 * rauschen(w * 9, s)), skyline: () => 0.05,
};
function ring(e) {
  const n = 256, zeilen = 10, pos = [], nor = [], hoehe = [], idx = [], S = e.saat || 1, P = PROFIL[e.art] || PROFIL.huegel, prof = []; const um = Math.PI * 2;
  for (let i = 0; i < n; i++) { const w = i / n * um, t = Math.min(1, i / (n * 0.12)), a = P(w, e.r, S), b = P(w + um, e.r, S); prof.push(a * t + b * (1 - t)); } // Anfang und Ende passen zusammen
  for (let j = 0; j <= zeilen; j++) for (let i = 0; i <= n; i++) { const k = i % n, w = k / n * um, t = j / zeilen, h = prof[k] * e.h, rund = e.art === 'berge' && !e.rund ? 1 : 0, form = rund ? t : Math.sin(t * Math.PI / 2), tief = e.r * (1 + t * (rund ? 0.22 : 0.3)) + (rund ? rauschen(w * 30, t * 5) * e.r * 0.03 : 0); pos.push(Math.sin(w) * tief, -14 + (h + 14) * form, Math.cos(w) * tief); hoehe.push(t); }
  for (let j = 0; j < zeilen; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('t', new THREE.Float32BufferAttribute(hoehe, 1)); g.setIndex(idx); g.computeVertexNormals(); void nor; return g;
}
// Bäume, Sträucher oder Türme auf dem Ring: viele Kugeln oder Kästen in einem Netz
function besatz(e) {
  const r = zufall((e.saat || 1) * 77), teile = [], P = PROFIL[e.art]; const S = e.saat || 1;
  const dazu = (g, x, y, z, sx, sy, sz, t0, dr = 0) => { g.scale(sx, sy, sz); if (dr) g.rotateY(dr); g.translate(x, y, z); const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, t = new Float32Array(p.count); for (let i = 0; i < p.count; i++) t[i] = t0 + (p.getY(i) - y + sy) / (2 * sy) * 0.4; q.setAttribute('t', new THREE.BufferAttribute(t, 1)); q.deleteAttribute('uv'); teile.push(q); };
  if (e.art === 'wald' || e.art === 'hecke') for (let i = 0; i < 1150; i++) { const w = r() * 6.2832, d = e.r * (1.0 + r() * 0.26), y = P(w, e.r, S) * e.h * Math.sin(Math.min(1, (d / e.r - 1) / 0.3 + 0.35) * 1.57), g = e.h * (0.07 + r() * r() * 0.11); dazu(new THREE.IcosahedronGeometry(1, 1), Math.sin(w) * d, y + g * 0.35, Math.cos(w) * d, g * 1.15, g * (0.85 + r() * 0.5), g * 1.15, 0.6); }
  if (e.art === 'huegel') for (let i = 0; i < 420; i++) { const gr = Math.floor(r() * r() * 34), w = zufall(gr * 31 + S)() * 6.2832 + (r() - 0.5) * 0.17, d = e.r * (1.05 + zufall(gr * 17 + S)() * 0.13 + r() * 0.035), y = P(w, e.r, S) * e.h * Math.sin((d / e.r - 1) / 0.3 * 1.57), g = e.h * (0.035 + r() * 0.045), spitz = gr % 3 === 0; dazu(spitz ? new THREE.ConeGeometry(1, 2, 7) : new THREE.IcosahedronGeometry(1, 1), Math.sin(w) * d, y + g * (spitz ? 1.1 : 0.55), Math.cos(w) * d, g * (spitz ? 0.75 : 1.1), g * (spitz ? 1.7 : 1), g * (spitz ? 0.75 : 1.1), 0.62); }
  if (e.art === 'skyline') for (let i = 0; i < 90; i++) { const w = i / 90 * 6.2832 + (r() - 0.5) * 0.05, d = e.r * (1 + r() * 0.25), b = e.h * (0.07 + r() * 0.08), h = e.h * (0.3 + r() * r() * 0.8), x = Math.sin(w) * d, z = Math.cos(w) * d; dazu(new THREE.BoxGeometry(2, 2, 2), x, h / 2 - 40, z, b, h / 2 + 40, b, 0.3, w); if (r() < 0.6) dazu(new THREE.BoxGeometry(2, 2, 2), x, h + e.h * 0.05, z, b * 0.62, e.h * 0.09, b * 0.62, 0.6, w); if (r() < 0.35) dazu(new THREE.ConeGeometry(1, 2, 8), x, h + e.h * 0.24, z, b * 0.3, e.h * 0.12, b * 0.3, 0.7); }
  if (!teile.length) return []; const stuecke = Array.from({ length: 8 }, () => []); for (const t of teile) { const p = t.attributes.position; stuecke[Math.floor((Math.atan2(p.getX(0), p.getZ(0)) / 6.2832 + 1) * 8) % 8].push(t); } return stuecke.filter((l) => l.length).map(verbinde); // nur gezeichnet, was die Kamera sieht
}
function verbinde(teile) {
  let n = 0; for (const t of teile) n += t.attributes.position.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), tt = new Float32Array(n); let o = 0; for (const t of teile) { pos.set(t.attributes.position.array, o * 3); nor.set(t.attributes.normal.array, o * 3); tt.set(t.attributes.t.array, o); o += t.attributes.position.count; t.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('t', new THREE.BufferAttribute(tt, 1)); schweisse(g); g.computeBoundingSphere(); return g;
}
// Vorland: vom Rand des Geländes bis zum ersten Ring, damit dazwischen kein Loch klafft
export function baueVorland(S, dunst, g, farbe) {
  const R = S.fern.length ? S.fern[0].r * 1.03 : 200, n = 192, pos = [], t = [], idx = [], stufen = [0, 0.05, 0.1, 0.17, 0.25, 0.35, 0.48, 0.64, 0.82, 1], wo = (w, q) => { const s = Math.sin(w), c = Math.cos(w), mx = (g.x0 + g.x1) / 2, mz = (g.z0 + g.z1) / 2, k = Math.min((g.x1 - g.x0) / 2 / Math.max(Math.abs(s), 1e-4), (g.z1 - g.z0) / 2 / Math.max(Math.abs(c), 1e-4)) - 0.6, x0 = mx + s * k, z0 = mz + c * k; let y0 = 0, nn = 0; for (let e = -4; e <= 4; e++) { const u = w + e * 0.035 * Math.min(1, q * 8), a = Math.sin(u), b = Math.cos(u), l = Math.min((g.x1 - g.x0) / 2 / Math.max(Math.abs(a), 1e-4), (g.z1 - g.z0) / 2 / Math.max(Math.abs(b), 1e-4)) - 0.6, h = g.hoehe(mx + a * l, mz + b * l); if (h !== -Infinity) { y0 += h; nn++; } } y0 = nn ? y0 / nn : 0; const x = x0 + (s * R - x0) * q, z = z0 + (c * R - z0) * q; return [x, y0 * Math.pow(1 - q, 1.5) - 3 * q - 0.04 + rauschen(x * 0.022 + 9, z * 0.022) * 5 * Math.min(1, q * 3) * (1 - q), z]; }; for (let j = 0; j < stufen.length; j++) for (let i = 0; i <= n; i++) {
    const w = (i % n) / n * Math.PI * 2, q = stufen[j], [x, y, z] = wo(w, q); pos.push(x, y, z); t.push(q); }
  for (let j = 0; j < stufen.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('t', new THREE.Float32BufferAttribute(t, 1)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { farbe: { value: new THREE.Color(farbe) }, dunst: { value: new THREE.Color(dunst) } }, vertexShader: `${KOPF} attribute float t; varying vec3 vN, vP; varying float vT; void main() { vN = normal; vP = position; vT = t; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `${KOPF} uniform vec3 farbe, dunst; varying vec3 vN, vP; varying float vT; void main() { vec3 n = normalize(vN); if (n.y < 0.0) n = -n; vec4 a = texture(hRauschA, vP * 0.02), b = texture(hRauschA, vP * 0.13); n = normalize(n + (b.gba - 0.5) * 0.4); float gr = step(farbe.r * 1.15, farbe.g); vec3 c = farbe * mix(vec3(0.94, 0.97, 1.04), mix(vec3(0.74, 0.86, 0.72), vec3(1.16, 1.08, 0.84), a.r), gr) * mix(1.0, 0.8 + 0.4 * b.r, 0.3 + 0.7 * gr); c *= mix(vec3(1.1, 1.2, 1.36), vec3(1.0), gr); c *= mix(vec3(dot(hSonnenfarbe, vec3(0.3, 0.5, 0.2))), hSonnenfarbe, gr) * max(0.0, dot(n, hSonne)) * 0.34 * wolkenschatten(vP) + dunst * 0.3; gl_FragColor = vec4(mix(c, dunst, clamp(0.04 + vT * 0.34, 0.0, 0.9)), 1.0); }` })); m.frustumCulled = false; m.name = 'vorland';
  if (S.hain) { // Baumgruppen und Hecken vor den Hügeln, jeder Baum aus drei weichen Kugeln oder drei Kegeln
    const r = zufall(91), teile = [], dazu = (g1, x, y, z, sx, sy, sz, q) => { g1.scale(sx, sy, sz); g1.translate(x, y, z); const k = g1.index ? g1.toNonIndexed() : g1; k.setAttribute('t', new THREE.BufferAttribute(new Float32Array(k.attributes.position.count).fill(q), 1)); k.deleteAttribute('uv'); teile.push(k); };
    for (let i = 0; i < S.hain.zahl; i++) { const w = r() * 6.2832, q = 0.2 + r() * 0.6, hecke = !S.hain.spitz && r() < 0.3, je = hecke ? 14 : 3 + Math.floor(r() * 6), dw = r() * 6.28; for (let j = 0; j < je; j++) { const [bx, by, bz] = wo(w, q), l = hecke ? (j - je / 2) * 1.5 : Math.sqrt(r()) * 9, a = hecke ? dw : r() * 6.28, gr = (hecke ? 0.95 : 1.2 + r() * 1.3) * (0.85 + q * 0.9), x = bx + Math.sin(a) * l, z = bz + Math.cos(a) * l;
      if (S.hain.spitz) for (let s = 0; s < 3; s++) { const m1 = 1 - s * 0.27; dazu(new THREE.ConeGeometry(1, 1, 9, 1, true), x, by + gr * (0.55 + s * 0.85), z, gr * 0.95 * m1, gr * 1.5, gr * 0.95 * m1, q); }
      else if (hecke) dazu(new THREE.IcosahedronGeometry(1, q < 0.4 ? 2 : 1), x, by + gr * 0.4, z, gr * 1.1, gr * (0.85 + r() * 0.3), gr * 1.1, q);
      else for (let s = 0; s < 3; s++) { const v = s * 2.1 + r() * 1.5, k = s ? 0.55 : 0; dazu(new THREE.IcosahedronGeometry(1, q < 0.4 ? 2 : 1), x + Math.sin(v) * gr * k, by + gr * (s ? 0.75 : 1.3), z + Math.cos(v) * gr * k, gr * (s ? 0.74 : 0.92), gr * (s ? 0.66 : 0.86), gr * (s ? 0.74 : 0.92), q); } } }
    const mat = m.material.clone(); mat.uniforms.farbe.value = new THREE.Color(S.hain.farbe); mat.fragmentShader = `${KOPF} uniform vec3 farbe, dunst; varying vec3 vN, vP; varying float vT; void main() { vec3 n = normalize(vN); vec4 a = texture(hRauschA, vP * 0.035), b = texture(hRauschA, vP * 0.42), k = texture(hRauschA, vP * 0.16); float oben = 0.5 + 0.5 * n.y; n = normalize(n + (b.gba - 0.5) * 1.1 + (k.gba - 0.5) * 0.7); vec3 c = farbe * mix(vec3(0.82, 0.92, 0.8), vec3(1.24, 1.14, 0.8), a.r) * (0.5 + 0.72 * oben) * (0.72 + 0.56 * b.r); ${S.hain.spitz ? 'c = mix(c, vec3(0.92, 0.96, 1.02), smoothstep(0.46, 0.6, b.r * 0.55 + k.r * 0.45 + 0.1 * (oben - 0.6)));' : ''} c = c * (hSonnenfarbe * max(0.0, dot(n, hSonne) * 0.8 + 0.2) * 0.52 * wolkenschatten(vP) + dunst * 0.42); gl_FragColor = vec4(mix(c, dunst, clamp(0.06 + vT * 0.4, 0.0, 0.9)), 1.0); }`;
    const h = new THREE.Mesh(verbinde(teile), mat); h.name = 'vorland'; h.frustumCulled = false; m.add(h);
  } return m;
}
const MUSTER = { huegel: 0, felder: 1, berge: 2, wald: 3, hecke: 3, riff: 4, inseln: 5, skyline: 6 };
export function baueFerne(S, dunst) {
  const gruppe = new THREE.Group(); gruppe.name = 'ferne'; const n = S.fern.length, D = new THREE.Color(dunst);
  S.fern.forEach((e, i) => {
    const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { farbe: { value: new THREE.Color(e.farbe) }, dunst: { value: D }, luft: { value: e.luft === undefined ? Math.min(0.62, 0.1 + i / Math.max(1, n) * 0.36 + e.r / 1900) : e.luft }, art: { value: MUSTER[e.muster || e.art] || 0 }, schnee: { value: e.schnee || 9 }, hoehe: { value: e.h } },
      vertexShader: `${KOPF} attribute float t; varying vec3 vN, vP; varying float vT; void main() { vN = normal; vP = position; vT = t; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
      fragmentShader: `${KOPF} uniform vec3 farbe, dunst; uniform float luft, schnee, hoehe; uniform int art; varying vec3 vN, vP; varying float vT;
        void main() { vec3 n = normalize(gl_FrontFacing ? vN : -vN), c = farbe; bool baum = vT > 0.6 && (art < 2); if (dot(n, vP) > 0.0) n = -n; vec4 a = texture(hRauschA, vP * 0.011), b = texture(hRauschA, vP * 0.05); c *= 0.8 + 0.4 * a.r;
          float w = atan(vP.x, vP.z);
          if (art == 1 && !baum) { vec4 q = texture(hRauschB, vec3(vP.x, 40.0, vP.z) * 0.0034 + (b.r - 0.5) * 0.004); float r = 0.5 + 0.5 * sin(dot(vP.xz, vec2(cos(q.b * 9.0), sin(q.b * 9.0))) * 1.3), rand = smoothstep(0.03, 0.09, q.g); vec3 fe = q.b < 0.3 ? vec3(0.93, 0.74, 0.2) : q.b < 0.5 ? c * vec3(1.2, 1.12, 0.7) : q.b < 0.72 ? c * vec3(0.78, 0.95, 0.66) : c; c = mix(farbe * vec3(0.4, 0.62, 0.38), mix(c, fe * (0.9 + 0.12 * r), 0.75), rand); }
          if (baum) { c = farbe * vec3(0.42, 0.66, 0.42) * (0.7 + 0.6 * b.r); n = normalize(n + (b.gba - 0.5) * 1.2); }
          if (art == 2) { n = normalize(n + (b.gba - 0.5) * 1.1); c *= 0.75 + 0.5 * b.r; float s = smoothstep(schnee - 0.12, schnee + 0.12, vP.y / hoehe + (b.r - 0.5) * 0.5 + n.y * 0.25); c = mix(c, vec3(0.93, 0.96, 1.0), s); }
          if (art == 3) { vec4 k = texture(hRauschA, vP * 0.21); n = normalize(n + (b.gba - 0.5) * 0.9 + (k.gba - 0.5) * 1.5); c *= (0.66 + 0.4 * b.r + 0.3 * k.r) * mix(vec3(0.82, 0.95, 0.9), vec3(1.2, 1.1, 0.8), a.g); }
          if (art == 4) { n = normalize(n + (b.gba - 0.5) * 1.4); c *= 0.7 + 0.6 * b.r; }
          if (art == 5) { n = normalize(n + (b.gba - 0.5) * 1.2); c = mix(vec3(0.62, 0.52, 0.42), c, smoothstep(0.12, 0.3, vP.y / hoehe + (b.r - 0.5) * 0.3)); }
          vec3 l = c * (hSonnenfarbe * max(0.0, dot(n, hSonne)) * 0.34 + dunst * 0.34);
          if (art == 6) { vec2 f = vec2(w * length(vP.xz) * 0.32, vP.y * 0.3), i = floor(f), q = fract(f) - 0.5; float z = fract(sin(dot(i, vec2(12.99, 78.23))) * 43758.5); float an = step(0.87, z) * smoothstep(0.32, 0.26, max(abs(q.x), abs(q.y))) * step(abs(n.y), 0.5); l += mix(vec3(1.0, 0.75, 0.36), mix(vec3(1.0, 0.36, 0.8), vec3(0.36, 0.95, 1.0), step(0.93, z)), step(0.88, z)) * an * 1.1; }
          float d = clamp(luft + (1.0 - luft) * smoothstep(0.5, -0.1, vT) * 0.5, 0.0, 0.96); vec3 r = normalize(vP - cameraPosition); float s = pow(max(0.0, dot(r, hSonne)), 6.0); gl_FragColor = vec4(mix(l, dunst + hSonnenfarbe * s * 0.05, d), 1.0); }` });
    if (e.art !== 'skyline') { const m = new THREE.Mesh(ring(e), mat); m.frustumCulled = false; m.renderOrder = -8 + (n - i) * -0.01; gruppe.add(m); } for (const g of besatz(e)) gruppe.add(new THREE.Mesh(g, mat));
  });
  return gruppe;
}

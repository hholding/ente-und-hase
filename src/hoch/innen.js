// Innenräume in "hoch": Um das Zimmer steht eine große Scheune mit Dachstuhl (sonst schaut die Kamera durch die Wände ins Leere),
// durch die runden Fenster fällt Sonne in Bahnen auf den Boden, Kamin, Kerzen und Fernseher leuchten warm.
// Nur Optik: nichts davon hat Kollision. Die Sonne selbst rechnet gemeinsam.js (hInnen, hFenster, hLampe).
import * as THREE from 'three';
import { G } from './gemeinsam.js';
import { Maler } from '../game/maler.js';
import { zufall } from '../game/gelaende.js';

const PI = Math.PI, H1 = '#8a5a38', H2 = '#6a432a', H3 = '#a87048';
export function baueInnen({ level, scene, material, richtung, schweisse }) {
  const d = (level.bauten || []).find((b) => b.art === 'zimmer'); if (!d) return null;
  const b = d.b || 16, t = d.t || 24, h = d.h || 8, B = b / 2 + 15, T = t / 2 + 15, W = h + 5, F = W + 11, r = zufall(91), m = new Maler();
  const wand = (br, ho, f, pos, rot, unten) => m.teil(new THREE.PlaneGeometry(br, ho), f, { pos, rot, unten, art: 'holz' });
  // Boden, vier Bretterwände, zwei Dachflächen: alle nur von innen zu sehen
  for (let i = 0; i < 24; i++) { const x = -B + (i + 0.5) * B / 12; wand(B / 12 - 0.03, T * 2, i % 3 ? H2 : '#744b30', [x, -0.62, 0], [-PI / 2, 0, 0]); } wand(B * 2, T * 2, '#2f1d12', [0, -0.64, 0], [-PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 30; i++) { const z = -T + (i + 0.5) * T / 15; wand(T / 15 - 0.05, W + 1, i % 2 ? H1 : '#80522f', [s * B, W / 2 - 0.5, z], [0, -s * PI / 2, 0], 0.55); }
    for (let i = 0; i < 23; i++) { const x = -B + (i + 0.5) * B * 2 / 23, ho = W + 1 + (F - W) * (1 - Math.abs(x) / B); wand(B * 2 / 23 - 0.05, ho, i % 2 ? H1 : '#80522f', [x, ho / 2 - 1, s * T], [0, s > 0 ? PI : 0, 0], 0.55); }
    const l = Math.hypot(B, F - W), a = Math.atan2(F - W, B); m.teil(new THREE.PlaneGeometry(l, T * 2), '#7a4e30', { pos: [s * B / 2, (F + W) / 2, 0], rot: [PI / 2, s * a, 0, 'YXZ'], art: 'holz' });
    for (let i = 1; i < 9; i++) { const q = i / 9; m.balken([s * B * q, F - (F - W) * q - 0.12, -T], [s * B * q, F - (F - W) * q - 0.12, T], 0.16, H3, 0.2); }
  }
  for (const s of [-1, 1]) { wand(T * 2, W + 1, '#4a2e1c', [s * (B + 0.06), W / 2 - 0.5, 0], [0, -s * PI / 2, 0]); wand(B * 2, W + 1, '#4a2e1c', [0, W / 2 - 0.5, s * (T + 0.06)], [0, s > 0 ? PI : 0, 0]); } // hinter den Fugen
  // Dachstuhl: Binder alle paar Meter, Firstbalken, Pfosten an den Wänden
  const n = Math.round(T * 2 / 7); for (let i = 0; i <= n; i++) {
    const z = -T + 0.3 + i * (T * 2 - 0.6) / n; m.balken([-B + 0.2, W, z], [B - 0.2, W, z], 0.55, H2, 0.42); m.balken([0, W, z], [0, F - 0.3, z], 0.4, H2, 0.4);
    for (const s of [-1, 1]) { m.balken([s * (B - 0.2), W, z], [0, F - 0.35, z], 0.42, H2, 0.42); m.balken([s * B * 0.48, W + 0.1, z], [s * 0.2, W + (F - W) * 0.62, z], 0.28, H3, 0.28); m.kasten(0.5, W + 0.6, 0.5, H2, [s * (B - 0.25), W / 2 - 0.3, z]); m.balken([s * (B - 0.4), W - 2.6, z], [s * (B - 3), W - 0.2, z], 0.3, H3, 0.3); }
  }
  m.kasten(0.5, 0.5, T * 2, H3, [0, F - 0.25, 0]);
  // Kisten, Fässer, Heu und Laternen zwischen Zimmer und Scheunenwand
  for (let i = 0; i < 46; i++) {
    const seite = i % 4, q = r() * 2 - 1, x = seite < 2 ? (seite ? 1 : -1) * (b / 2 + 9.5 + r() * 4) : q * (B - 2), z = seite < 2 ? q * (T - 2) : (seite === 2 ? 1 : -1) * (t / 2 + 9.5 + r() * 4), w = r() * 0.8, g = 1.1 + r() * 0.9, y = -0.62; m.ab(x, y, z, w, 1);
    if (i % 5 < 2) { m.rundkasten(g, g * 0.8, g, 0.05, H3, [0, g * 0.4, 0]); for (const s of [-1, 1]) m.kasten(g + 0.06, 0.12, 0.08, H2, [0, g * 0.4 + s * g * 0.3, g / 2]); if (r() < 0.5) m.rundkasten(g * 0.7, g * 0.6, g * 0.7, 0.05, H1, [0.1, g * 1.1, 0], [0, 0.4, 0]); }
    else if (i % 5 === 2) { m.rund(0.6, 0.6, 1.5, H1, [0, 0.75, 0]); m.rund(0.68, 0.68, 0.5, H1, [0, 0.75, 0]); for (const s of [-1, 1]) m.ring(0.64, 0.05, '#7d8794', [0, 0.75 + s * 0.42, 0], [PI / 2, 0, 0]); }
    else { m.art = 'stroh'; m.rundkasten(1.9, 1, 1.1, 0.14, '#dcb95c', [0, 0.5, 0]); if (r() < 0.6) m.rundkasten(1.7, 0.9, 1, 0.14, '#e6c66c', [0.2, 1.45, 0.05], [0, 0.3, 0]); m.art = undefined; }
  } m.ab();
  const laterne = (x, y, z) => { m.balken([x, y + 0.5, z], [x, W, z], 0.04, '#3f332c', 0.04, true); m.rund(0.26, 0.3, 0.08, '#4a3a30', [x, y - 0.32, z]); m.kegel(0.34, 0.24, '#4a3a30', [x, y + 0.42, z]); m.teil(new THREE.SphereGeometry(0.24, 14, 10), '#ffcf7a', { pos: [x, y, z], scale: [1, 1.15, 1], art: 'licht' }); };
  for (const s of [-1, 1]) for (const z of [-0.62, 0, 0.62]) laterne(s * (b / 2 + 7), h - 1 + (z ? 0 : 0.8), z * T);
  // Runde Scheunenfenster im Giebel und große Luken in den Seiten: helles Himmelslicht
  for (const s of [-1, 1]) { m.teil(new THREE.CircleGeometry(2.4, 30), '#fff3c8', { pos: [0, W + 3.6, s * (T - 0.06)], rot: [0, s > 0 ? PI : 0, 0], art: 'licht' }); m.ring(2.45, 0.3, H3, [0, W + 3.6, s * (T - 0.1)]); m.kasten(4.8, 0.16, 0.16, H3, [0, W + 3.6, s * (T - 0.14)]); m.kasten(0.16, 4.8, 0.16, H3, [0, W + 3.6, s * (T - 0.14)]); }
  // Im Zimmer: Wimpelketten hoch oben zwischen den Balken, Zierleisten
  const FARBEN = ['#e2574c', '#f4b83c', '#5fa8a0', '#f3ead6', '#7fae5a'];
  const kette = (a, e, zahl, durch) => { let vor = null; for (let i = 0; i <= zahl; i++) { const q = i / zahl, p = [a[0] + (e[0] - a[0]) * q, a[1] + (e[1] - a[1]) * q - Math.sin(q * PI) * durch, a[2] + (e[2] - a[2]) * q]; if (vor) m.balken(vor, p, 0.025, '#7a5a40', 0.025, true); vor = p; if (i && i < zahl) { const w = Math.atan2(e[0] - a[0], e[2] - a[2]) - PI / 2, f = new THREE.Shape([new THREE.Vector2(-0.24, 0), new THREE.Vector2(0.24, 0), new THREE.Vector2(0, -0.52)]); m.art = 'stoff'; m.platte(f, 0.02, FARBEN[i % 5], p, [0, w, 0]); m.art = undefined; } } };
  kette([-b / 2 + 0.4, h - 2.1, -t / 2 + 6], [b / 2 - 0.4, h - 2.1, -t / 2 + 6], 18, 1.0); kette([-b / 2 + 0.4, h - 2.1, t / 2 - 4], [b / 2 - 0.4, h - 2.1, t / 2 - 4], 18, 1.0);
  const netz = new THREE.Mesh(schweisse(m.geometrie()), material); netz.name = 'innenhuelle'; netz.receiveShadow = true; netz.castShadow = false; netz.matrixAutoUpdate = false; scene.add(netz);

  // Fenster, durch die die Sonne kommt, und die Lichtbahnen dazu
  const s = richtung, y = h * 0.83, fenster = []; for (const [seite, p] of d.fenster || []) { if (fenster.length === 4) break; if ((seite === 'w' && s.x < -0.2) || (seite === 'o' && s.x > 0.2)) fenster.push(new THREE.Vector4((seite === 'w' ? -1 : 1) * b / 2 + (d.x || 0), y, p + (d.z || 0), 1.5)); }
  for (const [x, z] of [[3.6, -0.5], [-3.6, t / 2 - 5.5], [3.2, -t / 2 + 4.5]]) { const q = (-b / 2 - x) / s.x; fenster.push(new THREE.Vector4(-b / 2, s.y * q, z + s.z * q, -1.7)); } // große Dachfenster (Radius negativ = eckig): sie treffen den Boden bei x, z
  while (fenster.length < 7) fenster.push(new THREE.Vector4(0, -99, 0, 0)); G.hFenster.value = fenster.slice(0, 7);
  const lampen = [], farben = [], lampe = (x, yy, z, weit, f, st) => { lampen.push(new THREE.Vector4(x, yy, z, weit)); farben.push(new THREE.Color(f).multiplyScalar(st)); };
  for (const o of level.bauten) { const w = (o.dreh || 0) * PI / 180, vor = (l) => [o.x + Math.sin(w) * l, o.z + Math.cos(w) * l]; if (o.art === 'kamin') { const [x, z] = vor(1.5); lampe(x, 0.7, z, 8, '#ff8a3a', 5); } else if (o.art === 'kronleuchter') lampe(o.x, (o.y || 0) + 1.6, o.z, 11, '#ffb45a', 6); else if (o.art === 'kammer') lampe(o.x + 1.2, 1.7, o.z - 1.6, 7, '#ffb860', 9); else if (o.art === 'fernseher') { const [x, z] = vor(1.8); lampe(x, 2.4, z, 6, '#b45cff', 2.4); } }
  while (lampen.length < 5) { lampen.push(new THREE.Vector4(0, -99, 0, 0.01)); farben.push(new THREE.Color(0)); } G.hLampe.value = lampen.slice(0, 5); G.hLampenfarbe.value = farben.slice(0, 5);
  const teile = []; for (const f of fenster) { if (!f.w) continue; const eck = f.w < 0, ab = eck ? 9 : 0, l = f.y / s.y + ab, g = new THREE.CylinderGeometry(eck ? 1.5 : 1.05, eck ? 2.1 : 1.5, l, 28, 1, true); g.translate(0, -l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), s)); g.translate(f.x + s.x * ab, f.y + s.y * ab, f.z + s.z * ab); teile.push(g); }
  if (teile.length) {
    const M = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vN, vP; varying float vL; void main() { vN = normal; vP = position; vL = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 vN, vP; varying float vL; uniform vec3 farbe; uniform float hZeit; uniform highp sampler3D hRauschA; void main() { vec3 v = normalize(cameraPosition - vP); float k = pow(abs(dot(normalize(vN), v)), 2.2), n = texture(hRauschA, vP * 0.09 + vec3(0.0, hZeit * 0.008, hZeit * 0.004)).r; gl_FragColor = vec4(farbe * k * (0.35 + n) * smoothstep(0.0, 0.25, vL) * (0.35 + 0.65 * vL), 1.0); }',
      uniforms: { farbe: { value: new THREE.Color('#ffd79a').multiplyScalar(0.12) }, hZeit: G.hZeit, hRauschA: G.hRauschA } });
    for (const g of teile) { const q = new THREE.Mesh(g, M); q.name = 'lichtbahn'; q.matrixAutoUpdate = false; q.renderOrder = 5; scene.add(q); }
  }
  return { hell: 0.19 };
}

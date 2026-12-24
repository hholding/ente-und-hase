// Bauten im Korallenriff (Welt 3): Felsbänke mit Überhang, warme Quelle, Wrack, Säulen, Walgerippe, Röhrenkorallen,
// dazu die Wasseroberfläche von unten und Lichtstrahlen.
import * as THREE from 'three';
import { ton } from '../maler.js';
import { kunst } from '../bau.js';
import { HOLZ, HOLZ_HELL, HOLZ_DUNKEL } from '../stile.js';

const PI = Math.PI, FELS = ['#6673b8', '#7a68b0', '#5784b8'], MOOS = '#6fbf6a', BUNT = ['#ff7f9e', '#ff9a4a', '#b07be0', '#ffc94e', '#f25f8a'], KNOCHEN = '#f3ead6', RUINE = '#8fb0a8';
const klumpen = (m, r, f, pos, sk, z) => m.teil(new THREE.IcosahedronGeometry(r * 1.03, r > 0.7 ? 2 : 1), f, { pos, scale: sk, rot: [z() * 3, z() * 6, z() * 3], unten: 0.7, art: 'stein' });
export function roehre(m, x, y, z, h, r, f) { { const q = Math.abs(x * 53.7 + z * 31.1); h += (q % 1) * 0.02; x += (q * 7 % 1) * 0.014; } /* keine zwei Ränder in einer Ebene */ m.teil(new THREE.CylinderGeometry(r, r * 0.72, h, 14), f, { pos: [x, y + h / 2, z], unten: 0.66 }); m.ring(r * 0.94, r * 0.2, ton(f, 1.18), [x, y + h, z], [PI / 2, 0, 0]); m.rund(r * 0.8, r * 0.8, 0.02, ton(f, 0.42), [x, y + h - 0.005, z]); }
function aeste(m, x, y, z, gr, f, zu) { const ast = (a, b, c, l, w, k, n) => { const e = [a + Math.sin(k) * Math.sin(w) * l, b + Math.cos(w) * l, c + Math.cos(k) * Math.sin(w) * l]; m.balken([a, b, c], e, (0.1 + n * 0.05) * gr, ton(f, 0.86 + (2 - n) * 0.1), 0.1, true); m.kugel((0.075 + n * 0.02) * gr, ton(f, 1.12), e); if (n > 0) for (const s of [-1, 1]) ast(...e, l * 0.75, w * 0.6 + 0.45, k + s * 1.2 + zu(), n - 1); }; for (let i = 0; i < 3; i++) ast(x, y, z, 0.5 * gr, 0.4, i * 2.1 + zu(), 2); }

export const RIFF = {
  // Felsbank mit Überhang: r breit, oben in h begehbar. Unten schmal, oben Moos und Korallen am Rand
  riffpilz(m, d, k) {
    const r = d.r || 3, h = d.h || 3, z = k.zuf, n = Math.round(r * 3.4), f = d.farbe ? [d.farbe] : FELS; if (kunst) m.teil(kunst.felsturm(r * 0.62, r * 0.78, h + 0.6), ton(f[0], 0.95), { pos: [0, h / 2 - 0.6, 0], unten: 0.6, art: 'stein' }); else m.rund(r * 0.5, r * 0.66, h + 0.6, ton(f[0], 0.8), [0, h / 2 - 0.6, 0], undefined, 0.6);
    for (let y = 0.2, j = 0; y < h - 1.1; y += 0.95, j++) for (let i = 0; i < 6; i++) { const w = i * 1.05 + j * 0.5, q = r * (0.42 + 0.14 * y / h); klumpen(m, r * 0.26 + 0.2, f[(i + j) % f.length], [Math.sin(w) * q, y, Math.cos(w) * q], [1.3, 0.75, 1.3], z); }
    for (const [y, q, s] of [[h - 0.95, 0.72, 0.8], [h - 0.45, 0.92, 1]]) for (let i = 0; i < n; i++) { const w = i / n * PI * 2 + y; klumpen(m, 0.55 + z() * 0.2, ton(f[i % f.length], 0.92 + z() * 0.16), [Math.sin(w) * (r - 0.35) * q, y, Math.cos(w) * (r - 0.35) * q], [1.3 * s, 0.62, 1.3 * s], z); }
    m.rund(r * 0.94, r * 0.8, 0.8, ton(f[0], 1.02), [0, h - 0.42, 0], undefined, 0.8); m.rund(r * 0.9, r * 0.96, 0.1, MOOS, [0, h - 0.02, 0]); for (let i = 0; i < n; i++) { const w = i / n * PI * 2 + 0.3; m.kugel(0.3 + z() * 0.25, ton(MOOS, 0.88 + z() * 0.2), [Math.sin(w) * r * 0.88, h - 0.14, Math.cos(w) * r * 0.88], [1.4, 0.4, 1.4]); }
    if (d.kahl !== true) for (let i = 0; i < Math.round(r * 2.4); i++) { const w = z() * 6.28, q = r * (0.82 + z() * 0.12), x = Math.sin(w) * q, zz = Math.cos(w) * q, fa = BUNT[Math.floor(z() * 5)]; if (z() < 0.5) aeste(m, x, h - 0.1, zz, 0.55 + z() * 0.35, fa, z); else for (let j = 0; j < 3; j++) roehre(m, x + (z() - 0.5) * 0.4, h - 0.1 + (i % 6) * 0.0036, zz + (z() - 0.5) * 0.4, 0.3 + z() * 0.45, 0.11 + z() * 0.06, fa); }
    k.saeule(0, 0, r * 0.95, h, h - 1.0); if (h > 1.4) k.saeule(0, 0, r * 0.58, h - 0.9, -1, { glatt: true });
  },
  // Gruppe Röhrenkorallen, groß genug zum Draufspringen: rohre [[x, z, Höhe, Radius], ...] (Oberkante begehbar)
  roehren(m, d, k) { (d.rohre || [[0, 0, 2, 0.9]]).forEach(([x, z, h, r], i) => { roehre(m, x, -0.3, z, h + 0.3, r, d.farbe || BUNT[(i * 2 + 2) % 5]); k.saeule(x, z, r, h, -1); }); },
  // Große Äste aus Koralle (nur Zier)
  korallenbaum(m, d, k) { aeste(m, 0, -0.1, 0, d.g || 3, d.farbe || BUNT[Math.floor(k.zuf() * 5)], k.zuf); k.saeule(0, 0, 0.35, 1.6, -0.4, { luftig: true, glatt: true }); },
  // Warme Quelle: Steinring, glühender Grund
  warmequelle(m, d, k) {
    const r = d.r || 2.4, z = k.zuf; for (let i = 0; i < 15; i++) { const w = i / 15 * PI * 2; klumpen(m, 0.55 + z() * 0.2, ['#8a6a7a', '#9a7466', '#7a6078'][i % 3], [Math.sin(w) * r, 0.1, Math.cos(w) * r], [1.1, 0.8, 1.1], z); }
    m.rund(r, r, 0.12, '#ffb347', [0, 0.02, 0]); m.rund(r * 0.7, r * 0.7, 0.13, '#ffd35e', [0, 0.03, 0]); m.rund(r * 0.35, r * 0.35, 0.14, '#fff2b0', [0, 0.04, 0]);
    const glut = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.1, r * 0.8, 4.5, 24, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { zeit: { value: 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float zeit; varying vec2 vU; void main() { float a = (1.0 - vU.y) * (1.0 - vU.y) * (0.3 + 0.12 * sin(vU.x * 25.0 + zeit * 2.0) * sin(vU.x * 11.0 - zeit)); gl_FragColor = vec4(vec3(1.0, 0.62, 0.2) * a, a); }' }));
    glut.position.set(k.x, k.y + 2.2, k.z); glut.name = 'glut'; k.scene.add(glut); k.jedesBild.push((zeit) => { glut.material.uniforms.zeit.value = zeit; });
  },
  // Tempelsäule, h hoch, kaputt: oben abgebrochen
  saeule(m, d, k) {
    const h = d.h || 4, f = d.farbe || RUINE; m.rundkasten(1.5, 0.5, 1.5, 0.08, f, [0, 0.15, 0], undefined, 0.8); for (let y = 0.4, i = 0; y < h - 0.6; y += 0.9, i++) m.rund(0.5, 0.53, Math.min(0.86, h - 0.5 - y), ton(f, 0.94 + (i % 2) * 0.1), [(k.zuf() - 0.5) * 0.06, y + 0.43, (k.zuf() - 0.5) * 0.06], undefined, 0.92);
    if (d.kaputt) m.brocken(0.5, ton(f, 0.9), [0.1, h - 0.5, 0], [1, 0.6, 1]); else m.rundkasten(1.4, 0.5, 1.4, 0.08, ton(f, 1.08), [0, h - 0.25, 0]); m.kugel(0.4, MOOS, [0.3, h - 0.05, 0.2], [1.3, 0.35, 1.1]); m.kugel(0.35, MOOS, [-0.5, 0.42, 0.4], [1.2, 0.4, 1.2]); k.saeule(0, 0, 0.62, h, -1);
  },
  // Runder Steinbogen aus Quadern: b breit (Durchgang), h hoch, oben begehbar
  ruinenbogen(m, d, k) {
    const b = d.b || 4, h = d.h || 4, n = 11, r = b / 2 + 0.45; for (let i = 0; i < n; i++) { const w = i / (n - 1) * PI; m.rundkasten(0.9, r * PI / n * 1.08, 1.5, 0.08, ton(RUINE, 0.88 + k.zuf() * 0.2), [Math.cos(w) * r, h - r - 0.45 + Math.sin(w) * r, 0], [0, 0, w]); }
    for (const s of [-1, 1]) { const u = h - r - 0.45; for (let y = 0; y < u; y += 0.8) m.rundkasten(1.0, 0.78, 1.51, 0.08, ton(RUINE, 0.88 + k.zuf() * 0.2), [s * r, y + 0.3, 0]); k.box(s * r, 0, 1, 1.5, h - 0.8, -1); m.kugel(0.6, MOOS, [s * r * 0.8, h - 0.6, 0.3], [1.2, 0.4, 1]); }
    k.box(0, 0, b * 0.75, 1.5, h, h - 0.9); m.kugel(0.7, MOOS, [0.3, h + 0.02, 0], [1.5, 0.25, 0.9]);
  },
  // Dach aus Steinbalken (b x t): man sieht hindurch, kommt aber nicht durch
  balkendach(m, d, k) { const b = d.b || 7, t = d.t || 6, h = d.h || 5, n = Math.round(b / 1.1); for (let i = 0; i <= n; i++) m.rundkasten(0.42, 0.4, t + 0.6, 0.06, ton(RUINE, 0.9 + k.zuf() * 0.2), [-b / 2 + i * b / n, h + 0.2, 0]); for (const s of [-1, 1]) m.rundkasten(b + 0.8, 0.45, 0.5, 0.06, RUINE, [0, h + 0.5, s * t / 2]); k.box(0, 0, b, t, h + 0.4, h, { luftig: true }); },
  // Walgerippe: l lang entlang z, Schädel bei -z (dicht), offen bei +z. Rippen sieht man durch, hindurch kommt man nicht
  walgerippe(m, d, k) {
    const l = d.l || 20, r = d.r || 3, n = Math.round(l / 1.5); for (let i = 0; i <= n; i++) { const q = i / n, z = l / 2 - q * l, rr = r * (0.82 + 0.3 * Math.sin(q * PI * 0.8)); for (const s of [-1, 1]) { let alt = null; for (let j = 0; j <= 7; j++) { const w = PI / 2 - j / 7 * 1.95, p = [s * Math.cos(w) * rr, rr * 0.35 + Math.sin(w) * rr * 1.12, z]; if (alt) m.balken(alt, p, 0.34 - j * 0.022, KNOCHEN, 0.3, true); alt = p; } } m.rundkasten(0.7, 0.55, 1.1, 0.16, ton(KNOCHEN, 0.94), [0, rr * 1.5, z]); m.kegel(0.2, 0.7, KNOCHEN, [0, rr * 1.5 + 0.5, z]); }
    m.balken([0, r * 1.3, l / 2 + 0.6], [0, r * 1.62, -l / 2], 0.4, KNOCHEN, 0.4, true); m.kugel(r * 1.15, KNOCHEN, [0, r * 0.95, -l / 2 - r * 1.0], [1.1, 0.95, 1.2], 0.8); m.kugel(r * 0.7, KNOCHEN, [0, r * 0.5, -l / 2 - r * 2.2], [1.1, 0.7, 1.5], 0.8); for (const s of [-1, 1]) m.kugel(r * 0.28, '#4a5a80', [s * r * 1.02, r * 1.15, -l / 2 - r * 1.5], [0.5, 1, 1]);
    for (const s of [-1, 1]) k.box(s * (r + 0.15), 0, 0.5, l, r * 1.6, -1, { luftig: true, glatt: true }); k.box(0, 0, r * 2 + 0.6, l, r * 1.6 + 0.4, r * 1.35, { luftig: true, glatt: true }); k.box(0, -l / 2 - r * 1.3, r * 2.5, r * 2.8, r * 2, -1, { glatt: true });
  },
  // Gesunkenes Piratenschiff: l lang (entlang z), Bug bei -z. Deck in Höhe h begehbar, Loch in der Seite (+x), Mast mit Korb
  wrack(m, d, k) {
    const l = d.l || 16, b = d.b || 6.4, h = d.h || 3.6, reihen = 6, seg = 9, breit = (q) => b / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, q - 0.45) / 0.56, 2)), 0.6);
    for (const s of [-1, 1]) for (let j = 0; j < reihen; j++) { const v = (j + 0.5) / reihen; for (let i = 0; i < seg; i++) { if (s > 0 && i >= 2 && i <= 4 && j < 4) continue; const q0 = i / seg, q1 = (i + 1) / seg, w = 0.62 + 0.38 * Math.sin(v * PI / 2), y = v * (h + 0.6) - 0.2, a = [s * breit(q0) * w, y + q0 * q0 * 0.9 * v, l / 2 - q0 * l], c = [s * breit(q1) * w, y + q1 * q1 * 0.9 * v, l / 2 - q1 * l]; m.balken(a, c, (h + 0.6) / reihen * 0.94, ton(j % 2 ? '#8a5f3f' : '#7a5236', 0.9 + k.zuf() * 0.2), 0.22); } }
    for (let i = 0; i < reihen; i++) m.kasten(b * (0.62 + 0.38 * Math.sin((i + 0.5) / reihen * PI / 2)), (h + 0.6) / reihen * 0.94 + 0.01, 0.25, i % 2 ? '#8a5f3f' : '#7a5236', [0, (i + 0.5) / reihen * (h + 0.6) - 0.2, l / 2]);
    for (let i = 0; i < 24; i++) { const q = (i + 0.5) / 24, w = breit(q) * 1.94; if (w > 0.4) m.kasten(w, 0.16, l / 24 * 0.92, ton(HOLZ_HELL, 0.72 + (i % 3) * 0.06), [0, h - 0.08, l / 2 - q * l]); if (w > 0.4 && i % 3 === 0) for (const s of [-1, 1]) m.kasten(0.16, 0.8, 0.16, HOLZ_DUNKEL, [s * w / 2, h + 0.35 + q * q * 0.6, l / 2 - q * l]); }
    for (let i = 0; i < 8; i++) { const q = (i + 0.5) / 8, w = breit(q) * 1.94; k.box(0, l / 2 - q * l, w, l / 8 + 0.05, h, h - 0.35); for (const s of [-1, 1]) if (!(s > 0 && (i === 3 || i === 2))) k.box(s * (w / 2 - 0.1), l / 2 - q * l, 0.3, l / 8 + 0.05, h, -1, { glatt: true }); } k.box(0, l / 2, b, 0.4, h + 0.4, -1, { glatt: true }); k.box(0, -l / 2 + 0.6, 2, 1, h + 0.4, -1, { glatt: true });
    const mh = d.mast || 9; m.balken([0, 0, 0], [0.3, mh, -0.5], 0.5, HOLZ, 0.5, true); m.balken([-3, mh * 0.72, -0.4], [3.2, mh * 0.76, -0.4], 0.24, HOLZ_DUNKEL, 0.24, true); m.rund(1.25, 0.95, 0.8, HOLZ, [0.25, mh - 0.6, -0.45], undefined, 0.8); m.ring(1.25, 0.1, HOLZ_DUNKEL, [0.25, mh - 0.2, -0.45], [PI / 2, 0, 0]); k.saeule(0.1, -0.2, 0.35, mh - 1, -1, { luftig: true, glatt: true }); k.saeule(0.25, -0.45, 1.2, mh - 0.4, mh - 1); m.rund(1.0, 0.8, 0.2, HOLZ_HELL, [2.3, mh * 0.75 + 0.1, 0.2], undefined, 0.8); m.balken([2.3, mh * 0.75, 0.2], [0.1, mh * 0.55, -0.2], 0.14, HOLZ_DUNKEL); k.saeule(2.3, 0.2, 1.0, mh * 0.75 + 0.2, mh * 0.75 - 0.1, { luftig: true });
    m.teil(new THREE.PlaneGeometry(4.6, 3, 8, 4).applyMatrix4(new THREE.Matrix4()), '#d8c9a8', { pos: [-0.2, mh * 0.72 - 1.5, -0.3], rot: [0.1, 0, 0.04] }); m.teil(new THREE.PlaneGeometry(4.6, 3, 1, 1), '#c9b894', { pos: [-0.2, mh * 0.72 - 1.5, -0.31], rot: [0.1 + PI, 0, -0.04] });
    m.kasten(b * 0.9, 1.7, 3, HOLZ, [0, h + 0.8, l / 2 - 1.7], undefined, 0.8); m.kasten(b, 0.2, 3.4, HOLZ_HELL, [0, h + 1.72, l / 2 - 1.7]); k.box(0, l / 2 - 1.7, b, 3.4, h + 1.8, h); for (const s of [-1, 1]) m.rund(0.42, 0.42, 0.1, '#8fe6f0', [s * 1.4, h + 0.9, l / 2 - 3.2], [PI / 2, 0, 0]);
    for (let i = 0; i < 9; i++) { const q = k.zuf(), s = k.zuf() < 0.5 ? -1 : 1; m.kugel(0.35 + k.zuf() * 0.3, MOOS, [s * breit(q) * 0.96, h + 0.05, l / 2 - q * l], [1, 0.4, 1.3]); }
  },
  // Alte Kanone auf Lafette (Zier)
  altekanone(m, d, k) { m.rundkasten(1.5, 0.7, 2.2, 0.1, HOLZ, [0, 0.35, 0], undefined, 0.8); m.teil(new THREE.CylinderGeometry(0.44, 0.6, 2.9, 18), '#5b6478', { pos: [0, 1.2, 0.3], rot: [1.2, 0, 0], unten: 0.8 }); m.ring(0.46, 0.12, '#717b92', [0, 1.72, 1.65], [-0.37, 0, 0]); m.rund(0.34, 0.34, 0.04, '#20283c', [0, 1.74, 1.69], [1.2, 0, 0]); for (const s of [-1, 1]) for (const z of [-0.7, 0.7]) m.rund(0.34, 0.34, 0.2, HOLZ_DUNKEL, [s * 0.85, 0.3, z], [0, 0, PI / 2]); k.saeule(0, 0, 1.05, 1.5, -0.5, { luftig: true }); },
  // Wasseroberfläche von unten (y = Höhe) und schräge Lichtstrahlen
  oberflaeche(m, d, k) {
    const zeit = { value: 0 }, mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { zeit }, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float zeit; varying vec3 vP; void main() { vec2 p = vP.xz * 0.16; float a = sin(p.x * 3.1 + zeit * 0.7 + sin(p.y * 2.3 + zeit * 0.5) * 1.6), b = sin(p.y * 3.7 - zeit * 0.6 + sin(p.x * 1.9 - zeit * 0.4) * 1.7);
        float n = pow(1.0 - abs(a * b), 5.0); float r = 1.0 - smoothstep(30.0, 95.0, length(vP.xz)); gl_FragColor = vec4(mix(vec3(0.16, 0.6, 0.86), vec3(0.86, 0.99, 1.0), n), (0.25 + n * 0.7) * r);
        #include <colorspace_fragment>
      }` });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(220, 220).rotateX(PI / 2), mat); o.position.set(0, d.y || 20, 0); o.name = 'oberflaeche'; o.renderOrder = -8; o.frustumCulled = false; k.scene.add(o); k.jedesBild.push((t) => { zeit.value = t; });
    const n = d.strahlen || 14, pos = [], u = [], ph = []; for (let i = 0; i < n; i++) { const w = i / n * PI * 2 + k.zuf(), r = 8 + k.zuf() * 36, x = Math.sin(w) * r, z = Math.cos(w) * r, b = 1.4 + k.zuf() * 2.6, y1 = d.y || 20, y0 = -1, sx = 5, c = Math.cos(w * 3) * b, s = Math.sin(w * 3) * b, p = k.zuf() * 6.28; const Q = [[x - c, y1, z - s, 0, 1], [x + c, y1, z + s, 1, 1], [x + c * 1.7 + sx, y0, z + s * 1.7, 1, 0], [x - c * 1.7 + sx, y0, z - s * 1.7, 0, 0]]; for (const j of [0, 1, 2, 0, 2, 3]) { pos.push(Q[j][0], Q[j][1], Q[j][2]); u.push(Q[j][3], Q[j][4]); ph.push(p); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('ph', new THREE.Float32BufferAttribute(ph, 1));
    const st = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { zeit }, vertexShader: 'attribute float ph; varying vec2 vU; varying float vP, vD; void main() { vU = uv; vP = ph; vec4 v = modelViewMatrix * vec4(position, 1.0); vD = -v.z; gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform float zeit; varying vec2 vU; varying float vP, vD; void main() { float a = sin(vU.x * 3.1416) * smoothstep(0.0, 0.5, vU.y) * (0.13 + 0.08 * sin(zeit * 0.6 + vP)) * smoothstep(3.0, 9.0, vD); gl_FragColor = vec4(vec3(0.75, 0.97, 1.0) * a, a); }' })); st.name = 'strahlen'; st.renderOrder = 4; st.frustumCulled = false; k.scene.add(st);
  },
};
void HOLZ;

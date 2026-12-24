// Gemüse für den Riesengarten: Blätter mit welligem Rand und hellen Adern, daraus Kohlköpfe, Salat und große Einzelblätter.
// Ersetzt nur die Form. Was begehbar ist und wo man anstößt, bleibt wie in den Bauten festgelegt.
import * as THREE from 'three';

const PI = Math.PI, _a = [0, 0, 0], _b = [0, 0, 0], _c = [0, 0, 0];
// Wedel: Rippe mit schmalen Fiedern links und rechts (Palme, Farn). steil = Anfangswinkel, haengt = wie weit er sich neigt
export function wedel(m, x, y, z, w, l, { steil = 0.6, haengt = 1.5, paare = 12, fieder = 0.34, breit = 0.05, farbe = '#4fa84a', rippe = '#a9c86a', faellt = 0.45 } = {}) {
  const s = Math.sin(w), c = Math.cos(w), p = [], nor = [], bahn = []; let q = 0, h = 0; const n = paare + 2; for (let i = 0; i <= n; i++) { const a = steil - haengt * i / n; bahn.push([q, h, a]); q += Math.cos(a) * l / n; h += Math.sin(a) * l / n; }
  const P = (a, b, k) => [x + s * a + c * k, y + b, z + c * a - s * k], N = (a, b, k) => [s * a + c * k, b, c * a - s * k], drei = (A, B, C, nA) => { p.push(...A, ...B, ...C, ...A, ...C, ...B); for (let i = 0; i < 3; i++) nor.push(...nA); for (let i = 0; i < 3; i++) nor.push(-nA[0], -nA[1], -nA[2]); };
  for (let i = 2; i <= n; i++) { const [a, b, an] = bahn[i], t = i / n, L = fieder * Math.sin(Math.min(1, t * 0.9 + 0.12) * PI) ** 0.6 + 0.04, vor = 0.35 + t * 0.9; for (const v of i === n ? [0] : [-1, 1]) { const da = Math.cos(an), db = Math.sin(an), qa = L * Math.sin(vor), qk = v * L * Math.cos(vor), fall = L * faellt, B = breit * (1 - t * 0.35), e = v ? 1 : 1.6; const o = P(a, b, 0), m1 = P(a + da * qa * 0.5 * e + da * B, b + db * qa * 0.5 * e - fall * 0.25, qk * 0.55 + (v ? 0 : B)), m2 = P(a + da * qa * 0.5 * e - da * B, b + db * qa * 0.5 * e - fall * 0.25 - B * 0.3, qk * 0.55 - (v ? 0 : B)), sp = P(a + da * qa * e, b + db * qa * e - fall, qk); const n1 = N(-db * 0.8 + 0.1, da, v * 0.4); if (v < 0) { drei(o, m1, m2, n1); drei(m1, sp, m2, n1); } else { drei(o, m2, m1, n1); drei(m1, m2, sp, n1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); m.teil(g, farbe, { unten: 0.8, art: 'blatt' });
  for (let i = 0; i < n; i += 3) { const a = bahn[i], b = bahn[Math.min(n, i + 3)]; m.balken(P(a[0], a[1], 0), P(b[0], b[1], 0), 0.045 * (1 - i / n * 0.6), rippe, 0.045 * (1 - i / n * 0.6)); }
}
// Blüte aus spitzen Blättern: n Stück, r lang, nach oben offen (auf) in Richtung einer Neigung kipp um x
export function bluete(m, x, y, z, r, farbe, { n = 5, breit = 0.42, auf = 0.5, kipp = 0, dreh = 0, versatz = 0, fein = [4, 3], spitz = 0.75, falte = 0.25 } = {}) {
  const ck = Math.cos(kipp), sk = Math.sin(kipp), cd = Math.cos(dreh), sd = Math.sin(dreh); for (let i = 0; i < n; i++) { const w = (i + versatz) / n * PI * 2, s = Math.sin(w), c = Math.cos(w), ort = (u, v, o) => { const b = Math.pow(Math.sin(Math.min(1, u * 0.9 + 0.08) * PI), spitz) * r * breit, a = 0.12 * r + u * r * (1 - auf * 0.25), h = auf * r * (u * 1.1 - u * u * 0.55) + v * v * b * falte, X = s * a + c * v * b, Z = c * a - s * v * b, Y1 = h * ck - Z * sk, Z1 = h * sk + Z * ck; o[0] = x + X * cd + Z1 * sd; o[1] = y + Y1; o[2] = z + Z1 * cd - X * sd; }; m.teil(haut(ort, fein[0], fein[1], r * 0.02), farbe, { art: 'bluete' }); }
}
// Moospolster auf einer Kante: weiche Kissen obenauf, von denen es an der Seite herunterhängt. b, t = Maße des Blocks
export function polster(m, x, z, breit, tief, farbe, b, t, hub = 0) { // hub: je Farbe ein paar Millimeter, damit helle und dunkle Kissen nie in einer Ebene liegen
  const quer = Math.abs(Math.abs(x) - b / 2) < Math.abs(Math.abs(z) - t / 2), nx = quer ? Math.sign(x) : 0, nz = quer ? 0 : Math.sign(z); for (let i = 0; i < 4; i++) { const u = (i / 3 - 0.5) * breit * 1.1, r = 0.2 + ((i * 7) % 3) * 0.05, X = x + (quer ? 0 : u), Z = z + (quer ? u : 0), l = tief * (0.45 + ((i * 5) % 4) * 0.17); m.teil(new THREE.SphereGeometry(1, 10, 7), farbe, { pos: [X - nx * 0.08, hub, Z - nz * 0.08], scale: [r * 1.25, 0.07, r * 1.25], art: 'laub' }); m.teil(new THREE.SphereGeometry(1, 9, 7), farbe, { pos: [X + nx * (0.048 + hub), -l * 0.5 + 0.02, Z + nz * (0.048 + hub)], scale: [quer ? 0.09 : r * 0.8, l * 0.55 + 0.03, quer ? r * 0.8 : 0.09], unten: 0.72, art: 'laub' }); }
}
// Baumstamm mit Wurzelanläufen: unten laufen n Wurzeln sanft aus dem Stamm in den Boden
export function stamm(m, oben, unten, hoch, farbe, { n = 6, weit = 2.1, ab = -0.4, dreh = 0 } = {}) {
  const RU = 60, HU = 13, HO = HU + 4, g = new THREE.CylinderGeometry(1, 1, 1, RU, HO, true), p = g.attributes.position; for (let i = 0; i <= HO; i++) for (let j = 0; j <= RU; j++) { const k = i * (RU + 1) + j, t = Math.max(0, 1 - i / HU), tief = Math.max(0, i - HU) / 4, h = t * t * t * hoch + t * 0.0, w = j / RU * PI * 2, q = Math.max(0, 1 - h / 2.6), kamm = Math.pow(0.5 + 0.5 * Math.cos(w * n + dreh + Math.sin(w * 2 + dreh) * 0.5), 1.6 + tief * 14), r = unten + (oben - unten) * Math.pow(h / hoch, 0.7) + (weit - unten) * q * q * q * (0.12 + 0.88 * kamm * (1 - 0.72 * tief * tief)) + 0.035 * Math.sin(w * 9 + h * 1.3) + 0.03 * Math.sin(w * 4 - h * 0.8); const rt = r * (1 - 0.3 * tief); p.setXYZ(k, Math.sin(w) * rt, ab + h - tief * 2.6, Math.cos(w) * rt); } // die Wurzeln reichen in den Boden, auch an einer Kante
  g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i <= HO; i++) { const a = i * (RU + 1), b = a + RU, v = new THREE.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } m.teil(g, farbe, { unten: 0.62, art: 'holz' });
}
// Dünne Haut über ort(u, v): u vom Stiel (0) zur Spitze (1), v von -1 bis 1. Vorder- und Rückseite, Rand ist die Nahtstelle
function haut(ort, nu, nv, dick) {
  const n = (nu + 1) * (nv + 1), p = new Float32Array(n * 6), nor = new Float32Array(n * 6), idx = [], N = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv * 2 - 1, k = (i * (nv + 1) + j) * 3, e = 0.01; ort(u, v, _a); ort(Math.min(1, u + e), v, _b); ort(Math.max(0, u - e), v, _c); A.set(_b[0] - _c[0], _b[1] - _c[1], _b[2] - _c[2]); ort(u, v + e, _b); ort(u, v - e, _c); B.set(_b[0] - _c[0], _b[1] - _c[1], _b[2] - _c[2]); N.crossVectors(A, B).normalize();
    const d = dick * Math.min(1, (1 - Math.abs(v)) * 4) * Math.min(1, (1 - u) * 5); for (let s = 0; s < 3; s++) { const q = N.getComponent(s); p[k + s] = _a[s] + q * d; p[n * 3 + k + s] = _a[s] - q * d; nor[k + s] = q; nor[n * 3 + k + s] = -q; }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1; idx.push(a, c, b, b, c, d, n + a, n + b, n + c, n + b, n + d, n + c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
// Adern: Mittelrippe und Seitenadern als schmale, leicht erhabene Streifen auf der Seite "seite" (1 oder -1) oder auf beiden (0)
function adern(ort, dick, { paare = 4, breit = 0.05, seite = 0, bis = 0.94, stufen = 7 } = {}) {
  const p = [], nor = [], N = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), P = (u, v, s, l) => { const e = 0.01; ort(Math.min(1, u + e), v, _b); ort(Math.max(0, u - e), v, _c); A.set(_b[0] - _c[0], _b[1] - _c[1], _b[2] - _c[2]); ort(u, v + e, _b); ort(u, v - e, _c); B.set(_b[0] - _c[0], _b[1] - _c[1], _b[2] - _c[2]); N.crossVectors(A, B).normalize().multiplyScalar(s); ort(u, v, _a); return [_a[0] + N.x * l, _a[1] + N.y * l, _a[2] + N.z * l, N.x, N.y, N.z]; };
  const drei = (...e) => { for (const q of e) { p.push(q[0], q[1], q[2]); nor.push(q[3], q[4], q[5]); } };
  const streif = (weg, n, b) => { for (const s of seite ? [seite] : [1, -1]) { let alt = null; for (let i = 0; i <= n; i++) { const t = i / n, [u, v, qu, qv] = weg(t), w = b * (1 - t * 0.8), l = P(u - qu * w, v - qv * w, s, dick), m = P(u, v, s, dick + b * 0.34 * (1 - t * 0.7) * 0.5), r = P(u + qu * w, v + qv * w, s, dick); if (alt) for (const [x, y, X, Y] of [[alt[0], alt[1], l, m], [alt[1], alt[2], m, r]]) if (s > 0) { drei(x, X, y); drei(y, X, Y); } else { drei(x, y, X); drei(y, Y, X); } alt = [l, m, r]; } } };
  streif((t) => [t * bis, 0, 0, 1], stufen, breit); for (let i = 0; i < paare; i++) for (const s of [-1, 1]) { const u0 = 0.14 + i * 0.66 / paare; streif((t) => [Math.min(0.97, u0 + t * (0.2 + t * 0.12)), s * t * 0.84, -s * 0.5, 0.12], stufen > 5 ? 3 : 2, breit * 0.5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
const form = (u) => Math.pow(Math.sin(Math.min(1, u * 0.86 + 0.1) * PI), 0.62); // Breite des Blatts vom Stiel zur Spitze

// Kohlkopf: innen dicht gewickelt, außen offene Blätter. r = Radius, h = Höhe, flach = oben eben (zum Draufstehen)
export function kohl(m, { x = 0, y = 0, z = 0, r = 1, h = 1.4, flach = false, farbe = '#8fcb5e', hell = '#c6e88f', aussen = 7, innen = 5, saat = 0, fein = 1, offen = 0.32 } = {}) {
  const kern = new THREE.SphereGeometry(1, 22, 14), q = kern.attributes.position, n = kern.attributes.normal; if (flach) for (let i = 0; i < q.count; i++) { const X = q.getX(i), Y = q.getY(i), Z = q.getZ(i), s = Math.pow(Math.abs(X * X + Z * Z) ** 2 + Y ** 4, -0.25); q.setXYZ(i, X * s, Y * s, Z * s); n.setXYZ(i, (X * s) ** 3, (Y * s) ** 3, (Z * s) ** 3); } kern.normalizeNormals();
  m.teil(kern, hell, { pos: [x, y + h * 0.5, z], scale: [r * 0.9, h * 0.5, r * 0.9], unten: 0.7, art: 'blatt' });
  const ton = new THREE.Color(), f = (basis, t) => '#' + ton.set(basis).multiplyScalar(t).getHexString();
  const blatt = (w, R, H, auf, breite, wellig, ph) => { const s = Math.sin(w), c = Math.cos(w); return (u, v, o) => { const b = form(u) * breite, a = v * b, y0 = Math.sin(u * PI * 0.5), bauch = Math.sin(Math.min(1, u * 1.35 + 0.12) * PI * 0.5), kraus = Math.sin(v * 7.5 + ph) * v * v * u * wellig + Math.sin(u * 9 + ph * 2 + v * 3) * u * Math.abs(v) * wellig * 0.4, rr = R * (0.3 + 0.7 * bauch) + auf * R * u * u * u + kraus * R, X = Math.sin(a) * rr, Z = Math.cos(a) * rr - Math.abs(v) ** 3 * 0.05 * R; o[0] = x + s * Z + c * X; o[1] = y + H * y0 * (1 - 0.1 * v * v) + kraus * R * 0.5 - (auf > 0.2 ? u * u * u * auf * R * 0.35 : 0); o[2] = z + c * Z - s * X; }; };
  const lege = (ort, farbe1, nu, nv, d, ad) => { m.teil(haut(ort, nu, nv, d), farbe1, { unten: 0.72, art: 'blatt' }); m.teil(adern(ort, d, ad), '#e3f4bd', { unten: 0.86, art: 'blatt' }); };
  const N = (a) => Math.max(3, Math.round(a * fein)); // innen: liegen an und schließen sich oben
  for (let i = 0; i < innen; i++) { const w = i / innen * PI * 2 + saat; lege(blatt(w, r * (0.9 + i * 0.012), h * (flach ? 0.93 : 0.98), flach ? 0.02 : -0.3, 0.95, 0.045, i * 2.1), f(farbe, 1.12 + (i % 2) * 0.1), N(8), N(8), r * 0.012, { paare: 4, breit: 0.045, seite: -1 }); }
  for (let i = 0; i < aussen; i++) { const w = (i + 0.5) / aussen * PI * 2 + saat + (i % 2) * 0.12; lege(blatt(w, r * (0.98 + (i % 4) * 0.013), h * (flach ? 0.86 : 0.74) * (0.88 + (i % 3) * 0.08), offen + (i % 2) * 0.14, 0.78, 0.085, i * 1.7), f(farbe, 0.86 + (i % 3) * 0.08), N(9), N(9), r * 0.014, { paare: 4, breit: 0.05 }); }
  if (flach) for (let i = 0; i < 7; i++) { const w = i * 0.9 + saat; m.balken([x + Math.sin(w) * 0.1, y + h - 0.005, z + Math.cos(w) * 0.1], [x + Math.sin(w) * r * 0.72, y + h - 0.035, z + Math.cos(w) * r * 0.72], r * 0.03, '#e3f4bd', r * 0.05); }
}
// Salat: lockere, krause Blätter
export function salat(m, { r = 0.7 } = {}) { kohl(m, { r: r * 0.8, h: r * 0.95, farbe: '#7cc04a', hell: '#c9ea8c', aussen: 7, innen: 4, fein: 0.62, offen: 0.5 }); }
// Großes Blatt an einem Stängel: gewölbt, Spitze hängt. w = Richtung, l = Länge
export function grossblatt(m, x, y, z, w, l, farbe = '#6fb04a', fein = 1, { breit = 0.3, steig = 0.2, haengt = 0.3, ader = '#cfe89a', mulde = 0.42, paare = fein > 0.8 ? 4 : 2 } = {}) {
  const s = Math.sin(w), c = Math.cos(w), ph = x * 3 + y * 5 + w, ort = (u, v, o) => { const b = Math.pow(Math.sin(Math.min(1, u * 0.93 + 0.05) * PI), 0.8) * l * breit * (1 + 0.08 * Math.sin(u * 22)), k = Math.sin(v * 5 + u * 8 + ph) * v * v * 0.03 * l, q = u * l * (1 - steig * 0.35), X = v * b, Y = Math.sin(u * 2.5) * l * steig - u * u * l * haengt + v * v * b * mulde + k; o[0] = x + s * q + c * X; o[1] = y + Y; o[2] = z + c * q - s * X; }, nu = Math.max(5, Math.round(9 * fein)), nv = Math.max(4, Math.round(6 * fein));
  m.teil(haut(ort, nu, nv, l * 0.006), farbe, { unten: 0.84, art: 'blatt' }); m.teil(adern(ort, l * 0.006, { paare, breit: Math.max(0.04, 0.0165 / breit), seite: 1, stufen: fein > 0.8 ? 6 : 4 }), ader, { unten: 0.9, art: 'blatt' });
}

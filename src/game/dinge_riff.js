// Dinge im Korallenriff (Welt 3): Meeresschildkröte zum Mitfahren, Riesenmuschel, Schatztruhe, Fischschwarm.
import * as THREE from 'three';
import { addBox, addCylinder, beweglich, versetze } from '../engine/collision.js';
import { male, ton } from './maler.js';
import { HOLZ, HOLZ_DUNKEL } from './stile.js';
import { DINGE } from './dinge.js';

const PI = Math.PI;
Object.assign(DINGE, {
  // Tildas große Tante: Wer auf ihrem Panzer steht, fährt den Weg [[x, h, z], ...] mit. Hinter ihrem Panzer spürt man keine Strömung.
  // Sie wartet am Anfang, kehrt am Ende um, wenn niemand mehr draufsteht.
  schildkroete(d, k) {
    const st = k.stapel, W = d.weg, r = d.r || 1.75, P = [...W[0]];
    st.form('sk-panzer', () => male((m) => { m.teil(new THREE.SphereGeometry(1.8, 26, 10, 0, PI * 2, 0, PI * 0.36), '#8a5a34', { pos: [0, -1.28, 0], scale: [1, 0.72, 1.18], unten: 0.75 }); m.rund(1.72, 1.5, 0.34, '#c98f55', [0, -0.42, 0]); for (let i = 0; i < 6; i++) { const w = i / 6 * PI * 2; m.teil(new THREE.CylinderGeometry(0.42, 0.46, 0.06, 6), '#a9713f', { pos: [Math.sin(w) * 0.92, -0.07 - 0.12, Math.cos(w) * 1.05], rot: [Math.cos(w) * 0.32, 0, -Math.sin(w) * 0.32], flach: true }); } m.teil(new THREE.CylinderGeometry(0.5, 0.54, 0.06, 6), '#b67c47', { pos: [0, -0.01, 0], flach: true }); m.kugel(1.45, '#e9dca8', [0, -0.55, 0], [1, 0.3, 1.15]);
      m.balken([0, -0.45, 1.6], [0, -0.1, 2.3], 0.6, '#7cba6a', 0.6, true); m.kugel(0.58, '#86c574', [0, 0.02, 2.55], [0.95, 0.88, 1.1], 0.85); m.kugel(0.3, '#93d080', [0, -0.12, 3.02], [1.1, 0.75, 0.8]); for (const s of [-1, 1]) { m.kugel(0.13, '#241712', [s * 0.36, 0.14, 2.92], [0.7, 1.15, 0.8]); m.kugel(0.045, '#ffffff', [s * 0.38, 0.21, 3.02]); m.kugel(0.11, '#f59a8a', [s * 0.42, -0.1, 2.86], [0.8, 0.6, 0.5]); m.kugel(0.03, '#4c7a42', [s * 0.09, 0.0, 3.27]); } m.kegel(0.16, 0.6, '#7cba6a', [0, -0.5, -2.2], [-PI / 2, 0, 0]); }));
    st.form('sk-flosse', () => male((m) => { m.teil(new THREE.SphereGeometry(1, 14, 8), '#7cba6a', { pos: [0.95, 0, -0.25], rot: [0, 0.35, 0], scale: [1.15, 0.12, 0.44], unten: 0.8 }); for (let i = 0; i < 5; i++) m.kugel(0.12, '#5f9c52', [0.4 + i * 0.3, 0.08, -0.12 - i * 0.12], [1.3, 0.5, 1]); }));
    const n = st.bewege(st.neu('sk-panzer')), fl = [[1.2, 1], [-1.2, 1], [1.1, -1.3], [-1.1, -1.3]].map(([x, z]) => { const f = st.neu('sk-flosse', n); f.position.set(x, -0.45, z); const g = z < 0 ? 0.62 : 1; f.scale.set(g, g, g); f.rotation.y = x < 0 ? PI : 0; return f; });
    const s = beweglich(k.solids, addCylinder(k.solids, P[0], P[2], r, P[1], P[1] - 0.8)); s.windschatten = true; s.luftig = true;
    const L = []; let ganz = 0; for (let i = 0; i < W.length - 1; i++) { const l = Math.hypot(W[i + 1][0] - W[i][0], W[i + 1][1] - W[i][1], W[i + 1][2] - W[i][2]); L.push(l); ganz += l; }
    let ort = 0, v = 0, wi = Math.atan2(W[1][0] - W[0][0], W[1][2] - W[0][2]), warte = 0, leer = 0, tempo = 0; const max = d.tempo || 3.4;
    const lage = () => { let q = ort, i = 0; for (; i < L.length - 1 && q > L[i]; i++) q -= L[i]; const t = Math.min(1, q / L[i]); for (let j = 0; j < 3; j++) P[j] = W[i][j] + (W[i + 1][j] - W[i][j]) * t; return i; };
    st.setze(n, P[0], P[1], P[2], wi, true);
    return {
      x: P[0], y: P[1], z: P[2], d, solid: s, get ort() { return P; }, get amZiel() { return ort >= ganz; },
      step(dt) {
        const wer = k.figuren.find((g) => g.dabei && g.body.grounded && g.body.auf === s); if (wer) { leer = 0; warte += dt; } else { leer += dt; warte = 0; }
        const soll = wer ? (warte > 0.7 && ort < ganz ? 1 : 0) : (leer > 2.5 && ort > 0 ? -1 : 0); v += (soll * max - v) * Math.min(1, dt * 2.5); if (Math.abs(v) < 0.02) v = 0; ort = Math.max(0, Math.min(ganz, ort + v * dt)); if (ort === 0 || ort === ganz) { if (Math.sign(v) === (ort ? 1 : -1)) v = 0; }
        const i = lage(), r0 = v < -0.1 ? -1 : 1; let z = Math.atan2(W[i + 1][0] - W[i][0], W[i + 1][2] - W[i][2]) + (r0 < 0 ? PI : 0); let di = z - wi; di = Math.atan2(Math.sin(di), Math.cos(di)); wi += di * Math.min(1, dt * 2); tempo = Math.abs(v);
        if (tempo > 0.5 && k.zufall() < 0.1) k.partikel.puff('blase', P[0] - Math.sin(wi) * 2, P[1] - 0.4, P[2] - Math.cos(wi) * 2, { zahl: 1 });
        if (!wer && ort === 0 && d.ruf) for (const a of k.aktive) if (Math.hypot(a.spieler.body.x - P[0], a.spieler.body.z - P[2]) < 3.4 && Math.abs(a.spieler.body.y - P[1]) < 3) k.sage({ x: P[0], y: P[1], z: P[2] }, 1.7, 'Tante Schildkröte', d.ruf, 0.3);
        versetze(s, P[0], P[2], P[1]); st.setze(n, P[0], P[1], P[2], wi);
      },
      bild(zeit) { const q = zeit * (1.6 + tempo * 0.9), a = 0.22 + Math.min(0.4, tempo * 0.12); fl.forEach((f, i) => { const h = i % 2 ? -1 : 1; f.rotation.z = Math.sin(q - (i > 1 ? 1 : 0)) * a * 1; f.rotation.y = (h < 0 ? PI : 0) + Math.cos(q) * 0.2 * h; }); n.rotation.z = Math.sin(zeit * 1.1) * 0.02; },
    };
  },
  // Riesenmuschel: geht auf, solange "wenn" gilt. Das Ei darin erreicht man nur offen. Sie schließt erst, wenn niemand mehr darin steht.
  riesenmuschel(d, k) {
    const st = k.stapel, y = k.y(d), r = d.r || 1.9, w0 = (d.dreh || 0) * PI / 180;
    const schale = (oben) => (m) => { m.teil(new THREE.SphereGeometry(1, 26, 8, 0, PI * 2, 0, PI / 2), oben ? '#e79ac0' : '#c777a6', { scale: [r, r * 0.55 * (oben ? 1 : -0.4), r], unten: 1.15 }); for (let i = -4; i <= 4; i++) { const a = i * 0.34; let alt = null; for (let j = 0; j <= 5; j++) { const t = j / 5 * 1.5, p = [Math.sin(a) * Math.sin(t) * r * 1.03, (oben ? 1 : -0.4) * Math.cos(t) * r * 0.57, -r * 0.0 + Math.cos(a) * Math.sin(t) * r * 1.03]; if (alt) m.balken(alt, p, 0.2, '#f5c2da', 0.2, true); alt = p; } } m.rund(r * 0.96, r * 0.96, 0.06, '#fff0f6', [0, oben ? 0.02 : -0.02, 0]); for (let i = 0; i < 13; i++) { const a = (i - 6) * 0.24; m.kugel(0.24, '#ffd9e8', [Math.sin(a) * r, oben ? 0.06 : -0.06, Math.cos(a) * r], [1, 0.7, 1]); } };
    st.form('muschel-u' + r, () => male(schale(false))); st.form('muschel-o' + r, () => male(schale(true)));
    const u = st.neu('muschel-u' + r), o = st.neu('muschel-o' + r), dreh = new THREE.Object3D(); u.position.set(d.x, y + 0.42, d.z); u.rotation.y = w0; k.scene.add(dreh); dreh.position.set(d.x - Math.sin(w0) * r * 0.9, y + 0.46, d.z - Math.cos(w0) * r * 0.9); dreh.rotation.y = w0; dreh.add(o); o.position.set(0, 0, r * 0.9);
    addCylinder(k.solids, d.x, d.z, r * 0.96, y + 0.42, y - 0.3); const zu = beweglich(k.solids, addCylinder(k.solids, d.x, d.z, r * 1.02, y + 0.46 + r * 0.55, y)); zu.glatt = true; let auf = 0, war = false;
    return {
      x: d.x, y, z: d.z, d,
      step(dt) { const drinnen = k.figuren.some((g) => g.dabei && Math.hypot(g.body.x - d.x, g.body.z - d.z) < r + 0.5 && Math.abs(g.body.y - y) < 2.4), soll = k.wenn(d.wenn) || (auf > 0.5 && drinnen); if (soll !== war) { war = soll; k.klang('tor', d.x, d.z); if (soll) k.partikel.puff('blase', d.x, y + 1, d.z, { zahl: 10, faktor: 1.6 }); } auf = Math.max(0, Math.min(1, auf + (soll ? dt / 0.6 : -dt / 0.8))); zu.off = auf > 0.4; },
      bild(zeit) { const e = auf * auf * (3 - 2 * auf); dreh.rotation.order = 'YXZ'; dreh.rotation.x = -e * 1.25 - (1 - e) * (0.03 + Math.max(0, Math.sin(zeit * 1.3)) * 0.03); },
    };
  },
  // Schatztruhe: Der Deckel geht auf, wenn "wenn" gilt
  truhe(d, k) {
    const st = k.stapel, y = k.y(d), G = d.gr || 1.4; st.form('truhe-u', () => male((m) => { m.rundkasten(1.7, 0.86, 1.1, 0.08, HOLZ, [0, 0.43, 0], undefined, 0.75); for (const x of [-0.72, 0, 0.72]) m.kasten(0.16, 0.9, 1.16, '#e8b84a', [x, 0.44, 0]); for (let i = 0; i < 26; i++) m.rund(0.13, 0.13, 0.05, i % 3 ? '#ffd34e' : '#ffe58a', [Math.sin(i * 2.4) * 0.62, 0.84 + (i % 5) * 0.035, Math.cos(i * 1.9) * 0.36], [Math.sin(i) * 0.6, 0, Math.cos(i * 2) * 0.6]); m.kasten(1.72, 0.1, 1.14, HOLZ_DUNKEL, [0, 0.046, 0]); }));
    st.form('truhe-o', () => male((m) => { m.teil(new THREE.CylinderGeometry(0.55, 0.55, 1.7, 18, 1, false, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2 + PI / 2), ton(HOLZ, 1.08), { pos: [0, 0, 0.55], rot: [0, 0, 0] }); for (const x of [-0.72, 0, 0.72]) m.teil(new THREE.CylinderGeometry(0.58, 0.58, 0.17, 18, 1, false, 0, PI).rotateZ(PI / 2), '#e8b84a', { pos: [x, 0, 0.55] }); m.rundkasten(0.34, 0.36, 0.14, 0.05, '#ffcf3a', [0, -0.02, 1.13]); m.kugel(0.06, '#5a3a22', [0, -0.02, 1.2]); }));
    const w = (d.dreh || 0) * PI / 180, u = st.neu('truhe-u'), o = st.neu('truhe-o', u); u.position.set(d.x, y, d.z); u.rotation.y = w; u.scale.setScalar(G); o.position.set(0, 0.88, -0.55); const quer = Math.abs(Math.sin(w)) > 0.6; addBox(k.solids, d.x, d.z, (quer ? 1.1 : 1.7) * G, (quer ? 1.7 : 1.1) * G, y + 0.95 * G, y - 0.3); let auf = 0;
    return { x: d.x, y, z: d.z, d, step(dt) { const s = k.wenn(d.wenn); if (s && auf === 0) { k.klang('kiste', d.x, d.z); k.partikel.puff('gold', d.x, y + 1.4, d.z, { zahl: 14 }); } auf = Math.max(0, Math.min(1, auf + (s ? dt / 0.6 : -dt))); }, bild(zeit) { o.rotation.x = -auf * 1.9; if (auf >= 1 && Math.sin(zeit * 3 + d.x) > 0.995) k.partikel.puff('glitzer', d.x, y + 1.4, d.z, { zahl: 1 }); }, fertig() { if (k.wenn(d.wenn)) auf = 1; } };
  },
  // Fischschwarm: n Fische kreisen um (x, z) in Höhe y (über dem Boden)
  fische(d, k) {
    const st = k.stapel, f = d.farbe || '#ffd34e', name = st.form('fisch' + f, () => male((m) => { m.kugel(0.2, f, [0, 0, 0], [0.5, 0.85, 1.25], 0.86); m.teil(new THREE.ConeGeometry(0.16, 0.26, 4), ton(f, 0.86), { pos: [0, 0, -0.34], rot: [PI / 2, 0, 0], scale: [0.25, 1, 1] }); m.kasten(0.02, 0.16, 0.2, ton(f, 0.8), [0, 0.18, -0.02]); for (const s of [-1, 1]) { m.kugel(0.035, '#241712', [s * 0.085, 0.04, 0.16]); m.kasten(0.02, 0.24, 0.05, '#ffffff', [s * 0.1, 0, 0.02]); } }));
    const y = k.y({ x: d.x, z: d.z }) + (d.hoch || 3), n = Array.from({ length: d.n || 9 }, (_, i) => ({ n: st.neu(name), a: i * 2.4, r: 0.5 + (i * 0.37) % 1, h: ((i * 0.61) % 1 - 0.5) * 1.6 })), r = d.r || 4, v = (d.tempo || 0.35) * (d.links ? -1 : 1);
    return { x: d.x, y, z: d.z, d, bild(zeit) { for (const o of n) { const w = zeit * v + o.a * 0.22, q = r + Math.sin(o.a * 3) * 1.2 * o.r, x = d.x + Math.sin(w) * q, z = d.z + Math.cos(w) * q; o.n.position.set(x, y + o.h + Math.sin(zeit * 1.3 + o.a) * 0.2, z); o.n.rotation.y = w + (v > 0 ? PI / 2 : -PI / 2) + Math.sin(zeit * 9 + o.a) * 0.16; } } };
  },
});

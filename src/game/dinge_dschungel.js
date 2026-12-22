// Dinge im Mango-Dschungel (Welt 4): Lianenfalle, Papageien.
import * as THREE from 'three';
import { male, ton } from './maler.js';
import { DINGE } from './dinge.js';

const PI = Math.PI;
Object.assign(DINGE, {
  // Lianenfalle: Netz an drei gebogenen Stangen. Das Netz fällt, sobald "wenn" gilt. h: Höhe des Netzes über dem Boden
  lianenfalle(d, k) {
    const st = k.stapel, y = k.y(d), h = d.h || 2, m = k.welt.maler; let auf = false, t = 0;
    m.ab(d.x, y, d.z); for (let i = 0; i < 3; i++) { const w = i * 2.1 + 0.5; let p = [Math.sin(w) * 2.4, -0.3, Math.cos(w) * 2.4]; for (let j = 1; j <= 6; j++) { const q = j / 6 * PI / 2, n = [Math.sin(w) * 2.4 * Math.cos(q), Math.sin(q) * (h + 3), Math.cos(w) * 2.4 * Math.cos(q)]; m.balken(p, n, 0.26 - j * 0.015, j % 2 ? '#8a6242' : '#7b5538', 0.26 - j * 0.015, true); p = n; } } m.kugel(0.34, '#5a8a3c', [0, h + 2.95, 0]); for (let i = 0; i < 7; i++) m.teil(new THREE.SphereGeometry(0.5, 7, 4), i % 2 ? '#6fae4a' : '#4fa045', { pos: [Math.sin(i * 0.9) * 0.4, h + 3.05, Math.cos(i * 0.9) * 0.4], rot: [0.4, i * 0.9, 0, 'YXZ'], scale: [0.4, 0.1, 1.1] }); m.ab();
    st.form('liananetz', () => male((q) => { for (let i = 0; i < 8; i++) { const w = i / 8 * PI * 2; let p = [0, 1.75, 0]; for (let j = 1; j <= 6; j++) { const a = j / 6 * PI, n = [Math.sin(w + j * 0.12) * Math.sin(a) * 0.95, 0.75 + Math.cos(a) * 1.0, Math.cos(w + j * 0.12) * Math.sin(a) * 0.95]; q.balken(p, n, 0.07, i % 2 ? '#5a8a3c' : '#6f9a44', 0.07); p = n; } } for (const [yy, r] of [[1.25, 0.82], [0.75, 0.95], [0.25, 0.82]]) q.ring(r, 0.035, '#6f9a44', [0, yy, 0], [PI / 2, 0, 0]); q.rund(0.05, 0.05, 1.3, '#5a8a3c', [0, 2.35, 0]); }));
    const n = st.neu('liananetz'); n.position.set(d.x, y + h, d.z); n.rotation.order = 'YXZ';
    return {
      x: d.x, y, z: d.z, d,
      step(dt) { const s = k.wenn(d.wenn); if (s && !auf) { auf = true; t = 0; k.klang('kiste', d.x, d.z); k.partikel.puff('blatt', d.x, y + h + 0.6, d.z, { zahl: 14, faktor: 1.4 }); } if (auf) t += dt; },
      bild(zeit) { n.visible = t < 0.5; n.position.y = y + h - t * t * 9; n.rotation.z = Math.sin(zeit * 1.6) * 0.06; n.rotation.y = Math.sin(zeit * 0.7) * 0.3; },
      fertig() { if (k.wenn(d.wenn)) { auf = true; t = 1; } },
    };
  },
  // Papageien: n Vögel kreisen um (x, z), hoch über dem Boden
  voegel(d, k) {
    const st = k.stapel, F = d.farben || ['#e2402f', '#2f7fe0', '#ffb52e'];
    F.forEach((f, i) => { st.form('vogel' + f, () => male((m) => { m.kugel(0.26, f, [0, 0, 0], [0.8, 0.8, 1.5], 0.8); m.kugel(0.2, f, [0, 0.14, 0.38]); m.kegel(0.09, 0.2, '#3a332c', [0, 0.1, 0.6], [PI / 2 + 0.4, 0, 0]); for (const s of [-1, 1]) { m.kugel(0.075, '#fff4e0', [s * 0.14, 0.17, 0.46], [0.5, 1, 1]); m.kugel(0.04, '#241712', [s * 0.17, 0.18, 0.49]); } for (const s of [-0.08, 0, 0.08]) m.kasten(0.07, 0.03, 0.75, s ? '#2f7fe0' : f, [s, -0.02, -0.68]); })); st.form('schwinge' + f, () => male((m) => { m.teil(new THREE.SphereGeometry(0.4, 9, 5), f, { pos: [0.38, 0, 0], scale: [1, 0.09, 0.62] }); m.teil(new THREE.SphereGeometry(0.34, 9, 5), i === 1 ? '#ffb52e' : '#2f7fe0', { pos: [0.72, 0, -0.08], scale: [1, 0.09, 0.55] }); m.teil(new THREE.SphereGeometry(0.2, 7, 4), ton(f, 0.7), { pos: [1.02, 0, -0.14], scale: [1, 0.09, 0.5] }); })); });
    const y = k.y({ x: d.x, z: d.z }) + (d.hoch || 9), L = Array.from({ length: d.n || 5 }, (_, i) => { const f = F[i % F.length], n = st.neu('vogel' + f), a = st.neu('schwinge' + f, n), b = st.neu('schwinge' + f, n); a.position.set(0.12, 0.08, 0); b.position.set(-0.12, 0.08, 0); b.rotation.order = 'ZYX'; n.scale.setScalar(d.gr || 1.2); n.rotation.order = 'YXZ'; return { n, a, b, p: i * 2.4, h: (i * 0.61) % 1 * 3 }; }), r = d.r || 9, v = d.tempo || 0.4;
    return { x: d.x, y, z: d.z, d, bild(zeit) { for (const o of L) { const w = zeit * v + o.p * 0.35, q = r + Math.sin(o.p * 5) * 2.4, s = Math.sin(zeit * 9 + o.p) * 0.65 * (Math.sin(zeit * 0.9 + o.p) > -0.3 ? 1 : 0.15); o.n.position.set(d.x + Math.sin(w) * q, y + o.h + Math.sin(zeit * 0.8 + o.p) * 0.6, d.z + Math.cos(w) * q); o.n.rotation.y = w + PI / 2; o.n.rotation.z = -0.25; o.a.rotation.z = s; o.b.rotation.y = PI; o.b.rotation.z = -s; } } };
  },
});

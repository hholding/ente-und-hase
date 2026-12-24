// Welt 1: der Kikeriki-Kaiser. Kräht (Wellen am Boden, drüberspringen; ab Phase 2 auch hohe rosa Wellen: ducken),
// rennt quer durch die Arena (Pick-Sturm) und bleibt mit dem Schnabel stecken: jetzt auf den Kopf springen.
// Runde 1: nur der Pick-Sturm, zum Lernen. Runde 2: Er täuscht erst einen Lauf an (finte). Runde 3: Er rennt zweimal und steckt erst nach dem zweiten Mal fest.
import * as THREE from 'three';
import { male, ton } from '../maler.js';
import { bossBasis } from './basis.js';
import { kunst } from '../bau.js';

const PI = Math.PI, BLECH = '#d5dae2', GOLD = '#f0bd3c', ROT = '#d8453c';
const PHASEN = [
  { wellen: [], abstand: 1, tempo: 6, zielen: 1.5, sturm: 9, stecken: 6 },
  { wellen: ['t', 'h'], abstand: 1.0, tempo: 6.8, zielen: 1.1, sturm: 11.5, stecken: 3.6, finten: 1 },
  { wellen: ['t', 'h', 't'], abstand: 0.85, tempo: 7.6, zielen: 0.95, sturm: 13, stecken: 3.2, laeufe: 2 },
];

export function kikeriki(d, k) {
  const B = bossBasis(d, k, { name: 'Kikeriki-Kaiser', hoehe: 4.4, start: 'intro' }), st = k.stapel, R = d.radius || 12;
  st.form('kk-leib', () => male((m) => {
    m.kugel(1.25, BLECH, [0, 1.75, -0.1], [1, 0.96, 1.15], 0.7); m.kugel(1.0, ton(BLECH, 1.04), [0, 1.7, 0.45], [0.85, 0.9, 0.85]);
    for (const z of [-0.75, 0.05]) m.ring(1.2 - Math.abs(z) * 0.22, 0.05, ton(BLECH, 0.68), [0, 1.75, z], undefined, [1, 0.96, 1]);
    for (let i = 0; i < 14; i++) { const w = i / 14 * PI * 2; m.kugel(0.06, '#8d949c', [Math.sin(w) * 1.17, 1.75 + Math.cos(w) * 1.12, 0.05]); }
    for (let i = 0; i < 5; i++) { const s = (i - 2) * 0.3; m.kugel(0.32, ['#2f6d8c', '#d8453c', '#f0bd3c', '#3f8c5a', '#5b4a9a'][i], [s * 0.9, 2.5 + 0.35 * Math.cos(s), -1.5 - 0.25 * Math.cos(s)], [0.45, 2.1, 1.0]); }
    const v = kunst ? -0.2 : 0, u = kunst ? -0.42 : 0; for (const s of [-1, 1]) m.balken([s * 0.2, 1.05, 1.25 + v], [s * 0.05, 0.9, 1.35 + u], 0.05, '#8d949c', 0.05, true); // in "hoch" sitzt die Naht am Bauch statt davor
  }));
  st.form('kk-hals', () => male((m) => { m.rund(0.42, 0.72, 1.1, ton(BLECH, 1.02), [0, 0.45, 0]); for (let i = 0; i < 10; i++) { const w = i / 10 * PI * 2; m.kugel(0.24, i % 2 ? '#e7a93a' : '#f3c65a', [Math.sin(w) * 0.6, 0.12, Math.cos(w) * 0.6], [0.7, 1.5, 0.7]); } }));
  st.form('kk-kopf', () => male((m) => {
    m.kugel(0.66, BLECH, [0, 0.3, 0.05]); m.teil(new THREE.ConeGeometry(0.26, 0.85, 12), '#f5a623', { pos: [0, 0.22, 0.95], rot: [PI / 2, 0, 0] }); m.kugel(0.2, ROT, [0, -0.2, 0.62], [0.7, 1.5, 0.6]);
    for (const s of [-1, 1]) { m.kugel(0.13, '#241712', [s * 0.3, 0.45, 0.56], [0.85, 1.15, 0.5]); m.kugel(0.042, '#ffffff', [s * 0.3 + 0.035, 0.51, 0.62]); m.kasten(0.34, 0.09, 0.12, '#4a4f58', [s * 0.3, 0.68, 0.55], [0, 0, s * 0.45]); m.kugel(0.1, '#f2a09a', [s * 0.46, 0.2, 0.46], [1, 0.7, 0.4]); }
    m.rund(0.46, 0.42, 0.3, GOLD, [0, 0.98, -0.02]); for (let i = 0; i < 6; i++) { const w = i / 6 * PI * 2; m.teil(new THREE.ConeGeometry(0.15, 0.4, 6), GOLD, { pos: [Math.sin(w) * 0.38, 1.3, Math.cos(w) * 0.38 - 0.02] }); m.kugel(0.07, i % 2 ? ROT : '#4fa3e0', [Math.sin(w + 0.5) * 0.45, 1.0, Math.cos(w + 0.5) * 0.45]); m.kugel(0.06, '#fff0b0', [Math.sin(w) * 0.38, 1.52, Math.cos(w) * 0.38]); }
    m.kugel(0.36, ROT, [0, 1.08, -0.02], [1, 0.55, 1]);
  }));
  st.form('kk-fluegel', () => male((m) => { if (kunst) { m.kugel(0.62, ton(BLECH, 0.82), [0.1, -0.35, 0], [0.3, 1.1, 1.15]); for (let j = 4; j >= 0; j--) { const y = 0.02 - j * 0.24, n = 5 - (j === 4 ? 1 : 0) - (j === 0 ? 1 : 0); for (let i = 0; i < n; i++) { const z = ((i + 0.5) / n - 0.5) * (1.28 - Math.abs(j - 1.5) * 0.12) - j * 0.05, f = Math.max(0, 1 - ((y + 0.35) / 0.86) ** 2 - (z / 0.86) ** 2); m.kugel(0.2, ton(BLECH, [1.06, 1.0, 0.93, 0.86, 0.78][j]), [0.1 + 0.2 * Math.sqrt(f) + 0.012 * (4 - j), y - 0.1, z], [0.26, 1.25, 0.86], 0.72); } } for (const z of [-0.3, 0, 0.3]) m.kugel(0.05, GOLD, [0.31, 0.12, z], [0.6, 1, 1]); return; } m.kugel(0.62, ton(BLECH, 0.9), [0.12, -0.35, 0], [0.32, 1.15, 1.2]); for (let i = 0; i < 3; i++) m.kugel(0.26, ton(BLECH, 0.78), [0.16, -0.95, -0.45 + i * 0.4], [0.35, 1.2, 0.7]); }));
  st.form('kk-bein', () => male((m) => { m.rund(0.13, 0.15, 0.8, '#f5a623', [0, -0.4, 0]); for (const w of [-0.5, 0, 0.5]) m.balken([0, -0.8, 0], [Math.sin(w) * 0.6, -0.84, Math.cos(w) * 0.6], 0.16, '#e8962a', 0.16, true); m.balken([0, -0.8, 0], [0, -0.84, -0.35], 0.14, '#e8962a', 0.14, true); }));
  st.form('kk-schluessel', () => male((m) => { m.rund(0.1, 0.1, 0.8, GOLD, [0, 0, -0.3], [PI / 2, 0, 0]); for (const s of [-1, 1]) m.ring(0.36, 0.12, GOLD, [s * 0.4, 0, -0.75]); }));
  const w = st.bewege(new THREE.Object3D()); w.userData.form = null; k.scene.add(w); B.wurzel = w;
  const pose = new THREE.Object3D(); w.add(pose);
  const leib = st.neu('kk-leib', pose), hals = st.neu('kk-hals', pose), kopf = st.neu('kk-kopf', hals), fl = [st.neu('kk-fluegel', pose), st.neu('kk-fluegel', pose)], be = [st.neu('kk-bein', w), st.neu('kk-bein', w)], sl = st.neu('kk-schluessel', pose);
  for (const o of [leib, hals, kopf, ...fl, ...be, sl]) o.userData.immer = true;
  hals.position.set(0, 2.55, 0.5); kopf.position.set(0, 1.0, 0.05); fl[0].position.set(1.15, 2.15, -0.1); fl[1].position.set(-1.15, 2.15, -0.1); fl[1].scale.x = -1; be[0].position.set(0.45, 0.86, 0); be[1].position.set(-0.45, 0.86, 0); sl.position.set(0, 1.95, -1.3);
  let sx = 0, sz = 1, lauf = 0, stapfen = 0; const P = B.werte(PHASEN, { fenster: ['stecken'], warnung: ['zielen', 'abstand'], tempo: ['tempo', 'sturm'] }); B.chancen = ['stecken']; let finten = 0, laeufe = 0;
  st.setze(w, B.x, B.y, B.z, 0, true);

  Object.assign(B.zustaende, {
    intro(dt, t, neu) { if (neu) { k.klang('kikeriki'); B.sage('@kikeriki.intro', 3); } B.dreheZu(B.naechster(), dt); if (t > 2.4) B.wechsle('kraehen'); },
    kraehen(dt, t, neu) {
      const p = P(); if (neu) { k.klang('laden'); finten = p.finten || 0; laeufe = (p.laeufe || 1) - 1; } B.dreheZu(B.naechster(), dt, 2);
      const n = t < 1 ? 0 : Math.min(p.wellen.length, 1 + Math.floor((t - 1) / p.abstand));
      while (B.n < n) { const hoch = p.wellen[B.n] === 'h'; B.welle(p.tempo, { hoch, max: R + 9, r: 1.2 }); B.n++; k.klang('kikeriki'); k.wackle(0.12); }
      if (B.n >= p.wellen.length && t > 1 + p.wellen.length * p.abstand + 0.6) B.wechsle('zielen');
    },
    zielen(dt, t) { const f = B.naechster(); B.dreheZu(f, dt, 4); if ((stapfen += dt) > 0.22) { stapfen = 0; k.klang('tritt'); k.partikel.puff('staub', B.x - Math.sin(B.blick), B.y, B.z - Math.cos(B.blick), { zahl: 2 }); } if (t > P().zielen) { sx = Math.sin(B.blick); sz = Math.cos(B.blick); k.klang('surren'); if (finten > 0) { finten--; B.wechsle('finte'); } else B.wechsle('sturm'); } },
    // Angetäuscht: drei Schritte, Vollbremsung, dann zielt er neu
    finte(dt, t) { if (t < 0.4) { const v = P().sturm * 0.6; if (!k.koerperBei(B.x + sx * 1.7, B.y + 0.7, B.z + sz * 1.7, 0.3)) { B.x += sx * v * dt; B.z += sz * v * dt; } lauf += dt * 17; } else if (!B.n) { B.n = 1; k.klang('lachen', B.x, B.z); k.partikel.puff('staub', B.x + sx, B.y, B.z + sz, { faktor: 1.4 }); } if (t > 1.1) B.wechsle('zielen'); },
    // Abgeprallt, aber nicht stecken geblieben: gleich noch mal
    pralle(dt, t) { if (t > 0.8) B.wechsle('zielen'); },
    sturm(dt, t) {
      const v = P().sturm; B.x += sx * v * dt; B.z += sz * v * dt; lauf += dt * 17; if ((stapfen += dt) > 0.13) { stapfen = 0; k.partikel.puff('staub', B.x, B.y, B.z, { zahl: 2 }); }
      const wand = k.koerperBei(B.x + sx * 1.7, B.y + 0.7, B.z + sz * 1.7, 0.3), rand = Math.hypot(B.x - B.x0, B.z - B.z0) > R && (B.x - B.x0) * sx + (B.z - B.z0) * sz > 0;
      if ((wand || rand || t > 3) && laeufe > 0) { laeufe--; B.wechsle('pralle'); k.klang('kiste', B.x, B.z); k.klang('stottern', B.x, B.z); k.wackle(0.3); k.partikel.puff('staub', B.x + sx * 1.6, B.y + 0.4, B.z + sz * 1.6, { faktor: 1.5 }); return; }
      if (wand || rand || t > 3) { B.wechsle('stecken'); k.klang('rums'); k.wackle(0.4); k.partikel.puff('erde', B.x + sx * 1.9, B.y + 0.2, B.z + sz * 1.9, { faktor: 1.6 }); k.herz(B.x - sx * 1.5, B.y + 1.6, B.z - sz * 1.5); }
    },
    stecken(dt, t) { if (t > P().stecken) B.wechsle('zurueck'); },
    zurueck(dt) { lauf += dt * 10; if (B.geheZu(B.x0, B.z0, dt, 5)) B.wechsle('kraehen'); },
    getroffen(dt, t, neu) { if (neu) { B.vx = B.x; B.vz = B.z; B.sage(B.hp === 2 ? '@kikeriki.eins' : '@kikeriki.zwei'); k.klang('quak'); } const q = Math.min(1, t / 1.3); B.x = B.vx + (B.x0 - B.vx) * q; B.z = B.vz + (B.z0 - B.vz) * q; B.hopp = Math.sin(q * PI) * 3; if (q >= 1) { B.hopp = 0; k.wackle(0.3); k.klang('rums'); k.partikel.puff('bums', B.x, B.y, B.z, { faktor: 1.6 }); B.wechsle('kraehen'); } },
    besiegt(dt, t, neu) { if (neu) { B.sage('@kikeriki.besiegt', 4); k.klang('stottern'); } if (t < 1 && Math.random() < 0.2) k.partikel.puff('funken', B.x, B.y + 2, B.z); },
  });
  B.immer = (dt) => {
    if (B.hp <= 0) return; const steckt = B.zustand === 'stecken', vor = steckt ? 1.9 : 0, hx = B.x + Math.sin(B.blick) * vor, hz = B.z + Math.cos(B.blick) * vor;
    for (const f of k.figuren) {
      if (!f.dabei || f.wartet || f.getragenVon) continue; const b = f.body;
      if (steckt) { if (B.vonOben(f, hx, B.y, hz, 0.95, 1.9) || B.vonOben(f, B.x, B.y, B.z, 1.3, 3)) { B.getroffen(f); return; } }
      else if (B.zustand !== 'getroffen' && B.vonOben(f, B.x, B.y, B.z, 1.3, 4.2)) continue;
      const l = Math.hypot(b.x - B.x, b.z - B.z), l2 = steckt ? Math.hypot(b.x - hx, b.z - hz) : 9; if (b.y > B.y + (steckt ? 2.4 : 3.6)) continue;
      if (steckt || B.zustand === 'getroffen') { for (const [q, cx, cz, r] of [[l, B.x, B.z, 1.45], [l2, hx, hz, 0.95]]) if (q < r + b.r && q > 0.01) { b.x = cx + (b.x - cx) / q * (r + b.r); b.z = cz + (b.z - cz) / q * (r + b.r); } } else if (l < 1.35 + b.r) k.schaden(f, d.schaden || 10, B.x, B.z);
    }
    void dt;
  };
  B.zurueck = () => { B.x = B.x0; B.z = B.z0; B.wechsle('kraehen'); };
  // Roter Streifen, wo er gleich rennt: bis zur Wand oder zum Rand
  const streifen = () => { const bx = Math.sin(B.blick), bz = Math.cos(B.blick); let l = 2; for (; l < 28; l += 0.5) { const x = B.x + bx * l, z = B.z + bz * l; if (k.koerperBei(x, B.y + 0.7, z, 0.3) || (Math.hypot(x - B.x0, z - B.z0) > R + 1.7 && (x - B.x0) * bx + (z - B.z0) * bz > 0)) break; } B.bahn(B.x, B.z, B.blick, l, 2.6); };
  B.zeichne = (zeit, dt) => {
    const t = B.zeit, z = B.zustand; let rx = 0, rz = 0, py = B.hopp || 0, hx = 0, hs = 1, flug = 0, bein = 0;
    if (z === 'kraehen') { const q = Math.min(1, t), kr = t > 1 && P().wellen.length ? Math.sin(Math.min(1, ((t - 1) % P().abstand) * 4) * PI) : 0; hs = 1 + q * 0.35 + kr * 0.3; hx = -q * 0.35 + kr * 0.5; rx = -0.12 * q; rz = t < 1 ? Math.sin(t * 18) * 0.02 : 0; flug = q * 0.5 + kr * 0.8; }
    else if (z === 'intro') { hs = 1 + Math.sin(t * 9) * 0.1; hx = -0.2; flug = 0.4 + Math.sin(t * 16) * 0.4; }
    else if (z === 'zielen') { rx = 0.16; py = Math.abs(Math.sin(t * 9)) * 0.12; hx = 0.3; bein = Math.sin(t * 15) * 0.7; flug = 0.3; }
    else if (z === 'finte' && t >= 0.4) { rx = -0.12; hx = -0.2; hs = 1.15; flug = 0.6 + Math.sin(t * 16) * 0.4; rz = Math.sin(t * 9) * 0.05; }
    else if (z === 'pralle') { rx = -0.2 * Math.max(0, 1 - t * 2); rz = Math.sin(t * 18) * 0.09 * Math.max(0, 1 - t); hx = -0.15; flug = 0.4; }
    else if (z === 'sturm' || z === 'finte') { rx = 0.42; hx = 0.55; py = Math.abs(Math.sin(lauf)) * 0.2; rz = Math.sin(lauf) * 0.07; bein = Math.sin(lauf) * 1.1; flug = 0.7 + Math.sin(lauf * 2) * 0.3; }
    else if (z === 'stecken') { rx = 0.72; hx = 0.95; hs = 1.1; rz = Math.sin(t * 18) * 0.03; flug = 0.5 + Math.sin(t * 18) * 0.5; bein = Math.sin(t * 18) * 0.3; }
    else if (z === 'zurueck') { bein = Math.sin(lauf) * 0.7; py = Math.abs(Math.sin(lauf)) * 0.12; }
    else if (z === 'getroffen') { flug = 1.2 + Math.sin(t * 18) * 0.5; hs = 0.8; }
    else if (z === 'besiegt') { const q = Math.min(1, t / 0.6); rz = q * 1.45; py = q * 0.5; hx = 0.4; flug = 0.2; }
    const n = Math.min(1, dt * 14); pose.rotation.x += (rx - pose.rotation.x) * n; pose.rotation.z += (rz - pose.rotation.z) * n; pose.position.y = py + (z === 'stecken' ? -0.15 : 0); hals.rotation.x += (hx - hals.rotation.x) * n; hals.scale.y += (hs - hals.scale.y) * n; kopf.scale.y = 1 / hals.scale.y; kopf.rotation.x = -hals.rotation.x * 0.4;
    fl[0].rotation.z = flug; fl[1].rotation.z = -flug; be[0].rotation.x = bein; be[1].rotation.x = -bein; be[0].position.y = be[1].position.y = 0.86 + (B.hopp || 0); be[0].visible = be[1].visible = z !== 'besiegt'; sl.rotation.z = z === 'besiegt' ? 0 : z === 'stecken' ? Math.sin(zeit * 15) * 0.55 : zeit * (z === 'sturm' ? 14 : 4); sl.scale.setScalar(z === 'stecken' ? 1.25 : 1); if (z === 'zielen') streifen(); if (z === 'stecken') B.leuchteAn(sl, 0.95); // der Schlüssel wackelt und leuchtet
    st.setze(w, B.x, B.y, B.z, B.blick);
  };
  return B;
}

// Dinge im Flüsterwald (Welt 6): Federpilze, Drehlampe mit Lichtpilzen, Wach-Uhu, Wettlauf gegen Flitz.
import * as THREE from 'three';
import { addCylinder, beweglich, versetze } from '../engine/collision.js';
import { male, ton } from './maler.js';
import { mische, puls } from './bau.js';
import { DINGE } from './dinge.js';
import { stelleFigur } from './leute.js';
import { HOLZ, HOLZ_DUNKEL } from './stile.js';

const PI = Math.PI, kurz = (w) => Math.atan2(Math.sin(w), Math.cos(w));
// Fliegenpilz: Hut mit Oberkante auf 0, Lamellen darunter, Stiel bis -h
function fliegenpilz(m, r, h, f) {
  const H = r * 0.46; m.teil(new THREE.SphereGeometry(r * 1.06, 26, 10, 0, PI * 2, 0, PI / 2), f, { pos: [0, -H, 0], scale: [1, 0.46 / 1.06, 1], unten: 0.8 }); m.rund(r * 1.05, r * 0.98, 0.1, '#f3dcb4', [0, -H - 0.03, 0]); m.rund(r * 0.98, r * 0.34, r * 0.22, '#f7e6c6', [0, -H - r * 0.13, 0], undefined, 0.8);
  for (let i = 0; i < 20; i++) { const w = i / 20 * PI * 2; m.balken([Math.sin(w) * r * 0.36, -H - r * 0.22, Math.cos(w) * r * 0.36], [Math.sin(w) * r * 0.95, -H - 0.07, Math.cos(w) * r * 0.95], 0.05, '#dfc294', 0.05); }
  m.rund(r * 0.26, r * 0.4, h, '#f6ead2', [0, -h / 2 - H * 0.6, 0], undefined, 0.78); m.ring(r * 0.33, r * 0.07, '#fff6e2', [0, -H - r * 0.5, 0], [PI / 2, 0, 0], [1, 1, 0.6]);
  for (let i = 0; i < 13; i++) { const w = i * 2.4 + 0.4, q = Math.sqrt((i + 0.4) / 13) * 0.93, y = Math.sqrt(Math.max(0, 1 - q * q)); m.teil(new THREE.SphereGeometry(r * (0.15 - q * 0.05), 10, 6), '#fff6e6', { pos: [Math.sin(w) * q * r * 1.05, -H + y * H, Math.cos(w) * q * r * 1.05], rot: [Math.atan2(q, y) * 0.7, w, 0, 'YXZ'], scale: [1, 0.32, 1] }); }
}
Object.assign(DINGE, {
  // Federpilz: großer Fliegenpilz, h Meter hoch, Hut mit Radius r. Wer drauf landet, federt hoehe Meter hoch (Stampfen: mehr dazu)
  federpilz(d, k) {
    const st = k.stapel, y0 = k.y(d), h = d.h || 1.2, r = d.r || 1.5, y = y0 + h, f = d.farbe || '#d9402f', name = 'federpilz' + [r, h, f]; if (!st.hat(name)) st.form(name, () => male((m) => fliegenpilz(m, r, h + 0.4, f)));
    const n = st.neu(name); n.position.set(d.x, y, d.z); n.rotation.y = d.x * 3; const s = addCylinder(k.solids, d.x, d.z, r * 0.94, y, y - r * 0.4); s.glatt = s.luftig = s.unsicher = true; const sl = addCylinder(k.solids, d.x, d.z, r * 0.3, y - r * 0.4, y0 - 0.5); sl.glatt = sl.luftig = true; let zug = 0;
    return {
      x: d.x, y, z: d.z, d, solid: s,
      step() { for (const g of k.figuren) if (g.dabei && !g.getragenVon && g.body.grounded && g.body.auf === s) { g.schleudere((d.hoehe || 4) + (g.stampfLandung ? d.mehr === undefined ? 1.2 : d.mehr : 0)); zug = 1; k.klang('feder', d.x, d.z); k.partikel.puff('stern', g.body.x, y + 0.2, g.body.z, { zahl: 5 }); } },
      bild(zeit, dt) { zug = Math.max(0, zug - dt * 1.9); const w = zug > 0 ? Math.sin(zug * 18) * zug * 0.2 : Math.sin(zeit * 1.7 + d.x) * 0.012; n.scale.set(1 - w * 0.5, 1 + w, 1 - w * 0.5); n.position.y = y + w * (h + 0.3); },
    };
  },
  // Drehlampe: Wer sie greift, schwenkt den Lichtkegel mit dem Stick zwischen von und nach (Grad, 0 = Süden, 90 = Osten). halb: halbe Breite in Grad
  drehlampe(d, k) {
    const st = k.stapel, y = k.y(d), A = Math.min(d.von, d.nach) * PI / 180, B = Math.max(d.von, d.nach) * PI / 180, halb = (d.halb || 18) * PI / 180, weit = d.weit || 13, m = k.welt.maler;
    m.ab(d.x, y, d.z); m.rund(0.75, 0.9, 0.24, '#8d8779', [0, 0.1, 0]); m.rund(0.14, 0.2, 1.3, HOLZ_DUNKEL, [0, 0.75, 0]); m.ring(0.2, 0.06, '#c9a040', [0, 1.35, 0], [PI / 2, 0, 0]); m.ab(); const fuss = addCylinder(k.solids, d.x, d.z, 0.34, y + 1.9, y - 0.3); fuss.luftig = fuss.glatt = true;
    st.form('drehlampe', () => male((q) => { q.rund(0.46, 0.34, 0.75, '#c9a040', [0, 0, 0], [PI / 2, 0, 0], 0.8); q.rund(0.52, 0.5, 0.1, '#8a6a2a', [0, 0, 0.38], [PI / 2, 0, 0]); q.rund(0.42, 0.42, 0.06, '#fff2b8', [0, 0, 0.42], [PI / 2, 0, 0]); q.kegel(0.2, 0.3, '#8a6a2a', [0, 0.46, -0.05]); for (const s of [-1, 1]) q.balken([s * 0.3, -0.1, -0.35], [s * 0.42, -0.25, -0.95], 0.08, HOLZ, 0.08, true); }));
    const kopf = st.neu('drehlampe'); kopf.position.set(d.x, y + 1.72, d.z); kopf.rotation.order = 'YXZ';
    // Lichtkegel als flacher Fächer am Boden der Lichtpilze, weich auslaufend
    const N = 18, p = [0, 0, 0], c = [1, 0.9, 0.5, 0.5], idx = []; for (let j = 1; j <= 3; j++) for (let i = 0; i <= N; i++) { const w = (i / N * 2 - 1) * halb, l = weit * j / 3, rand = 1 - Math.pow(Math.abs(i / N * 2 - 1), 4); p.push(Math.sin(w) * l, 0, Math.cos(w) * l); c.push(1, 0.88, 0.45, [0.38, 0.24, 0][j - 1] * rand); }
    for (let i = 0; i < N; i++) idx.push(0, 1 + i, 2 + i); for (let j = 0; j < 2; j++) for (let i = 0; i < N; i++) { const a = 1 + j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(idx); const licht = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); licht.name = 'licht'; licht.position.set(d.x, y + 1.6, d.z); licht.rotation.order = 'YXZ'; licht.rotation.x = -(d.steigt || 0) * PI / 180; k.scene.add(licht);
    let w = (d.start === undefined ? d.von : d.start) * PI / 180, soll = 0, v = 0, wer = null, tick = 0;
    const griff = {
      bleibt: true, // allein: Wer sie hält, hält sie auch nach dem Wechseln weiter
      fuehre(f, dt, wx, wz) { const b = f.body; b.x = d.x - Math.sin(w) * 1.15; b.z = d.z - Math.cos(w) * 1.15; b.y = y; b.vx = b.vy = b.vz = 0; b.grounded = true; f.blick = w; soll = Math.max(-1, Math.min(1, (wx * Math.cos(w) - wz * Math.sin(w)) * 1.3)); if (Math.abs(wx) + Math.abs(wz) < 0.15) soll = 0; if (f.warDuck) f.lasseLos(0, 0, 0); },
      absprung(f) { f.lasseLos(0, 5, 0); }, los() { wer = null; soll = 0; },
    };
    const O = {
      x: d.x, y, z: d.z, d, lampe: true, get winkel() { return w * 180 / PI; },
      trifft(x, z) { if (!wer) return false; const dx = x - d.x, dz = z - d.z; return Math.hypot(dx, dz) < weit && Math.abs(kurz(Math.atan2(dx, dz) - w)) < halb; },
      nutzbar(f) { return !wer && !f.traegt && f.modus === 'normal' && f.body.grounded && Math.hypot(f.body.x - d.x, f.body.z - d.z) < 1.9 && Math.abs(f.body.y - y) < 1 ? 'Lampe drehen' : null; },
      nutze(f) { wer = f; f.modus = 'griff'; f.griff = griff; k.klang('greifen', d.x, d.z); k.sage({ x: d.x, y, z: d.z }, 2.7, 'Waldlampe', 'Stick: Licht schwenken. Springen: loslassen.', 3); },
      step(dt) { if (wer && wer.griff !== griff) { wer = null; soll = 0; } v += ((wer ? soll * 0.75 : 0) - v) * Math.min(1, dt * 8); const a = w; w = Math.max(A, Math.min(B, w + v * dt)); if ((tick += Math.abs(w - a)) > 0.12) { tick = 0; k.klang('tick', d.x, d.z); } },
      bild(zeit) { kopf.rotation.y = licht.rotation.y = w; kopf.rotation.x = -(d.steigt || 0) * PI / 180; licht.material.opacity = (wer ? 0.92 : 0.2) + Math.sin(zeit * 3) * (wer ? 0.08 : 0.03); } // nur wer sie hält, macht sie hell,
    };
    (k.lampen = k.lampen || []).push(O); return O;
  },
  // Lichtpilz: Sein Hut geht nur im Licht einer Drehlampe auf und trägt dann. nach: So viele Sekunden bleibt er danach noch offen. h: Höhe des Hutes (absolut)
  lichtpilz(d, k) {
    const st = k.stapel, r = d.r || 1.2, h = d.h, y0 = k.welt.gelaendeHoehe(d.x, d.z), l = h - y0, nach = d.nach || 2.6, m = k.welt.maler; m.rund(0.2, 0.34, l, '#cfd3e6', [d.x, y0 + l / 2 - 0.3, d.z], undefined, 0.7); for (let i = 1; i < l / 1.4; i++) m.ring(0.27, 0.05, '#aeb4d2', [d.x, y0 + i * 1.4, d.z], [PI / 2, 0, 0]);
    st.form('lichthut' + r, () => male((q) => { q.teil(new THREE.SphereGeometry(r, 22, 9, 0, PI * 2, 0, PI / 2), '#ffffff', { pos: [0, -0.3, 0], scale: [1, 0.3 / r, 1], unten: 0.86 }); q.rund(r, r * 0.3, 0.26, '#e6e9ff', [0, -0.42, 0], undefined, 0.75); for (let i = 0; i < 9; i++) { const w = i * 2.4, a = Math.sqrt((i + 0.5) / 9) * 0.86; q.kugel(r * 0.11, '#fffbe0', [Math.sin(w) * a * r, -0.3 + Math.sqrt(1 - a * a) * 0.3, Math.cos(w) * a * r], [1, 0.4, 1]); } }));
    const n = st.neu('lichthut' + r), s = beweglich(k.solids, addCylinder(k.solids, d.x, d.z, r * 0.95, h, h - 0.4)); s.luftig = s.glatt = s.unsicher = true; s.off = true; let q = 0, rest = 0, an = false; n.position.set(d.x, h, d.z);
    return {
      x: d.x, y: h, z: d.z, d, solid: s, get offen() { return an; },
      step(dt) { const hell = (k.lampen || []).some((L) => L.trifft(d.x, d.z)); if (hell) rest = nach; else rest -= dt; const neu = rest > 0; if (neu !== an) { an = neu; k.klang(an ? 'erscheint' : 'schalteraus', d.x, d.z); if (an) k.partikel.puff('glitzer', d.x, h, d.z, { zahl: 6 }); } q = Math.max(0, Math.min(1, q + (an ? dt / 0.25 : -dt / 0.3))); s.off = q < 0.5; },
      bild(zeit) { const e = 0.22 + 0.78 * q, wackel = an && rest < nach * 0.6 ? Math.sin(zeit * 18) * 0.04 : 0; n.scale.set(e + wackel, 1.9 - 0.9 * q, e + wackel); st.farbe(n, q > 0.5 ? (rest < nach * 0.6 ? '#ffd07a' : '#ffe9a0') : '#8088c8'); },
    };
  },
  // Wach-Uhu auf seinem Stumpf: Er schaut immer zu dem, der ihm am nächsten ist, und pustet ihn weg. Solange "lockt" gilt, starrt er zum Winkplatz lock [x, z]
  wachuhu(d, k) {
    const st = k.stapel, y0 = k.y(d), H = d.hoch || 1.7, y = y0 + H, weit = d.weit || 11, m = k.welt.maler, [hx, hz] = d.heim, lw = Math.atan2(d.lock[0] - d.x, d.lock[1] - d.z);
    m.ab(d.x, y0, d.z); m.rund(1.0, 1.25, H + 0.4, '#8b6240', [0, H / 2 - 0.2, 0], undefined, 0.7); m.rund(1.0, 1.0, 0.06, '#d8b684', [0, H, 0]); m.ring(0.6, 0.04, '#b58a58', [0, H + 0.03, 0], [PI / 2, 0, 0]); for (let i = 0; i < 6; i++) m.kugel(0.34, '#8fc04a', [Math.sin(i * 1.05) * 1.1, 0.1, Math.cos(i * 1.05) * 1.1], [1.2, 0.6, 1.2]); m.ab(); const s = addCylinder(k.solids, d.x, d.z, 1.1, y + 1.9, y0 - 0.5); s.glatt = true;
    st.form('wuhu-leib', () => male((q) => { q.kugel(0.72, '#8d97a6', [0, 0.72, 0], [1, 1.12, 0.92], 0.8); q.kugel(0.55, '#c8cfda', [0, 0.66, 0.26], [0.95, 1.1, 0.8]); for (let j = 0; j < 3; j++) for (let i = -1; i <= 1; i++) q.kugel(0.13, '#a7b0be', [i * 0.22, 0.42 + j * 0.24, 0.68 - Math.abs(i) * 0.05], [1, 0.7, 0.4]); for (const x of [-1, 1]) { q.kugel(0.42, '#727c8c', [x * 0.68, 0.72, -0.05], [0.4, 1.25, 0.9]); q.kugel(0.13, '#e8a03a', [x * 0.26, 0.06, 0.45], [1, 0.6, 1.5]); } for (let i = 0; i < 8; i++) { const w = i / 8 * PI * 2; q.kugel(0.045, '#5a5d68', [Math.sin(w) * 0.72, 0.95, Math.cos(w) * 0.66]); } }));
    st.form('wuhu-kopf', () => male((q) => { q.kugel(0.6, '#8d97a6', [0, 0.36, 0], [1.08, 0.86, 0.94], 0.82); for (const x of [-1, 1]) { q.teil(new THREE.ConeGeometry(0.17, 0.5, 8), '#727c8c', { pos: [x * 0.42, 0.86, 0], rot: [0, 0, -x * 0.35] }); q.rund(0.29, 0.29, 0.1, '#d9dfe8', [x * 0.27, 0.4, 0.5], [PI / 2, 0, 0]); q.ring(0.28, 0.05, '#c9a040', [x * 0.27, 0.4, 0.55]); q.kugel(0.15, '#2c2430', [x * 0.27, 0.4, 0.55], [1, 1.1, 0.5]); q.kugel(0.045, '#ffffff', [x * 0.27 + 0.05, 0.46, 0.63]); q.balken([x * 0.06, 0.66, 0.56], [x * 0.5, 0.78, 0.46], 0.08, '#5f6876'); } q.kegel(0.1, 0.24, '#e8a03a', [0, 0.24, 0.62], [PI * 0.72, 0, 0]); q.rund(0.05, 0.05, 0.3, '#5a5d68', [0, 0.95, -0.1]); q.kugel(0.09, '#e2574a', [0, 1.12, -0.1]); }));
    const leib = st.neu('wuhu-leib'), kopf = st.neu('wuhu-kopf'); leib.position.set(d.x, y, d.z); leib.rotation.y = lw; kopf.position.set(d.x, y + 1.3, d.z); leib.rotation.y = Math.atan2(hx - d.x, hz - d.z);
    const hb = 0.42, N = 14, p = [0, 0, 0], c = [1, 0.95, 0.6, 0.55], idx = []; for (let i = 0; i <= N; i++) { const w = (i / N * 2 - 1) * hb; p.push(Math.sin(w) * weit, 0, Math.cos(w) * weit); c.push(1, 0.9, 0.5, 0.06); if (i < N) idx.push(0, 1 + i, 2 + i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(idx);
    const licht = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2 })); licht.name = 'licht'; licht.position.set(d.x, y0 + 0.3, d.z); k.scene.add(licht);
    let w = lw, wut = 0, pust = 0, gelockt = false, nah = null, sag = 0;
    return {
      x: d.x, y, z: d.z, d, get wut() { return wut; }, get gelockt() { return gelockt; },
      step(dt) {
        const l = k.wenn(d.lockt); if (l !== gelockt) { gelockt = l; k.klang(l ? 'uhu' : 'surren', d.x, d.z); if (l) k.sage(kopf.position, 1.6, 'Wach-Uhu', 'Hu? Wer winkt da?', 2); } sag -= dt; if (pust > 0) { pust -= dt; return; }
        nah = null; let r0 = weit; for (const f of k.figuren) if (f.dabei && f.modus !== 'szene') { const r = Math.hypot(f.body.x - d.x, f.body.z - d.z); if (r < r0 && Math.abs(f.body.y - y0) < 7) { r0 = r; nah = f; } } if (k.inSzene()) nah = null;
        const ziel = gelockt ? lw : nah ? Math.atan2(nah.body.x - d.x, nah.body.z - d.z) : Math.atan2(hx - d.x, hz - d.z) + Math.sin(k.zeit * 0.8) * 0.7; const hort = !gelockt && nah && d.hort && Math.hypot(nah.body.x - d.hort[0], nah.body.z - d.hort[1]) < d.hort[2], dreh = dt * (hort ? 16 : 5); // wer dem Ei zu nahe kommt, wird sofort bemerkt
        w = kurz(w + Math.max(-dreh, Math.min(dreh, kurz(ziel - w))));
        if (!gelockt && nah && Math.abs(kurz(ziel - w)) < 0.3) { if (wut === 0) k.klang('surren', d.x, d.z); wut += dt * (hort ? 9 : r0 < weit * 0.6 ? 2 : 1.1); } else wut = Math.max(0, wut - dt * 1.5);
        if (wut >= 1) { wut = 0; pust = 0.7; const b = nah.body, a = Math.atan2(hx - b.x, hz - b.z), q = Math.hypot(hx - b.x, hz - b.z); k.klang('zug', d.x, d.z); k.klang('uhu', d.x, d.z); k.partikel.puff('rauch', b.x, b.y + 0.6, b.z); nah.schleudere(1.7, Math.sin(a) * Math.min(13, q * 1.25), Math.cos(a) * Math.min(13, q * 1.25), 0.75); nah.zeige('autsch', 0.5); if (sag <= 0) { sag = 5; k.sage(kopf.position, 1.6, 'Wach-Uhu', 'Hab dich! Schu-huuu!', 2); } }
      },
      bild(zeit) { kopf.rotation.y = w; licht.rotation.y = w; leib.scale.setScalar(1 + (pust > 0 ? pust * 0.16 : 0)); const r = gelockt ? [0.75, 1, 0.7] : [1, 1 - wut * 0.65, 1 - wut * 0.8]; licht.material.color.setRGB(...r); kopf.position.y = y + 1.3 + Math.sin(zeit * 2.4) * 0.02; st.farbe(kopf, wut > 0.05 ? mische('#ffffff', '#ffc0b0', puls(zeit)) : null); },
    };
  },
  // Wettlauf: Jemand (wer) rennt den Weg weg [[x, z], ...] entlang. Wer ihn angesprochen hat, muss vor ihm am Ziel sein
  wettlauf(d, k) {
    const y = k.y(d), f = stelleFigur(k, d.wer, d.x, y, d.z, (d.dreh || 0) * PI / 180), st = k.stapel; st.form('zielfahne', () => male((m) => { for (const s of [-1, 1]) { m.rund(0.08, 0.1, 3, HOLZ_DUNKEL, [s * 1.7, 1.5, 0]); m.kugel(0.13, '#ffcf3a', [s * 1.7, 3.05, 0]); } for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) m.kasten(0.28, 0.28, 0.05, (i + j) % 2 ? '#fff8ea' : '#3b3a44', [-1.54 + i * 0.28, 2.75 - j * 0.28, 0]); }));
    const W = [[d.x, d.z], ...d.weg], L = [0]; for (let i = 1; i < W.length; i++) L.push(L[i - 1] + Math.hypot(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1])); const lang = L[L.length - 1], [zx, zz] = W[W.length - 1], [vx, vz] = W[W.length - 2]; const fa = st.neu('zielfahne'); fa.position.set(zx, k.welt.gelaendeHoehe(zx, zz), zz); fa.rotation.y = Math.atan2(zx - vx, zz - vz);
    st.form('wegpfeil', () => male((m) => { m.teil(new THREE.ConeGeometry(0.4, 0.7, 3).rotateX(PI / 2), '#ffcf3a', { pos: [0, 0, 0], scale: [1, 0.3, 1] }); })); const pf = W.slice(1, -1).map(([x, z], i) => { const n = st.neu('wegpfeil'); n.position.set(x, k.welt.gelaendeHoehe(x, z) + 1.5, z); n.rotation.y = Math.atan2(W[i + 2][0] - x, W[i + 2][1] - z); n.visible = false; return n; });
    let phase = 'warten', t = 0, s = 0, wer = null, fertig = false;
    const ort = (q) => { let i = 1; while (i < L.length - 1 && L[i] < q) i++; const u = Math.max(0, Math.min(1, (q - L[i - 1]) / (L[i] - L[i - 1] || 1))); return [W[i - 1][0] + (W[i][0] - W[i - 1][0]) * u, W[i - 1][1] + (W[i][1] - W[i - 1][1]) * u, Math.atan2(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1])]; };
    const stelle = (x, z, w) => { f.x = x; f.z = z; f.y = k.welt.gelaendeHoehe(x, z); if (w !== undefined) f.ruhe = w; };
    const heim = () => { phase = 'warten'; stelle(d.x, d.z, (d.dreh || 0) * PI / 180); f.zustand.tempo = 0; };
    return {
      x: d.x, y, z: d.z, d, figur: f, weg: W, get phase() { return phase; },
      nutzbar(g) { return phase === 'warten' && !fertig && k.wenn(d.wenn) && Math.hypot(g.body.x - d.x, g.body.z - d.z) < 2.2 && Math.abs(g.body.y - y) < 1.5 ? 'Wettlauf starten' : null; },
      nutze(g) { wer = g; phase = 'zaehlen'; t = 0; f.zeige('jubel', 1); },
      step(dt) {
        f.sichtbar = k.wenn(d.wenn); if (!f.sichtbar) return; t += dt; const da = k.aktive.some((a) => Math.hypot(a.spieler.body.x - f.x, a.spieler.body.z - f.z) < 3.4);
        if (phase === 'warten') { if (da) k.sage(f.m.wurzel.position, f.m.hoehe + 0.45, k.name(d.wer), k.text(fertig ? d.danach || '@flitz.danach' : d.text), 0.3); return; }
        if (phase === 'zaehlen') { const v = Math.ceil(2.4 - t), a = Math.ceil(2.4 - t + dt); if (v !== a || t <= dt) k.klang('tick'); k.sage(f.m.wurzel.position, f.m.hoehe + 0.45, k.name(d.wer), t < 0.8 ? 'Auf die Plätze ...' : t < 1.6 ? 'Fertig ...' : 'Los!', 0.2); if (t > 1.7) { phase = 'lauf'; s = 0; k.klang('pfiff'); } return; }
        if (phase === 'lauf') {
          const vor = s; s = Math.min(lang, s + (d.tempo || 5) * dt * (0.92 + 0.12 * Math.sin(t * 1.3))); const [x, z, w] = ort(s); stelle(x, z, w); f.w = w; f.zustand.tempo = 6; f.huepf = Math.abs(Math.sin(s * 1.6)) * 0.22; void vor;
          if (wer && wer.dabei && Math.hypot(wer.body.x - zx, wer.body.z - zz) < 2.2) { fertig = true; phase = 'ziel'; t = 0; k.setze(d.setzt, true); k.klang('jubel'); k.partikel.puff('stern', zx, f.y + 2, zz); }
          else if (s >= lang || (wer && !wer.dabei)) { phase = 'verloren'; t = 0; f.zustand.tempo = 0; f.huepf = 0; f.zeige('jubel', 1.6); k.klang('schalteraus'); } return;
        }
        f.huepf = 0; if (phase === 'ziel' && s < lang) { s = Math.min(lang, s + 6 * dt); const [x, z, w] = ort(s); stelle(x, z, w); return; } f.zustand.tempo = 0;
        k.sage(f.m.wurzel.position, f.m.hoehe + 0.45, k.name(d.wer), k.text(phase === 'ziel' ? '@flitz.verliert' : '@flitz.gewinnt'), 0.2); if (t > (phase === 'ziel' ? 9 : 3) && !da) { k.partikel.puff('blatt', f.x, f.y + 0.5, f.z); heim(); }
        else if (t > 7) { k.partikel.puff('rauch', f.x, f.y + 0.5, f.z); heim(); }
      },
      bild(zeit, dt) { f.bild(zeit, dt, phase !== 'lauf'); const an = phase === 'lauf' || phase === 'zaehlen'; pf.forEach((n, i) => { n.visible = an; n.position.y += (k.welt.gelaendeHoehe(n.position.x, n.position.z) + 1.5 + Math.sin(zeit * 4 - i * 0.7) * 0.15 - n.position.y) * 0.3; }); },
      fertig() { fertig = !!k.ist(d.setzt); },
    };
  },
});
void versetze; void ton;

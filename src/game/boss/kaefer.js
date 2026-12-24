// Welt 2: der Kartoffelkäfer-Panzer. Schießt Kartoffeln im Bogen (Marke am Boden), dann rast er geradeaus. Trifft er einen
// Riesenkürbis, kippt er auf den Rücken: auf den Bauch springen. Jeder gerammte Kürbis platzt, sind alle weg, wachsen neue.
// Runde 1: Er rast nur, zum Lernen. Runde 3: Er rast zweimal hintereinander, und nur noch zwei Kürbisse stehen.
import * as THREE from 'three';
import { male, ton } from '../maler.js';
import { kunst } from '../bau.js';
import { addCylinder } from '../../engine/collision.js';
import { bossBasis } from './basis.js';

const PI = Math.PI, GELB = '#f2b632', DUNKEL = '#4a3328', STAHL = '#8f98a5', ORANGE = '#e07a34';
const PHASEN = [{ schuss: 0, salve: 0, zielen: 1.8, tempo: 9.5, liegt: 7 }, { schuss: 2, salve: 3, zielen: 1.35, tempo: 12, liegt: 4.4 }, { schuss: 2, salve: 3, zielen: 1.2, tempo: 13.5, liegt: 4, rasen: 2, kuerbisse: 2 }];

export function kaefer(d, k) {
  const B = bossBasis(d, k, { name: 'Kartoffelkäfer-Panzer', hoehe: 3.2, start: 'intro' }), st = k.stapel, R = d.radius || 14;
  st.form('kp-leib', () => male((m) => {
    if (kunst) { // am Laptop: lackierte Flügeldecken mit eingelegten Streifen, die vorn und hinten zusammenlaufen
      const ST = 11; m.art = 'glanz'; for (let i = 0; i < ST; i++) { const dunkel = i % 2, r = dunkel ? 1.69 : 1.74; m.teil(new THREE.SphereGeometry(r, 5, 34, i / ST * PI, PI / ST).rotateX(-PI / 2), dunkel ? '#3a2620' : '#f7bd34', { pos: [0, 0.75, -0.2], scale: [1, 0.86, 1.25] }); }
      m.art = undefined; m.teil(new THREE.TorusGeometry(1.735, 0.035, 8, 40, PI), '#241712', { pos: [0, 0.75, -0.2], rot: [0, PI / 2, 0], scale: [1.25, 0.86, 1] }); // Naht zwischen den Flügeldecken
      m.art = 'metall'; m.teil(new THREE.TorusGeometry(1.74, 0.13, 10, 48), '#9aa3b0', { pos: [0, 0.78, -0.2], rot: [PI / 2, 0, 0], scale: [1, 1.25, 1] }); for (let i = 0; i < 26; i++) { const w = i / 26 * PI * 2; m.kugel(0.06, '#e6ebf2', [Math.sin(w) * 1.84, 0.84, -0.2 + Math.cos(w) * 2.3]); }
      m.rundkasten(3.0, 0.5, 4.0, 0.2, STAHL, [0, 0.6, -0.15], undefined, 0.75); for (const s of [-1, 1]) { m.balken([s * 1.1, 0.75, -2.1], [s * 1.25, 1.75, -2.5], 0.2, '#b9835a', 0.2, true); m.teil(new THREE.TorusGeometry(0.13, 0.045, 8, 18), '#d9a06a', { pos: [s * 1.26, 1.8, -2.52], rot: [PI / 2 - 0.35, 0, 0] }); } // Auspuff
      m.kugel(1.25, '#f0d9a8', [0, 0.5, -0.1], [1, 0.35, 1.3]); for (let i = 0; i < 4; i++) m.kasten(1.9 - Math.abs(i - 1.5) * 0.3, 0.06, 0.1, '#c9a86a', [0, 0.1, -1 + i * 0.6]);
      const rohr = (r0, r1, h, f, pos, rot) => m.teil(new THREE.CylinderGeometry(r0, r1, h, 32), f, { pos, rot }); // Geschütz: Drehkranz, Rohr mit Ringen, runde Mündung
      rohr(0.78, 0.92, 0.24, '#7f8896', [0, 2.2, -0.5], [0, 0, 0]); for (let i = 0; i < 10; i++) { const w = i / 10 * PI * 2; m.kugel(0.055, '#e6ebf2', [Math.sin(w) * 0.8, 2.34, -0.5 + Math.cos(w) * 0.8]); } m.kugel(0.62, STAHL, [0, 2.36, -0.42]); rohr(0.42, 0.5, 1.7, '#8792a2', [0, 2.75, 0.1], [0.95, 0, 0]);
      for (const [t, r] of [[-0.35, 0.5], [0.1, 0.48]]) m.teil(new THREE.TorusGeometry(r, 0.06, 10, 28), '#c98a50', { pos: [0, 2.75 + Math.cos(0.95) * t, 0.1 + Math.sin(0.95) * t], rot: [PI / 2 + 0.95, 0, 0] });
      m.art = 'glanz'; m.teil(new THREE.TorusGeometry(0.46, 0.15, 14, 32), ORANGE, { pos: [0, 3.24, 0.78], rot: [PI / 2 + 0.95, 0, 0] }); m.art = undefined; rohr(0.4, 0.4, 0.05, '#1c1514', [0, 3.26, 0.82], [0.95, 0, 0]);
      for (const s of [-1, 1]) { m.art = 'metall'; m.teil(new THREE.CylinderGeometry(0.26, 0.17, 0.24, 24).rotateX(PI / 2), '#c98a50', { pos: [s * 1.2, 1.5, 1.72] }); m.art = 'licht'; m.kugel(0.21, '#ffe9a8', [s * 1.2, 1.5, 1.82], [1, 1, 0.45]); m.art = undefined; } // Scheinwerfer
      return;
    }
    m.teil(new THREE.SphereGeometry(1.7, 28, 14, 0, PI * 2, 0, PI / 2), GELB, { pos: [0, 0.75, -0.2], scale: [1, 0.86, 1.25], unten: 0.75 });
    for (let i = -2; i <= 2; i++) { const x = i * 0.56, r = Math.sqrt(1.72 * 1.72 - x * x); m.teil(new THREE.TorusGeometry(r, 0.1, 6, 22, PI), DUNKEL, { pos: [x, 0.76, -0.2], rot: [0, PI / 2, 0], scale: [1.25, 0.87, 1] }); }
    m.rundkasten(3.0, 0.5, 4.0, 0.2, STAHL, [0, 0.68, -0.15], undefined, 0.75); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) m.kugel(0.07, '#dfe5ee', [s * 1.52, 0.72, -1.9 + i * 0.44]);
    // Bauch (sichtbar, wenn er liegt)
    m.kugel(1.25, '#f0d9a8', [0, 0.5, -0.1], [1, 0.35, 1.3]); for (let i = 0; i < 4; i++) m.kasten(1.9 - Math.abs(i - 1.5) * 0.3, 0.06, 0.1, '#c9a86a', [0, 0.1, -1 + i * 0.6]);
    // Rohr
    m.rund(0.46, 0.52, 1.0, STAHL, [0, 2.2, -0.5]); m.rund(0.42, 0.48, 1.7, ton(STAHL, 0.9), [0, 2.75, 0.1], [0.95, 0, 0]); m.ring(0.46, 0.13, ORANGE, [0, 3.24, 0.78], [PI / 2 + 0.95, 0, 0]); m.rund(0.36, 0.36, 0.05, '#241c1a', [0, 3.26, 0.82], [0.95, 0, 0]);
  }));
  st.form('kp-kopf', () => male((m) => {
    if (kunst) { m.art = 'glanz'; for (const [x, y, z, r] of [[0, 0.72, 0.42, 0.13], [0.62, 0.42, 0.28, 0.1], [-0.62, 0.42, 0.28, 0.1], [0.78, 0.02, 0.36, 0.09], [-0.78, 0.02, 0.36, 0.09], [0.3, 0.7, 0.02, 0.09], [-0.3, 0.7, 0.02, 0.09]]) m.kugel(r, '#3a2620', [x, y, z], [1, 0.7, 1]); m.art = undefined; m.teil(new THREE.TorusGeometry(0.78, 0.1, 10, 32), '#9aa3b0', { pos: [0, 0, -0.3], art: 'metall' }); for (const s of [-1, 1]) m.kugel(0.17, '#f0a070', [s * 0.62, -0.12, 0.66], [1, 0.7, 0.35]); } // Käferpunkte, Kragen, Bäckchen
    m.kugel(0.85, ORANGE, [0, 0, 0.1], [1.1, 0.9, 0.9], 0.75); for (const s of [-1, 1]) { m.kugel(0.17, '#241712', [s * 0.36, 0.16, 0.78], [0.85, 1.15, 0.5]); m.kugel(0.055, '#ffffff', [s * 0.36 + 0.05, 0.24, 0.86]); m.kasten(0.46, 0.12, 0.14, DUNKEL, [s * 0.37, 0.46, 0.76], [0, 0, s * 0.4]); m.balken([s * 0.4, 0.62, 0.2], [s * 0.85, 1.25, 0.55], 0.08, DUNKEL, 0.08, true); m.kugel(0.14, GELB, [s * 0.86, 1.28, 0.56]); m.teil(new THREE.ConeGeometry(0.15, 0.55, 8), '#f4ead6', { pos: [s * 0.32, -0.42, 0.85], rot: [1.9, 0, s * -0.4] }); }
  }));
  st.form('kp-kette', () => male((m) => { m.rundkasten(0.62, 0.95, 3.9, 0.42, '#3f4048', [0, 0.48, 0], undefined, 0.8); if (kunst) { for (let i = 0; i < 4; i++) { const z = -1.35 + i * 0.9; m.art = 'metall'; m.teil(new THREE.CylinderGeometry(0.36, 0.36, 0.68, 30).rotateZ(PI / 2), '#a3abb8', { pos: [0, 0.48, z] }); m.teil(new THREE.TorusGeometry(0.33, 0.045, 8, 30).rotateY(PI / 2), '#c98a50', { pos: [0.34, 0.48, z] }); m.teil(new THREE.TorusGeometry(0.33, 0.045, 8, 30).rotateY(PI / 2), '#c98a50', { pos: [-0.34, 0.48, z] }); for (const s of [-1, 1]) { m.kugel(0.13, GELB, [s * 0.36, 0.48, z], [0.5, 1, 1]); for (let j = 0; j < 5; j++) m.kugel(0.035, '#e6ebf2', [s * 0.345, 0.48 + Math.cos(j * 1.257) * 0.22, z + Math.sin(j * 1.257) * 0.22]); } m.art = undefined; } return; } for (let i = 0; i < 4; i++) { m.rund(0.34, 0.34, 0.68, '#8a8f9b', [0, 0.48, -1.35 + i * 0.9], [0, 0, PI / 2]); m.rund(0.12, 0.12, 0.74, GELB, [0, 0.48, -1.35 + i * 0.9], [0, 0, PI / 2]); } }));
  st.form('kp-glied', () => male((m) => m.kasten(0.7, 0.1, 0.24, '#2c2d34', [0, 0, 0])));
  st.form('kartoffel', () => male((m) => { m.kugel(0.55, '#c79a5b', [0, 0, 0], [1.15, 0.9, 0.95], 0.75); for (const [x, y, z] of [[0.3, 0.3, 0.3], [-0.4, 0.1, 0.3], [0.1, -0.3, 0.4], [-0.2, 0.36, -0.3], [0.5, -0.1, -0.2]]) m.kugel(0.06, '#8a6236', [x, y, z]); }));
  st.form('riesenkuerbis', () => male((m) => { const rippen = kunst ? 12 : 10; for (let i = 0; i < rippen; i++) { const w = i / rippen * PI * 2; m.kugel(0.8, i % 2 ? '#f08a2c' : kunst ? '#e88026' : '#df7c22', [Math.sin(w) * 0.72, 1.0, Math.cos(w) * 0.72], [1, 1.25, 1], kunst ? '#b4501c' : 0.7); } m.rund(0.14, 0.24, 0.6, '#6c8a3a', [0, 2.1, 0], [0.2, 0, 0.1]); for (const s of [-1, 1]) m.teil(new THREE.SphereGeometry(0.5, 8, 5), '#5fa040', { pos: [s * 0.6, 2.0, 0.2], scale: [1, 0.14, 0.7], rot: [0, s, s * 0.2] }); }));

  const w = st.bewege(new THREE.Object3D()); w.userData.form = null; k.scene.add(w); B.wurzel = w; const pose = new THREE.Object3D(); w.add(pose);
  const leib = st.neu('kp-leib', pose), kopf = st.neu('kp-kopf', pose), ke = [st.neu('kp-kette', pose), st.neu('kp-kette', pose)], glieder = [];
  kopf.position.set(0, 1.05, 2.05); ke[0].position.x = 1.62; ke[1].position.x = -1.62; for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const g = st.neu('kp-glied', pose); g.position.x = s * 1.62; glieder.push([g, i / 12]); }
  for (const o of [leib, kopf, ...ke, ...glieder.map((g) => g[0])]) o.userData.immer = true;
  st.setze(w, B.x, B.y, B.z, 0, true);

  const kuerbisse = (d.kuerbisse || [[-7, 3], [7, 3], [-6, -8], [6, -8], [0, 8]]).map(([x, z]) => { const y = k.welt.hoeheBei(x, z), n = st.neu('riesenkuerbis'), s = addCylinder(k.solids, x, z, 1.45, y + 2.1, y - 0.5); n.position.set(x, y, z); n.userData.immer = true; s.luftig = true; return { x, y, z, n, s, da: true, t: 1 }; }); B.kuerbisse = kuerbisse;
  const platzt = (q) => { q.da = false; q.s.off = true; q.n.visible = false; k.klang('rums', q.x, q.z); k.klang('platsch', q.x, q.z); k.partikel.puff('erde', q.x, q.y + 1, q.z, { faktor: 1.8 }); k.partikel.puff('blaetter', q.x, q.y + 1.4, q.z); k.herz(q.x, q.y + 1.2, q.z); };
  const wachse = (n = 99) => { for (const q of kuerbisse.slice(0, n)) if (!q.da) { q.da = true; q.t = 0; q.s.off = false; q.n.visible = true; k.partikel.puff('blaetter', q.x, q.y + 0.4, q.z); } k.klang('erscheint'); };
  let sx = 0, sz = 1, roll = 0, stau = 0; const P = B.werte(PHASEN, { fenster: ['liegt'], warnung: ['zielen'], tempo: ['tempo'] }); B.chancen = ['liegt']; let nochmal = 0;
  // Seine Rennbahn: bis zum ersten Kürbis oder zum Rand. { l, q }
  const strecke = () => { const bx = Math.sin(B.blick), bz = Math.cos(B.blick); let l = 2, q = null; while (l < 30 && !(Math.hypot(B.x + bx * l - B.x0, B.z + bz * l - B.z0) > R + 1.5 && (B.x + bx * l - B.x0) * bx + (B.z + bz * l - B.z0) * bz > 0)) l += 0.5; for (const o of kuerbisse) if (o.da) { const t = (o.x - B.x) * bx + (o.z - B.z) * bz, s = Math.abs((o.x - B.x) * bz - (o.z - B.z) * bx); if (t > 0 && s < 2.2 && t < l + 1) { l = t; q = o; } } return { l, q }; };

  Object.assign(B.zustaende, {
    intro(dt, t, neu) { if (neu) { k.klang('rakete'); B.sage('@kaefer.intro', 3); } B.dreheZu(B.naechster(), dt); if (t > 2.4) B.wechsle('schiessen'); },
    schiessen(dt, t, neu) {
      const p = P(); if (neu) { nochmal = (p.rasen || 1) - 1; k.klang('laden'); } const f = B.naechster(); B.dreheZu(f, dt, 2.2); const n = Math.floor((t - 0.9) / 1.15) + 1;
      if (f && n > B.n && B.n < p.schuss) {
        B.n++; k.klang('schuss', B.x, B.z); const mx = B.x + Math.sin(B.blick) * 1.1, mz = B.z + Math.cos(B.blick) * 1.1; k.partikel.puff('rauch', mx, B.y + 3.4, mz);
        for (let i = 0; i < p.salve; i++) { const a = i * 2.1 + t, q = i ? 2.8 : 0, x = f.body.x + (f.body.vx || 0) * 0.35 + Math.sin(a) * q, z = f.body.z + (f.body.vz || 0) * 0.35 + Math.cos(a) * q; B.wirf('kartoffel', [mx, B.y + 3.3, mz], [x, undefined, z], 1.35 + i * 0.12, { r: 1.25, puff: 'erde' }); }
      }
      if (B.n >= p.schuss && t > 0.9 + p.schuss * 1.15 + 0.7) B.wechsle('zielen');
    },
    zielen(dt, t, neu) { if (neu) { k.klang('surren', B.x, B.z); if (!kuerbisse.some((q) => q.da)) wachse(P().kuerbisse); } B.dreheZu(B.naechster(), dt, 3.2); roll += dt * 9; if ((stau += dt) > 0.1) { stau = 0; k.partikel.puff('staub', B.x - Math.sin(B.blick) * 2, B.y + 0.2, B.z - Math.cos(B.blick) * 2, { zahl: 2 }); } if (t > P().zielen) { sx = Math.sin(B.blick); sz = Math.cos(B.blick); B.wechsle('rammen'); k.klang('rakete', B.x, B.z); } },
    rammen(dt, t) {
      const v = P().tempo * Math.min(1, 0.4 + t * 2); B.x += sx * v * dt; B.z += sz * v * dt; roll += dt * v * 1.2; if ((stau += dt) > 0.07) { stau = 0; k.partikel.puff('staub', B.x - sx * 2, B.y + 0.1, B.z - sz * 2, { zahl: 2 }); }
      for (const q of kuerbisse) if (q.da && Math.hypot(q.x - B.x - sx * 1.4, q.z - B.z - sz * 1.4) < 2.3) { platzt(q); k.wackle(0.5); B.wechsle('liegt'); return; }
      if (Math.hypot(B.x - B.x0, B.z - B.z0) > R && (B.x - B.x0) * sx + (B.z - B.z0) * sz > 0 || t > 3) { B.wechsle('bremst'); k.klang('stottern', B.x, B.z); k.wackle(0.2); }
    },
    bremst(dt, t) { if (t > 0.9) { if (nochmal > 0) { nochmal--; B.wechsle('zielen'); } else { B.verpasse(); B.wechsle('zurueck'); } } },
    liegt(dt, t, neu) { if (neu) { k.klang('rums', B.x, B.z); B.sage('@kaefer.liegt', 2); } if (t > P().liegt) { k.klang('stampfen', B.x, B.z); B.wechsle('zurueck'); } },
    zurueck(dt, t) { roll += dt * 6; if (t > 0.4 && B.geheZu(B.x0, B.z0, dt, 6)) B.wechsle('schiessen'); },
    getroffen(dt, t, neu) { if (neu) { B.vx = B.x; B.vz = B.z; B.sage(B.hp === 2 ? '@kaefer.eins' : '@kaefer.zwei'); k.klang('schraube', B.x, B.z); const n = P().kuerbisse; if (n) { kuerbisse.forEach((q, i) => { if (i >= n && q.da) platzt(q); }); wachse(n); } } const q = Math.min(1, t / 1.3); B.x = B.vx + (B.x0 - B.vx) * q; B.z = B.vz + (B.z0 - B.vz) * q; B.hopp = Math.sin(q * PI) * 2.6; if (q >= 1) { B.hopp = 0; k.wackle(0.3); k.klang('rums', B.x, B.z); k.partikel.puff('staub', B.x, B.y, B.z, { faktor: 1.6 }); B.wechsle('schiessen'); } },
    besiegt(dt, t, neu) { if (neu) { B.sage('@kaefer.besiegt', 4); k.klang('stottern', B.x, B.z); } if (t < 1.4 && Math.random() < 0.25) k.partikel.puff('funken', B.x, B.y + 1.6, B.z); },
  });
  B.immer = (dt) => {
    for (const q of kuerbisse) if (q.da && q.t < 1) q.t = Math.min(1, q.t + dt * 1.4);
    if (B.hp <= 0) return; const offen = B.zustand === 'liegt';
    for (const f of k.figuren) {
      if (!f.dabei || f.wartet || f.getragenVon) continue; const b = f.body, l = Math.hypot(b.x - B.x, b.z - B.z);
      if (offen) { if (B.vonOben(f, B.x, B.y, B.z, 1.7, 1.7)) { B.getroffen(f); return; } } else if (B.zustand !== 'getroffen' && B.vonOben(f, B.x, B.y, B.z, 1.7, 2.6)) { k.klang('schalter', B.x, B.z); continue; }
      if (b.y > B.y + (offen ? 1.5 : 2.6)) continue; const r = 1.95 + b.r; if (l > r || l < 0.01) continue;
      if (offen || B.zustand === 'getroffen' || B.zustand === 'bremst') { b.x = B.x + (b.x - B.x) / l * r; b.z = B.z + (b.z - B.z) / l * r; } else k.schaden(f, B.zustand === 'rammen' ? 15 : d.schaden || 10, B.x, B.z);
    }
  };
  B.zurueck = () => { B.x = B.x0; B.z = B.z0; B.hopp = 0; B.wechsle('schiessen'); };
  B.zeichne = (zeit, dt) => {
    const t = B.zeit, z = B.zustand; let rx = 0, rz = 0, py = B.hopp || 0, kx = 0;
    if (z === 'schiessen') { const q = Math.max(0, 1 - ((t - 0.9 + 1.15) % 1.15) * 3); rx = t > 0.9 ? -0.16 * q : 0; py += t < 0.9 ? Math.abs(Math.sin(t * 9)) * 0.05 : 0; kx = -0.15; }
    else if (z === 'zielen') { rx = -0.1; py += Math.abs(Math.sin(t * 9)) * 0.07; rz = Math.sin(t * 18) * 0.02; kx = 0.2; }
    else if (z === 'rammen') { rx = 0.1; py += Math.abs(Math.sin(roll)) * 0.06; kx = 0.25; } else if (z === 'bremst') rx = 0.22 * Math.max(0, 1 - t * 1.4);
    else if (z === 'liegt') { const q = Math.min(1, t / 0.35); rz = PI * q + Math.sin(t * 9) * 0.07; py += Math.sin(q * PI) * 1.6 + q * 1.9; kx = Math.sin(t * 12) * 0.3; } else if (z === 'besiegt') { const q = Math.min(1, t / 0.5); rz = PI * q; py += Math.sin(q * PI) * 1.2 + q * 1.9; kx = 0.3; }
    else if (z === 'getroffen') { rz = PI * (1 - Math.min(1, t / 0.9)); py += 1.2; } else if (z === 'zurueck' && t < 0.4) { py += Math.sin(t / 0.4 * PI) * 0.8; }
    const n = z === 'liegt' || z === 'besiegt' || z === 'getroffen' ? 1 : Math.min(1, dt * 12); pose.rotation.x += (rx - pose.rotation.x) * n; pose.rotation.z += (rz - pose.rotation.z) * n; pose.position.y = py; kopf.rotation.x += (kx - kopf.rotation.x) * Math.min(1, dt * 10); kopf.position.y = 1.05 + Math.sin(zeit * 3) * 0.03;
    for (const [g, o] of glieder) { const q = ((o + roll * 0.05) % 1 + 1) % 1, l = q * 2; if (l < 1) g.position.set(g.position.x, 0.98, -1.7 + l * 3.4); else g.position.set(g.position.x, -0.02, 1.7 - (l - 1) * 3.4); }
    for (const q of kuerbisse) if (q.da) { const e = 1 - Math.pow(1 - q.t, 3); q.n.scale.setScalar(Math.max(0.01, e) * (1 + (z === 'zielen' ? Math.sin(zeit * 18 + q.x) * 0.012 : 0))); }
    { const s = z === 'zielen' || z === 'rammen' ? strecke() : null; if (z === 'zielen') B.bahn(B.x, B.z, B.blick, s.l, 3.6); for (const q of kuerbisse) q.n.rotation.z = s && s.q === q ? Math.sin(zeit * 15) * 0.07 : 0; if (s && s.q) B.leuchte(s.q.x, s.q.y + 1.1, s.q.z, 1.9); } // roter Streifen, der Kürbis darauf wackelt und leuchtet
    if (z === 'liegt') B.leuchte(B.x, B.y + 1.9, B.z, 1.3); st.setze(w, B.x, B.y, B.z, B.blick);
  };
  return B;
}

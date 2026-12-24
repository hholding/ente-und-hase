// Welt 3: die Mecha-Krake. Sie sitzt im Wasserbecken, acht Blecharme klatschen auf den Ring (rote Streifen warnen).
// Dann friert ihre Düse das Becken zu. Danach ist die Düse offen: ein warmes Ei hineinwerfen. Die Ente hat Wurfeier dabei,
// für den Hasen spült die Eiswelle warme Eier auf den Ring (Aktion: aufheben und werfen).
// Ab Runde 2 schlägt jeder zweite Schlag links und rechts zugleich ein (zange): dazwischen stehen bleiben. Runde 3: Die offene Düse dreht sich langsam weg.
import * as THREE from 'three';
import { male, ton } from '../maler.js';
import { addCylinder, beweglich, versetze } from '../../engine/collision.js';
import { bossBasis, kurz } from './basis.js';
import { kunst, puls as sanft } from '../bau.js';

const PI = Math.PI, BLECH = '#7a6fc0', HELL = '#a99be6', MESSING = '#e8b84a', GLIEDER = 8, LANG = 1.5;
const PHASEN = [{ schlaege: 3, arme: 1, takt: 2.2, warnung: 1.35, offen: 11 }, { schlaege: 4, arme: 2, takt: 1.9, warnung: 1.15, offen: 7.5, zange: 0.32 }, { schlaege: 4, arme: 3, takt: 1.7, warnung: 1, offen: 8, zange: 0.32, dreht: 0.32 }]; // zange, dreht: im Bogenmaß
// Neigung jedes Glieds gegen die Waagerechte (Grad): Ruhe, erhoben, flach auf dem Ring
const RUHE = [82, 78, 66, 40, 0, -45, -90, -140], HOCH = [86, 88, 92, 92, 84, 66, 40, 10], FLACH = [38, 14, 0, -12, -12, -2, 0, 4];

export function krake(d, k) {
  const B = bossBasis(d, k, { name: 'Mecha-Krake', hoehe: 5, start: 'intro' }), st = k.stapel, R0 = d.becken || 8.4, R1 = d.radius || 15, zone = (k.welt.level.wasser || [])[0], wy = zone ? zone.y : B.y0;
  B.y = wy; B.punkt.y = wy; B.y0 = wy;
  st.form('kk-kopf', () => male((m) => {
    m.kugel(2.3, BLECH, [0, 2.5, -0.2], [1, 1.12, 1], 0.7); m.rund(2.15, 2.5, 0.9, ton(BLECH, 0.8), [0, 0.6, -0.1], undefined, 0.8); m.ring(2.32, 0.16, MESSING, [0, 1.15, -0.1], [PI / 2, 0, 0]); for (let i = 0; i < 18; i++) { const w = i / 18 * PI * 2; m.kugel(0.09, '#fff0c0', [Math.sin(w) * 2.42, 0.8, Math.cos(w) * 2.42 - 0.1]); }
    for (let i = 0; i < 9; i++) { const w = i * 0.7 + 2.0; m.kugel(0.2 + (i % 3) * 0.08, HELL, [Math.sin(w) * 1.75, 3.7 + Math.sin(i * 1.7) * 0.5, Math.cos(w) * 1.6 - 0.3], [1, 1, 1]); }
    m.teil(new THREE.TorusGeometry(2.33, 0.07, 6, 30, PI), MESSING, { pos: [0, 2.5, -0.2], rot: [0, PI / 2, 0], scale: [1, 1.12, 1] });
    m.rund(0.16, 0.2, 0.7, MESSING, [0, 5.2, -0.2]); m.kegel(0.3, 0.5, '#e07b3a', [-0.22, 5.7, -0.2]); m.kegel(0.3, 0.5, '#e07b3a', [0.22, 5.7, -0.2]);
    for (const s of [-1, 1]) { m.rund(0.62, 0.62, 0.3, MESSING, [s * 1.0, 3.35, 1.68], [PI / 2 - 0.25, 0, s * -0.35]); m.kugel(0.42, '#241712', [s * 1.03, 3.38, 1.8], [0.95, 1.1, 0.5]); m.kugel(0.13, '#ffffff', [s * 1.03 + 0.12, 3.56, 2.02]); m.kasten(0.95, 0.2, 0.24, ton(BLECH, 0.6), [s * 1.0, 3.98, 1.78], [0.1, 0, s * 0.38]); }
  }));
  // Frost-Düse: Rohr vorn, davor drei Klappen
  st.form('kk-duese', () => male((m) => { m.rund(0.85, 1.05, 1.1, '#8f98a5', [0, 0, 0.3], [PI / 2, 0, 0], 0.8); m.ring(0.85, 0.17, MESSING, [0, 0, 0.88]); m.rund(0.7, 0.7, 0.05, '#2a2140', [0, 0, 0.82], [PI / 2, 0, 0]); for (let i = 0; i < 6; i++) { const w = i * 1.05; m.teil(new THREE.ConeGeometry(0.12, 0.5, 5), '#dff6ff', { pos: [Math.sin(w) * 0.98, Math.cos(w) * 0.98, 0.7], rot: [0.3 * Math.cos(w) + PI / 2, 0, 0], flach: true }); } }));
  st.form('kk-klappe', () => male((m) => { m.teil(new THREE.CircleGeometry(0.74, 12, 0, PI * 2 / 3), '#aab4c4', { pos: [0, 0, 0] }); m.teil(new THREE.CircleGeometry(0.5, 12, 0.3, PI * 2 / 3 - 0.6), '#8f98a5', { pos: [0, 0, 0.012] }); }), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  st.form('kk-glut', () => male((m) => { m.kugel(0.62, '#ffb03a', [0, 0, 0], [1, 1, 0.3]); m.kugel(0.36, '#fff0b0', [0, 0, 0.1], [1, 1, 0.4]); }), new THREE.MeshBasicMaterial({ vertexColors: true }));
  st.form('kk-glied', () => male((m) => { m.teil(new THREE.CylinderGeometry(0.4, 0.46, LANG * 1.04, 12), BLECH, { pos: [0, 0, LANG / 2], rot: [PI / 2, 0, 0], unten: 0.72 }); if (kunst) for (const z of [0, LANG]) m.teil(new THREE.SphereGeometry(0.425, 20, 14), ton(BLECH, 0.94), { pos: [0, 0, z], unten: 0.72 }); m.ring(0.46, 0.1, MESSING, [0, 0, 0.05]); for (const z of [0.4, 0.95]) { m.rund(0.21, 0.25, 0.12, '#ffb0c8', [0, -0.42, z]); m.rund(0.1, 0.1, 0.13, '#d86a94', [0, -0.43, z]); } }));
  st.form('kk-spitze', () => male((m) => { m.teil(new THREE.ConeGeometry(0.42, LANG * 1.1, 12), ton(BLECH, 1.1), { pos: [0, 0, LANG / 2], rot: [PI / 2, 0, 0] }); m.ring(0.44, 0.09, MESSING, [0, 0, 0.05]); }));
  st.form('kk-streifen', () => male((m) => { m.teil(new THREE.PlaneGeometry(1.9, R1 - R0 + 1), '#e5383b', { pos: [0, 0, (R0 + R1) / 2], rot: [-PI / 2, 0, 0] }); }), (kunst ? kunst.warnung : (m) => m)(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.45, depthWrite: false })));
  st.form('kk-eis', () => male((m) => { m.rund(R0 + 0.3, R0, 0.5, '#d4f2ff', [0, -0.24, 0]); for (let i = 0; i < 26; i++) { const w = i * 2.4, q = 3 + (i * 0.37 % 1) * (R0 - 3.4); m.teil(new THREE.PlaneGeometry(0.08, 1.2 + (i % 4) * 0.5), i % 2 ? '#a9dcf2' : '#ffffff', { pos: [Math.sin(w) * q, 0.015, Math.cos(w) * q], rot: [-PI / 2, 0, i] }); } for (let i = 0; i < 14; i++) { const w = i / 14 * PI * 2; m.teil(new THREE.ConeGeometry(0.3, 0.9 + (i % 3) * 0.4, 5), '#e8faff', { pos: [Math.sin(w) * 2.9, 0.4, Math.cos(w) * 2.9], rot: [Math.cos(w) * 0.4, 0, -Math.sin(w) * 0.4], flach: true }); } }));
  st.form('warmesei', () => male((m) => { m.kugel(0.3, '#ffcf6a', [0, 0.32, 0], [0.86, 1.14, 0.86], '#ff9a4a'); m.kugel(0.08, '#fff6d0', [-0.1, 0.48, 0.2]); }));
  st.form('frosthauch', () => male((m) => { m.brocken(0.3, '#dff6ff', [0, 0, 0]); }));

  const w = st.bewege(new THREE.Object3D()); w.userData.form = null; k.scene.add(w); B.wurzel = w; const pose = new THREE.Object3D(); w.add(pose);
  const kopf = st.neu('kk-kopf', pose), duese = st.neu('kk-duese', pose), glut = st.neu('kk-glut', duese), klappen = [0, 1, 2].map(() => st.neu('kk-klappe', duese)); duese.position.set(0, 1.95, 2.0); glut.position.z = 0.8; for (const o of [kopf, duese, glut, ...klappen]) o.userData.immer = true;
  klappen.forEach((o, i) => { o.rotation.order = 'ZYX'; o.rotation.z = i * PI * 2 / 3; o.position.z = 0.93; }); st.setze(w, B.x, B.y, B.z, 0, true);
  const arme = Array.from({ length: 8 }, (_, i) => ({ w: (i + 0.5) / 8 * PI * 2, w0: (i + 0.5) / 8 * PI * 2, hoch: 0, flach: 0, z: 'ruhe', t: 0, n: Array.from({ length: GLIEDER }, (_, j) => { const n = st.neu(j === GLIEDER - 1 ? 'kk-spitze' : 'kk-glied'); n.userData.immer = true; n.rotation.order = 'YXZ'; n.scale.setScalar(1.12 - j * 0.075); return n; }), m: null }));
  addCylinder(k.solids, B.x, B.z, 2.7, wy + 5, wy - 5).glatt = true;
  const eisN = st.neu('kk-eis'); eisN.userData.immer = true; eisN.visible = false; const eis = beweglich(k.solids, addCylinder(k.solids, B.x, B.z, R0 + 0.3, wy + 0.06, wy - 0.4)); eis.belag = 'eis'; eis.off = true; let frost = 0;
  const eier = []; let offen = 0, kipp = 0; const P = B.werte(PHASEN, { fenster: ['offen'], warnung: ['takt', 'warnung'], tempo: ['dreht'] }), mund = () => ({ x: B.x + Math.sin(B.blick) * 2.9, y: B.y + 1.95, z: B.z + Math.cos(B.blick) * 2.9 });

  const friere = (an) => { eis.off = !an; if (zone) zone.zu = an; if (an) for (const f of k.figuren) if (f.dabei) { const b = f.body, l = Math.hypot(b.x - B.x, b.z - B.z); if (l < R0 && b.y < wy + 0.4) { b.y = wy + 0.1; const q = (R0 + 2.4 - l) / 0.75; f.schleudere(2.2, (b.x - B.x) / (l || 1) * q, (b.z - B.z) / (l || 1) * q, 0.7); k.klang('eisbruch', b.x, b.z); } } };
  const weg = (e) => { const i = eier.indexOf(e); if (i >= 0) eier.splice(i, 1); st.entferne(e.n); };
  const spuele = () => { for (let i = 0; i < 4; i++) { const a = B.blick + PI / 4 + i * PI / 2 + 0.2, x = B.x + Math.sin(a) * (R0 + 2.6), z = B.z + Math.cos(a) * (R0 + 2.6), n = st.neu('warmesei'); n.userData.immer = true; eier.push({ n, x, z, y: k.boden(x, z, wy + 3), t: -i * 0.12 }); k.partikel.puff('blase', x, wy + 0.8, z, { zahl: 5 }); } };
  // Arme aussuchen: der erste schlägt dahin, wo jemand steht, die anderen daneben
  const hole = () => { const p = P(), leute = k.figuren.filter((f) => f.dabei && !f.wartet), frei = arme.filter((a) => a.z === 'ruhe'), gew = []; const zange = p.zange && B.n % 2 === 0; for (let i = 0; i < p.arme && frei.length; i++) { const f = leute[(zange ? i >> 1 : i) % leute.length], ziel = zange && f ? Math.atan2(f.body.x - B.x, f.body.z - B.z) + (i % 2 ? -p.zange : p.zange) : f ? Math.atan2(f.body.x + (f.body.vx || 0) * 0.3 - B.x, f.body.z + (f.body.vz || 0) * 0.3 - B.z) + (i >= leute.length ? (i % 2 ? 0.55 : -0.55) * (1 + Math.floor(i / 2)) : 0) : k.zufall() * 6.28; frei.sort((a, b) => Math.abs(kurz(a.w0 - ziel)) - Math.abs(kurz(b.w0 - ziel))); const a = frei.shift(); a.ziel = a.w0 + Math.max(-0.75, Math.min(0.75, kurz(ziel - a.w0))); a.z = 'hoch'; a.t = 0; a.m = st.neu('kk-streifen'); a.m.userData.immer = true; a.m.position.set(B.x, (d.ring || 0) + 0.07, B.z); a.m.rotation.y = a.ziel; gew.push(a); } if (gew.length) k.klang('surren', B.x, B.z); };

  let wegRichtung = 1; B.chancen = ['offen']; const vorn = (o) => !P().dreht || Math.abs(kurz(Math.atan2(o.x - B.x, o.z - B.z) - B.blick)) < 1.15; // von hinten trifft niemand in die Düse
  Object.assign(B.zustaende, {
    intro(dt, t, neu) { if (neu) { k.klang('welle'); B.sage('@krake.intro', 3); } B.dreheZu(B.naechster(), dt); if (t > 2.6) B.wechsle('klatschen'); },
    klatschen(dt, t) { const p = P(); B.dreheZu(B.naechster(), dt, 1.6); if (B.n < p.schlaege && t > 0.5 + B.n * p.takt) { B.n++; hole(); } if (B.n >= p.schlaege && t > 0.5 + p.schlaege * p.takt + 1.2) B.wechsle('strahl'); },
    // Backen aufblasen, dann friert das Becken von der Mitte nach außen zu
    strahl(dt, t, neu) {
      if (neu) { k.klang('laden', B.x, B.z); B.sage('@krake.strahl', 1.6); } if (t > 1.3) { const o = Math.min(1, (t - 1.3) / 1.1); if (B.n === 0) { B.n = 1; k.klang('frost', B.x, B.z); if (B.phase > 0) B.welle(7, { x: B.x, z: B.z, y: d.ring || 0, r: R0, max: R1 + 2 }); if (B.phase > 1) B.welle(7, { x: B.x, z: B.z, y: d.ring || 0, r: R0 - 6, max: R1 + 2 }); }
        frost = o; B.blick += dt * 4.5 * (1 - o); if (Math.random() < 0.7) { const m = mund(); k.partikel.puff('eis', m.x + Math.sin(B.blick) * Math.random() * 4, wy + 0.5, m.z + Math.cos(B.blick) * Math.random() * 4, { zahl: 2 }); } if (o >= 1) { friere(true); spuele(); k.wackle(0.25); B.wechsle('offen'); } }
    },
    offen(dt, t, neu) { if (neu) { B.sage('@krake.offen', 2.2); wegRichtung = k.zufall() < 0.5 ? 1 : -1; } if (P().dreht && t > 1) B.blick += wegRichtung * P().dreht * dt; else B.dreheZu(B.naechster(), dt, 1.1); if (Math.random() < 0.12) { const m = mund(); k.partikel.puff('rauch', m.x, m.y + 0.3, m.z, { zahl: 1 }); } if (t > P().offen) { B.wechsle('tauen'); } },
    tauen(dt, t, neu) { if (neu) { k.klang('eisbruch', B.x, B.z); friere(false); for (const e of eier.slice()) { k.partikel.puff('blase', e.x, e.y + 0.4, e.z); weg(e); } } frost = Math.max(0, 1 - t / 0.8); if (t > 1.1) B.wechsle('klatschen'); },
    getroffen(dt, t, neu) { if (neu) { B.sage(B.hp === 2 ? '@krake.eins' : '@krake.zwei'); k.klang('schraube', B.x, B.z); k.partikel.puff('rauch', B.x, B.y + 4, B.z, { faktor: 2 }); for (const e of eier.slice()) weg(e); } kipp = Math.sin(t * 16) * 0.12 * Math.max(0, 1 - t / 1.6); if (t > 1.8) { kipp = 0; B.wechsle('tauen'); } },
    besiegt(dt, t, neu) { if (neu) { B.sage('@krake.besiegt', 4); k.klang('stottern', B.x, B.z); for (const a of arme) { a.z = 'ruhe'; if (a.m) { st.entferne(a.m); a.m = null; } } } if (t < 2 && Math.random() < 0.3) k.partikel.puff('funken', B.x + Math.sin(t * 9) * 2, B.y + 3, B.z + Math.cos(t * 7) * 2); },
  });
  B.immer = (dt) => {
    const p = P();
    for (const a of arme) {
      a.t += dt; const soll = a.z === 'ruhe' ? a.w0 : a.ziel; a.w += kurz(soll - a.w) * Math.min(1, dt * 5);
      if (a.z === 'hoch') { a.hoch = Math.min(1, a.hoch + dt * 2.6); if (a.t > p.warnung) { a.z = 'schlag'; a.t = 0; } }
      else if (a.z === 'schlag') { a.flach = Math.min(1, a.t / 0.16); if (a.t >= 0.16) {
        a.z = 'liegt'; a.t = 0; k.klang('rums', B.x + Math.sin(a.w) * 11, B.z + Math.cos(a.w) * 11); k.wackle(0.35); if (a.m) { st.entferne(a.m); a.m = null; } const s = Math.sin(a.w), c = Math.cos(a.w); for (let r = R0; r < R1; r += 1.6) k.partikel.puff('staub', B.x + s * r, (d.ring || 0) + 0.2, B.z + c * r, { zahl: 3 }); k.partikel.puff('spritzer', B.x + s * (R0 - 1), wy + 0.2, B.z + c * (R0 - 1));
        for (const f of k.figuren) { if (!f.dabei || f.wartet) continue; const x = f.body.x - B.x, z = f.body.z - B.z, l = x * s + z * c, q = x * c - z * s; if (l > 3 && l < R1 + 0.4 && Math.abs(q) < 1.05 && f.body.y < (d.ring || 0) + 1.5) k.schaden(f, 15, B.x + s * l - c * Math.sign(q || 1) * 0.1, B.z + c * l + s * Math.sign(q || 1) * 0.1); }
      } }
      else if (a.z === 'liegt') { if (a.t > 0.75) { a.z = 'zurueck'; a.t = 0; } }
      else if (a.z === 'zurueck') { a.flach = Math.max(0, a.flach - dt * 1.7); a.hoch = Math.max(0, a.hoch - dt * 1.3); if (a.flach <= 0 && a.hoch <= 0) a.z = 'ruhe'; }
    }
    offen += ((B.zustand === 'offen' ? 1 : 0) - offen) * Math.min(1, dt * 9); versetze(eis, B.x, B.z, wy + 0.06);
    for (const e of eier) e.t += dt;
  };
  const trifft = (wer) => { if (B.zustand !== 'offen') return false; const m = mund(); k.partikel.puff('feuer', m.x, m.y, m.z); k.partikel.puff('rauch', m.x, m.y, m.z, { faktor: 1.6 }); k.klang('knall', B.x, B.z); B.getroffen(wer); return true; };
  B.treffer = (art, x, y, z, wer) => { if (art !== 'ei') return false; const m = mund(); if (Math.hypot(x - m.x, y - m.y, z - m.z) < 1.35) { if (trifft(wer)) return true; k.klang('schalteraus', x, z); return true; } if (Math.hypot(x - B.x, z - B.z) < 2.6 && y < B.y + 5) { k.klang('schalteraus', x, z); return true; } return false; };
  B.ziele = (fn) => { if (B.zustand === 'offen') { const m = mund(); fn(m.x, m.y, m.z, 1.2); } };
  // Warmes Ei vom Boden: aufheben und gleich in die Düse werfen
  B.nutzbar = (g) => (B.zustand === 'offen' && vorn(g.body) && eier.some((e) => Math.hypot(e.x - g.body.x, e.z - g.body.z) < 1.5 && Math.abs(e.y - g.body.y) < 1.4) ? 'Warmes Ei werfen' : null);
  B.nutze = (g) => { const e = eier.reduce((a, c) => (!a || Math.hypot(c.x - g.body.x, c.z - g.body.z) < Math.hypot(a.x - g.body.x, a.z - g.body.z) ? c : a), null); if (!e) return; const m = mund(); weg(e); g.blick = Math.atan2(m.x - g.body.x, m.z - g.body.z); g.zeige('wurf', 0.35); k.klang('wurf', g.body.x, g.body.z); const s = B.wirf('warmesei', [g.body.x, g.body.y + 1, g.body.z], [m.x, m.y - 0.3, m.z], 0.75, { schaden: 0, marke: false, puff: 'eis', klang: 'eitreffer', aufschlag: () => { if (!trifft(g)) k.klang('schalteraus', B.x, B.z); } }); void s; };
  B.zurueck = () => { friere(false); frost = 0; for (const e of eier.slice()) weg(e); for (const a of arme) { a.z = 'ruhe'; a.hoch = a.flach = 0; if (a.m) { st.entferne(a.m); a.m = null; } } B.wechsle('klatschen'); };
  B.besiegt = () => { friere(true); for (const e of eier.slice()) weg(e); };
  B.zeichne = (zeit) => {
    const tot = B.zustand === 'besiegt', sink = tot ? Math.min(1, B.zeit / 1.6) : 0, puls = B.zustand === 'strahl' && B.zeit < 1.3 ? Math.sin(B.zeit / 1.3 * PI / 2) * 0.1 : 0;
    pose.position.y = Math.sin(zeit * 1.6) * 0.12 - 0.5 - sink * 0.9; pose.rotation.z = kipp + sink * 0.28; pose.scale.set(1 + puls, 1 - puls * 0.4, 1 + puls); st.setze(w, B.x, B.y, B.z, B.blick);
    klappen.forEach((o) => { o.rotation.x = 0; o.scale.setScalar(1 - offen * 0.86 - (B.zustand === 'strahl' ? 0.4 : 0)); o.visible = offen < 0.93; }); glut.visible = offen > 0.2; glut.scale.setScalar(0.8 + Math.sin(zeit * 9) * 0.12); st.farbe(kopf, frost > 0.5 && !tot ? '#dcecff' : null);
    eisN.visible = frost > 0.02 || tot; eisN.position.set(B.x, wy + 0.05 - (tot ? 0 : 1 - frost) * 0.3, B.z); const q = tot ? 1 : 0.3 + 0.7 * frost; eisN.scale.set(q, 1, q);
    for (let i = 0; i < 8; i++) {
      const a = arme[i], s = Math.sin(a.w), c = Math.cos(a.w), h = a.hoch * a.hoch * (3 - 2 * a.hoch), f = a.flach; let r = 3.1, y = wy - 0.7 - sink * 0.8;
      for (let j = 0; j < GLIEDER; j++) { const wackel = (1 - f) * (1 - (B.zustand === 'offen' ? 0.8 : 0)) * Math.sin(zeit * 1.7 + i * 1.3 - j * 0.55) * 9, ru = RUHE[j] * (tot ? 1 - sink * 0.75 : 1), g = (ru + (HOCH[j] - ru) * h) * (1 - f) + FLACH[j] * f + wackel, p = g * PI / 180, sk = 1.12 - j * 0.075, l = LANG * sk, n = a.n[j]; n.position.set(B.x + s * r, y, B.z + c * r); n.rotation.set(-p, a.w, 0); r += Math.cos(p) * l; y += Math.sin(p) * l; }
      if (a.m) { const v = Math.min(1, a.t * 3); a.m.scale.set(v, 1, a.z === 'schlag' ? 1 : 0.7 + 0.3 * sanft(a.t)); a.m.visible = true; }
    }
    if (B.zustand === 'offen') { const m = mund(); B.leuchte(m.x, m.y, m.z, 1.05); B.leuchteWerfer(); for (const e of eier) if (e.t > 0.4 && vorn(e)) B.leuchte(e.x, e.y + 0.5, e.z, 0.62); } // Düse und warme Eier leuchten gleich
    for (const e of eier) { const v = Math.max(0, Math.min(1, e.t / 0.4)); e.n.visible = e.t > 0; e.n.position.set(e.x, e.y + Math.sin(v * PI) * 1.2 + Math.abs(Math.sin(zeit * 3 + e.x)) * 0.12, e.z); e.n.rotation.y = zeit * 2; e.n.scale.setScalar(0.3 + v * 1.1); }
  };
  B.eier = eier; B.arme = arme; B.mund = mund; B.vorn = vorn;
  return B;
}

// Dinge in der Piratenbucht (Welt 5): schwimmende Fässer, Ladekran, Leuchtfeuer.
import * as THREE from 'three';
import { addBox, addCylinder, beweglich, versetze } from '../engine/collision.js';
import { male, ton } from './maler.js';
import { kunst } from './bau.js';
import { HOLZ, HOLZ_HELL, HOLZ_DUNKEL } from './stile.js';
import { DINGE } from './dinge.js';

const PI = Math.PI, EISEN = '#4d5468', SEIL = '#e2c58c';
Object.assign(DINGE, {
  // Liegendes Riesenfass auf dem Wasser. Wer draufsteht, drückt es langsam unter. quer: Achse entlang z. bis [x, z]: treibt hin und her (tempo)
  schwimmfass(d, k) {
    const st = k.stapel, l = d.l || 2.9, r = d.r || 1.15, w = k.welt.wasserAn(d.x, d.z), y0 = (w ? w.y : 0) + 0.72, quer = !!d.quer;
    st.form('sfass' + l + r, () => male((m) => { const n = 6; for (let i = 0; i < n; i++) { const a = i / n * 2 - 1, b = (i + 1) / n * 2 - 1, R = (q) => r * (1 - q * q * 0.2); m.teil(new THREE.CylinderGeometry(R(b), R(a), l / n + 0.01, 18, 1), i % 2 ? '#b9763f' : '#c08048', { pos: [(a + b) / 2 * l / 2, -r, 0], rot: [0, 0, -PI / 2] }); } for (const q of [-0.86, -0.4, 0.4, 0.86]) m.teil(new THREE.TorusGeometry(r * (1 - q * q * 0.2) + 0.01, 0.09, 8, 24), EISEN, { pos: [q * l / 2, -r, 0], rot: [0, PI / 2, 0], scale: [1, 1, 1.5] }); for (const s of [-1, 1]) m.rund(r * 0.74, r * 0.74, 0.06, '#8f5a30', [s * (l / 2 - 0.06), -r, 0], [0, 0, PI / 2]); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.3; m.balken([-l * 0.44, -r + Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86], [-0.02, -r + Math.cos(a) * r * 1.004, Math.sin(a) * r * 1.004], 0.02, '#96602f', 0.05); m.balken([0.02, -r + Math.cos(a) * r * 1.004, Math.sin(a) * r * 1.004], [l * 0.44, -r + Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86], 0.02, '#96602f', 0.05); } m.rund(0.14, 0.14, 0.1, HOLZ_DUNKEL, [0, 0.01, 0]); }));
    const n = st.bewege(st.neu('sfass' + l + r)), s = beweglich(k.solids, addBox(k.solids, d.x, d.z, quer ? 1.7 : l, quer ? l : 1.7, y0, y0 - 1.2)); s.luftig = true; s.unsicher = true; s.glatt = true;
    let tief = 0, x = d.x, z = d.z, last = 0, roll = 0, t = (d.versatz || 0) * 6.28, war = false; const P = [x, y0, z]; n.rotation.order = 'YXZ'; const L = d.bis ? Math.hypot(d.bis[0] - d.x, d.bis[1] - d.z) : 0; st.setze(n, x, y0, z, quer ? PI / 2 : 0, true);
    return {
      x: d.x, y: y0, z: d.z, d, solid: s, get ort() { return P; },
      step(dt) {
        t += dt; const wer = k.figuren.filter((g) => g.dabei && !g.wartet && g.body.grounded && g.body.auf === s); last = wer.length;
        if (last && !war) { k.klang('platsch', x, z); k.partikel.puff('blase', x, y0 - 0.7, z, { zahl: 5 }); tief += 0.1; } war = !!last;
        tief = last ? Math.min(1.7, tief + (d.sinkt === undefined ? 0.3 : d.sinkt) * dt * (0.6 + 0.4 * last)) : Math.max(0, tief - 0.9 * dt);
        if (L) { const q = 0.5 - 0.5 * Math.cos(t * (d.tempo || 1.2) * PI / L); x = d.x + (d.bis[0] - d.x) * q; z = d.z + (d.bis[1] - d.z) * q; }
        const y = y0 - tief + Math.sin(t * 1.4 + d.x) * 0.05; P[0] = x; P[1] = y; P[2] = z; versetze(s, x, z, y); st.setze(n, x, y, z, quer ? PI / 2 : 0);
      },
      bild(zeit) { roll += ((last ? Math.sin(zeit * 5) * 0.09 : Math.sin(zeit * 1.2 + d.z) * 0.12) - roll) * 0.1; n.rotation.x = roll; n.rotation.z = Math.sin(zeit * 0.9 + d.x) * 0.03; },
    };
  },
  // Ladekran: Am Hebelpult (pult [x, z]) schwenkt eine Figur den Ausleger mit dem Stick, die andere fährt auf der Plattform mit.
  // Der Ausleger dreht von Winkel "von" nach "nach" (Grad, 0 = Süden, 90 = Osten) und hebt dabei von Höhe "tief" auf "hoch". arm: Länge
  kran(d, k) {
    const st = k.stapel, y = k.y(d), A = d.arm || 7, W0 = d.von * PI / 180, W1 = d.nach * PI / 180, H = d.mast || d.hoch - y + 4.4, [px, pz] = d.pult, py = k.welt.hoeheBei(px, pz), m = k.welt.maler, BR = d.b || 2.3;
    m.ab(d.x, y, d.z); m.rund(1.0, 1.25, 0.6, '#b9b2a3', [0, 0.1, 0], undefined, 0.7); m.rund(0.34, 0.46, H, HOLZ, [0, H / 2, 0], undefined, 0.75); for (let i = 1; i < 6; i++) m.ring(0.42, 0.08, i % 2 ? EISEN : SEIL, [0, i * H / 6, 0], [PI / 2, 0, 0]); for (let i = 0; i < 4; i++) { const w = i * PI / 2 + 0.78; m.balken([Math.sin(w) * 1.3, 0, Math.cos(w) * 1.3], [0, 2.4, 0], 0.22, HOLZ_DUNKEL); }
    m.ab(px, py, pz, Math.atan2(px - d.x, pz - d.z)); m.rundkasten(1.5, 0.75, 0.7, 0.08, HOLZ, [0, 0.38, -0.5], undefined, 0.8); m.kasten(1.6, 0.1, 0.8, HOLZ_DUNKEL, [0, 0.78, -0.5]); m.rund(0.62, 0.62, 0.06, '#5b8fc0', [0, 0.03, 0.55]); m.ring(0.62, 0.05, '#fff4d8', [0, 0.06, 0.55], [PI / 2, 0, 0]); m.ab();
    const kasten = addCylinder(k.solids, d.x, d.z, 0.5, y + H, y - 0.5); kasten.luftig = true; kasten.glatt = true;
    st.form('kranarm' + A, () => male((q) => { q.balken([0, 0, -1.6], [0, 0, A + 0.4], 0.34, HOLZ, 0.34); q.balken([0, 1.5, 0], [0, 0.1, A], 0.08, SEIL, 0.08, true); q.balken([0, 1.5, 0], [0, 0.1, -1.5], 0.08, SEIL, 0.08, true); q.rund(0.16, 0.2, 1.7, HOLZ_DUNKEL, [0, 0.8, 0]); for (let i = 0; i < A; i++) q.balken([0, 0.126, i], [0, 0.126, i + 0.9], 0.1, i % 2 ? '#d9483f' : '#fbf3e4', 0.36); q.rundkasten(0.9, 0.9, 0.9, 0.1, '#7d7a80', [0, -0.35, -1.5]); q.teil(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 16), EISEN, { pos: [0, -0.2, A], rot: [0, 0, PI / 2] }); }));
    st.form('kranplatte' + BR, () => male((q) => { for (let i = 0; i < 6; i++) q.kasten(BR, 0.16, BR / 6 * 0.92, ton(HOLZ_HELL, i % 2 ? 1 : 0.9), [0, -0.08, -BR / 2 + (i + 0.5) * BR / 6]); for (const s of [-1, 1]) { q.kasten(0.18, 0.2, BR, HOLZ_DUNKEL, [s * BR * 0.42, -0.24, 0]); for (const z of [-1, 1]) q.balken([s * BR * 0.46, 0, z * BR * 0.46], [0, 2.3, 0], 0.07, SEIL, 0.07, true); } q.ring(0.18, 0.07, EISEN, [0, 2.4, 0]); }));
    st.form('kranseil', () => male((q) => q.rund(0.05, 0.05, 1, SEIL, [0, 0.5, 0]))); st.form('hebel5', () => male((q) => { q.balken([0, 0, 0], [0, 0.9, 0], 0.09, EISEN, 0.09, true); q.kugel(0.14, '#e2574a', [0, 0.95, 0]); }));
    const arm = st.neu('kranarm' + A), seil = st.neu('kranseil'), hebel = st.neu('hebel5'), pl = st.bewege(st.neu('kranplatte' + BR)); arm.position.set(d.x, y + H, d.z); hebel.position.set(d.x + (px - d.x) - Math.sin(Math.atan2(px - d.x, pz - d.z)) * 0.5, py + 0.8, pz - Math.cos(Math.atan2(px - d.x, pz - d.z)) * 0.5);
    const lage = (t) => { const w = W0 + (W1 - W0) * t, e = Math.min(1, t * 1.5), h = d.tief + (d.hoch - d.tief) * e * e * (3 - 2 * e); return [d.x + Math.sin(w) * A, h, d.z + Math.cos(w) * A, w]; };
    let P = lage(0), t = 0, v = 0, soll = 0, wer = null, ruhe = 0, tick = 0; const s = beweglich(k.solids, addBox(k.solids, P[0], P[2], BR, BR, P[1], P[1] - 0.35)); s.luftig = true; s.glatt = true; st.setze(pl, P[0], P[1], P[2], P[3], true);
    const griff = {
      fuehre(g, dt, wx, wz) { const b = g.body; b.x = px + (px - d.x) / Math.hypot(px - d.x, pz - d.z) * 0.55; b.z = pz + (pz - d.z) / Math.hypot(px - d.x, pz - d.z) * 0.55; b.y = py; b.vx = b.vy = b.vz = 0; b.grounded = true; g.blick = Math.atan2(d.x - b.x, d.z - b.z); const w = P[3], r = Math.sign(W1 - W0); soll = Math.max(-1, Math.min(1, (wx * Math.cos(w) - wz * Math.sin(w)) * r * 1.3)); if (Math.abs(wx) + Math.abs(wz) < 0.15) soll = 0; if (g.warDuck) g.lasseLos(0, 0, 0); },
      absprung(g) { g.lasseLos(0, 5, 0); }, los() { wer = null; soll = 0; },
    };
    return {
      x: px, y: py, z: pz, d, solid: s, kran: true, get ort() { return P; }, get fahrt() { return t; },
      nutzbar(g) { return !wer && !g.traegt && g.modus === 'normal' && g.body.grounded && Math.hypot(g.body.x - px, g.body.z - pz) < 1.7 && Math.abs(g.body.y - py) < 1 ? 'Kran steuern' : null; },
      nutze(g) { wer = g; g.modus = 'griff'; g.griff = griff; k.klang('greifen', px, pz); k.sage({ x: px, y: py, z: pz }, 2.4, 'Ladekran', 'Stick: Ausleger schwenken. Springen: loslassen.', 3); },
      step(dt) {
        if (wer && wer.griff !== griff) { wer = null; soll = 0; } const drauf = k.figuren.some((g) => g.dabei && g.body.grounded && g.body.auf === s); ruhe = wer || drauf || t <= 0 ? 0 : ruhe + dt; const z = wer ? soll * 0.2 : ruhe > 5 ? -0.2 : 0; // ohne Kranführer und leer: zurück zum Anfang
        v += (z - v) * Math.min(1, dt * 4); const alt = t; t = Math.max(0, Math.min(1, t + v * dt)); if (t === alt) v = 0; else if ((tick += Math.abs(t - alt)) > 0.045) { tick = 0; k.klang('tick', P[0], P[2]); } if (alt < 1 && t >= 1) k.klang('schalter', P[0], P[2]); if (d.setzt && wer && drauf && t >= 1) k.setze(d.setzt, true);
        P = lage(t); versetze(s, P[0], P[2], P[1]); st.setze(pl, P[0], P[1], P[2], P[3]);
      },
      bild(zeit) { arm.rotation.y = pl.rotation.y; const h = pl.position.y + 2.4, o = y + H - 0.4; seil.position.set(pl.position.x, h, pl.position.z); seil.scale.set(1, Math.max(0.1, o - h), 1); hebel.rotation.z = -v * 3 + Math.sin(zeit * 18) * (Math.abs(v) > 0.02 ? 0.03 : 0); },
    };
  },
  // Leuchtfeuer: zwei Lichtkegel, die sich drehen (y: Höhe der Lampe)
  leuchtfeuer(d, k) {
    const l = d.l || 26, g = new THREE.CylinderGeometry(0.5, 3.2, l, 20, 1, true).translate(0, -l / 2, 0).rotateX(-PI / 2), n = g.attributes.position.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const q = Math.max(0, 1 - g.attributes.position.getZ(i) / l); c.set([1, 0.86, 0.45, q * q * 0.2], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(c, 4));
    const mat = kunst ? kunst.lichtkegel() : new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), o = new THREE.Group(); for (const w of [0, PI]) { const q = new THREE.Mesh(g, mat); q.rotation.y = w; q.name = 'licht'; o.add(q); } o.position.set(d.x, d.y, d.z); k.scene.add(o);
    return { x: d.x, y: d.y, z: d.z, d, bild(zeit) { o.rotation.y = zeit * 0.6; } };
  },
});

// Dinge in Fuchsopolis (Welt 8): fernsteuerbare Drohne, Fuchs-Untertassen, Lichtsäule über dem Frostomat, Lautsprecher.
import * as THREE from 'three';
import { addBox, addCylinder, beweglich, versetze } from '../engine/collision.js';
import { male, ton } from './maler.js';
import { DINGE } from './dinge.js';

const PI = Math.PI, METALL = '#c3cbdc', DUNKEL = '#4b4f70', BLAU = '#5ff0ff', PINK = '#ff62c8';
function untertasse(m, r, f) { m.rund(r * 0.62, r, 0.24, METALL, [0, -0.12, 0]); m.rund(r, r * 0.5, 0.42, DUNKEL, [0, -0.44, 0], undefined, 0.75); m.ring(r * 0.99, 0.09, f, [0, -0.24, 0], [PI / 2, 0, 0]); for (let i = 0; i < 10; i++) { const w = i / 10 * PI * 2; m.kugel(0.1, i % 2 ? '#ffe08a' : f, [Math.sin(w) * r * 0.78, -0.5, Math.cos(w) * r * 0.78]); } m.rund(r * 0.3, r * 0.16, 0.26, f, [0, -0.72, 0]); }
Object.assign(DINGE, {
  // Drohne: Am Pult (pult [x, z]) fliegt eine Figur die Plattform mit dem Stick frei im gebiet [x0, z0, x1, z1], die andere fährt mit. Bleibt sie leer, kommt sie heim
  drohne(d, k) {
    const st = k.stapel, h = d.h || 0, [px, pz] = d.pult, py = k.welt.hoeheBei(px, pz), m = k.welt.maler, [x0, z0, x1, z1] = d.gebiet, R = d.r || 1.5, T = d.tempo || 4.4;
    m.ab(px, py, pz, (d.dreh || 0) * PI / 180); m.rundkasten(1.5, 0.8, 0.7, 0.08, DUNKEL, [0, 0.4, -0.55], undefined, 0.8); m.teil(new THREE.BoxGeometry(1.4, 0.1, 0.8), METALL, { pos: [0, 0.85, -0.55], rot: [0.3, 0, 0] }); m.teil(new THREE.BoxGeometry(0.9, 0.04, 0.4), BLAU, { pos: [0, 0.94, -0.6], rot: [0.3, 0, 0] }); m.kugel(0.13, PINK, [0.48, 1.02, -0.45]); m.rund(0.62, 0.62, 0.06, '#5b8fc0', [0, 0.03, 0.5]); m.ring(0.62, 0.05, '#fff4d8', [0, 0.06, 0.5], [PI / 2, 0, 0]); m.ab(); const w0 = (d.dreh || 0) * PI / 180, stx = px + Math.sin(w0) * 0.5, stz = pz + Math.cos(w0) * 0.5, kasten = addCylinder(k.solids, px - Math.sin(w0) * 0.55, pz - Math.cos(w0) * 0.55, 0.55, py + 0.9, py - 0.3); kasten.luftig = true;
    st.form('drohne' + R, () => male((q) => { untertasse(q, R, BLAU); q.ring(R * 0.5, 0.06, '#ffe08a', [0, 0.02, 0], [PI / 2, 0, 0]); for (const w of [0.78, 2.35, 3.93, 5.5]) { q.balken([Math.sin(w) * R * 0.8, -0.2, Math.cos(w) * R * 0.8], [Math.sin(w) * R * 1.4, 0, Math.cos(w) * R * 1.4], 0.12, METALL); q.rund(0.4, 0.4, 0.05, '#e7ebf5', [Math.sin(w) * R * 1.42, 0.08, Math.cos(w) * R * 1.42]); } }));
    const n = st.bewege(st.neu('drohne' + R)), P = { x: d.x, z: d.z, vx: 0, vz: 0 }, s = beweglich(k.solids, addCylinder(k.solids, d.x, d.z, R, h, h - 0.5)); s.luftig = s.glatt = true; st.setze(n, d.x, h, d.z, 0, true); let wer = null, sx = 0, sz = 0, leer = 0, tick = 0;
    const griff = { fuehre(g, dt, wx, wz) { const b = g.body; b.x = stx; b.z = stz; b.y = py; b.vx = b.vy = b.vz = 0; b.grounded = true; g.blick = Math.atan2(P.x - stx, P.z - stz); sx = wx; sz = wz; if (g.warDuck) g.lasseLos(0, 0, 0); }, absprung(g) { g.lasseLos(0, 5, 0); }, los() { wer = null; sx = sz = 0; } };
    return {
      x: px, y: py, z: pz, d, solid: s, drohne: true, get ort() { return P; },
      nutzbar(g) { return !wer && !g.traegt && g.modus === 'normal' && g.body.grounded && Math.hypot(g.body.x - px, g.body.z - pz) < 1.8 && Math.abs(g.body.y - py) < 1 ? 'Drohne steuern' : null; },
      nutze(g) { wer = g; g.modus = 'griff'; g.griff = griff; k.klang('greifen', px, pz); k.sage({ x: px, y: py, z: pz }, 2.4, 'Drohnentaxi', 'Stick: Drohne fliegen. Springen: loslassen.', 3); },
      step(dt) {
        if (wer && wer.griff !== griff) { wer = null; sx = sz = 0; } const drauf = k.figuren.some((g) => g.dabei && g.body.grounded && g.body.auf === s); leer = drauf || wer ? 0 : leer + dt; let zx = sx * T, zz = sz * T;
        if (leer > 4) { const dx = d.x - P.x, dz = d.z - P.z, l = Math.hypot(dx, dz); zx = l > 0.1 ? dx / l * Math.min(T, l * 2) : 0; zz = l > 0.1 ? dz / l * Math.min(T, l * 2) : 0; }
        P.vx += (zx - P.vx) * Math.min(1, dt * 3.2); P.vz += (zz - P.vz) * Math.min(1, dt * 3.2); let nx = Math.max(x0, Math.min(x1, P.x + P.vx * dt)), nz = Math.max(z0, Math.min(z1, P.z + P.vz * dt)); for (const [ax, az, ar] of d.saeulen || []) { const dx = nx - ax, dz = nz - az, l = Math.hypot(dx, dz), q = ar + R; if (l < q) { nx = ax + dx / l * q; nz = az + dz / l * q; } }
        P.x = nx; P.z = nz; if (Math.hypot(P.vx, P.vz) > 0.8 && (tick += dt) > 0.7) { tick = 0; k.klang('surren', P.x, P.z); } versetze(s, P.x, P.z, h); st.setze(n, P.x, h, P.z, 0); if (d.setzt && wer && drauf && Math.hypot(P.x - d.ziel[0], P.z - d.ziel[1]) < d.ziel[2]) k.setze(d.setzt, true);
      },
      bild(zeit) { n.rotation.x = P.vz * 0.03; n.rotation.z = -P.vx * 0.03; void zeit; },
    };
  },
  // Untertassen, die als Zierde kreisen: n Stück im Abstand r in Höhe hoch
  ufos(d, k) {
    const st = k.stapel; st.form('ufo', () => male((m) => { untertasse(m, 1.7, PINK); m.teil(new THREE.SphereGeometry(0.8, 16, 8, 0, PI * 2, 0, PI / 2), '#9fe8ff', { pos: [0, -0.02, 0] }); })); const L = Array.from({ length: d.n || 3 }, () => st.neu('ufo'));
    return { x: d.x, y: 0, z: d.z, d, bild(zeit) { L.forEach((n, i) => { const w = zeit * (d.tempo || 0.16) * (i % 2 ? -1 : 1) + i * PI * 2 / L.length, r = (d.r || 26) * (1 + (i % 3) * 0.24); n.position.set(d.x + Math.sin(w) * r, (d.hoch || 12) + (i % 3) * 3 + Math.sin(zeit * 1.3 + i * 2) * 0.6, d.z + Math.cos(w) * r); n.rotation.y = zeit; n.rotation.z = Math.sin(zeit + i) * 0.1; }); } };
  },
  // Lichtsäule, die aus dem Frostomat in den Himmel steigt
  lichtsaeule(d, k) {
    const r = d.r || 3, h = d.h || 60, g = new THREE.CylinderGeometry(r * 1.7, r, h, 24, 6, true).translate(0, h / 2, 0), n = g.attributes.position.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const q = 1 - g.attributes.position.getY(i) / h; c.set([0.55, 0.9, 1, q * q * 0.42], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(c, 4)); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); o.name = 'licht'; o.position.set(d.x, d.y || 0, d.z); k.scene.add(o);
    return { x: d.x, y: d.y || 0, z: d.z, d, bild(zeit) { o.material.opacity = 0.8 + Math.sin(zeit * 2.2) * 0.2; o.scale.x = o.scale.z = 1 + Math.sin(zeit * 3.1) * 0.04; } };
  },
  // Lautsprecher: Rotpelz meldet sich, wenn jemand vorbeikommt (jeder Spruch einmal, der Reihe nach durch "sprueche")
  lautsprecher(d, k) {
    const y = k.y(d), m = k.welt.maler; m.ab(d.x, y, d.z, (d.dreh || 0) * PI / 180); m.rund(0.1, 0.14, 3, METALL, [0, 1.5, 0]); for (const s of [-1, 1]) { m.rund(0.5, 0.16, 0.6, ton(PINK, 0.9), [s * 0.34, 3, 0.28], [PI / 2, 0, -s * 0.5]); m.rund(0.42, 0.42, 0.05, '#2b2440', [s * 0.48, 3, 0.55], [PI / 2, 0, -s * 0.5]); } m.ab(); addCylinder(k.solids, d.x, d.z, 0.16, y + 3, y - 0.3).luftig = true; let nr = 0, da = false, t = 0;
    return { x: d.x, y, z: d.z, d, step(dt) { const nah = k.aktive.some((a) => Math.hypot(a.spieler.body.x - d.x, a.spieler.body.z - d.z) < (d.r || 5.5) && Math.abs(a.spieler.body.y - y) < 4); if (nah && !da && t <= 0) { t = 4.2; k.klang('stottern', d.x, d.z); } da = nah; if (t > 0) { t -= dt; k.sage({ x: d.x, y, z: d.z }, 3.7, 'Rotpelz (Lautsprecher)', k.text(d.sprueche[nr % d.sprueche.length]), 0.3); if (t <= 0) nr++; } } };
  },
});
void addBox;

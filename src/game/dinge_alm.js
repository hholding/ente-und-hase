// Dinge auf der Gipfel-Alm (Welt 7): Eisrutsche, Seilbahn, Echo-Glocken.
import * as THREE from 'three';
import { addBox, addCylinder, beweglich, versetze } from '../engine/collision.js';
import { male, ton } from './maler.js'; import { kunst } from './bau.js';
import { DINGE } from './dinge.js';
import { HOLZ, HOLZ_HELL, HOLZ_DUNKEL } from './stile.js';

const PI = Math.PI, SCHNEE = '#ffffff';
Object.assign(DINGE, {
  // Eisrutsche entlang punkte [[x, h, z], ...]. Wer oben hineinläuft, setzt sich und rutscht. Stick: zur Seite lehnen. ab: Absprungtempo nach oben am Ende
  rutsche(d, k) {
    const m = k.welt.maler, B = d.breite || 2.6, C = new THREE.CatmullRomCurve3(d.punkte.map(([x, h, z]) => new THREE.Vector3(x, h, z)), false, 'catmullrom', 0.5), L = C.getLength(), n = Math.round(L / 0.75), P = C.getSpacedPoints(n), T = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)]; return new THREE.Vector3().subVectors(b, a).normalize(); });
    const Q = P.map((p, i) => { const q = new THREE.Vector3(T[i].z, 0, -T[i].x).normalize(), kr = i > 0 && i < n ? Math.max(-0.5, Math.min(0.5, Math.atan2(T[i - 1].x * T[i + 1].z - T[i - 1].z * T[i + 1].x, T[i - 1].x * T[i + 1].x + T[i - 1].z * T[i + 1].z) * 1.6)) : 0; return { q, kr }; }); for (let r = 0; r < 4; r++) for (let i = 1; i < n; i++) Q[i].kr = (Q[i - 1].kr + Q[i].kr * 2 + Q[i + 1].kr) / 4;
    // Querschnitt: Wanne aus Eis mit Schneerand, in Kurven geneigt
    const S = 10, prof = Array.from({ length: S + 1 }, (_, j) => { const u = j / S * 2 - 1; return [u * B * 0.62, Math.pow(Math.abs(u), 2.6) * 0.95]; }), ort = (i, a, h) => { const { q, kr } = Q[i], c = Math.cos(kr), s = Math.sin(kr); return [P[i].x + q.x * (a * c - h * s), P[i].y + a * s + h * c, P[i].z + q.z * (a * c - h * s)]; };
    const flaeche = (punkte, farbe, drehen) => { const N = punkte.length, p = [], idx = []; for (let i = 0; i <= n; i++) for (const [a, h] of punkte) p.push(...ort(i, a, h)); for (let i = 0; i < n; i++) for (let j = 0; j < N - 1; j++) { const a = i * N + j, b = a + N; if (drehen) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); m.teil(g, farbe); };
    flaeche(prof, '#8fd4f4', true); flaeche(prof.map(([a, h]) => [a * 1.1, h - 0.34]), '#5fb4e4', false); for (const s of [-1, 1]) flaeche(s > 0 ? [[B * 0.62, 0.95], [B * 0.68, 0.62]] : [[-B * 0.68, 0.62], [-B * 0.62, 0.95]], '#6fbfe8', true);
    for (let i = 0; i <= n; i++) { for (const s of [-1, 1]) { const [x, y, z] = ort(i, s * B * 0.64, 0.98); m.kugel(0.27 + (i * 7 % 5) * 0.025, i % 3 ? SCHNEE : '#eff6fc', [x, y, z], [1, 0.75, 1]); } if (i % 2 === 0 && i < n) for (const a of [-0.45, 0.1, 0.5]) { const [x, y, z] = ort(i, a, 0.03), [x2, y2, z2] = ort(i + 1, a, 0.03); m.balken([x, y, z], [x2, y2, z2], 0.06, '#d8f3ff', 0.02); }
      if (i % 7 === 3) { const p = P[i], g = k.welt.gelaendeHoehe(p.x, p.z); if (p.y - g > 1.2) { m.rund(0.3, 0.5, p.y - g, '#8f98a8', [p.x, (p.y + g) / 2 - 0.35, p.z], undefined, 0.75); m.kugel(0.7, SCHNEE, [p.x, g, p.z], [1.3, 0.5, 1.3]); } } }
    const E = P[0]; void E; let tick = 0; const fahrer = new Map();
    const griff = (g, s0, a0) => { const G = { s: s0, a: a0, va: 0, v: Math.max(4, d.tempo * 0.5 || 4), sitzt: true,
      fuehre(f, dt, wx, wz) {
        const i = Math.min(n, Math.max(0, Math.round(G.s / L * n))), t = T[i], { q, kr } = Q[i], steil = -t.y; G.v += ((d.tempo || 9) * (0.75 + steil * 0.9) - G.v) * Math.min(1, dt * 1.6); G.s += G.v * dt; const lenk = wx * q.x + wz * q.z; G.va += (lenk * 9 - G.a * 5 - kr * 7) * dt; G.va *= Math.exp(-dt * 2.4); G.a = Math.max(-B * 0.42, Math.min(B * 0.42, G.a + G.va * dt));
        const u = Math.min(1, G.s / L) * n, i0 = Math.min(n - 1, Math.floor(u)), e = u - i0, h = Math.pow(Math.abs(G.a) / (B * 0.62), 2.6) * 0.95, A = ort(i0, G.a, h + 0.05), Z = ort(i0 + 1, G.a, h + 0.05), b = f.body; b.x = A[0] + (Z[0] - A[0]) * e; b.y = A[1] + (Z[1] - A[1]) * e; b.z = A[2] + (Z[2] - A[2]) * e; b.vx = t.x * G.v; b.vy = t.y * G.v; b.vz = t.z * G.v; b.grounded = false; f.blick = Math.atan2(t.x, t.z);
        if ((tick += dt) > 0.12) { tick = 0; k.partikel.puff('schnee', b.x, b.y + 0.15, b.z, { zahl: 2 }); k.klang('sprint', b.x, b.z); }
        if (G.s >= L) f.lasseLos(t.x * G.v, d.ab === undefined ? 4 : d.ab, t.z * G.v), f.luftLahm = 0.7;
      },
      absprung(f) { if (G.s > 3) { const i = Math.min(n, Math.round(G.s / L * n)); f.lasseLos(T[i].x * G.v, Math.max(0, T[i].y * G.v) + 7, T[i].z * G.v); } }, los(f) { fahrer.delete(f); } }; return G; };
    return {
      x: P[0].x, y: P[0].y, z: P[0].z, d, rutsche: true, laenge: L, fahrer,
      step() {
        for (const g of k.figuren) { if (!g.dabei || g.wartet || g.modus !== 'normal' || g.getragenVon || g.traegt || g.griffPause > 0 || fahrer.has(g)) continue; const b = g.body; if (Math.abs(b.x - P[0].x) > L || b.vy > 3) continue; let best = -1, d0 = B * 0.62; for (let i = 0; i < n - 1; i++) { const p = P[i]; if (b.y < p.y - 0.6 || b.y > p.y + 1.1) continue; const l = Math.hypot(b.x - p.x, b.z - p.z); if (l < d0) { d0 = l; best = i; } }
          if (best < 0) continue; const a = (b.x - P[best].x) * Q[best].q.x + (b.z - P[best].z) * Q[best].q.z; const G = griff(g, best / n * L, a); fahrer.set(g, G); g.modus = 'griff'; g.griff = G; k.klang('zug', b.x, b.z); }
      },
    };
  },
  // Seilbahn: Gondel von [x, h, z] nach [x, h, z] (h: Boden der Gondel). Fährt nur mit Strom ("wenn") und wenn jemand drin steht. Ohne Fahrgast kommt sie zurück
  seilbahn(d, k) {
    const st = k.stapel, m = k.welt.maler, [ax, ah, az] = d.von, [bx, bh, bz] = d.nach, w = Math.atan2(bx - ax, bz - az), l = Math.hypot(bx - ax, bz - az), H = 4.6, dx = (bx - ax) / l, dz = (bz - az) / l, sx = dz, sz = -dx;
    const mast = (x, y, z) => { const g = k.welt.gelaendeHoehe(x, z), t = y + H; m.rund(0.24, 0.42, t - g + 0.4, '#c94a3f', [x, (t + g) / 2, z], undefined, 0.75); for (let i = 1; i < (t - g) / 2; i++) m.ring(0.36, 0.06, '#f6f2ea', [x, g + i * 2, z], [PI / 2, 0, 0]); m.art = 'metall'; m.balken([x - sx * 1.6, t, z - sz * 1.6], [x + sx * 1.6, t, z + sz * 1.6], 0.26, '#c94a3f', 0.26); m.art = undefined; for (const s of [-1, 1]) m.kugel(0.24, '#5a5d68', [x + sx * s * 1.4, t + 0.1, z + sz * s * 1.4], [1, 0.7, 1]); if (kunst) m.kugel(0.36, SCHNEE, [x, t + 0.1, z], [1, 0.62, 1]); else m.kugel(0.6, SCHNEE, [x, t + 0.24, z], [1.3, 0.4, 1]); const c = addCylinder(k.solids, x, z, 0.4, t, g - 1); c.luftig = c.glatt = true; };
    const mx = ax - sx * 1.4 - dx * 2.6, mz = az - sz * 1.4 - dz * 2.6, nx = bx - sx * 1.4 + dx * 2.6, nz = bz - sz * 1.4 + dz * 2.6; mast(mx, ah, mz); if (d.mast2 !== false) mast(nx, bh, nz);
    for (const s of [0, 2]) { const o = 1.4 - s * 1.4; void o; m.balken([mx + sx * (s ? 0 : 1.4) * 1, ah + H + 0.15, mz + sz * (s ? 0 : 1.4)], [nx + sx * (s ? 0 : 1.4), bh + H + 0.15, nz + sz * (s ? 0 : 1.4)], 0.07, '#4d5468', 0.07, true); }
    st.form('gondel', () => male((q) => { for (let i = 0; i < 6; i++) q.kasten(2.3, 0.14, 0.38, ton(HOLZ_HELL, i % 2 ? 1 : 0.9), [0, -0.076, -0.98 + i * 0.39]); q.rundkasten(2.6, 0.5, 0.16, 0.06, '#d9443c', [0, 0.18, -1.2]); for (const s of [-1, 1]) q.rundkasten(0.16, 0.5, 2.5, 0.06, '#d9443c', [s * 1.24, 0.18, 0]); for (const x of [-1, 1]) for (const z of [-1, 1]) { q.rund(0.07, 0.07, 2.3, '#f6f2ea', [x * 1.18, 1.1, z * 1.16]); } q.rundkasten(2.8, 0.5, 2.7, 0.2, '#d9443c', [0, 2.5, 0]); q.rundkasten(2.7, 0.3, 2.6, 0.14, SCHNEE, [0, 2.82, 0]); q.rund(0.08, 0.08, 1.7, '#5a5d68', [0, 3.75, 0]); q.rundkasten(0.3, 0.3, 0.9, 0.08, '#5a5d68', [0, 4.62, 0]); q.kasten(2.5, 0.08, 0.06, '#f6f2ea', [0, 0.9, -1.22]); for (const s of [-1, 1]) q.kasten(0.06, 0.08, 2.4, '#f6f2ea', [s * 1.24, 0.9, 0]); }));
    const n = st.bewege(st.neu('gondel')), s = beweglich(k.solids, addBox(k.solids, ax, az, 2.4, 2.4, ah, ah - 0.4)); s.luftig = true; const dach = beweglich(k.solids, addBox(k.solids, ax, az, 2.6, 2.6, ah + 2.9, ah + 2.3)); dach.luftig = dach.glatt = true;
    let t = 0, v = 0, leer = 0, tick = 0, strom = false; const lang = Math.hypot(l, bh - ah), P = [ax, ah, az]; st.setze(n, ax, ah, az, w, true);
    // Lampe an der Talstation: zeigt, ob Strom da ist
    st.form('stromlampe', () => male((q) => { q.kugel(0.2, '#ffffff', [0, 0, 0]); })); const la = st.neu('stromlampe'); la.position.set(mx, ah + 2.4, mz - 0.5); m.rundkasten(0.5, 0.7, 0.4, 0.06, '#5a5d68', [mx, ah + 2.4, mz - 0.25]);
    return {
      x: ax, y: ah, z: az, d, solid: s, seilbahn: true, get ort() { return P; }, get fahrt() { return t; },
      step(dt) {
        const an = d.wenn === undefined || k.wenn(d.wenn); if (an !== strom) { strom = an; k.klang(an ? 'schalter' : 'schalteraus', ax, az); } const drin = k.figuren.some((g) => g.dabei && g.body.grounded && g.body.auf === s); leer = drin ? 0 : leer + dt;
        const ziel = drin && an ? (d.tempo || 3.4) : !drin && leer > (t >= 1 ? 4 : 1.5) && t > 0 ? -(d.tempo || 3.4) : 0; v += (ziel - v) * Math.min(1, dt * 2.2); const alt = t; t = Math.max(0, Math.min(1, t + v * dt / lang)); if (t === alt) v = 0; else if ((tick += dt) > 0.5) { tick = 0; k.klang('surren', P[0], P[2]); } if (alt < 1 && t >= 1) k.klang('bergglocke', P[0], P[2]); if (d.setzt && drin && t >= 1) k.setze(d.setzt, true);
        const sack = Math.sin(t * PI) * -0.8; P[0] = ax + (bx - ax) * t; P[1] = ah + (bh - ah) * t + sack; P[2] = az + (bz - az) * t; versetze(s, P[0], P[2], P[1]); versetze(dach, P[0], P[2], P[1] + 2.9); st.setze(n, P[0], P[1], P[2], w);
      },
      bild(zeit) { n.rotation.z = Math.sin(zeit * 1.6) * Math.min(0.05, Math.abs(v) * 0.02 + 0.006); st.farbe(la, strom ? '#8dff7a' : '#ff6a5a'); },
    };
  },
  // Echo-Glocke: klingt nach dem Läuten "zeit" Sekunden nach und hält so lange ihr Signal
  echoglocke(d, k) {
    const st = k.stapel, y = k.y(d), m = k.welt.maler, w = (d.dreh || 0) * PI / 180; m.ab(d.x, y, d.z, w); for (const s of [-1, 1]) { m.rund(0.13, 0.17, 2.7, HOLZ, [s * 1.0, 1.35, 0], undefined, 0.75); m.kugel(0.3, SCHNEE, [s * 1.0, 0.05, 0], [1.4, 0.6, 1.4]); m.balken([s * 1.0, 1.9, 0], [s * 0.4, 2.6, 0], 0.12, HOLZ_DUNKEL); } m.balken([-1.35, 2.7, 0], [1.35, 2.7, 0], 0.22, HOLZ_DUNKEL, 0.22); m.rundkasten(2.9, 0.26, 0.6, 0.1, SCHNEE, [0, 2.9, 0]); m.ab(); for (const s of [-1, 1]) { const c = addCylinder(k.solids, d.x + Math.cos(w) * s, d.z - Math.sin(w) * s, 0.2, y + 2.8, y - 0.3); c.luftig = c.glatt = true; }
    st.form('echoglocke', () => male((q) => { q.teil(new THREE.LatheGeometry([[0.02, 0], [0.16, -0.02], [0.27, -0.12], [0.32, -0.4], [0.4, -0.66], [0.56, -0.84], [0.5, -0.86], [0.34, -0.64], [0.26, -0.4]].map(([a, b]) => new THREE.Vector2(a, b)), 22), '#e8b84a', {}); q.ring(0.5, 0.04, '#b9862c', [0, -0.8, 0], [PI / 2, 0, 0]); q.kugel(0.13, '#8a6a2a', [0, -0.92, 0]); q.rund(0.04, 0.04, 0.5, '#d8a0a0', [0, -1.15, 0]); q.kugel(0.09, '#d9443c', [0, -1.42, 0]); }));
    const n = st.neu('echoglocke'); n.position.set(d.x, y + 2.6, d.z); n.rotation.order = 'YXZ'; n.rotation.y = w; let rest = 0, schwung = 0;
    return {
      x: d.x, y, z: d.z, d, glocke: true, get rest() { return rest; },
      nutzbar(g) { return rest <= 0 && !(d.fertig && k.ist(d.fertig)) && Math.hypot(g.body.x - d.x, g.body.z - d.z) < 1.9 && Math.abs(g.body.y - y) < 1.2 ? 'Läuten' : null; },
      nutze(g) { rest = d.zeit || 3; schwung = 1; k.setze(d.setzt, true); k.klang('bergglocke', d.x, d.z); g.zeige('benutzen', 0.3); k.partikel.puff('stern', d.x, y + 2, d.z, { zahl: 6 }); },
      step(dt) { if (rest > 0) { rest -= dt; if (rest <= 0) { k.setze(d.setzt, false); k.klang('schalteraus', d.x, d.z); } } },
      bild(zeit, dt) { schwung = rest > 0 ? 1 : Math.max(0, schwung - dt * 2); n.rotation.x = Math.sin(zeit * 9) * 0.5 * schwung; st.farbe(n, rest > 0 ? '#fff0a8' : null); },
    };
  },
});

// Dinge am Strand von Nordlicht: Wind und Wetter ("nordsee"), Windfahne, Strandkorb, Kate mit Ofen und Teestunde, Robbe mit dem
// goldenen Ei, Glockenboje. Keine Gegner, kein Zeitdruck: Nichts muss, alles darf. "nordsee" muss als Erstes in "dinge" stehen.
import * as THREE from 'three';
import { groundHeightAt } from '../engine/collision.js';
import { createGeraeusche } from '../engine/geraeusche.js';
import { male, ton } from './maler.js';
import { DINGE } from './dinge.js';
import { zufall, abstandLinie } from './gelaende.js';
import { baueMeer } from './meer.js';
import { himmelMaterial, baueRegen, baueHafer } from './nordwetter.js';
import { baueInnen, baueHuelle, KATE, TISCH, SESSEL } from './nordkate.js';
import { INNEN } from './bauten/innen.js';
import { formAus, kunst } from './bau.js';
import { eiBau } from './figuren.js';
import { HOLZ, HOLZ_DUNKEL } from './stile.js';

const PI = Math.PI, C = (f) => new THREE.Color(f), klemm = (x) => Math.max(0, Math.min(1, x)), weich = (x) => { x = klemm(x); return x * x * (3 - 2 * x); }, kurz = (w) => Math.atan2(Math.sin(w), Math.cos(w));
const zu = (a, b, schritt) => a + Math.max(-schritt, Math.min(schritt, b - a));
export const WINDSTUFEN = ['Leichte Brise', 'Frischer Wind', 'Steife Brise', 'Stürmischer Wind', 'Sturm', 'Nordlicht'];
// Farben der drei Stimmungen. Dazwischen wird gemischt: Brise zu Sturm, darüber die Nacht mit Polarlicht
const BILD = {
  brise: { oben: '#8ea7b6', unten: '#c8d2d4', hell: '#e6ebeb', dunkel: '#a3b1b8', mDunkel: '#47636f', mFlach: '#8aa5a3', schaum: '#f3f7f6', nah: 34, fern: 165, sonne: '#fff3df', staerke: 1.15, rund: 1.95, himmel: '#e2ebef', boden: '#a09880' },
  sturm: { oben: '#4c5862', unten: '#929ea3', hell: '#8a959b', dunkel: '#3f4a53', mDunkel: '#2b3b45', mFlach: '#647a79', schaum: '#e3eaea', nah: 14, fern: 92, sonne: '#dfe6ea', staerke: 0.5, rund: 1.55, himmel: '#b9c6cd', boden: '#6d6a60' },
  nacht: { oben: '#081430', unten: '#1f4452', hell: '#2c4a5c', dunkel: '#10202f', mDunkel: '#081a28', mFlach: '#1d4a50', schaum: '#9fc6c6', nah: 40, fern: 190, sonne: '#a8d8e0', staerke: 0.34, rund: 0.86, himmel: '#7aaec4', boden: '#263440' },
};
const FARBE = ['oben', 'unten', 'hell', 'dunkel', 'mDunkel', 'mFlach', 'schaum', 'sonne', 'himmel', 'boden'];
for (const b of Object.values(BILD)) for (const n of FARBE) b[n] = C(b[n]);

// ---------- Küste links und rechts, wo niemand hinkommt ----------
// Höhe überall: im Level das echte Gelände, daneben läuft die Küste mit Dünen weiter
function fernHoehe(G) {
  const rand = 1.2; return (x, z) => {
    const a = Math.abs(x), r = G.x1 - rand; const echt = a <= r ? G.hoehe(x, z) : -Infinity; if (echt > -1e6) return echt; const q = Math.max(0, a - r), m = weich(q / 16), naht = G.hoehe(Math.sign(x) * r, Math.max(G.z0 + 1, Math.min(G.z1 - 1, z)));
    const zz = z + (Math.sin(q * 0.07) * 7 + Math.sin(q * 0.19 + 1) * 1.6) * m, strand = zz > 12 ? 1.6 : zz > -6 ? -0.5 + (zz + 6) * 2.1 / 18 : Math.max(-4, -0.5 + (zz + 6) * 3.5 / 18), duene = weich((zz - 4) / 13) * (4.6 + Math.sin(q * 0.23) * 1.1 + Math.sin(q * 0.11 + z * 0.13) * 1.4); return (naht === -Infinity ? strand : naht) * (1 - m) + (strand + duene) * m;
  };
}
function fernland(W, G, hoch) {
  const H = fernHoehe(G), r = G.x1 - 1.4, nx = hoch ? 30 : 16, nz = hoch ? 34 : 20, pos = [], col = [], idx = [], c = C('#000'), sand = C('#cfc19c'), nass = C('#a3967a'), gras = C('#a2a26e');
  for (const s of [-1, 1]) for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = s * (r + Math.pow(i / nx, 1.6) * 95), z = -22 + j / nz * 74, h = H(x, z), w = Math.sin(x * 0.4 + z * 0.3) * 0.5; pos.push(x, h - (i === 0 ? 0.06 : 0), z); c.copy(nass).lerp(sand, weich((h - 0.1) / 0.7)).lerp(gras, weich((h - 2.2 + w) / 1.6) * 0.8); col.push(c.r, c.g, c.b); if (i < nx && j < nz) { const a = (s > 0 ? (nx + 1) * (nz + 1) : 0) + i * (nz + 1) + j, b = a + nz + 1; if (s > 0) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.name = 'fernland'; m.receiveShadow = false; return m;
}

// ---------- Hinsetzen ----------
// plaetze: [{ x, y, z, w (Blick), raus: [x, z], kam: { nah, tief }, decke: Knoten }]. Springen steht auf. tut: { text(p, f), los(p, f) } für die Aktionstaste im Sitzen
function sitze(k, N, plaetze, { text = 'Hinsetzen', tut = null, spruch = null } = {}) {
  let gesagt = false;
  for (const p of plaetze) { p.wer = null; p.t = 0; p.wach = 0; p.deckeT = 0; }
  const griff = (p) => ({
    sitzt: true, bleibt: true, platz: p,
    fuehre(f, dt, wx, wz) {
      const b = f.body; if (Math.hypot(b.x - p.x, b.z - p.z) > 3) { f.lasseLos(0, 0, 0); return; } // jemand hat sie geholt
      const q = Math.min(1, dt * 10); b.x += (p.x - b.x) * q; b.y += (p.y - b.y) * q; b.z += (p.z - b.z) * q; b.vx = b.vy = b.vz = 0; b.grounded = false; f.blick += kurz(p.w - f.blick) * q; p.t += dt; p.wach += dt;
      if (Math.hypot(wx, wz) > 0.3 || f.aktionGedrueckt) { p.wach = 0; if (f.geste === 'schlafen') { f.geste = null; f.gesteZeit = 0; } } else if (p.wach > 40 && !f.geste) f.zeige('schlafen', 1e9);
      if (p.t > 2.4 && f.punkt.kYaw !== undefined) delete f.punkt.kYaw;
    },
    absprung(f) { const T = 0.4; f.lasseLos((p.raus[0] - p.x) / T, 5.4, (p.raus[1] - p.z) / T); f.luftLahm = 0.32; f.ereignisse.push('sprung'); },
    los(f) { p.wer = null; f.geste = null; f.gesteZeit = 0; delete f.punkt.kYaw; f.punkt.kPlatz = null; },
    nutzbar(f) { return p.wach > 8 ? null : tut ? tut.text(p, f) : p.t > 1 ? 'Aufstehen' : null; }, // wer still sitzt, hat freie Sicht. Jede Taste holt den Hinweis zurück
    nutze(f) { p.wach = 0; if (tut) tut.los(p, f); else this.absprung(f); },
  });
  return {
    plaetze, nutzbar(f) { if (f.traegt || f.traegtDing || f.getragenVon || f.schwimmt) return null; const b = f.body; return plaetze.some((p) => !p.wer && Math.hypot(b.x - p.x, b.z - p.z) < 2 && Math.abs(b.y - p.y) < 1.5) ? text : null; },
    nutze(f) {
      const b = f.body, p = plaetze.filter((q) => !q.wer).sort((a, c) => Math.hypot(b.x - a.x, b.z - a.z) - Math.hypot(b.x - c.x, b.z - c.z))[0]; if (!p) return;
      p.wer = f; p.t = 0; p.wach = 0; f.modus = 'griff'; f.griff = griff(p); f.geduckt = false; f.body.h = 1; f.stampf = 0; f.punkt.kYaw = (p.kam.w === undefined ? p.w : p.kam.w) + PI; f.punkt.kPlatz = p; k.klang('polster', p.x, p.z);
      if (spruch && !gesagt) { gesagt = true; k.sage(f.punkt, f.modell.kopfHoehe + 0.2, f.name, k.text(spruch), 3.6, f.farbe); }
    },
    step(dt) { for (const p of plaetze) { const an = p.wer && p.t > 1.1; if (an && p.deckeT === 0) k.klang('decke', p.x, p.z); p.deckeT = Math.max(0, Math.min(1, p.deckeT + (an ? dt / 0.9 : -dt / 0.4))); } void N; },
    bild() { for (const p of plaetze) if (p.decke) { const q = weich(p.deckeT); p.decke.visible = q > 0.02; p.decke.scale.set(0.5 + q * 0.5, 0.3 + q * 0.7, Math.max(0.05, q)); } },
  };
}
// Karierte Wolldecke über Schoß und Knien, nach vorn (+z) hängend
const deckeForm = (f1, f2) => () => male((m) => { m.kugel(0.44, f1, [0, 0.3, 0.2], [1.05, 0.62, 1.12], 0.8); m.rundkasten(0.86, 0.4, 0.14, 0.06, f1, [0, 0.12, 0.62], [-0.12, 0, 0], 0.8); for (const x of [-0.27, 0, 0.27]) { m.kapsel(0.035, 0.42, f2, [x, 0.5 - Math.abs(x) * 0.25, 0.28], [PI / 2 + 0.25, 0, 0]); m.kasten(0.06, 0.38, 0.02, f2, [x, 0.12, 0.7], [-0.12, 0, 0]); } for (const y of [0.04, 0.2]) m.kasten(0.84, 0.05, 0.02, f2, [0, y, 0.705 - y * 0.12], [-0.12, 0, 0]); for (let i = 0; i < 9; i++) m.kasten(0.03, 0.08, 0.02, f2, [-0.38 + i * 0.095, -0.11, 0.65]); });

Object.assign(DINGE, {
  // Gemälde, das nur hängt, wenn "wenn" beim Betreten gilt (Felder wie der Bau "gemaelde")
  gemaelde(d, k) { if (k.wenn(d.wenn)) { const m = k.welt.maler; m.ab(d.x, k.y(d), d.z, (d.dreh || 0) * PI / 180, d.gr || 1); INNEN.gemaelde(m, d); m.ab(); } return { x: d.x, y: 0, z: d.z, d }; },

  // ---------- Wind, Meer, Himmel, Regen, Klang ----------
  // stufe: Windstufe am Anfang (0 bis 4). warten: so viele Sekunden sitzt man bei Sturm im Warmen, bis der Himmel aufreißt. gischt: [[x, z], ...] Stellen, an denen Wellen hochspritzen
  nordsee(d, k) {
    const W = k.welt, hoch = W.hoch, meer = baueMeer({ hoehe: fernHoehe(W.gelaende) }, { hoch, fein: W.S ? 2 : 1 }), regen = baueRegen(hoch), z0 = zufall(71), orte = [];
    W.scene.add(meer.mesh, regen.mesh); W.himmel.material.dispose(); W.himmel.material = himmelMaterial(hoch); if (W.S) W.S.eigenerHimmel(W.himmel); const H = W.himmel.material.uniforms, G = W.gelaende, ger = createGeraeusche(k.app.klang), schoen = W.S ? W.S.nordsee(meer, H, fernHoehe(G)) : null; // nur am Laptop
    if (W.sonne.shadow && !W.S) W.sonne.shadow.intensity = 0.34;
    for (const [x, z, bb, tt] of [[G.x0 + 1.4, 4, 1, 90], [G.x1 - 1.4, 4, 1, 90], [0, G.z1 - 1.4, 90, 1]]) Object.assign(k.addBox(x, z, bb, tt, 40, -9), { luftig: true, glatt: true }); // Ende der Welt: sanfte Wand in den Dünen
    W.scene.add(fernland(W, G, hoch));
    const alt = W.wasserAn; W.wasserAn = (x, z) => { const w = alt.call(W, x, z); if (w) w.y = meer.hoehe(x, z); return w; }; // Schwimmende gehen mit den Wellen auf und ab
    const wege = (W.level.gelaende.farben || []).filter((f) => f.punkte);
    for (let v = 0, n = hoch ? 2600 : 820; v < n * 9 && orte.length < n; v++) { const x = G.x0 + 3 + z0() * (G.x1 - G.x0 - 6), z = 4 + z0() * (G.z1 - 6), h = G.hoehe(x, z), dicht = klemm((h - 1.5) * 0.8); if (h < 1.6 || z0() > 0.12 + dicht || wege.some((f) => abstandLinie(x, z, f.punkte) < f.breite / 2 + 0.3) || (d.frei || []).some(([a, b, r]) => Math.hypot(x - a, z - b) < r) || groundHeightAt(k.solids, x, z) > h + 0.05) continue; orte.push([x, h, z, 0.75 + z0() * 0.75, z0() * 6.283]); }
    const hafer = baueHafer(orte, undefined, hoch); W.scene.add(hafer.mesh);
    // Möwen: segeln nur, solange der Wind freundlich ist
    k.stapel.form('moewe', () => male((m) => { m.kugel(0.17, '#f6f6f2', [0, 0, 0], [0.8, 0.75, 1.9]); m.kugel(0.1, '#ffffff', [0, 0.06, 0.32]); m.kegel(0.035, 0.12, '#f0a53a', [0, 0.04, 0.45], [PI / 2, 0, 0]); for (const s of [-1, 1]) { m.balken([s * 0.08, 0.04, 0.05], [s * 0.62, 0.2, 0.02], 0.045, '#c3ccd2', 0.26); m.balken([s * 0.6, 0.2, 0.02], [s * 1.12, 0.09, -0.14], 0.035, '#aeb9c0', 0.17); m.kugel(0.06, '#3b4147', [s * 1.14, 0.085, -0.15], [1.6, 0.4, 1]); m.kugel(0.014, '#17120f', [s * 0.055, 0.09, 0.39]); } }));
    const moewen = Array.from({ length: 5 }, (_, i) => { const n = k.stapel.neu('moewe'); n.userData.immer = true; return { n, r: 7 + i * 3.1, h: 9 + (i * 5) % 7, w: i * 1.9, v: 0.16 + (i % 3) * 0.05, x: -8 + i * 5, z: -12 - (i % 2) * 9 }; });
    let zug = 0, weg = 0, warm = 0, seit = 1e9, ton1 = 4, ton2 = 9, bann = -1, zuende = false; const P = {}; for (const n of FARBE) P[n] = C('#000'); const S1 = C('#ffcf96'), S2 = C('#b06a38'), S3 = C('#ffb066'), t1 = C('#000');
    const O = {
      x: 0, y: 0, z: 0, d, meer, geraeusche: ger, regen, stufe: Math.max(0, d.stufe || 0), sturm: (d.stufe || 0) / 4, nacht: 0, licht: 0, boe: 0, regnet: 0, sitze: [], kate: null, get warm() { return warm; }, get seit() { return seit; },
      get hatLicht() { return k.ist('polarlicht'); },
      setzeStufe(n, von) { O.stufe = n; seit = 0; warm = 0; if (n === 5) { k.setze('polarlicht', true); k.klang('aufreissen'); bann = von === 'warm' ? 9 : 3; } },
      drin: (f) => (O.kate ? O.kate.drin(f) : 0),
      step(dt) {
        const Z = O.stufe === 5 ? 0.06 : O.stufe / 4; seit += dt; O.sturm = zu(O.sturm, Z, dt * (0.03 + Math.abs(Z - O.sturm) * 0.3)); O.nacht = zu(O.nacht, O.stufe === 5 ? 1 : 0, dt / (O.stufe === 5 ? 11 : 7)); O.licht = weich((O.nacht - 0.45) / 0.55); O.regnet = weich((O.sturm - 0.12) / 0.7) * (1 - weich(O.nacht * 2));
        O.boe = 0.5 + 0.3 * Math.sin(k.zeit * 0.37) + 0.2 * Math.sin(k.zeit * 0.93 + 2); meer.sturm = O.sturm; meer.step(dt);
        // Wellen laufen auf: Klang und Gischt genau dann, wenn sie da sind
        for (const w of meer.an) { ger.welle(w.staerke, w.gross, Math.random() * 0.8 - 0.4); const n = w.gross ? 9 : Math.round(O.sturm * 5); for (const a of k.aktive) for (let i = 0; i < n; i++) k.partikel.puff('spritzer', a.spieler.body.x + (Math.random() - 0.5) * 26, 0.3, -3.4 + Math.random() * 1.4, { zahl: 2, faktor: 0.7 + O.sturm * 0.7 }); }
        if (O.sturm > 0.3) for (const c of meer.kaemme) if (c.t >= 0) { const zr = meer.kammZ(c); for (const [x, z] of d.gischt || []) if (zr > z - 0.4 && zr < z + 0.1 && k.zufall() < 0.5) { k.partikel.puff('spritzer', x + Math.random() - 0.5, meer.hoehe(x, z) + 0.4, z, { zahl: 5, faktor: 1.2 + O.sturm }); break; } }
        // Bei Sturm warm sitzen: Nach einer Weile reißt der Himmel auf
        const sitzt = O.sitze.some((s) => s.plaetze.some((p) => p.wer)); if (O.sturm > 0.78 && O.stufe === 4 && sitzt && (warm += dt) > (d.warten || 38)) O.setzeStufe(5, 'warm');
        if (bann > 0 && (bann -= dt) <= 0) k.app.anzeige.banner(WINDSTUFEN[5], k.text(d.texte && d.texte.licht || ''), 3.4, true);
        if (O.licht > 0.6 && (ton1 -= dt) < 0) { ton1 = 5 + Math.random() * 4; k.klang(Math.random() < 0.5 ? 'nordlicht1' : 'nordlicht2'); } if (O.sturm < 0.45 && O.nacht < 0.2 && (ton2 -= dt) < 0) { ton2 = 11 + Math.random() * 16; k.klang('moewe'); }
        for (const f of k.figuren) {
          if (!f.dabei) continue; const b = f.body, p = f.punkt, drin = O.drin(f), pl = p.kPlatz; f.nDrin = zu(f.nDrin || 0, drin, dt * 2.6);
          const zNah = pl ? pl.kam.nah : drin ? 0.68 : 1, zTief = pl ? pl.kam.tief : drin ? -0.03 : 0; p.kNah = (p.kNah === undefined ? 1 : p.kNah) + (zNah - (p.kNah === undefined ? 1 : p.kNah)) * Math.min(1, dt * 1.8); p.kTief = (p.kTief || 0) + (zTief - (p.kTief || 0)) * Math.min(1, dt * 1.8);
          // Wer nicht schwimmen kann, wird von einer Welle sanft an den Strand getragen. Schwimmer treibt es von weit draußen zurück
          const w = b.z < 6 ? W.wasserAn(b.x, b.z) : null; if (!w || f.modus !== 'normal' || f.getragenVon) continue; const grund = G.hoehe(b.x, b.z);
          if (f.kann.schwimmen) { if (f.schwimmt && b.z < -15) b.z += (-15 - b.z) * Math.min(1, dt * 0.7); } else if (b.y < w.y - 0.56 && grund < w.y - 0.5) O.trage(f);
        }
      },
      trage(f) { const b = f.body, x0 = b.x; let t = 0; if (f.traegt) f.setzeAb(); k.klang('platsch', b.x, b.z); k.partikel.puff('spritzer', b.x, b.y + 0.6, b.z); f.modus = 'griff'; f.griff = { sitzt: true, fuehre(g, dt) { t += dt; const h = meer.hoehe(b.x, b.z), v = 5.2 * Math.min(1, t * 2); b.x = x0 + Math.sin(t * 2) * 0.12; b.z += v * dt; b.y += (Math.max(h - 0.12, G.hoehe(b.x, b.z)) - b.y) * Math.min(1, dt * 12); b.vx = b.vy = 0; b.vz = v; g.blick = 0; if (k.zufall() < 0.3) k.partikel.puff('spritzer', b.x, h, b.z, { zahl: 1 }); if (G.hoehe(b.x, b.z) > 0.12 || t > 7) { g.lasseLos(0, 3.4, 2.4); } }, absprung() {}, los() {} }; },
      bild(zeit, dt) {
        const s = weich(O.sturm), n = weich(O.nacht), A = BILD.brise, B = BILD.sturm, Nn = BILD.nacht; for (const q of FARBE) P[q].copy(A[q]).lerp(B[q], s).lerp(Nn[q], n); const w = (q) => { const v = A[q] + (B[q] - A[q]) * s; return v + (Nn[q] - v) * n; };
        zug += dt * (0.018 + O.sturm * 0.075); weg += dt * (0.6 + O.sturm * 2.6); H.oben.value.copy(P.oben); H.unten.value.copy(P.unten); H.hell.value.copy(P.hell); H.dunkel.value.copy(P.dunkel); H.zug.value = zug; H.zeit.value = zeit; H.decke.value = 0.6 + 0.5 * s - n * 0.42; H.licht.value = O.licht * (0.85 + 0.15 * Math.sin(zeit * 0.4)); H.sterne.value = n;
        const f = W.scene.fog; f.color.copy(P.unten); f.near = w('nah'); f.far = w('fern'); W.scene.background.copy(P.unten); const F = meer.farben; F.dunkel.value.copy(P.mDunkel); F.flach.value.copy(P.mFlach); F.schaum.value.copy(P.schaum); F.himmel.value.copy(P.unten).lerp(P.oben, 0.25); F.schein.value.setRGB(0.02, 0.21, 0.14).multiplyScalar(O.licht * (0.8 + 0.2 * Math.sin(zeit * 0.5)));
        hafer.U.uWeg.value = weg; hafer.U.uWind.value = 0.1 + O.sturm * 0.75 + O.boe * 0.08; meer.bild(); regen.U.zeit.value = zeit; regen.U.wind.value = 0.25 + O.sturm * 0.95; regen.setze(O.regnet);
        const da = O.sturm < 0.62 && O.nacht < 0.5; for (const m of moewen) { m.n.visible = da; if (!da) continue; m.w += dt * m.v; m.n.position.set(m.x + Math.sin(m.w) * m.r, m.h + Math.sin(m.w * 2.3) * 0.8 + O.sturm * 3, m.z + Math.cos(m.w) * m.r * 0.7); m.n.rotation.set(0, Math.atan2(Math.cos(m.w), -Math.sin(m.w) * 0.7), -0.22 + Math.sin(zeit * 0.7 + m.r) * 0.16); m.n.scale.setScalar(1.25); }
        if (schoen) schoen.bild(dt, O, P);
        // Klang: drinnen gedämpft, dafür Regen auf dem Dach und der Ofen
        let dr = 0, korb = 0, naeh = 0, ofen = 0, za = 0; for (const a of k.aktive) { const g = a.spieler, b = g.body; za++; dr += g.nDrin || 0; if (g.punkt.kPlatz && g.punkt.kPlatz.korb) korb++; naeh += Math.max(0.42, Math.min(1, 1.05 - (b.z + 1) / 44)); if (O.kate) ofen += Math.max(0, 1 - Math.hypot(b.x - O.kate.ofen[0], b.z - O.kate.ofen[1]) / 9); } if (za) { dr /= za; korb /= za; naeh /= za; ofen /= za; }
        const st = O.sturm, wind = st * (0.72 + 0.28 * O.boe); ger.setze({ meer: (0.3 + st * 0.42) * naeh, grollen: st * st * 0.62 * naeh, wind: 0.05 + wind * 0.62, regen: O.regnet * 0.4 * (1 - 0.45 * dr) * (1 - 0.3 * korb), dach: O.regnet * (dr * 0.72 + korb * 0.42), ofen: (0.15 + 0.6 * dr) * ofen }, Math.max(dr * 0.92, korb * 0.35), zeit);
      },
      // Kurz vor jedem Bild einer Kamera: Ist ihre Figur drinnen, verschwindet die Hülle der Kate, das Licht wird warm und vor dem Zimmer regnet es nicht
      kamera(kam) {
        let dr = 0; const L = k.aktive; if (kam === k.app.camera || L.length < 2) for (const a of L) dr = Math.max(dr, a.spieler.nDrin || 0);
        else { const e = kam.matrixWorld.elements, px = kam.position.x - e[8] * 9, pz = kam.position.z - e[10] * 9; let d0 = 1e9; for (const a of L) { const q = a.spieler.body, l = Math.hypot(q.x - px, q.z - pz); if (l < d0) { d0 = l; dr = a.spieler.nDrin || 0; } } }
        const s = weich(O.sturm), n = weich(O.nacht), A = BILD.brise, B = BILD.sturm, Nn = BILD.nacht, w = (q) => { const v = A[q] + (B[q] - A[q]) * s; return v + (Nn[q] - v) * n; }, q = weich(dr) * 0.5;
        W.halb.color.copy(t1.copy(P.himmel).lerp(S1, q)); W.halb.groundColor.copy(t1.copy(P.boden).lerp(S2, q)); W.halb.intensity = w('rund') * 1.15 * (1 - q) + 2 * q; W.sonne.color.copy(t1.copy(P.sonne).lerp(S3, q)); W.sonne.intensity = w('staerke') * 1.25 * (1 - q) + 0.9 * q; if (W.S) W.S.wetter(s, n, q);
        if (O.kate) O.kate.kamera(kam, dr, regen.U); if (O.korbKasten) { regen.U.haus.value[1].copy(O.korbKasten.b); regen.U.dach.value.y = O.korbKasten.h; }
      },
      entsorge() { if (zuende) return; zuende = true; ger.entsorge(); for (const f of k.figuren) { const p = f.punkt; delete p.kNah; delete p.kTief; delete p.kYaw; delete p.kPlatz; f.nDrin = 0; } },
    };
    W.jeKamera.push((kam) => O.kamera(kam)); k.nordsee = O; return O;
  },

  // Windfahne mit Windsack: Aktion stellt den Wind eine Stufe weiter, nach dem Sturm wieder auf Brise. Wer das Nordlicht einmal erlebt hat, kann es hier zurückholen
  windfahne(d, k) {
    const y = k.y(d), m = k.welt.maler, N = k.nordsee, H = 4.3; m.ab(d.x, y, d.z); m.rund(0.09, 0.13, H, '#f1ede2', [0, H / 2, 0]); for (let i = 0; i < 4; i++) { const r = 0.139 - (0.7 + i * 0.95) * 0.04 / H; m.rund(r - 0.0016, r + 0.0016, 0.34, '#c94a3f', [0, 0.7 + i * 0.95, 0]); } for (let i = 0; i < 6; i++) m.brocken(0.26, i % 2 ? '#8b9296' : '#777f84', [Math.sin(i * 1.05) * 0.42, 0.08, Math.cos(i * 1.05) * 0.42]); m.kugel(0.13, '#e8b84a', [0, H + 0.05, 0]);
    // Rad zum Drehen, auf Handhöhe
    m.rund(0.05, 0.06, 0.9, HOLZ_DUNKEL, [0.62, 0.45, 0]); m.balken([0.62, 0.86, 0], [0, 0.86, 0], 0.06, HOLZ_DUNKEL, 0.06, true); m.ab(); k.addCylinder(d.x, d.z, 0.3, y + H, y - 0.2).luftig = true;
    k.stapel.form('windrad', () => male((q) => { q.ring(0.27, 0.045, HOLZ, [0, 0, 0]); for (let i = 0; i < 4; i++) { const w = i * PI / 4; q.balken([Math.sin(w) * -0.38, Math.cos(w) * -0.38, 0], [Math.sin(w) * 0.38, Math.cos(w) * 0.38, 0], 0.05, '#c89459', 0.05, true); } q.kugel(0.07, '#e8b84a', [0, 0, 0.04]); }));
    k.stapel.form('windfisch', () => male((q) => { q.kugel(0.3, '#5f7f8c', [0, 0, 0.12], [0.26, 0.72, 1.35]); q.kugel(0.2, '#86a3ab', [0, -0.08, 0.2], [0.3, 0.6, 1.4]); q.teil(new THREE.ConeGeometry(0.26, 0.4, 3), '#4f6d7a', { pos: [0, 0, -0.44], rot: [PI / 2, 0, 0], scale: [0.2, 1, 1] }); q.kasten(0.05, 0.05, 1.5, '#3f3a38', [0, -0.26, 0]); for (const s of [-1, 1]) { q.kugel(0.045, '#17120f', [s * 0.072, 0.07, 0.38]); q.kugel(0.015, '#ffffff', [s * 0.095, 0.085, 0.4]); } }));
    k.stapel.form('windsack', () => male((q) => { for (let i = 0; i < 5; i++) q.teil(new THREE.CylinderGeometry(0.2 - i * 0.026, 0.226 - i * 0.026, 0.35, 12), i % 2 ? '#f6f2ea' : '#e2574a', { pos: [0, 0, 0.18 + i * 0.35], rot: [PI / 2, 0, 0] }); }));
    const rad = k.stapel.neu('windrad'), fisch = k.stapel.neu('windfisch'), sack = k.stapel.neu('windsack'); rad.position.set(d.x + 0.62, y + 1.0, d.z + 0.1); fisch.position.set(d.x, y + H + 0.5, d.z); sack.position.set(d.x, y + H - 0.45, d.z); sack.rotation.order = 'YXZ'; let dreh = 0, ziel = 0; const R = Math.atan2(0.55, 0.8);
    const naechste = () => (N.stufe + 1) % (N.hatLicht ? 6 : 5);
    return {
      x: d.x, y, z: d.z, d, nutzbar: (f) => (Math.hypot(f.body.x - d.x, f.body.z - d.z) < 2.1 && Math.abs(f.body.y - y) < 1.6 && !f.traegt ? 'Wind drehen: ' + WINDSTUFEN[naechste()] : null),
      nutze(f) { N.setzeStufe(naechste()); ziel += PI * 0.75; f.zeige('benutzen', 0.5); k.klang('windfahne', d.x, d.z); k.app.anzeige.zaehlt(WINDSTUFEN[N.stufe] + ', Stufe', Math.min(N.stufe + 1, 6), N.hatLicht ? 6 : 5); },
      step(dt) { dreh += (ziel - dreh) * Math.min(1, dt * 5); },
      bild(zeit) { const s = N.sturm, u = Math.sin(zeit * (2 + s * 6)) * (0.03 + s * 0.07) + (N.boe - 0.5) * 0.3; rad.rotation.z = -dreh; fisch.rotation.y = R + PI + u * 1.4; sack.rotation.y = R + u; sack.rotation.x = 1.25 - klemm(s * 1.25 + 0.12) * 1.18 + Math.sin(zeit * (5 + s * 9)) * 0.05; },
    };
  },

  // Strandkorb für zwei, Blick aufs Meer (nach -z). Sitzt jemand drin, verschwindet die Rückwand für die Kamera
  strandkorb(d, k) {
    const y = k.y(d), N = k.nordsee, st = k.stapel, W1 = '#ece4d2', W2 = '#d8cdb6', B = 1.25, HAUBE = [[0.72, 1.0], [0.76, 1.5], [0.69, 1.95], [0.46, 2.29], [0.1, 2.46], [-0.3, 2.48], [-0.68, 2.38], [-0.95, 2.2]]; // Haube von der Seite: [z, y] von hinten unten nach vorn
    const haube = (m, von, bis) => { const n = 11, br = (2 * B + 0.36) / n; for (let j = von; j < bis; j++) { const [z0, y0] = HAUBE[j], [z1, y1] = HAUBE[j + 1], l = Math.hypot(z1 - z0, y1 - y0) + 0.05; for (let i = 0; i < n; i++) m.kasten(br, l, 0.09, i % 2 ? '#f6f2e8' : '#3f6ea8', [(i - (n - 1) / 2) * br, (y0 + y1) / 2, (z0 + z1) / 2], [Math.atan2(z1 - z0, y1 - y0), 0, 0]); } };
    const wange = (m) => { const s = new THREE.Shape(); s.moveTo(-0.66, 1.1); s.lineTo(0.7, 1.1); for (const [z, yy] of HAUBE.slice(1)) s.lineTo(z, yy - 0.03); s.lineTo(-0.66, 1.1); for (const q of [-1, 1]) m.teil(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }).rotateY(-PI / 2), kunst ? DUNKEL : W1, { pos: [q * (B + 0.1) + 0.05, 0, 0] }); };
    // Am Laptop echtes Geflecht: schmale Stränge laufen im Wechsel vor und hinter den Staken. längs = Richtung der Wand, ort(u, y) = Stelle, da(u, y) = gehört dazu
    const DUNKEL = '#8d6a42', GEFLECHT = ['#d6ac70', '#cda063', '#dfb87e', '#c79a5c'], flechte = (m, quer, u0, u1, y0, y1, ort, da = () => true) => { const a = 0.112, n = Math.round((u1 - u0) / a), kugel = new THREE.SphereGeometry(1, 7, 5); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; let von = null, bis = null; for (let y = y0; y <= y1; y += 0.03) if (da(u, y)) { if (von === null) von = y; bis = y; } if (von !== null) m.balken(ort(u, von), ort(u, bis), 0.03, '#b98c52', 0.03, true); } let j = 0; for (let y = y0 + 0.02; y <= y1; y += 0.05, j++) for (let i = j % 2; i <= n; i += 2) { const u = u0 + (u1 - u0) * i / n; if (da(u - 0.05, y) && da(u + 0.05, y)) m.teil(kugel.clone(), GEFLECHT[(i * 5 + j * 3) % 4], { pos: ort(u, y), scale: quer ? [0.024, 0.027, 0.1] : [0.1, 0.027, 0.024] }); } };
    const imHaube = (z, y) => { let d = false; const P = [[-0.62, 1.15], ...HAUBE.map(([a, b]) => [a - 0.05, b - 0.08])]; P[1][1] = 1.15; for (let i = 0, k = P.length - 1; i < P.length; k = i++) if ((P[i][1] > y) !== (P[k][1] > y) && z < (P[k][0] - P[i][0]) * (y - P[i][1]) / (P[k][1] - P[i][1]) + P[i][0]) d = !d; return d; };
    // innen: Sitz, Fußstützen, gestreifte Polster, Haube von innen. Alles, was die Kamera von hinten verdecken würde, zeigt nur nach vorn
    st.form('korbinnen', () => male((m) => {
      const vorn = (b, h, f, pos, rot) => m.teil(new THREE.PlaneGeometry(b, h), f, { pos, rot }); m.rundkasten(2 * B + 0.1, 0.42, 1.2, 0.05, W2, [0, 0.21, 0.02], undefined, 0.75); m.rundkasten(2 * B - 0.1, 0.16, 1.05, 0.07, '#f3efe4', [0, 0.48, -0.03]); for (let i = 0; i < 7; i++) m.rundkasten(0.16, 0.165, 1.06, 0.06, '#3f6ea8', [-B + 0.2 + i * (2 * B - 0.4) / 6, 0.485, -0.03]);
      for (let i = 0; i < 13; i++) vorn((2 * B - 0.1) / 13, 1.5, i % 2 ? '#f3efe4' : '#3f6ea8', [-B + 0.05 + (i + 0.5) * (2 * B - 0.1) / 13, 1.25, 0.52], [-0.12, PI, 0]); for (let i = 0; i < 13; i++) m.teil(new THREE.PlaneGeometry((2 * B - 0.1) / 13, 1.35), i % 2 ? '#f3efe4' : '#3f6ea8', { pos: [-B + 0.05 + (i + 0.5) * (2 * B - 0.1) / 13, 2.12, 0.0], rot: [PI / 2 + 0.22, 0, 0] });
      for (const s of [-1, 1]) { m.rundkasten(0.16, 0.95, 1.2, 0.06, W1, [s * B, 0.62, 0], undefined, 0.8); m.kasten(0.22, 0.07, 1.1, HOLZ, [s * B, 1.12, -0.05]); vorn(1.15, 1.1, '#e6dcc6', [s * (B - 0.02), 1.62, 0.05], [0, -s * PI / 2, 0]); m.rundkasten(1.0, 0.14, 0.62, 0.05, '#3f6ea8', [s * 0.62, 0.3, -0.86]); m.rund(0.03, 0.03, 0.3, HOLZ, [s * 0.62, 0.14, -0.9]); m.rundkasten(0.52, 0.42, 0.18, 0.09, s > 0 ? '#e2574a' : '#f0c04a', [s * 0.92, 0.76, 0.3], [-0.3, 0, 0]); }
      if (kunst) for (const s of [-1, 1]) { m.kasten(0.02, 1.02, 1.2, DUNKEL, [s * (B + 0.085), 0.58, 0.02]); flechte(m, true, -0.52, 0.58, 0.05, 1.07, (u, y) => [s * (B + 0.1), y, u]); flechte(m, true, -0.95, 0.72, 1.17, 2.44, (u, y) => [s * (B + 0.155), y, u], imHaube); m.balken([s * (B + 0.11), 0, -0.6], [s * (B + 0.11), 1.12, -0.6], 0.09, HOLZ, 0.09, true); m.balken([s * (B + 0.17), 1.12, -0.6], [s * (B + 0.17), 1.12, 0.66], 0.06, HOLZ, 0.06, true); for (let i = 0; i < HAUBE.length - 1; i++) m.balken([s * (B + 0.17), HAUBE[i][1] - 0.1, HAUBE[i][0] - 0.06], [s * (B + 0.17), HAUBE[i + 1][1] - 0.1, HAUBE[i + 1][0] - 0.02], 0.05, '#3f6ea8', 0.05, true); }
      wange(m); haube(m, 5, 7); for (let i = 0; i < 11; i++) m.kugel(0.13, i % 2 ? '#f6f2e8' : '#3f6ea8', [(i - 5) * (2 * B + 0.36) / 11, 2.15, -0.96], [0.98, 0.9, 0.25]); }));
    st.form('korbhuelle', () => male((m) => { // Korbgeflecht außen
      m.rundkasten(2 * B + 0.34, 1.15, 0.18, 0.06, kunst ? DUNKEL : W1, [0, 0.58, 0.66], undefined, 0.78); haube(m, 0, 5);
      if (kunst) { flechte(m, false, -B, B, 0.05, 1.03, (u, y) => [u, y, 0.765]); for (const q of [-1, 1]) m.balken([q * (B + 0.12), 0, 0.7], [q * (B + 0.12), 1.1, 0.7], 0.13, HOLZ, 0.13, true); } else for (let j = 0; j < 6; j++) for (let i = 0; i < 14; i++) m.kasten(0.17, 0.13, 0.03, (i + j) % 2 ? '#c9b48a' : '#e6dabb', [-B - 0.02 + i * (2 * B + 0.04) / 13, 0.16 + j * 0.16, 0.755]); m.balken([-0.4, 1.07, 0.8], [0.4, 1.07, 0.8], 0.08, HOLZ, 0.08, true); for (const q of [-1, 1]) m.kugel(0.09, HOLZ, [q * (B + 0.1), 1.05, 0.72]); m.kugel(0.2, '#ffd45e', [0, 1.62, 0.8], [0.84, 1.14, 0.25]); }));
    const w = (d.dreh || 0) * PI / 180, c = Math.cos(w), s = Math.sin(w), ort = (dx, dz) => [d.x + dx * c + dz * s, d.z - dx * s + dz * c], innen = st.neu('korbinnen'), huelle = st.neu('korbhuelle'); for (const n of [innen, huelle]) { n.position.set(d.x, y, d.z); n.rotation.y = w; }
    st.form('korbdecke', deckeForm('#c8483f', '#f3e8d2')); const plaetze = [-0.6, 0.6].map((dx) => { const [x, z] = ort(dx, 0.02), n = st.neu('korbdecke'), r = ort(dx * 1.1, -1.9); n.position.set(x, y + 0.36, z); n.rotation.y = w + PI; return { x, y: y + 0.42, z, w: w + PI, raus: r, kam: { nah: 0.56, tief: -0.21 }, decke: n, korb: true, kueken: [...ort(0, 0), y + 0.56] }; });
    const S = sitze(k, N, plaetze, { text: 'In den Strandkorb setzen', spruch: d.texte && d.texte.sitzen }), quer = Math.abs(s) > 0.7; N.sitze.push(S); N.korbKasten = { b: new THREE.Vector4(d.x, d.z, B + 0.15, 0.85), h: y + 2.3 };
    k.addBox(d.x, d.z, quer ? 1.1 : 2 * B, quer ? 2 * B : 1.1, y + 0.5, y - 0.2).luftig = true; const [rx, rz] = ort(0, 0.62); Object.assign(k.addBox(rx, rz, quer ? 0.3 : 2 * B + 0.3, quer ? 2 * B + 0.3 : 0.3, y + 2.3, y - 0.2), { luftig: true, glatt: true });
    return { x: d.x, y, z: d.z, d, S, nutzbar: S.nutzbar, nutze: S.nutze, step: S.step, bild() { S.bild(); huelle.visible = !plaetze.some((p) => p.wer && k.aktive.some((a) => a.spieler === p.wer)); } };
  },

  // Begehbare Kate: Tür im Süden, großes Fenster zum Meer, Ofen, zwei Sessel und die Teestunde
  kate(d, k) {
    const W = k.welt, y = k.y(d), N = k.nordsee, st = k.stapel, { b, t, h, tuer, fenster } = KATE, innen = baueInnen(!!W.S), huelle = new THREE.Mesh(baueHuelle(), W.material), X = (x) => d.x + x, Z = (z) => d.z + z; huelle.name = 'kate-aussen'; for (const m of [innen, huelle]) { m.position.set(d.x, y, d.z); W.scene.add(m); } huelle.castShadow = huelle.receiveShadow = W.hoch;
    // Scheibe: Tropfen laufen herunter, wenn es regnet
    const scheibe = new THREE.Mesh(new THREE.PlaneGeometry(fenster[1], fenster[3] - fenster[2]), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { zeit: { value: 0 }, nass: { value: 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv * vec2(4.6, 1.6); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float zeit, nass; varying vec2 vU; float zuf(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5); }
        void main() { float a = 0.05, x = vU.x * 7.0, i = floor(x); for (int j = 0; j < 2; j++) { float r = zuf(vec2(i, float(j))), v = vU.y * 0.8 + zeit * (0.06 + r * 0.16) + r * 9.0, q = fract(v), n = zuf(vec2(i, floor(v) + float(j) * 7.0)), m = 0.5 + sin(vU.y * 9.0 + r * 20.0) * 0.12 + (r - 0.5) * 0.5, d = abs(fract(x) - m); if (n < nass * 0.8) { a += smoothstep(0.1, 0.02, length(vec2(d, (q - 0.08) * 6.0))) * 0.75; a += smoothstep(0.05, 0.0, d) * smoothstep(0.06, 0.1, q) * smoothstep(0.75, 0.1, q) * 0.3; } }
        vec2 g = vU * 13.0, c = floor(g); float t = zuf(c + 3.0); a += step(1.0 - nass * 0.5, t) * smoothstep(0.24, 0.1, length(fract(g) - 0.3 - 0.4 * vec2(zuf(c), zuf(c + 5.0)))) * 0.4; gl_FragColor = vec4(0.86, 0.93, 0.96, min(a, 0.7)); }` })); scheibe.position.set(X(fenster[0]), y + (fenster[2] + fenster[3]) / 2, Z(-t / 2 - 0.1)); scheibe.name = 'scheibe'; scheibe.renderOrder = 5; W.scene.add(scheibe); if (W.S) W.S.kate({ innen, scheibe, x: d.x, y, z: d.z, breite: fenster[1], hoehe: fenster[3] - fenster[2] });
    // Dunkler Boden vor der offenen Seite, damit drinnen kein heller Sand ins Bild leuchtet
    const vorplatz = new THREE.Mesh(male((m) => { for (let i = 0; i < 6; i++) m.teil(new THREE.PlaneGeometry(60, 3), ['#4a2d1b', '#38220f', '#2a1a10', '#20140e', '#1a110d', '#17100d'][i], { pos: [0, 0, i * 3 + 1.5], rot: [-PI / 2, 0, 0] }); }), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); vorplatz.position.set(d.x, y - 0.02, Z(t / 2 + 0.02)); vorplatz.visible = false; W.scene.add(vorplatz);
    // Kollision: Wände mit Türöffnung, Möbel, Türschwelle
    const kasten = (x, z, bb, tt, ob, un = -0.8, mehr) => Object.assign(k.addBox(X(x), Z(z), bb, tt, y + ob, y + un), { luftig: true, ...mehr }), G = { glatt: true }, T = tuer; kasten(0, 0, b + 0.5, t + 0.5, 0); kasten(T[0], t / 2 + 0.65, T[1] + 0.5, 0.8, 0); kasten(0, -t / 2 - 0.13, b + 0.5, 0.26, 7, -0.8, G); for (const s of [-1, 1]) kasten(s * (b / 2 + 0.13), 0, 0.26, t + 0.5, 7, -0.8, G); const x0 = -b / 2 - 0.26, x1 = T[0] - T[1] / 2, x2 = T[0] + T[1] / 2, x3 = b / 2 + 0.26; kasten((x0 + x1) / 2, t / 2 + 0.13, x1 - x0, 0.26, 7, -0.8, G); kasten((x2 + x3) / 2, t / 2 + 0.13, x3 - x2, 0.26, 7, -0.8, G); kasten(T[0], t / 2 + 0.13, T[1], 0.26, 7, T[2] + 0.2, G);
    kasten(2.9, -1.85, 1.4, 1.15, 2.1, -0.5, G); kasten(TISCH.x, TISCH.z, 1.3, 1.3, TISCH.y, -0.5); for (const p of SESSEL) kasten(p.x, p.z, 1.15, 0.95, 0.5, -0.5); kasten(-b / 2 + 0.55, 1.35, 1.1, 2.5, 0.75, -0.5);
    // Feuer im Ofen
    if (W.S) st.form('flamme', () => new THREE.PlaneGeometry(0.3, 0.44).translate(0, 0.2, 0), W.S.flamme(0.3, 0.44)); else st.form('flamme', () => male((m) => { m.kegel(0.09, 0.36, '#ffb13a', [0, 0.18, 0]); m.kegel(0.05, 0.22, '#fff0a0', [0, 0.12, 0.03]); }), new THREE.MeshBasicMaterial({ vertexColors: true })); const flammen = [-0.14, 0, 0.13].map((q, i) => { const n = st.neu('flamme'); n.position.set(X(2.9 + q), y + 0.36, Z(-1.22 + (i % 2) * 0.03)); return n; });
    // ---------- Teestunde: Kluntje, Tee, Sahne, drei Schlückchen ----------
    const RAND = '#4a76b8'; st.form('tasse', () => male((m) => { m.teil(new THREE.CylinderGeometry(0.19, 0.11, 0.17, kunst ? 36 : 18, 1, true), '#fbfaf5', { pos: [0, 0.105, 0] }); m.teil(new THREE.CylinderGeometry(0.18, 0.1, 0.165, kunst ? 36 : 18, 1, true).scale(-1, 1, 1), '#eeeae0', { pos: [0, 0.107, 0] }); m.rund(0.11, 0.09, 0.03, '#fbfaf5', [0, 0.02, 0]); m.ring(0.187, 0.012, RAND, [0, 0.19, 0], [PI / 2, 0, 0]); m.ring(0.06, 0.017, '#fbfaf5', [0.2, 0.11, 0]); for (let i = 0; i < 8; i++) { const w = i * PI / 4; m.kugel(0.022, i % 2 ? '#c94a5f' : RAND, [Math.sin(w) * 0.162, 0.11, Math.cos(w) * 0.162]); } }));
    st.form('untertasse', () => male((m) => { if (kunst) m.teil(new THREE.CylinderGeometry(0.27, 0.17, 0.035, 40), '#fbfaf5', { pos: [0, 0.018, 0] }); else m.rund(0.27, 0.17, 0.035, '#fbfaf5', [0, 0.018, 0]); m.ring(0.255, 0.012, RAND, [0, 0.036, 0], [PI / 2, 0, 0]); })); st.form('tee', () => male((m) => { m.teil(new THREE.CircleGeometry(1, 20), '#a4541c', { rot: [-PI / 2, 0, 0] }); m.teil(new THREE.RingGeometry(0.82, 1, 20), '#c9782e', { rot: [-PI / 2, 0, 0], pos: [0, 0.002, 0] }); })); st.form('kandis', () => male((m) => { m.brocken(0.062, '#fff3da', [0, 0, 0], [1.2, 1, 1]); m.brocken(0.034, '#ffffff', [0.045, 0.02, 0.02]); }));
    st.form('sahne', () => male((m) => { m.kugel(0.06, '#fff6e6', [0, 0, 0], [1, 0.4, 1]); m.kugel(0.042, '#fffdf6', [0.05, 0.008, 0.02], [1, 0.4, 1]); m.kugel(0.036, '#fff9ee', [-0.045, 0.006, -0.026], [1, 0.4, 1]); })); st.form('strahl', () => male((m) => { m.rund(0.018, 0.013, 1, '#b8621f', [0, -0.5, 0]); }));
    st.form('kanne', () => male((m) => { m.kugel(0.22, '#fbfaf5', [0, 0.2, 0], [1, 0.86, 1]); m.kugel(0.13, '#fbfaf5', [0, 0.35, 0], [1, 0.5, 1]); m.kugel(0.035, '#d9a441', [0, 0.43, 0]); m.ring(0.13, 0.013, RAND, [0, 0.345, 0], [PI / 2, 0, 0]); m.balken([0.17, 0.16, 0], [0.4, 0.34, 0], 0.07, '#fbfaf5', 0.07, true); m.ring(0.12, 0.024, '#fbfaf5', [-0.26, 0.22, 0]); for (let i = 0; i < 6; i++) { const w = i * PI / 3; m.kugel(0.036, i % 2 ? '#c94a5f' : RAND, [Math.sin(w) * 0.212, 0.2, Math.cos(w) * 0.212], [1, 1, 0.5]); } }));
    st.form('kaennchen', () => male((m) => { m.rund(0.075, 0.09, 0.17, '#fbfaf5', [0, 0.085, 0]); m.ring(0.078, 0.01, RAND, [0, 0.165, 0], [PI / 2, 0, 0]); m.ring(0.05, 0.014, '#fbfaf5', [-0.1, 0.09, 0]); m.kugel(0.03, '#fbfaf5', [0.08, 0.155, 0], [1.5, 0.7, 0.9]); m.teil(new THREE.CircleGeometry(0.066, 12), '#fff8ea', { pos: [0, 0.155, 0], rot: [-PI / 2, 0, 0] }); }));
    const ty = y + TISCH.y + 0.015, kanneRuhe = [X(TISCH.kanne[0]), ty + 0.1, Z(TISCH.kanne[2])], kanne = st.neu('kanne'), strahl = st.neu('strahl'), kaenn = st.neu('kaennchen'), kaennRuhe = [X(TISCH.x + 0.36), ty, Z(TISCH.z - 0.24)]; strahl.visible = false; kanne.rotation.order = kaenn.rotation.order = 'YXZ'; let giesst = null; // { p, t, was }
    st.form('katendecke', deckeForm('#4a6fa0', '#f1e8d4'));
    const plaetze = SESSEL.map((s, i) => { const [tx, tz] = TISCH.tassen[i], n = st.neu('katendecke'); n.position.set(X(s.x), y + 0.36, Z(s.z)); n.rotation.y = s.w; const u = st.neu('untertasse'), ta = st.neu('tasse'); u.position.set(X(tx), ty, Z(tz)); ta.position.set(X(tx), ty + 0.03, Z(tz)); const tee = st.neu('tee', ta), kl = st.neu('kandis', ta), wolke = Array.from({ length: 7 }, () => st.neu('sahne', ta)); return { x: X(s.x), y: y + 0.42, z: Z(s.z), w: s.w, raus: [X(s.x) + (i ? 0.2 : -0.2), Z(s.z) + 1.5], kam: { nah: 0.5, tief: -0.1, w: PI + (i ? -0.2 : 0.2) }, decke: n, kueken: [X(-0.7), Z(-0.6), y], tasse: ta, ort: [X(tx), ty + 0.03, Z(tz)], tee, kl, wolke, stand: 0, tt: 9, menge: 0, trinkt: 0 }; });
    const TX = d.texte || {}, TEXTE = ['Kluntje in die Tasse', 'Tee einschenken', 'Sahne dazu', 'Schlückchen trinken', 'Schlückchen trinken', 'Letztes Schlückchen'];
    const tut = {
      text: (p) => (p.t < 1.2 || p.sperre > 0 ? null : TEXTE[p.stand]),
      los(p, f) {
        if (p.sperre > 0 || p.t < 1.2) return; const [x, , z] = p.ort; p.tt = 0; p.wach = 0;
        if (p.stand === 0) { p.sperre = 1.2; k.klang('kluntje', x, z); } else if (p.stand === 1) { if (giesst) return; p.sperre = 3.4; giesst = { p, t: 0, was: 'tee' }; } else if (p.stand === 2) { if (giesst) return; p.sperre = 3.6; giesst = { p, t: 0, was: 'sahne' }; }
        else { p.sperre = 2.6; p.trinkt = 2.2; f.zeige('benutzen', 1.9); k.klang('schluck', x, z); if (p.stand === 5) { k.partikel.puff('herz', p.x, p.y + 1.1, p.z, { zahl: 5 }); if (TX.dank) k.sage(f.punkt, f.modell.kopfHoehe + 0.2, f.name, k.text(TX.dank), 2.6, f.farbe); O.getrunken++; } }
        p.vor = p.stand; p.stand = (p.stand + 1) % 6;
      },
    };
    const S = sitze(k, N, plaetze, { text: 'In den Sessel setzen', tut, spruch: TX.sessel }); N.sitze.push(S); let rauch = 0, dampf = 0; const v = new THREE.Vector3();
    const O = {
      x: X(-0.7), y, z: Z(-0.5), d, S, kateDing: true, getrunken: 0, ofen: [X(2.9), Z(-1.5)], huelle, innen, nutzbar: S.nutzbar, nutze: S.nutze,
      drin: (f) => { const q = f.body; return Math.abs(q.x - d.x) < b / 2 + 0.05 && q.z > Z(-t / 2 - 0.1) && q.z < Z(t / 2 + 0.05) && q.y > y - 0.6 && q.y < y + h ? 1 : 0; },
      step(dt) {
        S.step(dt); for (const p of plaetze) { p.tt += dt; const nah = p.wer && p.t > 1.2 && (p.stand > 0 || p.vor === 5) && p.tt < 6; p.kam.tief = nah ? 0.2 : -0.1; p.kam.nah = nah ? 0.42 : 0.5; if (p.sperre > 0) p.sperre -= dt; if (p.trinkt > 0) { p.trinkt -= dt; if (p.trinkt <= 1.1 && p.trinkt + dt > 1.1) p.menge = Math.max(0, p.menge - 0.34); } if (!p.wer && p.trinkt <= 0 && p.stand === 0) p.menge = 0; }
        if (giesst) { const g = giesst, [x, , z] = g.p.ort; g.t += dt; if (g.was === 'tee') { if (g.t > 0.7 && !g.an) { g.an = true; k.klang('teeguss', x, z); } if (g.t > 0.75 && g.t < 2.6) g.p.menge = Math.min(1, g.p.menge + dt / 1.8); if (g.t > 1.15 && !g.knack) { g.knack = true; k.klang('kandis', x, z); if (TX.kandis && g.p.wer) k.sage(g.p.wer.punkt, g.p.wer.modell.kopfHoehe + 0.2, g.p.wer.name, k.text(TX.kandis), 2, g.p.wer.farbe); } if (g.t > 3.3) giesst = null; } else { if (g.t > 0.7 && !g.an) { g.an = true; g.p.sahneT = 0; k.klang('sahne', x, z); } if (g.t > 2 && !g.sagt) { g.sagt = true; if (TX.sahne && g.p.wer) k.sage(g.p.wer.punkt, g.p.wer.modell.kopfHoehe + 0.2, g.p.wer.name, k.text(TX.sahne), 2.6, g.p.wer.farbe); } if (g.t > 2.6) giesst = null; } }
        for (const p of plaetze) if (p.sahneT !== undefined) { p.sahneT += dt; if (p.menge <= 0.01) p.sahneT = undefined; }
        if ((rauch -= dt) < 0) { rauch = 0.55; k.partikel.puff('rauch', X(2.4), y + h + 5, Z(-0.5), kunst ? { zahl: 2, faktor: 0.75, farbe: '#8f959b' } : { zahl: 1, faktor: 1.1 + N.sturm * 0.4 }); }
        if ((dampf -= dt) < 0) { dampf = 0.5; for (const p of plaetze) if (p.menge > 0.2) k.partikel.puff('rauch', p.ort[0], p.ort[1] + 0.24, p.ort[2], { zahl: 1, faktor: 0.2, farbe: '#ffffff' }); }
      },
      bild(zeit, dt) {
        S.bild(); void dt; const f = 0.94 + Math.sin(zeit * 9) * 0.018 + Math.sin(zeit * 5.3 + 1) * 0.026; innen.material.color.setRGB(f * 1.03, f, f * 0.985); flammen.forEach((n, i) => { n.scale.set(1 + Math.sin(zeit * 11 + i * 2) * 0.15, 0.85 + Math.sin(zeit * 13 + i * 1.7) * 0.22 + (i === 1 ? 0.25 : 0), 1); n.rotation.z = Math.sin(zeit * 7 + i) * 0.12; });
        scheibe.material.uniforms.zeit.value = zeit; scheibe.material.uniforms.nass.value = N.regnet;
        for (const p of plaetze) {
          const m = p.menge, q = m > 0.01; p.tee.visible = q; const r = 0.112 + m * 0.055; p.tee.position.y = 0.035 + m * 0.115; p.tee.scale.set(r, 1, r);
          const fall = p.stand > 0 || p.vor === 5 ? klemm(p.tt / 0.45) : 1; p.kl.visible = p.stand > 0; if (p.stand === 1) p.kl.position.y = 0.06 + (1 - fall * fall) * 0.55; else p.kl.position.y = 0.05; p.kl.scale.setScalar(p.stand > 1 ? Math.max(0.35, 1 - (p.stand - 1) * 0.12) : 1); p.kl.rotation.y = 0.6;
          p.wolke.forEach((n, i) => { const t0 = p.sahneT === undefined ? -1 : p.sahneT - 0.25 - i * 0.16; n.visible = t0 > 0 && q; if (!n.visible) return; const a = 1 - Math.exp(-t0 * 0.75), w = i * 2.4 + t0 * 0.09, rr = (i ? 0.105 : 0) * a * (0.6 + (i % 3) * 0.3); n.position.set(Math.sin(w) * rr, p.tee.position.y + 0.004 + Math.sin(Math.min(1, t0 * 0.9) * PI) * 0.012, Math.cos(w) * rr); n.rotation.y = w * 1.6; const g = (0.25 + a * 0.85) * (0.7 + m * 0.3); n.scale.set(g, 0.5 + a * 0.3, g); });
          const tr = p.trinkt > 0 ? weich(Math.min(1, (2.2 - p.trinkt) / 0.6)) * weich(Math.min(1, p.trinkt / 0.5)) : 0; p.tasse.position.set(p.ort[0] + (p.x + Math.sin(p.w) * 0.42 - p.ort[0]) * tr, p.ort[1] + tr * 0.62, p.ort[2] + (p.z + Math.cos(p.w) * 0.42 - p.ort[2]) * tr); p.tasse.rotation.set(-0.5 * tr * (p.trinkt < 1.5 ? 1 : 0.2), 0, 0);
        }
        // Kanne und Sahnekännchen heben sich von selbst zur Tasse
        const hebe = (n, ruhe, was, lang, hoehe, kipp) => { const an = giesst && giesst.was === was, g = giesst, q = an ? weich(g.t / 0.6) * weich((lang - g.t) / 0.6) : 0; if (an) { const [x, yy, z] = g.p.ort, s = x < d.x - 0.7 ? 1 : -1; v.set(x + s * (was === 'tee' ? 0.47 : 0.15), yy + hoehe, z); n.position.set(ruhe[0] + (v.x - ruhe[0]) * q, ruhe[1] + (v.y - ruhe[1]) * q + Math.sin(q * PI) * 0.12, ruhe[2] + (v.z - ruhe[2]) * q); n.rotation.y = (s > 0 ? PI : 0) * q; n.rotation.z = -kipp * weich((q - 0.6) / 0.4); } else { n.position.set(...ruhe); n.rotation.set(0, 0, 0); } return q; };
        hebe(kanne, kanneRuhe, 'tee', 3.2, 0.34, 0.62); hebe(kaenn, kaennRuhe, 'sahne', 2.5, 0.28, 1.0); const g = giesst; strahl.visible = !!g && (g.was === 'tee' ? g.t > 0.75 && g.t < 2.6 : false); if (strahl.visible) { strahl.position.set(g.p.ort[0] + (g.p.ort[0] < d.x - 0.7 ? 0.05 : -0.05), g.p.ort[1] + 0.46, g.p.ort[2]); strahl.scale.set(1, 0.34, 1); }
      },
      kamera(kam, dr, U) { const an = dr < 0.35; huelle.visible = an; vorplatz.visible = !an; const q = weich(dr) * 5; U.haus.value[0].set(d.x, Z(q), b / 2 + 0.3 + q * 0.6, t / 2 + 0.3 + q); U.dach.value.x = an ? y + h + 3 : y + 30; },
    };
    N.kate = O; return O;
  },

  // Robbe auf der Sandbank. Kraulen geht immer. Nach dem Abspann ("ei": Bedingung) liegt das goldene Ei bei ihr. Wer es wärmt, erlebt, wer darin wohnt
  robbe(d, k) {
    const y = k.y(d), st = k.stapel, w = (d.dreh || 0) * PI / 180, s = Math.sin(w), c = Math.cos(w), F1 = '#8e979c', F2 = '#b9c0c2', TX = d.texte || {}, ort = (dx, dz) => [d.x + dx * c + dz * s, d.z - dx * s + dz * c];
    st.form('robbe', () => male((m) => { m.kugel(0.62, F1, [0, 0.46, 0], [1, 0.78, 1.7], F2); m.kugel(0.42, F1, [0, 0.36, -0.95], [0.85, 0.72, 1.5], F2); m.kugel(0.5, F2, [0, 0.36, 0.3], [0.86, 0.7, 1.2]); for (const q of [-1, 1]) { m.kugel(0.22, ton(F1, 0.9), [q * 0.62, 0.14, 0.42], [1.5, 0.35, 0.8]); m.kugel(0.2, ton(F1, 0.9), [q * 0.17, 0.26, -1.68], [0.75, 0.35, 1.4]); } for (const [x, yy, z, r] of [[0.3, 0.86, 0.1, 0.09], [-0.22, 0.9, -0.3, 0.11], [0.12, 0.88, -0.62, 0.08], [-0.4, 0.74, 0.35, 0.07], [0.42, 0.66, -0.5, 0.08]]) m.kugel(r, '#6b757b', [x, yy, z], [1.2, 0.35, 1.2]); }));
    const kopf = (auf) => () => male((m) => { m.kugel(0.4, F1, [0, 0, 0], [1, 0.94, 1.02], F2); m.kugel(0.2, '#d5d9d8', [0, -0.08, 0.32], [1.25, 0.8, 0.8]); m.kugel(0.065, '#2a2422', [0, 0.02, 0.485], [1.3, 0.85, 0.7]); m.kugel(0.018, '#ffffff', [0.02, 0.045, 0.525]); for (const q of [-1, 1]) { if (auf) { m.kugel(0.082, '#17120f', [q * 0.185, 0.09, 0.325]); m.kugel(0.026, '#ffffff', [q * 0.185 + 0.025, 0.125, 0.395]); } else for (let i = 0; i < 5; i++) m.kugel(0.018, '#2a2422', [q * 0.185 + (i - 2) * 0.034, 0.075 - (4 - (i - 2) * (i - 2)) * 0.007, 0.372 - Math.abs(i - 2) * 0.008]); for (let i = 0; i < 3; i++) m.balken([q * 0.12, -0.07 - i * 0.03, 0.44], [q * 0.4, -0.03 - i * 0.07, 0.42], 0.01, '#f2f2ee', 0.01); m.kugel(0.05, '#d99a94', [q * 0.27, -0.02, 0.29], [1, 0.6, 0.5]); } });
    st.form('robbenkopf', kopf(false)); st.form('robbenkopfauf', kopf(true)); const leib = st.neu('robbe'), zu1 = st.neu('robbenkopf'), auf1 = st.neu('robbenkopfauf'); leib.position.set(d.x, y, d.z); leib.rotation.y = w; for (const n of [zu1, auf1]) n.rotation.order = 'YXZ'; const so = k.addCylinder(d.x, d.z, 0.75, y + 0.75, y - 0.3); so.luftig = true;
    // Das Ei und das Möwenküken im Friesennerz
    st.form('nordei', () => formAus(eiBau('#ffd24a', '#fff3b8'))); st.form('moewenkueken', () => male((m) => {
      const pelz = '#dfe3e4', gelb = '#f7c91f', kante = '#e0ae10'; m.teil(new THREE.CylinderGeometry(0.13, 0.225, 0.3, 16), gelb, { pos: [0, 0.24, 0] }); m.ring(0.222, 0.018, kante, [0, 0.1, 0], [PI / 2, 0, 0]); m.kugel(0.17, pelz, [0, 0.47, 0.02]); m.teil(new THREE.SphereGeometry(0.2, 16, 9, 0, PI * 2, 0, PI * 0.56), gelb, { pos: [0, 0.485, -0.02], rot: [-0.42, 0, 0] }); m.ring(0.185, 0.02, kante, [0, 0.475, 0.07], [0.35, 0, 0], [1, 1, 1]);
      m.kegel(0.045, 0.13, '#f0a03a', [0, 0.445, 0.215], [PI / 2, 0, 0]); for (const q of [-1, 1]) { m.kugel(0.028, '#17120f', [q * 0.068, 0.5, 0.165]); m.kugel(0.0095, '#ffffff', [q * 0.068 + 0.009, 0.512, 0.188]); m.kugel(0.026, '#f0b8ae', [q * 0.105, 0.45, 0.145], [1, 0.7, 0.4]); m.kapsel(0.05, 0.13, gelb, [q * 0.185, 0.27, 0.02], [0, 0, q * 0.5]); m.kugel(0.036, pelz, [q * 0.235, 0.18, 0.03]); m.rund(0.052, 0.056, 0.1, '#3f6ea8', [q * 0.075, 0.07, 0.02]); m.kugel(0.056, '#3f6ea8', [q * 0.075, 0.032, 0.055], [1, 0.6, 1.5]); } for (let i = 0; i < 3; i++) m.kugel(0.017, '#fffaf0', [0, 0.17 + i * 0.075, 0.2 - i * 0.026]); for (const [x, yy] of [[0.04, 0.6], [-0.05, 0.58]]) m.kugel(0.016, '#8f979b', [x, yy, 0.12]); }));
    const [ex, ez] = ort(1.05, 0.55), ey = k.welt.gelaendeHoehe(ex, ez), ei = st.neu('nordei'), kk = st.neu('moewenkueken'); ei.scale.setScalar(2.1); kk.visible = false; let wach = 0, freude = 0, schnarch = 2, schluepf = -1, da = false, piep = 5; const K = { x: ex, y: ey, z: ez, w: w, huepf: 0, tempo: 0 }; const mund = { x: d.x, y, z: d.z };
    const eiDa = () => !da && schluepf < 0 && k.wenn(d.ei || 'gesehen:abspann'), v0 = 0.02;
    const O = {
      x: d.x, y, z: d.z, d, robbe: true, K, get geschluepft() { return da; }, get eiDa() { return eiDa(); },
      nutzbar(f) { const b = f.body; if (f.traegt || Math.abs(b.y - y) > 1.8) return null; if (eiDa() && Math.hypot(b.x - ex, b.z - ez) < 2) return 'Ei wärmen'; return Math.hypot(b.x - d.x, b.z - d.z) < 1.9 && freude <= 0 ? 'Robbe kraulen' : null; },
      nutze(f) { f.zeige('benutzen', 0.8); if (eiDa() && Math.hypot(f.body.x - ex, f.body.z - ez) < 2) { schluepf = 0; k.klang('piep', ex, ez); k.partikel.puff('herz', ex, ey + 0.8, ez, { zahl: 3 }); return; } freude = 2.6; k.klang('robbe', d.x, d.z); k.partikel.puff('herz', d.x + s * 1.2, y + 1.2, d.z + c * 1.2, { zahl: 4 }); if (TX.kraulen) k.sage(mund, 1.5, k.name('robbe'), k.text(TX.kraulen), 2.4); },
      step(dt) {
        let nah = 1e9; for (const a of k.aktive) nah = Math.min(nah, Math.hypot(a.spieler.body.x - d.x, a.spieler.body.z - d.z)); wach += ((nah < 4.5 || freude > 0 ? 1 : 0) - wach) * Math.min(1, dt * 1.6); if (freude > 0) freude -= dt; if (wach < 0.3 && nah < 13 && (schnarch -= dt) < 0) { schnarch = 4.6 + Math.random(); k.klang('schnarchen', d.x, d.z); }
        if (schluepf >= 0) { const v = schluepf; schluepf += dt; for (const t of [0.9, 1.7, 2.3]) if (v < t && schluepf >= t) k.klang('piep', ex, ez); if (v < 3 && schluepf >= 3) { da = true; k.partikel.puff('schale', ex, ey + 0.5, ez, { zahl: 14 }); k.partikel.puff('gold', ex, ey + 0.6, ez); k.klang('goldei', ex, ez); K.huepf = 1; if (TX.moin) k.sage(K, 1.25, k.name('moewenkueken'), k.text(TX.moin), 3); k.setze('kueken', true); schluepf = -1; } }
        if (!da) return;
        // Das Küken läuft mit, setzt sich dazu, wenn jemand sitzt, und schaukelt auf dem Wasser
        const wer = k.aktive.slice().sort((a, b) => Math.hypot(a.spieler.body.x - K.x, a.spieler.body.z - K.z) - Math.hypot(b.spieler.body.x - K.x, b.spieler.body.z - K.z))[0]; if (!wer) return; const b = wer.spieler.body, pl = wer.spieler.punkt.kPlatz, W = k.welt; let zx, zz, zy = null, halt = 1.5;
        if (pl && pl.kueken) { [zx, zz, zy] = pl.kueken; halt = 0.12; } else { zx = b.x; zz = b.z; } const dx = zx - K.x, dz = zz - K.z, l = Math.hypot(dx, dz);
        if (l > 24) { K.x = b.x - Math.sin(wer.spieler.blick) * 1.4; K.z = b.z - Math.cos(wer.spieler.blick) * 1.4; K.y = b.y; k.partikel.puff('stern', K.x, K.y + 0.5, K.z, { zahl: 4 }); return; }
        const v = l > halt ? Math.min(5.6, 1.6 + (l - halt) * 1.9) : 0; K.tempo += (v - K.tempo) * Math.min(1, dt * 7); if (l > 0.05 && K.tempo > 0.05) { const q = Math.min(l, K.tempo * dt); K.x += dx / l * q; K.z += dz / l * q; } const blick = v > 0.2 ? Math.atan2(dx, dz) : pl ? pl.w : Math.atan2(b.x - K.x, b.z - K.z); K.w += kurz(blick - K.w) * Math.min(1, dt * 7);
        let bo = groundHeightAt(k.solids, K.x, K.z, K.y + 1.1); if (bo === -Infinity) bo = W.gelaendeHoehe(K.x, K.z); const wa = W.wasserAn(K.x, K.z); if (wa && wa.y - 0.08 > bo) bo = wa.y - 0.08; if (zy !== null && l < 1.2) bo = zy; K.y += (bo - K.y) * Math.min(1, dt * (bo > K.y ? 14 : 9)); if (K.huepf > 0) K.huepf = Math.max(0, K.huepf - dt / 1.6);
        if ((piep -= dt) < 0) { piep = 9 + Math.random() * 12; if (!pl) k.klang('moewenkueken', K.x, K.z); }
      },
      bild(zeit) {
        const at = Math.sin(zeit * 1.1) * v0, q = weich(wach), j = freude > 0 ? Math.sin(zeit * 11) * 0.06 * Math.min(1, freude) : 0; leib.scale.set(1 + at, 1 + at * 1.6, 1); leib.rotation.z = j; const hx = Math.sin(zeit * 0.6) * 0.18 * q; for (const n of [zu1, auf1]) { const [x, z] = ort(j * 2, 1.18 + q * 0.02); n.position.set(x, y + 0.34 + q * 0.4 + at * 2, z); n.rotation.set(0.12 - q * 0.22 + (freude > 0 ? -0.2 : 0), w + hx, j * 2); } zu1.visible = q < 0.45 || freude > 0.6; auf1.visible = !zu1.visible;
        const e = eiDa() || schluepf >= 0; ei.visible = e; if (e) { const u = schluepf >= 0 ? Math.min(1, 0.3 + schluepf / 3) : 0.12 + 0.1 * Math.sin(zeit * 0.5); ei.position.set(ex, ey + 0.38 + (schluepf >= 0 ? Math.abs(Math.sin(schluepf * 6)) * 0.12 * u : 0), ez); ei.rotation.set(0, zeit * 0.2, Math.sin(zeit * (schluepf >= 0 ? 19 : 1.6)) * 0.22 * u); if (Math.random() < 0.05) k.partikel.puff('glitzer', ex, ey + 0.6, ez, { zahl: 1 }); }
        kk.visible = da; if (da) { const lauf = Math.min(1, K.tempo / 2), hu = K.huepf > 0 ? Math.abs(Math.sin(K.huepf * PI * 4)) * 0.45 : 0; kk.position.set(K.x, K.y + hu + Math.abs(Math.sin(zeit * 13)) * 0.07 * lauf, K.z); kk.rotation.set(0, K.w, Math.sin(zeit * 13) * 0.13 * lauf + Math.sin(zeit * 1.4) * 0.03); kk.scale.setScalar(1.25); }
      },
      fertig() { if (k.ist('kueken')) { da = true; } },
    };
    return O;
  },

  // Glockenboje: Aktion läutet und führt nach "ziel". Schwimmt auf den Wellen, "versunken": steht schief am Meeresgrund. raus: [x, z, y] hier kommt man an
  boje(d, k) {
    const st = k.stapel, y0 = k.y(d); st.form('boje', () => male((m) => { m.rund(0.95, 1.05, 0.5, '#c94a3f', [0, 0.05, 0], undefined, 0.75); m.ring(1.02, 0.1, '#3a3e44', [0, 0.12, 0], [PI / 2, 0, 0]); m.kegel(0.8, 0.9, '#a83d34', [0, -0.55, 0], [PI, 0, 0], 0.6); for (let i = 0; i < 4; i++) { const w = i * PI / 2 + PI / 4, x = Math.sin(w), z = Math.cos(w); m.balken([x * 0.72, 0.28, z * 0.72], [x * 0.3, 2.3, z * 0.3], 0.09, i % 2 ? '#f1ede2' : '#c94a3f', 0.09, true); } for (const [h, r] of [[0.9, 0.62], [1.65, 0.46]]) m.ring(r, 0.045, '#f1ede2', [0, h, 0], [PI / 2, 0, 0]); m.rund(0.36, 0.42, 0.16, '#c94a3f', [0, 2.36, 0]); m.kugel(0.17, '#ffe08a', [0, 2.58, 0], [1, 1.1, 1]); m.kegel(0.22, 0.16, '#3a3e44', [0, 2.8, 0]); for (let i = 0; i < 8; i++) m.kugel(0.13, i % 2 ? '#5f7a58' : '#7d9468', [Math.sin(i * 0.8) * 1.0, -0.12, Math.cos(i * 0.8) * 1.0], [1, 0.8, 1]); }));
    st.form('bojenglocke', () => male((m) => { m.teil(new THREE.CylinderGeometry(0.1, 0.27, 0.36, 16), '#d9a441', { pos: [0, -0.2, 0] }); m.ring(0.27, 0.035, '#b8862c', [0, -0.37, 0], [PI / 2, 0, 0]); m.kugel(0.11, '#d9a441', [0, -0.03, 0]); m.kugel(0.07, '#5a4a3a', [0, -0.42, 0]); }));
    const n = st.neu('boje'), g = st.neu('bojenglocke', n); g.position.y = 1.5; const tief = !!d.versunken, dreh = (d.dreh || 0) * PI / 180; let schwung = 0, tick = 3, sperre = 1, gesagt = 0; if (tief) Object.assign(k.addCylinder(d.x, d.z, 0.85, y0 + 1.5, y0 - 0.5), { luftig: true, glatt: true });
    const R = d.r || 2.7;
    return {
      x: d.x, y: y0, z: d.z, d, portal: true, boje: true, offen: true,
      nutzbar: (f) => (!k.inSzene() && Math.hypot(f.body.x - d.x, f.body.z - d.z) < R && Math.abs(f.body.y - y0) < 3.5 ? k.text(d.text || 'Glocke läuten') : null),
      nutze(f) { if (sperre > 0) return; const fern = k.aktive.find((a) => a.spieler !== f && Math.hypot(a.spieler.body.x - d.x, a.spieler.body.z - d.z) > 7); schwung = 1; k.klang('bojenglocke', d.x, d.z); f.zeige('benutzen', 0.5); if (fern) { if (gesagt <= 0) { gesagt = 3; k.sage({ x: d.x, y: y0, z: d.z }, 3, d.name || '', 'Nur zusammen! ' + fern.spieler.name + ' fehlt noch. (Wechseln gedrückt halten holt einen her.)', 3.4); } return; } sperre = 5; k.partikel.puff(tief ? 'blase' : 'spritzer', f.body.x, f.body.y + 0.6, f.body.z, { zahl: 12 }); k.reise(d.ziel, d); },
      step(dt) { if (sperre > 0) sperre -= dt; if (gesagt > 0) gesagt -= dt; schwung = Math.max(0, schwung - dt * 0.35); if ((tick -= dt) < 0) { tick = tief ? 7 + Math.random() * 3 : 9 + Math.random() * 9; if (k.figuren.some((f) => Math.hypot(f.body.x - d.x, f.body.z - d.z) < (tief ? 24 : 15))) { schwung = Math.max(schwung, 0.45); k.klang('bojenglocke', d.x, d.z); } } },
      bild(zeit) { const N = k.nordsee; if (tief) { n.position.set(d.x, y0 + 0.75, d.z); n.rotation.set(0.24 + Math.sin(zeit * 0.7) * 0.02, dreh, 0.2 + Math.sin(zeit * 0.5) * 0.02); } else { const h = N.meer.hoehe(d.x, d.z), h1 = N.meer.hoehe(d.x + 0.8, d.z), h2 = N.meer.hoehe(d.x, d.z + 0.8); n.position.set(d.x, h, d.z); n.rotation.set((h2 - h) * 0.9 + Math.sin(zeit * 1.1) * 0.03, dreh, (h - h1) * 0.9 + Math.cos(zeit * 0.9) * 0.03); } g.rotation.z = Math.sin(zeit * 5.2) * (0.08 + schwung * 0.6); },
    };
  },
});

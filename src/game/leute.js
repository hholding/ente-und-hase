// Nebenfiguren als Dinge: Käfige mit Freunden, Freunde im Hof, Opa Buddel, Küken auf der Wiese, Laternen (Rücksetzpunkte).
import { addCylinder } from '../engine/collision.js';
import { FIGUREN, baueFlugmaschine, kaefigBau, KAEFIG_RADIUS, KAEFIG_HOEHE, kuekenBau, baueHuegel } from './figuren.js';
import { baueSchatten, formAus } from './bau.js';
import { animiere } from './animation.js';
import { DINGE } from './dinge.js';
import { male } from './maler.js';
import { HOLZ_DUNKEL } from './stile.js';

const kurz = (w) => Math.atan2(Math.sin(w), Math.cos(w));
export const FREUND_FIGUR = { freund1: 'bruno', freund2: 'mila', freund3: 'quentin', freund4: 'tilda', freund5: 'flitz' };

// Eine Figur, die irgendwo steht und sich umschaut. Weit weg wird sie nicht gezeichnet.
export function stelleFigur(k, art, x, y, z, w) {
  const m = FIGUREN[art](), s = baueSchatten(); s.scale.setScalar(m.groesse || 1); k.scene.add(m.wurzel, s);
  const f = { m, s, x, y, z, w, ruhe: w, geste: null, gesteT: 0, zustand: { tempo: 0, amBoden: true }, huepf: 0, sichtbar: true };
  f.zeige = (g, sek) => { f.geste = g; f.gesteT = sek; f.gesteD = sek; };
  f.bild = (zeit, dt, schau = true) => {
    let nah = null, d0 = 45; for (const p of k.figuren) if (p.dabei) { const d = Math.hypot(p.body.x - f.x, p.body.z - f.z); if (d < d0) { d0 = d; nah = p; } }
    const c = k.app.camera.position, an = f.sichtbar && !f.szeneAus && (!!nah || (k.szene || k.app.blickt()) && Math.hypot(c.x - f.x, c.z - f.z) < 30); m.wurzel.visible = s.visible = an; if (!an) return;
    const ziel = schau && nah && d0 < 7 ? Math.atan2(nah.body.x - f.x, nah.body.z - f.z) : f.ruhe; f.w += kurz(ziel - f.w) * Math.min(1, dt * 6);
    if (f.gesteT > 0 && (f.gesteT -= dt) <= 0) f.geste = null;
    f.zustand.geste = f.geste; f.zustand.gesteT = f.geste ? 1 - f.gesteT / f.gesteD : 0;
    animiere(m, f.zustand, zeit, dt); m.wurzel.position.set(f.x, f.y + f.huepf, f.z); m.wurzel.rotation.y = f.w; s.position.set(f.x, f.y + 0.03, f.z);
  };
  return f;
}

Object.assign(DINGE, {
  // Käfig mit einem Freund: Aktion macht ihn auf. freund: 'freund1' bis 'freund5'. dann: [x, z, dreh] ist sein Platz danach. ruf: sagt er im Käfig, text: danach
  // (sonst sein Spruch aus dialoge.json). szene: spielt statt des Dankes. setzt: Signal, sobald er frei ist. geht: Er steht danach nicht mehr da (jemand anders zeigt ihn)
  kaefig(d, k) {
    const y = k.y(d); k.stapel.form('kaefig', () => formAus(kaefigBau));
    const n = k.stapel.neu('kaefig'); n.position.set(d.x, y, d.z);
    const s = addCylinder(k.solids, d.x, d.z, KAEFIG_RADIUS, y + KAEFIG_HOEHE, y - 0.2); s.luftig = true; s.glatt = true;
    const f = stelleFigur(k, FREUND_FIGUR[d.freund], d.x, y + 0.1, d.z, (d.dreh || 0) * Math.PI / 180); f.zeige('traurig', 1e9);
    let offen = false, auf = 0, dank = 0, gesetzt = false; const setze = () => { gesetzt = true; if (d.setzt) k.setze(d.setzt, true); if (d.geht) f.sichtbar = false; }; const heim = d.dann || [d.x, d.z, d.dreh || 0], heimY = d.dann ? k.welt.hoeheBei(d.dann[0], d.dann[1]) : y;
    const O = {
      x: d.x, y, z: d.z, d, figur: f, wer: FREUND_FIGUR[d.freund], get offen() { return offen; },
      nutzbar(g) { return !offen && Math.hypot(g.body.x - d.x, g.body.z - d.z) < KAEFIG_RADIUS + 1.3 && Math.abs(g.body.y - y) < 2 ? 'Käfig öffnen' : null; },
      nutze(g) { offen = true; s.off = true; f.zeige('jubel', 2.2); dank = 0.01; g.zeige('benutzen', 0.3); k.klang('kaefig', d.x, d.z); k.partikel.puff('stern', d.x, y + 1.2, d.z); k.partikel.puff('glitzer', d.x, y + 2, d.z); k.befreit(d.freund, g, f, d.szene); },
      step(dt) {
        if (offen && auf < 1) auf = Math.min(1, auf + dt / 0.7);
        if (offen && !gesetzt && (d.geht ? !dank : auf >= 1)) setze();
        if (!offen && d.ruf) for (const a of k.aktive) { const b = a.spieler.body; if (Math.hypot(b.x - d.x, b.z - d.z) < 7 && Math.abs(b.y - y) < 4) { k.sage(f.m.wurzel.position, f.m.hoehe + 0.7, k.name(FREUND_FIGUR[d.freund]), k.text(d.ruf), 0.3); break; } }
        if (offen && !dank && !d.geht) for (const a of k.aktive) { const b = a.spieler.body; if (Math.hypot(b.x - f.x, b.z - f.z) < 2.4 && Math.abs(b.y - f.y) < 1.6) { const t = d.text ? k.text(d.text) : k.spruch(d.freund); if (t) k.sage(f.m.wurzel.position, f.m.hoehe + 0.5, k.name(d.freund), t, 0.3); break; } }
      },
      bild(zeit, dt) {
        const g = 1 - auf; n.visible = auf < 1; n.position.y = y + auf * 2.4; n.rotation.y = auf * 4; n.scale.setScalar(Math.max(0.01, g));
        if (dank > 0) { dank += dt; f.huepf = Math.abs(Math.sin(dank * 6)) * 0.5; if (dank > 3.4) { // läuft zu seinem Platz
          const dx = heim[0] - f.x, dz = heim[1] - f.z, l = Math.hypot(dx, dz); f.huepf = 0; if (l < 0.2 || l > 60) { f.x = heim[0]; f.z = heim[1]; f.y = heimY; dank = 0; f.zustand.tempo = 0; f.ruhe = (heim[2] || 0) * Math.PI / 180; } else { const v = Math.min(l, 4.5 * dt); f.x += dx / l * v; f.z += dz / l * v; f.y = k.welt.hoeheBei(f.x, f.z, undefined); f.zustand.tempo = 1; f.w = Math.atan2(dx, dz); f.ruhe = f.w; } } }
        f.bild(zeit, dt, dank === 0 || dank < 3.4);
      },
      fertig() { if (k.spiel.hatFreund(d.freund)) { offen = true; auf = 1; s.off = true; f.geste = null; f.gesteT = 0; f.x = heim[0]; f.z = heim[1]; f.y = heimY; f.ruhe = f.w = (heim[2] || 0) * Math.PI / 180; setze(); } },
    };
    return O;
  },
  // Ein befreiter Freund zu Hause auf dem Hof. Solange er noch in seiner Welt im Käfig sitzt, ist sein Platz leer
  zuhause(d, k) {
    const y = k.y(d), f = stelleFigur(k, FREUND_FIGUR[d.freund], d.x, y, d.z, (d.dreh || 0) * Math.PI / 180);
    return { x: d.x, y, z: d.z, d, figur: f, wer: FREUND_FIGUR[d.freund], step() { f.sichtbar = k.spiel.hatFreund(d.freund); if (!f.sichtbar) return; for (const a of k.aktive) { const b = a.spieler.body; if (Math.hypot(b.x - d.x, b.z - d.z) < 2.4 && Math.abs(b.y - y) < 1.6) { const t = k.spruch(d.freund); if (t) k.sage(f.m.wurzel.position, f.m.hoehe + 0.5, k.name(d.freund), t, 0.3); break; } } }, bild(zeit, dt) { f.bild(zeit, dt); } };
  },
  // Rotpelz' Flugmaschine schwebt irgendwo und surrt, solange "wenn" gilt
  flugmaschine(d, k) {
    const y = k.y(d), m = baueFlugmaschine(); k.scene.add(m.wurzel); let t = 0;
    return { x: d.x, y, z: d.z, d, step(dt) { if (k.wenn(d.wenn) && (t -= dt) <= 0) { t = 3.4; k.klang('surren', d.x, d.z); } }, bild(zeit, dt) { const w = m.wurzel; w.visible = k.wenn(d.wenn); if (!w.visible) return; w.position.set(d.x, y + Math.sin(zeit * 2.1) * 0.12, d.z); w.rotation.set(Math.sin(zeit * 1.3) * 0.04, (d.dreh || 0) * Math.PI / 180 + Math.sin(zeit * 0.5) * 0.5, Math.sin(zeit * 1.7) * 0.05); m.rotor.rotation.y += dt * 26; animiere(m.fuchs, { tempo: 0, amBoden: true, geste: null, gesteT: 0 }, zeit, dt); } };
  },
  // Jemand steht da und redet. wer: Name aus FIGUREN, text: Kennwort in dialoge.json ("leute") oder Satz
  figur(d, k) {
    const y = k.y(d), f = stelleFigur(k, d.wer, d.x, y, d.z, (d.dreh || 0) * Math.PI / 180); if (d.geste) f.zeige(d.geste, 1e9);
    return { x: d.x, y, z: d.z, d, figur: f, step() { f.sichtbar = d.wenn === undefined || k.wenn(d.wenn); if (!f.sichtbar) return; for (const a of k.aktive) { const b = a.spieler.body; if (Math.hypot(b.x - d.x, b.z - d.z) < (d.nah || 2.6) && Math.abs(b.y - y) < 1.8) { k.sage(f.m.wurzel.position, f.m.hoehe + 0.45, d.name || k.name(d.wer), k.text(d.text), 0.3); break; } } }, bild(zeit, dt) { f.bild(zeit, dt); } };
  },
  // Opa Buddel: Sein Hügel bebt, er taucht auf, sobald jemand kommt, und hat immer den passenden Tipp
  opabuddel(d, k) {
    const y = k.y(d), h = baueHuegel(); h.position.set(d.x, y, d.z); k.scene.add(h); const f = stelleFigur(k, 'buddel', d.x, y - 1.2, d.z, (d.dreh || 0) * Math.PI / 180); f.s.scale.setScalar(0.01); let oben = 0, da = false, satz = '', rede = 0;
    const s = addCylinder(k.solids, d.x, d.z, 0.7, y + 0.35, y - 0.2); s.luftig = true;
    return {
      x: d.x, y, z: d.z, d, figur: f,
      step(dt) { let nah = false; for (const a of k.aktive) { const b = a.spieler.body; if (Math.hypot(b.x - d.x, b.z - d.z) < 4 && Math.abs(b.y - y) < 2.5) nah = true; } if (nah && !da) { k.klang('buddeln', d.x, d.z); k.partikel.puff('erde', d.x, y + 0.4, d.z); satz = k.tipp(d.tipps); rede = 0; f.zeige('winken', 1.2); } da = nah; oben += ((da ? 1 : 0) - oben) * Math.min(1, dt * 7); if (da) { rede += dt; k.sage(f.m.wurzel.position, 1.6, 'Opa Buddel', satz, 0.3); } },
      bild(zeit, dt) { f.y = y - 1.15 + oben * 1.25; f.sichtbar = oben > 0.03; h.visible = true; f.bild(zeit, dt); f.s.visible = false; const q = Math.sin(Math.min(1, oben) * Math.PI) * 0.06; h.scale.set(1 + q, 1 - q, 1 + q); },
    };
  },
  // Laterne: wer sie berührt, startet nach einer Ohnmacht hier
  laterne(d, k) {
    const y = k.y(d), st = k.stapel; k.welt.maler.rund(0.09, 0.14, 1.9, HOLZ_DUNKEL, [d.x, y + 0.95, d.z]); k.welt.maler.rund(0.34, 0.4, 0.21, '#8d8779', [d.x, y + 0.095, d.z]);
    st.form('laternenkopf', () => male((m) => { m.kasten(0.42, 0.08, 0.42, '#5d5a64', [0, 0, 0]); for (const a of [-1, 1]) for (const b of [-1, 1]) m.kasten(0.05, 0.46, 0.05, '#5d5a64', [a * 0.17, 0.25, b * 0.17]); m.kegel(0.36, 0.26, '#5d5a64', [0, 0.6, 0]); m.kugel(0.15, '#ffffff', [0, 0.25, 0]); }));
    const n = st.neu('laternenkopf'); n.position.set(d.x, y + 1.9, d.z); st.farbe(n, '#8fa0c0'); addCylinder(k.solids, d.x, d.z, 0.18, y + 2.4, y - 0.2).luftig = true; let an = false;
    const O2 = { x: d.x, y, z: d.z, d, laterne: true, step() { for (const a of k.aktive) { const b = a.spieler.body; if (Math.hypot(b.x - d.x, b.z - d.z) < 1.9 && Math.abs(b.y - y) < 1.6 && b.grounded && k.rast !== O2) { k.rast = O2; if (!an) k.klang('zauber', d.x, d.z); k.partikel.puff('funken', d.x, y + 2.2, d.z); } } an = k.rast === O2; }, bild(zeit) { st.farbe(n, an ? '#ffd978' : '#8fa0c0'); n.rotation.y = an ? Math.sin(zeit * 1.5) * 0.15 : 0; }, ort: [d.x + (d.vor ? d.vor[0] : 0.9), y + 0.05, d.z + (d.vor ? d.vor[1] : 0.9)] };
    return O2;
  },
  // Alle geretteten Küken laufen hier herum (ein Draw Call)
  kuekenwiese(d, k) {
    k.stapel.form('kueken', () => formAus(kuekenBau)); const n = Math.min(d.max || 60, k.spiel.kuekenZahl()), L = [];
    for (let i = 0; i < n; i++) { const w = Math.random() * 6.283, r = Math.sqrt(Math.random()) * d.r; L.push({ n: k.stapel.neu('kueken'), x: d.x + Math.sin(w) * r, z: d.z + Math.cos(w) * r, w, t: Math.random() * 4, geht: false }); }
    return { x: d.x, y: 0, z: d.z, d, bild(zeit, dt) { for (const o of L) { if ((o.t -= dt) < 0) { o.geht = !o.geht; o.t = 1 + Math.random() * 3; if (o.geht) o.w = Math.hypot(o.x - d.x, o.z - d.z) > d.r ? Math.atan2(d.x - o.x, d.z - o.z) : Math.random() * 6.283; } if (o.geht) { const nx = o.x + Math.sin(o.w) * dt * 1.1, nz = o.z + Math.cos(o.w) * dt * 1.1; if (k.welt.wasserAn(nx, nz)) o.w += 3; else { o.x = nx; o.z = nz; } } o.n.position.set(o.x, k.welt.gelaendeHoehe(o.x, o.z) + (o.geht ? Math.abs(Math.sin(zeit * 9 + o.w)) * 0.08 : 0), o.z); o.n.rotation.y = o.w + (o.geht ? 0 : Math.sin(zeit + o.t) * 0.3); } } };
  },
});

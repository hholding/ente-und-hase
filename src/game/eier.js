// Goldene Eier, Küken und Wurfeier.
// - Goldene Eier: level.eier = [{ nr, name, x, z, y oder auf, wenn, mission }]. Schon gesammelte stehen blass da.
// - Gerettete Eier schlüpfen: Die Küken warten auf der Wiese im Mühlenhof (kuekenwiese in leute.js). Der Ente folgen nur ihre Wurfeier (wie bei Yoshi).
// - Wurfeier: Aktion wirft eins auf das nächste Ziel vor der Ente. Es wachsen von selbst welche nach.
import * as THREE from 'three';
import { groundHeightAt } from '../engine/collision.js';
import { eiBau, kuekenBau } from './figuren.js';
import { formAus, kunst } from './bau.js';
import { male } from './maler.js';

const WURF_MAX = 5, NACHWUCHS = 1.3, WEITE = 14;

export function createEier(k) {
  const st = k.stapel, welt = k.welt;
  st.form('goldei', () => male((m) => { m.art = 'gold'; m.kugel(0.42, '#ffcf3a', [0, 0.5, 0], [0.84, 1.14, 0.84], '#f0a322'); m.kugel(0.1, '#fff6c8', [-0.14, 0.72, 0.27], [1, 1.4, 0.5]); for (let i = 0; i < 6; i++) { const w = i * 1.05; m.kugel(0.055, '#fff0a0', [Math.sin(w) * 0.34, 0.42 + (i % 3) * 0.14, Math.cos(w) * 0.34], [1, 1, 0.5]); } }));
  st.form('goldblass', () => male((m) => { m.kugel(0.42, '#c9d6ea', [0, 0.5, 0], [0.84, 1.14, 0.84], '#9fb2d2'); m.kugel(0.1, '#ffffff', [-0.14, 0.72, 0.27], [1, 1.4, 0.5]); }));
  st.form('eistern', () => male((m) => { for (let i = 0; i < 8; i++) { const w = i / 8 * Math.PI * 2, l = i % 2 ? 0.75 : 1.05; m.teil(new THREE.ConeGeometry(0.09, l * 0.6, 4), '#fff2a8', { pos: [Math.sin(w) * l * 0.72, Math.cos(w) * l * 0.72, 0], rot: [0, 0, -w], scale: [1, 1, 0.2] }); } }), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  st.form('eiblock', () => male((m) => { m.rundkasten(1.25, 1.5, 1.25, 0.22, '#a9e2fb', [0, 0.6, 0], undefined, '#7cc4e6'); m.rundkasten(0.6, 0.5, 0.6, 0.12, '#d8f4ff', [0.42, 0.05, 0.4]); m.rundkasten(0.5, 0.4, 0.5, 0.1, '#d8f4ff', [-0.46, 0.0, 0.32]); }), kunst ? kunst.eisblock() : new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.52, depthWrite: false }));
  st.form('wurfei', () => formAus(eiBau('#fffbea', '#7cc58a')));
  st.form('kueken', () => formAus(kuekenBau));

  const gold = (welt.level.eier || []).map((d) => {
    const n = st.neu('goldei'), b = st.neu('goldblass'), s = st.neu('eistern'); n.visible = b.visible = s.visible = false;
    const boden = typeof d.y === 'number' ? d.y : d.boden !== undefined ? welt.gelaendeHoehe(d.x, d.z) + d.boden : welt.hoeheBei(d.x, d.z) + (d.auf || 0);
    return { d, nr: d.nr, name: d.name, x: d.x, y: boden + 0.35, z: d.z, n, b, s, da: false, weg: false, alt: k.spiel.hatEi(d.nr), t: 0, kalt: d.frost && !k.spiel.hatEi(d.nr) ? st.neu('eiblock') : null, sag: 0 };
  });

  // ---------- Gefolge: Spur der Ente, darauf laufen ihre Wurfeier ----------
  const spur = []; let lauf = 0; const wurf = [];
  const ente = () => k.figuren.find((f) => f.art === 'ente' && f.dabei);
  function neueSpur(b) { spur.length = 0; for (let i = 0; i < 140; i++) spur.push({ x: b.x, y: b.y, z: b.z, w: 0 }); }
  function neuerFolger(form, liste) { const n = st.neu(form), e = ente(), f = { n, x: e ? e.body.x : 0, y: e ? e.body.y : 0, z: e ? e.body.z : 0, w: 0, huepf: Math.random() * 6, neu: 1 }; n.scale.setScalar(0.01); liste.push(f); return f; }
  let nach = 0;

  // ---------- Fliegende Eier ----------
  const flug = [];
  function wirf(f) {
    if (!wurf.length) { k.klang('schalteraus'); return false; }
    const b = f.body, o = wurf.pop(); st.entferne(o.n); nach = 0;
    let ziel = null, best = 1e9; const bx = Math.sin(f.blick), bz = Math.cos(f.blick), y0 = b.y + 0.9;
    k.alleZiele((x, y, z, gross) => { const dx = x - b.x, dz = z - b.z, l = Math.hypot(dx, dz); if (l > WEITE || Math.abs(y - y0) > 9) return; const q = (dx * bx + dz * bz) / (l || 1); if (q < 0.55 && l > 1.5) return; const wert = l * (2.2 - q) - (gross || 0); if (wert < best) { best = wert; ziel = [x, y, z]; } });
    const n = st.bewege(st.neu('wurfei')); let vx, vy, vz; const v = 17, g = 20;
    if (ziel) { const dx = ziel[0] - b.x, dz = ziel[2] - b.z, l = Math.hypot(dx, dz), t = Math.max(0.1, l / v); vx = dx / t; vz = dz / t; vy = (ziel[1] - 0.3 - y0) / t + g * t / 2; } else { vx = bx * v * 0.8 + b.vx * 0.3; vz = bz * v * 0.8 + b.vz * 0.3; vy = 4.5; }
    if (ziel) { f.dreheSofort(Math.atan2(Math.sin(Math.atan2(vx, vz) - f.blick), Math.cos(Math.atan2(vx, vz) - f.blick))); }
    st.setze(n, b.x, y0, b.z, 0, true); flug.push({ n, x: b.x, y: y0, z: b.z, vx, vy, vz, g, t: 0, wer: f }); f.zeige('wurf', 0.32); k.klang('wurf'); k.geworfen++;
    return true;
  }

  // Der Eisblock schmilzt weg
  function taue(g, dt) { if (!g.kalt) return; g.eis = (g.eis || 0) - dt / 0.8; if (g.eis <= 0) { st.entferne(g.kalt); g.kalt = null; } }
  const E = {
    gold, wurf, flug, wirf,
    get vorrat() { return wurf.length; },
    // Am Anfang und nach dem Wechsel des Levels
    neu() { const e = ente(); neueSpur(e ? e.body : welt.start.ente); while (wurf.length < 3) neuerFolger('wurfei', wurf); },
    fuelle() { while (wurf.length < WURF_MAX) neuerFolger('wurfei', wurf); },
    // Ein Ei erscheint (Mission geschafft): mit Klang und Blick der Kamera
    step(dt) {
      for (const g of gold) {
        if (g.weg) continue;
        if (welt.level.eierAb && !k.wenn(welt.level.eierAb)) continue; // Hof: erst nach dem Prolog
        const soll = g.d.wenn === undefined || k.wenn(g.d.wenn);
        if (soll && !g.da) { g.da = true; g.t = 0; if (k.zeit > 0.6 && g.d.wenn !== undefined && !g.alt) { k.zeigeOrt(g.x, g.y, g.z, g.d.blick, () => { k.klang('erscheint'); k.partikel.puff('gold', g.x, g.y + 0.5, g.z); }, (t) => { g.t += t; }); if (k.app.blickt()) continue; } } // schon Eingesammeltes kommt ohne Blick
        else if (!soll && g.da && g.d.fluechtig) g.da = false;
        if (!g.da) continue; g.t += dt;
        if (g.d.mit) { const o = k.ding(g.d.mit); if (o && o.ort) { g.x = o.ort[0]; g.y = o.ort[1] + 0.35; g.z = o.ort[2]; } }
        // frost: im Eisblock festgefroren, bis die Bedingung einmal gilt (frostLos: nur solange sie gilt)
        if (g.kalt) {
          g.sag -= dt; const los = k.wenn(g.d.frost); if (los !== !!g.los) { g.los = los; const bruch = (da) => { k.klang('eisbruch', da ? undefined : g.x, g.z); k.partikel.puff('eis', g.x, g.y + 0.6, g.z); }; if (!los) k.klang('frost', g.x, g.z); else if (g.alt || g.d.frostLos) bruch(); else { g.eis = 1; k.zeigeOrt(g.x, g.y, g.z, g.d.blick, bruch, (t) => taue(g, t)); if (k.app.blickt()) continue; } }
          if (los && !g.d.frostLos) taue(g, dt);
          else if (!los) { for (const a of k.aktive) { const f = a.spieler; if (g.sag <= 0 && f.modus !== 'szene' && Math.hypot(f.body.x - g.x, f.body.z - g.z) < 1.5 && Math.abs(f.body.y - g.y) < 1.6) { g.sag = 4; k.klang('frost', g.x, g.z); k.sage({ x: g.x, y: g.y, z: g.z }, 1.7, 'Festgefroren', k.text(g.d.frostText || 'Das taut nur zu zweit auf.'), 3); } } continue; }
        }
        if (g.d.nimmWenn && !k.wenn(g.d.nimmWenn)) continue; // zum Beispiel nur, solange die Muschel offen ist
        for (const f of k.figuren) if (f.dabei && !f.wartet && f.modus !== 'szene' && Math.hypot(f.body.x - g.x, f.body.z - g.z) < 0.95 && f.body.y < g.y + 1.3 && f.body.y + f.body.h > g.y - 0.3) { g.weg = true; k.partikel.puff('gold', g.x, g.y + 0.5, g.z); k.nimmEi(g, f); break; }
      }
      // Gefolge
      const e = ente();
      if (e && spur.length) {
        const b = e.body, l = spur[0], d = Math.hypot(b.x - l.x, b.y - l.y, b.z - l.z);
        if (d > 6) neueSpur(b); else if (d > 0.12) { spur.unshift({ x: b.x, y: e.schwimmt ? e.wasserY - 0.25 : b.y, z: b.z, w: Math.atan2(b.x - l.x, b.z - l.z) }); if (spur.length > 160) spur.pop(); lauf += d; }
        if (wurf.length < WURF_MAX && e.kann.werfen && (nach += dt) > NACHWUCHS && (wurf.length < 3 || nach > NACHWUCHS * 3)) { nach = 0; neuerFolger('wurfei', wurf); }
        let i = 0;
        for (const f of wurf) {
          const p = spur[Math.min(spur.length - 1, 6 + i * 5)]; i++; const dx = p.x - f.x, dy = p.y - f.y, dz = p.z - f.z, q = Math.min(1, dt * 9), t = Math.hypot(dx, dz);
          f.x += dx * q; f.y += dy * q; f.z += dz * q; if (t > 0.05) f.w = Math.atan2(dx, dz); f.tempo = t; if (f.neu > 0) f.neu -= dt * 3; if (Math.hypot(b.x - f.x, b.z - f.z) > 14) { f.x = b.x; f.y = b.y; f.z = b.z; }
        }
      }
      for (let i = flug.length - 1; i >= 0; i--) {
        const f = flug[i]; f.t += dt; f.vy -= f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; st.setze(f.n, f.x, f.y, f.z, f.t * 12);
        let weg = k.eiTrifft(f.x, f.y, f.z, f.wer); if (!weg && (f.t > 3 || (f.t > 0.05 && k.wandBei(f.x, f.y, f.z, 0.12)) || f.y < groundHeightAt(k.solids, f.x, f.z, f.y + 0.6))) weg = true;
        if (weg) { k.partikel.puff('schale', f.x, f.y, f.z); k.klang('eitreffer', f.x, f.z); st.entferne(f.n); flug.splice(i, 1); }
      }
    },
    bild(zeit) {
      for (const g of gold) { const an = g.da && !g.weg; g.n.visible = an && !g.alt; g.b.visible = an && g.alt; g.s.visible = an && !g.alt && !(g.kalt && !g.los); if (g.kalt) { g.kalt.visible = an && (!g.los || g.eis > 0); g.kalt.position.set(g.x, g.y, g.z); if (g.eis !== undefined) g.kalt.scale.set(0.6 + 0.4 * g.eis, Math.max(0.01, g.eis), 0.6 + 0.4 * g.eis); } if (!an) continue; const s = Math.min(1, g.t * 2.5), y = g.y + Math.sin(zeit * 2 + g.nr) * 0.12 + (g.t < 0.6 && g.d.wenn ? Math.sin(g.t / 0.6 * Math.PI) * 1.2 : 0); const o = g.alt ? g.b : g.n; o.position.set(g.x, y, g.z); o.rotation.y = zeit * 1.6 + g.nr; o.scale.setScalar(s); if (!g.alt) { g.s.position.set(g.x, y + 0.5, g.z); g.s.rotation.set(0, k.kameraYaw(), zeit * 0.5); g.s.scale.setScalar(s * (1 + Math.sin(zeit * 3) * 0.08)); if (Math.random() < 0.02) k.partikel.puff('glitzer', g.x, y + 0.5, g.z, { zahl: 1 }); } }
      const e = ente(), da = !!e && !k.gefolgeAus;
      for (const f of wurf) { f.n.visible = da; f.n.position.set(f.x, f.y + Math.abs(Math.sin(zeit * 9 + f.huepf)) * Math.min(0.22, (f.tempo || 0) * 0.5), f.z); f.n.rotation.y = f.w; f.n.rotation.z = Math.sin(zeit * 9 + f.huepf) * Math.min(0.3, (f.tempo || 0) * 0.5); f.n.scale.setScalar(Math.max(0.01, 1 - Math.max(0, f.neu))); }
    },
    schluepfe(x, y, z) { k.partikel.puff('schale', x, y + 0.4, z); k.klang('piep'); },
  };
  return E;
}

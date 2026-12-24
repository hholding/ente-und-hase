// Dinge: alles in einem Level, was sich bewegt oder benutzen lässt ("dinge" in den Level-Dateien, je Eintrag ein "typ").
// Ein Ding ist ein Objekt mit freiwilligen Funktionen:
//   step(dt)            ein Logikschritt          bild(zeit, dt)   einmal pro Bild
//   nutzbar(spieler)    Text für den Hinweis ("Hebel ziehen") oder null       nutze(spieler)   Aktionstaste gedrückt
//   treffer(art, x, y, z, spieler)   ein Wurfei ('ei') oder Wirbel ('wirbel') trifft, gibt true zurück, wenn es zählt
//   neu()               zurück auf Anfang (nach dem Laden)
// k (Kontext, level.js): welt, stapel, scene, solids, partikel, figuren, klang(name, x, z), sage(...), ist(signal), setze(signal, an),
//   schaden(spieler, menge, x, z), wenn(bedingung), reise(ziel, von), szene(name), zeit, spiel
import * as THREE from 'three';
import { addBox, addCylinder, beweglich, versetze, groundHeightAt } from '../engine/collision.js';
import { STILE, HOLZ, HOLZ_HELL, HOLZ_DUNKEL } from './stile.js';
import { male, ton } from './maler.js';
import { kunst } from './bau.js';
import { zufall } from './gelaende.js';

const PI = Math.PI;
const zahl = (v, s) => (typeof v === 'number' && isFinite(v) ? v : s);
const abstand = (b, x, z) => Math.hypot(b.x - x, b.z - z);
const drin = (b, x, z, r, y0, y1) => Math.hypot(b.x - x, b.z - z) < r && b.y > y0 && b.y < y1;
let formNr = 0;

// Form eines bewegten Blocks (jede Größe einmal)
function blockForm(k, d) {
  const name = 'block:' + [d.stil, d.b, d.t, d.r, d.d, d.farbe].join(',');
  if (!k.stapel.hat(name)) k.stapel.form(name, () => male((m) => STILE[d.stil || 'holz'](m, { b: zahl(d.b, 2), t: zahl(d.t, zahl(d.b, 2)), r: d.r, d: zahl(d.d, 0.4), rund: typeof d.r === 'number', farbe: d.farbe, pal: k.welt.pal, z: zufall(formNr++ * 131 + 5), schwebt: true })));
  return name;
}
function festerKoerper(k, d, x, z, h) {
  const dick = zahl(d.d, 0.4);
  const s = typeof d.r === 'number' ? addCylinder(k.solids, x, z, d.r, h, h - dick) : addBox(k.solids, x, z, zahl(d.b, 2), zahl(d.t, zahl(d.b, 2)), h, h - dick);
  for (const f of ['einweg', 'glatt', 'belag', 'luftig']) if (d[f] !== undefined) s[f] = d[f];
  if (d.stil === 'eis') s.belag = 'eis';
  return beweglich(k.solids, s);
}
const steht = (f, s) => f.dabei && f.body.grounded && f.body.auf === s;

// Warmer Schein um ein Gemälde, durch das man gehen kann: Saum hinter dem Rahmen, Schimmer auf dem Bild. Maß 3 x 3,4, alle Bilder zusammen ein Draw Call
function scheinForm() {
  const p = [], c = [], n = [], innen = [1.72, 1.92], aussen = [2.75, 2.95], F = new THREE.Color('#ffd766'), ecke = (x, y, z, a) => { p.push(x, y, z); c.push(F.r, F.g, F.b, a); n.push(0, 0, 1); };
  const viereck = (A, B, C, D) => { for (const e of [A, B, C, A, C, D]) ecke(...e); }, W = 14, kreis = (i) => { const w = i / (W * 4) * PI * 2, x = Math.sin(w), y = Math.cos(w), m = Math.pow(Math.pow(Math.abs(x), 5) + Math.pow(Math.abs(y), 5), -0.2); return [x * m, y * m]; };
  for (let i = 0; i < W * 4; i++) { const [ax, ay] = kreis(i), [bx, by] = kreis(i + 1); viereck([bx * innen[0], by * innen[1], -0.07, 0.95], [ax * innen[0], ay * innen[1], -0.07, 0.95], [ax * aussen[0], ay * aussen[1], -0.07, 0], [bx * aussen[0], by * aussen[1], -0.07, 0]); }
  viereck([-1.5, -1.7, 0.09, 0.3], [1.5, -1.7, 0.09, 0.3], [1.5, 1.7, 0.09, 0.06], [-1.5, 1.7, 0.09, 0.06]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g;
}
function bildschein(b, k) {
  k.stapel.form('bildschein', scheinForm, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false }));
  const n = k.stapel.neu('bildschein'); n.position.set(b.x, (b.hoch || 0) + b.h / 2, b.z); n.rotation.y = (b.dreh || 0) * PI / 180; n.b = b.b / 3; n.h = b.h / 3.4; n.visible = false; return n;
}

export const DINGE = {
  // ---------- Schalter und Tore ----------
  // art: 'platte' (draufstehen), 'stampf', 'ei' (Zielscheibe), 'hebel'. halten: gilt nur, solange jemand draufsteht.
  // zeit: springt nach so vielen Sekunden zurück. setzt: Name des Signals.
  schalter(d, k) {
    const x = d.x, z = d.z, y = k.y(d), art = d.art || 'platte', f = d.farbe || (art === 'stampf' ? '#e2574a' : art === 'ei' ? '#ffcf3a' : '#4f9be0');
    let an = false, rest = 0, drueck = 0;
    const st = k.stapel;
    if (art === 'platte' || art === 'stampf') {
      const r = d.r || (art === 'stampf' ? 0.75 : 0.95);
      st.form('sockel' + r, () => male((m) => { m.rund(r + 0.16, r + 0.26, 0.14, '#8d8779', [0, 0.07, 0]); }));
      const kf = st.form('knopf' + art + r + f, () => male((m) => { if (art === 'stampf') { m.rund(r * 0.92, r, 0.42, f, [0, 0.21, 0], undefined, 0.8); m.rund(r * 0.6, r * 0.6, 0.03, '#fff4d8', [0, 0.43, 0]); for (let i = 0; i < 3; i++) m.teil(new THREE.ConeGeometry(r * 0.2, r * 0.36, 3), '#fff4d8', { pos: [0, 0.445, -r * 0.24 + i * r * 0.24], rot: [-PI / 2, 0, PI], scale: [1.2, 1, 0.1] }); } else { m.rund(r, r, 0.2, f, [0, 0.126, 0]); m.ring(r * 0.72, 0.05, '#fff4d8', [0, 0.23, 0], [PI / 2, 0, 0]); } }));
      const s = st.neu('sockel' + r), kn = st.neu(kf); s.position.set(x, y, z); kn.position.set(x, y, z);
      const fest = art === 'stampf' ? addCylinder(k.solids, x, z, r, y + 0.42, y - 0.2) : null; if (fest) beweglich(k.solids, fest);
      const setze = (neu, wer) => { if (neu === an) return; an = neu; k.setze(d.setzt, an); k.klang(an ? 'schalter' : 'schalteraus', x, z); if (an && wer) wer.zeige('benutzen', 0.2); if (an) k.partikel.puff('glitzer', x, y + 0.5, z, { zahl: 8 }); };
      return {
        x, y, z, d,
        step(dt) {
          let auf = false, wer = null;
          for (const g of k.figuren) {
            if (!g.dabei || g.getragenVon) continue;
            const b = g.body;
            if (art === 'platte') { if (b.grounded && drin(b, x, z, r + 0.15, y - 0.3, y + 0.45)) { auf = true; wer = g; } }
            else if (g.stampfLandung && drin(b, x, z, r + 0.35, y - 0.2, y + 0.7)) { auf = true; wer = g; }
          }
          if (!d.nurFiguren) for (const t of k.traglinge) if (art === 'platte' && !t.wer && Math.hypot(t.x - x, t.z - z) < r + 0.3 && Math.abs(t.y - y) < 0.6) auf = true;
          if (auf) { rest = d.zeit || 0; setze(true, wer); }
          else if (an) {
            if (art === 'platte' && d.halten) setze(false);
            else if (d.zeit) { const v = Math.ceil(rest); rest -= dt; if (rest <= 0) setze(false); else if (Math.ceil(rest) !== v || (rest < 3 && Math.ceil(rest * 2) !== Math.ceil((rest + dt) * 2))) k.klang('tick', x, z); }
          }
          drueck += ((an || auf ? 1 : 0) - drueck) * Math.min(1, dt * 18);
          if (fest) versetze(fest, x, z, y + 0.42 - drueck * 0.3);
        },
        bild() { kn.position.y = y - drueck * (art === 'stampf' ? 0.3 : 0.12); },
      };
    }
    if (art === 'ei') {
      st.form('zielscheibe', () => male((m) => { m.rund(0.8, 0.8, 0.14, '#fff4d8', [0, 0, 0], [PI / 2, 0, 0]); m.ring(0.8, 0.09, HOLZ, [0, 0, 0]); m.ring(0.52, 0.12, '#e2574a', [0, 0, 0.07], undefined, [1, 1, 0.4]); m.rund(0.24, 0.24, 0.16, '#e2574a', [0, 0, 0.02], [PI / 2, 0, 0]); }));
      const n = st.neu('zielscheibe'), hy = y + (d.hoch || 1.3), w0 = (d.dreh || 0) * PI / 180; let dreh = 0;
      n.position.set(x, hy, z); n.rotation.y = w0;
      if (d.hoch === undefined) k.welt.maler.rund(0.07, 0.09, 1.3, HOLZ_DUNKEL, [x, y + 0.6, z - Math.cos(w0) * 0.1]);
      return {
        x, y: hy, z, d, ziel: true, get zielAn() { return !an; },
        treffer(a, tx, ty, tz) { if (Math.hypot(tx - x, tz - z) > 1.15 || Math.abs(ty - hy) > 1.1) return false; if (!an) { an = true; k.setze(d.setzt, true); k.klang('schalter', x, z); k.partikel.puff('stern', x, hy, z); dreh = 1; } rest = d.zeit || 0; return true; },
        step(dt) { if (an && d.zeit) { const v = Math.ceil(rest); rest -= dt; if (rest <= 0) { an = false; k.setze(d.setzt, false); k.klang('schalteraus', x, z); } else if (Math.ceil(rest) !== v) k.klang('tick', x, z); } },
        bild(zeit, dt) { dreh = Math.max(0, dreh - dt * 1.2); n.rotation.y = w0 + dreh * dreh * 14; st.farbe(n, an ? '#b8f0a0' : null); },
      };
    }
    // Hebel
    st.form('hebelfuss', () => male((m) => { m.rundkasten(0.6, 0.34, 0.5, 0.06, '#8d8779', [0, 0.17, 0]); }));
    st.form('hebel', () => male((m) => { m.rund(0.05, 0.06, 0.8, '#5d5a64', [0, 0.4, 0]); m.kugel(0.14, '#e2574a', [0, 0.84, 0]); }));
    const fu = st.neu('hebelfuss'), he = st.neu('hebel', fu); fu.position.set(x, y, z); fu.rotation.y = (d.dreh || 0) * PI / 180; he.position.y = 0.25; let lage = -0.6;
    return {
      x, y, z, d,
      nutzbar(g) { return (!an || d.beide) && drin(g.body, x, z, 1.95, y - 1, y + 1.4) ? d.hinweis || 'Hebel ziehen' : null; },
      nutze(g) { an = !an; rest = d.zeit || 0; k.setze(d.setzt, an); k.klang('schalter', x, z); g.zeige('benutzen', 0.3); },
      step(dt) { if (an && d.zeit && (rest -= dt) <= 0) { an = false; k.setze(d.setzt, false); k.klang('schalteraus', x, z); } },
      bild(zeit, dt) { lage += ((an ? 0.6 : -0.6) - lage) * Math.min(1, dt * 12); he.rotation.z = -lage; },
    };
  },

  // Tor: fährt in den Boden, wenn "wenn" gilt. b breit, h hoch. bleibt: einmal offen, immer offen. art: 'gitter' | 'eis' | 'holz' | 'laser'
  tor(d, k) {
    const b = d.b || 3, h = d.hoch || 3, y = k.y(d), quer = d.dreh === 90, dick = 0.4, art = d.art || 'gitter';
    const name = k.stapel.form('tor' + art + b + ',' + h, () => male((m) => {
      if (art === 'eis') { m.rundkasten(b, h, 0.5, 0.1, '#bdeafb', [0, h / 2, 0], undefined, '#7cc4e6'); for (let i = 0; i < b * 1.6; i++) m.teil(new THREE.ConeGeometry(0.2, 0.7, 5), '#e4f8ff', { pos: [-b / 2 + 0.3 + i * 0.6, h + 0.15, 0], flach: true }); }
      else if (art === 'holz') { for (let i = 0; i < Math.round(b / 0.42); i++) m.kasten(0.38, h, 0.2, ton(HOLZ_HELL, i % 2 ? 1 : 0.88), [-b / 2 + 0.21 + i * 0.42, h / 2, 0], undefined, 0.75); for (const y0 of [0.5, h - 0.5]) m.kasten(b, 0.22, 0.32, HOLZ_DUNKEL, [0, y0, 0]); }
      else { const f = art === 'laser' ? '#ff5fa8' : '#8f9bb8'; for (let i = 0; i <= Math.round(b / 0.45); i++) m.rund(0.07, 0.07, h, f, [-b / 2 + i * b / Math.round(b / 0.45), h / 2, 0]); for (const y0 of [0.3, h * 0.5, h - 0.15]) m.kasten(b + 0.1, 0.14, 0.16, art === 'laser' ? '#ffb0d8' : '#e8b84a', [0, y0, 0]); }
    }));
    const n = k.stapel.neu(name); n.rotation.y = quer ? PI / 2 : 0;
    const s = beweglich(k.solids, addBox(k.solids, d.x, d.z, quer ? dick : b, quer ? b : dick, y + h, y - 0.3)); s.glatt = true; if (art !== 'eis' && art !== 'holz') s.luftig = true;
    if (d.hoch > 6) s.luftig = true;
    let auf = 0, war = false, gezeigt = d.gelesen === false; // gezeigt: Der Blick der Kamera kommt nur beim ersten Mal
    const klang = (da) => k.klang('tor', da ? undefined : d.x, d.z), fahre = (dt, soll) => { const alt = auf; auf = Math.max(0, Math.min(1, auf + (soll ? dt / 0.7 : -dt / 0.5))); if (alt !== auf || s.dy) versetze(s, d.x, d.z, y + h - auf * (h + 0.4)); s.off = auf >= 1; };
    return {
      x: d.x, y, z: d.z, d,
      step(dt) {
        const soll = (war && d.bleibt !== false && !d.zu) || k.wenn(d.wenn);
        if (soll && !war) { war = true; if (d.setzt) k.setze(d.setzt, true); if (gezeigt) klang(); else { gezeigt = true; k.zeigeOrt(d.x, y + 1, d.z, d.blick, klang, (t) => fahre(t, true)); if (k.app.blickt()) return; } }
        if (!soll && war) { war = false; k.klang('tor', d.x, d.z); }
        fahre(dt, soll);
      },
      offen: () => auf,
      bild() { n.position.set(d.x, y - auf * (h + 0.4), d.z); n.visible = auf < 1; },
      fertig() { if (k.wenn(d.wenn)) { war = true; auf = 1; versetze(s, d.x, d.z, y - 0.4); s.off = true; } },
    };
  },

  // ---------- Plattformen ----------
  // weg: [[x, h, z], ...] hin und zurück (oder rund: im Kreis). tempo m/s, warte Sekunden an jedem Ende. wenn: fährt nur dann.
  plattform(d, k) {
    const weg = d.weg || [[d.x, d.h, d.z], [d.x, d.h, d.z]], n = k.stapel.bewege(k.stapel.neu(blockForm(k, d)));
    const s = festerKoerper(k, d, weg[0][0], weg[0][2], weg[0][1]);
    const l = []; let ganz = 0;
    for (let i = 0; i < weg.length - (d.rund ? 0 : 1); i++) { const a = weg[i], b = weg[(i + 1) % weg.length]; const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); l.push(w); ganz += w; }
    const tempo = d.tempo || 2, warte = zahl(d.warte, 0.8);
    let ort = (d.versatz || 0) * ganz, r = 1, pause = 0, i = 0; const P = [0, 0, 0];
    const lage = () => { let q = ort; for (i = 0; i < l.length - 1 && q > l[i]; i++) q -= l[i]; const t = l[i] ? Math.min(1, q / l[i]) : 0, w = d.gleichmaessig || d.rund ? t : t * t * (3 - 2 * t), a = weg[i], b = weg[(i + 1) % weg.length]; for (let j = 0; j < 3; j++) P[j] = a[j] + (b[j] - a[j]) * w; };
    lage(); versetze(s, P[0], P[2], P[1]); s.dx = s.dy = s.dz = 0; k.stapel.setze(n, P[0], P[1], P[2], 0, true);
    return {
      x: P[0], y: P[1], z: P[2], d, solid: s, get ort() { return P; },
      step(dt) {
        const faehrt = d.wenn === undefined || k.wenn(d.wenn);
        if (d.ruf && !faehrt) { if (ort > 0) { ort = Math.max(0, ort - tempo * dt); } } // ohne Signal zurück an den Anfang
        else if (faehrt) {
          if (pause > 0) pause -= dt;
          else if (d.rund) ort = (ort + tempo * dt) % ganz;
          else { ort += r * tempo * dt; if (ort >= ganz) { ort = ganz; r = -1; pause = warte; if (d.einmal) pause = Infinity; } else if (ort <= 0) { ort = 0; r = 1; pause = warte; } }
        }
        lage(); versetze(s, P[0], P[2], P[1]); k.stapel.setze(n, P[0], P[1], P[2]);
      },
    };
  },
  // Fällt kurz nach dem Betreten, kommt nach 3 s wieder
  faellt(d, k) {
    const n = k.stapel.bewege(k.stapel.neu(blockForm(k, d))), h = k.y(d, 'h'), s = festerKoerper(k, d, d.x, d.z, h); s.unsicher = true;
    let t = -1, y = h, vy = 0;
    k.stapel.setze(n, d.x, h, d.z, 0, true);
    return {
      x: d.x, y: h, z: d.z, d,
      step(dt) {
        if (t < 0) { if (k.figuren.some((g) => steht(g, s))) { t = 0; k.klang('rums', d.x, d.z); k.partikel.puff('staub', d.x, h - 0.3, d.z); } else return; }
        t += dt;
        const halt = d.halt || 0.65;
        if (t > halt && t < 3.5) { vy = Math.min(16, vy + 26 * dt); y -= vy * dt; versetze(s, d.x, d.z, y); if (t > halt + 1) s.off = true; }
        else if (t >= 3.5) { t = -1; y = h; vy = 0; s.off = false; versetze(s, d.x, d.z, h); s.dy = 0; k.stapel.setze(n, d.x, h, d.z, 0, true); k.partikel.puff('glitzer', d.x, h, d.z); }
        k.stapel.setze(n, d.x + (t > 0 && t < halt ? Math.sin(t * 18) * 0.04 : 0), y, d.z);
      },
      bild() { n.visible = !s.off; },
    };
  },
  // Dreht sich um die Mitte und kippt nicht: runde Scheibe mit tempo Grad pro Sekunde
  dreh(d, k) {
    const n = k.stapel.bewege(k.stapel.neu(blockForm(k, d))), h = k.y(d, 'h'), s = festerKoerper(k, d, d.x, d.z, h), v = (d.tempo || 40) * PI / 180; let w = 0;
    k.stapel.setze(n, d.x, h, d.z, 0, true);
    return { x: d.x, y: h, z: d.z, d, step(dt) { s.dreh = v * dt; w = (w + v * dt) % (PI * 2); k.stapel.setze(n, d.x, h, d.z, w); } };
  },

  // ---------- Schwung ----------
  // Feder (oder Pilz, Kissen): wirft hoehe Meter hoch. weit: [vx, vz] dazu waagerecht.
  feder(d, k) {
    const y = k.y(d), art = d.art || 'feder', r = d.r || 0.8;
    const name = k.stapel.form('feder' + art + r, () => male((m) => {
      if (art === 'pilz') { m.teil(new THREE.SphereGeometry(r * 1.15, 20, 9, 0, PI * 2, 0, PI / 2), d.farbe || '#8e5fd0', { pos: [0, 0.35, 0], scale: [1, 0.55, 1], unten: 0.8 }); m.rund(r * 1.1, r * 0.4, 0.16, '#f6e7cf', [0, 0.28, 0]); m.rund(r * 0.34, r * 0.44, 0.4, '#f3e6d0', [0, 0.14, 0]); for (let i = 0; i < 8; i++) { const w = i * 2.4, q = Math.sqrt((i + 0.5) / 8) * 0.85; m.kugel(r * 0.14, '#fff6e6', [Math.sin(w) * q * r, 0.36 + Math.sqrt(1 - q * q) * r * 0.62, Math.cos(w) * q * r], [1, 0.4, 1]); } }
      else if (art === 'kissen') m.rundkasten(r * 2, 0.5, r * 2, 0.2, d.farbe || '#c8505a', [0, 0.27, 0], undefined, 0.8);
      else { for (let i = 0; i < 4; i++) m.ring(r * 0.55, 0.06, '#c9d2e0', [0, 0.12 + i * 0.12, 0], [PI / 2, 0, 0]); m.rund(r * 0.95, r * 0.95, 0.14, d.farbe || '#e2574a', [0, 0.6, 0]); m.ring(r * 0.6, 0.05, '#fff4d8', [0, 0.67, 0], [PI / 2, 0, 0]); }
    }));
    const n = k.stapel.neu(name); n.position.set(d.x, y, d.z);
    const s = addCylinder(k.solids, d.x, d.z, r, y + 0.62, y - 0.2); s.glatt = true; s.luftig = true; s.unsicher = true; let zug = 0;
    return {
      x: d.x, y, z: d.z, d,
      step() {
        if (d.wenn !== undefined && !k.wenn(d.wenn)) return;
        for (const g of k.figuren) if (g.dabei && !g.getragenVon && g.body.grounded && drin(g.body, d.x, d.z, r + 0.2, y + 0.3, y + 1)) {
          g.schleudere(zahl(d.hoehe, 5) + (g.stampfLandung ? zahl(d.mehr, 1) : 0), d.weit ? d.weit[0] : undefined, d.weit ? d.weit[1] : undefined, d.weit ? d.lahm || 0.6 : 0);
          zug = 1; k.klang('feder', d.x, d.z); k.partikel.puff('stern', d.x, y + 0.7, d.z, { zahl: 5 });
        }
      },
      bild(zeit, dt) { zug = Math.max(0, zug - dt * 2.2); const w = zug > 0 ? Math.sin(zug * 18) * zug * 0.45 : 0; n.scale.set(1 - w * 0.4, 1 + w, 1 - w * 0.4); if (art === 'pilz' && zug <= 0) n.scale.y = 1 + Math.sin(zeit * 2 + d.x) * 0.03; },
    };
  },
  // Wippe: Eine Figur steht auf einem Ende, die andere stampft oder springt aufs andere: Wer steht, fliegt hoch.
  wippe(d, k) {
    const y = k.y(d), l = d.l || 5.4, quer = d.dreh === 90, b = 1.5;
    k.stapel.form('wippe' + l, () => male((m) => { m.kasten(l, 0.18, b, HOLZ_HELL, [0, 0, 0]); for (const s of [-1, 1]) { m.kasten(1.3, 0.2, b + 0.04, '#e2574a', [s * (l / 2 - 0.66), 0.005, 0]); m.kasten(0.12, 0.22, b + 0.08, '#fff4d8', [s * (l / 2 - 1.36), 0.01, 0]); } }));
    k.welt.maler.ab(d.x, y, d.z, quer ? PI / 2 : 0); k.welt.maler.teil(new THREE.CylinderGeometry(0.62, 0.62, 1.3, 3), HOLZ_DUNKEL, { pos: [0, 0.3, 0], rot: [PI / 2, PI, 0], flach: true }); k.welt.maler.ab();
    const n = k.stapel.neu('wippe' + l); n.position.set(d.x, y + 0.66, d.z); n.rotation.order = 'YXZ'; n.rotation.y = quer ? PI / 2 : 0;
    // zwei Enden als Kästen, die gegenläufig auf und ab gehen, dazu die feste Mitte
    const ende = [-1, 1].map((s) => { const q = s * (l / 2 - 0.85), o = beweglich(k.solids, addBox(k.solids, d.x + (quer ? 0 : q), d.z + (quer ? -q : 0), quer ? b : 1.7, quer ? 1.7 : b, y + 0.66, y - 0.1)); o.glatt = true; o.luftig = true; o.unsicher = true; return { s, x: d.x + (quer ? 0 : q), z: d.z + (quer ? -q : 0), o }; });
    const mitte = addBox(k.solids, d.x, d.z, quer ? b : l - 3.4, quer ? l - 3.4 : b, y + 0.76, y - 0.1); mitte.glatt = true; mitte.luftig = true;
    let kipp = 1, soll = 1, sperre = 0; const hoehe = (s) => y + 0.72 + s * kipp * 0.5; // kipp > 0: Ende +1 ist oben
    return {
      x: d.x, y, z: d.z, d, wippe: true, enden: ende, get kipp() { return kipp; },
      step(dt) {
        sperre -= dt;
        const auf = ende.map((e) => k.figuren.filter((g) => g.dabei && !g.getragenVon && g.body.grounded && g.body.auf === e.o));
        for (let i = 0; i < 2; i++) {
          const da = auf[i], dort = auf[1 - i];
          const wucht = da.find((g) => g.stampfLandung || (g.fallHart > 5 && g.geradeGelandet));
          if (wucht && dort.length && sperre <= 0) {
            if (d.setzt) k.setze(d.setzt, true); for (const g of dort) { g.schleudere(wucht.stampfLandung ? d.hoehe || 6.4 : 5, 0, 0, 0); k.partikel.puff('stern', g.body.x, g.body.y, g.body.z); }
            soll = i === 0 ? 1 : -1; sperre = 0.8; k.klang('wippe', d.x, d.z);
          } else if (da.length && !dort.length && sperre <= 0) { const neu = i === 0 ? 1 : -1; if (neu !== soll) { soll = neu; k.klang('schalteraus', d.x, d.z); } }
        }
        kipp += (soll - kipp) * Math.min(1, dt * 12);
        for (const e of ende) versetze(e.o, e.x, e.z, hoehe(e.s));
      },
      bild() { n.rotation.z = Math.asin(kipp * 0.5 / (l / 2 - 0.85)); },
    };
  },
  // Liane oder Seil: Aufhängung in Höhe h, l lang. Anspringen hält fest, Stick schwingt, Springen lässt los.
  liane(d, k) {
    const l = d.l || 4.5, h = d.h, f = d.farbe || '#6f9a44';
    const name = k.stapel.form('liane' + l + f, () => male((m) => { for (let i = 0; i < l * 2; i++) { m.rund(0.06, 0.065, 0.52, ton(f, i % 2 ? 1 : 0.86), [0, -0.25 - i * 0.5, 0]); if (i % 3 === 1 && !d.seil) m.teil(new THREE.SphereGeometry(0.16, 6, 4), ton(f, 1.25), { pos: [i % 2 ? 0.14 : -0.14, -0.3 - i * 0.5, 0], scale: [1, 0.3, 0.6] }); } m.kugel(0.15, ton(f, 0.75), [0, -l, 0]); }));
    const n = k.stapel.neu(name); n.position.set(d.x, h, d.z); n.rotation.order = 'YXZ';
    let ax = zahl(d.schwung, 0), az = 0, vx = 0, vz = 0, halter = null; // Auslenkung in rad entlang x und z
    const griff = {
      fuehre(g, dt, wx, wz) {
        const b = g.body; vx += wx * 3.4 * dt; vz += wz * 3.4 * dt;
        griff.wo = Math.max(1.6, Math.min(l - 0.3, griff.wo + 0));
        const q = griff.wo; b.x = d.x + Math.sin(ax) * q; b.z = d.z + Math.sin(az) * q; b.y = h - Math.cos(Math.hypot(ax, az)) * q - 0.9; b.vx = vx * q; b.vz = vz * q; b.vy = 0; b.grounded = false; b.auf = null;
        if (Math.hypot(b.vx, b.vz) > 1) { let di = Math.atan2(b.vx, b.vz) - g.blick; di = Math.atan2(Math.sin(di), Math.cos(di)); if (Math.abs(di) < 1.8) g.blick += di * Math.min(1, dt * 5); }
        if (g.warDuck) g.lasseLos(b.vx * 0.5, 0, b.vz * 0.5);
      },
      absprung(g) { const b = g.body; g.lasseLos(b.vx * 1.15, 9.2, b.vz * 1.15); g.ereignisse.push('sprung'); },
      los() { halter = null; }, wo: 3,
    };
    return {
      x: d.x, y: h - l, z: d.z, d, griff,
      step(dt) {
        const g0 = 11 / l;
        vx += (-Math.sin(ax) * g0 - vx * 0.12) * dt; vz += (-Math.sin(az) * g0 - vz * 0.12) * dt;
        const v = Math.hypot(ax, az); if (v > 1.05) { ax *= 1.05 / v; az *= 1.05 / v; vx *= 0.96; vz *= 0.96; }
        ax += vx * dt; az += vz * dt;
        if (halter && halter.griff !== griff) halter = null;
        if (halter) return;
        for (const g of k.figuren) {
          const b = g.body; if (!g.dabei || g.wartet || g.modus !== 'normal' || g.getragenVon || g.traegt || g.griffPause > 0 || b.grounded || g.stampf) continue;
          const hoehe = h - (b.y + 0.9); if (hoehe < 1 || hoehe > l + 0.4) continue;
          const q = Math.min(l, hoehe), lx = d.x + Math.sin(ax) * q, lz = d.z + Math.sin(az) * q;
          if (Math.hypot(b.x - lx, b.z - lz) < 0.75) { halter = g; g.modus = 'griff'; g.griff = griff; griff.wo = q; vx = b.vx / q * 0.8; vz = b.vz / q * 0.8; g.weit = false; g.flatterAn = false; g.flattert = false; g.ereignisse.push('greifen'); break; }
        }
      },
      bild(zeit) { const s = halter ? 0 : Math.sin(zeit * 1.1 + d.x) * 0.03; n.rotation.set(-(az), 0, ax + s); },
    };
  },
  // Kanone: Aktion steigt ein, sie schießt zum Ziel [x, h, z]. hoch: Scheitel über dem höheren Ende.
  kanone(d, k) {
    const y = k.y(d), [zx, zy, zz] = d.ziel, w = Math.atan2(zx - d.x, zz - d.z), st = k.stapel;
    st.form('kanonenfuss', () => male((m) => { m.rund(0.9, 1.05, 0.4, '#7d6248', [0, 0.2, 0]); for (const s of [-1, 1]) { m.kasten(0.2, 0.9, 0.8, HOLZ, [s * 0.68, 0.7, 0]); m.ring(0.42, 0.1, HOLZ_DUNKEL, [s * 0.86, 0.5, 0], [0, PI / 2, 0]); } }));
    st.form('kanonenrohr', () => male((m) => { m.rund(0.5, 0.62, 1.9, '#3f4a68', [0, 0.5, 0], undefined, 0.8); m.ring(0.52, 0.12, '#e8b84a', [0, 1.44, 0], [PI / 2, 0, 0]); m.ring(0.6, 0.08, '#e8b84a', [0, 0, 0], [PI / 2, 0, 0]); m.rund(0.4, 0.4, 0.04, '#1a1f30', [0, 1.46, 0]); m.kugel(0.6, '#3f4a68', [0, -0.45, 0], [1, 0.6, 1]); }));
    const fu = st.neu('kanonenfuss'), ro = st.neu('kanonenrohr', fu); fu.position.set(d.x, y, d.z); fu.rotation.y = w; ro.position.y = 1.0; ro.rotation.x = 0.7;
    const s = addCylinder(k.solids, d.x, d.z, 0.95, y + 1.2, y - 0.3); s.luftig = true; s.glatt = true;
    let wer = null, t = 0, rueck = 0;
    const griff = {
      fuehre(g, dt) {
        t += dt; const b = g.body; b.x = d.x; b.z = d.z; b.y = y + 0.9; b.vx = b.vy = b.vz = 0; g.blick = w; g.unsichtbar = true;
        if (t > 0.9) {
          const G = 30 * 1.6, G1 = 30, oben = Math.max(zy, y + 1.8) + (d.hoch || 4), auf = oben - (y + 1.8), ab = oben - zy, v = Math.sqrt(2 * G1 * auf), dauer = v / G1 + Math.sqrt(2 * ab / G);
          g.unsichtbar = false; g.lasseLos(0, 0, 0); b.y = y + 1.8; g.schleudere(auf, (zx - d.x) / dauer, (zz - d.z) / dauer, dauer * 0.92); g.flug = dauer; rueck = 1;
          k.klang('schuss', d.x, d.z); k.partikel.puff('rauch', d.x + Math.sin(w), y + 1.8, d.z + Math.cos(w), { faktor: 1.4 });
        }
      },
      absprung(g) { g.unsichtbar = false; g.lasseLos(Math.sin(w) * -3, 6, Math.cos(w) * -3); },
      los() { wer = null; },
    };
    return {
      x: d.x, y, z: d.z, d,
      nutzbar(g) { return !wer && !g.traegt && g.modus === 'normal' && (d.wenn === undefined || k.wenn(d.wenn)) && drin(g.body, d.x, d.z, 1.9, y - 1, y + 2) ? 'In die Kanone klettern' : null; },
      nutze(g) { wer = g; t = 0; g.modus = 'griff'; g.griff = griff; k.klang('laden', d.x, d.z); },
      bild(zeit, dt) { rueck = Math.max(0, rueck - dt * 2); ro.position.y = 1.0 - rueck * 0.2; ro.scale.set(1 + rueck * 0.15, 1 - rueck * 0.15 + (wer ? Math.sin(zeit * 18) * 0.02 : 0), 1 + rueck * 0.15); },
    };
  },
  // Aufwind: Säule, in der man steigt. r Radius, h Höhe, kraft m/s
  aufwind(d, k) {
    const y = k.y(d), h = d.h || 8, r = d.r || 1.6;
    k.stapel.form('windring', () => male((m) => { for (let i = 0; i < 3; i++) m.teil(new THREE.TorusGeometry(1, 0.035, 5, 14, 1.3), '#ffffff', { rot: [PI / 2, 0, i * 2.1] }); }));
    const ringe = Array.from({ length: Math.ceil(h / 1.5) }, () => k.stapel.neu('windring')); let an = true, wind = 0;
    return {
      x: d.x, y, z: d.z, d,
      step(dt) {
        an = d.wenn === undefined || k.wenn(d.wenn); if (!an) return;
        for (const g of k.figuren) if (g.dabei && !g.wartet && !g.getragenVon && drin(g.body, d.x, d.z, r, y - 0.3, y + h)) { g.aufwind = Math.max(0.5, zahl(d.kraft, 7) * Math.min(1, (y + h - g.body.y) / 1.5)); if (g.body.grounded && d.sanft !== true) { g.body.grounded = false; g.body.vy = 3; } if ((wind += dt) > 0.6) { wind = 0; k.klang('segel', d.x, d.z); } }
      },
      bild(zeit) { ringe.forEach((o, i) => { const q = ((i / ringe.length + zeit * 0.35) % 1); o.position.set(d.x, y + q * h, d.z); o.rotation.y = zeit * 3 + i; const s = r * (0.75 + 0.25 * Math.sin(q * PI)); o.scale.set(s, 1, s); o.visible = an && q > 0.02 && q < 0.96; }); },
    };
  },
  // Strömung oder Wind: schiebt in Richtung [x, z] mit m/s. takt: [an, aus] Sekunden
  stroemung(d, k) {
    const y = k.y(d); k.stapel.form('stroemung', () => male((m) => { m.kapsel(0.03, 0.9, '#e8fbff', [0, 0, 0], [PI / 2, 0, 0]); }));
    const n = Array.from({ length: d.striche || 7 }, () => k.stapel.neu('stroemung')), w = Math.atan2(d.schub[0], d.schub[1]), z0 = zufall(d.x * 7 + 1), L = n.map(() => [z0(), z0(), z0()]), v = Math.hypot(d.schub[0], d.schub[1]), quer = Math.abs(d.schub[0]) > Math.abs(d.schub[1]); let an = true, t = d.versatz || 0;
    return {
      x: d.x, y, z: d.z, d, get an() { return an; },
      step(dt) { t += dt; an = (d.wenn === undefined || k.wenn(d.wenn)) && (!d.takt || t % (d.takt[0] + d.takt[1]) < d.takt[0]); if (an) for (const g of k.figuren) { const b = g.body; if (g.dabei && !g.wartet && !(b.auf && b.auf.windschatten) && Math.abs(b.x - d.x) < d.b / 2 && Math.abs(b.z - d.z) < d.t / 2 && b.y > y - 0.5 && b.y < y + (d.h || 3)) { g.schubX = (g.schubX || 0) + d.schub[0]; g.schubZ = (g.schubZ || 0) + d.schub[1]; } } },
      bild(zeit) { n.forEach((o, i) => { const q = (L[i][0] + zeit * v / (quer ? d.b : d.t)) % 1, a = (q - 0.5) * Math.sign(quer ? d.schub[0] : d.schub[1]), e = L[i][1] - 0.5; o.position.set(d.x + (quer ? a : e) * d.b, y + 0.3 + L[i][2] * (d.h || 3) * 0.8, d.z + (quer ? e : a) * d.t); o.rotation.y = w; o.visible = an; }); },
    };
  },

  // ---------- Wasser ----------
  // Floß: Die Ente schwimmt heran, Aktion nimmt das Seil, dann zieht sie es. Darauf kann der Hase fahren.
  floss(d, k) {
    const st = k.stapel, w = k.welt.wasserAn(d.x, d.z), y = (w ? w.y : k.y(d)) + 0.24, r = 1.35;
    st.form('floss', () => male((m) => { for (let i = 0; i < 6; i++) m.rund(0.22, 0.22, 2.7, ton('#b98a58', i % 2 ? 1 : 0.88), [-1.12 + i * 0.45, -0.24, 0], [PI / 2, 0, 0]); for (const z of [-0.9, 0.9]) m.kasten(2.7, 0.1, 0.24, HOLZ_DUNKEL, [0, -0.03, z]); m.rund(0.08, 0.1, 0.6, HOLZ_DUNKEL, [0, 0.2, 1.15]); m.ring(0.15, 0.05, '#e2574a', [0, 0.42, 1.15], [PI / 2, 0, 0]); }));
    st.form('seil', () => male((m) => m.rund(0.035, 0.035, 1, '#e8d3a0', [0, 0, 0.5], [PI / 2, 0, 0])));
    const n = st.bewege(st.neu('floss')), se = st.neu('seil'), s = beweglich(k.solids, addCylinder(k.solids, d.x, d.z, r, y, y - 0.5)); s.glatt = true; s.luftig = true;
    let x = d.x, z = d.z, wi = (d.dreh || 0) * PI / 180, zieher = null; st.setze(n, x, y, z, wi, true);
    return {
      get x() { return x; }, y, get z() { return z; }, d, solid: s, floss: true,
      nutzbar(g) { if (zieher === g) return 'Seil loslassen'; return !zieher && g.kann.schwimmen && g.schwimmt && !g.taucht && Math.hypot(g.body.x - x, g.body.z - z) < 2.6 ? 'Floß ziehen' : null; },
      nutze(g) { zieher = zieher ? null : g; k.klang(zieher ? 'greifen' : 'absetzen', x, z); },
      step(dt) {
        let nx = x, nz = z;
        if (zieher) {
          const b = zieher.body, dx = b.x - x, dz = b.z - z, l = Math.hypot(dx, dz);
          if (!zieher.dabei || !zieher.schwimmt || l > 5) zieher = null;
          else if (l > 1.9) { const q = Math.min(5 * dt, (l - 1.9)); nx += dx / l * q; nz += dz / l * q; let di = Math.atan2(dx, dz) - wi; di = Math.atan2(Math.sin(di), Math.cos(di)); wi += di * Math.min(1, dt * 3); }
        }
        // nur auf dem Wasser und nicht auf Grund laufen
        const frei = (px, pz) => { for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, qx = px + Math.sin(a) * r, qz = pz + Math.cos(a) * r; if (!k.welt.wasserAn(qx, qz) || k.welt.gelaendeHoehe(qx, qz) > y - 0.35) return false; } return true; };
        if (nx !== x && !frei(nx, z)) nx = x; if (nz !== z && !frei(nx, nz)) nz = z;
        x = nx; z = nz; versetze(s, x, z, y); st.setze(n, x, y, z, wi);
        if (d.setzt && zieher && Math.hypot(x - d.ziel[0], z - d.ziel[1]) < d.ziel[2] && k.figuren.some((g) => g !== zieher && g.dabei && g.body.grounded && g.body.auf === s)) k.setze(d.setzt, true);
      },
      bild(zeit) { n.position.y += Math.sin(zeit * 1.7 + d.x) * 0.03; n.rotation.z = Math.sin(zeit * 1.3) * 0.02; se.visible = !!zieher; if (zieher) { const a = n.position, p = zieher.modell.wurzel.position, sx = a.x + Math.sin(n.rotation.y) * 1.15, sz = a.z + Math.cos(n.rotation.y) * 1.15, dx = p.x - sx, dy = p.y + 0.5 - (a.y + 0.45), dz = p.z - sz, l = Math.hypot(dx, dy, dz); se.position.set(sx, a.y + 0.45, sz); se.rotation.order = 'YXZ'; se.rotation.set(-Math.asin(dy / l), Math.atan2(dx, dz), 0); se.scale.z = l; } },
      neu() { x = d.x; z = d.z; zieher = null; },
    };
  },
  // Luftblasen (Unterwasser-Welt und Teich): füllen die Luft auf
  blasen(d, k) {
    const y = k.y(d); k.stapel.form('luftblase', () => male((m) => { m.kugel(0.3, '#d9f7ff', [0, 0, 0]); m.kugel(0.09, '#ffffff', [0.1, 0.12, 0.2]); }));
    k.welt.maler.rund(0.35, 0.5, 0.35, '#7a6fae', [d.x, y + 0.1, d.z]); const n = [0, 1, 2].map(() => k.stapel.neu('luftblase')); let ton0 = 0;
    return {
      x: d.x, y, z: d.z, d,
      step(dt) { ton0 -= dt; for (const g of k.figuren) if (g.dabei && drin(g.body, d.x, d.z, 1.3, y - 0.5, y + (d.h || 3))) { if (g.luft < (g.luftMax || 30) - 3 && ton0 <= 0) { ton0 = 1; k.klang('luft', d.x, d.z); } g.luft = g.luftMax || 30; } },
      bild(zeit) { n.forEach((o, i) => { const q = (zeit * 0.4 + i / 3) % 1; o.position.set(d.x + Math.sin(zeit * 2 + i * 2) * 0.18, y + 0.4 + q * (d.h || 3), d.z + Math.cos(zeit * 1.7 + i) * 0.15); const s = 0.5 + q * 0.8; o.scale.setScalar(q > 0.93 ? 0.01 : s); }); },
    };
  },

  // ---------- Kaputt machen, finden, sammeln ----------
  // Kiste: geht durch Stampfen, Wirbel oder Wurfei auf. setzt: Signal, herz: 1 lässt ein Herz fallen. art: 'kiste' | 'eis' | 'fass' | 'fels' (nur Stampfen)
  kiste(d, k) {
    const y = k.y(d), art = d.art || 'kiste', g = d.gr || 1.1, stil = { kiste: 'kiste', eis: 'eis', fass: 'fass', fels: 'fels', heu: 'heu' }[art];
    const da = { stil, b: g, t: g, d: g, r: art === 'fass' ? g / 2 : undefined }, n = k.stapel.neu(blockForm(k, da)), s = art === 'fass' ? addCylinder(k.solids, d.x, d.z, g / 2, y + g, y - 0.2) : addBox(k.solids, d.x, d.z, g, g, y + g, y - 0.2);
    beweglich(k.solids, s); s.luftig = g < 2; s.unsicher = true; let ganz = true, zittern = 0, leben = d.leben || (art === 'eis' ? 2 : 1); n.position.set(d.x, y + g, d.z);
    const puff = { kiste: 'holz', fass: 'holz', eis: 'eis', fels: 'erde', heu: 'federn' }[art];
    const auf = () => { if (--leben > 0) { zittern = 0.3; k.klang(art === 'eis' ? 'eisbruch' : 'schalteraus', d.x, d.z); k.partikel.puff(puff, d.x, y + g * 0.6, d.z, { zahl: 5 }); return; } ganz = false; s.off = true; n.visible = false; k.klang(art === 'eis' ? 'eisbruch' : 'kiste', d.x, d.z); k.partikel.puff(puff, d.x, y + g * 0.5, d.z, { faktor: 0.8 + g * 0.3 }); if (d.setzt) k.setze(d.setzt, true); for (let i = 0; i < (d.herz || 0); i++) k.herz(d.x, y + 0.5, d.z); };
    return {
      x: d.x, y: y + g / 2, z: d.z, d, ziel: art !== 'fels', get zielAn() { return ganz; },
      treffer(a, tx, ty, tz) { if (!ganz || art === 'fels' || (art === 'eis' && a === 'wirbel') || Math.abs(tx - d.x) > g / 2 + 0.6 || Math.abs(tz - d.z) > g / 2 + 0.6 || ty < y - 0.4 || ty > y + g + 0.5) return false; if (art === 'eis' && a === 'ei') k.partikel.puff('spritzer', tx, ty, tz); auf(); return true; },
      step() { if (ganz) for (const f of k.figuren) if (f.dabei && f.stampfLandung && f.body.auf === s) { if (art === 'eis') leben = 1; auf(); f.body.vy = 7; f.body.grounded = false; f.stauchung = 0.3; break; } },
      bild(zeit, dt) { if (zittern > 0) { zittern -= dt; n.position.x = d.x + Math.sin(zittern * 18) * 0.05; } },
      fertig() { if (d.setzt && k.ist(d.setzt)) { ganz = false; s.off = true; n.visible = false; } },
    };
  },
  // Buddelstelle: Nur der Hund kann graben. Für die anderen glitzert sie bloß.
  buddel(d, k) {
    const y = k.y(d); let offen = false, t = 0;
    k.welt.maler.teil(new THREE.SphereGeometry(0.8, 14, 6, 0, PI * 2, 0, PI / 2), '#8b6040', { pos: [d.x, y - 0.03, d.z], scale: [1, 0.22, 1] }); for (const a of [0, 1]) k.welt.maler.kasten(1.1, 0.08, 0.2, '#e8d3a0', [d.x, y + 0.2, d.z], [0, PI / 4 + a * PI / 2, 0]);
    return {
      x: d.x, y, z: d.z, d,
      nutzbar(g) { if (offen || !drin(g.body, d.x, d.z, 1.4, y - 0.6, y + 1)) return null; return g.kann.buddeln ? 'Buddeln' : null; },
      nutze(g) { t = 0.7; g.zeige('buddeln', 0.7); g.langsam = 0.7; k.klang('buddeln', d.x, d.z); },
      step(dt) { if (t > 0) { k.partikel.puff('erde', d.x, y + 0.2, d.z, { zahl: 1 }); if ((t -= dt) <= 0) { offen = true; k.partikel.puff('erde', d.x, y + 0.2, d.z); if (d.setzt) k.setze(d.setzt, true); if (d.herz) k.herz(d.x, y + 0.6, d.z); k.klang('jubel', d.x, d.z); } } },
      bild(zeit) { if (!offen && (zeit * 1.3 + d.x) % 2 < 0.02) k.partikel.puff('glitzer', d.x, y + 0.3, d.z); },
      fertig() { offen = !!(d.setzt && k.ist(d.setzt)); },
    };
  },
  // Sammeln: viele kleine Dinge ("orte": [[x, z, y?], ...]), alle zusammen setzen das Signal. form: 'kern' | 'nuss' | 'perle' | 'note' | 'stern'
  sammel(d, k) {
    const form = d.form || 'kern', st = k.stapel;
    st.form('sammel-' + form, () => male((m) => {
      if (form === 'nuss') { m.kugel(0.22, '#b8773f', [0, 0, 0], [0.9, 1.05, 0.9]); m.teil(new THREE.SphereGeometry(0.24, 12, 6, 0, PI * 2, 0, PI / 2), '#8a5a34', { pos: [0, 0.05, 0], scale: [1, 0.8, 1] }); m.rund(0.03, 0.04, 0.12, '#6b4428', [0, 0.28, 0]); }
      else if (form === 'perle') { m.kugel(0.24, '#fdf0ff', [0, 0, 0]); m.kugel(0.07, '#ffffff', [0.08, 0.1, 0.18]); }
      else if (form === 'schraube') { m.teil(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 6), '#e8b84a', { pos: [0, 0.16, 0], flach: true }); m.rund(0.09, 0.07, 0.4, '#c9a040', [0, -0.08, 0]); }
      else if (form === 'mango') { m.teil(new THREE.SphereGeometry(0.3, 14, 10), '#ffb52e', { pos: [0, 0, 0], scale: [0.86, 1.12, 0.82], unten: '#e8452c' }); m.kugel(0.06, '#fff0c0', [0.1, 0.12, 0.2]); m.rund(0.025, 0.03, 0.12, '#5a8a3c', [0, 0.36, 0]); m.teil(new THREE.SphereGeometry(0.16, 7, 4), '#6fae4a', { pos: [0.12, 0.4, 0], rot: [0, 0, 0.4], scale: [1, 0.2, 0.5] }); }
      else if (form === 'muenze') { m.rund(0.32, 0.32, 0.08, '#ffcf3a', [0, 0, 0], [PI / 2, 0, 0]); m.ring(0.3, 0.05, '#e8a92e', [0, 0, 0]); for (const s of [-1, 1]) { m.kugel(0.1, '#fff0a8', [0, 0.03, s * 0.04], [1.1, 0.9, 0.4]); m.teil(new THREE.ConeGeometry(0.08, 0.12, 4), '#fff0a8', { pos: [-0.14, 0.03, s * 0.045], rot: [0, 0, -PI / 2], scale: [1, 1, 0.3] }); } }
      else if (form === 'flocke') { for (let i = 0; i < 6; i++) { const w = i * PI / 3, x = Math.sin(w), y = Math.cos(w); m.balken([0, 0, 0], [x * 0.36, y * 0.36, 0], 0.07, '#7fd0f4', 0.07); for (const s of [-0.6, 0.6]) m.balken([x * 0.22, y * 0.22, 0], [x * 0.22 + Math.sin(w + s) * 0.14, y * 0.22 + Math.cos(w + s) * 0.14, 0], 0.05, '#c4ecfb', 0.05); } m.kugel(0.09, '#ffffff', [0, 0, 0]); }
      else if (form === 'chip') { m.rundkasten(0.42, 0.42, 0.1, 0.03, '#38e8a0', [0, 0, 0]); m.rundkasten(0.2, 0.2, 0.14, 0.02, '#1f3a4a', [0, 0, 0]); }
      else { m.kugel(0.24, '#3b2c22', [0, 0, 0], [0.75, 1.15, 0.45]); for (const s of [-0.4, 0.4]) m.kugel(0.2, '#fff1c4', [s * 0.14, 0, 0.03], [0.22, 1.1, 0.5]); }
    }));
    const L = d.orte.map(([x, z, y]) => { const o = { x, z, y: (y === undefined ? k.welt.hoeheBei(x, z) : y) + 0.75, da: true, n: st.neu('sammel-' + form) }; o.n.position.set(o.x, o.y, o.z); return o; }); let rest = L.length;
    return {
      x: d.orte[0][0], y: 0, z: d.orte[0][1], d, sammel: L, get rest() { return rest; },
      step() {
        for (const o of L) if (o.da) for (const g of k.figuren) if (g.dabei && !g.wartet && Math.hypot(g.body.x - o.x, g.body.z - o.z) < 1 && Math.abs(g.body.y + 0.5 - o.y) < 1.2) {
          o.da = false; o.n.visible = false; rest--; k.partikel.puff('stern', o.x, o.y, o.z, { zahl: 6 }); k.klang(rest ? 'kern' : 'kernalle', o.x, o.z); k.zaehlt(d.name || 'Sonnenkerne', L.length - rest, L.length);
          if (!rest) k.setze(d.setzt, true); break;
        }
      },
      bild(zeit) { for (const o of L) if (o.da) { o.n.rotation.y = zeit * 2.4 + o.x; o.n.position.y = o.y + Math.sin(zeit * 2.2 + o.x) * 0.1; } },
      fertig() { if (k.ist(d.setzt)) { for (const o of L) { o.da = false; o.n.visible = false; } rest = 0; } },
    };
  },
  // Rennen: Aktion am Startpfosten, dann durch alle Ringe [x, z, y?] in "sek" Sekunden
  rennen(d, k) {
    const st = k.stapel, y = k.y(d); st.form('ring', () => male((m) => { m.ring(1.25, 0.12, '#ffcf3a', [0, 0, 0]); for (let i = 0; i < 8; i++) { const w = i / 8 * PI * 2; m.kugel(0.16, '#fff4c0', [Math.sin(w) * 1.25, Math.cos(w) * 1.25, 0]); } }));
    st.form('startfahne', () => male((m) => { m.rund(0.06, 0.08, 2.4, HOLZ_DUNKEL, [0, 1.2, 0]); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) m.kasten(0.25, 0.22, 0.04, (i + j) % 2 ? '#fff8ea' : '#3b3a44', [0.2 + i * 0.25, 2.25 - j * 0.22, 0]); }));
    const fa = st.neu('startfahne'); fa.position.set(d.x, y, d.z);
    const R = d.ringe.map(([x, z, ry]) => { const o = { x, z, y: ry === undefined ? k.welt.hoeheBei(x, z) + 1.1 : ry, n: st.neu('ring') }; o.n.position.set(o.x, o.y, o.z); o.n.visible = false; return o; }); let nr = -1, t = 0, fertig = false;
    const ende = () => { nr = -1; for (const o of R) o.n.visible = false; k.uhr(null); };
    return {
      x: d.x, y, z: d.z, d, ringe: R, get nr() { return nr; },
      nutzbar(g) { return nr < 0 && !fertig && drin(g.body, d.x, d.z, 1.8, y - 1, y + 1.6) ? d.hinweis || 'Rennen starten' : null; },
      nutze() { nr = 0; t = d.sek || 30; k.klang('pfiff', d.x, d.z); },
      step(dt) {
        if (nr < 0) return; const v = Math.ceil(t); t -= dt; if (Math.ceil(t) !== v) { k.uhr(Math.ceil(t)); if (t < 5) k.klang('tick'); }
        const o = R[nr]; for (const g of k.figuren) if (g.dabei && !g.wartet && Math.hypot(g.body.x - o.x, g.body.z - o.z) < 1.5 && Math.abs(g.body.y + 0.5 - o.y) < 1.7) { k.klang('kern'); k.partikel.puff('stern', o.x, o.y, o.z); nr++; if (nr >= R.length) { fertig = true; ende(); k.setze(d.setzt, true); } break; }
        if (nr >= 0 && t <= 0) { ende(); k.klang('schalteraus'); k.sage(fa.position, 2.6, '', 'Zu langsam! Nochmal?', 2.5); }
      },
      bild(zeit) { R.forEach((o, i) => { o.n.visible = nr >= 0 && i >= nr && i < nr + 2; const a = R[i - 1] || { x: d.x, z: d.z }; o.n.rotation.y = Math.atan2(o.x - a.x, o.z - a.z); const s = i === nr ? 1 + Math.sin(zeit * 6) * 0.06 : 0.7; o.n.scale.setScalar(s); }); },
      fertig() { fertig = k.ist(d.setzt); },
    };
  },
  // Tragling: ein Ding, das man aufhebt (Aktion), trägt und ablegt. Am Ziel (ziel: [x, z], r) setzt es das Signal.
  tragling(d, k) {
    const st = k.stapel, form = d.form || 'samen', G = d.gr || 1; st.form('trag-' + form, () => male((m) => {
      if (form === 'schluessel') { m.ring(0.28, 0.08, '#ffcf3a', [0, 0.75, 0]); m.kasten(0.12, 0.6, 0.1, '#ffcf3a', [0, 0.25, 0]); m.kasten(0.22, 0.1, 0.1, '#ffcf3a', [0.12, 0.05, 0]); }
      else if (form === 'kaltesei') { m.kugel(0.4, '#bfe6ff', [0, 0.45, 0], [0.85, 1.12, 0.85], '#8cc4ee'); for (let i = 0; i < 5; i++) m.kugel(0.08, '#ffffff', [Math.sin(i * 2.4) * 0.3, 0.3 + i * 0.1, Math.cos(i * 2.4) * 0.3]); }
      else if (form === 'zahnrad') { m.rund(0.42, 0.42, 0.22, '#e8b84a', [0, 0.42, 0], [PI / 2, 0, 0]); for (let i = 0; i < 8; i++) { const w = i / 8 * PI * 2; m.kasten(0.2, 0.2, 0.2, '#e8b84a', [Math.sin(w) * 0.46, 0.42 + Math.cos(w) * 0.46, 0], [0, 0, -w]); } m.rund(0.14, 0.14, 0.26, '#8a6a2a', [0, 0.42, 0], [PI / 2, 0, 0]); }
      else if (form === 'hut') { m.rund(0.3, 0.34, 0.36, '#3b3a44', [0, 0.26, 0]); m.rund(0.5, 0.5, 0.06, '#3b3a44', [0, 0.06, 0]); m.rund(0.35, 0.35, 0.1, '#d8435a', [0, 0.14, 0]); }
      else if (form === 'nuss') { m.kugel(0.45, '#b8773f', [0, 0.45, 0]); m.teil(new THREE.SphereGeometry(0.48, 14, 7, 0, PI * 2, 0, PI / 2), '#8a5a34', { pos: [0, 0.55, 0], scale: [1, 0.8, 1] }); }
      else if (form === 'tomate') { m.kugel(0.5, '#e2402f', [0, 0.48, 0], [1.05, 0.92, 1.05], 0.75); for (let i = 0; i < 5; i++) { const w = i / 5 * PI * 2; m.teil(new THREE.SphereGeometry(0.18, 6, 4), '#5c9a3c', { pos: [Math.sin(w) * 0.18, 0.92, Math.cos(w) * 0.18], rot: [0, w, 0], scale: [0.4, 0.2, 1] }); } }
      else if (form === 'bombe') { m.kugel(0.42, '#3b3f55', [0, 0.42, 0]); m.rund(0.1, 0.12, 0.16, '#8a90a8', [0, 0.86, 0]); m.kugel(0.08, '#ffb03a', [0, 1.0, 0]); }
      else { m.kugel(0.4, '#c98a4a', [0, 0.45, 0], [0.8, 1.1, 0.8], 0.8); m.teil(new THREE.SphereGeometry(0.22, 8, 5), '#7dc85a', { pos: [0.12, 0.98, 0], rot: [0, 0, 0.5], scale: [1, 0.3, 0.6] }); }
    }));
    const n = st.bewege(st.neu('trag-' + form)), y0 = k.y(d); let uhr = 0; n.scale.setScalar(G);
    const o = {
      x: d.x, y: y0, z: d.z, d, wer: null, vy: 0, fertigDa: false, weg: false,
      nutzbar(g) { if (o.fertigDa || o.weg || (d.wenn !== undefined && !k.wenn(d.wenn))) return null; if (o.wer === g) return 'Ablegen'; return !o.wer && !g.traegt && !g.traegtDing && !g.getragenVon && drin(g.body, o.x, o.z, k.welt.unterwasser ? 1.8 : 1.3, o.y - (k.welt.unterwasser ? 1.4 : 0.8), o.y + (k.welt.unterwasser ? 1.8 : 1.2)) ? d.hinweis || 'Aufheben' : null; },
      nutze(g) { if (o.wer) { o.wer.traegtDing = null; o.wer = null; o.x = g.body.x + Math.sin(g.blick) * 0.8; o.z = g.body.z + Math.cos(g.blick) * 0.8; o.vy = 0; k.klang('absetzen', o.x, o.z); } else { o.wer = g; g.traegtDing = o; k.klang('greifen', o.x, o.z); if (d.sek && !uhr) uhr = d.sek; } },
      step(dt) {
        if (uhr > 0 && !o.fertigDa) { const v = Math.ceil(uhr); uhr -= dt; if (Math.ceil(uhr) !== v) { k.uhr(Math.ceil(uhr)); if (uhr < 6) k.klang('tick'); } if (uhr <= 0) { uhr = 0; k.uhr(null); if (o.wer) { o.wer.traegtDing = null; o.wer = null; } k.partikel.puff('eis', o.x, o.y + 0.5, o.z); o.x = d.x; o.y = y0; o.z = d.z; o.vy = 0; k.klang('schalteraus'); k.sage({ x: d.x, y: y0, z: d.z }, 1.6, '', d.zuSpaet || 'Zu langsam! Nochmal?', 2.5); } } else if (uhr && o.fertigDa) { uhr = 0; k.uhr(null); }
        if (o.fertigDa) return; const war = d.wenn === undefined || k.wenn(d.wenn); n.visible = war;
        if (o.wer) { const g = o.wer; if (!g.dabei || g.schutz > 1.3) { g.traegtDing = null; o.wer = null; } else { o.x = g.body.x; o.z = g.body.z; o.y = g.body.y + 1.05; } }
        else { const b = groundHeightAt(k.solids, o.x, o.z, o.y + 0.5); o.vy -= 25 * dt; o.y += o.vy * dt; if (o.y <= b) { o.y = b; o.vy = 0; } const w = k.welt.wasserAn(o.x, o.z); if (o.y < k.welt.fallHoehe || (w && b < w.y - 1 && o.y < w.y - 0.3 && !k.welt.unterwasser)) { o.x = d.x; o.y = y0; o.z = d.z; o.vy = 0; k.partikel.puff('glitzer', o.x, o.y + 0.5, o.z); } }
        if (d.ziel && Math.hypot(o.x - d.ziel[0], o.z - d.ziel[1]) < (d.zielR || 1.6) && (d.zielY === undefined || Math.abs(o.y - d.zielY) < 2.5)) { if (o.wer) { o.wer.traegtDing = null; o.wer = null; } o.fertigDa = true; o.x = d.ziel[0]; o.z = d.ziel[1]; o.y = d.zielY === undefined ? k.welt.hoeheBei(o.x, o.z) : d.zielY; if (d.verschwindet) n.visible = false; k.partikel.puff('gold', o.x, o.y + 0.6, o.z, { zahl: 12 }); k.klang('kernalle', o.x, o.z); k.setze(d.setzt, true); }
        st.setze(n, o.x, o.y, o.z, o.wer ? o.wer.blick : 0);
      },
      fertig() { if (d.setzt && k.ist(d.setzt)) { o.fertigDa = true; if (d.ziel) { o.x = d.ziel[0]; o.z = d.ziel[1]; o.y = d.zielY === undefined ? k.welt.hoeheBei(o.x, o.z) : d.zielY; } if (d.verschwindet) n.visible = false; } st.setze(n, o.x, o.y, o.z, 0, true); },
    };
    k.traglinge.push(o); st.setze(n, o.x, o.y, o.z, 0, true);
    return o;
  },

  // ---------- Gefahren ----------
  // Laser: Strahl von (x, z), l lang, in Höhe hoch. dreht Grad/s, takt [an, aus] Sekunden, wenn: nur dann an
  laser(d, k) {
    const st = k.stapel, y = k.y(d), l = d.l || 6, hoch = d.hoch || 0.5; st.form('laserfuss', () => male((m) => { m.rund(0.34, 0.44, 0.9, '#4a5576', [0, 0.45, 0], undefined, 0.8); m.kugel(0.26, '#ff5fa8', [0, 1.0, 0]); }));
    st.form('laserstrahl', () => male((m) => { m.rund(0.09, 0.09, 1, '#ff3f94', [0, 0, 0.5], [PI / 2, 0, 0]); m.rund(0.045, 0.045, 0.99, '#ffe0f0', [0, 0.06, 0.5], [PI / 2, 0, 0]); }), new THREE.MeshBasicMaterial({ vertexColors: true }));
    const fu = st.neu('laserfuss'); fu.position.set(d.x, y + hoch - 1, d.z); const arme = Array.from({ length: d.arme || 1 }, () => st.neu('laserstrahl')); addCylinder(k.solids, d.x, d.z, 0.4, y + hoch + 0.2, y - 0.2).luftig = true;
    let w = (d.dreh || 0) * PI / 180, t = d.versatz || 0, an = true;
    return {
      x: d.x, y, z: d.z, d, laserArme: d.arme || 1,
      kommt(b) { const dx = b.x - d.x, dz = b.z - d.z; if (!an || Math.hypot(dx, dz) > l + 0.6 || Math.abs(b.y - y) > 1) return false; const v = (d.dreht || 0) * PI / 180; for (let i = 0; i < arme.length; i++) { const q = Math.atan2(dx, dz) - w - i * PI * 2 / arme.length, r = Math.atan2(Math.sin(q), Math.cos(q)) * Math.sign(v || 1); if (r > -0.12 && r < Math.abs(v) * 0.24 + 0.25) return true; } return false; }, // für den Test-Bot
      step(dt) {
        w += (d.dreht || 0) * PI / 180 * dt; t += dt; an = (d.wenn === undefined || k.wenn(d.wenn)) && (!d.takt || t % (d.takt[0] + d.takt[1]) < d.takt[0]); if (!an) return;
        for (let i = 0; i < arme.length; i++) { const a = w + i * PI * 2 / arme.length, sx = Math.sin(a), sz = Math.cos(a); for (const g of k.figuren) { if (!g.dabei || g.wartet) continue; const b = g.body, dx = b.x - d.x, dz = b.z - d.z, q = dx * sx + dz * sz; if (q > 0.3 && q < l && Math.abs(dx * sz - dz * sx) < b.r + 0.05 && b.y < y + hoch + 0.05 && b.y + b.h > y + hoch - 0.05) { if (k.schaden(g, d.schaden || 10, b.x - sx * 0.1 + (dx * sz - dz * sx > 0 ? -sz : sz), b.z - sz * 0.1 + (dx * sz - dz * sx > 0 ? sx : -sx))) k.klang('laser', b.x, b.z); } } }
      },
      bild() { arme.forEach((o, i) => { o.visible = an; o.position.set(d.x, y + hoch, d.z); o.rotation.y = w + i * PI * 2 / arme.length; o.scale.set(1, 1, l); }); },
    };
  },
  // Förderband: b x t, schiebt mit "tempo" in Richtung dreh (Grad, 0 = nach +z). wenn: läuft nur dann. gegen: Signal dreht es um
  band(d, k) {
    const h = k.y(d, 'h'), st = k.stapel, w = (d.dreh || 0) * PI / 180, quer = Math.abs(Math.sin(w)) > 0.5, b = quer ? d.l : d.b || 2.4, t = quer ? d.b || 2.4 : d.l; st.form('bandpfeil', () => male((m) => { for (const s of [-1, 1]) m.kasten(0.62, 0.03, 0.16, '#ffcf3a', [s * 0.23, 0, 0], [0, s * 0.75, 0]); }));
    k.welt.maler.kasten(b - 0.02, 0.4, t - 0.02, '#3c4668', [d.x, h - 0.2, d.z], undefined, 0.75); for (const s of [-1, 1]) k.welt.maler.kasten(quer ? b : 0.16, 0.46, quer ? 0.16 : t, '#8f9bb8', [d.x + (quer ? 0 : s * (b / 2 - 0.08)), h - 0.2, d.z + (quer ? s * (t / 2 - 0.08) : 0)]);
    const s = addBox(k.solids, d.x, d.z, b, t, h, h - (d.d || 0.4)), n = Array.from({ length: Math.max(2, Math.round(d.l / 1.4)) }, () => st.neu('bandpfeil')); let r = 1, lauf = 0;
    s.bandX = Math.sin(w) * (d.tempo || 3); s.bandZ = Math.cos(w) * (d.tempo || 3); s.unsicher = !!d.unsicher;
    return { x: d.x, y: h, z: d.z, d, step(dt) { s.bandAus = d.wenn !== undefined && !k.wenn(d.wenn); r = d.gegen && k.wenn(d.gegen) ? -1 : 1; s.bandX = Math.sin(w) * (d.tempo || 3) * r; s.bandZ = Math.cos(w) * (d.tempo || 3) * r; if (!s.bandAus) lauf += dt * (d.tempo || 3) * r / d.l; }, bild() { n.forEach((o, i) => { const q = (((i / n.length + lauf) % 1) + 1) % 1 - 0.5; o.position.set(d.x + Math.sin(w) * q * d.l * 0.94, h + 0.015, d.z + Math.cos(w) * q * d.l * 0.94); o.rotation.y = w + (r < 0 ? PI : 0) + PI; }); } };
  },
  // Rollt oder pendelt hin und her und schubst: form 'ball' (Schneeball, Fass) oder 'pendel'
  roller(d, k) {
    const st = k.stapel, form = d.form || 'schneeball', r = d.r || 0.9; st.form('roller-' + form + r, () => male((m) => { if (form === 'fass') { m.rund(r, r, r * 2.4, '#b98a58', [0, 0, 0], [0, 0, PI / 2], 0.8); for (const x of [-0.9, 0, 0.9]) m.rund(r * 1.04, r * 1.04, 0.14, '#5d5a64', [x * r, 0, 0], [0, 0, PI / 2]); } else if (form === 'kuerbis') { for (let i = 0; i < 9; i++) { const w = i / 9 * PI * 2; m.kugel(r * 0.55, i % 2 ? '#f08a2c' : '#e07d24', [0, Math.sin(w) * r * 0.45, Math.cos(w) * r * 0.45], [1.7, 1, 1]); } } else if (form === 'kastanie') { m.kugel(r * 0.84, '#9a4f2c', [0, 0, 0], undefined, 0.75); for (let i = 0; i < 30; i++) { const y = 1 - (i + 0.5) / 15, q = Math.sqrt(1 - y * y), w = i * 2.4, v = new THREE.Vector3(Math.sin(w) * q, y, Math.cos(w) * q), g = new THREE.ConeGeometry(r * 0.15, r * 0.52, 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)); m.teil(g, '#f0cf8a', { pos: [v.x * r, v.y * r, v.z * r] }); } } else { m.kugel(r, '#ffffff', [0, 0, 0], undefined, '#cfe0f4'); for (let i = 0; i < 9; i++) m.kugel(r * 0.2, '#e4eefa', [Math.sin(i * 2.4) * r * 0.86, Math.cos(i * 1.7) * r * 0.7, Math.cos(i * 2.4) * r * 0.6]); } }));
    const L = Array.from({ length: d.n || 1 }, (_, i) => ({ t: (i / (d.n || 1) + (d.versatz || 0)) % 1, n: st.neu('roller-' + form + r) })), [ax, az] = [d.x, d.z], [bx, bz] = d.bis, l = Math.hypot(bx - ax, bz - az), w = Math.atan2(bx - ax, bz - az), P = { x: 0, y: 0, z: 0 };
    const wo = (q) => { P.x = ax + (bx - ax) * q; P.z = az + (bz - az) * q; P.y = k.welt.hoeheBei(P.x, P.z, d.y) + r; return P; };
    return { x: ax, y: 0, z: az, d, rollen: L, step(dt) { if (d.wenn !== undefined && !k.wenn(d.wenn)) return; for (const o of L) { o.t = (o.t + dt * (d.tempo || 5) / l) % 1; wo(o.t); for (const g of k.figuren) if (g.dabei && !g.wartet && Math.hypot(g.body.x - P.x, g.body.z - P.z) < r + 0.35 && Math.abs(g.body.y + 0.5 - P.y) < r + 0.5) k.schaden(g, d.schaden || 10, P.x, P.z); } }, bild() { for (const o of L) { wo(o.t); const s = Math.min(1, o.t * 14, (1 - o.t) * 14); o.n.position.set(P.x, P.y - r * (1 - s), P.z); o.n.scale.setScalar(Math.max(0.01, s)); o.n.rotation.order = 'YXZ'; o.n.rotation.set(o.t * l / r, w, 0); } } };
  },

  // ---------- Klettern ----------
  // Ranke, Stange oder Kratzwand von "unten" bis "h". nur: 'katze'. An einer Wand: dreh = Richtung, in die sie zeigt.
  ranke(d, k) {
    const m = k.welt.maler, y = d.unten === undefined ? k.y(d) : d.unten, h = d.h, art = d.art || 'ranke', l = h - y, w = (d.dreh || 0) * PI / 180, b = d.b || 1.4, z0 = zufall(d.x * 13 + d.z), quer = Math.abs(Math.sin(w)) > 0.5;
    if (art === 'stange' || art === 'tomate') { m.rund(0.13, 0.15, l, art === 'tomate' ? '#5c9a3c' : HOLZ, [d.x, y + l / 2, d.z]); if (art === 'tomate') for (let i = 0; i < l / 1.1; i++) { const a = i * 2.2; m.teil(new THREE.SphereGeometry(0.4, 8, 5), '#6fb04a', { pos: [d.x + Math.sin(a) * 0.45, y + 0.5 + i * 1.1, d.z + Math.cos(a) * 0.45], rot: [0.2, a, 0], scale: [0.6, 0.12, 1.1] }); } else for (let i = 0; i < l; i++) m.ring(0.17, 0.035, HOLZ_DUNKEL, [d.x, y + 0.5 + i, d.z], [PI / 2, 0, 0]); const s = addCylinder(k.solids, d.x, d.z, 0.22, h, y - 0.2); s.kletter = d.nur || 'alle'; s.luftig = true; s.glatt = true; }
    else {
      m.ab(d.x, y, d.z, w);
      if (art === 'kratz') { m.rundkasten(b, l + 0.004, 0.24, 0.06, '#c9a06a', [0, l / 2 + 0.002, 0], undefined, 0.85); for (let i = 0; i < l * 2; i++) m.kasten(b - 0.1, 0.06, 0.317, '#b28650', [0, 0.25 + i * 0.5, 0]); for (let i = 0; i < l * 0.8; i++) for (const q of [-0.1, 0, 0.1]) m.kasten(0.03, 0.4, 0.334, '#7d5a34', [(z0() - 0.5) * 0.1 + q * 1.3, 0.8 + i * 1.2, 0], [0, 0, 0.2]); }
      else if (art === 'leiter') { for (const s of [-0.4, 0.4]) m.kasten(0.12, l, 0.14, HOLZ, [s, l / 2, 0]); for (let i = 0; i < l / 0.42; i++) m.kasten(0.8, 0.09, 0.126, HOLZ_HELL, [0, 0.253 + i * 0.42, 0]); }
      else { for (let i = 0; i < 4; i++) { let x = -b / 2 + 0.2 + i * (b - 0.4) / 3; for (let j = 0; j < l / 0.7; j++) { const nx = Math.max(-b / 2, Math.min(b / 2, x + (z0() - 0.5) * 0.4)); m.balken([x, j * 0.7, 0], [nx, Math.min(l, j * 0.7 + 0.72), 0.04], 0.1, '#5a8a3c', 0.1, true); x = nx; if (z0() < 0.75) m.teil(new THREE.SphereGeometry(0.2, 7, 5), z0() < 0.5 ? '#6fae4a' : '#82c25a', { pos: [x + (z0() - 0.5) * 0.3, j * 0.7 + 0.4, 0.08], rot: [0.5, 0, z0() * 3], scale: [1.1, 0.25, 0.8] }); } } }
      m.ab(); const s = addBox(k.solids, d.x, d.z, quer ? 0.3 : b, quer ? b : 0.3, h, y - 0.2); s.kletter = d.nur || 'alle'; s.luftig = true; s.glatt = true;
    }
    return { x: d.x, y, z: d.z, d };
  },

  // ---------- Figuren und Schilder ----------
  tafel(d, k) {
    const y = k.y(d), w = (d.dreh || 0) * PI / 180, m = k.welt.maler, f = d.falsch ? '#e88a3c' : '#d9ab6c'; m.ab(d.x, y, d.z, w);
    for (const s of [-0.5, 0.5]) m.rund(0.06, 0.08, 1.3, HOLZ_DUNKEL, [s, 0.6, -0.06]); m.rundkasten(1.5, 0.9, 0.12, 0.05, f, [0, 1.2, 0]); m.rundkasten(1.6, 0.14, 0.18, 0.04, HOLZ, [0, 1.68, 0]);
    if (d.falsch) { for (const s of [-1, 1]) m.teil(new THREE.ConeGeometry(0.12, 0.24, 4), '#fff1dc', { pos: [s * 0.17, 1.42, 0.07], scale: [1, 1, 0.3], rot: [0, PI / 4, 0] }); m.kugel(0.22, '#fff1dc', [0, 1.2, 0.06], [1.1, 0.8, 0.2]); m.kugel(0.05, '#3b2416', [0, 1.13, 0.12]); }
    else { m.kugel(0.2, '#8a5a34', [0, 1.22, 0.05], [1.1, 0.9, 0.25]); m.kugel(0.07, '#f4a7a0', [0, 1.18, 0.11], [1, 0.8, 0.6]); for (const s of [-1, 1]) m.ring(0.07, 0.018, '#5a3a22', [s * 0.09, 1.29, 0.1]); }
    m.ab(); const s = addBox(k.solids, d.x, d.z, Math.abs(Math.cos(w)) * 1.3 + 0.3, Math.abs(Math.sin(w)) * 1.3 + 0.3, y + 1.8, y - 0.2); s.luftig = s.glatt = s.keinBoden = true; // Schilder sind keine Stufen
    const p = { x: d.x, y, z: d.z }; return { x: d.x, y, z: d.z, d, tafel: true, step() { for (const a of k.aktive) if (drin(a.spieler.body, d.x, d.z, 2.3, y - 1, y + 2) && a.spieler.modus !== 'szene') { k.sage(p, 2.1, d.falsch ? 'Tafel (übermalt)' : 'Tafel', k.text(d.text), 0.25); break; } } };
  },
  // Portal in eine andere Welt oder zum Boss. eier: so viele Eier dieser Welt (oder gesamt: true) öffnen es.
  portal(d, k) {
    const y = k.y(d) + (d.hoch || 0), st = k.stapel, r = d.r || 1.2, w = (d.dreh || 0) * PI / 180, unsichtbar = d.form === 'tuer';
    const art = d.einseitig ? 'portalwirbelvorn' : 'portalwirbel'; // einseitig: von hinten unsichtbar (steht hinter dem Start vor der Kamera)
    st.form(art, () => male((m) => { m.teil(new THREE.CircleGeometry(1, 28), '#fff3b0', { pos: [0, 0, 0] }); for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) { const a = i * 2.1 + j * 0.42, q = 0.15 + j * 0.12; m.teil(new THREE.CircleGeometry(0.13 - j * 0.008, 10), j % 2 ? '#ffcf3a' : '#ff9ad0', { pos: [Math.sin(a) * q, Math.cos(a) * q, 0.01 + j * 0.003] }); } }), kunst ? kunst.portal(d.einseitig) : new THREE.MeshBasicMaterial({ vertexColors: true, side: d.einseitig ? THREE.FrontSide : THREE.DoubleSide }));
    const n = st.neu(art); n.position.set(d.x, y + (d.liegt ? 0.08 : 1.3), d.z); n.rotation.order = 'YXZ'; n.rotation.y = w; if (d.liegt) n.rotation.x = -PI / 2; const schein = d.bild ? bildschein(d.bild, k) : null, bw = d.bild ? (d.bild.dreh || 0) * PI / 180 : 0;
    const vorbei = (s) => d.bild && -(Math.sin(s.blick) * Math.sin(bw) + Math.cos(s.blick) * Math.cos(bw)) < 0.5; // Ein Bild nimmt nur mit, wer darauf zuläuft, nicht wer an der Wand entlanggeht
    let an = false, sperre = 1.2, gesagt = 0;
    return {
      x: d.x, y, z: d.z, d, portal: true, get offen() { return an; },
      step(dt) {
        sperre -= dt; gesagt -= dt; an = k.portalOffen(d); if (sperre > 0 || k.inSzene() || (d.still && !an)) return; // still: sagt nichts, solange es zu ist
        for (const a of k.aktive) { const b = a.spieler.body; if (a.spieler.getragenVon || Math.hypot(b.x - d.x, b.z - d.z) > r || b.y < y - 1.2 || b.y > y + 2.6) continue; if (an) { if (vorbei(a.spieler)) continue; const fern = k.aktive.find((o) => o !== a && Math.hypot(o.spieler.body.x - d.x, o.spieler.body.z - d.z) > 6); if (fern) { if (gesagt <= 0) { gesagt = 4; k.sage({ x: d.x, y, z: d.z }, 2.6, d.name || '', 'Nur zusammen! ' + fern.spieler.name + ' fehlt noch. (Winken gedrückt halten bringt euch zusammen.)', 3.4); k.klang('schalteraus', d.x, d.z); } continue; } sperre = 5; k.reise(d.ziel, d); return; } if (gesagt <= 0) { gesagt = 4; k.sage({ x: d.x, y, z: d.z }, 2.6, d.name || '', k.portalText(d), 3); k.klang('schalteraus', d.x, d.z); } }
      },
      bild(zeit) { if (schein) { schein.visible = an; const q = 1 + Math.sin(zeit * 1.9 + d.z) * 0.02; schein.scale.set(schein.b * q, schein.h * q, 1); if (an && Math.random() < 0.06) k.partikel.puff('glitzer', d.bild.x + Math.sin(schein.rotation.y) * 0.3, schein.position.y + (Math.random() - 0.5) * d.bild.h, d.bild.z + (Math.random() - 0.5) * d.bild.b, { zahl: 1, faktor: 1.6 }); }
        n.visible = an && !unsichtbar; n.rotation.z = zeit * 1.4; const s = r * (0.9 + Math.sin(zeit * 2.4) * 0.05) * (d.breit || 1); n.scale.set(s, s, 1); if (an && Math.random() < 0.05) k.partikel.puff('glitzer', d.x, y + 1, d.z, { zahl: 1, faktor: 1.6 }); },
    };
  },
  // Freundeskorb: Hier übernimmt man Hund oder Katze ("wer"), beim zweiten Mal kommt die alte Figur zurück.
  korb(d, k) {
    const y = k.y(d), m = k.welt.maler; m.ab(d.x, y, d.z); m.rund(0.95, 0.75, 0.4, '#c99a5e', [0, 0.2, 0], undefined, 0.8); m.ring(0.95, 0.13, '#b3824a', [0, 0.4, 0], [PI / 2, 0, 0]); m.rund(0.82, 0.82, 0.1, d.wer === 'katze' ? '#f4a7b9' : '#e2574a', [0, 0.36, 0]); m.rund(0.05, 0.06, 1.7, HOLZ_DUNKEL, [0.95, 0.85, 0]); m.rundkasten(0.7, 0.44, 0.08, 0.04, '#fff4d8', [0.95, 1.6, 0.02]);
    if (d.wer === 'katze') { m.kugel(0.12, '#9aa5b1', [0.95, 1.58, 0.06], [1, 0.8, 0.3]); for (const s of [-1, 1]) m.kegel(0.05, 0.1, '#9aa5b1', [0.95 + s * 0.08, 1.7, 0.06]); } else { m.kugel(0.06, '#b5733f', [0.86, 1.55, 0.07]); m.kasten(0.18, 0.05, 0.03, '#b5733f', [0.95, 1.6, 0.07]); m.kugel(0.06, '#b5733f', [1.04, 1.65, 0.07]); } m.ab(); addCylinder(k.solids, d.x, d.z, 0.8, y + 0.42, y - 0.2).luftig = true;
    return { x: d.x, y, z: d.z, d, nutzbar(g) { return (d.wenn === undefined || k.wenn(d.wenn)) && drin(g.body, d.x, d.z, 1.7, y - 0.8, y + 1.5) && !g.traegt && !g.getragenVon ? k.korbText(g, d.wer) : null; }, nutze(g) { k.tausche(g, d.wer, d); } };
  },
  // Unsichtbarer Kreis: Wer hineinläuft, setzt ein Signal ("setzt") und startet einmal eine Szene ("szene"). freund: Danach ist dieser Freund frei
  zone(d, k) {
    const y = d.y === undefined ? null : d.y; let fertig = false;
    return { x: d.x, y: 0, z: d.z, d, step() { if (fertig || (d.wenn !== undefined && !k.wenn(d.wenn)) || k.inSzene()) return; for (const a of k.aktive) { const b = a.spieler.body; if (Math.hypot(b.x - d.x, b.z - d.z) > (d.r || 3) || (y !== null && Math.abs(b.y - y) > 3) || (d.boden && !b.grounded)) continue; fertig = true; if (d.setzt) k.setze(d.setzt, true); const frei = () => { if (d.freund) k.befreit(d.freund, a.spieler, null, true); }; if (d.szene && !k.app.ohneSzenen) k.app.szene(d.szene, frei); else frei(); return; } }, fertig() { fertig = !!(d.setzt && k.ist(d.setzt)); } };
  },
  // Kaputte Brücke, Blume usw.: ein Block, der erst erscheint, wenn das Signal gilt (wächst aus dem Boden)
  waechst(d, k) {
    const h = k.y(d, 'h'), n = k.stapel.neu(blockForm(k, d)), s = festerKoerper(k, d, d.x, d.z, h), tief = d.tief || 4; let q = 0, gezeigt = false; s.off = true; const klang = (da) => k.klang('erscheint', da ? undefined : d.x, d.z);
    const wachse = (dt, soll) => { const a = q; q = Math.max(0, Math.min(1, q + (soll ? dt / 1.1 : -dt / 0.6))); s.off = q <= 0.02; if (a !== q || s.dy) { const e = 1 - Math.pow(1 - q, 3); versetze(s, d.x, d.z, h - (1 - e) * tief); } };
    return { x: d.x, y: h, z: d.z, d, solid: s, step(dt) { const soll = k.wenn(d.wenn); if (soll && q === 0) { if (gezeigt) klang(); else { gezeigt = true; k.zeigeOrt(d.x, h, d.z, d.blick, klang, (t) => wachse(t, true)); if (k.app.blickt()) return; } } wachse(dt, soll); }, bild() { const e = 1 - Math.pow(1 - q, 3); n.visible = q > 0; n.position.set(d.x, h - (1 - e) * tief, d.z); }, fertig() { if (k.wenn(d.wenn)) { q = 1; s.off = false; versetze(s, d.x, d.z, h); s.dy = 0; } } };
  },
};

// Gegner, aus der TV-Version übernommen (src/game/gegner.js, Stand 13.12.2026):
// das Blechhuhn (läuft hin und her wie ein Gumba) und der Blechhecht (schwimmt im Teich hin und her).
// Von oben draufspringen: Es kippt um, der Aufziehschlüssel fliegt weg, die Figur federt hoch.
// Von der Seite berührt: Die Figur wird zurückgeschubst, blinkt kurz und verliert Herzen.
// Der Blechhecht erwischt nur, wer schwimmt. Wer abtaucht, kommt unter ihm durch.
import { groundHeightAt } from '../engine/collision.js';
import { baueBlechhuhn, baueBlechhecht } from './dinge.js';

const RADIUS = 0.42, HOEHE = 0.95, TEMPO = 1.3;
const ABPRALL = 9;          // so stark federt die Figur nach dem Draufspringen hoch (m/s)
const ABPRALL_HOCH = 10.5;  // ... und so stark, wenn sie dabei die Sprungtaste hält
const SCHUBS = 7, SCHUTZ = 1.0;
const zahl = (v, ersatz) => (typeof v === 'number' && isFinite(v) ? v : ersatz);

// onBesiegt(gegner, spieler): von oben besiegt. onTreffer(spieler, gegner): von der Seite erwischt.
export function createGegner({ scene, welt, level, onBesiegt, onTreffer }) {
  const liste = [];
  const wasserY = welt.gelaende.wasserY;
  for (const g of (level && level.gegner) || []) {
    if (g.art !== 'blechhuhn' && g.art !== 'blechhecht') { console.warn('Unbekannte Gegner-Art im Level:', g.art); continue; }
    const fisch = g.art === 'blechhecht';
    const ax = zahl(g.x, 0), az = zahl(g.z, 0), bis = g.bis || {};
    const bx = zahl(bis.x, ax), bz = zahl(bis.z, az);
    const modell = fisch ? baueBlechhecht() : baueBlechhuhn();
    scene.add(modell.wurzel, modell.schluessel);
    liste.push({
      art: g.art, ax, az, bx, bz, fisch, modell,
      weg: Math.hypot(bx - ax, bz - az),
      tempo: zahl(g.tempo, TEMPO),
      basis: fisch ? zahl(g.y, wasserY) - 0.2 : groundHeightAt(welt.solids, ax, az),
      radius: fisch ? 0.38 : RADIUS, laenge: fisch ? 0.7 : 0, groesse: fisch ? 0.75 : HOEHE,
      schluesselY: fisch ? 0.82 : 0.55, schluesselHinten: fisch ? 0.15 : 0.34,
      x: ax, y: 0, z: az, t: 0, richtung: 1, blick: 0, phase: 0, px: ax, py: 0, pz: az, pPhase: 0,
      platt: false, plattZeit: 0, sx: 0, sy: 0, sz: 0, svy: 0,
    });
  }

  function hoehe(h) {
    return h.fisch ? h.basis : groundHeightAt(welt.solids, h.x, h.z, h.basis + 0.6);
  }

  const gegner = {
    liste,
    besiegt: 0,

    zuruecksetzen() {
      gegner.besiegt = 0;
      for (const h of liste) {
        h.t = 0; h.richtung = 1; h.platt = false; h.plattZeit = 0; h.phase = 0;
        h.x = h.ax; h.z = h.az; h.y = hoehe(h);
        h.px = h.x; h.py = h.y; h.pz = h.z; h.pPhase = 0;
        h.blick = Math.atan2(h.bx - h.ax, h.bz - h.az);
        h.modell.wurzel.visible = true;
        h.modell.wurzel.rotation.y = h.blick;
        h.modell.schluessel.visible = true;
        h.modell.pose.rotation.set(0, 0, 0);
        h.modell.pose.position.set(0, 0, 0);
      }
    },
    zeige(an) { for (const h of liste) { h.modell.wurzel.visible = an; h.modell.schluessel.visible = an && !(h.platt && h.plattZeit > 1.2); } },

    // Ein Logikschritt. aktive: [{ spieler, eingabe }]
    step(dt, aktive) {
      for (const h of liste) {
        h.px = h.x; h.py = h.y; h.pz = h.z; h.pPhase = h.phase;
        if (h.platt) { h.plattZeit += dt; continue; }
        if (h.weg > 0.01) {
          h.t += (h.richtung * h.tempo * dt) / h.weg;
          if (h.t >= 1) { h.t = 1; h.richtung = -1; }
          if (h.t <= 0) { h.t = 0; h.richtung = 1; }
          h.x = h.ax + (h.bx - h.ax) * h.t;
          h.z = h.az + (h.bz - h.az) * h.t;
          h.blick = Math.atan2((h.bx - h.ax) * h.richtung, (h.bz - h.az) * h.richtung);
          h.phase += dt * (h.fisch ? 6 : 9);
        }
        h.y = hoehe(h);

        for (const a of aktive) {
          const s = a.spieler, b = s.body;
          if (s.taucht) continue; // abgetaucht: drunter durch
          // Abstand zur Mittellinie des Gegners (beim Huhn ein Punkt, beim Hecht eine Strecke)
          const rx = Math.sin(h.blick), rz = Math.cos(h.blick);
          let dx = b.x - h.x, dz = b.z - h.z;
          const t = Math.max(-h.laenge, Math.min(h.laenge, dx * rx + dz * rz));
          dx -= rx * t; dz -= rz * t;
          const d = Math.hypot(dx, dz);
          if (d > h.radius + b.r || b.y > h.y + h.groesse || b.y + b.h < h.y) continue;
          if (b.vy < 0 && b.y > h.y + h.groesse * 0.45) {
            h.platt = true; h.plattZeit = 0;
            h.sx = h.x; h.sy = h.y + h.schluesselY; h.sz = h.z; h.svy = 6;
            gegner.besiegt++;
            b.vy = a.eingabe && a.eingabe.jump ? ABPRALL_HOCH : ABPRALL;
            b.grounded = false;
            s.imSprung = false; s.schwimmt = false;
            s.stauchung = 0.3;
            s.ereignisse.push('stampfen');
            if (onBesiegt) onBesiegt(h, s);
            break;
          }
          if ((s.huhnSchutz || 0) > 0) continue;
          const nx = d > 0.001 ? dx / d : -rx, nz = d > 0.001 ? dz / d : -rz;
          b.vx = nx * SCHUBS; b.vz = nz * SCHUBS; b.vy = 5; b.grounded = false;
          s.blinken = SCHUTZ; s.huhnSchutz = SCHUTZ;
          s.ereignisse.push('autsch');
          h.richtung = -h.richtung; // dreht erschrocken um
          if (onTreffer) onTreffer(s, h);
        }
      }
      for (const a of aktive) if (a.spieler.huhnSchutz > 0) a.spieler.huhnSchutz -= dt;
    },

    render(alpha, dt, zeit) {
      for (const h of liste) {
        const m = h.modell, w = m.wurzel, k = m.schluessel;
        const x = h.px + (h.x - h.px) * alpha, y = h.py + (h.y - h.py) * alpha, z = h.pz + (h.z - h.pz) * alpha;
        const phase = h.pPhase + (h.phase - h.pPhase) * alpha;
        w.position.set(x, y, z);
        let diff = h.blick - w.rotation.y;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        w.rotation.y += diff * Math.min(1, dt * 10);
        if (!h.platt) {
          if (h.fisch) {
            m.pose.rotation.set(0, Math.sin(phase) * 0.15, 0);
            m.pose.position.y = Math.sin(zeit * 2.3 + h.ax) * 0.04;
          } else {
            m.pose.rotation.set(0, 0, Math.sin(phase) * 0.12);
            m.pose.position.y = Math.abs(Math.sin(phase)) * 0.05;
          }
          k.position.set(x - Math.sin(w.rotation.y) * h.schluesselHinten, y + h.schluesselY, z - Math.cos(w.rotation.y) * h.schluesselHinten);
          k.rotation.set(0, w.rotation.y, 0);
          k.rotateZ(zeit * 6);
        } else {
          const t = Math.min(1, h.plattZeit / 0.25);
          if (h.fisch) {
            m.pose.rotation.set(0, 0, t * Math.PI); // dreht sich auf den Rücken und treibt
            m.pose.position.y = 0.55 * t + Math.sin(zeit * 2) * 0.03;
          } else {
            m.pose.rotation.set(-t * Math.PI / 2, 0, 0);
            m.pose.position.y = t * 0.3;
          }
          if (k.visible) {
            h.svy -= 20 * dt;
            h.sy += h.svy * dt;
            h.sx -= Math.sin(h.blick) * 1.5 * dt;
            h.sz -= Math.cos(h.blick) * 1.5 * dt;
            k.position.set(h.sx, h.sy, h.sz);
            k.rotation.x += dt * 14; k.rotation.y += dt * 9;
            if (h.plattZeit > 1.2) k.visible = false;
          }
        }
      }
    },
  };

  gegner.zuruecksetzen();
  return gegner;
}

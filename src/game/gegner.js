// Gegner: das Blechhuhn (läuft hin und her wie ein Gumba) und der Blechhecht (schwimmt im Teich hin und her).
// Der Blechhecht erwischt nur, wer schwimmt; wer abtaucht, kommt unter ihm durch.
// Von oben draufspringen: Es kippt um, der Aufziehschlüssel fliegt weg, die Figur federt hoch.
// Von der Seite berührt: Die Figur wird zurückgeschubst und blinkt kurz, sonst passiert nichts.
// Positionen und Laufwege kommen aus content/level1.json ("gegner"), siehe docs/datenformat.md.
import * as THREE from 'three';
import { merge, toene } from '../engine/geo.js';
import { teil as part, kugel } from './bauten.js';
import { groundHeightAt } from '../engine/collision.js';
import { baueSchatten, figurenMaterial } from './figuren.js';
import { zahl } from './welt.js';
import { wasserZone } from './schwimmen.js';

const RADIUS = 0.42;        // Körper des Huhns (für Berührungen)
const HOEHE = 0.95;         // bis zum Kamm
const TEMPO = 1.3;          // m/s
const ABPRALL = 9;          // so stark federt die Figur nach dem Draufspringen hoch (m/s)
const ABPRALL_HOCH = 12;    // ... und so stark, wenn sie dabei die Sprungtaste hält
const SCHUBS = 7;           // so stark wird die Figur von der Seite weggeschubst (m/s)
const SCHUTZ = 1.0;         // Sekunden, in denen die Figur nach einem Schubs nicht nochmal geschubst wird

const BLECH = '#c9cdd2', KAMM = '#d64541', SCHNABEL = '#f2a541', AUGE = '#2b2b2b', GOLD = '#e2b33c';
const ico = kugel;

// Vorne ist +z, Ursprung bei den Füßen. Auch der Kikeriki-Kaiser (boss.js) ist daraus gebaut.
export function baueBlechhuhn() {
  const wurzel = new THREE.Group();
  const pose = new THREE.Group();
  wurzel.add(pose);
  const koerper = new THREE.Mesh(merge([
    part(ico(0.3), BLECH, { pos: [0, 0.45, -0.02], scale: [1, 0.95, 1.15] }),
    part(ico(0.2), BLECH, { pos: [0, 0.78, 0.14] }),
    part(new THREE.CylinderGeometry(0.31, 0.31, 0.05, 10), toene(BLECH, 0.8), { pos: [0, 0.45, -0.02], scale: [1, 1, 1.15] }), // Blechnaht
    part(new THREE.BoxGeometry(0.06, 0.16, 0.22), KAMM, { pos: [0, 0.99, 0.12] }),
    part(ico(0.07, 0), KAMM, { pos: [0, 0.6, 0.33], scale: [0.7, 1.2, 0.6] }), // Kehllappen
    part(new THREE.ConeGeometry(0.07, 0.16, 4), SCHNABEL, { pos: [0, 0.76, 0.38], rot: [Math.PI / 2, 0, 0] }),
    part(ico(0.04, 0), AUGE, { pos: [0.1, 0.84, 0.29] }),
    part(ico(0.04, 0), AUGE, { pos: [-0.1, 0.84, 0.29] }),
    part(new THREE.ConeGeometry(0.16, 0.26, 4), toene(BLECH, 0.9), { pos: [0, 0.6, -0.38], rot: [-0.8, 0, 0] }), // Schwanz
    part(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 4), SCHNABEL, { pos: [0.11, 0.09, 0] }),
    part(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 4), SCHNABEL, { pos: [-0.11, 0.09, 0] }),
    part(new THREE.BoxGeometry(0.12, 0.04, 0.18), SCHNABEL, { pos: [0.11, 0.02, 0.04] }),
    part(new THREE.BoxGeometry(0.12, 0.04, 0.18), SCHNABEL, { pos: [-0.11, 0.02, 0.04] }),
  ]), figurenMaterial);
  pose.add(koerper);
  // Aufziehschlüssel am Rücken: eigenes Teil, damit er sich drehen und wegfliegen kann
  const schluessel = new THREE.Mesh(merge([
    part(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 5), GOLD, { pos: [0, 0, -0.11], rot: [Math.PI / 2, 0, 0] }),
    part(new THREE.TorusGeometry(0.09, 0.03, 4, 8), GOLD, { pos: [0.1, 0, -0.24], rot: [0, Math.PI / 2, 0] }),
    part(new THREE.TorusGeometry(0.09, 0.03, 4, 8), GOLD, { pos: [-0.1, 0, -0.24], rot: [0, Math.PI / 2, 0] }),
  ]), figurenMaterial);
  return { wurzel, pose, schluessel };
}

// Der Blechhecht: langer Blechfisch mit Zähnen, Ursprung an der Wasserlinie, vorne ist +z.
const HECHT = '#c5d0cc', HECHT_RUECKEN = '#5f8a6e', HECHT_BAUCH = '#f1f4f2', FLOSSE = '#e0703a';
export function baueBlechhecht() {
  const wurzel = new THREE.Group();
  const pose = new THREE.Group();
  wurzel.add(pose);
  const koerper = new THREE.Mesh(merge([
    part(ico(0.25), HECHT, { pos: [0, 0.3, 0], scale: [0.75, 0.8, 2.4] }),
    part(ico(0.2), HECHT_RUECKEN, { pos: [0, 0.4, -0.05], scale: [0.6, 0.5, 2.5] }),
    part(ico(0.2), HECHT_BAUCH, { pos: [0, 0.22, 0.05], scale: [0.7, 0.5, 2.2] }),
    part(new THREE.ConeGeometry(0.14, 0.4, 6), HECHT, { pos: [0, 0.3, 0.72], rot: [Math.PI / 2, 0, 0] }), // Maul oben
    part(new THREE.ConeGeometry(0.1, 0.34, 5), toene(HECHT, 0.8), { pos: [0, 0.2, 0.7], rot: [Math.PI / 2 + 0.3, 0, 0] }), // Unterkiefer
    part(new THREE.ConeGeometry(0.025, 0.07, 3), '#ffffff', { pos: [0.06, 0.22, 0.7], rot: [Math.PI, 0, 0] }), // Zähne
    part(new THREE.ConeGeometry(0.025, 0.07, 3), '#ffffff', { pos: [-0.06, 0.22, 0.7], rot: [Math.PI, 0, 0] }),
    part(new THREE.ConeGeometry(0.02, 0.06, 3), '#ffffff', { pos: [0.035, 0.23, 0.8], rot: [Math.PI, 0, 0] }),
    part(new THREE.ConeGeometry(0.02, 0.06, 3), '#ffffff', { pos: [-0.035, 0.23, 0.8], rot: [Math.PI, 0, 0] }),
    part(ico(0.07, 0), '#f2d23c', { pos: [0.13, 0.39, 0.42] }), // Augen gelb mit Pupille
    part(ico(0.07, 0), '#f2d23c', { pos: [-0.13, 0.39, 0.42] }),
    part(ico(0.035, 0), AUGE, { pos: [0.175, 0.4, 0.46] }),
    part(ico(0.035, 0), AUGE, { pos: [-0.175, 0.4, 0.46] }),
    part(new THREE.BoxGeometry(0.03, 0.03, 0.14), AUGE, { pos: [0.13, 0.47, 0.43], rot: [0, 0, -0.5] }), // böse Brauen
    part(new THREE.BoxGeometry(0.03, 0.03, 0.14), AUGE, { pos: [-0.13, 0.47, 0.43], rot: [0, 0, 0.5] }),
    part(new THREE.ConeGeometry(0.13, 0.26, 4), FLOSSE, { pos: [0, 0.56, -0.3], rot: [-0.6, 0, 0] }), // Rückenflosse
    part(new THREE.ConeGeometry(0.15, 0.34, 4), FLOSSE, { pos: [0, 0.42, -0.74], rot: [2.21, 0, 0] }), // Schwanz oben
    part(new THREE.ConeGeometry(0.15, 0.34, 4), FLOSSE, { pos: [0, 0.18, -0.74], rot: [0.93, 0, 0] }), // Schwanz unten
    part(new THREE.ConeGeometry(0.07, 0.18, 4), FLOSSE, { pos: [0.19, 0.22, 0.2], rot: [0, 0, -1.9] }), // Seitenflossen
    part(new THREE.ConeGeometry(0.07, 0.18, 4), FLOSSE, { pos: [-0.19, 0.22, 0.2], rot: [0, 0, 1.9] }),
  ]), figurenMaterial);
  pose.add(koerper);
  wurzel.scale.setScalar(1.3);
  const schluessel = new THREE.Mesh(merge([
    part(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 5), GOLD, { pos: [0, 0, -0.11], rot: [Math.PI / 2, 0, 0] }),
    part(new THREE.TorusGeometry(0.09, 0.03, 4, 8), GOLD, { pos: [0.1, 0, -0.24], rot: [0, Math.PI / 2, 0] }),
    part(new THREE.TorusGeometry(0.09, 0.03, 4, 8), GOLD, { pos: [-0.1, 0, -0.24], rot: [0, Math.PI / 2, 0] }),
  ]), figurenMaterial);
  return { wurzel, pose, schluessel };
}

// onBesiegt(huhn, spieler): von oben besiegt. onTreffer(spieler, huhn): von der Seite erwischt (Herzen weg).
export function createGegner({ scene, welt, level, onBesiegt, onTreffer }) {
  const liste = [];
  const wz = wasserZone(level);
  const wasserY = wz ? wz.y : -0.5;
  for (const g of (level && level.gegner) || []) {
    if (g.art !== 'blechhuhn' && g.art !== 'blechhecht') { console.warn('Unbekannte Gegner-Art in level1.json:', g.art); continue; }
    const fisch = g.art === 'blechhecht';
    const ax = zahl(g.x, 0), az = zahl(g.z, 0);
    const bis = g.bis || {};
    const bx = zahl(bis.x, ax), bz = zahl(bis.z, az);
    const boden = groundHeightAt(welt.solids, ax, az);
    const modell = fisch ? baueBlechhecht() : baueBlechhuhn();
    const schatten = baueSchatten();
    schatten.scale.setScalar(0.8);
    scene.add(modell.wurzel, modell.schluessel, schatten);
    liste.push({
      ax, az, bx, bz,
      weg: Math.hypot(bx - ax, bz - az),
      tempo: zahl(g.tempo, TEMPO),
      basis: fisch ? zahl(g.y, wasserY) - 0.2 : (boden === -Infinity ? 0 : boden),
      fisch,
      radius: fisch ? 0.38 : RADIUS,   // der Hecht ist lang: Berührung entlang seiner Länge
      laenge: fisch ? 0.7 : 0,
      groesse: fisch ? 0.75 : HOEHE,
      schluesselY: fisch ? 0.82 : 0.55,
      schluesselHinten: fisch ? 0.15 : 0.32,
      modell, schatten,
      x: ax, y: 0, z: az, t: 0, richtung: 1, blick: 0, phase: 0,
      px: ax, py: 0, pz: az, pPhase: 0, // Stand vor dem letzten Logikschritt, zum Einpassen beim Zeichnen
      platt: false, plattZeit: 0, sx: 0, sy: 0, sz: 0, svy: 0,
    });
  }

  const gegner = {
    liste,
    besiegt: 0,

    zuruecksetzen() {
      gegner.besiegt = 0;
      for (const h of liste) {
        h.t = 0; h.richtung = 1; h.platt = false; h.plattZeit = 0; h.phase = 0;
        h.x = h.ax; h.z = h.az;
        h.y = hoehe(h);
        h.px = h.x; h.py = h.y; h.pz = h.z; h.pPhase = 0;
        h.blick = Math.atan2(h.bx - h.ax, h.bz - h.az);
        h.modell.wurzel.visible = true;
        h.modell.schluessel.visible = true;
        h.modell.pose.rotation.set(0, 0, 0);
        h.modell.pose.position.set(0, 0, 0);
        h.schatten.visible = !h.fisch;
      }
    },

    // Ein Logikschritt. aktive: [{ spieler }]
    step(dt, aktive) {
      for (const h of liste) {
        h.px = h.x; h.py = h.y; h.pz = h.z; h.pPhase = h.phase;
        if (h.platt) { h.plattZeit += dt; continue; }
        // hin und her laufen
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
          const ax = Math.sin(h.blick), az = Math.cos(h.blick);
          let dx = b.x - h.x, dz = b.z - h.z;
          const t = Math.max(-h.laenge, Math.min(h.laenge, dx * ax + dz * az));
          dx -= ax * t; dz -= az * t;
          const d = Math.hypot(dx, dz);
          if (d > h.radius + b.r || b.y > h.y + h.groesse || b.y + b.h < h.y) continue;
          if (b.vy < 0 && b.y > h.y + h.groesse * 0.45) {
            // von oben: besiegt
            h.platt = true;
            h.plattZeit = 0;
            h.sx = h.x; h.sy = h.y + h.schluesselY; h.sz = h.z; h.svy = 6;
            gegner.besiegt++;
            // Sprungtaste beim Draufspringen gehalten = höherer Abprall
            const hoch = !!(a.eingabe && a.eingabe.jump);
            b.vy = hoch ? ABPRALL_HOCH : ABPRALL;
            b.grounded = false;
            s.imSprung = false;
            s.haelt = hoch;
            s.stauchung = 0.3;
            s.ereignisse.push('stampfen');
            if (onBesiegt) onBesiegt(h, s);
            break;
          }
          if ((s.huhnSchutz || 0) > 0) continue;
          // von der Seite: zurückschubsen
          const nx = d > 0.001 ? dx / d : -Math.sin(h.blick), nz = d > 0.001 ? dz / d : -Math.cos(h.blick);
          b.vx = nx * SCHUBS;
          b.vz = nz * SCHUBS;
          b.vy = 5;
          b.grounded = false;
          s.blinken = SCHUTZ;
          s.huhnSchutz = SCHUTZ;
          s.ereignisse.push('autsch');
          h.richtung = -h.richtung; // das Huhn dreht erschrocken um
          if (onTreffer) onTreffer(s, h);
        }
      }
      for (const a of aktive) if (a.spieler.huhnSchutz > 0) a.spieler.huhnSchutz -= dt;
    },

    // Einmal pro Bild. alpha: wie weit das Bild zwischen dem letzten und dem nächsten Logikschritt liegt.
    // Huhn, Hecht und Schlüssel werden dazwischen eingepasst wie die Figuren, sonst ruckeln sie bei 120 Bildern.
    render(alpha, dt, zeit) {
      for (const h of liste) {
        const m = h.modell, w = m.wurzel;
        const x = h.px + (h.x - h.px) * alpha, y = h.py + (h.y - h.py) * alpha, z = h.pz + (h.z - h.pz) * alpha;
        const phase = h.pPhase + (h.phase - h.pPhase) * alpha;
        w.position.set(x, y, z);
        let diff = h.blick - w.rotation.y;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        w.rotation.y += diff * Math.min(1, dt * 10);
        const k = m.schluessel;
        if (!h.platt) {
          // watscheln und den Schlüssel drehen
          if (h.fisch) {
            // schwimmen: Schwanz schlägt, leichtes Auf und Ab
            m.pose.rotation.y = Math.sin(phase) * 0.15;
            m.pose.rotation.z = 0;
            m.pose.position.y = Math.sin(zeit * 2.3 + h.ax) * 0.04;
          } else {
            m.pose.rotation.z = Math.sin(phase) * 0.12;
            m.pose.position.y = Math.abs(Math.sin(phase)) * 0.05;
          }
          k.position.set(x, y + h.schluesselY, z);
          k.rotation.set(0, w.rotation.y, 0);
          k.rotateZ(zeit * 6);
          k.position.x -= Math.sin(w.rotation.y) * h.schluesselHinten;
          k.position.z -= Math.cos(w.rotation.y) * h.schluesselHinten;
          h.schatten.position.set(x, y + 0.03, z);
        } else {
          // umkippen, Schlüssel fliegt im Bogen weg und verschwindet
          const t = Math.min(1, h.plattZeit / 0.25);
          if (h.fisch) {
            // dreht sich auf den Rücken und treibt
            m.pose.rotation.set(0, 0, t * Math.PI);
            m.pose.position.y = 0.55 * t + Math.sin(zeit * 2) * 0.03;
          } else {
            m.pose.rotation.z = 0;
            m.pose.rotation.x = -t * Math.PI / 2;
            m.pose.position.y = t * 0.3;
          }
          if (k.visible) {
            h.svy -= 20 * dt;
            h.sy += h.svy * dt;
            h.sx += Math.sin(h.blick) * -1.5 * dt;
            h.sz += Math.cos(h.blick) * -1.5 * dt;
            k.position.set(h.sx, h.sy, h.sz);
            k.rotation.x += dt * 14;
            k.rotation.y += dt * 9;
            if (h.plattZeit > 1.2) k.visible = false;
          }
          h.schatten.visible = false;
        }
      }
    },
  };

  function hoehe(h) {
    if (h.fisch) return h.basis;
    const g = groundHeightAt(welt.solids, h.x, h.z, h.basis + 0.3);
    return g === -Infinity ? h.basis : g;
  }

  gegner.zuruecksetzen();
  return gegner;
}

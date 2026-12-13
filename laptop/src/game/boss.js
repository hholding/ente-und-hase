// Der Kikeriki-Kaiser, aus der TV-Version übernommen (src/game/boss.js, Stand 13.12.2026).
// Ablauf in Runden: krähen (Wellen am Boden, drüberspringen) -> zielen -> Pick-Sturm quer durch die Arena
// -> der Schnabel steckt fest -> jetzt auf ihn draufspringen. 3 Treffer, mit jedem Treffer wird er schneller.
// Daten kommen aus dem Level unter "boss" (content/boss1.json).
import * as THREE from 'three';
import { groundHeightAt } from '../engine/collision.js';
import { baueKaiser, baueEi } from './dinge.js';

const GROESSE = 3, RADIUS = 1.3, HOEHE = 2.9;
const WELLE_HOEHE = 0.45;     // so hoch ist die Kräh-Welle: wer höher ist, bleibt heil
const SCHUBS = 9, SCHUTZ = 1.2;
const zahl = (v, ersatz) => (typeof v === 'number' && isFinite(v) ? v : ersatz);

// Pro Phase (nach 0, 1, 2 Treffern): Anzahl Wellen, Wellentempo, Sturmtempo, wie lange der Schnabel steckt
const PHASEN = [
  { wellen: 1, wellenTempo: 6, sturm: 9, stecken: 3.0 },
  { wellen: 2, wellenTempo: 7, sturm: 11, stecken: 2.5 },
  { wellen: 3, wellenTempo: 8.5, sturm: 13, stecken: 2.0 },
];
const SPRUECHE = {
  intro: 'Kikeriki! Wer wagt es, meinen Hof zu betreten?',
  treffer1: 'Aua! Meine Krone!',
  treffer2: 'Jetzt werd ich richtig sauer! KIKERIKIII!',
  besiegt: 'Kikeri... kiii... Na gut. Hier ist euer Ei.',
};

// onTreffer(spieler, menge), onHerz(x, y, z), onSage(punkt, hoehe, name, text, sekunden), onSieg(spieler), onKlang(name)
export function createBoss({ scene, welt, level, balkenEl, onTreffer, onHerz, onSage, onSieg, onKlang }) {
  const daten = level && level.boss;
  if (!daten || daten.art !== 'kikeriki') return null;
  const name = daten.name || 'Kikeriki-Kaiser';
  const mitte = { x: zahl(daten.x, 0), z: zahl(daten.z, 0) };
  const arena = zahl(daten.radius, 13);
  const leben = 3;
  const basis = groundHeightAt(welt.solids, mitte.x, mitte.z);
  const klang = (n) => { if (onKlang) onKlang(n); };

  const modell = baueKaiser(GROESSE);
  scene.add(modell.wurzel);

  // Kräh-Wellen: ein flacher, leuchtender Ring, der nach außen rollt
  const wellenMat = new THREE.MeshBasicMaterial({ color: '#fff1a8', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
  const wellenGeo = new THREE.CylinderGeometry(1, 1, WELLE_HOEHE, 64, 1, true);
  wellenGeo.translate(0, WELLE_HOEHE / 2, 0);
  const wellen = [0, 1, 2].map(() => {
    const mesh = new THREE.Mesh(wellenGeo, wellenMat);
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, r: 0, tempo: 0, an: false, x: 0, z: 0 };
  });

  const ei = baueEi(0.35);
  ei.visible = false;
  scene.add(ei);

  balkenEl.innerHTML = '<b></b><span class="bossleben"></span>';
  balkenEl.querySelector('b').textContent = name;
  const segmente = [];
  for (let i = 0; i < leben; i++) {
    const s = document.createElement('i');
    balkenEl.querySelector('.bossleben').appendChild(s);
    segmente.push(s);
  }

  const punkt = new THREE.Vector3();

  const b = {
    name, punkt,
    x: mitte.x, y: basis, z: mitte.z, blick: 0,
    zustand: 'warten', zeit: 0, hp: leben, phase: 0, sturmX: 0, sturmZ: 0,
    gespawnt: 0, hopVonX: 0, hopVonZ: 0, eiY: 0, fertig: false, gang: 0,
    get phasenwerte() { return PHASEN[Math.min(PHASEN.length - 1, b.phase)]; },

    zuruecksetzen() {
      b.x = mitte.x; b.z = mitte.z; b.y = basis; b.blick = 0;
      b.hp = leben; b.phase = 0; b.fertig = false;
      wechsle('intro');
      for (const w of wellen) { w.an = false; w.mesh.visible = false; }
      ei.visible = false;
      modell.wurzel.visible = true;
      modell.pose.rotation.set(0, 0, 0);
      modell.pose.position.set(0, 0, 0);
      modell.pose.scale.set(1, 1, 1);
      for (const s of segmente) s.className = '';
    },
    zeigeBalken(an) { balkenEl.hidden = !an; },

    step(dt, aktive) {
      b.zeit += dt;
      const p = b.phasenwerte;
      switch (b.zustand) {
        case 'intro':
          if (b.zeit > 2.8) wechsle('kraehen');
          schaueZu(naechster(aktive), dt);
          break;
        case 'kraehen': {
          schaueZu(naechster(aktive), dt);
          // 0,9 s recken (Warnung), dann Welle um Welle
          const faellig = b.zeit < 0.9 ? 0 : Math.min(p.wellen, 1 + Math.floor((b.zeit - 0.9) / 0.75));
          while (b.gespawnt < faellig) { starteWelle(p.wellenTempo); b.gespawnt++; }
          if (b.gespawnt >= p.wellen && b.zeit > 0.9 + (p.wellen - 1) * 0.75 + 0.9) wechsle('zielen');
          break;
        }
        case 'zielen': {
          const ziel = naechster(aktive);
          schaueZu(ziel, dt);
          if (b.zeit > 1.0) {
            const dx = ziel ? ziel.body.x - b.x : -b.x, dz = ziel ? ziel.body.z - b.z : -b.z;
            const d = Math.hypot(dx, dz) || 1;
            b.sturmX = dx / d; b.sturmZ = dz / d;
            b.blick = Math.atan2(b.sturmX, b.sturmZ);
            wechsle('sturm');
          }
          break;
        }
        case 'sturm': {
          b.x += b.sturmX * p.sturm * dt;
          b.z += b.sturmZ * p.sturm * dt;
          b.gang += dt * 16;
          const vorneX = b.x + b.sturmX * (RADIUS + 0.3), vorneZ = b.z + b.sturmZ * (RADIUS + 0.3);
          const hindernis = groundHeightAt(welt.solids, vorneX, vorneZ) > basis + 0.4;
          const rand = Math.hypot(b.x - mitte.x, b.z - mitte.z) > arena;
          if (hindernis || rand || b.zeit > 4) {
            wechsle('stecken');
            klang('rums');
            if (onHerz) onHerz(b.x - b.sturmX * 1.5, b.y + 2.2, b.z - b.sturmZ * 1.5); // aus der Krone fällt ein Herz
          }
          break;
        }
        case 'stecken':
          if (b.zeit > p.stecken) wechsle('aufrappeln');
          break;
        case 'aufrappeln':
          if (b.zeit > 0.6) wechsle('zurueck');
          break;
        case 'zurueck': {
          const dx = mitte.x - b.x, dz = mitte.z - b.z, d = Math.hypot(dx, dz);
          if (d < 0.3) { wechsle('kraehen'); break; }
          const schritt = Math.min(d, 5 * dt);
          b.x += (dx / d) * schritt; b.z += (dz / d) * schritt;
          b.blick = Math.atan2(dx, dz);
          b.gang += dt * 10;
          break;
        }
        case 'getroffen': {
          const t = Math.min(1, b.zeit / 1.4);
          b.x = b.hopVonX + (mitte.x - b.hopVonX) * t;
          b.z = b.hopVonZ + (mitte.z - b.hopVonZ) * t;
          if (t >= 1) wechsle('kraehen');
          break;
        }
        case 'besiegt':
          if (!ei.visible && !b.fertig && b.zeit > 1.2) { ei.visible = true; b.eiY = 0; klang('ei'); }
          if (ei.visible && !b.fertig) {
            for (const a of aktive) {
              const s = a.spieler.body;
              if (Math.hypot(s.x - mitte.x, s.z - mitte.z) < 1.3 && s.y < basis + 2.2) {
                b.fertig = true; // das Ei bleibt im Schlussbild leuchtend stehen
                if (onSieg) onSieg(a.spieler);
                break;
              }
            }
          }
          break;
      }
      b.y = groundHeightAt(welt.solids, b.x, b.z, basis + 0.3);
      if (b.y === -Infinity) b.y = basis;
      if (b.zustand !== 'besiegt') beruehrungen(aktive);
      wellenSchritt(dt, aktive);
    },

    render(dt, zeit) {
      const m = modell, w = m.wurzel, pose = m.pose;
      // Besiegt liegt er neben der Mitte, damit das Ei frei steht
      const seite = b.zustand === 'besiegt' ? Math.min(1, b.zeit / 0.5) * 2.6 : 0;
      w.position.set(b.x + Math.cos(b.blick) * seite, b.y, b.z - Math.sin(b.blick) * seite);
      let diff = b.blick - w.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      w.rotation.y += diff * Math.min(1, dt * 8);
      const t = b.zeit;
      let rx = 0, rz = 0, py = 0, sy = 1;
      switch (b.zustand) {
        case 'intro': rx = -0.25 * Math.min(1, t * 2); sy = 1 + 0.06 * Math.sin(t * 12); break;
        case 'kraehen':
          rx = -0.35 * Math.min(1, t / 0.9);
          rz = t < 0.9 ? Math.sin(t * 50) * 0.04 : 0;
          sy = 1 + 0.12 * Math.min(1, t / 0.9);
          break;
        case 'zielen': rx = 0.2; py = Math.abs(Math.sin(t * 18)) * 0.15; rz = Math.sin(t * 18) * 0.05; break;
        case 'sturm': rx = 0.45; rz = Math.sin(b.gang) * 0.15; py = Math.abs(Math.sin(b.gang)) * 0.25; break;
        case 'zurueck': rz = Math.sin(b.gang) * 0.12; py = Math.abs(Math.sin(b.gang)) * 0.12; break;
        case 'stecken': rx = 1.0 + Math.sin(t * 20) * 0.03; break; // Schnabel steckt im Boden
        case 'aufrappeln': rx = 1.0 * (1 - t / 0.6); break;
        case 'getroffen': {
          const k = Math.min(1, t / 1.4);
          py = Math.sin(k * Math.PI) * 2.5; sy = 1 - 0.25 * Math.max(0, 1 - t * 4);
          break;
        }
        case 'besiegt': rz = Math.min(1, t / 0.5) * (Math.PI / 2); py = Math.min(1, t / 0.5) * 0.3; break; // kippt um
      }
      pose.rotation.set(rx, 0, rz);
      pose.position.y = py * 0.5;
      pose.scale.set(1, sy, 1);
      w.visible = !(b.zustand === 'getroffen' && t < 0.8 && Math.floor(t * 12) % 2 === 1); // blinkt im Treffer-Moment
      m.schluessel.rotation.z = b.zustand === 'besiegt' ? 0 : zeit * (b.zustand === 'sturm' ? 14 : 5);
      punkt.set(b.x, b.y, b.z);
      for (const wl of wellen) {
        if (!wl.an) continue;
        wl.mesh.position.set(wl.x, basis + 0.02, wl.z);
        wl.mesh.scale.set(wl.r, 1, wl.r);
      }
      if (ei.visible) {
        b.eiY = Math.min(1.4, b.eiY + dt * 1.2);
        ei.position.set(mitte.x, basis + b.eiY + Math.sin(zeit * 3) * 0.1, mitte.z);
        ei.rotation.y = zeit * 2;
      }
    },
  };

  function wechsle(z) {
    b.zustand = z;
    b.zeit = 0;
    b.gespawnt = 0;
    if (z === 'intro' && onSage) onSage(punkt, HOEHE + 0.5, name, SPRUECHE.intro, 3);
    if (z === 'intro' || z === 'kraehen') klang('kikeriki');
  }

  function naechster(aktive) {
    let beste = null, ab = Infinity;
    for (const a of aktive) {
      const d = Math.hypot(a.spieler.body.x - b.x, a.spieler.body.z - b.z);
      if (d < ab) { ab = d; beste = a.spieler; }
    }
    return beste;
  }

  function schaueZu(spieler, dt) {
    if (!spieler) return;
    let diff = Math.atan2(spieler.body.x - b.x, spieler.body.z - b.z) - b.blick;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    b.blick += Math.max(-dt * 3, Math.min(dt * 3, diff));
  }

  function starteWelle(tempo) {
    const w = wellen.find((x) => !x.an);
    if (!w) return;
    w.an = true; w.r = RADIUS; w.tempo = tempo; w.x = b.x; w.z = b.z;
    w.mesh.visible = true;
    klang('welle');
  }

  function wellenSchritt(dt, aktive) {
    for (const w of wellen) {
      if (!w.an) continue;
      w.r += w.tempo * dt;
      if (w.r > arena + 10) { w.an = false; w.mesh.visible = false; continue; }
      for (const a of aktive) {
        const s = a.spieler, k = s.body;
        if ((s.huhnSchutz || 0) > 0) continue;
        const dx = k.x - w.x, dz = k.z - w.z, d = Math.hypot(dx, dz);
        if (Math.abs(d - w.r) > 0.4 || k.y > groundHeightAt(welt.solids, k.x, k.z, k.y + 0.3) + WELLE_HOEHE) continue;
        triff(s, d > 0.01 ? dx / d : 0, d > 0.01 ? dz / d : 1, 0.5);
      }
    }
  }

  // Schaden mit Schubs nach außen
  function triff(s, nx, nz, stark = 1) {
    const k = s.body;
    k.vx = nx * SCHUBS * stark; k.vz = nz * SCHUBS * stark; k.vy = 6; k.grounded = false;
    s.blinken = SCHUTZ; s.huhnSchutz = SCHUTZ;
    s.ereignisse.push('autsch');
    if (onTreffer) onTreffer(s, zahl(daten.schaden, 10));
  }

  function beruehrungen(aktive) {
    for (const a of aktive) {
      const s = a.spieler, k = s.body;
      // Beim Feststecken liegt der Kopf vorne am Boden: Trefferfläche etwas nach vorne versetzt
      const vorne = b.zustand === 'stecken' ? 1.0 : 0;
      const zx = b.x + Math.sin(b.blick) * vorne, zz = b.z + Math.cos(b.blick) * vorne;
      const dx = k.x - zx, dz = k.z - zz, d = Math.hypot(dx, dz);
      if (d > RADIUS + k.r + (vorne ? 0.4 : 0) || k.y > b.y + HOEHE || k.y + k.h < b.y) continue;
      const vonOben = k.vy < 0 && k.y > b.y + (b.zustand === 'stecken' ? 0.8 : HOEHE * 0.6);
      const nx = d > 0.01 ? dx / d : -Math.sin(b.blick), nz = d > 0.01 ? dz / d : -Math.cos(b.blick);
      if (vonOben) {
        k.vy = 12; k.grounded = false; s.imSprung = false; s.stauchung = 0.3;
        s.ereignisse.push('stampfen');
        if (b.zustand === 'stecken') treffer();
        continue; // sonst: Die Krone ist zu hart, man federt nur ab
      }
      if (b.zustand === 'stecken' || b.zustand === 'getroffen') {
        k.x = zx + nx * (RADIUS + k.r + 0.02); k.z = zz + nz * (RADIUS + k.r + 0.02); // nur sanft wegschieben
        continue;
      }
      if ((s.huhnSchutz || 0) > 0) continue;
      triff(s, nx, nz, b.zustand === 'sturm' ? 1.3 : 1);
    }
  }

  function treffer() {
    b.hp--;
    segmente[leben - 1 - b.hp].className = 'weg';
    klang('bosstreffer');
    if (onHerz) { onHerz(b.x + 1.5, b.y + 2, b.z); onHerz(b.x - 1.5, b.y + 2, b.z); }
    if (b.hp <= 0) {
      wechsle('besiegt');
      for (const w of wellen) { w.an = false; w.mesh.visible = false; }
      if (onSage) onSage(punkt, 2.4, name, SPRUECHE.besiegt, 4);
      return;
    }
    b.phase = leben - b.hp;
    b.hopVonX = b.x; b.hopVonZ = b.z;
    wechsle('getroffen');
    if (onSage) onSage(punkt, HOEHE + 0.5, name, b.hp === 2 ? SPRUECHE.treffer1 : SPRUECHE.treffer2, 2.5);
  }

  b.zuruecksetzen();
  return b;
}

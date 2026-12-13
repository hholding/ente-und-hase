// Herzen (Lebenspunkte) wie bei Luigi's Mansion 3, nur mit 50 statt 100.
// - Wer von einem Gegner erwischt wird oder ins Wasser fällt (wer nicht schwimmen kann), verliert Herzen.
// - Besiegte Gegner lassen ein Herz fallen, dazu liegen Herzen in der Welt. Einsammeln gibt Herzen zurück.
// - Bei 0 Herzen: kurz "Uff!", die Figur steht wieder am Start und hat alle Herzen. Befreite Freunde bleiben frei.
// - Wer ins Wasser fällt, platscht: eine kleine Krone aus Spritzern an der Wasserfläche.
// Werte und Orte stehen in content/level1.json unter "leben" und "herzen" (siehe docs/datenformat.md).
import * as THREE from 'three';
import { merge } from '../engine/geo.js';
import { groundHeightAt } from '../engine/collision.js';
import { glatt } from './bauten.js';
import { figurenMaterial } from './figuren.js';
import { zahl } from './welt.js';
import { wasserZone, imWasser } from './schwimmen.js';

const MAX_HERZEN_IN_WELT = 24;
const SAMMEL_ABSTAND = 1.0;

function baueHerzGeometrie() {
  const rot = '#e5484d';
  return merge([
    glatt(new THREE.SphereGeometry(0.17, 12, 10), rot, { pos: [-0.12, 0.08, 0] }),
    glatt(new THREE.SphereGeometry(0.17, 12, 10), rot, { pos: [0.12, 0.08, 0] }),
    glatt(new THREE.ConeGeometry(0.255, 0.36, 12), rot, { pos: [0, -0.16, 0], rot: [Math.PI, 0, 0] }),
    glatt(new THREE.SphereGeometry(0.05, 8, 6), '#ffd1d1', { pos: [-0.15, 0.16, 0.13] }),
  ]);
}

// Platscher: ein Ring mit acht Spritzern, der kurz aufsteigt, breiter wird und verblasst.
const PLATSCH_DAUER = 0.5;
function bauePlatschGeometrie() {
  const weiss = '#eef9ff';
  const teile = [glatt(new THREE.TorusGeometry(0.5, 0.05, 5, 14), weiss, { rot: [Math.PI / 2, 0, 0] })];
  for (let i = 0; i < 8; i++) {
    const w = (i / 8) * Math.PI * 2;
    teile.push(glatt(new THREE.ConeGeometry(0.07, 0.6, 5), weiss, {
      pos: [Math.sin(w) * 0.5, 0.3, Math.cos(w) * 0.5], rot: [Math.cos(w) * 0.5, 0, -Math.sin(w) * 0.5],
    }));
  }
  return merge(teile);
}

export function createLeben({ scene, welt, level, anzeigeEl }) {
  const r = (level && level.leben) || {};
  const regeln = {
    max: Math.max(1, Math.round(zahl(r.max, 50))),
    huhn: zahl(r.huhn, 10),
    hecht: zahl(r.hecht, 10),
    wasser: zahl(r.wasser, 5),
    herz: zahl(r.herz, 10),
  };

  // --- Herzen in der Welt: ein InstancedMesh für alle ---
  const herzMesh = new THREE.InstancedMesh(baueHerzGeometrie(), figurenMaterial, MAX_HERZEN_IN_WELT);
  herzMesh.name = 'herzen';
  herzMesh.frustumCulled = false;
  herzMesh.count = 0;
  scene.add(herzMesh);
  const feste = ((level && level.herzen) || []).map((h) => {
    const x = zahl(h.x, 0), z = zahl(h.z, 0);
    const boden = typeof h.y === 'number' ? h.y : groundHeightAt(welt.solids, x, z);
    return { x, z, y: (boden === -Infinity ? 0 : boden) + 0.7 };
  });
  const wasser = wasserZone(level); // Herzen im Teich schwimmen oben
  let herzen = []; // { x, y, z, vy, liegt, fest }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  const hoch = new THREE.Vector3(0, 1, 0);

  // --- Platscher: drei Stück reichen (zwei Figuren und ein Herz). Unsichtbar kosten sie keinen Draw Call. ---
  const platschGeo = bauePlatschGeometrie();
  const platscher = [0, 1, 2].map(() => {
    const mesh = new THREE.Mesh(platschGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
    mesh.name = 'platscher';
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, seit: -1, neu: false };
  });
  let naechsterPlatscher = 0;

  // --- Anzeige oben links: eine Zeile pro Figur ---
  let zeilen = [];
  function baueAnzeige(aktive) {
    anzeigeEl.innerHTML = '';
    zeilen = aktive.map((a) => {
      const zeile = document.createElement('div');
      zeile.className = 'herzzeile';
      zeile.innerHTML = '<span class="herz">♥</span><b></b><small></small>';
      zeile.querySelector('small').textContent = a.spieler.name;
      anzeigeEl.appendChild(zeile);
      return { spieler: a.spieler, el: zeile, zahl: zeile.querySelector('b'), zuletzt: -1 };
    });
    anzeigeEl.hidden = aktive.length === 0;
  }
  function auffrischen() {
    for (const z of zeilen) {
      const h = z.spieler.herzen;
      if (h === z.zuletzt) continue;
      if (h < z.zuletzt) { z.el.classList.remove('autsch'); void z.el.offsetWidth; z.el.classList.add('autsch'); }
      z.zuletzt = h;
      z.zahl.textContent = String(h);
      z.el.classList.toggle('wenig', h <= regeln.max * 0.3);
    }
  }

  const leben = {
    regeln,
    get liste() { return herzen; }, // für ?debug=1

    // Beim Spielstart: volle Herzen, feste Herzen wieder in die Welt
    zuruecksetzen(aktive) {
      for (const a of aktive) { a.spieler.herzen = regeln.max; a.spieler.ohnmacht = 0; }
      herzen = feste.map((f) => ({ x: f.x, y: f.y, z: f.z, vy: 0, liegt: true, fest: true, warte: 0 }));
      baueAnzeige(aktive);
      auffrischen();
    },

    verstecke() { anzeigeEl.hidden = true; zeilen = []; },

    // Schaden. Gibt true zurück, wenn die Figur dadurch ohnmächtig wurde.
    schaden(spieler, menge) {
      if (!(menge > 0) || spieler.ohnmacht > 0) return false;
      spieler.herzen = Math.max(0, (spieler.herzen ?? regeln.max) - Math.round(menge));
      auffrischen();
      if (spieler.herzen > 0) return false;
      // Ohnmacht: zurück zum Start, alle Herzen wieder da
      spieler.ohnmacht = 1;
      const st = spieler.startpunkt;
      spieler.setze(st.x, st.y + 0.05, st.z);
      spieler.blinken = 1.5;
      spieler.herzen = regeln.max;
      auffrischen();
      return true;
    },

    // Etwas ist an dieser Stelle ins Wasser gefallen (y = Höhe der Wasserfläche)
    platsche(x, y, z) {
      const p = platscher[naechsterPlatscher];
      naechsterPlatscher = (naechsterPlatscher + 1) % platscher.length;
      p.mesh.position.set(x, y + 0.03, z);
      p.neu = true;
    },

    // Ein besiegter Gegner lässt an dieser Stelle ein Herz fallen
    lasseFallen(x, y, z) {
      if (herzen.length >= MAX_HERZEN_IN_WELT) return;
      // springt in einem kleinen Bogen zur Seite, damit man es sieht, und ist erst kurz danach sammelbar
      const winkel = Math.random() * Math.PI * 2;
      herzen.push({ x, y: y + 0.8, z, vx: Math.sin(winkel) * 2.6, vz: Math.cos(winkel) * 2.6, vy: 6, liegt: false, fest: false, warte: 0.5 });
    },

    // Ein Logikschritt: fallende Herzen, Einsammeln. Gibt die Figuren zurück, die gerade eins gesammelt haben.
    step(dt, aktive) {
      const gesammelt = [];
      for (const a of aktive) if (a.spieler.ohnmacht > 0) a.spieler.ohnmacht -= dt;
      for (let i = herzen.length - 1; i >= 0; i--) {
        const h = herzen[i];
        h.px = h.x; h.py = h.y; h.pz = h.z; // Stand vor dem Schritt, zum Einpassen beim Zeichnen
        if (h.warte > 0) h.warte -= dt;
        if (!h.liegt) {
          h.vy -= 18 * dt;
          h.y += h.vy * dt;
          h.x += (h.vx || 0) * dt;
          h.z += (h.vz || 0) * dt;
          let boden = groundHeightAt(welt.solids, h.x, h.z, h.y + 0.5);
          if (boden === -Infinity && imWasser(wasser, h.x, h.z)) boden = wasser.y - 0.2;
          if (boden === -Infinity && h.y < -10) { herzen.splice(i, 1); continue; } // neben die Welt gefallen
          const ziel = boden + 0.6;
          if (h.vy < 0 && h.y <= ziel) { h.y = ziel; h.liegt = true; }
        }
        if (h.warte > 0) continue;
        for (const a of aktive) {
          const b = a.spieler.body;
          if (Math.hypot(b.x - h.x, b.z - h.z) < SAMMEL_ABSTAND && Math.abs(b.y + 0.5 - h.y) < 1.3) {
            a.spieler.herzen = Math.min(regeln.max, (a.spieler.herzen ?? regeln.max) + regeln.herz);
            herzen.splice(i, 1);
            gesammelt.push(a.spieler);
            break;
          }
        }
      }
      if (gesammelt.length) auffrischen();
      return gesammelt;
    },

    // Einmal pro Bild: Herzen drehen sich und schweben. Fallende Herzen werden zwischen zwei
    // Logikschritten eingepasst (alpha), wie die Figuren.
    render(alpha, zeit) {
      herzMesh.count = herzen.length;
      for (let i = 0; i < herzen.length; i++) {
        const h = herzen[i];
        const neu = h.px === undefined; // gerade erst entstanden, noch kein Schritt gerechnet
        const x = neu ? h.x : h.px + (h.x - h.px) * alpha;
        const z = neu ? h.z : h.pz + (h.z - h.pz) * alpha;
        const y = (neu ? h.y : h.py + (h.y - h.py) * alpha) + (h.liegt ? Math.sin(zeit * 2.5 + i) * 0.08 : 0);
        m.compose(p.set(x, y, z), q.setFromAxisAngle(hoch, zeit * 2 + i), s);
        herzMesh.setMatrixAt(i, m);
      }
      herzMesh.instanceMatrix.needsUpdate = true;
      for (const pl of platscher) {
        if (pl.neu) { pl.neu = false; pl.seit = zeit; pl.mesh.visible = true; }
        if (!pl.mesh.visible) continue;
        const t = (zeit - pl.seit) / PLATSCH_DAUER;
        if (t >= 1) { pl.mesh.visible = false; continue; }
        const breit = 0.5 + t * 1.3;
        pl.mesh.scale.set(breit, Math.sin(t * Math.PI) * 1.3 + 0.05, breit);
        pl.mesh.material.opacity = 1 - t * t;
      }
    },
  };
  return leben;
}

// Herzen (Lebenspunkte), aus der TV-Version übernommen (src/game/leben.js, Stand 13.12.2026).
// - Wer von einem Gegner erwischt wird oder als Nichtschwimmer ins tiefe Wasser fällt, verliert Herzen.
// - Besiegte Gegner lassen ein Herz fallen, dazu liegen Herzen in der Welt. Einsammeln gibt Herzen zurück.
// - Bei 0 Herzen steht die Figur wieder am Start und hat alle Herzen. Befreite Freunde bleiben frei.
// Werte und Orte stehen im Level unter "leben" und "herzen".
import * as THREE from 'three';
import { groundHeightAt } from '../engine/collision.js';
import { baueHerz } from './dinge.js';

const MAX_HERZEN_IN_WELT = 24;
const SAMMEL_ABSTAND = 1.0;
const zahl = (v, ersatz) => (typeof v === 'number' && isFinite(v) ? v : ersatz);

export function createLeben({ scene, welt, level, anzeigeEl }) {
  const r = (level && level.leben) || {};
  const regeln = {
    max: Math.max(1, Math.round(zahl(r.max, 50))),
    huhn: zahl(r.huhn, 10), hecht: zahl(r.hecht, 10), wasser: zahl(r.wasser, 5), herz: zahl(r.herz, 10),
  };
  const g = welt.gelaende;

  const { geometry, material } = baueHerz();
  const herzMesh = new THREE.InstancedMesh(geometry, material, MAX_HERZEN_IN_WELT);
  herzMesh.name = 'herzen';
  herzMesh.frustumCulled = false;
  herzMesh.castShadow = true;
  herzMesh.count = 0;
  scene.add(herzMesh);

  // Boden für ein Herz: im Wasser schwimmt es oben
  function bodenBei(x, z, maxY) {
    const b = groundHeightAt(welt.solids, x, z, maxY);
    return g.wasserTiefe(x, z) > 0.2 ? Math.max(b, g.wasserY - 0.2) : b;
  }
  const feste = ((level && level.herzen) || []).map((h) => {
    const x = zahl(h.x, 0), z = zahl(h.z, 0);
    return { x, z, y: (typeof h.y === 'number' ? h.y : bodenBei(x, z, Infinity)) + 0.75 };
  });
  let herzen = []; // { x, y, z, vx, vy, vz, liegt, warte }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  const hoch = new THREE.Vector3(0, 1, 0);

  // --- Anzeige oben links: eine Zeile pro Figur ---
  let zeilen = [];
  function baueAnzeige(aktive) {
    anzeigeEl.innerHTML = '';
    zeilen = aktive.map((a) => {
      const zeile = document.createElement('div');
      zeile.className = 'herzzeile';
      zeile.innerHTML = '<span class="herz">♥</span><b></b><small></small>';
      anzeigeEl.appendChild(zeile);
      return { a, el: zeile, zahl: zeile.querySelector('b'), name: zeile.querySelector('small'), zuletzt: -1, wer: '' };
    });
    anzeigeEl.hidden = aktive.length === 0;
  }
  function auffrischen() {
    for (const z of zeilen) {
      const sp = z.a.spieler, h = sp.herzen;
      if (z.wer !== sp.name) { z.wer = sp.name; z.name.textContent = sp.name; }
      if (h === z.zuletzt) continue;
      if (h < z.zuletzt) { z.el.classList.remove('autsch'); void z.el.offsetWidth; z.el.classList.add('autsch'); }
      z.zuletzt = h;
      z.zahl.textContent = String(h);
      z.el.classList.toggle('wenig', h <= regeln.max * 0.3);
    }
  }

  const leben = {
    regeln,
    get liste() { return herzen; },
    auffrischen,

    zuruecksetzen(aktive, alle) {
      for (const sp of alle) { sp.herzen = regeln.max; sp.ohnmacht = 0; }
      herzen = feste.map((f) => ({ x: f.x, y: f.y, z: f.z, vy: 0, liegt: true, warte: 0 }));
      baueAnzeige(aktive);
      auffrischen();
    },
    verstecke() { anzeigeEl.hidden = true; },
    zeigeHerzen(an) { herzMesh.visible = an; },
    zeige() { anzeigeEl.hidden = zeilen.length === 0; },

    // Schaden. Gibt true zurück, wenn die Figur dadurch ohnmächtig wurde (sie steht dann wieder am Start).
    schaden(spieler, menge) {
      if (!(menge > 0) || spieler.ohnmacht > 0) return false;
      spieler.herzen = Math.max(0, (spieler.herzen ?? regeln.max) - Math.round(menge));
      auffrischen();
      if (spieler.herzen > 0) return false;
      spieler.ohnmacht = 1;
      const st = spieler.startpunkt;
      spieler.setze(st.x, st.y + 0.05, st.z);
      spieler.sicher.x = st.x; spieler.sicher.y = st.y; spieler.sicher.z = st.z;
      spieler.blinken = 1.5;
      spieler.herzen = regeln.max;
      auffrischen();
      return true;
    },

    // Ein besiegter Gegner lässt hier ein Herz fallen: Es springt in einem kleinen Bogen zur Seite.
    lasseFallen(x, y, z) {
      if (herzen.length >= MAX_HERZEN_IN_WELT) return;
      const winkel = Math.random() * Math.PI * 2;
      herzen.push({ x, y: y + 0.8, z, vx: Math.sin(winkel) * 2.6, vz: Math.cos(winkel) * 2.6, vy: 6, liegt: false, warte: 0.5 });
    },

    // Ein Logikschritt. Gibt die Figuren zurück, die gerade ein Herz gesammelt haben.
    step(dt, aktive) {
      const gesammelt = [];
      for (const a of aktive) if (a.spieler.ohnmacht > 0) a.spieler.ohnmacht -= dt;
      for (let i = herzen.length - 1; i >= 0; i--) {
        const h = herzen[i];
        h.px = h.x; h.py = h.y; h.pz = h.z;
        if (h.warte > 0) h.warte -= dt;
        if (!h.liegt) {
          h.vy -= 18 * dt;
          h.y += h.vy * dt; h.x += (h.vx || 0) * dt; h.z += (h.vz || 0) * dt;
          const ziel = bodenBei(h.x, h.z, h.y + 0.5) + 0.65;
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

    render(alpha, zeit) {
      herzMesh.count = herzen.length;
      for (let i = 0; i < herzen.length; i++) {
        const h = herzen[i];
        const neu = h.px === undefined;
        const x = neu ? h.x : h.px + (h.x - h.px) * alpha;
        const z = neu ? h.z : h.pz + (h.z - h.pz) * alpha;
        const y = (neu ? h.y : h.py + (h.y - h.py) * alpha) + (h.liegt ? Math.sin(zeit * 2.5 + i) * 0.08 : 0);
        m.compose(p.set(x, y, z), q.setFromAxisAngle(hoch, zeit * 2 + i), s);
        herzMesh.setMatrixAt(i, m);
      }
      herzMesh.instanceMatrix.needsUpdate = true;
    },
  };
  return leben;
}

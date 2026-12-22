// Setzt den Mühlenhof zusammen: Gelände, Wasser, Bauten, Natur und die Kollision dafür.
import { addBox, addGelaende } from '../engine/collision.js';
import { createGelaende } from './gelaende.js';
import { createHof } from './hof.js';
import { createLaub } from './laub.js';
import { createBewuchs } from './bewuchs.js';
import { createNatur } from './natur.js';
import { STIL } from '../engine/stil.js';
import { WIND } from '../engine/wind.js';

export function createWelt({ scene, level, renderer, low = false }) {
  const solids = [];
  const gelaende = createGelaende(level, scene, { low });
  addGelaende(solids, gelaende.hoehe);
  // unsichtbare Wände am Rand, damit niemand in die Hügel läuft
  const G = level.groesse, D = 4;
  addBox(solids, 0, -G - D / 2, 2 * G + 2 * D, D, 40, -10);
  addBox(solids, 0, G + D / 2, 2 * G + 2 * D, D, 40, -10);
  addBox(solids, -G - D / 2, 0, D, 2 * G + 2 * D, 40, -10);
  addBox(solids, G + D / 2, 0, D, 2 * G + 2 * D, 40, -10);
  const laub = STIL.schick ? createLaub() : null;
  const hof = createHof({ scene, level, gelaende, solids, laub });
  let bewuchs = null, natur = null;
  if (STIL.schick) {
    laub.fertig(scene, { duenner: low ? 0.5 : 1 });
    // Unter Gebäuden, Steinen und im Wasser wächst nichts
    const fest = solids.filter((s) => !s.fn && s.bottom > -9 && !(s.r < 0.25));
    const frei = (x, z) => {
      if (gelaende.wasserTiefe(x, z) > 0.02) return false;
      for (const s of fest) if (s.r !== undefined ? Math.hypot(x - s.x, z - s.z) < s.r + 0.05 : x > s.minX - 0.1 && x < s.maxX + 0.1 && z > s.minZ - 0.1 && z < s.maxZ + 0.1) return false;
      return true;
    };
    const gruen = (o) => { const c = gelaende.farbeBei(o.x, o.z); return c.b < c.g * 0.6; }; // keine Blumen im Schnee
    const blumen = hof.blumenOrte.filter((o) => gruen(o) && frei(o.x, o.z));
    bewuchs = createBewuchs({ scene, boden: { hoehe: gelaende.hoehe, farbe: gelaende.farbeBei, frei }, groesse: G, weit: 58, felder: level.felder, blumen });
    natur = createNatur({ scene, renderer, gelaende, level, wasserfall: hof.wasserfall, baeume: hof.baumOrte, blumen });
    const nacht = hof.nacht;
    hof.nacht = (an) => { nacht(an); natur.nacht(an); };
  }

  const start = {};
  for (const art of ['ente', 'hase']) {
    const s = level.start[art];
    start[art] = { x: s.x, y: gelaende.hoehe(s.x, s.z), z: s.z };
  }
  return {
    solids, gelaende, hof, start, level,
    update(dt, zeit) { WIND.zeit.value = zeit; gelaende.update(zeit); hof.update(dt, zeit); if (natur) natur.update(dt, zeit); },
    // kurz vor dem Zeichnen, wenn die Kameras stehen
    vorBild(kamera) { if (bewuchs) bewuchs.vorBild(kamera); if (laub) laub.vorBild(kamera); },
  };
}

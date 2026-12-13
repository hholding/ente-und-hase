// Setzt den Mühlenhof zusammen: Gelände, Wasser, Bauten, Natur und die Kollision dafür.
import { addBox, addGelaende } from '../engine/collision.js';
import { createGelaende } from './gelaende.js';
import { createHof } from './hof.js';

export function createWelt({ scene, level, low = false }) {
  const solids = [];
  const gelaende = createGelaende(level, scene, { low });
  addGelaende(solids, gelaende.hoehe);
  // unsichtbare Wände am Rand, damit niemand in die Hügel läuft
  const G = level.groesse, D = 4;
  addBox(solids, 0, -G - D / 2, 2 * G + 2 * D, D, 40, -10);
  addBox(solids, 0, G + D / 2, 2 * G + 2 * D, D, 40, -10);
  addBox(solids, -G - D / 2, 0, D, 2 * G + 2 * D, 40, -10);
  addBox(solids, G + D / 2, 0, D, 2 * G + 2 * D, 40, -10);
  const hof = createHof({ scene, level, gelaende, solids });

  const start = {};
  for (const art of ['ente', 'hase']) {
    const s = level.start[art];
    start[art] = { x: s.x, y: gelaende.hoehe(s.x, s.z), z: s.z };
  }
  return {
    solids, gelaende, hof, start, level,
    update(dt, zeit) { gelaende.update(zeit); hof.update(dt, zeit); },
  };
}

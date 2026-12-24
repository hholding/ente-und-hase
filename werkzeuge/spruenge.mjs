// Welche Sprünge sind die schwersten? Der Bot läuft alle Wege eines Levels (ohne Browser), und jeder Sprung über Wasser oder einen Abgrund wird vermessen.
//   node werkzeuge/spruenge.mjs [w1,w2,...] [--alle]
// Spalten: Lücke (m ohne Boden), Höhe, Ziel (kleinste halbe Breite der Landefläche), Richtung zur ruhigen Kamera (nach vorn, quer, auf sie zu), verdeckt (Landestelle nicht zu sehen), fährt
import { ladeSpiel, WURZEL } from './ohne.mjs';
import { pathToFileURL } from 'node:url';
import { groundHeightAt, bodenKoerper, strahl } from '../src/engine/collision.js';
const [wahl, ...rest] = process.argv.slice(2), alle = rest.includes('--alle') || wahl === '--alle', LEVEL = wahl && !wahl.startsWith('--') ? wahl.split(',') : ['hof', 'haus', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8'];
const S = await ladeSpiel('?test=1&debug=1&start=ente&stufe=tv&level=hof&frei=1'), kopie = (o) => JSON.parse(JSON.stringify(o)), echt = S.logik; let flug = null, liste = [], wo = '';
const halb = (s) => (!s ? 9 : s.r !== undefined ? s.r : Math.min(s.maxX - s.minX, s.maxZ - s.minZ) / 2);
S.logik = (dt) => { echt(dt); const a = S.aktive[0]; if (!a || !S.L) return; const f = a.spieler, b = f.body;
  if (!b.grounded && f.modus === 'normal' && !f.schwimmt && !f.getragenVon) { if (!flug) flug = { f, x: b.x, y: b.y, z: b.z, n: 0, leer: 0, l: [b.x, b.z] }; const W = S.L.welt, h = groundHeightAt(f.solids, b.x, b.z, Math.max(flug.y, b.y) + 0.4), w = W.unterwasser ? null : W.wasserAn(b.x, b.z), weg = Math.hypot(b.x - flug.l[0], b.z - flug.l[1]); if (h < flug.y - 2 || (w && w.y > h && w.y < flug.y)) flug.leer += weg; flug.l = [b.x, b.z]; flug.n++; }
  else if (flug) { const F = flug; flug = null; if (F.f !== f || !b.grounded || F.leer < 0.6) return; groundHeightAt(f.solids, b.x, b.z, b.y + 0.3); const s = bodenKoerper(), dx = b.x - F.x, dz = b.z - F.z, l = Math.hypot(dx, dz) || 1; if (l > 25) return; // zurückgesetzt
    const K = S.L.level.kamera || {}, ab = K.abstand || 10, ne = (K.neigung || 29) * Math.PI / 180, sicht = strahl(f.solids, F.x, F.y + Math.sin(ne) * ab, F.z + Math.cos(ne) * ab, b.x, b.y + 0.4, b.z);
    liste.push({ wo, von: [F.x, F.y, F.z].map((v) => +v.toFixed(1)), nach: [b.x, b.y, b.z].map((v) => +v.toFixed(1)), luecke: F.leer, hoch: b.y - F.y, ziel: halb(s), zu: dz / l, verdeckt: sicht < 0.98, faehrt: !!(s && s.bewegt), zeit: F.n / 60, wer: f.art }); } };
for (const level of LEVEL) {
  const { default: lo } = await import(pathToFileURL(WURZEL + '/werkzeuge/loesungen/' + level + '.mjs').href); liste = [];
  for (const [name, schritte] of Object.entries(lo.wege)) { if (/duo/.test(name) && !/!duo/.test(name)) continue; const st = S.speicher.stand; st.eier = kopie(lo.eier || {}); st.freunde = ['freund1', 'freund2', 'freund3', 'freund4', 'freund5']; st.bosse = kopie(lo.bosse || []); st.gesehen = kopie(lo.gesehen || []); wo = level + ' ' + name; flug = null; await __bot.spiele(schritte, { wer: 'solo', level, start: lo.start || 'ente' }); }
  for (const s of liste) s.schwer = s.luecke * 0.8 + Math.max(0, s.hoch) * 0.7 + Math.max(0, 2.2 - s.ziel) * 2.2 + (s.zu > 0.5 ? 1.6 : 0) + (s.verdeckt ? 2.5 : 0) + (s.faehrt ? 1.2 : 0);
  const einmal = []; for (const s of liste.sort((a, b) => b.schwer - a.schwer)) if (!einmal.some((o) => Math.hypot(o.nach[0] - s.nach[0], o.nach[2] - s.nach[2]) < 1.2)) einmal.push(s);
  console.log(level + ': ' + einmal.length + ' Sprünge über Wasser oder Abgrund'); for (const s of einmal.slice(0, alle ? 99 : 8)) console.log('  ' + s.schwer.toFixed(1).padStart(4) + '  ' + s.wo.slice(level.length + 1).slice(0, 26).padEnd(26) + ' ' + s.wer.padEnd(5) + ' ' + s.von.join('/') + ' > ' + s.nach.join('/') + '  Lücke ' + s.luecke.toFixed(1) + '  Höhe ' + s.hoch.toFixed(1) + '  Ziel ' + s.ziel.toFixed(1) + '  ' + (s.zu > 0.5 ? 'auf die Kamera zu' : s.zu < -0.5 ? 'nach vorn' : 'quer') + (s.verdeckt ? '  VERDECKT' : '') + (s.faehrt ? '  fährt' : ''));
}
process.exit(0);

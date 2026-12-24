// Wertet eine Aufzeichnung des Flugschreibers aus (?flug=1, Taste F9): Welche Bilder hingen, warum und in welchem Abstand?
//   node werkzeuge/flugbericht.mjs flug-w4-....json [weitere.json ...] [--ab=33]
// Eine Ursache zählt nur dann als Ursache, wenn sie bei Hängern viel öfter vorkommt als sonst (Spalte "sonst").
import { readFile } from 'node:fs/promises'; import { pathToFileURL } from 'node:url';

const URSACHEN = [
  ['neue Shader', (b) => b.shader > 0], ['neue Formen auf der Grafikkarte', (b) => b.geo > 0], ['neue Texturen', (b) => b.tex > 0],
  ['ferne Schattenkarte ganz neu', (b) => b.fern > 0], ['Scheibe der fernen Schattenkarte', (b) => b.scheibe > 0], ['Formenliste gesammelt', (b) => b.sammeln > 0],
  ['Formen aus dem Hintergrund', (b) => b.formen > 0], ['Speicherbereinigung', (b, v) => v && b.speicher !== undefined && v.speicher - b.speicher > 2], ['Logik über 8 ms', (b) => b.logik > 8],
  ['Zeichnen (Skript) über 12 ms', (b) => b.zeichnen > 12], ['Grafikkarte über 16 ms', (b) => b.gpu > 16], ['Levelwechsel', (b, v) => v && v.level !== b.level],
];
const anteil = (l, f) => (l.length ? l.filter(f).length / l.length : 0), quantil = (l, q) => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : 0; };
export function werteAus(d, ab = 33) {
  const B = d.bilder.map((b, i) => ({ ...b, vor: d.bilder[i - 1] })), hat = (u) => (b) => !!(u[1](b, b.vor)), lang = B.filter((b) => b.ganz > ab), kurz = B.filter((b) => b.ganz <= ab), ganz = B.map((b) => b.ganz);
  const nr = B.map((b, i) => (b.ganz > ab ? i : -1)).filter((i) => i >= 0), ab1 = nr.slice(1).map((x, i) => x - nr[i]), haeufig = new Map(); for (const a of ab1) haeufig.set(a, (haeufig.get(a) || 0) + 1); const takt = [...haeufig].sort((a, b) => b[1] - a[1])[0];
  // Ein Takt ist erst einer, wenn er mindestens dreimal vorkommt und mindestens ein Drittel der Abstände ausmacht
  const regel = takt && takt[1] >= 3 && takt[1] >= ab1.length / 3 && takt[0] > 1 ? takt[0] : 0;
  const ursachen = URSACHEN.map((u) => ({ name: u[0], lang: anteil(lang, hat(u)), sonst: anteil(kurz, hat(u)) })).filter((u) => u.lang > 0 || u.sonst > 0).map((u) => ({ ...u, verdacht: u.lang >= 0.2 && u.lang > u.sonst * 2.5 })).sort((a, b) => b.lang - b.sonst - (a.lang - a.sonst));
  const ohne = lang.filter((b) => !URSACHEN.some((u) => hat(u)(b))), g = B.map((b) => b.gpu).filter((x) => x !== null && x !== undefined);
  return { zahl: B.length, sekunden: ganz.reduce((a, b) => a + b, 0) / 1000, median: quantil(ganz, 0.5), p95: quantil(ganz, 0.95), p99: quantil(ganz, 0.99), hoechst: Math.max(...ganz, 0), unter17: anteil(B, (b) => b.ganz < 17.5), haenger: lang.length, regel, ursachen, unerklaert: ohne.length, gpuMedian: quantil(g, 0.5), gpu95: quantil(g, 0.95), skript95: quantil(B.map((b) => b.skript), 0.95), rufe: Math.max(...B.map((b) => b.rufe || 0), 0), geteilt: anteil(B, (b) => b.geteilt), schlimmste: lang.sort((a, b) => b.ganz - a.ganz).slice(0, 8) };
}
const pz = (x) => (x * 100).toFixed(0).padStart(3) + ' %';
export function schreibe(name, r, ab = 33) {
  console.log(`\n${name}\n  ${r.zahl} Bilder in ${r.sekunden.toFixed(1)} s, geteilt ${pz(r.geteilt).trim()} | Bildzeit Median ${r.median.toFixed(1)}, 95 % ${r.p95.toFixed(1)}, 99 % ${r.p99.toFixed(1)}, höchstens ${r.hoechst.toFixed(1)} ms | unter 17,5 ms: ${pz(r.unter17).trim()}`);
  console.log(`  Skript 95 % ${r.skript95.toFixed(1)} ms | Grafikkarte Median ${r.gpuMedian.toFixed(1)}, 95 % ${r.gpu95.toFixed(1)} ms | höchstens ${r.rufe} Draw Calls`);
  console.log(`  Hänger über ${ab} ms: ${r.haenger}${r.regel ? ', regelmäßig alle ' + r.regel + ' Bilder' : r.haenger ? ', kein fester Abstand' : ''}${r.unerklaert ? ', ohne erkennbare Ursache im Spiel: ' + r.unerklaert : ''}`);
  if (r.haenger) { for (const u of r.ursachen) console.log(`   ${u.verdacht ? '>>' : '  '} ${u.name.padEnd(36)} bei Hängern ${pz(u.lang)}, sonst ${pz(u.sonst)}`); console.log('  Die längsten:'); for (const b of r.schlimmste) console.log(`     ${b.ganz.toFixed(0).padStart(4)} ms  Skript ${b.skript.toFixed(1)}, Grafikkarte ${b.gpu === null ? '?' : b.gpu.toFixed(1)}  ${b.level} ${b.ort ? '(' + b.ort.join(' / ') + ')' : ''}  ${['shader', 'geo', 'tex', 'fern', 'scheibe', 'sammeln', 'formen'].filter((k) => b[k]).map((k) => k + ' ' + b[k]).join(', ')}`); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rest = process.argv.slice(2), ab = +((rest.find((r) => r.startsWith('--ab=')) || '').split('=')[1] || 33), dateien = rest.filter((r) => !r.startsWith('--')); if (!dateien.length) { console.log('Datei fehlt: node werkzeuge/flugbericht.mjs flug-....json'); process.exit(1); }
  for (const f of dateien) schreibe(f, werteAus(JSON.parse(await readFile(f, 'utf8')), ab), ab);
}

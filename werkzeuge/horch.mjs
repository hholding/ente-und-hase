// Prüft die Dauergeräusche aus src/engine/geraeusche.js ohne Browser: Lautheit, Spitze, Naht der Schleife und Klangfarbe.
//   node werkzeuge/horch.mjs [ordner]    mit Ordner: schreibt jede Schleife zweimal hintereinander als WAV zum Anhören
import { writeFileSync } from 'node:fs';
import { rechne, RATE } from '../src/engine/geraeusche.js';
const ordner = process.argv[2]; let schlecht = 0;
const baender = [60, 150, 400, 1000, 2500, 6000];
for (const n of ['meer', 'grollen', 'wind', 'regen', 'dach', 'ofen']) {
  const t0 = Date.now(), [l, r] = rechne(n), ms = Date.now() - t0, N = l.length; let e = 0, max = 0, kreuz = 0; for (let i = 0; i < N; i++) { e += l[i] * l[i]; max = Math.max(max, Math.abs(l[i]), Math.abs(r[i])); kreuz += l[i] * r[i]; } const rms = Math.sqrt(e / N);
  let sprung = 0; for (let i = 1; i < N; i++) sprung += Math.abs(l[i] - l[i - 1]); sprung /= N; const naht = Math.abs(l[0] - l[N - 1]) / sprung;
  const farbe = baender.map((f) => { let s = 0; const w = 2048; for (let b = 0; b < 24; b++) { const o = Math.floor(b * (N - w) / 24); for (const g of [0.8, 1, 1.25]) { let a = 0, c = 0; for (let i = 0; i < w; i++) { const h = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / w), x = l[o + i] * h, p = 2 * Math.PI * f * g * i / RATE; a += x * Math.cos(p); c += x * Math.sin(p); } s += a * a + c * c; } } return s; }), top = Math.max(...farbe);
  const gut = rms > 0.05 && rms < 0.2 && max < 1 && naht < 8 && Number.isFinite(rms); if (!gut) schlecht++;
  console.log((gut ? 'ok    ' : 'FEHLT ') + n.padEnd(8), (N / RATE) + ' s, ' + ms + ' ms · laut ' + rms.toFixed(3) + ', Spitze ' + max.toFixed(2) + ', Naht ' + naht.toFixed(1) + ', links/rechts gleich ' + (kreuz / e).toFixed(2) + ' · ' + farbe.map((s, i) => baender[i] + 'Hz ' + (10 * Math.log10(s / top)).toFixed(0)).join('  '));
  if (ordner) { const d = Buffer.alloc(44 + N * 8); d.write('RIFF', 0); d.writeUInt32LE(36 + N * 8, 4); d.write('WAVEfmt ', 8); d.writeUInt32LE(16, 16); d.writeUInt16LE(1, 20); d.writeUInt16LE(2, 22); d.writeUInt32LE(RATE, 24); d.writeUInt32LE(RATE * 4, 28); d.writeUInt16LE(4, 32); d.writeUInt16LE(16, 34); d.write('data', 36); d.writeUInt32LE(N * 8, 40); for (let i = 0; i < N * 2; i++) { d.writeInt16LE(Math.round(Math.max(-1, Math.min(1, l[i % N])) * 32000), 44 + i * 4); d.writeInt16LE(Math.round(Math.max(-1, Math.min(1, r[i % N])) * 32000), 46 + i * 4); } writeFileSync(ordner + '/' + n + '.wav', d); }
}
console.log(schlecht ? schlecht + ' Geräusche stimmen nicht' : 'Alle Geräusche in Ordnung'); process.exit(schlecht ? 1 : 0);

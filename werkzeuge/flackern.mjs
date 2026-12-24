// Flackern messen und als Bildfolge festhalten: langsame Kamerafahrten an Dach, Mühle und Kate, dazu ein Treffer am Boss und an der Figur.
//   node werkzeuge/flackern.mjs ORDNER [dach,dachkante,scheunendach,haus,muehle,muehle-steht,kate,kate-innen,figur,boss] [--tv]     --probe: nur den Zähler prüfen, ohne Browser
// Vorher und nachher vergleichen: EH_WURZEL=<anderer Stand> davor setzen. Jede Folge hat 240 Bilder (4 s) mit festen Zeitschritten.
// Gezählt wird zweimal: je Bildpunkt und je Feld (8 x 8 Bildpunkte der kleinen Fassung, im Vollbild 32 x 32), wie oft es in der schlimmsten Sekunde kräftig heller
// und wieder dunkler wird. Bildpunkte schlagen auch an, wenn sich nur etwas bewegt (Halme im Wind, Kamerafahrt). Felder zeigen echtes Blitzen und Flackern von Flächen.
// Orte mit -steht: gleiche Stelle mit stehender Kamera. Nichts darf das öfter als 3 Mal pro Sekunde tun (AGENTS.md).
// ORDNER/<ort>-000.jpg ... sind die Bilder, ORDNER/<ort>-karte.png zeigt rot, wo es flackert.
import { mkdir, writeFile } from 'node:fs/promises';
import { starte, warte } from './browser.mjs';
const rest = process.argv.slice(2), [ordner, wahl] = rest.filter((r) => !r.startsWith('--')), tv = rest.includes('--tv'); if (!ordner && !rest.includes('--probe')) { console.log('ORDNER fehlt'); process.exit(1); }
// Kamera: [von, Ziel] am Anfang und am Ende der Fahrt
const ORTE = {
  dach: { level: 'hof', von: [12, 9, 12, 24, 6, -4], bis: [15, 9, 11, 24, 6, -4] },
  haus: { level: 'hof', von: [-14, 7, 12, -26, 4, 20], bis: [-14, 7, 15, -26, 4, 20] },
  muehle: { level: 'hof', von: [-13, 7, 2, -25, 7, -16], bis: [-11, 7, 0.5, -25, 7, -16] },
  'muehle-steht': { level: 'hof', von: [-13, 7, 2, -25, 7, -16], bis: [-13, 7, 2, -25, 7, -16] },
  kate: { level: 'nordlicht', kate: true, von: [3, 2.4, 9, 0, 1.6, 0], bis: [1.2, 2.4, 8, 0, 1.6, 0] },
  'kate-innen': { level: 'nordlicht', kate: true, von: [0.5, 1.9, 2.4, -2, 1.4, -2], bis: [1.4, 1.9, 2, -2, 1.4, -2] },
  // Hier lagen im alten Stand (3f216b7) Flächen aufeinander, gefunden mit flaechen.mjs
  dachkante: { level: 'hof', von: [-6, 10.5, 35, -14.1, 6.8, 27.2], bis: [-8, 10.5, 36, -14.1, 6.8, 27.2] },
  scheunendach: { level: 'hof', von: [27, 6.5, 5, 23.3, 3.3, -0.5], bis: [25, 6.5, 5.5, 23.3, 3.3, -0.5] },
  figur: { level: 'hof', figur: true }, boss: { level: 'b1', boss: true },
};
for (const n of ['dach', 'dachkante', 'scheunendach', 'haus', 'kate', 'kate-innen']) ORTE[n + '-steht'] = { ...ORTE[n], bis: ORTE[n].von };
// Zählt je Bildpunkt, wie oft die Helligkeit in der schlimmsten Sekunde kräftig (mehr als 18 von 255) die Richtung wechselt. Zwei Wechsel sind ein Mal hell und dunkel.
function zaehler(n) {
  const anker = new Float32Array(n), richtung = new Int8Array(n), RING = 32, zeiten = new Int16Array(n * RING).fill(-9999), zahl = new Uint16Array(n), meist = new Uint8Array(n);
  return { meist, start(k, l) { anker[k] = l; }, bild(k, l, i) {
    const r = richtung[k], u = l - anker[k];
    if (r === 0) { if (Math.abs(u) > 18) { richtung[k] = u > 0 ? 1 : -1; anker[k] = l; } return; }
    if (u * r >= 0) { anker[k] = l; return; } if (Math.abs(u) <= 18) return;
    richtung[k] = -r; anker[k] = l; zeiten[k * RING + zahl[k]++ % RING] = i; let m = 0; for (let j = 0; j < RING; j++) if (i - zeiten[k * RING + j] < 60) m++; if (m > meist[k]) meist[k] = m;
  } };
}
// --probe: der Zähler gegen bekannte Signale, ohne Browser
if (process.argv.includes('--probe')) {
  let gut = true; const probe = (was, hz, f, dauer = 240) => { const z = zaehler(1); z.start(0, f(0)); for (let i = 0; i < 240; i++) z.bild(0, i < dauer ? f(i) : f(0), i); const m = z.meist[0] / 2, ok = Math.abs(m - hz) <= 0.5; gut = gut && ok; console.log((ok ? 'ok    ' : 'FEHLT ') + was + ': gezählt ' + m + '/s, erwartet ' + hz + '/s'); };
  const an = (hz, h) => (i) => 100 + (Math.floor(i * hz / 30) % 2 ? h : 0), welle = (hz, h) => (i) => 100 + h * Math.sin(i / 60 * hz * 2 * Math.PI);
  probe('An/Aus 7 Hz', 7, an(7, 60)); probe('An/Aus 7 Hz, nur 1 s lang', 7, an(7, 60), 60); probe('Welle 5 Hz', 5, welle(5, 40)); probe('Welle 2 Hz', 2, welle(2, 40)); probe('Welle 2,8 Hz', 2.8, welle(2.8, 40)); probe('Rauschen unter der Schwelle', 0, (i) => 100 + (i % 2) * 12); probe('langsam heller', 0, (i) => 40 + i * 0.6); process.exit(gut ? 0 : 1);
}
async function folge(o, name, zaehler) { // läuft in der Seite
  const S = window.__spiel, warten = () => new Promise((r) => setTimeout(r, 0)), c = S.renderer.domElement; S.app.ohneSzenen = true; S.ohneBlick(); S.halte(true); const B = 480, H = 270, N = 240, D = 1 / 60;
  const leinwand = (b, h) => { const x = document.createElement('canvas'); x.width = b; x.height = h; return x; }, klein = leinwand(B, H), kx = klein.getContext('2d', { willReadFrequently: true }), gross = leinwand(960, 540), gx = gross.getContext('2d');
  let v = o.von, b = o.bis; if (o.kate) { const d = (S.L.level.dinge || []).concat(S.L.level.deko || [], S.L.level.bauten || []).find((x) => x.typ === 'kate' || x.art === 'kate') || { x: 0, z: 0 }, y = S.L.welt.hoeheBei(d.x, d.z), um = (p) => [p[0] + d.x, p[1] + y, p[2] + d.z, p[3] + d.x, p[4] + y, p[5] + d.z]; v = um(v); b = um(b); }
  const f = S.aktive[0].spieler; if (o.figur) { const p = f.body; v = b = [p.x + 0.4, p.y + 1.6, p.z + 3.2, p.x, p.y + 0.8, p.z]; } if (o.boss) { const q = S.L.k.boss; v = b = [q.x + 2, q.y + 4, q.z + 10, q.x, q.y + 1.6, q.z]; }
  const FB = B / 8, FH = Math.floor(H / 8), Z = zaehler(B * H), Y = zaehler(FB * FH), feld = new Float32Array(FB * FH), verlauf = Array.from({ length: FB * FH }, () => []), vor = new Float32Array(B * H), bilder = [], spruenge = []; let mittel = [], ohne = null; const hell = o.figur ? { was: f, felder: ['blinken', 'warBlinken', 'hellZeit'] } : o.boss ? { was: S.L.k.boss, felder: ['blinkt'] } : null;
  for (let i = -30; i < N; i++) {
    const q = Math.max(0, i) / (N - 1); S.app.freieKamera = v.map((x, j) => x + (b[j] - x) * q); if (o.figur || o.boss) S.logik(D); if (i === 20 && o.figur) S.L.k.schaden(f, 5, f.body.x + 1, f.body.z); if (i === 20 && o.boss) { S.L.k.boss.blinkt = 0; S.L.k.boss.getroffen(f); }
    if (hell) { // Treffer: dasselbe Bild erst ohne, dann mit Aufleuchten. Gezählt wird unten der Unterschied, also nicht, was sich nur bewegt
      const w = hell.was, alt = hell.felder.map((n) => w[n]); w[hell.felder[0]] = 0; S.rendere(1, D); hell.felder.forEach((n, j) => { w[n] = alt[j]; }); kx.drawImage(c, 0, 0, B, H); ohne = kx.getImageData(0, 0, B, H).data; }
    S.rendere(1, hell ? 0 : D); if (o.figur && f.blinken > 0) { f.blinken -= D; f.hellZeit += D; } // beide Bilder vom selben Augenblick, nur das Leuchten läuft weiter
    kx.drawImage(c, 0, 0, B, H); if (i >= 0 && i % 6 === 0) { gx.drawImage(c, 0, 0, 960, 540); bilder.push(gross.toDataURL('image/jpeg', 0.82)); }
    const p = kx.getImageData(0, 0, B, H).data; let neu = 0, sum = 0; feld.fill(0); for (let k = 0; k < B * H; k++) { let l = p[k * 4] * 0.3 + p[k * 4 + 1] * 0.59 + p[k * 4 + 2] * 0.11; if (ohne) l = 128 + l - ohne[k * 4] * 0.3 - ohne[k * 4 + 1] * 0.59 - ohne[k * 4 + 2] * 0.11; sum += l; { const y = Math.floor(k / B / 8); if (y < FH) feld[y * FB + ((k % B) >> 3)] += l / 64; } if (i < 0) { vor[k] = l; Z.start(k, l); continue; } if (Math.abs(l - vor[k]) > 22) neu++; vor[k] = l; Z.bild(k, l, i); } for (let k = 0; k < feld.length; k++) if (i < 0) Y.start(k, feld[k]); else { Y.bild(k, feld[k], i); verlauf[k].push(Math.round(feld[k])); } if (i >= 0) { spruenge.push(neu / (B * H)); mittel.push(sum / (B * H)); }
    if (i === -30) await warten(); // danach keine Pause mehr: In jeder Pause zeichnet das Spiel selbst weiter, und die Uhr springt
  }
  const karte = kx.createImageData(B, H); let zuviel = 0, hoechst = 0; for (let k = 0; k < B * H; k++) { const hz = Z.meist[k] / 2; if (hz > 3) zuviel++; if (hz > hoechst) hoechst = hz; const g = vor[k] * 0.5; karte.data.set([hz > 3 ? 255 : g + hz * 30, hz > 3 ? 0 : g, hz > 3 ? 0 : g, 255], k * 4); } kx.putImageData(karte, 0, 0);
  const s = spruenge.map((x, i) => (x > 0.002 ? i : -1)).filter((i) => i >= 0); const felder = [...Y.meist].map((m, k) => ({ hz: m / 2, x: (k % FB) * 8 + 4, y: Math.floor(k / FB) * 8 + 4, verlauf: verlauf[k] })).filter((x) => x.hz > 3).sort((x, y) => y.hz - x.hz); return { felder, felderZahl: FB * FH, feldHoechst: Math.max(...Y.meist) / 2, bilder, karte: klein.toDataURL('image/png'), zuviel: zuviel / (B * H), hoechst, spruenge: s, groesster: Math.max(...spruenge), name };
}
await mkdir(ordner, { recursive: true }); const t = await starte({ breite: 1280, hoehe: 720 }); let schlecht = 0;
try {
  for (const name of wahl ? wahl.split(',') : Object.keys(ORTE)) {
    const o = ORTE[name]; await t.oeffne('/?test=1&debug=1&start=ente&level=' + o.level + (tv ? '&tv=1' : '&stufe=hoch')); await t.bis('window.__spiel && window.__spiel.L && window.__spiel.zustand() === "spiel"', 60000); await warte(2500);
    const r = await t.js(`(${folge})(${JSON.stringify(o)}, '${name}', ${zaehler})`), datei = (d, u) => writeFile(`${ordner}/${d}`, Buffer.from(u.split(',')[1], 'base64')); for (let i = 0; i < r.bilder.length; i++) await datei(`${name}-${String(i * 6).padStart(3, '0')}.jpg`, r.bilder[i]); await datei(`${name}-karte.png`, r.karte);
    const ab = r.spruenge.slice(1).map((x, i) => x - r.spruenge[i]).sort((a, b) => a - b); if (r.felder.length) schlecht++; await writeFile(`${ordner}/${name}-felder.json`, JSON.stringify(r.felder));
    console.log(`${name.padEnd(13)} Felder über 3/s: ${r.felder.length} von ${r.felderZahl}, schnellstes ${r.feldHoechst.toFixed(1)}/s${r.felder.length ? ' bei ' + r.felder.slice(0, 4).map((x) => x.x + '/' + x.y).join(' ') : ''} | Bildpunkte über 3/s: ${(r.zuviel * 100).toFixed(2)} % | sprunghafte Bilder: ${r.spruenge.length} von 240${ab.length ? ', üblicher Abstand ' + ab[Math.floor(ab.length / 2)] + ' Bilder' : ''}, größter Sprung ${(r.groesster * 100).toFixed(2)} % der Fläche`);
  }
} finally { console.log('Konsolenfehler: ' + t.fehler.length); for (const f of t.fehler.slice(0, 5)) console.log('  ' + f.slice(0, 400)); await t.ende(); }
process.exit(schlecht || t.fehler.length ? 1 : 0);

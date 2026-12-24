// Flackern messen und als Bildfolge festhalten: langsame Kamerafahrten an Dach, Mühle und Kate, dazu ein Treffer am Boss und an der Figur.
//   node werkzeuge/flackern.mjs ORDNER [dach,haus,muehle,muehle-steht,kate,kate-innen,figur,boss] [--tv]
// Vorher und nachher vergleichen: EH_WURZEL=<anderer Stand> davor setzen. Jede Folge hat 240 Bilder (4 s) mit festen Zeitschritten.
// Gezählt wird je Bildpunkt, wie oft er kräftig heller und wieder dunkler wird. Nichts darf das öfter als 3 Mal pro Sekunde tun (AGENTS.md).
// ORDNER/<ort>-000.jpg ... sind die Bilder, ORDNER/<ort>-karte.png zeigt rot, wo es flackert.
import { mkdir, writeFile } from 'node:fs/promises';
import { starte, warte } from './browser.mjs';
const rest = process.argv.slice(2), [ordner, wahl] = rest.filter((r) => !r.startsWith('--')), tv = rest.includes('--tv'); if (!ordner) { console.log('ORDNER fehlt'); process.exit(1); }
// Kamera: [von, Ziel] am Anfang und am Ende der Fahrt
const ORTE = {
  dach: { level: 'hof', von: [12, 9, 12, 24, 6, -4], bis: [15, 9, 11, 24, 6, -4] },
  haus: { level: 'hof', von: [-14, 7, 12, -26, 4, 20], bis: [-14, 7, 15, -26, 4, 20] },
  muehle: { level: 'hof', von: [-13, 7, 2, -25, 7, -16], bis: [-11, 7, 0.5, -25, 7, -16] },
  'muehle-steht': { level: 'hof', von: [-13, 7, 2, -25, 7, -16], bis: [-13, 7, 2, -25, 7, -16] },
  kate: { level: 'nordlicht', kate: true, von: [3, 2.4, 9, 0, 1.6, 0], bis: [1.2, 2.4, 8, 0, 1.6, 0] },
  'kate-innen': { level: 'nordlicht', kate: true, von: [0.5, 1.9, 2.4, -2, 1.4, -2], bis: [1.4, 1.9, 2, -2, 1.4, -2] },
  figur: { level: 'hof', figur: true }, boss: { level: 'b1', boss: true },
};
async function folge(o, name) { // läuft in der Seite
  const S = window.__spiel, warten = () => new Promise((r) => setTimeout(r, 0)), c = S.renderer.domElement; S.app.ohneSzenen = true; S.ohneBlick(); S.halte(true); const B = 480, H = 270, N = 240, D = 1 / 60;
  const leinwand = (b, h) => { const x = document.createElement('canvas'); x.width = b; x.height = h; return x; }, klein = leinwand(B, H), kx = klein.getContext('2d', { willReadFrequently: true }), gross = leinwand(960, 540), gx = gross.getContext('2d');
  let v = o.von, b = o.bis; if (o.kate) { const d = (S.L.level.dinge || []).concat(S.L.level.deko || [], S.L.level.bauten || []).find((x) => x.typ === 'kate' || x.art === 'kate') || { x: 0, z: 0 }, y = S.L.welt.hoeheBei(d.x, d.z), um = (p) => [p[0] + d.x, p[1] + y, p[2] + d.z, p[3] + d.x, p[4] + y, p[5] + d.z]; v = um(v); b = um(b); }
  const f = S.aktive[0].spieler; if (o.figur) { const p = f.body; v = b = [p.x + 0.4, p.y + 1.6, p.z + 3.2, p.x, p.y + 0.8, p.z]; } if (o.boss) { const q = S.L.k.boss; v = b = [q.x + 2, q.y + 4, q.z + 10, q.x, q.y + 1.6, q.z]; }
  const anker = new Float32Array(B * H), richtung = new Int8Array(B * H), wechsel = new Uint16Array(B * H), vor = new Float32Array(B * H), bilder = [], spruenge = []; let mittel = [];
  for (let i = -30; i < N; i++) {
    const q = Math.max(0, i) / (N - 1); S.app.freieKamera = v.map((x, j) => x + (b[j] - x) * q); if (o.figur || o.boss) S.logik(D); if (i === 20 && o.figur) S.L.k.schaden(f, 5, f.body.x + 1, f.body.z); if (i === 20 && o.boss) { S.L.k.boss.blinkt = 0; S.L.k.boss.getroffen(f); }
    S.rendere(1, D); kx.drawImage(c, 0, 0, B, H); if (i >= 0 && i % 6 === 0) { gx.drawImage(c, 0, 0, 960, 540); bilder.push(gross.toDataURL('image/jpeg', 0.82)); }
    const p = kx.getImageData(0, 0, B, H).data; let neu = 0, sum = 0; for (let k = 0; k < B * H; k++) { const l = p[k * 4] * 0.3 + p[k * 4 + 1] * 0.59 + p[k * 4 + 2] * 0.11; sum += l; if (i < 0) { anker[k] = vor[k] = l; continue; } if (Math.abs(l - vor[k]) > 22) neu++; vor[k] = l; if (richtung[k] >= 0 && l > anker[k]) anker[k] = l; else if (richtung[k] <= 0 && l < anker[k]) anker[k] = l; else if (Math.abs(l - anker[k]) > 18) { richtung[k] = l > anker[k] ? 1 : -1; anker[k] = l; wechsel[k]++; } } if (i >= 0) { spruenge.push(neu / (B * H)); mittel.push(sum / (B * H)); }
    if (i % 20 === 0) await warten();
  }
  const sek = N / 60, karte = kx.createImageData(B, H); let zuviel = 0, hoechst = 0; for (let k = 0; k < B * H; k++) { const hz = wechsel[k] / 2 / sek; if (hz > 3) zuviel++; if (hz > hoechst) hoechst = hz; const g = vor[k] * 0.5; karte.data.set([hz > 3 ? 255 : g + hz * 30, hz > 3 ? 0 : g, hz > 3 ? 0 : g, 255], k * 4); } kx.putImageData(karte, 0, 0);
  const s = spruenge.map((x, i) => (x > 0.002 ? i : -1)).filter((i) => i >= 0); return { bilder, karte: klein.toDataURL('image/png'), zuviel: zuviel / (B * H), hoechst, spruenge: s, groesster: Math.max(...spruenge), name };
}
await mkdir(ordner, { recursive: true }); const t = await starte({ breite: 1280, hoehe: 720 }); let schlecht = 0;
try {
  for (const name of wahl ? wahl.split(',') : Object.keys(ORTE)) {
    const o = ORTE[name]; await t.oeffne('/?test=1&debug=1&start=ente&level=' + o.level + (tv ? '&tv=1' : '&stufe=hoch')); await t.bis('window.__spiel && window.__spiel.L && window.__spiel.zustand() === "spiel"', 60000); await warte(2500);
    const r = await t.js(`(${folge})(${JSON.stringify(o)}, '${name}')`), datei = (d, u) => writeFile(`${ordner}/${d}`, Buffer.from(u.split(',')[1], 'base64')); for (let i = 0; i < r.bilder.length; i++) await datei(`${name}-${String(i * 6).padStart(3, '0')}.jpg`, r.bilder[i]); await datei(`${name}-karte.png`, r.karte);
    const ab = r.spruenge.slice(1).map((x, i) => x - r.spruenge[i]).sort((a, b) => a - b); if (r.zuviel > 0.0005) schlecht++;
    console.log(`${name.padEnd(13)} flackert über 3/s: ${(r.zuviel * 100).toFixed(2)} % der Bildpunkte, schnellster ${r.hoechst.toFixed(1)}/s | sprunghafte Bilder: ${r.spruenge.length} von 240${ab.length ? ', üblicher Abstand ' + ab[Math.floor(ab.length / 2)] + ' Bilder' : ''}, größter Sprung ${(r.groesster * 100).toFixed(2)} % der Fläche`);
  }
} finally { console.log('Konsolenfehler: ' + t.fehler.length); for (const f of t.fehler.slice(0, 5)) console.log('  ' + f.slice(0, 400)); await t.ende(); }
process.exit(schlecht || t.fehler.length ? 1 : 0);

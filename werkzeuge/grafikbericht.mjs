// Messtabelle für docs/grafik/README.md aus den messwerte-Dateien von werkzeuge/blicke.mjs.
//   node werkzeuge/grafikbericht.mjs ZIEL.md vorher=ORDNER hoch=ORDNER geteilt=ORDNER ultra=ORDNER tvVorher=ORDNER tv=ORDNER laptop=ORDNER [kopf=DATEI.md]
// Je Level steht der schlechteste der Blicke. Fehlt ein Ordner, bleibt die Spalte leer. Hat eine Messung das Feld "tief" (schlechtester einzelner
// Wert aus mehreren Durchgängen, "fps" ist dann der Mittelwert), steht er in Klammern dahinter.
import fs from 'node:fs';
const [ziel, ...rest] = process.argv.slice(2), P = Object.fromEntries(rest.map((a) => [a.split('=')[0], a.split('=').slice(1).join('=')]));
const NAMEN = { hof: 'Mühlenhof', haus: 'Mühlenhaus', w1: 'Sonnenblumenfeld', w2: 'Riesen-Gemüsegarten', w3: 'Korallenriff', w4: 'Mango-Dschungel', w5: 'Piratenbucht', w6: 'Flüsterwald', w7: 'Gipfel-Alm', w8: 'Fuchsopolis', b1: 'Kikeriki-Kaiser', b2: 'Kartoffelkäfer-Panzer', b3: 'Mecha-Krake', b4: 'Affenkönig', b5: 'Kapitän Pelikan', b6: 'Uhu-Wächter', b7: 'Frost-Yeti', b8: 'Rotpelz, Finale', nordlicht: 'Strand von Nordlicht' };
const lese = (k) => { if (!P[k]) return {}; const o = {}; for (const f of fs.readdirSync(P[k]).filter((n) => /^messwerte.*\.json$/.test(n))) Object.assign(o, JSON.parse(fs.readFileSync(P[k] + '/' + f, 'utf8'))); return o; };
const D = Object.fromEntries(['vorher', 'hoch', 'geteilt', 'ultra', 'tvVorher', 'tv', 'laptop'].map((k) => [k, lese(k)])), min = (a) => (a ? Math.min(...a.map((m) => m.fps)) + (a.some((m) => m.tief) ? ' (' + Math.min(...a.map((m) => m.tief || m.fps)) + ')' : '') : '-'), rufe = (a) => (a ? Math.max(...a.map((m) => m.rufe)) + ' / ' + Math.max(...a.map((m) => m.dreiecke)).toLocaleString('de-DE') : '-');
let t = P.kopf ? fs.readFileSync(P.kopf, 'utf8').trimEnd() + '\n\n' : '';
t += '| Level | FPS vorher | FPS hoch | FPS hoch, geteilt | FPS ultra | TV vorher (Draw Calls / Dreiecke) | TV jetzt |\n|---|---|---|---|---|---|---|\n';
for (const [k, n] of Object.entries(NAMEN)) t += `| [${k} ${n}](${k}.jpg) | ${min(D.vorher[k])} | ${min(D.hoch[k])} | ${min(D.geteilt[k])} | ${min(D.ultra[k])} | ${rufe(D.tvVorher[k])} | ${rufe(D.tv[k])} |\n`;
if (D.laptop.laptop) t += `| Hof in laptop/ (Vergleich) | ${min(D.laptop.laptop)} | - | - | - | - | - |\n`;
fs.writeFileSync(ziel, t); console.log(t);

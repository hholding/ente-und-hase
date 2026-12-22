// Prüft ein Level: Der Bot holt jedes Ei nach seiner Lösung, allein und zu zweit.
//   node werkzeuge/pruefe.mjs w1 [--nur=3,4] [--wer=solo|duo] [--bild=ordner]
import { starte } from './browser.mjs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
const [level, ...rest] = process.argv.slice(2), an = (n) => { const a = rest.find((r) => r === '--' + n || r.startsWith('--' + n + '=')); return a ? a.split('=')[1] || '1' : null; };
const { default: loesung } = await import(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), 'loesungen', level + '.mjs')).href);
const nur = an('nur') ? an('nur').split(',') : null, t = await starte({}); let schlecht = 0;
try {
  await t.oeffne('/?test=1&debug=1&start=ente&stufe=tv&level=' + level + (loesung.frei !== false ? '&frei=1' : '')); await t.bis('window.__spiel && window.__spiel.zustand() === "spiel"', 40000);
  await t.js('import("/werkzeuge/bot.js").then(() => 1)');
  for (const wer of an('wer') ? [an('wer')] : ['solo', 'duo']) for (const [name, schritte] of Object.entries(loesung.wege)) {
    if (nur && !nur.includes(name)) continue; if (/!duo/.test(name) && wer === 'duo') continue; const nr = parseInt(name, 10);
    await t.js(`__spiel.speicher.stand.eier = ${JSON.stringify(loesung.eier || {})}; __spiel.speicher.stand.freunde = ${JSON.stringify(loesung.freunde || ['freund1', 'freund2', 'freund3', 'freund4', 'freund5'])}; __spiel.speicher.stand.bosse = ${JSON.stringify(loesung.bosse || [])}; __spiel.speicher.stand.gesehen = ${JSON.stringify(loesung.gesehen || [])}; 1`);
    const s = nr && !schritte.some((x) => x[0] === 'ei') ? [...schritte, ['ei', nr]] : schritte;
    const t0 = Date.now(), r = await t.js(`__bot.spiele(${JSON.stringify(s)}, { wer: '${wer}', level: '${level}', start: '${loesung.start || 'ente'}' })`);
    const hat = !nr || await t.js(`__spiel.speicher.hatEi(__spiel.L ? __spiel.L.welche : '', ${nr}) || (__spiel.speicher.stand.eier['${loesung.speicher || level}'] || []).includes(${nr})`);
    const ok = r.ok && hat; if (!ok) schlecht++; console.log((ok ? 'ok    ' : 'FEHLT ') + wer + ' ' + name + '  ' + Math.round(r.sek) + ' s Spielzeit, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s' + (ok ? '' : '\n        ' + (r.fehler || 'Ei nicht im Spielstand') + (r.log || []).map((l) => '\n          ' + l).join('')));
    if (!ok && an('bild')) { await t.js('__spiel.app.yawFest=undefined; __spiel.kamera.springe(); 1'); await new Promise((f) => setTimeout(f, 300)); await t.bild(an('bild') + '/' + level + '-' + wer + '-' + name + '.jpg'); await t.js('__spiel.app.yawFest=0; 1'); }
  }
} finally { console.log(schlecht ? schlecht + ' Wege klappen noch nicht' : 'Alle Wege klappen'); console.log('Konsolenfehler: ' + t.fehler.length); for (const f of t.fehler.slice(0, 5)) console.log('  ' + f.slice(0, 500)); await t.ende(); }
process.exitCode = schlecht || 0;

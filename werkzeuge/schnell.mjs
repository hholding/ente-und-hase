// Wie pruefe.mjs, aber ohne Browser (ohne.mjs): schnelle Probe beim Bauen, eine Welt in Sekunden.
//   node werkzeuge/schnell.mjs w1 [--nur=3,4] [--wer=solo|duo] [--spur]
import { ladeSpiel, fehlendeKlaenge, fehler, warnungen, WURZEL } from './ohne.mjs';
import { pathToFileURL } from 'node:url';
const [level, ...rest] = process.argv.slice(2), an = (n) => { const a = rest.find((r) => r === '--' + n || r.startsWith('--' + n + '=')); return a ? a.split('=')[1] || '1' : null; };
const { default: lo } = await import(pathToFileURL(WURZEL + '/werkzeuge/loesungen/' + level + '.mjs').href), nur = an('nur') ? an('nur').split(',') : null;
const S = await ladeSpiel('?test=1&debug=1&start=ente&stufe=tv&level=' + level + (lo.frei !== false ? '&frei=1' : '')); let schlecht = 0; const kopie = (o) => JSON.parse(JSON.stringify(o)); __bot.spur = !!an('spur');
for (const wer of an('wer') ? [an('wer')] : ['solo', 'duo']) for (const [name, schritte] of Object.entries(lo.wege)) {
  if (nur && !nur.includes(name) || /!duo/.test(name) && wer === 'duo') continue; const nr = parseInt(name, 10), st = S.speicher.stand;
  st.eier = kopie(lo.eier || {}); st.freunde = kopie(lo.freunde || ['freund1', 'freund2', 'freund3', 'freund4', 'freund5']); st.bosse = kopie(lo.bosse || []); st.gesehen = kopie(lo.gesehen || []);
  const t0 = Date.now(), r = await __bot.spiele(nr && !schritte.some((x) => x[0] === 'ei') ? [...schritte, ['ei', nr]] : schritte, { wer, level, start: lo.start || 'ente' }), hat = !nr || (st.eier[lo.speicher || level] || []).includes(nr) || (S.L && S.speicher.hatEi(S.L.welche, nr)), ok = r.ok && hat; if (!ok) schlecht++;
  try { S.rendere(0.5, 1 / 60); } catch (e) { fehler.push('Bild: ' + e.stack); }
  console.log((ok ? 'ok    ' : 'FEHLT ') + wer + ' ' + name + '  ' + Math.round(r.sek) + ' s Spielzeit, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s' + (ok ? '' : '\n        ' + (r.fehler || 'Ei nicht im Spielstand') + (/Cannot|not a function|undefined/.test(r.fehler || '') ? '\n' + r.stapel : '') + (r.log || []).map((l) => '\n          ' + l).join('')));
}
const k = fehlendeKlaenge(); if (k.length) console.log('Fehlende Klänge: ' + k.join(', ')); for (const w of [...new Set(warnungen)].slice(0, 5)) console.log('Warnung: ' + w.slice(0, 200));
console.log(schlecht ? schlecht + ' Wege klappen noch nicht' : 'Alle Wege klappen', '· Fehler: ' + fehler.length); for (const f of fehler.slice(0, 4)) console.log('  ' + f.slice(0, 600)); process.exit(schlecht || fehler.length ? 1 : 0);

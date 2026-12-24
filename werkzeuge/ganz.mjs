// Das ganze Spiel an einem Stück: Prolog, acht Welten mit allen Eiern und den fünf Freunden, acht Bosse, Hof-Eier, Finale, Abspann.
// Ein einziger Spielstand, der von null wächst. Jede Tür muss also wirklich aufgehen, alle Szenen laufen mit.
//   node werkzeuge/ganz.mjs solo|duo [--ohne] [--bis=w3] [--ab=w4] [--stufe=hoch]    --ohne: ohne Browser (ohne.mjs), zum schnellen Ausprobieren
// --ab überspringt den Anfang (Eier und Bosse davor gelten als geholt), nur zum Bauen. Der Beweis ist ein Lauf ohne --ab im Browser.
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
const [wer = 'solo', ...rest] = process.argv.slice(2), an = (n) => { const a = rest.find((r) => r === '--' + n || r.startsWith('--' + n + '=')); return a ? a.split('=')[1] || '1' : null; };
const hier = path.dirname(fileURLToPath(import.meta.url)), loesung = async (l) => (await import(pathToFileURL(path.join(hier, 'loesungen', l + '.mjs')).href)).default;
const HAUS = ['w4', 'w7', 'w8'], plan = [];
const eier = async (l) => { const lo = await loesung(l); for (const [name, s] of Object.entries(lo.wege)) { const nr = parseInt(name, 10); if (!nr || (wer === 'duo' && /!duo/.test(name))) continue; plan.push({ was: l + ' Ei ' + nr, level: l, start: lo.start, schritte: s.some((x) => x[0] === 'ei') ? s : [...s, ['ei', nr]], ei: [lo.speicher || l, nr] }); } };
plan.push({ was: 'Prolog', level: 'hof', schritte: [['ruhe'], ['zu', -18, -3], ['ruhe']] });
const FREUNDE = { w2: 'freund1', w3: 'freund4', w5: 'freund3', w6: 'freund5' }; // Mila (w4) kommt mit Ei 6 frei
for (let i = 1; i < 9; i++) {
  const w = 'w' + i;
  if (i === 8) { await eier('hof'); await eier('haus'); }
  plan.push({ was: 'Tür nach ' + w, level: 'hof', schritte: HAUS.includes(w) ? [['tor', 'haus'], ['tor', w]] : [['tor', w]], marke: w });
  if (FREUNDE[w]) plan.push({ was: 'Freund in ' + w + ' befreien', level: w, schritte: [['kaefig', FREUNDE[w]]] });
  await eier(w);
  const b = await loesung('b' + i), kampf = b.wege[12];
  plan.push({ was: 'Boss ' + i, level: w, schritte: [['tor', 'b' + i], ...kampf, ['ruhe']], ei: [w, 12], boss: w });
}
const auftrag = { wer, plan: plan.slice(an('ab') ? plan.findIndex((p) => p.marke === an('ab')) : 0, an('bis') ? plan.findIndex((p) => p.was === 'Boss ' + an('bis').slice(1)) + 1 : undefined), ab: an('ab') ? +an('ab').slice(1) : 0 };

// Läuft im Spiel selbst (Browser oder Node)
async function einer(p, wer) {
  const S = window.__spiel, st = S.speicher.stand; let r;
  for (let v = 1; v < 4; v++) {
    r = await window.__bot.spiele(p.schritte, { wer, level: p.level, start: p.start || 'ente', szenen: true });
    r.ok = r.ok && (!p.ei || (st.eier[p.ei[0]] || []).includes(p.ei[1])) && (!p.boss || st.bosse.includes(p.boss)); r.versuch = v; if (r.ok) break; r.erster = r.erster || r.fehler;
  }
  return { ok: r.ok, sek: r.sek, versuch: r.versuch, fehler: r.fehler || r.erster, eier: S.speicher.gesamt(), bosse: st.bosse.length, freunde: st.freunde.length, zustand: S.zustand() };
}
function vorgeben(ab) { const st = window.__spiel.speicher.stand; st.freunde = ['', 'freund1', 'freund4', 'freund2', 'freund3', 'freund5'].slice(1, Math.max(1, ab - 1)); for (let i = 1; i < ab; i++) { st.bosse.push('w' + i); st.eier['w' + i] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]; } st.gesehen.push('szene:prolog', 'szene:intro', 'hof:aufbruch'); }

let S = null, t = null, fehler, js, schlecht = 0, sek = 0, letzter = null; const t0 = Date.now();
if (an('ohne')) { const o = await import('./ohne.mjs'); S = await o.ladeSpiel('?test=1&debug=1&start=ente&stufe=' + (an('stufe') || 'tv') + '&level=hof'); fehler = o.fehler; js = (fn, ...a) => fn(...a); }
else { const { starte } = await import('./browser.mjs'); t = await starte({}); fehler = t.fehler; await t.oeffne('/?test=1&debug=1&stufe=' + (an('stufe') || 'tv')); await t.bis('window.__spiel && window.__spiel.zustand() === "start"', 40000); await t.js('import("/werkzeuge/bot.js").then(() => 1)'); js = (fn, ...a) => t.js('(' + fn + ')(' + a.map((x) => JSON.stringify(x)).join(',') + ')'); }
try {
  await js(() => { const s = window.__spiel.speicher.stand; s.eier = {}; s.freunde = []; s.bosse = []; s.gesehen = []; return 1; });
  if (auftrag.ab) await js(vorgeben, auftrag.ab);
  for (const p of auftrag.plan) {
    const r = await js(einer, p, wer); letzter = r; sek += r.sek; if (!r.ok) schlecht++;
    console.log((r.ok ? 'ok    ' : 'FEHLT ') + p.was + '  ' + Math.round(r.sek) + ' s' + (r.versuch > 1 ? '  (Versuch ' + r.versuch + ')' : '') + '  Eier ' + r.eier + ', Bosse ' + r.bosse + (r.ok && r.versuch < 2 ? '' : '\n        ' + String(r.fehler).slice(0, 260)));
    if (fehler.length > 5) break;
  }
  if (letzter && !an('bis')) {
    const e = await js(async () => { const S = window.__spiel; S.halte(false); for (let i = 0; i < 400 && S.zustand() !== 'abspann'; i++) await new Promise((r) => setTimeout(r, 25)); const da = S.zustand() === 'abspann', text = da ? document.getElementById('abspann').textContent || '' : ''; if (da) window.__abspann = 1; return { da, text: String(text).replace(/\s+/g, ' ').slice(0, 260), eier: S.speicher.gesamt(), bosse: S.speicher.stand.bosse.length, freunde: S.speicher.stand.freunde.length }; });
    if (!e.da) schlecht++; console.log((e.da ? 'ok    ' : 'FEHLT ') + 'Abspann  Eier ' + e.eier + ' von 120, Bosse ' + e.bosse + ', Freunde ' + e.freunde + '\n        ' + e.text);
    if (t && an('bild')) await t.bild(an('bild') + '/abspann-' + wer + '.jpg');
  }
} finally {
  console.log((schlecht ? schlecht + ' Stellen klappen nicht' : 'DURCHGESPIELT') + ' (' + wer + (t ? ', Browser' : ', ohne Browser') + ') · ' + Math.round(sek / 60) + ' min Spielzeit in ' + Math.round((Date.now() - t0) / 1000) + ' s · Konsolenfehler: ' + fehler.length);
  for (const f of fehler.slice(0, 5)) console.log('  ' + String(f).slice(0, 500)); if (t) await t.ende(); process.exit(schlecht || fehler.length ? 1 : 0);
}

// Ruckler suchen: Die Figuren wandern von Ei zu Ei durch ein Level, der Flugschreiber (?flug=1) hält jedes Bild fest, dann kommt die Auswertung.
//   EH_MESSUNG=1 node werkzeuge/ruckler.mjs ORDNER [hof,haus,w4] [--2] [--sek=40] [--tv]
// --2: geteiltes Bild (die Figuren laufen weit auseinander).
// Mit EH_WURZEL=<alter Stand> läuft es auch ohne eingebauten Flugschreiber. Zum Vergleichen zweier Stände immer --gleich: Dann misst in beiden dieselbe Uhr von außen.
import { mkdir, writeFile } from 'node:fs/promises';
import { starte, warte } from './browser.mjs'; import { werteAus, schreibe } from './flugbericht.mjs';
const rest = process.argv.slice(2), an = (n) => { const a = rest.find((r) => r === '--' + n || r.startsWith('--' + n + '=')); return a ? a.split('=')[1] || '1' : null; }, [ordner, liste = 'hof,haus,w4,w5,w8'] = rest.filter((r) => !r.startsWith('--')), sek = +(an('sek') || 40); if (!ordner) { console.log('ORDNER fehlt'); process.exit(1); }
async function wandere(sek) { // läuft in der Seite
  const S = window.__spiel, W = S.L.welt, bild = () => new Promise((r) => requestAnimationFrame(r)); S.app.ohneSzenen = true; S.ohneBlick(); const orte = (S.L.level.eier || []).filter((e) => typeof e.x === 'number').map((e) => [e.x, e.z]), st = W.start.ente; if (orte.length < 3) orte.push([st.x + 7, st.z - 5], [st.x - 6, st.z - 7], [st.x, st.z + 3]);
  let F = window.__flug; if (!F) { // Uhr von außen: misst alten und neuen Stand auf genau dieselbe Art
    const l = [], i = S.renderer.info, gl = S.renderer.getContext(), uhr = gl.getExtension('EXT_disjoint_timer_query_webgl2'), offen = [], echt = window.requestAnimationFrame.bind(window), c = S.renderer.domElement; let v = null, t0 = 0, skript = 0, frage = null, akt = null;
    window.requestAnimationFrame = (f) => echt((t) => { const a = performance.now(); f(t); skript += performance.now() - a; }); const lese = () => ({ shader: i.programs.length, geo: i.memory.geometries, tex: i.memory.textures }); const n = () => { const t = performance.now(), s = lese(); if (frage) { gl.endQuery(uhr.TIME_ELAPSED_EXT); offen.push({ q: frage, b: akt }); frage = null; } while (offen.length && gl.getQueryParameter(offen[0].q, gl.QUERY_RESULT_AVAILABLE)) { const o = offen.shift(); if (o.b) o.b.gpu = gl.getQueryParameter(o.q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(o.q); }
      if (akt) { akt.ganz = t - t0; akt.t = t; akt.skript = skript; akt.shader = s.shader - v.shader; akt.geo = s.geo - v.geo; akt.tex = s.tex - v.tex; akt.breit = c.width; akt.geteilt = !!(S.teilung && S.teilung.anteil > 0.9); l.push(akt); } akt = { logik: 0, zeichnen: 0, gpu: null, rufe: 0, level: S.L ? S.L.name : '' };
      skript = 0; v = s; t0 = t; if (uhr && offen.length < 8) { frage = gl.createQuery(); gl.beginQuery(uhr.TIME_ELAPSED_EXT, frage); } echt(n); }; echt(n); F = { bilder: l, daten: () => ({ groesse: [c.width, c.height], gpuUhr: !!uhr, bilder: l }) }; }
  const alle = [], G = S.aktive.map((a, i) => ({ f: a.spieler, x: st.x + i * 2, z: st.z, nr: Math.floor(i * orte.length / 2) })); let letzt = -1; const t0 = performance.now(); let vor = t0;
  while (performance.now() - t0 < sek * 1000) { await bild(); const n = performance.now(), dt = Math.min(0.05, (n - vor) / 1000); vor = n; for (const g of G) { const o = orte[g.nr % orte.length], dx = o[0] - g.x, dz = o[1] - g.z, l = Math.hypot(dx, dz); if (l < 0.5) { g.nr++; continue; } g.x += dx / l * Math.min(l, 6 * dt); g.z += dz / l * Math.min(l, 6 * dt); const y = W.hoeheBei(g.x, g.z); g.f.setze(g.x, (y === -Infinity ? 1 : Math.max(y, -1)) + 0.1, g.z); }
    for (const b of F.bilder) if (b.t > letzt && b.ganz > 0) { alle.push(b); letzt = b.t; } }
  return { ...F.daten(), bilder: alle.filter((b) => b.t - alle[0].t > 2500) }; // die ersten Sekunden (Laden, Formen aus dem Hintergrund) stehen getrennt in der Datei
}
await mkdir(ordner, { recursive: true }); let fehler = 0;
for (const l of liste.split(',')) {
  const t = await starte({ breite: 1920, hoehe: 1080 }); try {
    await t.oeffne(`/?test=1${an('gleich') ? '' : '&flug=1'}&start=${an('2') ? '2' : 'ente'}&frei=1&level=${l}${an('tv') ? '&tv=1' : '&stufe=hoch'}`); await t.bis('window.__spiel && window.__spiel.L && window.__spiel.zustand() === "spiel"', 60000); await warte(1500);
    const d = await t.js(`(${wandere})(${sek})`), name = `${l}${an('2') ? '-2' : ''}`; await writeFile(`${ordner}/flug-${name}.json`, JSON.stringify(d)); schreibe(name, werteAus(d)); const breit = {}; for (const b of d.bilder) if (b.breit) breit[b.breit] = (breit[b.breit] || 0) + 1; if (Object.keys(breit).length) console.log('  Breite des Bildes: ' + Object.entries(breit).map(([b, z]) => b + ' px ' + Math.round(z / d.bilder.length * 100) + ' %').join(', '));
  } finally { fehler += t.fehler.length; for (const f of t.fehler.slice(0, 4)) console.log('  Konsole: ' + f.slice(0, 300)); await t.ende(); }
}
console.log('\nKonsolenfehler: ' + fehler); process.exit(fehler ? 1 : 0);

// Ruckler suchen: Die Figuren wandern von Ei zu Ei durch ein Level, der Flugschreiber (?flug=1) hält jedes Bild fest, dann kommt die Auswertung.
//   EH_MESSUNG=1 node werkzeuge/ruckler.mjs ORDNER [hof,haus,w4] [--2] [--alt=schatten] [--sek=40] [--tv]
// --2: geteiltes Bild (die Figuren laufen weit auseinander). --alt: einen Verdächtigen auf den alten Weg schalten und vergleichen.
// Mit EH_WURZEL=<alter Stand> läuft es auch ohne eingebauten Flugschreiber, dann nur mit Bildzeiten, Shadern, Formen und Texturen.
import { mkdir, writeFile } from 'node:fs/promises';
import { starte, warte } from './browser.mjs'; import { werteAus, schreibe } from './flugbericht.mjs';
const rest = process.argv.slice(2), an = (n) => { const a = rest.find((r) => r === '--' + n || r.startsWith('--' + n + '=')); return a ? a.split('=')[1] || '1' : null; }, [ordner, liste = 'hof,haus,w4,w5,w8'] = rest.filter((r) => !r.startsWith('--')), sek = +(an('sek') || 40); if (!ordner) { console.log('ORDNER fehlt'); process.exit(1); }
async function wandere(sek) { // läuft in der Seite
  const S = window.__spiel, W = S.L.welt, bild = () => new Promise((r) => requestAnimationFrame(r)); S.app.ohneSzenen = true; S.ohneBlick(); const orte = (S.L.level.eier || []).filter((e) => typeof e.x === 'number').map((e) => [e.x, e.z]), st = W.start.ente; if (orte.length < 3) orte.push([st.x + 7, st.z - 5], [st.x - 6, st.z - 7], [st.x, st.z + 3]);
  let F = window.__flug; if (!F) { const l = [], i = S.renderer.info; let v = null, t0 = 0; const lese = () => ({ shader: i.programs.length, geo: i.memory.geometries, tex: i.memory.textures }); const n = (t) => { const s = lese(); if (v) l.push({ t, ganz: t - t0, logik: 0, zeichnen: 0, skript: 0, gpu: null, rufe: 0, shader: s.shader - v.shader, geo: s.geo - v.geo, tex: s.tex - v.tex, level: S.L ? S.L.name : '' }); v = s; t0 = t; requestAnimationFrame(n); }; requestAnimationFrame(n); F = { bilder: l, daten: () => ({ bilder: l }) }; }
  const alle = [], G = S.aktive.map((a, i) => ({ f: a.spieler, x: st.x + i * 2, z: st.z, nr: Math.floor(i * orte.length / 2) })); let letzt = -1; const t0 = performance.now(); let vor = t0;
  while (performance.now() - t0 < sek * 1000) { await bild(); const n = performance.now(), dt = Math.min(0.05, (n - vor) / 1000); vor = n; for (const g of G) { const o = orte[g.nr % orte.length], dx = o[0] - g.x, dz = o[1] - g.z, l = Math.hypot(dx, dz); if (l < 0.5) { g.nr++; continue; } g.x += dx / l * Math.min(l, 6 * dt); g.z += dz / l * Math.min(l, 6 * dt); const y = W.hoeheBei(g.x, g.z); g.f.setze(g.x, (y === -Infinity ? 1 : Math.max(y, -1)) + 0.1, g.z); }
    for (const b of F.bilder) if (b.t > letzt && b.ganz > 0) { alle.push(b); letzt = b.t; } }
  return { ...F.daten(), bilder: alle.filter((b) => b.t - alle[0].t > 2500) }; // die ersten Sekunden (Laden, Formen aus dem Hintergrund) stehen getrennt in der Datei
}
await mkdir(ordner, { recursive: true }); let fehler = 0;
for (const l of liste.split(',')) {
  const t = await starte({ breite: 1920, hoehe: 1080 }); try {
    await t.oeffne(`/?test=1&flug=1&start=${an('2') ? '2' : 'ente'}&frei=1&level=${l}${an('alt') ? '&alt=' + an('alt') : ''}${an('tv') ? '&tv=1' : '&stufe=hoch'}`); await t.bis('window.__spiel && window.__spiel.L && window.__spiel.zustand() === "spiel"', 60000); await warte(1500);
    const d = await t.js(`(${wandere})(${sek})`), name = `${l}${an('2') ? '-2' : ''}${an('alt') ? '-alt-' + an('alt') : ''}`; await writeFile(`${ordner}/flug-${name}.json`, JSON.stringify(d)); schreibe(name, werteAus(d));
  } finally { fehler += t.fehler.length; for (const f of t.fehler.slice(0, 4)) console.log('  Konsole: ' + f.slice(0, 300)); await t.ende(); }
}
console.log('\nKonsolenfehler: ' + fehler); process.exit(fehler ? 1 : 0);

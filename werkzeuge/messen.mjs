// Messtabelle: je Level die Draw Calls am Fernseher im geteilten Bild und die Bildrate am Laptop (Stufe "hoch", 1920x1080).
//   EH_MESSUNG=1 node werkzeuge/messen.mjs [w1,w2,...] [--nur=tv|laptop|hof3d] [--sek=2.5]
// Die Figuren stehen nacheinander an mehreren Eiern weit auseinander, gezählt wird der schlechteste Wert.
// "hof3d" ist die eigene Laptop-Version (laptop/). Bildraten zählen nur auf ruhigem Rechner.
import { starte, warte } from './browser.mjs';
const rest = process.argv.slice(2), an = (n) => { const a = rest.find((r) => r.startsWith('--' + n + '=')); return a ? a.split('=')[1] : null; }, nur = an('nur'), sek = +(an('sek') || 2.5);
const liste = (rest.find((r) => !r.startsWith('--')) || 'hof,haus,w1,w2,w3,w4,w5,w6,w7,w8,b1,b2,b3,b4,b5,b6,b7,b8,nordlicht').split(','), werte = {}; let fehler = 0;
// Läuft in der Seite: Figuren an n Stellen setzen, je Stelle "sek" Sekunden Bilder zählen
async function messe(level, zwei, sek, n) {
  const S = window.__spiel; S.app.ohneSzenen = true; await S.starte(zwei ? '2' : 'ente', level); S.ohneBlick(); const bild = () => new Promise((r) => requestAnimationFrame(r)), W = S.L.welt, st = W.start;
  for (let i = 0; i < 20; i++) await bild();
  const orte = [[st.ente.x, st.ente.z, null], ...(S.L.level.eier || []).filter((e) => typeof e.x === 'number').map((e) => [e.x, e.z, e.y === undefined ? null : e.y])]; if (orte.length < 3) orte.push([st.ente.x + 9, st.ente.z - 9, null], [st.ente.x - 9, st.ente.z - 6, null]);
  const erg = { rufe: 0, dreiecke: 0, fps: 999, geteilt: 0, ort: null, langsam: 0, bilder: 0 }, schritt = Math.max(1, Math.floor(orte.length / n));
  for (let i = 0; i < orte.length; i += schritt) {
    const a = orte[i]; let b = orte[(i + Math.floor(orte.length / 2)) % orte.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 16) b = orte.slice().sort((p, q) => Math.hypot(q[0] - a[0], q[1] - a[1]) - Math.hypot(p[0] - a[0], p[1] - a[1]))[0];
    const setz = (f, o) => { const y = o[2] === null ? W.hoeheBei(o[0], o[1]) : o[2]; f.setze(o[0], y === -Infinity ? 1 : y + 0.1, o[1]); }, F = S.aktive.map((x) => x.spieler); const halt = () => { setz(F[0], a); if (F[1]) setz(F[1], b); };
    halt(); S.kamera.springe(); for (let t0 = performance.now(); performance.now() - t0 < (zwei ? 1300 : 700);) { halt(); await bild(); }
    let t0 = performance.now(), vor = t0, z = 0; while (performance.now() - t0 < sek * 1000) { halt(); await bild(); const t = performance.now(); if (t - vor > 40) erg.langsam++; vor = t; z++; const r = S.renderer.info.render; if (r.calls > erg.rufe) { erg.rufe = r.calls; erg.dreiecke = r.triangles; erg.ort = a.slice(0, 2); } }
    const fps = z / (performance.now() - t0) * 1000; erg.fps = Math.min(erg.fps, fps); erg.bilder += z; if (zwei && S.teilung.anteil > 0.9) erg.geteilt++; erg.stellen = (erg.stellen || 0) + 1;
  }
  return erg;
}
for (const art of ['tv', 'laptop']) {
  if (nur && nur !== art) continue; const t = await starte({ breite: 1920, hoehe: 1080 });
  try {
    await t.oeffne('/?debug=1&test=1&start=2&level=haus' + (art === 'tv' ? '&tv=1' : '')); await t.bis('window.__spiel && window.__spiel.L && window.__spiel.zustand() === "spiel"', 40000);
    for (const l of liste) { const r = await t.js(`(${messe})('${l}', ${art === 'tv'}, ${art === 'tv' ? 0.5 : sek}, ${art === 'tv' ? 7 : 4})`); (werte[l] = werte[l] || {})[art] = r; console.log(art, l, JSON.stringify(r)); }
  } finally { fehler += t.fehler.length; for (const f of t.fehler.slice(0, 4)) console.log('  ' + f.slice(0, 300)); await t.ende(); }
}
if (!nur || nur === 'hof3d') {
  const t = await starte({ breite: 1920, hoehe: 1080 });
  try {
    await t.oeffne('/laptop/?debug=1&start=ente'); await t.bis('window.__laptop && document.readyState === "complete"', 60000); await warte(6000);
    const r = await t.js(`(async () => { let z = 0, vor = performance.now(), lang = 0; const t0 = vor; while (performance.now() - t0 < 8000) { await new Promise((r) => requestAnimationFrame(r)); const t = performance.now(); if (t - vor > 20) lang++; vor = t; z++; } const g = __laptop.renderer.getSize(new __laptop.THREE.Vector2()); return { fps: z / 8, langsam: lang, bild: g.x + 'x' + g.y, pixel: __laptop.renderer.getPixelRatio() }; })()`);
    console.log('laptop/', JSON.stringify(r)); werte.hof3d = r; await t.bild((an('bild') || '.ehmess') + '.jpg');
  } finally { fehler += t.fehler.length; for (const f of t.fehler.slice(0, 4)) console.log('  ' + f.slice(0, 300)); await t.ende(); }
}
console.log('\n| Level | Draw Calls TV, geteilt | Dreiecke TV | FPS Laptop 1920x1080 | Draw Calls Laptop |\n|---|---|---|---|---|');
for (const l of liste) { const w = werte[l] || {}; console.log(`| ${l} | ${w.tv ? w.tv.rufe : '-'} | ${w.tv ? w.tv.dreiecke.toLocaleString('de-DE') : '-'} | ${w.laptop ? Math.round(w.laptop.fps) : '-'} | ${w.laptop ? w.laptop.rufe : '-'} |`); }
if (werte.hof3d) console.log(`| laptop/ | - | - | ${Math.round(werte.hof3d.fps)} | - |`); console.log('Konsolenfehler: ' + fehler);

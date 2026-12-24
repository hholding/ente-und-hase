// Vergleichsbilder und Messwerte: je Level dieselben 4 Kamerablicke in 1920x1080, dazu Bildrate und Zeit auf dem Grafikchip.
//   node werkzeuge/blicke.mjs ORDNER [w1,w2,...] [--stufe=tv|hoch|ultra] [--messen] [--geteilt] [--tv] [--nvidia] [--wurzel=PFAD] [--blick=1,3] [--png] [--datei=ANDERE.json]
//   node werkzeuge/blicke.mjs ORDNER --finde [level]     Blicke neu suchen (schreibt werkzeuge/blicke.json)
//   node werkzeuge/blicke.mjs ORDNER --laptop            vier Blicke vom Hof in laptop/
// Die Blicke stehen in blicke.json: figur [x, y, z, Grad] und kamera [x, y, z, zielX, zielY, zielZ]. --wurzel misst einen anderen Stand des Repos.
// --messen: ohne Bildraten-Grenze, beim ersten Blick nach 5 s Einschwingen, zwischen den Messungen gebremst, damit der Rechner nicht heißläuft und drosselt; "gpu" ist die Zeit eines Bildes auf dem Grafikchip in Millisekunden.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const [ordner, ...rest] = process.argv.slice(2), an = (n) => { const a = rest.find((r) => r === '--' + n || r.startsWith('--' + n + '=')); return a ? a.split('=').slice(1).join('=') || '1' : null; };
if (an('wurzel')) process.env.EH_WURZEL = path.resolve(an('wurzel'));
if (an('nvidia')) process.env.EH_GPU = 'stark';
if (an('messen')) process.env.EH_FREI = '1';
const { starte, warte } = await import('./browser.mjs');
const DATEI = an('datei') || path.join(path.dirname(fileURLToPath(import.meta.url)), 'blicke.json'), ALLE = 'hof,haus,w1,w2,w3,w4,w5,w6,w7,w8,b1,b2,b3,b4,b5,b6,b7,b8,nordlicht';
let B = {}; try { B = JSON.parse(await readFile(DATEI, 'utf8')); } catch (e) { /* noch keine */ }
const liste = (rest.find((r) => !r.startsWith('--')) || ALLE).split(','), nur = an('blick') ? an('blick').split(',').map(Number) : null, endung = an('png') ? 'png' : 'jpg', gemessen = {};
await mkdir(ordner, { recursive: true });
const CHIP = `(() => { const g = (window.__spiel || window.__laptop).renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unbekannt'; })()`;

// In der Seite: n Bilder zählen und die Zeit auf dem Grafikchip messen
async function misst(sek) {
  const S = window.__spiel || window.__laptop, g = S.renderer.getContext(), ext = g.getExtension('EXT_disjoint_timer_query_webgl2'), bild = () => new Promise((r) => requestAnimationFrame(r));
  const zeiten = [], offen = []; for (let i = 0; i < 12; i++) await bild(); const t0 = performance.now(); let n = 0, vor = t0, lang = 0; const alle = [];
  while (performance.now() - t0 < sek * 1000) {
    let q = null; if (ext && !offen.length) { q = g.createQuery(); g.beginQuery(ext.TIME_ELAPSED_EXT, q); } await bild(); if (q) { g.endQuery(ext.TIME_ELAPSED_EXT); offen.push(q); }
    if (offen.length && g.getQueryParameter(offen[0], g.QUERY_RESULT_AVAILABLE)) { const r = offen.shift(); if (!g.getParameter(ext.GPU_DISJOINT_EXT)) zeiten.push(g.getQueryParameter(r, g.QUERY_RESULT) / 1e6); g.deleteQuery(r); }
    const t = performance.now(); alle.push(t - vor); if (t - vor > 16.9) lang++; vor = t; n++;
  }
  zeiten.sort((a, b) => a - b); alle.sort((a, b) => a - b); const r = S.renderer.info.render;
  return { fps: Math.round(n / (performance.now() - t0) * 1000), p95: +alle[Math.floor(alle.length * 0.95)].toFixed(1), gpu: zeiten.length ? +zeiten[zeiten.length >> 1].toFixed(1) : null, langsam: +(lang / n * 100).toFixed(1), rufe: r.calls, dreiecke: r.triangles };
}
// In der Seite: Figuren hinstellen, Kamera fest, Welt ein Stück laufen lassen
async function stelle(b, geteilt) {
  const S = window.__spiel, F = S.k.figuren, [x, y, z, w] = b.figur, W = w * Math.PI / 180; S.ohneBlick(); S.app.freieKamera = geteilt ? null : b.kamera;
  const setz = (f, px, py, pz) => { const h = py === null ? S.L.welt.hoeheBei(px, pz) : py; f.setze(px, h + 0.02, pz); f.blick = W; };
  setz(F[0], x - Math.cos(W) * 0.7, y, z + Math.sin(W) * 0.7);
  if (F[1]) { if (geteilt) { const o = (window.__blicke || []).map((q) => q.figur).sort((p, q) => Math.hypot(q[0] - x, q[2] - z) - Math.hypot(p[0] - x, p[2] - z))[0] || [x + 18, null, z]; setz(F[1], o[0], o[1], o[2]); } else setz(F[1], x + Math.cos(W) * 0.7, y, z - Math.sin(W) * 0.7); }
  if (geteilt) S.app.kameraSprung(); for (const f of F) { f.schutz = 99; f.blinken = 0; } for (let i = 0; i < 6; i++) await new Promise((r) => requestAnimationFrame(r));
  // Nordlicht: Wetter einstellen. see: { stufe, sturm, nacht, welle: so weit draußen (z) ist die siebte Welle gerade, tee: beide sitzen in der Kate }
  if (b.see && S.k.nordsee) { const N = S.k.nordsee, M = N.meer; N.stufe = b.see.stufe; N.sturm = M.sturm = b.see.sturm; N.nacht = b.see.nacht || 0; if (N.stufe === 5) S.k.setze('polarlicht', true); if (b.see.welle) for (let i = 0; i < 9000; i++) { M.step(1 / 60); const g = M.kaemme.find((q) => q.t >= 0 && q.gross); if (g && Math.abs(M.kammZ(g) - b.see.welle) < 0.2) break; }
    if (b.see.tee && !geteilt) for (const [i, f] of F.entries()) { const p = N.kate.S.plaetze[i]; f.setze(p.x, p.y, p.z); N.kate.nutze(f); Object.assign(p, { stand: 3, menge: 1, sahneT: 2.4, tt: 9 }); } }
  return 1;
}
const AUS = `document.head.insertAdjacentHTML('beforeend','<style>#banner,#raumecke,#hilfe,#pauseknopf,#debug,#herzanzeige,#zaehler,#boss,#bossbalken,#hinweise,.hinweis,.blase,#blasen,#anzeige,#herzen{visibility:hidden!important}</style>');1`;

if (an('laptop')) {
  const t = await starte({ breite: 1920, hoehe: 1080 });
  try {
    for (const [i, b] of B.laptop.entries()) {
      if (nur && !nur.includes(i + 1)) continue;
      await t.oeffne('/laptop/?debug=1&spieler=ente'); await t.bis('window.__laptop && document.readyState === "complete"', 60000); await warte(2500);
      for (let j = 0; j < 160 && (j < 12 || await t.js(`!document.getElementById('szene').hidden`)); j++) { await t.tippe('KeyE', 60); await warte(180); } // die Nachtszene am Anfang wegklicken: verglichen wird der Hof am Tag
      await warte(1500); await t.js(AUS); if (!i) console.log('Szene vorbei:', await t.js(`document.getElementById('szene').hidden`));
      await t.js(`(() => { const L = __laptop, k = ${JSON.stringify(b)}, r = L.buehne.render; L.buehne.render = (...a) => { r(...a); if (k.kamera) { L.camera.position.set(k.kamera[0], k.kamera[1], k.kamera[2]); L.camera.lookAt(k.kamera[3], k.kamera[4], k.kamera[5]); L.camera.updateMatrixWorld(); } }; return 1; })()`);
      await warte(900); const m = an('messen') ? await t.js(`(${misst})(3)`) : null; await t.bild(`${ordner}/laptop-${i + 1}.${endung}`, { q: 90 }); console.log('laptop', b.name, m ? JSON.stringify(m) : '', i ? '' : await t.js(CHIP)); if (m) (gemessen.laptop = gemessen.laptop || []).push(m);
    }
  } finally { await t.ende(); }
} else {
  const t = await starte({ breite: 1920, hoehe: 1080 });
  try {
    const q = ['debug=1', 'test=1', 'q=high', 'frei=1', 'eier=4', 'start=' + (an('geteilt') ? '2' : 'ente'), 'level=' + liste[0]]; if (an('tv')) { q.push('tv=1'); q.splice(2, 1); } if (an('stufe')) q.push('stufe=' + an('stufe'));
    await t.oeffne('/?' + q.join('&')); await t.bis('window.__spiel && window.__spiel.L && window.__spiel.zustand() === "spiel"', 60000); await t.js(AUS); if (an('geteilt')) await t.js(`__spiel.speicher.einstellungen.kamera = 'dreht'; 1`); /* die ruhige Kamera teilt später und in Arenen gar nicht: Gemessen wird der schwerere Fall */ if (an('messen')) await t.js('{ const roh = window.requestAnimationFrame.bind(window); window.__pause = 30; window.requestAnimationFrame = (f) => window.__pause ? setTimeout(() => roh(f), window.__pause) : roh(f); }'); console.log('Grafikchip:', await t.js(CHIP)); const FERTIG = '!(__spiel.app.schoen && __spiel.app.schoen.offen) || __spiel.app.schoen.offen() === 0'; // die gröberen Formen für die Ferne sind ausgerechnet
    for (const l of liste) {
      if (l !== liste[0]) await t.js(`__spiel.app.freieKamera=null; __spiel.app.ohneSzenen=true; __spiel.starte('${an('geteilt') ? '2' : 'ente'}','${l}').then(() => 1)`); await warte(1200); await t.bis(FERTIG, 30000); await warte(300);
      if (an('finde')) B[l] = await t.js(`(${finde})()`);
      await t.js(`window.__blicke=${JSON.stringify(B[l])}`);
      for (const [i, b] of (B[l] || []).entries()) {
        if (nur && !nur.includes(i + 1)) continue; await t.js(`(${stelle})(${JSON.stringify(b)}, ${!!an('geteilt')})`); await warte(!i && an('messen') ? 5000 : 1000); if (an('messen')) { await t.js('window.__pause = 0'); await warte(900); } // nach dem Laden schwingt sich der Grafiktreiber erst ein
        const m = an('messen') ? await t.js(`(${misst})(2)`) : null, s = await t.js('window.__pause = 30, ({rufe: __spiel.renderer.info.render.calls, dreiecke: __spiel.renderer.info.render.triangles})');
        await t.bild(`${ordner}/${l}-${i + 1}.${endung}`, { q: 90 }); console.log(l, i + 1, b.name, JSON.stringify(m || s)); (gemessen[l] = gemessen[l] || []).push(m || s);
      }
    }
    if (an('finde')) await writeFile(DATEI, '{\n' + Object.entries(B).map(([k, v]) => ' ' + JSON.stringify(k) + ': [\n  ' + v.map((x) => JSON.stringify(x)).join(',\n  ') + '\n ]').join(',\n') + '\n}\n');
  } finally { console.log('Konsolenfehler:', t.fehler.length); for (const f of t.fehler.slice(0, 6)) console.log('  ', f.slice(0, 900)); for (const m of t.meldungen.filter((x) => /^warn/.test(x)).slice(0, 5)) console.log('  ', m.slice(0, 400)); await t.ende(); }
}
const ablage = `${ordner}/messwerte${an('geteilt') ? '-geteilt' : ''}${an('laptop') ? '-laptop' : ''}${an('nvidia') ? '-stark' : ''}.json`; let alt = {}; try { alt = JSON.parse(await readFile(ablage, 'utf8')); } catch { /* noch keine da */ } // Läufe mit einzelnen Leveln ergänzen die Datei
if (Object.keys(gemessen).length) await writeFile(ablage, JSON.stringify({ ...alt, ...gemessen }, null, 1));

// In der Seite: Blicke vorschlagen. 1 = Spielkamera am Start, dazu die Spielkamera an drei Eiern, die weit auseinander liegen
async function finde() {
  const S = window.__spiel, W = S.L.welt, L = S.L.level, st = W.start.ente, bild = () => new Promise((r) => requestAnimationFrame(r)), erg = [], runde = (v) => Math.round(v * 100) / 100;
  const orte = [{ name: 'start', x: (W.start.ente.x + W.start.hase.x) / 2, z: st.z, y: null, w: (st.blick === undefined ? Math.PI : st.blick) }], eier = (L.eier || []).filter((e) => typeof e.x === 'number');
  while (orte.length < 4 && eier.length) { let best = null, d0 = -1; for (const e of eier) { const d = Math.min(...orte.map((o) => Math.hypot(o.x - e.x, o.z - e.z))); if (d > d0) { d0 = d; best = e; } } eier.splice(eier.indexOf(best), 1); orte.push({ name: best.name, x: best.x, z: best.z + 1.2, y: best.y === undefined ? null : best.y, w: Math.PI }); }
  while (orte.length < 4) { const n = orte.length; orte.push({ name: 'rand' + n, x: [0, 9, -9, 0][n], z: [0, 4, -4, -8][n], y: null, w: [0, -1.2, 2, Math.PI][n] }); }
  for (const o of orte) { const y = o.y === null ? W.hoeheBei(o.x, o.z) : o.y; for (const f of S.k.figuren) { f.setze(o.x, y + 0.1, o.z); f.blick = o.w; } S.app.freieKamera = null; S.kamera.yaw = o.w + Math.PI; S.app.kameraSprung(); for (let i = 0; i < 50; i++) { for (const f of S.k.figuren) { f.setze(o.x, y + 0.02, o.z); f.blick = o.w; } await bild(); }
    const c = S.camera, v = new S.THREE.Vector3(0, 0, -8).applyQuaternion(c.quaternion).add(c.position); erg.push({ name: o.name, figur: [runde(o.x), o.y === null ? null : runde(y), runde(o.z), Math.round(o.w * 180 / Math.PI)], kamera: [c.position.x, c.position.y, c.position.z, v.x, v.y, v.z].map(runde) }); }
  return erg;
}

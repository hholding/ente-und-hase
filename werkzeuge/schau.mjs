// Prüfbilder: öffnet ein Level im unsichtbaren Browser und macht Bilder von festen Kamerastellen.
//   node werkzeuge/schau.mjs hof bilder/ordner "oben:0,40,40,0,0,0" "start:spiel" [--frei] [--eier=5] [--2] [--tv] [--stufe=tv] [--szene=name]
// "name:spiel" nimmt die Spielkamera, "name:x,y,z,zielX,zielY,zielZ" eine freie Kamera. Meldet Konsolenfehler und Draw Calls.
import { starte, warte } from './browser.mjs';
const [level, ordner, ...rest] = process.argv.slice(2), orte = rest.filter((r) => !r.startsWith('--')), an = (n) => { const a = rest.find((r) => r === '--' + n || r.startsWith('--' + n + '=')); return a ? a.split('=')[1] || '1' : null; };
const t = await starte({ breite: an('tv') ? 1920 : 1280, hoehe: an('tv') ? 1080 : 720 });
try {
  const q = ['debug=1', 'test=1', 'start=' + (an('2') ? '2' : an('hase') ? 'hase' : 'ente'), 'level=' + level]; if (an('frei')) q.push('frei=1'); if (an('eier')) q.push('eier=' + an('eier')); if (an('tv')) q.push('tv=1'); if (an('stufe')) q.push('stufe=' + an('stufe'));
  await t.oeffne('/?' + q.join('&'));
  await t.bis('window.__spiel && window.__spiel.L && window.__spiel.zustand() === "spiel"', 40000); await warte(900); await t.js(`document.head.insertAdjacentHTML('beforeend','<style>#banner{display:none!important}</style>');1`);
  if (an('szene')) { await t.js(`__spiel.app.ohneSzenen=false; __spiel.spieleSzene(${JSON.stringify(an('szene'))})`); const n = await t.js('__spiel.app.szenen[' + JSON.stringify(an('szene')) + '].schritte.length'); for (let i = 0; i < n; i++) { await warte(1100); if (!(await t.js('!!__spiel.k.szene'))) break; await t.bild(`${ordner}/${an('szene')}-${i + 1}.jpg`); await t.js('__spiel.k.szene.weiter && __spiel.k.szene.weiter()'); } }
  for (const o of orte) {
    const [name, wo] = o.split(/:(.*)/s);
    if (wo && wo !== 'spiel') await t.js(`__spiel.app.freieKamera=[${wo}]`); else await t.js('__spiel.app.freieKamera=null');
    await warte(350); await t.bild(`${ordner}/${name}.jpg`);
    console.log(name, await t.js('JSON.stringify({rufe: __spiel.renderer.info.render.calls, dreiecke: __spiel.renderer.info.render.triangles, geo: __spiel.renderer.info.memory.geometries})'), await t.js('document.getElementById("debug").textContent'));
  }
} finally { console.log('Konsolenfehler:', t.fehler.length); for (const f of t.fehler.slice(0, 8)) console.log('  ', f.slice(0, 600)); for (const m of t.meldungen.filter((x) => /^warn/.test(x)).slice(0, 8)) console.log('  ', m.slice(0, 300)); await t.ende(); }

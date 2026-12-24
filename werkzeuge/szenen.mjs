// Prüft alle Szenen aus content/szenen.json: Sieht die Kamera die Köpfe aller Figuren, und ist der Sprecher im Bild?
// Je Schritt, am Anfang und am Ende der Kamerafahrt, gehen Strahlen von der Kamera zum Kopf jeder Figur: gegen die festen
// Körper der Welt (auch "luftig" und "einweg", also Geländer) und gegen alles, was wirklich gezeichnet wird.
//   node werkzeuge/szenen.mjs [name ...] [--alles] [--bild=ordner]     --bild: im Browser, mit einem Bild je Schritt (Anfang a, Ende e)
// Ohne --bild läuft die Prüfung in Node (ohne.mjs) und dauert Sekunden. --alles zeigt auch die freien Schritte.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const rest = process.argv.slice(2), nur = rest.filter((r) => !r.startsWith('--')), an = (n) => { const a = rest.find((r) => r === '--' + n || r.startsWith('--' + n + '=')); return a ? a.split('=')[1] || '1' : null; };
const INHALT = path.join(process.env.EH_WURZEL || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), 'content'), lies = (n) => JSON.parse(readFileSync(path.join(INHALT, n), 'utf8'));

// ---------- In welchem Level spielt welche Szene? ----------
const szenen = lies('szenen.json'), wo = { aufbruch: 'hof', b8mitte: 'b8' }, signal = {}; // signal: Das setzt die Zone im Spiel, bevor sie ihre Szene startet
for (const datei of readdirSync(INHALT).filter((f) => f.endsWith('.json') && f !== 'szenen.json')) {
  const l = lies(datei), name = datei === 'level1.json' ? 'hof' : datei.replace('welt', 'w').replace('boss', 'b').replace('.json', '');
  for (const s of l.szenen || []) wo[s.name] = name;
  for (const d of l.dinge || []) { if (d.szene) { wo[d.szene] = name; if (d.typ === 'zone' && d.setzt) signal[d.szene] = d.setzt; } if (d.vorSzene) wo[d.vorSzene] = name; }
  if (l.nachSzene) wo[l.nachSzene] = l.danach === 'abspann' ? name : l.zurueck;
  if (l.epilog) wo[l.epilog.szene] = l.epilog.level;
}

// ---------- Läuft im Spiel selbst (Browser oder Node) ----------
async function betritt(level, von, name) {
  const S = window.__spiel, st = S.speicher.stand, n = +(/\d/.exec(level) || [0])[0]; S.app.ohneSzenen = true;
  st.freunde = ['freund1', 'freund4', 'freund2', 'freund3', 'freund5'].slice(0, /^(intro|aufbruch)$/.test(name) ? 0 : n ? Math.max(0, n - 1 - (/^w\d$/.test(name) ? 1 : 0)) : 5); /* so weit befreit wie beim ersten Betreten */ st.bosse = []; st.eier = {}; for (let i = 1; i < n; i++) { st.bosse.push('w' + i); st.eier['w' + i] = [1, 2, 3, 4, 5, 6, 7, 8]; }
  await S.starte('2', level, von); S.halte(true); S.spaeter.length = 0; return 1;
}
function beginne(name, signal) { const S = window.__spiel; S.ohneBlick(); if (signal) S.k.setze(signal, true); S.spieleSzene(name); return S.app.szenen[name].schritte.length; }
// Im Schritt bis zum Anfang (0.3 s, dann haben sich Bäume weggeduckt) oder bis kurz vor das Ende vorspulen und messen
function miss(ende) {
  const S = window.__spiel, T = S.THREE, k = S.k, z = k.szene; if (!z || !z.schritt) return null; const nr = z.nr, schritt = z.schritt, dt = 1 / 60, cam = S.camera;
  const bis = ende ? schritt.d - 0.05 : 0.3; for (let i = 0; i < 2000 && z.t < bis && k.szene; i++) { S.logik(dt); if (i % 2) { S.rendere(1, dt * 2); S.L.welt.fuerKamera(cam); } }
  S.rendere(1, 0); S.L.welt.fuerKamera(cam); cam.updateMatrixWorld();
  const V = (x, y, q) => new T.Vector3(x, y, q), treffer = [], leute = z.leute, eigene = new Set(), koepfe = {};
  for (const n in leute) { const l = leute[n]; if (l.weg || l.ding) continue; const m = l.maschine ? l.m.fuchs : l.m; (l.m.wurzel).traverse((o) => eigene.add(o)); if (!m || !m.kopf) continue; m.kopf.updateWorldMatrix(true, false); koepfe[n] = { p: V(0, 0.27, 0).applyMatrix4(m.kopf.matrixWorld), l }; }
  const sprecher = schritt.sagt && schritt.sagt[0], bilder = []; S.L.welt.scene.traverse((o) => { if (!o.isMesh || eigene.has(o) || o === S.L.welt.himmel || o.name === 'gras' || o.name === 'partikel' || (o.material && (o.material.transparent || o.material.side === T.BackSide)) || o.isInstancedMesh && !o.count) return; let v = o; while (v) { if (!v.visible) return; v = v.parent; } if (o.isInstancedMesh) { o.boundingSphere = null; } bilder.push(o); });
  // Trifft die Strecke einen festen Körper? Anders als strahl() in collision.js zählen hier auch luftige und einseitige.
  const koerper = (a, b) => { const d = V().subVectors(b, a); for (const s of k.solids) { if (s.off) continue; let t0 = 0, t1 = 1; const achse = (p, r, lo, hi) => { if (Math.abs(r) < 1e-9) { if (p <= lo || p >= hi) t1 = -1; return; } const u = (lo - p) / r, v = (hi - p) / r; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }; achse(a.y, d.y, s.bottom, s.top); if (s.r !== undefined) { const fx = a.x - s.x, fz = a.z - s.z, A = d.x * d.x + d.z * d.z, B = fx * d.x + fz * d.z, D = B * B - A * (fx * fx + fz * fz - s.r * s.r); if (D <= 0) continue; const w = Math.sqrt(D); t0 = Math.max(t0, (-B - w) / A); t1 = Math.min(t1, (-B + w) / A); } else { achse(a.x, d.x, s.minX, s.maxX); achse(a.z, d.z, s.minZ, s.maxZ); } if (t0 < t1) return (s.luftig ? 'luftig ' : s.einweg ? 'einweg ' : 'fest ') + [a.x + d.x * t0, a.y + d.y * t0, a.z + d.z * t0].map((x) => x.toFixed(1)).join('/'); } return null; };
  const rechts = V().setFromMatrixColumn(cam.matrixWorld, 0), oben = V().setFromMatrixColumn(cam.matrixWorld, 1), ray = new T.Raycaster();
  // Lianennetz (w4): Mila hängt mit Absicht darin, durch die dünnen Seile sieht man sie. Es zählt nur als knapp, alles andere davor oder dahinter weiter voll.
  const netze = k.dinge.filter((q) => q.d && q.d.typ === 'lianenfalle'), imNetz = (h) => h.object.isInstancedMesh && netze.some((q) => Math.hypot(h.point.x - q.x, h.point.z - q.z) < 1.15 && h.point.y > q.y + (q.d.h || 2) - 0.5 && h.point.y < q.y + (q.d.h || 2) + 2);
  const aufBild = {}; for (const n in koepfe) { const q = koepfe[n].p.clone().project(cam); aufBild[n] = q.z < 1 && Math.abs(q.x) < 0.97 && Math.abs(q.y) < 0.97 ? q : null; }
  for (const n in koepfe) {
    const { p } = koepfe[n]; if (!aufBild[n]) { if (n === sprecher) treffer.push(n + ' spricht, ist aber nicht im Bild'); continue; }
    if (n !== sprecher && !(schritt.leute || {})[n] && p.distanceTo(cam.position) > 22) continue; // steht weit hinten in einer anderen Kulisse
    if (aufBild[n].y < -0.62) treffer.push(n + (n === sprecher ? ' spricht und steckt hinter dem Untertitel' : ' knapp hinter dem Untertitel'));
    const punkte = [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.18]].map(([x, y]) => p.clone().addScaledVector(rechts, x).addScaledVector(oben, y)); let fest = 0, netz = 0, figur = 0, seile = 0, was = {};
    for (const q of punkte) {
      const weit = cam.position.distanceTo(q) - 0.42, d = V().subVectors(q, cam.position).normalize(), e = cam.position.clone().addScaledVector(d, weit);
      const s = koerper(cam.position, e); if (s) { fest++; was[s] = 1; }
      ray.set(cam.position, d); ray.near = cam.near; ray.far = weit; const alle = ray.intersectObjects(bilder, false), h = alle.find((x) => !imNetz(x)); if (!h && alle.length) { seile++; was['Seil vom Lianennetz'] = 1; } if (h) { netz++; was['sichtbar ' + (h.object.name || h.object.geometry.type) + ' ' + h.point.toArray().map((x) => x.toFixed(1)).join('/')] = 1; }
      for (const o in koepfe) { if (o === n) continue; const c = koepfe[o].p, t = V().subVectors(c, cam.position).dot(d); if (t > 0 && t < weit - 0.2 && cam.position.clone().addScaledVector(d, t).distanceTo(c) < 0.34) { figur++; was['Kopf von ' + o] = 1; break; } }
    }
    if (netz || fest || figur || seile) treffer.push(n + (netz >= 2 || figur >= 3 ? ' VERDECKT' : ' knapp') + ' (sichtbar ' + netz + '/5, Körper ' + fest + '/5, Figur ' + figur + '/5): ' + Object.keys(was).slice(0, 3).join(', '));
  }
  return { nr: nr + 1, text: (schritt.sagt ? schritt.sagt[0] + ': ' + schritt.sagt[1] : schritt.text || '').slice(0, 60), treffer, kamera: cam.position.toArray().map((x) => +x.toFixed(1)), leute: Object.keys(koepfe).filter((n) => aufBild[n]) };
}
function weiter() { const S = window.__spiel; if (S.k.szene) S.k.szene.weiter(); return !!S.k.szene; }

// ---------- Ablauf ----------
const t0 = Date.now(); let S = null, t = null, js, fehler, schlecht = 0, knapp = 0, gesamt = 0; const ordner = an('bild');
if (!ordner) { const o = await import('./ohne.mjs'); S = await o.ladeSpiel('?test=1&debug=1&start=2&level=hof&frei=1'); fehler = o.fehler; js = (fn, ...a) => fn(...a); void S; }
else { const { starte } = await import('./browser.mjs'); t = await starte({}); fehler = t.fehler; await t.oeffne('/?test=1&debug=1&start=2&level=hof&frei=1'); await t.bis('window.__spiel && window.__spiel.zustand() === "spiel"', 40000); await t.js(`document.head.insertAdjacentHTML('beforeend','<style>#banner,#debug{display:none!important}</style>');1`); js = (fn, ...a) => t.js('(' + fn + ')(' + a.map((x) => JSON.stringify(x)).join(',') + ')'); }
try {
  let jetzt = null;
  for (const name of Object.keys(szenen)) {
    if (nur.length && !nur.includes(name)) continue; if (!wo[name]) { console.log('FEHLT  ' + name + ': keine Stelle im Spiel gefunden'); schlecht++; continue; }
    void jetzt; await js(betritt, wo[name], /^nach/.test(name) ? 'b' + name.slice(4) : ['w4', 'w7', 'w8'].includes(name) ? 'haus' : 'hof', name); jetzt = wo[name]; const n = await js(beginne, name, signal[name] || null), zeilen = []; let v = 0, kn = 0;
    for (let i = 0; i < n; i++) {
      for (const ende of [false, true]) { const m = await js(miss, ende); if (!m) break; gesamt++; if (ordner) { await new Promise((r) => setTimeout(r, 120)); await t.bild(`${ordner}/${name}-${i + 1}${ende ? 'e' : 'a'}.jpg`); } const hart = m.treffer.filter((x) => !/ knapp /.test(x)); v += hart.length ? 1 : 0; kn += !hart.length && m.treffer.length ? 1 : 0; if (m.treffer.length || an('alles')) zeilen.push('    ' + m.nr + (ende ? ' Ende  ' : ' Anfang') + ' "' + m.text + '" Kamera ' + m.kamera.join('/') + (m.treffer.length ? m.treffer.map((x) => '\n        ' + x).join('') : '  frei: ' + m.leute.join(', '))); }
      if (!await js(weiter)) break;
    }
    if (v) schlecht++; if (kn) knapp++; console.log((v ? 'STÖRT ' : 'frei  ') + name + ' (' + wo[name] + ', ' + n + ' Schritte)' + (v ? ': ' + v + ' Bilder verdeckt' : '')); for (const zl of zeilen) if (v || an('alles') || an('knapp')) console.log(zl);
  }
} catch (e) { fehler.push(e.stack || String(e)); } finally { console.log((schlecht ? schlecht + ' Szenen stören' : fehler.length ? 'ABGEBROCHEN' : 'Alle Köpfe frei') + ' · ' + gesamt + ' Kamerastellen geprüft · ' + knapp + ' Szenen mit knappen Stellen · Fehler: ' + fehler.length); for (const f of fehler.slice(0, 5)) console.log('  ' + String(f).slice(0, 500)); if (t) await t.ende(); process.exit(schlecht || fehler.length ? 1 : 0); }

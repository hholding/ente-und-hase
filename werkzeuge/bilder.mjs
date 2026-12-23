// Prüft die Bilder im großen Haus, allein und zu zweit: zu (sagt, was fehlt), offen (leuchtet), hineinlaufen, Ankunft in der Welt,
// Rückweg durch die Welttür und durch die Pause, dass Vorbeilaufen nicht hineinzieht, und dass die normalen Türen weiter in den Hof führen.
//   node werkzeuge/bilder.mjs [--ohne]     --ohne: ohne Browser (ohne.mjs)
const ohne = process.argv.includes('--ohne'), BILDER = [['w1', ['w1'], null], ['w3', [], 'w2'], ['w4', [], 'w3'], ['w7', [], 'w6']];

// Läuft im Spiel selbst
async function einBild(wer, welt, vorher) {
  const S = window.__spiel, bot = window.__bot, st = S.speicher.stand, id = 'bild-' + welt, aus = [], sag = (gut, was) => aus.push([!!gut, was]);
  const tun = async (schritte, level) => { const r = await bot.spiele(schritte, { wer, level }); if (!r.ok) throw new Error(r.fehler); };
  const lauf = async (sek) => { for (let i = 0; i < sek * 60; i++) S.logik(1 / 60); };
  const neu = (offen) => { st.freunde = offen || vorher ? ['freund1', 'freund2', 'freund3', 'freund4', 'freund5'] : ['freund1']; st.bosse = []; if (vorher) { const n = +vorher[1]; for (let i = 1; i < n + (offen ? 1 : 0); i++) st.bosse.push('w' + i); } st.gesehen = []; for (let i = 1; i < 9; i++) st.gesehen.push('szene:w' + i, 'szene:intro'); };
  const tuer = () => S.k.dinge.find((o) => o.portal && o.d.id === id), nahe = (f, p, d) => Math.hypot(f.body.x - p[0], f.body.z - p[1]) < d;
  const stelle = (d) => { S.aktive.forEach((a, i) => { a.spieler.setze(d.raus[0], 0.05, d.raus[1] + i * 0.9); a.spieler.setze(d.x + (d.x < 0 ? 0.3 : -0.3), 0.05, d.z + i * 0.5); }); };
  // ---------- noch zu ----------
  neu(false); S.app.ohneSzenen = true; await S.starte(wer === 'duo' ? '2' : 'ente', 'haus'); S.halte(true); S.spaeter.length = 0; await lauf(1.5);
  let text = ''; const sage = S.k.sage; S.k.sage = (p, h, w, t) => { if (!/Tafel/.test(w)) text = w + ': ' + t; }; stelle(tuer().d); await lauf(0.5); S.k.sage = sage;
  sag(!tuer().offen && S.L.name === 'haus', 'zu, solange etwas fehlt'); sag(/Erst (muss|müssen)/.test(text), 'sagt: ' + text);
  // ---------- offen ----------
  neu(true); await S.starte(wer === 'duo' ? '2' : 'ente', 'haus'); S.spaeter.length = 0; await lauf(1.5); S.rendere(1, 1 / 60);
  sag(tuer().offen, 'offen'); let schein = 0; S.L.welt.scene.traverse((o) => { if (o.userData.form && o.b && o.visible) schein++; }); sag(schein >= 1, 'leuchtet (' + schein + ' Bilder im Haus)');
  const raus = tuer().d.raus;
  { const d = tuer().d, drin = []; for (const z of [-1, 1]) { S.aktive.forEach((a, i) => a.spieler.setze(d.x, 0.05, d.z + z * (2.2 + i * 0.6))); for (let i = 0; i < 90 && S.L.name === 'haus' && S.zustand() === 'spiel'; i++) { for (const a of S.aktive) { const b = a.spieler.body; b.z -= z * 0.06; b.x = d.x; a.spieler.blick = z > 0 ? Math.PI : 0; if (Math.hypot(b.x - d.x, b.z - d.z) < 0.5) drin.push(1); } S.logik(1 / 60); } } sag(drin.length > 4 && S.L.name === 'haus' && S.zustand() === 'spiel', 'an der Wand vorbeilaufen: bleibt im Haus'); }
  if (wer === 'duo') { const a = S.aktive[0].spieler, b = S.aktive[1].spieler, d = tuer().d; a.setze(d.x, 0.05, d.z); a.blick = (d.bild.dreh + 180) * Math.PI / 180; b.setze(0, 0.05, -4); let t = ''; S.k.sage = (p, h, w, x) => { t = x; }; await lauf(0.4); sag(S.L.name === 'haus' && /Nur zusammen/.test(t), 'zu zweit nur zusammen'); await S.starte('2', 'haus'); S.spaeter.length = 0; await lauf(1.5); }
  await tun([['tor', welt, id]], 'haus'); sag(S.L.name === welt, 'hineinlaufen führt nach ' + S.L.name);
  const start = S.L.level.start; sag(S.aktive.every((a) => nahe(a.spieler, [start.x, start.z], 7)) && S.aktive.every((a) => a.spieler.body.y > -20), 'Ankunft am Start der Welt');
  await lauf(3); sag(S.L.name === welt && S.zustand() === 'spiel', 'bleibt dort (3 s)');
  // ---------- Rückweg durch die Welttür ----------
  const zurueck = S.k.dinge.find((o) => o.portal && /^(hof|haus)$/.test(o.d.ziel)).d; S.aktive.forEach((a, i) => a.spieler.setze(zurueck.x + i * 0.4, S.k.boden(zurueck.x, zurueck.z, 50) + 0.05, zurueck.z));
  const warte = async (soll) => { for (let i = 0; i < 400 && !(S.L && S.L.name === soll && S.zustand() === 'spiel'); i++) { if (S.zustand() === 'spiel') S.logik(1 / 60); await new Promise((r) => setTimeout(r, 10)); } return S.L && S.L.name; };
  await warte('haus'); sag(S.L.name === 'haus' && S.aktive.every((a) => nahe(a.spieler, raus, 1.2)), 'Rückweg: wieder vor dem Bild'); await lauf(3); sag(S.L.name === 'haus' && S.zustand() === 'spiel', 'wird nicht gleich wieder hineingezogen');
  // ---------- Rückweg über die Pause, auch nach dem Bossturm ----------
  await tun([['tor', welt, id]], 'haus'); S.reise('b' + welt[1]); await warte('b' + welt[1]); S.reise(welt); await warte(welt); S.reise(S.L.level.zurueck || 'hof'); await warte('haus'); sag(S.aktive.every((a) => nahe(a.spieler, raus, 1.2)), 'Rückweg über Bossturm und Pause: wieder vor dem Bild');
  // ---------- Die normale Tür führt weiter dorthin zurück, wo sie steht ----------
  const ort = { w1: 'hof', w3: 'hof' }[welt]; if (ort) { await S.starte(wer === 'duo' ? '2' : 'ente', ort); S.reise(welt, S.k.dinge.find((o) => o.portal && o.d.ziel === welt).d); await warte(welt); S.reise('hof'); await warte('hof'); sag(S.L.name === 'hof', 'durch die Tür im Hof geht es zurück in den Hof'); }
  return aus;
}

let t = null, js, fehler, schlecht = 0;
if (ohne) { const o = await import('./ohne.mjs'); await o.ladeSpiel('?test=1&debug=1&start=ente&stufe=tv&level=haus&frei=1'); fehler = o.fehler; js = (fn, ...a) => fn(...a); }
else { const { starte } = await import('./browser.mjs'); t = await starte({}); fehler = t.fehler; await t.oeffne('/?test=1&debug=1&start=ente&stufe=tv&level=haus&frei=1'); await t.bis('window.__spiel && window.__spiel.zustand() === "spiel"', 40000); await t.js('import("/werkzeuge/bot.js").then(() => 1)'); js = (fn, ...a) => t.js('(' + fn + ')(' + a.map((x) => JSON.stringify(x)).join(',') + ')'); }
try { for (const wer of ['solo', 'duo']) for (const [welt, , vorher] of BILDER) { let r; try { r = await js(einBild, wer, welt, vorher); } catch (e) { r = [[false, 'Abbruch: ' + String(e.message).slice(0, 300)]]; } const n = r.filter((x) => !x[0]).length; schlecht += n; console.log((n ? 'FEHLT ' : 'ok    ') + wer + ' Bild nach ' + welt); for (const [gut, was] of r) console.log('        ' + (gut ? 'ok    ' : 'FEHLT ') + was); } }
finally { console.log((schlecht ? schlecht + ' Punkte fehlen' : 'Alle Bilder und Rückwege klappen') + (t ? ' (Browser)' : ' (ohne Browser)') + ' · Konsolenfehler: ' + fehler.length); for (const f of fehler.slice(0, 5)) console.log('  ' + String(f).slice(0, 500)); if (t) await t.ende(); process.exit(schlecht || fehler.length ? 1 : 0); }

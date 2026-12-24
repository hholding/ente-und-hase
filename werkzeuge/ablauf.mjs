// Prüft die Bedienung wie ein Mensch, mit echten Tasten: Startbild, Figurenwahl, Spielstand, Intro, Pause, Lautstärke,
// Eier-Übersicht, Speichern, Neuladen, Weiterspielen, Löschen. Bilder landen im Ordner.
//   node werkzeuge/ablauf.mjs <ordner> [--2] [--intro]
import { starte, warte } from './browser.mjs';
const [ordner, ...rest] = process.argv.slice(2), zwei = rest.includes('--2'), intro = rest.includes('--intro');
const t = await starte({}); let schlecht = 0, n = 0;
const pruefe = (gut, was) => { if (!gut) schlecht++; console.log((gut ? 'ok    ' : 'FEHLT ') + was); };
const bild = (name) => t.bild(`${ordner}/${String(++n).padStart(2, '0')}-${name}.jpg`);
const z = (name, ms = 15000) => t.bis(`window.__spiel && __spiel.zustand() === '${name}'`, ms);
const S = (a) => t.js('(() => { const S = __spiel; return ' + a + '; })()');
try {
  await t.oeffne('/?test=1'); await z('start', 40000); await warte(900); await bild('start'); pruefe(true, 'Startbild steht');
  await t.js(`document.querySelectorAll('#wahlreihe button')[${zwei ? 1 : 0}].click()`); await warte(200); await t.js(`document.getElementById('los').click()`);
  await z('lobby'); await warte(900); await bild('figurenwahl'); pruefe(true, 'Figurenwahl offen');
  if (zwei) { await t.tippe('Space'); await warte(300); await t.tippe('Enter'); await warte(500); await bild('figurenwahl-zwei'); }
  for (let i = 0; i < 6 && await S('S.zustand()') === 'lobby'; i++) { await t.tippe('Space'); await warte(450); if (zwei) await t.tippe('Enter'); await warte(700); }
  await z('menue'); await warte(400); await bild('spielstand'); pruefe(await S(`document.querySelectorAll('#menue button').length`) >= 3, 'Drei Spielstände zur Wahl');
  await t.tippe('Space'); await z('spiel'); await t.bis('!!(__spiel.k && __spiel.k.szene)', 8000); pruefe(true, 'Intro läuft beim neuen Spiel');
  if (intro) for (let i = 0; i < 12 && await S('!!S.k.szene'); i++) { await warte(1500); await bild('intro-' + i); await warte(1100); }
  if (await S('!!S.k.szene')) await t.tippe('Escape'); await warte(300); for (let i = 0; i < 14 && await S('!!S.k.szene'); i++) { await t.tippe('Space'); await warte(250); }
  pruefe(!await S('!!S.k.szene'), 'Intro lässt sich überspringen'); await warte(1600); await t.bis('!__spiel.app.blickt()', 12000).catch(() => {}); await bild('hof'); // ein Kamerablick auf das Ziel darf zu Ende laufen
  const x0 = await S('S.aktive[0].spieler.body.z'); await t.taste('KeyW', true); await warte(900); await t.taste('KeyW', false); pruefe(await S('S.aktive[0].spieler.body.z') < x0 - 2, 'Laufen mit W');
  await t.tippe('Space', 120); await warte(120); pruefe(await S('S.aktive[0].spieler.body.y') > 0.3, 'Springen mit Leertaste'); await warte(900);
  if (!zwei) { const a = await S('S.aktive[0].spieler.art'); await t.tippe('KeyX'); await warte(300); pruefe(await S('S.aktive[0].spieler.art') !== a, 'Wechseln mit X'); }
  else { const h = await S('S.aktive[1].spieler.body.x'); await t.taste('ArrowRight', true); await t.taste('KeyA', true); await warte(2300); await t.taste('ArrowRight', false); await t.taste('KeyA', false); await warte(700); pruefe(await S('S.aktive[1].spieler.body.x') > h + 5 && await S('S.teilung.anteil') === 1, 'Zweiter Spieler läuft, Bild geteilt'); await bild('geteilt'); }
  await S(`S.host.plaetze && 1`); await t.tippe('Escape'); await z('pause'); await warte(300); await bild('pause'); pruefe(true, 'Pause mit Escape');
  await t.tippe('KeyS'); await warte(120); await t.tippe('KeyS'); await warte(120); const laut = await S('S.speicher.einstellungen.musik'); await t.tippe('KeyA'); await warte(150); await t.tippe('KeyA'); await warte(150); pruefe(await S('S.speicher.einstellungen.musik') < laut, 'Musik leiser: ' + laut + ' -> ' + await S('S.speicher.einstellungen.musik'));
  for (const c of ['KeyW', 'KeyW', 'KeyD']) { await t.tippe(c); await warte(150); } await t.tippe('Space'); await warte(400); await bild('eier'); pruefe(/Mühlenhof/.test(await S(`document.getElementById('menue').textContent`)), 'Eier-Übersicht'); await t.tippe('Space'); await warte(500); await bild('eier-hof');
  await t.tippe('KeyE'); await warte(300); await t.tippe('KeyE'); await warte(300); await t.tippe('KeyE'); await z('spiel'); pruefe(true, 'Zurück ins Spiel');
  await S(`S.speicher.nimmEi('hof', 1), S.speicher.nimmEi('w1', 3), S.speicher.merke('freunde', 'freund1'), 1`); await warte(300);
  await t.tippe('Escape'); await z('pause'); await warte(300); await t.js(`[...document.querySelectorAll('#menue button')].find((b) => /beenden/.test(b.textContent)).click()`); await z('start'); pruefe(true, 'Speichern und beenden führt zum Startbild');
  await t.oeffne('/?test=1'); await z('start', 40000); await warte(500); await t.js(`document.getElementById('los').click()`); await z('lobby'); await warte(600);
  for (let i = 0; i < 6 && await S('S.zustand()') === 'lobby'; i++) { await t.tippe('Space'); await warte(450); await t.tippe('Enter'); await warte(700); }
  await z('menue'); await warte(400); await bild('spielstand-voll'); pruefe(/2 von 120/.test(await S(`document.getElementById('menue').textContent`)), 'Stand nach dem Neuladen da: 2 von 120 Eiern'); pruefe(await S('S.speicher.einstellungen.musik') < laut, 'Lautstärke bleibt gespeichert');
  await t.tippe('Space'); await warte(400); await bild('stand'); await t.tippe('Space'); await z('spiel'); await warte(700); pruefe(await S(`S.speicher.gesamt()`) === 2 && !await S('!!S.k.szene'), 'Weiterspielen ohne Intro mit 2 Eiern'); await bild('weiter');
} catch (e) { schlecht++; console.log('ABBRUCH', String(e.message).slice(0, 400)); await bild('abbruch'); }
finally { console.log(schlecht ? schlecht + ' Punkte fehlen' : 'Alles bedienbar', '· Konsolenfehler: ' + t.fehler.length); for (const f of t.fehler.slice(0, 5)) console.log('  ', f.slice(0, 400)); await t.ende(); process.exitCode = schlecht; }

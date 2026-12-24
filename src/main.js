// Einstieg: hält alles, was über die Level hinweg bleibt (Renderer, Eingabe, Handys, Klang, Spielstand, Menüs),
// lädt die Level aus content/ und führt durch Start, Figurenwahl, Spielstand, Spiel, Pause und Abspann.
import * as THREE from 'three';
import { createRenderer, BREITE, HOEHE, TV_BREITE, TV_HOEHE } from './engine/renderer.js';
import { createLoop } from './engine/loop.js';
import { createInput } from './engine/input.js';
import { createFollowCamera, createSplitCamera, setzeKamera, setzeNah, setzeFokus, setzeRuhig } from './engine/camera.js';
import { createHost } from './engine/net.js';
import { createKlang } from './engine/klang.js';
import { createSpeicher, EIER_GESAMT, EIER_HOF, EIER_JE_WELT } from './engine/speicher.js';
import { setzeFeinheit, zeigeLandezeichen } from './game/bau.js';
import { Spieler } from './game/spieler.js';
import { createLevel } from './game/level.js';
import { createDialog } from './game/dialog.js';
import { FREUND_FIGUR } from './game/leute.js';
import { leseStory } from './game/story.js';
import { createStart } from './game/start.js';
import { createAussehen } from './game/aussehen.js';
import { createLobby } from './game/lobby.js';
import { createMenue } from './game/menue.js';
import { createMenues } from './game/menues.js';
import { createZiel } from './game/ziel.js';
import { createAbspann } from './game/abspann.js';
import { createAnzeige, createDebug, createSplitAnzeige, setzeSparsam, setzeSchrift, zeigeMeldung } from './game/anzeige.js';

const params = new URLSearchParams(location.search);
const DEBUG = params.get('debug') === '1';
const MESS = params.get('mess') === '1';               // Messlauf im geteilten Bild (game/messlauf.js)
const SPLIT = params.get('split') !== '0' || MESS;     // ?split=0: nie teilen
const START = params.get('start');                     // ?start=ente, hase oder 2: ohne Menüs direkt ins Spiel
const LEVEL = /^[a-z0-9]+$/.test(params.get('level') || '') ? params.get('level') : 'hof'; // zusammen mit ?start: hof, haus, w1 bis w8, b1 bis b8
const TESTLAUF = DEBUG || MESS || params.get('test') === '1'; // Prüfungen und Messungen spielen ohne Spielstand
const TV = /Silk|AFT/.test(navigator.userAgent) || params.get('tv') === '1';
const MAX_FPS = TV && params.get('fps') !== '60' && !MESS ? 30 : 0;
const Q = params.get('q');
const HIGH = Q === 'high' || (!TV && !MESS && Q !== '720' && Q !== '540');
const KLEIN = Q === '540' || (TV && Q !== '720' && !HIGH);
const SPARSAM = params.get('anzeigen') === 'sparsam' || (TV && params.get('anzeigen') !== 'voll');
const ULTRA = params.get('stufe') === 'ultra';          // wie hoch, dazu feinere Schatten, mehr Gras, mehr Strahlen: für starke Grafikkarten
const HOCH = ULTRA || params.get('stufe') === 'hoch' || (!TV && !MESS && params.get('stufe') !== 'tv'); // Schatten, mehr Gras und Partikel am Laptop

if (HIGH) document.body.classList.add('q-high');
if (DEBUG) document.body.classList.add('debug-an');
if (SPARSAM) setzeSparsam(true);
if (HOCH) setzeFeinheit(1.35);

const DATEI = (name) => 'content/' + (name === 'hof' ? 'level1' : name[0] === 'w' ? 'welt' + name.slice(1) : /^b\d$/.test(name) ? 'boss' + name.slice(1) : name) + '.json';

async function ladeText(pfad) {
  const antwort = await fetch(pfad, { cache: 'no-cache' });
  if (!antwort.ok) throw new Error('Die Datei ' + pfad + ' fehlt (' + antwort.status + ').');
  return antwort.text();
}
async function ladeJson(pfad) {
  const text = await ladeText(pfad);
  try { return JSON.parse(text); } catch (fehler) { throw new Error('Tippfehler in ' + pfad + ':\n' + fehler.message); }
}
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

async function start() {
  const [figurenDaten, dialoge, szenen, storyText, aussehenDaten, abspannDaten] = await Promise.all([
    ladeJson('content/figuren.json'), ladeJson('content/dialoge.json'), ladeJson('content/szenen.json'), ladeText('content/story.md').catch(() => ''),
    ladeJson('content/aussehen.json').catch((f) => { if (/Tippfehler/.test(f.message)) throw f; return {}; }), ladeJson('content/abspann.json'),
  ]);
  const story = leseStory(storyText), $ = (id) => document.getElementById(id);
  const { renderer, size, onResize, zeichne, setzeAufloesung, setzeMaler } = createRenderer($('spiel'), { high: HIGH, glatt: HIGH && !HOCH, schutz: Q !== 'high', breite: KLEIN ? TV_BREITE : BREITE, hoehe: KLEIN ? TV_HOEHE : HOEHE });
  const schoen = HOCH ? (await import('./hoch/index.js')).createSchoen({ renderer, ultra: ULTRA }) : null; if (schoen) setzeMaler(schoen.zeichne);
  const camera = new THREE.PerspectiveCamera(55, size.aspect, 0.1, HOCH ? 900 : 260);
  onResize((s) => { camera.aspect = s.aspect; camera.updateProjectionMatrix(); });

  const input = createInput(), host = createHost(input), speicher = createSpeicher();
  setzeSchrift(speicher.einstellungen.schrift); // Textgröße, bevor etwas zu sehen ist
  const klang = createKlang({ ...speicher.einstellungen, sparsam: TV }), anzeige = createAnzeige(camera, THREE.Vector3), teilAnzeige = createSplitAnzeige($('teilung'));
  const aussehen = createAussehen(aussehenDaten, figurenDaten, { allesFrei: params.get('alles') === '1' });

  // ---------- Figuren ----------
  const figur = {};
  function holeFigur(art) {
    if (!figur[art]) {
      const f = figur[art] = new Spieler(art, figurenDaten[art]); f.herzen = 50;
      if (HOCH) { f.keinSchatten = false; f.modell.wurzel.traverse((o) => { if (o.isMesh) { o.castShadow = !o.userData.fell; o.receiveShadow = true; } }); }
      if (art === 'ente' || art === 'hase') aussehen.wendeAn(f, aussehen.standard(art));
    }
    return figur[art];
  }
  holeFigur('ente'); holeFigur('hase');

  // ---------- Zustand ----------
  let zustand = 'start';     // 'start' | 'lobby' | 'menue' (Spielstand) | 'laden' | 'spiel' | 'pause' | 'abspann'
  let L = null;              // das laufende Level (game/level.js)
  let zuordnung = [], aktive = [], imLevel = [];
  let kamera = null, teilung = null, wackel = 0, wackelZeit = 0, blick = null, zeit = 0; const blicke = []; // blick: der laufende Kamerablick, blicke: alle, die noch kommen
  let schnellstart = !!START && !TESTLAUF, ausLink = false; // über ?start= direkt in ein Level: noch ohne Spielstand (beendeSchnellstart)
  let herkunft = null;       // { welt, ort, id }: durch dieses Bild im Haus ging es in die Welt, dort kommt man auch wieder heraus
  const spaeter = [];        // { in: Sekunden Spielzeit, tu }
  const gespraeche = [];     // Sätze, die auf einen Druck warten (app.dialog)
  const raumecke = $('raumecke'), hilfe = $('hilfe'), pauseknopf = $('pauseknopf');
  const zuZweit = () => SPLIT && aktive.length === 2 && (zustand === 'spiel' || zustand === 'pause');
  const geteilt = () => zuZweit() && teilung.anteil > 0 && !(L && L.k.szene) && !app.freieKamera;
  const wert = (pfad) => pfad.split('.').reduce((o, t) => (o ? o[t] : undefined), dialoge.texte);

  // Wer mit einem Controller spielt, liest den Namen der Taste dazu: "Aktionstaste (B)". Zu zweit nur, wenn sie bei beiden gleich heißt
  const TASTE = { Sprungtaste: 'jump', Aktionstaste: 'action', Wechseltaste: 'wechsel' };
  function mitTasten(t) {
    if (!/taste/.test(t)) return t; const n = aktive.length === 2 ? aktive.map((a) => input.namen(a.platz)) : [input.namen()]; if (n.includes(null)) return t;
    return t.replace(/(Sprung|Aktions|Wechsel)taste/g, (w) => { const s = n.map((o) => o[TASTE[w]]); return s.every((x) => x === s[0]) ? w + ' (' + s[0] + ')' : w; });
  }

  const app = {
    klang, anzeige, speicher, input, camera, hoch: HOCH, schoen, tv: TV, schnell: false, figurenDaten, dialoge, szenen,
    get duo() { return aktive.length === 2; },
    text(t) { if (Array.isArray(t)) t = t[Math.floor(Math.random() * t.length)]; if (typeof t !== 'string') return ''; if (t[0] !== '@') return mitTasten(t); const w = wert(t.slice(1)); return w === undefined ? t : app.text(w); },
    name: (w) => (figur[w] && figur[w].name) || (dialoge.namen || {})[w] || ((figurenDaten.freunde || {})[w] || {}).name || w,
    farbe: (w) => (figur[w] ? figur[w].farbe === '#f3ead8' ? '#b98a58' : '#c98a10' : (dialoge.farben || {})[w] || '#b8642c'),
    // Was ein Freund im Hof sagt: der letzte Satz, dessen Bedingung schon gilt
    spruch(f) { const l = (dialoge.sprueche || {})[f] || []; let t = ''; for (const s of l) if (L.k.wenn(s.wenn)) t = s.text; return app.text(t); },
    // Opa Buddels Tipp: der letzte, dessen Bedingung schon gilt
    tipp(art, k) { let t = ''; for (const s of dialoge.tipps[art || 'hof'] || []) if (k.wenn(s.wenn)) t = s.text; return app.text(t); },
    wackle(s) { if (wackel < 0.05) wackelZeit = 0; wackel = Math.max(wackel, s); },
    kameraYaw: () => (kamera ? kamera.yaw : 0),
    kameraSprung() { if (kamera) { kamera.springe(); teilung.reset(); } },
    kino(an) { document.body.classList.toggle('kino', an); },
    // Kurzer Blick auf etwas, das gerade aufgeht oder erscheint. Das Spiel hält an, nur das Gezeigte bewegt sich: Ist die Kamera da, kommt anfang(true), danach
    // geh(dt) in jedem Logikschritt. false heißt: kein Blick (geteiltes Bild, Szene, ohnehin vor der Nase), dann macht der Aufrufer es selbst.
    zeigeOrt(x, y, z, von, anfang, geh) {
      if (geteilt() || !L || L.k.zustand === 'szene' || zustand !== 'spiel') return false; const nah = Math.min(...aktive.map((a) => Math.hypot(a.spieler.body.x - x, a.spieler.body.z - z))); if (nah < 7 && !von) return false;
      const tu = { anfang, geh }, da = blicke.find((b) => !b.an && Math.hypot(b.z.x - x, b.z.z - z) < 6); if (da) { da.tu.push(tu); return true; } // dicht beieinander: ein Blick für beides
      blicke.push({ q: 0, rest: 1.35, an: false, z: new THREE.Vector3(x, y + 0.5, z), von: von ? new THREE.Vector3(...von) : null, tu: [tu] }); blick = blicke[0]; return true;
    },
    // Wichtige Sätze außerhalb von Szenen: [[wer, Satz], ...]. Die Welt hält an, bis jemand weiterdrückt. dann(): danach
    dialog(saetze, dann) { const l = saetze.filter((s) => s && s[1]); if (!l.length || app.schnell) { for (const s of l) app.gesagt(s[0], s[1]); if (dann) dann(); return; } gespraeche.push({ l, dann, i: -1 }); },
    // Zum Nachlesen in der Pause: die letzten Sätze
    gesagt(wer, satz) { const l = speicher.stand.gesagt || (speicher.stand.gesagt = []), a = l[l.length - 1]; if (a && a[0] === wer && a[1] === satz) return; l.push([wer, satz]); if (l.length > 24) l.splice(0, l.length - 24); },
    blickt: () => !!blick,
    reise: (ziel, d) => reise(ziel, d), szene: (name, dann) => spieleSzene(name, () => { if (dann) dann(); if (L && L.name === 'hof') taue(); }),
    wechsle() {
      const a = aktive[0], alt = a.spieler, neu = L.k.figuren.find((f) => f !== alt); if (!neu || (alt.modus === 'griff' && !(alt.griff && alt.griff.bleibt)) || alt.festSeit > 0) return;
      if (alt.getragenVon === neu || neu.getragenVon === alt) { if (alt.traegt === neu) neu.springeAb(); }
      if (alt.traegtDing && alt.traegtDing.nutze) alt.traegtDing.nutze(alt);
      alt.wartet = true; neu.wartet = false; a.spieler = neu; if (alt.modus === 'klettern') alt.modus = 'normal'; neu.warSprungtaste = neu.warAktion = neu.warDuck = true; kameraPunkte();
      klang.spiele('wechsel'); L.k.partikel.puff('stern', neu.body.x, neu.body.y + 1.2, neu.body.z, { zahl: 5 }); L.k.eier.merke && L.k.eier.merke(); host.standGeaendert();
    },
    // So heißt die Wechseltaste gerade: allein wechselt sie, zu zweit winkt sie, am Freundeskorb tauscht sie
    wechselName: (i) => { if (!app.duo) return 'Wechseln'; const a = aktive.find((o) => o.platz === i); return a && a.amKorb ? 'Tauschen' : 'Winken'; },
    standNeu() { host.standGeaendert(); },
    // Freundeskorb: Hund oder Katze übernehmen
    korbText(g, wer) { if (!speicher.hat('freunde', wer === 'hund' ? 'freund1' : 'freund2')) return null; if (g.art === wer) return 'Tschüss, ' + g.name + '!'; if (L.k.figuren.some((f) => f.art === wer)) return null; return 'Mit ' + holeFigur(wer).name + ' tauschen'; },
    tausche(g, wer) {
      let neu; if (g.art === wer) neu = figur[g.fuer || 'ente']; else { neu = holeFigur(wer); neu.fuer = g.fuer || g.art; }
      if (L.k.figuren.includes(neu)) return; const b = g.body, i = L.k.figuren.indexOf(g); L.k.figuren[i] = neu; imLevel = L.k.figuren; for (const a of aktive) if (a.spieler === g) a.spieler = neu;
      L.welt.scene.remove(g.modell.wurzel); L.welt.stapel.entferne(g.schatten); g.dabei = false; L.welt.scene.add(neu.modell.wurzel); zeigeLandezeichen(L.welt.stapel, neu.schatten); neu.dabei = true; neu.luftMax = g.luftMax; neu.betrete(L.welt, g.startpunkt); neu.setze(b.x, b.y, b.z); neu.blick = g.blick; neu.herzen = g.herzen; neu.wartet = g.wartet; neu.festSeit = 0; neu.luft = g.luft; Object.assign(neu.sicher, g.sicher);
      neu.warSprungtaste = neu.warAktion = neu.warDuck = true; // Ein Druck ist ein Tausch: Die neue Figur wartet, bis die Taste losgelassen ist
      kameraPunkte(); klang.spiele(wer === 'hund' ? 'wuff' : 'miau'); L.k.partikel.puff('rauch', b.x, b.y + 0.6, b.z); L.k.partikel.puff('stern', b.x, b.y + 1, b.z); const nr = Math.max(0, aktive.findIndex((a) => a.spieler === neu)); anzeige.rolle(neu.name, app.text('@koennen.' + neu.art), neu.farbe, geteilt() ? nr !== teilung.links : nr === 1); host.standGeaendert();
    },
    onEi(g, f, neu, welche, k) {
      const n = speicher.eierIn(welche);
      anzeige.banner(neu ? 'Goldenes Ei!' : 'Schon gerettet', g.name || '', 2.8); zaehler();
      if (neu) spaeter.push({ in: 2, tu: () => k.sage(f.modell.wurzel.position, f.modell.kopfHoehe + 0.3, f.name, app.text(dialoge[f.art] || dialoge.ente), 2, f.farbe) });
      if (neu && welche !== 'hof' && n === 5) turmBanner(k);
      if (neu && welche !== 'hof' && n === EIER_JE_WELT) anzeige.banner('Alle ' + EIER_JE_WELT + ' Eier!', 'Diese Welt ist komplett gerettet.', 3.2);
      if (k.welt.level.boss) spaeter.push({ in: 3.2, tu: () => nachBoss(k) });
      if (neu && k.hub) spaeter.push({ in: 1.2, tu: taue });
    },
    onSieg(k, B) { speicher.merke('bosse', k.welt.level.speicher); klang.musik(null); anzeige.boss(null); anzeige.banner(k.welt.level.boss.siegTitel || 'Gewonnen!', B.name + ' ist besiegt.', 3); },
    // szene: Name der Szene, die statt des Dankes spielt, oder true, wenn sie schon lief
    onBefreit(freund, g, f, k, szene) {
      klang.spiele('jubel'); if (typeof szene === 'string') { if (!app.ohneSzenen) spaeter.push({ in: 0.9, tu: () => spieleSzene(szene) }); } else if (!szene) spaeter.push({ in: 0.9, tu: () => app.dialog([[FREUND_FIGUR[freund], app.text(dialoge.freunde[freund] || 'Danke!')], [g.art, app.text(dialoge[g.art] || dialoge.ente)]]) }); // erst fliegt der Käfig auf, dann redet der Freund
      const n = speicher.stand.freunde.length; anzeige.zaehlt('Freunde befreit:', n, 5);
      const frei = aussehen.schalteFrei(freund); if (frei.length) { host.standGeaendert(); anzeige.neues('Neu in der Figurenwahl: ' + frei.map((e) => e.name).join(', ')); }
      if (speicher.eierIn(L.welche) >= 5) turmBanner(k);
    },
  };
  // Fünf Eier und der Freund dieser Welt öffnen den Frostturm
  function turmBanner(k) {
    const t = k.dinge.find((o) => o.portal && /^b\d$/.test(o.d.ziel)); if (!t || !k.portalOffen(t.d)) { anzeige.banner('Fünf goldene Eier!', t ? app.text(t.d.zuText || '') : '', 3.2, true); return; }
    anzeige.banner('Der Frostturm ist offen!', 'Dort wartet der Boss dieser Welt.', 3.2, true);
  }

  const rede = createDialog(app);
  // Läuft gerade ein Gespräch? Dann steht das Spiel still (nicht in Szenen, die haben ihren eigenen Text)
  function sprich(dt) {
    const g = gespraeche[0]; if (!g || L.k.szene) return false;
    if (g.i < 0 || rede.step(dt)) { g.i++; const s = g.l[g.i]; if (s) rede.zeige(s[0], s[1]); else { gespraeche.shift(); rede.zu(); for (const a of aktive) a.spieler.warSprungtaste = a.spieler.warAktion = true; if (g.dann) g.dann(); } }
    return true;
  }
  $('buehne').addEventListener('pointerdown', (e) => { if (zustand === 'spiel' && L && (L.k.szene || blick || gespraeche.length) && !e.target.closest('button, a, input')) input.druck(0, 'jump'); }); // Fernbedienung und Maus: Klick heißt weiter

  const ziel = createZiel({ app, speicher, lage: () => ({ frei: !blick && !geteilt() && !L.k.szene && !tauLauf && spaeter.length === 0, ruhig: !gespraeche.length }) });

  function kameraPunkte() { app.punkte = aktive.map((a) => a.spieler.punkt); }
  function zaehler() {
    if (!L) return; const w = L.welche, hub = w === 'hof';
    anzeige.setzeZaehler(hub ? speicher.gesamt() : speicher.eierIn(w), hub ? EIER_GESAMT : EIER_JE_WELT, hub ? 'alle Welten' : L.level.kurz || '');
    anzeige.zeigeZaehler(!L.level.friedlich && (zustand === 'spiel' || zustand === 'pause'));
  }

  // ---------- Level laden ----------
  const dateien = new Map();
  async function hole(name) { if (!dateien.has(name)) dateien.set(name, await ladeJson(DATEI(name))); return dateien.get(name); }
  function raeume() { spaeter.length = 0; gespraeche.length = 0; rede.zu(); blicke.length = 0; blick = null; wackel = 0; anzeige.leere(); app.kino(false); if (L) { L.entsorge(); L = null; } renderer.renderLists.dispose(); }
  async function baue(name) {
    const level = await hole(name); raeume(); setzeKamera(level.kamera); L = createLevel(app, name, level);
    kamera = createFollowCamera(camera, L.welt.solids); teilung = createSplitCamera(kamera, camera, L.welt.solids);
    if (name === 'hof') { const t = L.level.tau; if (t) L.welt.setzeTau(t.x || 0, t.z || 0, speicher.stand.tau || tauZiel(), 1); }
    return L;
  }
  // So weit ist der Schnee vom Hof weg (Meter): Mit jedem Ei taut mehr
  function tauZiel() {
    const t = L.level.tau || { von: 20, bis: 90 }; if (!L.k.wenn(dialoge.ziele.prolog.bis)) return t.vorher || 46;
    return t.von + (t.bis - t.von) * Math.pow(Math.min(1, speicher.gesamt() / 100), 0.75);
  }
  let tauLauf = null;
  function taue() { if (!L || L.name !== 'hof' || !L.level.tau) return; const v = L.welt.tau.z, z = tauZiel(); if (Math.abs(z - v) < 0.3) return; tauLauf = { v, z, t: 0 }; if (z > v) klang.spiele('zauber'); speicher.stand.tau = z; speicher.sichere(); }

  // Ein Level betreten. von: Name des Levels davor (dann kommt man an dessen Portal heraus, oder an dem mit der Kennung an)
  async function betrete(name, von, an) {
    zustand = 'laden'; host.standGeaendert(); anzeige.blende(true); await warte(app.schnell ? 0 : 320);
    await baue(name);
    // Wer Hund oder Katze spielt, kommt als Ente oder Hase im neuen Level an
    aktive.forEach((a, i) => { a.spieler = figur[zuordnung[i].figur]; }); const alle = [figur.ente, figur.hase];
    for (const f of alle) f.wartet = !aktive.some((a) => a.spieler === f);
    L.betrete(aktive, alle, von ? L.ankunft(von, an) || (von === 'haus' ? L.ankunft('hof') : null) : null); imLevel = L.k.figuren; kameraPunkte(); ziel.betrete(L);
    kamera.yaw = !MESS && speicher.einstellungen.kamera !== 'dreht' ? 0 : (aktive[0].spieler.blick || Math.PI) + Math.PI; kamera.springe(); // ruhig: immer Blick nach Norden, so sind die Level gebaut
    zustand = 'spiel'; host.reservierung = 20000; host.standGeaendert(); klang.musik(L.level.musik === false ? null : L.level.musik || name); zaehler(); pauseknopf.hidden = false;
    anzeige.blende(false); speicher.stand.letzte = name;
    const erste = (L.level.szenen || []).find((s) => (!speicher.hat('gesehen', 'szene:' + s.name) || s.immer) && L.k.wenn(s.wenn));
    if (erste && !app.ohneSzenen) { if (!speicher.hat('gesehen', 'szene:' + erste.name)) speicher.merke('gesehen', 'szene:' + erste.name); spieleSzene(erste.name, () => { begruesse(); if (name === 'hof') taue(); }); }
    else { begruesse(); if (name === 'hof') spaeter.push({ in: 0.8, tu: taue }); }
  }
  function begruesse() { if (L.level.name && !L.level.boss) anzeige.banner(L.level.name, L.level.motto || '', 2.6, true); if (L.k.boss) anzeige.boss(L.k.boss.name, L.k.boss.hp, L.k.boss.max); }
  function spieleSzene(name, dann) { const s = szenen[name]; if (!s || !L) { console.warn('Szene fehlt:', name); if (dann) dann(); return; } L.spiele(s, () => { zaehler(); if (dann) dann(); }); }
  async function reise(ziel, d) {
    if (zustand !== 'spiel') return; const von = L.name, welt = (n) => n.replace(/^b(\d)$/, 'w$1'); let an;
    if (schnellstart && welt(ziel) !== welt(von)) { L.gespielt = true; klang.spiele('portal'); await zeigeLobby(zuordnung.length).catch(fehler); return; }
    if (!/^[wb]\d$/.test(von)) herkunft = d && d.bild ? { welt: ziel, ort: von, id: d.id } : null;
    else if (herkunft && herkunft.welt === von && (ziel === 'hof' || ziel === 'haus')) { ziel = herkunft.ort; an = herkunft.id; }
    klang.spiele('portal'); for (const a of aktive) a.spieler.modus = 'szene';
    if (d && d.vorSzene && !app.ohneSzenen) await new Promise((r) => spieleSzene(d.vorSzene, r));
    speicher.sichere(); await betrete(ziel, von, an).catch(fehler);
  }
  function nachBoss(k) {
    const l = k.welt.level, s = l.nachSzene && !app.ohneSzenen ? l.nachSzene : null;
    if (l.danach === 'abspann') { if (s) spieleSzene(s, zeigeAbspann); else zeigeAbspann(); return; }
    reise(l.zurueck || 'hof').then(() => { if (s && zustand === 'spiel') spieleSzene(s); }); // die Szene spielt draußen in der Welt
  }

  // ---------- Start, Figurenwahl, Spielstand ----------
  const startschirm = createStart({ anfangstext: story.anfang, host, input, istTv: TV, onStart: zeigeLobby });
  const lobby = createLobby({ el: $('lobby'), figuren: figurenDaten, aussehen, host, input, camera, spieler: figur, istTv: TV, onStart: gewaehlt, onZurueck: zeigeStart });
  const menue = createMenue({ el: $('menue'), input, klang });
  const abspann = createAbspann({ el: $('abspann'), daten: abspannDaten, speicher });
  const menues = createMenues({ app, menue, speicher, klang, holeLevel: hole, holeName: (n) => app.name(n) });

  // Aus einem Direktlink (?start=...&level=...) ins normale Spiel: ab jetzt mit Spielstand und Szenen, auch nach dem Neuladen
  function beendeSchnellstart() {
    if (!schnellstart) return; schnellstart = false; ausLink = true; app.ohneSzenen = false; L.gespielt = true;
    const u = new URL(location.href); for (const n of ['start', 'level', 'von', 'eier', 'frei', 'szenen']) u.searchParams.delete(n); history.replaceState(null, '', u);
  }
  async function hofAlsKulisse() {
    beendeSchnellstart(); herkunft = null;
    aktive = []; pauseknopf.hidden = true; raumecke.hidden = true; hilfe.hidden = true; host.reservierung = 0; menue.zu(); abspann.zu();
    for (const f of [figur.ente, figur.hase]) f.wartet = false;
    if (!L || L.name !== 'hof' || L.gespielt) { if (L) anzeige.blende(true); speicher.platz = -1; speicher.neu(-1); await baue('hof'); L.welt.setzeTau(0, 0, 999, 0); L.betrete([], [figur.ente, figur.hase], null); lobby.setzeBuehne(L.welt.scene, L.welt); anzeige.blende(false); }
    anzeige.leere(); anzeige.zeigeZaehler(false); $('herzanzeige').hidden = true; klang.musik('hof');
  }
  async function zeigeStart() { zustand = 'laden'; lobby.schliesse(); await hofAlsKulisse(); zustand = 'start'; startschirm.zeige(true); host.standGeaendert(); }
  async function zeigeLobby(anzahl) { if (zustand === 'laden') return; zustand = 'laden'; startschirm.zeige(false); await hofAlsKulisse(); zustand = 'lobby'; lobby.oeffne(anzahl); klang.entsperre(); }
  // Aus der Figurenwahl: je Mitspieler { platz, figur, look }
  function gewaehlt(z) {
    setzeZuordnung(z); lobby.schliesse();
    if (speicher.platz >= 0) { beginne(); return; }
    zustand = 'menue'; host.standGeaendert(); menues.staende((i, neu) => { if (neu) speicher.neu(i); else speicher.lade(i); ausLink = false; beginne(); }, () => zeigeLobby(z.length), ausLink ? 'Ab hier wird gespeichert. Der Ausflug über den Link zählt noch nicht mit.' : '');
  }
  function setzeZuordnung(z) {
    zuordnung = z; aktive = z.map((e) => ({ spieler: figur[e.figur], eingabe: z.length === 1 ? input.all : input.players[e.platz], platz: e.platz }));
    for (const e of z) aussehen.wendeAn(figur[e.figur], e.look);
  }
  function beginne() {
    menue.zu(); L.gespielt = true; raumecke.textContent = 'Handy dazu? Raum ' + host.code; raumecke.hidden = false;
    const allein = aktive.length === 1, pads = aktive.map((a) => (host.verbunden(a.platz) ? null : input.namen(allein ? undefined : a.platz))), padHilfe = (n) => n.jump + ' springen · ' + n.action + ' Aktion · ' + n.duck + ' ducken und stampfen · ' + n.wechsel + (allein ? ' wechseln' : ' winken');
    if (pads.some(Boolean) || (!TV && aktive.some((a) => !host.verbunden(a.platz)))) {
      hilfe.textContent = allein ? pads[0] ? padHilfe(pads[0]) : 'WASD laufen · Leertaste springen · E Aktion · C ducken und stampfen · X wechseln · Q/R Kamera' : aktive.map((a, i) => (host.verbunden(a.platz) ? '' : a.spieler.name + ': ' + (pads[i] ? padHilfe(pads[i]) : ['WASD, Leertaste, E, C, winken mit X', 'Pfeile, Enter, Umschalt, Minus, winken mit N'][a.platz]))).filter(Boolean).join(' — ');
      hilfe.classList.remove('weg'); hilfe.hidden = false; setTimeout(() => hilfe.classList.add('weg'), 12000);
    }
    return betrete('hof').catch(fehler);
  }

  // ---------- Pause ----------
  // Controller an- und abgesteckt: Mitten im Spiel hält es an, bis er wieder da ist oder jemand anders weiterspielt
  input.onPad = (i, da, art) => {
    if (zustand === 'start') { startschirm.auffrischen(); return; } if (zustand !== 'spiel' || !L || !L.k) return; const wer = aktive.length === 2 ? aktive.find((a) => a.platz === i) : aktive[0]; if (!wer) return;
    if (da) anzeige.neues(art.name + (aktive.length === 2 ? ' für ' + wer.spieler.name : '') + ' ist da. ' + art.tasten.jump + ': springen, ' + art.tasten.action + ': Aktion', 4);
    else if (!L.k.szene && !host.verbunden(i)) { if (blick) kuerzeBlick(); pause(art.name + (aktive.length === 2 ? ' von ' + wer.spieler.name : '') + ' ist weg. Wieder anstecken, dann geht es weiter.'); }
  };
  function pause(hinweis) {
    if (zustand !== 'spiel') return; if (blick && typeof hinweis !== 'string') { kuerzeBlick(); return; } if (L.k.szene) { L.k.szene.ueberspringe(); return; }
    zustand = 'pause'; klang.daempfe(true); klang.spiele('menue'); host.standGeaendert(); speicher.sichere();
    menues.pause({ hinweis: typeof hinweis === 'string' ? hinweis : '', hub: L.name === 'hof', ziel: ziel.text(), lesen: () => menues.lesen(pause2), weiter, eier: () => menues.eier(pause2), zumHof: () => { weiter(); reise(L.level.zurueck || 'hof'); }, ende: () => { weiter(); speicher.sichere(); L.gespielt = true; zeigeStart().catch(fehler); }, figuren: () => { const s = speicher.platz; weiter(); speicher.sichere(); L.gespielt = true; zeigeLobby(zuordnung.length).then(() => { if (s >= 0) speicher.lade(s); }).catch(fehler); } });
  }
  function pause2() { zustand = 'spiel'; pause(); }
  function weiter() { menue.zu(); zustand = 'spiel'; klang.daempfe(false); host.standGeaendert(); for (const a of aktive) a.spieler.warSprungtaste = a.spieler.warAktion = true; }
  pauseknopf.addEventListener('click', () => { pauseknopf.blur(); pause(); });

  function zeigeAbspann() {
    if (zustand !== 'spiel') return; speicher.merke('gesehen', 'abspann'); zustand = 'laden'; anzeige.blende(true);
    warte(app.schnell ? 0 : 400).then(async () => {
      await baue('hof'); L.welt.setzeTau(0, 0, 999, 0); L.betrete([], [figur.ente, figur.hase], null); L.gespielt = true; anzeige.zeigeZaehler(false); $('herzanzeige').hidden = true; pauseknopf.hidden = true; raumecke.hidden = true;
      zustand = 'abspann'; klang.musik('abspann'); anzeige.blende(false); host.standGeaendert(); abspann.zeige(() => { abspann.zu(); (schnellstart ? zeigeLobby(zuordnung.length) : epilog()).catch(fehler); });
    }).catch(fehler);
  }
  // Nach dem Abspann noch eine kleine Szene (content/abspann.json "epilog"), dann zurück auf den Hof
  async function epilog() {
    const p = abspannDaten.epilog;
    if (p && !app.ohneSzenen) { await betrete(p.level); anzeige.leere(); if (!L.k.szene) await new Promise((r) => spieleSzene(p.szene, r)); }
    await betrete('hof');
  }
  function fehler(e) { console.error(e); zeigeMeldung('Ups, da ging etwas schief.\n' + e.message); }

  // ---------- Handys ----------
  function rolleFuer(i) { if (!aktive.length) return null; const a = aktive.find((x) => x.platz === i) || aktive[0]; return { figur: a.spieler.art, name: a.spieler.name, farbe: a.spieler.farbe }; }
  const PHASE = { start: 'start', lobby: 'lobby' };
  host.standFuer = (i) => Object.assign(lobby.standFuer(i), { phase: PHASE[zustand] || 'spiel', wechsel: app.wechselName(i), rolle: PHASE[zustand] ? null : rolleFuer(i) });
  host.onHallo = (i, wahl, neuesGeraet) => lobby.hallo(i, wahl, neuesGeraet);
  host.onWahl = (i, d) => { if (zustand === 'start') zeigeLobby(startschirm.anzahl()).then(() => lobby.wunsch(i, d)).catch(fehler); else if (zustand === 'lobby') lobby.wunsch(i, d); else lobby.bestaetige(i, d.n); };
  let handysBisher = 0;
  host.onChange = () => {
    const n = host.plaetze.filter((p) => p.conn).length; lobby.geraeteGeaendert();
    if (zustand === 'start' && n > handysBisher) zeigeLobby(startschirm.anzahl()).catch(fehler); else startschirm.auffrischen();
    handysBisher = n;
  };

  // ---------- Bild ----------
  const vK = new THREE.Vector3(), qK = new THREE.Quaternion(), mK = new THREE.Matrix4(), HOCHV = new THREE.Vector3(0, 1, 0);
  // Hinfahren, zeigen, zurück. Ein neuer Druck kürzt ab
  function blickLos(b) { if (b.an) return; b.an = true; for (const t of b.tu) if (t.anfang) t.anfang(true); }
  function kuerzeBlick() { for (const b of blicke) blickLos(b); blicke.length = 1; blick.rest = 0; }
  function blickSchritt(dt) {
    const b = blick; if (b.rest > 0 && b.q > 0.2 && (input.all.jumpDruck || input.all.actionDruck)) kuerzeBlick();
    if (b.rest > 0 && b.q < 1) { b.q = Math.min(1, b.q + dt / 0.55); if (b.q === 1) blickLos(b); }
    else { if (b.rest > 0) b.rest -= dt; else b.q -= dt / 0.45; for (const t of b.tu) if (t.geh) t.geh(dt); }
    if (b.q <= 0) { blicke.shift(); blick = blicke[0] || null; for (const a of aktive) a.spieler.warSprungtaste = a.spieler.warAktion = true; }
  }
  function stelleBlick() {
    const q = blick.q * blick.q * (3 - 2 * blick.q);
    if (blick.von) vK.copy(blick.von); else { vK.copy(camera.position).sub(blick.z); vK.y = 0; vK.normalize().multiplyScalar(8.5).add(blick.z); vK.y = blick.z.y + 4.2; }
    mK.lookAt(vK, blick.z, HOCHV); qK.setFromRotationMatrix(mK); camera.position.lerp(vK, q); camera.quaternion.slerp(qK, q);
  }
  const debug = DEBUG ? createDebug($('debug'), renderer) : null;
  const yawFuer = (i) => (app.yawFest !== undefined ? app.yawFest : geteilt() ? teilung.yawFuer(i) : kamera.yaw);

  function logik(dt) {
    if (zustand === 'spiel' && L && blick && !L.k.szene) blickSchritt(dt);
    else if (zustand === 'spiel' && L && !sprich(dt)) {
      L.step(dt, yawFuer); speicher.stand.zeit += dt; if (zustand === 'spiel' && !L.k.szene) ziel.step(dt);
      if (tauLauf) { tauLauf.t = Math.min(1, tauLauf.t + dt / 3.2); const q = tauLauf.t * tauLauf.t * (3 - 2 * tauLauf.t); L.welt.tau.z = tauLauf.v + (tauLauf.z - tauLauf.v) * q; if (tauLauf.t >= 1) tauLauf = null; }
      if (!L.k.szene) for (let i = spaeter.length - 1; i >= 0; i--) if ((spaeter[i].in -= dt) <= 0) { spaeter.splice(i, 1)[0].tu(); if (zustand !== 'spiel') break; }
    }
    input.verbraucht();
  }
  let bild = 0, mess = null, flug = null; // flug: Flugschreiber (?flug=1)
  function vorher(bildzeit) {
    if (flug) flug.anfang(); if (mess) mess.bildAnfang(bildzeit); const jetzt = performance.now(); input.update(); host.update(jetzt);
    if (zustand === 'start') { startschirm.update(); if ((bild++ & 31) === 0) startschirm.auffrischen(); }
    else if (zustand === 'lobby') lobby.update(jetzt);
    else if (zustand === 'menue' || zustand === 'pause') menue.update(jetzt);
    else if (zustand === 'abspann') abspann.update(input.all);
    else if (zustand === 'spiel' && input.all.pauseDruck) pause();
    if (zustand !== 'spiel') input.verbraucht();
  }
  let male = zeichne;
  function rendere(alpha, dt) {
    if (flug) flug.nachLogik(); if (mess) mess.nachLogik(); zeit += dt; if (!L) return; const ruhig = !MESS && speicher.einstellungen.kamera !== 'dreht'; setzeRuhig(ruhig); setzeFokus(L.k.boss && L.k.boss.hp > 0 && L.level.kamera?.fokus !== false ? L.k.boss : null);
    const kulisse = zustand === 'start' || zustand === 'menue' && !aktive.length || zustand === 'abspann';
    if (zustand === 'lobby' || zustand === 'menue') { lobby.stelle(dt); lobby.kamera(zeit); }
    else if (kulisse || !aktive.length) { const w = zeit * 0.05, r = L.level.rundblick || [0, 4, 0, 26, 12]; camera.position.set(r[0] + Math.sin(w) * r[3], r[4], r[2] + Math.cos(w) * r[3]); camera.lookAt(r[0], r[1], r[2]); }
    else if (L.k.szene || zustand === 'laden') { /* die Szene stellt die Kamera in L.bild, beim Laden bleibt sie stehen */ }
    else if (zuZweit()) teilung.update(dt, app.punkte, zustand === 'spiel' ? aktive[0].eingabe.camX : 0, zustand === 'spiel' ? aktive[1].eingabe.camX : 0, size.width, size.height, !(ruhig && L.k.boss && L.k.boss.hp > 0)); // im Bosskampf bleibt es ein Bild
    else kamera.update(dt, app.punkte, zustand === 'spiel' ? Math.max(-1, Math.min(1, aktive.reduce((s, a) => s + a.eingabe.camX, 0))) : 0, { auto: zustand === 'spiel', verdeckung: true });
    if (blick && !L.k.szene) stelleBlick();
    if (app.freieKamera) { const f = app.freieKamera; camera.position.set(f[0], f[1], f[2]); camera.lookAt(f[3], f[4], f[5]); } // nur für Prüfbilder (werkzeuge/schau.mjs)
    if (app.freieKamera || L.k.szene || blick || kulisse || !aktive.length || zustand === 'lobby' || zustand === 'menue') setzeNah(camera, 0.2);
    const zwei = geteilt(), kameras = zwei ? teilung.kameras : [camera];
    if (wackel > 0.01) { wackel *= Math.exp(-dt * 4.5); wackelZeit += dt; for (const c of kameras) { c.position.x += Math.sin(wackelZeit * 11) * wackel * 0.12; c.position.y -= Math.sin(wackelZeit * 16) * wackel * 0.4; } } // ein weiches Nachfedern, kein Rütteln (höchstens 3 Mal pro Sekunde)
    if (aktive.length) ziel.bild(zeit); L.bild(zustand === 'pause' ? 1 : alpha, zustand === 'pause' ? 0 : dt, zeit, kameras, size.height);
    for (const c of kameras) c.updateMatrixWorld();
    male(L.welt.scene, camera, zwei ? teilung.kameras : null, (c) => L.welt.fuerKamera(c));
    anzeige.update(dt, zustand === 'spiel' && !L.k.szene && !blick ? L.hinweise : null, zwei ? teilung : null);
    teilAnzeige.zeige(zwei ? teilung.anteil : 0, zwei ? aktive[teilung.links].spieler : null, zwei ? aktive[1 - teilung.links].spieler : null);
    if (zustand === 'lobby') lobby.schilder(); if (debug) debug.bild(performance.now()); if (mess) mess.bildEnde(); if (flug) flug.ende();
  }
  let halt = false; // Tests rechnen die Logik selbst (werkzeuge/)
  const loop = createLoop({ maxFps: MAX_FPS, before: vorher, step: (dt) => { if (!halt) logik(dt); }, render: rendere });

  if (params.get('flug') === '1') { const { createFlugschreiber } = await import('./engine/flugschreiber.js'); flug = window.__flug = createFlugschreiber({ renderer, arbeit: schoen ? schoen.arbeit : {}, lage: () => ({ level: L ? L.name : '', ort: app.punkte && app.punkte[0] ? [Math.round(app.punkte[0].x), Math.round(app.punkte[0].y), Math.round(app.punkte[0].z)] : null, geteilt: !!(L && aktive.length && geteilt()), zustand }) }); }
  if (DEBUG || MESS || params.get('test') === '1') window.__spiel = {
    app, figur, input, host, speicher, klang, lobby, menue, renderer, camera, anzeige, debug, size, setzeAufloesung, THREE,
    get L() { return L; }, get k() { return L && L.k; }, get aktive() { return aktive; }, get kamera() { return kamera; }, get teilung() { return teilung; }, get blick() { return blick; },
    zustand: () => zustand, betrete, reise, spieleSzene, zeigeStart, zeigeLobby, zeigeAbspann, pause, weiter, setzeZuordnung, taue,
    ziel, halte(an) { halt = an; }, logik, ohneBlick() { for (const b of blicke) blickLos(b); blicke.length = 0; blick = null; }, rendere, spaeter,
    async starte(wer, level = 'hof', von) { startschirm.zeige(false); lobby.schliesse(); menue.zu(); setzeZuordnung(standard(wer)); await betrete(level, von); },
  };
  function standard(wer) { const e = (platz, art) => ({ platz, figur: art, look: aussehen.standard(art) }); return wer === 'ente' || wer === 'hase' ? [e(0, wer)] : [e(0, 'ente'), e(1, 'hase')]; }

  $('meldung').hidden = true;
  if (START || MESS) {
    if (params.get('eier')) for (const w of ['hof', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8']) for (let i = 1; i <= Math.min(w === 'hof' ? EIER_HOF : EIER_JE_WELT, +params.get('eier')); i++) speicher.nimmEi(w, i);
    if (params.get('frei')) for (let i = 1; i < 6; i++) speicher.merke('freunde', 'freund' + i);
    app.ohneSzenen = params.get('szenen') !== '1'; setzeZuordnung(standard(MESS ? '2' : START)); await betrete(LEVEL, params.get('von'));
    if (MESS) { const { createMesslauf } = await import('./game/messlauf.js'); mess = createMesslauf({ spiel: window.__spiel, zeichne, renderer, size, setzeAufloesung, sparsam: SPARSAM, buehne: $('buehne'), fortschritt: raumecke }); male = mess.zeichne; hilfe.hidden = true; mess.stelleAuf(aktive); }
  } else await zeigeStart();
  loop.start();
}

start().catch((fehler) => { console.error(fehler); zeigeMeldung('Ups, das Spiel konnte nicht starten.\n' + fehler.message); });

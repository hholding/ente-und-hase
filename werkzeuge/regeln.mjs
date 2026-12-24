// Prüft Spielregeln, die der Bot nicht sieht, ohne Browser (ohne.mjs): Dialoge warten, ein Druck ist ein Tausch, Kamerablicke zeigen Bewegtes ...
//   node werkzeuge/regeln.mjs [dialoge,tausch,...]
import { ladeSpiel, fehler } from './ohne.mjs';
const wahl = process.argv[2] ? process.argv[2].split(',') : null, S = await ladeSpiel('?test=1&debug=1&start=ente&stufe=tv&level=hof&frei=1&szenen=1'), I = S.input, D = 1 / 60; let gut = 0, schlecht = 0;
S.halte(true); S.app.yawFest = 0;
const pruefe = (b, t) => { if (b) gut++; else schlecht++; console.log((b ? '  ok    ' : '  FEHLT ') + t); };
// Eingabe von Hand: halte({ jump: true }) drückt neu, lasse() lässt alles los, lauf(n) rechnet n Logikschritte
const setz = (z, w) => { for (const k of ['jump', 'action', 'duck', 'wechsel', 'pause']) { const neu = !!w[k]; if (neu && !z[k]) z[k + 'Druck'] = true; z[k] = neu; } for (const k of ['moveX', 'moveY', 'camX']) z[k] = w[k] || 0; };
const halte = (w, i = 0) => { setz(I.players[i], w); setz(I.all, w); }, lasse = () => { halte({}, 0); halte({}, 1); }, lauf = (n, bild = false) => { for (let i = 0; i < n; i++) { S.logik(D); if (bild) S.rendere(1, D); } };
const tippe = (w, n = 4, i = 0) => { halte(w, i); lauf(n); lasse(); lauf(2); };
async function level(name, wer = 'ente', { szenen = false } = {}) { S.app.schnell = true; S.app.ohneSzenen = !szenen; lasse(); await S.starte(wer, name); S.app.schnell = false; S.ohneBlick(); lauf(5); }
const T = {
  async dialoge() {
    await level('hof'); const satz = [['hase', 'Das ist ein ziemlich langer Satz, den man in Ruhe lesen möchte.'], ['', 'Und noch einer.']]; let fertig = false; const f = S.aktive[0].spieler, x = f.body.x, z0 = S.k.zeit; S.app.dialog(satz, () => { fertig = true; }); lauf(3); halte({ jump: true, action: true, moveX: 1 }); lauf(600);
    pruefe(!fertig, 'Gedrückt halten überspringt nichts (10 s gehalten)'); pruefe(S.k.zeit === z0 && f.body.x === x, 'Solange der Dialog wartet, steht das Spiel still');
    lasse(); lauf(600); pruefe(!fertig, 'Ohne Druck wartet der Dialog weiter'); tippe({ action: true }); lauf(20); pruefe(!fertig, 'Der erste Satz ist weg, der zweite kommt'); tippe({ jump: true }); pruefe(!fertig, 'Erster Druck: ganzer Satz'); tippe({ jump: true }); pruefe(fertig, 'Zweiter Druck: weiter, fertig');
    lauf(2); pruefe(S.k.zeit > z0, 'Danach läuft das Spiel weiter'); pruefe(f.body.vy <= 0.01, 'Der letzte Druck lässt niemanden springen');
    await level('w1', 'ente', { szenen: true }); S.spieleSzene('w1'); lauf(1200); const k = S.k; pruefe(k.szene && k.szene.nr === 0, 'Eine Szene bleibt nach 20 s beim ersten Satz'); halte({ jump: true }); lauf(400); pruefe(k.szene && k.szene.nr <= 1, 'Halten blättert höchstens einmal'); lasse(); for (let i = 0; i < 20 && k.szene; i++) { tippe({ jump: true }); lauf(10); } pruefe(!k.szene, 'Mit einzelnen Drücken geht die Szene zu Ende');
    await level('hof'); S.spieleSzene('intro'); let n = 0; for (; n < 40 * 60 && S.k.szene && !S.k.szene.schritt.sagt && S.k.szene.nr < 1; n++) lauf(1); pruefe(S.k.szene && S.k.szene.nr === 0, 'Das Intro wartet beim ersten Satz'); S.k.szene.ueberspringe(); pruefe((S.speicher.stand.gesagt || []).length > 3, 'Die letzten Sätze sind zum Nachlesen gemerkt');
  },
};
for (const [n, f] of Object.entries(T)) { if (wahl && !wahl.includes(n)) continue; console.log(n); try { await f(); } catch (e) { schlecht++; console.log('  FEHLT ' + e.stack.slice(0, 700)); } }
console.log(`${gut} ok, ${schlecht} fehlt · Fehler: ${fehler.length}`); for (const f of fehler.slice(0, 5)) console.log('  ' + f.slice(0, 500)); process.exit(schlecht || fehler.length ? 1 : 0);

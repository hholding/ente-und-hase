// Prüft Spielregeln, die der Bot nicht sieht, ohne Browser (ohne.mjs): Dialoge warten, ein Druck ist ein Tausch, Kamerablicke zeigen Bewegtes ...
//   node werkzeuge/regeln.mjs [dialoge,tausch,...]
import { ladeSpiel, fehler } from './ohne.mjs';
import { strahl } from '../src/engine/collision.js';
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
  // Kamerablick: Das Gezeigte bewegt sich, der Rest steht still, schon Eingesammeltes kommt ohne Blick, ein Druck kürzt ab
  async blicke() {
    const bis = () => { let n = 0; while (S.app.blickt() && n < 900) { lauf(1); n++; } return n; }, ei = (nr) => S.k.eier.gold.find((g) => g.nr === nr), frisch = async (l) => { S.speicher.stand.eier = {}; await level(l); lauf(90); };
    await frisch('w1'); let g = ei(7), f = S.aktive[0].spieler; S.k.setze('huehner', true); lauf(1); pruefe(S.app.blickt(), 'Ein neues Ei: Die Kamera schaut hin'); lauf(20); pruefe(g.t < 0.03, 'Solange die Kamera fährt, wartet das Ei'); const x = f.body.x, z0 = S.k.zeit; halte({ moveY: 1 }); lauf(40); pruefe(g.t > 0.3, 'Das Ei wächst, während die Kamera hinschaut'); pruefe(f.body.x === x && S.k.zeit === z0, 'Figuren und Welt stehen solange still'); lasse(); const n = bis(); pruefe(n < 120, 'Danach geht es von selbst weiter');
    S.k.setze('kerne', true); lauf(1); pruefe(S.app.blickt(), 'Das nächste Ei wird auch gezeigt'); lauf(20); tippe({ jump: true }); const m = bis(); pruefe(m < 32, 'Ein Druck kürzt die Fahrt ab (' + m + ' Schritte)'); lauf(3); pruefe(f.body.vy <= 0.01, 'Dieser Druck lässt niemanden springen'); pruefe(ei(3).t > 0, 'Das Ei ist trotzdem da');
    await level('w1'); lauf(90); ei(7).alt = true; S.k.setze('huehner', true); lauf(2); pruefe(!S.app.blickt() && ei(7).da, 'Schon eingesammelt: kein Blick');
    await frisch('w2'); const tor = S.k.dinge.find((o) => o.d && o.d.typ === 'tor'), koerper = () => S.k.solids.length; void koerper; S.k.setze('p1', true); S.k.setze('p2', true); lauf(1); pruefe(S.app.blickt(), 'Ein Tor geht auf: Die Kamera schaut hin'); S.rendere(1, D); lauf(38); const vor = S.app.blickt(); lauf(50); S.rendere(1, D); pruefe(vor && S.app.blickt() && tor.offen() === 1, 'Das Tor fährt auf, während die Kamera hinschaut'); bis();
    await frisch('w5'); g = ei(5); S.k.setze('gefahren', true); lauf(1); pruefe(S.app.blickt() && !!g.kalt, 'Eisblock: Die Kamera schaut hin, noch ist er ganz'); lauf(100); pruefe(!g.kalt, 'Er schmilzt, während die Kamera hinschaut'); bis();
    await frisch('w1'); S.k.setze('huehner', true); S.k.setze('heu', true); lauf(1); pruefe(S.app.blickt(), 'Zwei Eier auf einmal'); bis(); pruefe(ei(7).t > 0.5 && ei(2).t > 0.5, 'Beide wurden gezeigt'); lauf(5); pruefe(!S.app.blickt(), 'Und dann ist Schluss');
  },
  // Der nächste Eingang leuchtet, die Kamera zeigt ihn einmal, Buddel funkt, die Pause kennt das Ziel
  async ziele() {
    const st = () => S.speicher.stand, leer = (o = {}) => Object.assign(st(), { eier: {}, bosse: [], freunde: ['freund1', 'freund2', 'freund3', 'freund4', 'freund5'], gesehen: [], gesagt: [] }, o), fuenf = [1, 2, 3, 4, 5], Z = S.ziel; let anzahl = 0;
    const blick = (n = 400) => { for (let i = 0; i < n; i++) { lauf(1); if (S.app.blickt()) { anzahl++; let m = 0; while (S.app.blickt() && m++ < 400) lauf(1); return true; } } return false; };
    const WELTEN = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8'], IM_HAUS = ['w4', 'w7', 'w8'];
    for (const [i, w] of WELTEN.entries()) {
      const vor = WELTEN.slice(0, i), eier = Object.fromEntries(vor.map((v) => [v, fuenf])), gesehen = vor.map((v) => 'da:' + v); leer({ bosse: [...vor], eier, gesehen }); await level('hof'); const wohin = IM_HAUS.includes(w) ? 'haus' : w;
      const a = blick(), t = Z.tor && Z.tor.d.ziel; let b = true, t2 = w; if (wohin === 'haus') { lauf(60); await level('haus'); b = blick(); t2 = Z.tor && Z.tor.d.ziel; }
      const g = Z.glanz; await level(wohin === 'haus' ? 'haus' : 'hof'); const nochmal = blick(300); lauf(80); pruefe(a && b && t === wohin && t2 === w && g > 0 && !nochmal && Z.glanz === 1, w + ': Die Kamera zeigt den Eingang einmal (Hof: ' + t + (wohin === 'haus' ? ', Haus: ' + t2 : '') + '), er leuchtet weiter');
      await level(w); await level(wohin === 'haus' ? 'haus' : 'hof'); lauf(60); pruefe(!Z.tor && Z.jetzt().art === 'eier', w + ': Betreten, dann leuchtet er nicht mehr');
      st().eier[w] = fuenf; await level(w); const c = blick(); pruefe(c && Z.tor && Z.tor.d.ziel === 'b' + w[1], w + ': Der offene Frostturm wird gezeigt und leuchtet'); await level('b' + w[1]); await level(w); lauf(60); pruefe(!Z.tor, w + ': Turm betreten, dann ist er dunkel');
      st().bosse.push(w); await level(w); if (i < 7) pruefe(blick() && Z.tor && /^(hof|haus)$/.test(Z.tor.d.ziel), w + ': Nach dem Boss leuchtet der Weg nach Hause');
    }
    pruefe(Z.jetzt().art === 'rest', 'Nach Boss 8: die letzten Eier');
    // Funk
    leer({ gesehen: ['da:w1'] }); await level('w1'); S.k.aktive[0].spieler.setze(0, S.L.welt.hoeheBei(0, 45) + 0.05, 45); const gesagt = [], funke = () => { let n = 0; while (!st().gesagt.length && n++ < 60 * 200) lauf(1); const s = st().gesagt.map((x) => x[1]).join(' '); gesagt.push(s); st().gesagt = []; for (let i = 0; i < 4; i++) tippe({ jump: true }); return n / 60; };
    const t1 = funke(), t2 = funke(), t3 = funke(); pruefe(t1 > 145 && t1 < 175 && t2 > 100 && t3 > 100, 'Buddel funkt nach ' + [t1, t2, t3].map(Math.round).join(', ') + ' s ohne Fortschritt'); for (const s of gesagt) console.log('          ' + s); pruefe(new Set(gesagt).size === 3, 'Drei verschiedene Sprüche, erst vage, dann deutlicher');
    st().gesagt = []; lauf(60 * 60); S.k.setze('neuessignal', true); lauf(60 * 100); pruefe(!st().gesagt.length, 'Wer vorankommt, hört nichts');
    const zu = []; for (const n of ['hof', 'haus', ...WELTEN]) { await level(n); for (const o of S.k.dinge) if (o.portal) { const c = Z.standort(o), l = Math.hypot(c[0] - o.x, c[2] - o.z); if (strahl(S.k.solids, ...c, o.x + (c[0] - o.x) / l * 0.6, o.y + 1.4, o.z + (c[2] - o.z) / l * 0.6) < 1) zu.push(n + '>' + o.d.ziel); } } pruefe(!zu.length, 'Freie Sicht der Kamera auf jeden Eingang ' + zu); leer(); await level('w1');
    // Texte vollständig
    const D = S.app.dialoge.ziele; pruefe(WELTEN.every((w) => ['eingang', 'eier', 'turm'].every((a) => D[w][a].ziel && D[w][a].funk.length)), 'Jede Welt hat Ziele und Funksprüche'); S.pause(); const el = document.getElementById('menue'); pruefe(S.zustand() === 'pause' && Z.text().includes('von 5'), 'Pause: ' + Z.text()); void el; S.weiter();
  },
  // Die Freunde stecken in den Welten, alte Spielstände behalten sie
  async freunde() {
    const st = () => S.speicher.stand, leer = (o = {}) => Object.assign(st(), { eier: {}, bosse: [], freunde: [], gesehen: [], gesagt: [], tau: 0 }, o), alle = ['freund1', 'freund2', 'freund3', 'freund4', 'freund5'], fuenf = [1, 2, 3, 4, 5], ding = (f) => S.k.dinge.find(f), offen = (z) => { const p = ding((o) => o.portal && o.d.ziel === z); return p && p.offen; };
    leer(); await level('hof'); lauf(30); pruefe(!offen('w1') && !offen('haus') && !S.k.eier.gold.some((g) => g.da), 'Neuer Spielstand: Sonnenblume, Haus und Hof-Eier warten noch'); pruefe(S.k.dinge.filter((o) => o.d && o.d.typ === 'zuhause').every((o) => !o.figur.sichtbar), 'Auf dem Hof ist noch kein Freund');
    pruefe(S.ziel.tor && S.ziel.tor.d.ziel === 'prolog', 'Ziel: ' + S.ziel.text()); S.ohneBlick(); S.aktive[0].spieler.setze(-20, S.L.welt.hoeheBei(-20, -5) + 0.05, -5); S.app.ohneSzenen = false; lauf(4); pruefe(!!S.k.szene, 'An der Windmühle spielt die Szene'); S.k.szene.ueberspringe(); lauf(60); pruefe(offen('w1') && offen('haus') && S.k.eier.gold.some((g) => g.da), 'Danach sind Sonnenblume und Haus offen'); pruefe(S.ziel.jetzt().art === 'eingang' && S.ziel.jetzt().welt === 'w1', 'Neues Ziel: ' + S.ziel.text());
    const FREUNDE = [['w2', 'freund1', 'nase'], ['w3', 'freund4'], ['w4', 'freund2', 'mila'], ['w5', 'freund3', 'quentin'], ['w6', 'freund5', 'flitz']];
    for (const [w, f, signal] of FREUNDE) {
      const i = +w[1]; leer({ bosse: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'].slice(0, i - 1), eier: { [w]: fuenf, w1: fuenf }, freunde: FREUNDE.slice(0, i - 2).map((x) => x[1]), gesehen: ['hof:aufbruch'] }); await level(w); lauf(30); const b = 'b' + i, zu = !offen(b), art = S.ziel.jetzt().art;
      if (w === 'w4') { S.aktive[0].spieler.setze(-5, S.L.welt.hoeheBei(-5, -8) + 0.05, -8); for (const s of ['k1', 'k2', 'k3']) S.k.setze(s, true); } else { const kf = ding((o) => o.d && o.d.typ === 'kaefig'); kf.nutze(S.aktive[0].spieler); }
      for (let n = 0; n < 40; n++) { S.ohneBlick(); lauf(30, true); tippe({ jump: true }); } pruefe(zu && art === 'freund' && st().freunde.includes(f) && offen(b) && (!signal || S.k.ist(signal)), w + ': Turm zu, Freund befreit, Turm offen');
      await level('hof'); lauf(10); const h = ding((o) => o.d && o.d.typ === 'zuhause' && o.d.freund === f); pruefe(h && h.figur.sichtbar, w + ': Der Freund steht danach auf dem Hof');
    }
    leer({ freunde: alle }); await level('hof'); lauf(30); pruefe(offen('w1') && offen('haus') && S.k.eier.gold.some((g) => g.da) && S.ziel.jetzt().art === 'eingang', 'Alter Spielstand mit fünf Freunden: Der Hof ist offen'); S.app.ohneSzenen = false; S.aktive[0].spieler.setze(-20, S.L.welt.hoeheBei(-20, -5) + 0.05, -5); lauf(10); pruefe(!S.k.szene, 'Dort kommt die neue Szene nicht noch einmal');
    for (const [w, f, signal] of FREUNDE) { leer({ freunde: alle, eier: { [w]: fuenf } }); await level(w); lauf(60); const kf = ding((o) => o.d && o.d.typ === 'kaefig'); pruefe(st().freunde.length === 5 && offen('b' + w[1]) && (!kf || kf.offen) && (!signal || w === 'w4' || S.k.ist(signal)), w + ': Alter Spielstand, der Freund ist frei, der Turm offen'); void f; }
    leer({ freunde: ['freund1', 'freund2'] }); await level('hof'); lauf(10); pruefe(!offen('w1') && S.k.dinge.filter((o) => o.d && o.d.typ === 'zuhause' && o.figur.sichtbar).length === 2, 'Alter Spielstand mitten im Prolog: Zwei Freunde bleiben frei');
    // Kein Korb in einer Welt, in der der Freund noch fehlen kann, führt zu einem Pflicht-Ei: Mit fünf anderen Eiern geht es immer weiter
    leer({ freunde: [] }); await level('w1'); pruefe(!S.k.dinge.some((o) => o.d && o.d.typ === 'korb'), 'Welt 1 braucht keinen Freund');
  },
  // Ein Druck ist genau ein Tausch, egal wie lange man hält. Zu zweit winkt die Wechseltaste, am Korb tauscht sie
  async tausch() {
    const el = (id) => document.getElementById(id); S.speicher.stand.freunde = ['freund1', 'freund2', 'freund3', 'freund4', 'freund5'];
    for (const wer of ['ente', 'duo']) for (const [korb, neu] of [['hund', 'hund'], ['katze', 'katze']]) {
      await level('hof', wer); const o = S.k.dinge.find((q) => q.d && q.d.typ === 'korb' && q.d.wer === korb), a = S.aktive[0], alt = a.spieler.art; a.spieler.setze(o.x, o.y + 0.05, o.z); if (S.aktive[1]) S.aktive[1].spieler.setze(o.x + 4, S.L.welt.hoeheBei(o.x + 4, o.z + 6) + 0.05, o.z + 6); lauf(20);
      let wechsel = 0, war = a.spieler; const zaehle = (n) => { for (let i = 0; i < n; i++) { S.ohneBlick(); lauf(1, true); if (a.spieler !== war) { wechsel++; war = a.spieler; } } }, mit = (taste, n) => { wechsel = 0; halte({ [taste]: true }); zaehle(n); const g = wechsel; lasse(); zaehle(5); return g === wechsel ? g : -1; }, t = wer + ', Korb ' + korb + ': ';
      const kurz = mit('action', 6), art1 = a.spieler.art, da = !el('rolle').hidden, name = el('rolle').children[0].textContent, bann = el('banner').children[0].textContent === name; pruefe(kurz === 1 && art1 === neu, t + '100 ms gedrückt, ein Tausch (' + kurz + ')'); pruefe(da && name === a.spieler.name && !bann, t + 'Der Name steht klein am Rand (' + name + ')');
      const lang = mit('action', 120); pruefe(lang === 1 && a.spieler.art === alt, t + '2 s gehalten, ein Tausch zurück (' + lang + ')'); pruefe(el('rolle').children[0].textContent === a.spieler.name, t + 'Die neue Anzeige ersetzt die alte sofort'); for (let i = 0; i < 5; i++) mit('action', 6); pruefe(a.spieler.art === neu, t + 'Fünf Drücke, fünf Tausche'); zaehle(170); pruefe(el('rolle').hidden, t + 'Danach verschwindet sie');
      if (wer === 'duo') { pruefe(S.app.wechselName(0) === 'Tauschen', t + 'Am Korb heißt die Taste Tauschen'); const w = mit('wechsel', 120); pruefe(w === 1 && a.spieler.art === alt, t + 'Auch die Wechseltaste tauscht einmal, 2 s gehalten (' + w + ')'); a.spieler.setze(0, S.L.welt.hoeheBei(0, 14) + 0.05, 14); lauf(20); pruefe(S.app.wechselName(0) === 'Winken', t + 'Weg vom Korb heißt sie Winken'); const v = mit('wechsel', 6); pruefe(v === 0 && a.spieler.art === alt, t + 'und winkt nur'); }
      else pruefe(S.app.wechselName(0) === 'Wechseln', t + 'Allein heißt sie Wechseln');
    }
    // Der Uhu hört das Winken: mit der Aktionstaste und zu zweit mit der Wechseltaste
    for (const [wer, taste] of [['ente', 'action'], ['duo', 'action'], ['duo', 'wechsel']]) { await level('b6', wer); const B = S.k.boss; let n = 0; while (B.zustand !== 'suchen' && n++ < 1800) { S.ohneBlick(); lauf(1); } B.traut = 0; const v = B.verstecke ? B.verstecke[0] : S.k.dinge.find((o) => o.d && o.d.typ === 'versteck'); const f = S.aktive[0].spieler, r = (v.r || 1) + 0.8, w = Math.atan2(v.x - B.x0, v.z - B.z0); f.setze(v.x + Math.sin(w) * r, S.L.welt.hoeheBei(v.x + Math.sin(w) * r, v.z + Math.cos(w) * r) + 0.05, v.z + Math.cos(w) * r); lauf(8); const vor = B.zustand; halte({ [taste]: true }); lauf(3); lasse(); pruefe(vor === 'suchen' && B.zustand === 'horcht', 'Uhu, ' + wer + ', ' + taste + ': Er horcht aufs Winken (' + vor + ' > ' + B.zustand + ')'); }
  },
};
for (const [n, f] of Object.entries(T)) { if (wahl && !wahl.includes(n)) continue; console.log(n); try { await f(); } catch (e) { schlecht++; console.log('  FEHLT ' + e.stack.slice(0, 700)); } }
console.log(`${gut} ok, ${schlecht} fehlt · Fehler: ${fehler.length}`); for (const f of fehler.slice(0, 5)) console.log('  ' + f.slice(0, 500)); process.exit(schlecht || fehler.length ? 1 : 0);

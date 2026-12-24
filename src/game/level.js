// Ein Level im Betrieb: Welt, Dinge, Gegner, Eier, Herzen, Boss und Szenen, dazu die Regeln, die sie verbinden.
// main.js baut für jedes Level eins (createLevel), ruft step(dt) und bild(...) auf und gibt es mit entsorge() wieder frei.
// "k" ist der Kontext, den Dinge, Gegner und Bosse bekommen (siehe dinge.js).
import { zeigeLandezeichen } from './bau.js';
import { addBox, addCylinder, beweglich, versetze, koerperBei, groundHeightAt, baueSuche } from '../engine/collision.js';
import { baueWelt } from './welt.js';
import { DINGE } from './dinge.js';
import './leute.js';
import './dinge_riff.js';
import './dinge_dschungel.js';
import './dinge_bucht.js';
import './dinge_wald.js';
import './dinge_alm.js';
import './dinge_stadt.js';
import './dinge_nordsee.js';
import { createGegner } from './gegner.js';
import { createEier } from './eier.js';
import { createLeben, MAX_HERZEN, STURZ } from './leben.js';
import { createSzene } from './szenen.js';
import { BOSSE } from './boss/index.js';

const HOLEN = 0.5; // so lange Wechseln halten, bis die andere Figur herkommt (Sekunden)

// app: { klang, anzeige, speicher, spiel, texte, sag, reise, kamera(), geteilt(), duo, hoch, onEi, onBefreit, szeneFertig, seed }
export function createLevel(app, name, level) {
  const welt = baueWelt(level, { hoch: app.hoch, schoen: app.schoen });
  const signale = new Set(), schonMal = new Set();
  const stand = app.speicher;
  const welche = level.speicher || name; // unter diesem Kennwort liegen die Eier
  let saat = 12345;
  const k = {
    welt, stapel: welt.stapel, scene: welt.scene, solids: welt.solids, partikel: welt.partikel, name, hub: name === 'hof', app,
    figuren: [], aktive: [], traglinge: [], dinge: [], zeit: 0, boss: null, geworfen: 0, gefolgeAus: !!level.keinGefolge, rast: null,
    spiel: { hatEi: (nr) => stand.hatEi(welche, nr), kuekenZahl: () => stand.gesamt(), hatFreund: (f) => stand.hat('freunde', f), stand },
    y(d, feld) {
      if (typeof d.y === 'number') return d.y;
      if (feld === 'h') { if (typeof d.h === 'number') return d.h; if (d.auf !== undefined) return welt.gelaendeHoehe(d.x, d.z) + d.auf; return 1; }
      return welt.hoeheBei(d.x, d.z) + (d.auf || 0);
    },
    klang(n, x, z) { // weit weg hört man nichts
      if (x !== undefined && k.figuren.length && !k.figuren.some((f) => Math.hypot(f.body.x - x, f.body.z - z) < 26)) return;
      app.klang.spiele(n);
    },
    sage(p, hoehe, wer, text, sek, farbe) { app.anzeige.sage(p, hoehe, wer, text, sek, farbe); },
    text: (t) => app.text(t), name2: null, spruch: (f) => app.spruch(f), tipp: (art) => app.tipp(art, k),
    ist: (s) => signale.has(s),
    setze(s, an) {
      if (!s) return; for (const n of Array.isArray(s) ? s : [s]) { if (an) { if (!signale.has(n)) { signale.add(n); if (!schonMal.has(n)) { schonMal.add(n); k.neues++; } if ((level.merke || []).includes(n)) stand.merke('gesehen', welche + ':' + n); if (k.beiSignal) k.beiSignal(n); } } else signale.delete(n); }
    },
    // Bedingung: Signal, "!Signal", "eier>=5" (gesamt), "w1>=5" (Eier einer Welt), "boss:w1", "freunde>=5", "freund:freund1", "gesehen:x", "solo", "duo", oder eine Liste (alle)
    wenn(b) {
      if (b === undefined || b === true) return true; if (Array.isArray(b)) return b.every(k.wenn); if (b[0] === '!') return !k.wenn(b.slice(1)); if (b.includes('|')) return b.split('|').some(k.wenn);
      const m = /^(\w+)>=(\d+)$/.exec(b);
      if (m) return (m[1] === 'eier' ? stand.gesamt() : m[1] === 'freunde' ? stand.stand.freunde.length : m[1] === 'bosse' ? stand.stand.bosse.length : stand.eierIn(m[1])) >= +m[2];
      if (b.startsWith('boss:')) return stand.hat('bosse', b.slice(5)); if (b.startsWith('freund:')) return stand.hat('freunde', b.slice(7)); if (b.startsWith('gesehen:')) return stand.hat('gesehen', b.slice(8));
      if (b === 'solo') return !app.duo; if (b === 'duo') return app.duo;
      return signale.has(b);
    },
    // Kamerablick auf etwas Neues (main.js). anfang(gezeigt) kommt immer: sofort oder erst, wenn die Kamera da ist. geh(dt) bewegt es während des Blicks
    zeigeOrt(x, y, z, blick, anfang, geh) { if (!(k.zeit > 1 && !app.schnell && app.zeigeOrt(x, y, z, blick, anfang, geh)) && anfang) anfang(false); },
    zaehlt(n, i, ges) { app.anzeige.zaehlt(n, i, ges); }, uhr(s) { app.anzeige.uhr(s); },
    herz(x, y, z) { leben.fallen(x, y, z); },
    schaden(f, menge, x, z) {
      if (!f.dabei || f.wartet || f.modus === 'szene' || k.zustand === 'szene' || k.unverwundbar) return false;
      if (!f.stosse(x, z)) return false;
      k.klang('autsch'); k.partikel.puff('stern', f.body.x, f.body.y + 1, f.body.z, { zahl: 4 }); k.treffer++; nimm(f, menge); return true;
    },
    treffer: 0, neues: 0, // neues: so viele verschiedene Signale kamen schon (ziel.js: geht es voran?)
    reise(ziel, d) { app.reise(ziel, d); },
    portalOffen(d) { return (d.eier === undefined || stand.eierIn(d.welt || welche) >= d.eier) && (d.gesamt === undefined || stand.gesamt() >= d.gesamt) && (d.wenn === undefined || k.wenn(d.wenn)); },
    portalText(d) {
      const f = d.gesamt !== undefined ? d.gesamt - stand.gesamt() : d.eier !== undefined ? d.eier - stand.eierIn(d.welt || welche) : 0;
      if (d.zuText && f <= 0) return app.text(d.zuText); return f > 0 ? 'Noch zu! Es fehlen ' + f + (f === 1 ? ' goldenes Ei.' : ' goldene Eier.') : 'Hier geht es noch nicht weiter.';
    },
    inSzene: () => k.zustand === 'szene' || !!k.eiPause,
    korbText: (g, wer) => app.korbText(g, wer), tausche: (g, wer, d) => app.tausche(g, wer, d),
    addCylinder: (x, z, r, top, bottom) => addCylinder(welt.solids, x, z, r, top, bottom), addBox: (x, z, b, t, top, bottom) => addBox(welt.solids, x, z, b, t, top, bottom), beweglich: (s) => beweglich(welt.solids, s), versetze,
    wandBei: (x, y, z, r) => !!koerperBei(welt.solids, x, y, z, r), koerperBei: (x, y, z, r) => koerperBei(welt.solids, x, y, z, r), boden: (x, z, y) => groundHeightAt(welt.solids, x, z, y),
    dingTreffer(art, x, y, z, wer) { for (const o of k.dinge) if (o.treffer && o.treffer(art, x, y, z, wer)) return true; return false; },
    besiegt(g) { k.erledigt = (k.erledigt || 0) + 1; void g; },
    gegnerWeg(s) { // Signal erst, wenn alle mit demselben "setzt" weg sind
      if (!gegner.liste.some((g) => g.d.setzt === s && g.an && !g.gezaehlt)) k.setze(s, true);
    },
    wackle(st, x, z) { if (x === undefined || k.figuren.some((f) => Math.hypot(f.body.x - x, f.body.z - z) < 18)) app.wackle(st); },
    zufall: () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; },
    befreit(freund, g, f, szene) { if (stand.hat('freunde', freund)) return; stand.merke('freunde', freund); app.onBefreit(freund, g, f, k, szene); if (k.beiSignal) k.beiSignal('freund:' + freund); },
    name: (w) => app.name(w),
    ding: (id) => k.dinge.find((o) => o.d && o.d.id === id),
    alleZiele(fn) { gegner.ziele(fn); for (const o of k.dinge) if (o.ziel && o.zielAn) fn(o.x, o.y, o.z, 0.5); if (k.boss && k.boss.ziele) k.boss.ziele(fn); },
    eiTrifft(x, y, z, wer) { return !!gegner.treffer('ei', x, y, z, 0.28, wer) || k.dingTreffer('ei', x, y, z, wer) || !!(k.boss && k.boss.treffer && k.boss.treffer('ei', x, y, z, wer)); },
    kameraYaw: () => app.kameraYaw(),
    nimmEi(g, f) { nimmEi(g, f); },
  };
  k.levelName = name;

  // ---------- Aufbau ----------
  for (const s of level.merke || []) if (stand.hat('gesehen', welche + ':' + s)) signale.add(s);
  for (const d of level.dinge || []) {
    const f = DINGE[d.typ]; if (!f) { console.warn('Unbekanntes Ding:', d.typ); continue; }
    k.dinge.push(f(d, k));
  }
  const gegner = createGegner(k); k.gegner = gegner; if (welt.S) welt.S.koerper = gegner.liste; // Stufe "hoch": auch Gegner biegen das Gras
  const eier = createEier(k); k.eier = eier;
  const leben = createLeben(k, document.getElementById('herzanzeige')); k.leben = leben;
  if (level.boss) k.boss = BOSSE[level.boss.art](level.boss, k);
  for (const o of k.dinge) if (o.fertig) o.fertig();
  welt.schliesse();
  void baueSuche;

  // ---------- Regeln ----------
  function nimm(f, menge) {
    f.herzen = Math.max(0, f.herzen - menge);
    if (f.herzen > 0) return; ohnmacht(f);
  }
  function ohnmacht(f) {
    f.herzen = MAX_HERZEN; k.klang('ohnmacht'); k.ohnmachten = (k.ohnmachten || 0) + 1;
    const s = k.rast ? { x: k.rast.ort[0], y: k.rast.ort[1], z: k.rast.ort[2] } : f.startpunkt;
    k.partikel.puff('rauch', f.body.x, f.body.y + 0.5, f.body.z);
    if (f.traegtDing) f.traegtDing = null;
    f.setze(s.x, s.y + 0.05, s.z); f.sicher.x = s.x; f.sicher.y = s.y; f.sicher.z = s.z; f.schutz = f.blinken = 2;
    const w = k.figuren.find((o) => o.wartet); if (w) { w.setze(s.x + 1.1, s.y + 0.05, s.z); w.sicher.x = s.x + 1.1; w.sicher.y = s.y; w.sicher.z = s.z; }
    if (k.boss && k.boss.ohnmacht) k.boss.ohnmacht(f, !app.duo);
    k.sage(f.modell.wurzel.position, f.modell.kopfHoehe + 0.3, f.name, app.text('@uff'), 2.5, f.farbe); app.kameraSprung();
  }
  function nimmEi(g, f) {
    const neu = stand.nimmEi(welche, g.nr); g.alt = true;
    f.zeige('jubel', 2.1); f.festSeit = 2.1; f.body.vx = f.body.vz = 0; k.klang('goldei');
    if (neu) eier.schluepfe(g.x, g.y, g.z);
    app.onEi(g, f, neu, welche, k);
    if (k.beiSignal) k.beiSignal('ei' + g.nr); k.setze('ei' + g.nr, true);
  }
  // Was kann diese Figur hier mit der Aktionstaste tun? { ding, text } oder null
  function moeglich(f) {
    if (f.modus === 'griff' && f.griff && f.griff.nutzbar) { const t = f.griff.nutzbar(f); return t ? { ding: f.griff, text: t } : null; } // im Sitzen (dinge_nordsee.js)
    if (f.getragenVon || f.modus !== 'normal' || f.festSeit > 0) return null;
    if (f.traegtDing) { const t = f.traegtDing.nutzbar && f.traegtDing.nutzbar(f); if (t) return { ding: f.traegtDing, text: t }; }
    if (f.traegt) return { huckepack: true, text: 'Absetzen' };
    let best = null, d0 = 1e9;
    for (const o of k.dinge) { if (!o.nutzbar) continue; const t = o.nutzbar(f); if (!t) continue; const l = Math.hypot(o.x - f.body.x, o.z - f.body.z); if (l < d0) { d0 = l; best = { ding: o, text: t }; } }
    if (best) return best;
    if (k.boss && k.boss.nutzbar) { const t = k.boss.nutzbar(f); if (t) return { ding: k.boss, text: t }; }
    const g = gegner.nutzbar(f); if (g) return { ding: g[0], text: g[1] };
    if (f.body.grounded && Math.hypot(f.body.vx, f.body.vz) < 2.5) for (const o of k.figuren) {
      if (o === f || !o.dabei || o.getragenVon || o.traegt || o.traegtDing || o.modus !== 'normal' || !o.body.grounded) continue;
      const dx = o.body.x - f.body.x, dz = o.body.z - f.body.z, l = Math.hypot(dx, dz);
      if (l < 1.25 && Math.abs(o.body.y - f.body.y) < 0.6 && (l < 0.3 || (dx * Math.sin(f.blick) + dz * Math.cos(f.blick)) / l > 0.3)) return { heben: o, text: 'Huckepack' };
    }
    return null;
  }
  function wirbel(f) {
    f.zeige('wirbel', 0.35); f.wirbelSperre = 0.5; k.klang('wirbel'); const b = f.body; let n = 0;
    k.partikel.puff('sprint', b.x, b.y + 0.4, b.z);
    for (let i = 0; i < 4 && gegner.treffer('wirbel', b.x, b.y + 0.5, b.z, 1.25, f); i++) n++;
    k.dingTreffer('wirbel', b.x + Math.sin(f.blick) * 0.8, b.y + 0.5, b.z + Math.cos(f.blick) * 0.8, f);
    if (k.boss && k.boss.treffer) k.boss.treffer('wirbel', b.x + Math.sin(f.blick) * 0.6, b.y + 0.5, b.z + Math.cos(f.blick) * 0.6, f); void n;
  }
  function aktion(f) {
    const m = moeglich(f);
    if (m) { if (m.ding) m.ding.nutze(f); else if (m.heben) f.hebeHoch(m.heben); else f.setzeAb(); return; }
    if (f.modus !== 'normal' || f.getragenVon || f.schwimmt || f.festSeit > 0) return;
    if (f.kann.werfen && !k.gefolgeAus) eier.wirf(f); else if (f.kann.wirbel && !(f.wirbelSperre > 0)) wirbel(f);
  }
  function ereignisse(f, gesteuert) {
    const e = f.ereignisse, b = f.body;
    for (let i = 0; i < e.length; i++) {
      const n = e[i];
      if (gesteuert || n === 'bums') k.klang(n === 'greifen' && f.modus === 'klettern' ? 'tritt' : n);
      if (n === 'platsch') { const o = f.platschOrt || b; k.partikel.puff('spritzer', o.x, o.y, o.z); }
      else if (n === 'bums') { k.partikel.puff('bums', b.x, b.y + 0.05, b.z); app.wackle(0.12); }
      else if (n === 'landen') k.partikel.puff('staub', b.x, b.y + 0.05, b.z, { zahl: 4 });
      else if (n === 'doppelsprung') k.partikel.puff(f.art === 'ente' ? 'federn' : 'staub', b.x, b.y + 0.3, b.z, { zahl: 4 });
      else if (n === 'wandsprung' || n === 'wende') k.partikel.puff('staub', b.x, b.y + 0.2, b.z, { zahl: 3 });
      else if (n === 'zug') k.partikel.puff('blase', b.x, b.y + 0.4, b.z, { zahl: 3 });
      else if (n === 'zurueck' && !f.wartet && !f.geschuetzt && !level.friedlich) { nimm(f, STURZ); k.stuerze = (k.stuerze || 0) + 1; }
    }
    e.length = 0;
  }
  const hinweise = [null, null];
  let wechselZeit = 0, luftTick = 0;

  // Die andere Figur herholen (allein) oder zur anderen hin (zu zweit)
  function hole(f, zu) {
    const b = zu.body; if (f.traegt || zu.traegt === f || f.getragenVon) return;
    k.partikel.puff('rauch', f.body.x, f.body.y + 0.5, f.body.z);
    let x = b.x, y = b.y, z = b.z; const w = zu.blick;
    for (const a of [Math.PI, Math.PI / 2, -Math.PI / 2, 0]) { const nx = b.x + Math.sin(w + a) * 1.1, nz = b.z + Math.cos(w + a) * 1.1, h = groundHeightAt(welt.solids, nx, nz, b.y + 0.5); if (Math.abs(h - b.y) < 0.6 && !koerperBei(welt.solids, nx, h + 0.5, nz, 0.35)) { x = nx; z = nz; y = h; break; } }
    f.setze(x, y + 0.05, z); f.sicher.x = zu.sicher.x; f.sicher.y = zu.sicher.y; f.sicher.z = zu.sicher.z; f.blick = w; f.blinken = 0.4;
    k.partikel.puff('stern', x, y + 0.6, z); k.klang('pfiff');
  }
  k.hole = hole;

  const L = {
    k, welt, level, name, welche, hinweise,
    // Figuren hineinstellen. aktive: [{ spieler, eingabe, platz }], alle: die Figuren in der Welt
    betrete(aktive, alle, ankunft) {
      k.aktive = aktive; k.figuren = alle; k.rast = null;
      for (const f of alle) {
        const s = Object.assign({}, welt.start[f.art === 'ente' || f.art === 'hund' ? 'ente' : 'hase']);
        if (ankunft) { const w = (ankunft.blick || 0), q = f.art === 'ente' || f.art === 'hund' ? -0.6 : 0.6; s.x = ankunft.x + Math.cos(w) * q; s.z = ankunft.z - Math.sin(w) * q; s.y = welt.hoeheBei(s.x, s.z, undefined); s.blick = w; if (ankunft.y !== undefined) s.y = groundHeightAt(welt.solids, s.x, s.z, ankunft.y + 1); }
        welt.scene.add(f.modell.wurzel); zeigeLandezeichen(welt.stapel, f.schatten); f.luftMax = welt.unterwasser ? (level.luft || 40) : undefined; f.festSeit = 0; f.dabei = true;
        f.betrete(welt, s); f.herzen = MAX_HERZEN; f.luft = f.luftMax || welt.luft;
      }
      eier.neu(); leben.baueAnzeige(); if (level.friedlich) leben.verstecke(); k.zeit = 0; app.anzeige.uhr(null);
    },
    verlasse() { for (const f of k.figuren) { welt.scene.remove(f.modell.wurzel); welt.stapel.entferne(f.schatten); f.dabei = false; } leben.verstecke(); },
    // Ein Portal suchen, das zu "von" zurückführt (oder das mit der Kennung id): dort kommt man an
    ankunft(von, id) {
      const p = k.dinge.find((o) => o.portal && (id ? o.d.id === id : o.d.ziel === von)); if (!p || level.boss) return null; // in der Boss-Arena geht es immer am Start los
      const w = (p.d.dreh || 0) * Math.PI / 180, r = p.d.raus || [p.x + Math.sin(w) * ((p.d.r || 1.2) + 1.6), p.z + Math.cos(w) * ((p.d.r || 1.2) + 1.6)];
      return { x: r[0], z: r[1], y: r[2] === undefined ? p.y : r[2], blick: Math.atan2(r[0] - p.x, r[1] - p.z) };
    },
    step(dt, yawFuer) {
      welt.stapel.vorher(); k.zeit += dt;
      if (k.szene) { if (!k.szene.step(dt)) { k.szene = null; k.zustand = null; } for (const f of k.figuren) f.ereignisse.length = 0; return; }
      // Wechseln: allein die andere Figur steuern oder (gehalten) herholen
      if (!app.duo && k.figuren.length > 1) {
        const a = k.aktive[0], e = a.eingabe, andere = k.figuren.find((f) => f !== a.spieler);
        if (e.wechsel) { wechselZeit += dt; if (wechselZeit > HOLEN && wechselZeit - dt <= HOLEN) hole(andere, a.spieler); }
        else { if (wechselZeit > 0 && wechselZeit <= HOLEN || (wechselZeit === 0 && e.wechselDruck)) app.wechsle(); wechselZeit = 0; }
      } else if (app.duo) for (const a of k.aktive) { // Zu zweit winkt die Taste, am Hunde- und Katzenkorb tauscht sie. Gehalten: zum anderen hin
        const korb = k.dinge.find((o) => o.d && o.d.typ === 'korb' && o.nutzbar(a.spieler)); if (!!korb !== !!a.amKorb) { a.amKorb = !!korb; app.standNeu(); }
        a.halt = a.eingabe.wechsel ? (a.halt || 0) + dt : 0; const andere = k.aktive.find((o) => o !== a);
        if (a.eingabe.wechselDruck && korb) { korb.nutze(a.spieler); a.halt = -1e9; continue; } // erst nach dem Loslassen geht es weiter
        if (a.eingabe.wechselDruck) { a.spieler.zeige('winken', 0.8); k.klang(a.spieler.art === 'ente' ? 'quak' : 'pfiff'); if (k.boss && k.boss.gewinkt) k.boss.gewinkt(a.spieler); }
        if (a.halt > 0.9 && a.halt - dt <= 0.9 && andere) hole(a.spieler, andere.spieler);
      }
      // Figuren
      for (const f of k.figuren) {
        if (!f.dabei) continue; const i = k.aktive.findIndex((a) => a.spieler === f), a = k.aktive[i]; let ein = a ? a.eingabe : null;
        if (f.wirbelSperre > 0) f.wirbelSperre -= dt;
        if (f.festSeit > 0) { f.festSeit -= dt; ein = null; }
        if (f.modus === 'szene') { f.px = f.body.x; f.py = f.body.y; f.pz = f.body.z; continue; }
        // Im Wasser neben einem Seil oder Pult: Aktion greift danach, statt zu tauchen
        if (ein && f.schwimmt) { if (!ein.action) f.greiftStatt = false; else if (!f.warAktion && !f.taucht) f.greiftStatt = !!moeglich(f); } else f.greiftStatt = false;
        f.step(dt, ein, a ? yawFuer(i) : 0);
        if (a && ein && f.aktionGedrueckt) aktion(f);
        ereignisse(f, !!a);
        if (a && welt.unterwasser) {
          f.luft -= dt * (f.kann.schwimmen ? 0.8 : 1); if (f.luft < 8 && f.luft + dt >= 8) k.klang('luftknapp'); if (f.luft <= 0) { luftTick += dt; if (luftTick > 1.6) { luftTick = 0; k.klang('autsch'); f.blinken = 0.5; nimm(f, 5); if (f.herzen === MAX_HERZEN) f.luft = f.luftMax; } }
          if (k.zufall() < 0.01) k.partikel.puff('blase', f.body.x, f.body.y + 1, f.body.z, { zahl: 1 });
          if (welt.decke !== undefined && f.body.y > welt.decke) { f.body.y = welt.decke; f.body.vy = Math.min(0, f.body.vy); }
        }
        if (a && f.sprint && k.zufall() < 0.25) k.partikel.puff('sprint', f.body.x, f.body.y + 0.1, f.body.z, { zahl: 1 });
      }
      for (const o of k.dinge) if (o.step) o.step(dt);
      gegner.step(dt); if (k.boss) k.boss.step(dt); eier.step(dt); leben.step(dt);
      for (let i = 0; i < 2; i++) hinweise[i] = null;
      for (let i = 0; i < k.aktive.length; i++) { const m = moeglich(k.aktive[i].spieler); if (m) hinweise[i] = { p: k.aktive[i].spieler.punkt, text: m.text, h: k.aktive[i].spieler.modell.kopfHoehe + 0.35 }; }
    },
    // Einmal pro Bild, vor dem Zeichnen
    bild(alpha, dt, zeit, kameras, hoehePixel) {
      welt.stapel.zwischen(alpha);
      const punkte = k.figuren.filter((f) => f.dabei).map((f) => f.punkt);
      for (const f of k.figuren) if (f.dabei) f.render(k.szene ? 1 : alpha, dt, zeit);
      if (k.szene) k.szene.bild(dt, zeit);
      for (const o of k.dinge) if (o.bild) o.bild(zeit, dt);
      gegner.bild(zeit, dt); eier.bild(zeit, dt); leben.bild(zeit); if (k.boss) k.boss.bild(zeit, dt);
      welt.bild(zeit, dt, punkte, hoehePixel);
      welt.scene.updateMatrixWorld();
      const orte = kameras.map((c) => c.position).concat(punkte);
      welt.stapel.zeichne(orte, level.sicht || 55);
    },
    spiele(szene, fertig) { k.zustand = 'szene'; k.szene = createSzene(k, szene, app, fertig); },
    entsorge() { L.verlasse(); if (k.boss && k.boss.entsorge) k.boss.entsorge(); for (const o of k.dinge) if (o.entsorge) o.entsorge(); welt.entsorge(); },
  };
  return L;
}

// Orientierung ohne Befehle: Was ist als Nächstes dran? Der nächste Eingang leuchtet, die Kamera zeigt ihn einmal,
// und wer lange nicht vorankommt, hört Opa Buddel am Funk (erst vage, dann deutlicher). Texte: "ziele" in content/dialoge.json
import * as THREE from 'three';
import { EIER_GESAMT } from '../engine/speicher.js';

const FUNK = [150, 120, 120, 240]; // Sekunden ohne Fortschritt bis zum ersten, zweiten, dritten Spruch, danach immer wieder
const TUERM_AB = 5;                // so viele Eier einer Welt öffnen ihren Frostturm

// Lichtsäule über dem Eingang: nach oben durchsichtig, unten ein heller Ring. Radius 1, Höhe 1
function saeule() {
  const p = [], c = [], n = [], F = new THREE.Color('#ffe08a'), W = 24, e = (w, r, y, a) => { p.push(Math.sin(w) * r, y, Math.cos(w) * r); c.push(F.r, F.g, F.b, a); n.push(0, 1, 0); };
  for (let i = 0; i < W; i++) { const a = i / W * Math.PI * 2, b = (i + 1) / W * Math.PI * 2; for (const [r0, y0, a0, r1, y1, a1] of [[1, 0.02, 0.5, 0.9, 1, 0], [1, 0.012, 0.75, 1.35, 0.012, 0]]) { e(a, r0, y0, a0); e(b, r0, y0, a0); e(b, r1, y1, a1); e(a, r0, y0, a0); e(b, r1, y1, a1); e(a, r1, y1, a1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g;
}

export function createZiel({ app, speicher, lage }) { // lage(): { L, frei: Kamera und Bild sind frei für einen Blick, ruhig: kein Gespräch, keine Szene }
  const D = app.dialoge.ziele, gesehen = (s) => speicher.hat('gesehen', s), merke = (s) => { if (!gesehen(s)) speicher.merke('gesehen', s); };
  const warDa = (w) => gesehen('da:' + w) || gesehen('szene:' + w) || speicher.eierIn(w) > 0;
  const fehlt = (w) => { const f = D[w].freund; return !!f && !speicher.hat('freunde', f.kennung); }; // Der Freund, der in dieser Welt im Käfig sitzt
  let L = null, tor = null, knoten = null, glanz = 0, warte = 0, takt = 0, stille = 0, stufe = 0, stand = '', still = 0, dran = 0, letztes = 0, gezeigt = false, prolog = null;

  const Z = {
    // { art: 'prolog' | 'eingang' | 'eier' | 'freund' | 'turm' | 'rest' | 'fertig', welt }
    jetzt() {
      if (L && L.name === 'hof' && !L.k.wenn(D.prolog.bis)) return { art: 'prolog' };
      for (let i = 1; i <= 8; i++) { const w = 'w' + i; if (!speicher.hat('bosse', w)) return { art: !warDa(w) ? 'eingang' : speicher.eierIn(w) < TUERM_AB ? 'eier' : fehlt(w) ? 'freund' : 'turm', welt: w }; }
      return { art: speicher.gesamt() < EIER_GESAMT ? 'rest' : 'fertig' };
    },
    daten(z) { return z.welt ? D[z.welt][z.art] : D[z.art]; },
    // Für die Pause
    text() { const z = Z.jetzt(), t = app.text(Z.daten(z).ziel); return z.art === 'eier' ? t + ' (' + speicher.eierIn(z.welt) + ' von ' + TUERM_AB + ')' + (fehlt(z.welt) ? ', und ' + D[z.welt].freund.ziel : '') : z.art === 'freund' ? t[0].toUpperCase() + t.slice(1) : t; },
    // Der Eingang, der gerade leuchten soll: direkt oder die Tür auf dem Weg dorthin. null: keiner
    eingang(z = Z.jetzt()) {
      if (!L || L.level.boss || L.level.friedlich) return null; const suche = (ziel) => L.k.dinge.find((o) => o.portal && o.d.ziel === ziel && L.k.portalOffen(o.d)) || null, n = L.name;
      if (z.art === 'prolog') { const e = D.prolog.ort; return n !== 'hof' ? null : prolog || (prolog = { x: e.x, y: L.welt.hoeheBei(e.x, e.z), z: e.z, d: { ziel: 'prolog', r: e.r, raus: e.raus } }); }
      if (z.art === 'turm') return n === z.welt && !gesehen('da:b' + z.welt[1]) ? suche('b' + z.welt[1]) : null;
      if (z.art !== 'eingang') return null; if (n === 'hof') return suche(z.welt) || suche('haus'); if (n === 'haus') return suche(z.welt) || suche('hof');
      return speicher.hat('bosse', n) ? suche('hof') || suche('haus') : null; // Boss besiegt: heim geht es weiter
    },
    betrete(neu) { L = neu; tor = knoten = null; glanz = 0; takt = 0; warte = 0; still = 0; merke('da:' + L.name); },
    // Ein Logikschritt im laufenden Spiel
    step(dt) {
      if (!L || L.level.boss) return; const k = L.k, l = lage();
      if ((takt -= dt) <= 0) { takt = 0.5; const t = Z.eingang(); if (t !== tor) { tor = t; glanz = 0; warte = 0; gezeigt = false; } }
      if (tor && !gezeigt) { warte += dt; const kennung = 'blick:' + L.name + ':' + tor.d.ziel + ':' + (Z.jetzt().welt || ''); if (gesehen(kennung)) { gezeigt = true; glanz = glanz || 0.01; } else if (warte > 1.6 && l.frei) { gezeigt = true; merke(kennung); Z.zeige(); } else if (warte > 6) glanz = glanz || 0.01; } // im geteilten Bild leuchtet er schon, der Blick kommt, sobald beide wieder zusammen sind
      if (tor && glanz) glanz = Math.min(1, glanz + dt / 1.2);
      // Buddel am Funk: Fortschritt ist ein Ei, ein Freund, ein Boss, etwas zum ersten Mal Gesehenes oder ein neu ausgelöstes Signal
      const s = speicher.stand, jetzt = [s.freunde.length, s.bosse.length, s.gesehen.length, speicher.gesamt(), k.neues].join(); if (jetzt !== stand) { stand = jetzt; stille = stufe = 0; }
      if (L.level.friedlich) return; stille += dt; const ruht = k.aktive.length && k.aktive.every(({ spieler: f }) => (f.body.grounded || f.schwimmt) && f.modus === 'normal' && Math.hypot(f.body.vx, f.body.vz) < 0.8) && !k.gegner.liste.some((g) => g.an && k.aktive.some((a) => Math.hypot(g.x - a.spieler.body.x, g.z - a.spieler.body.z) < 7));
      still = ruht ? still + dt : 0; if (stille < FUNK[Math.min(stufe, FUNK.length - 1)] || still < 0.6 || !l.frei || !l.ruhig) return;
      const t = Z.spruch(stufe); stille = 0; stufe++; if (t) { app.klang.spiele('funk'); app.dialog([['funk', D.vorsatz[dran++ % D.vorsatz.length] + ' ' + t]]); }
    },
    // Von hier schaut die Kamera auf einen Eingang: von der Seite, auf der man auch wieder herauskommt
    standort(o) { const [rx, rz] = o.d.raus || [o.x, o.z + 4], l = Math.hypot(rx - o.x, rz - o.z) || 1; return [o.x + (rx - o.x) / l * 8.5, o.y + 4, o.z + (rz - o.z) / l * 8.5]; },
    zeige() {
      const o = tor; L.k.zeigeOrt(o.x, o.y + 1, o.z, Z.standort(o), () => { glanz = 0.01; app.klang.spiele('zauber'); }, (t) => { glanz = Math.min(1, glanz + t / 1.2); });
      if (!app.blickt()) glanz = 0.01;
    },
    // Was Buddel sagt. Bei Eiern: erst vage, dann der Name eines Eis in dieser Welt, dann der Tipp dazu
    spruch(n) {
      const z = Z.jetzt(), d = Z.daten(z), f = d.funk; if (!f) return ''; if (z.art === 'eingang' && L.name !== 'hof' && L.name !== 'haus' && n === 0) return app.text(D.zurueck.funk);
      if (z.art === 'eier' && L.name === z.welt && n > 0) { const e = Z.naechstesEi(n % 2 === 1); if (e) return D.ei[n % 2 ? 0 : 1].replace('{name}', e.name).replace('{tipp}', e.mission); }
      return f[Math.min(n, f.length - 1)];
    },
    // Ein fehlendes Ei in der Nähe, das man mit den Freunden, die schon da sind, auch bekommt
    naechstesEi(neu) {
      const b = L.k.aktive[0].spieler.body, da = L.k.eier.gold.filter((g) => !g.alt && !g.weg && g.d.mission && !(/Bruno/.test(g.d.mission) && !speicher.hat('freunde', 'freund1')) && !(/Mila|Katze/.test(g.d.mission) && !speicher.hat('freunde', 'freund2')));
      if (!neu) { const g = da.find((o) => o.nr === letztes); if (g) return g.d; }
      const wert = (g) => Math.hypot(g.x - b.x, g.z - b.z) + (/^Zu zweit/.test(g.d.mission) ? 40 : 0) + (g.nr === letztes ? 200 : 0); da.sort((p, q) => wert(p) - wert(q)); if (da[0]) letztes = da[0].nr; return da[0] && da[0].d;
    },
    bild(zeit) {
      if (!L || !tor && !knoten) return; if (!knoten) { L.k.stapel.form('zielsaeule', saeule, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false })); knoten = L.k.stapel.neu('zielsaeule'); }
      knoten.visible = !!tor && glanz > 0; if (!knoten.visible) return; const r = (tor.d.r || 1.2) * (1.25 + Math.sin(zeit * 2) * 0.06) * (0.4 + 0.6 * glanz), innen = L.name === 'haus';
      knoten.position.set(tor.x, tor.y + 0.03, tor.z); knoten.scale.set(r, (innen ? 3.4 : 7) * glanz, r); if (Math.random() < 0.08) L.k.partikel.puff('glitzer', tor.x, tor.y + 0.6, tor.z, { zahl: 1, faktor: 1.6 });
    },
    get tor() { return tor; }, get glanz() { return glanz; }, funkBald() { stille = 1e6; },
  };
  return Z;
}

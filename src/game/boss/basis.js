// Gemeinsames für alle Bosse: Zustände, Leben, Wellen am Boden, Geschosse mit Schattenmarke, Treffer von oben.
// Ein Boss ist eine Funktion (d, k) => B. d: "boss" aus der Level-Datei, k: Kontext aus level.js.
// Regeln (docs/konzeptmappe/bosse.md): 3 Treffer, nach jedem wird er schneller, vor jedem Angriff eine Warnung.
// Zeichensprache: Rot = weg da, Gelb = hüpfen, Rosa = ducken, SIGNAL = Schwachstelle (und was man auf sie wirft). Keine Warnung benutzt SIGNAL.
// Verpasste Gelegenheiten: Nach zweien leuchtet die Stelle deutlicher und das Fenster wird länger, nach der dritten funkt Opa Buddel.
// Ab drei Ohnmachten am selben Boss (in dieser Sitzung) sind Fenster und Warnungen länger und er ist langsamer.
import * as THREE from 'three';
import { male } from '../maler.js';
import { kunst, trefferlicht, puls } from '../bau.js';

export const SIGNAL = '#3dffb4';
const HILFE = 0.35, LEICHT = { ab: 3, fenster: 1.25, warnung: 1.2, tempo: 0.86 }, ohnmachten = new Map(); // je Bossart

const kurz = (w) => Math.atan2(Math.sin(w), Math.cos(w));
export { kurz };

export function bossBasis(d, k, { name, leben = 3, hoehe = 3, start = 'los' } = {}) {
  const st = k.stapel, x0 = d.x || 0, z0 = d.z || 0, y0 = d.y !== undefined ? d.y : k.welt.hoeheBei(x0, z0);
  const warnung = (m) => (kunst ? kunst.warnung(m) : m); if (kunst) st.stoff = kunst.boss;
  st.form('bosswelle', () => male((m) => { for (let i = 0; i < 40; i++) { const w = i / 40 * Math.PI * 2; m.kasten(0.17, 0.42, 0.05, i % 2 ? '#fff3b0' : '#ffd45e', [Math.sin(w), 0.21, Math.cos(w)], [0, w, 0]); } }), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 }));
  st.form('bosswelle-hoch', () => male((m) => { for (let i = 0; i < 40; i++) { const w = i / 40 * Math.PI * 2; m.kasten(0.17, 0.36, 0.05, i % 2 ? '#ffc0e0' : '#ff7ab8', [Math.sin(w), 0.98, Math.cos(w)], [0, w, 0]); } }), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 }));
  st.form('zielmarke', () => male((m) => { m.teil(new THREE.RingGeometry(0.72, 1, 28), '#e5383b', { rot: [-Math.PI / 2, 0, 0] }); m.teil(new THREE.CircleGeometry(0.3, 18), '#e5383b', { rot: [-Math.PI / 2, 0, 0] }); }), warnung(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false })));
  const ohne = (m) => { m.userData.ohneSchatten = true; return m; };
  st.form('bosslicht', () => male((m) => { m.ring(1, 0.035, SIGNAL, [0, 0, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 6; i++) { const w = i / 6 * Math.PI * 2; m.kugel(0.1, i % 2 ? '#eafff6' : SIGNAL, [Math.sin(w), 0, Math.cos(w)]); } }), ohne(new THREE.MeshBasicMaterial({ vertexColors: true })));
  st.form('bossschein', () => male((m) => { m.teil(new THREE.SphereGeometry(1, 18, 12), SIGNAL); }), ohne(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.24, depthWrite: false })));
  /* Fernseher: Ring und Schein in einem Teil, das spart einen Draw Call. Wie durchsichtig, steht dann in der Farbe */ if (!kunst) st.form('bosszeichen', () => { let n = 0; const g = male((m) => { m.ring(1, 0.035, SIGNAL, [0, 0, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 6; i++) { const w = i / 6 * Math.PI * 2; m.kugel(0.1, i % 2 ? '#eafff6' : SIGNAL, [Math.sin(w), 0, Math.cos(w)]); } for (const t of m.t) n += t.attributes.position.count; m.teil(new THREE.SphereGeometry(0.77, 18, 12), SIGNAL); }), a = g.attributes.color, c = new Float32Array(a.count * 4); for (let i = 0; i < a.count; i++) c.set([a.getX(i), a.getY(i), a.getZ(i), i < n ? 1 : 0.24], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g; }, ohne(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })));
  st.form('bosssaeule', () => male((m) => { m.teil(new THREE.CylinderGeometry(0.3, 0.5, 1, 14, 1, true), SIGNAL, { pos: [0, 0.5, 0] }); }), ohne(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true })));
  st.form('bossbahn', () => male((m) => { m.teil(new THREE.PlaneGeometry(1, 1), '#e5383b', { pos: [0, 0, 0.5], rot: [-Math.PI / 2, 0, 0] }); }), ohne(warnung(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.45, depthWrite: false }))));
  const wellen = [], schuesse = [], lichter = [], bahnen = [], pool = { bosszeichen: [], bosslicht: [], bossschein: [], bosssaeule: [], bossbahn: [] };
  // Leuchtzeichen und Bahnen werden je Bild neu bestellt (leuchte, bahn), was niemand bestellt, verschwindet
  const zeichen = (zeit) => {
    const n = { bosszeichen: 0, bosslicht: 0, bossschein: 0, bosssaeule: 0, bossbahn: 0 }, nimm = (f) => { const o = pool[f][n[f]++]; if (o) { o.visible = true; return o; } const q = st.neu(f); q.userData.immer = true; pool[f].push(q); return q; }, q = puls(zeit, 1.2), gross = 1 + B.hilfe * 0.16;
    for (const [x, y, z, r] of lichter) {
      const l = nimm(kunst ? 'bosslicht' : 'bosszeichen'), h = kunst && nimm('bossschein'), g = r * gross * (1 + 0.14 * q); l.position.set(x, y, z); l.rotation.set(Math.sin(zeit * 1.4 + x) * 0.55, zeit * 1.9, Math.cos(zeit * 1.1 + z) * 0.4); l.scale.setScalar(g * 1.12); if (h) { h.position.set(x, y, z); h.scale.setScalar(g * (0.8 + 0.12 * q)); }
      if (B.hilfe && r > 0.4) { const p = nimm('bosssaeule'); p.position.set(x, y + r * 0.6, z); p.scale.set(0.8 + r * 0.5, 4 + B.hilfe, 0.8 + r * 0.5); }
    }
    for (const [x, z, w, lang, breit] of bahnen) { const o = nimm('bossbahn'); o.position.set(x, B.y0 + 0.07, z); o.rotation.y = w; o.scale.set(breit, 1, lang); }
    for (const f in pool) for (let i = n[f]; i < pool[f].length; i++) pool[f][i].visible = false; lichter.length = bahnen.length = 0;
  };
  const B = {
    d, k, name: d.name || name, x: x0, y: y0, z: z0, x0, y0, z0, blick: 0, hp: leben, max: leben, phase: 0, zustand: start, zeit: 0, neu: true, hoehe, punkt: { x: x0, y: y0, z: z0 },
    zustaende: {}, wellen, schuesse, blinkt: 0, verpasst: 0, rat: 0, tonT: 0, chance: false,
    chancen: [], // Zustände, in denen die Schwachstelle offen ist
    chanceJetzt: () => B.chancen.includes(B.zustand),
    get hilfe() { return B.verpasst < 2 ? 0 : Math.min(2, B.verpasst - 1); },
    get ohnmachten() { return ohnmachten.get(d.art) || 0; }, set ohnmachten(n) { ohnmachten.set(d.art, n); }, get leicht() { return B.ohnmachten >= LEICHT.ab; },
    verpasse() { if (B.hp > 0 && ++B.verpasst % 3 === 0) B.rat = 0.6; },
    // Werte der Runde aus einer Liste, mit Hilfe und Erleichterung verrechnet. fenster, warnung, tempo: Namen der Felder
    werte(liste, { fenster = [], warnung = [], tempo = [] } = {}) {
      let war = '', p = null; return () => { const n = Math.min(liste.length - 1, B.phase), s = n + '|' + B.hilfe + '|' + B.leicht; if (s !== war) { war = s; p = { ...liste[n] }; const mal = (l, q) => { for (const a of l) if (p[a]) p[a] *= q; }; mal(fenster, (1 + HILFE * B.hilfe) * (B.leicht ? LEICHT.fenster : 1)); if (B.leicht) { mal(warnung, LEICHT.warnung); mal(tempo, LEICHT.tempo); } } return p; };
    },
    // Je Bild aus zeichne() bestellen: Leuchtzeichen in SIGNAL (r: Größe), roter Streifen (von x, z in Richtung w)
    leuchte(x, y, z, r = 0.8) { lichter.push([x, y, z, r]); }, leuchteAn(knoten, r) { const e = knoten.matrixWorld.elements; lichter.push([e[12], e[13], e[14], r]); }, bahn(x, z, w, lang, breit) { bahnen.push([x, z, w, lang, breit]); },
    leuchteWerfer() { for (const f of k.figuren) if (f.dabei && !f.wartet && f.kann.wurf) lichter.push([f.body.x, f.body.y + f.modell.kopfHoehe + 0.35, f.body.z, 0.2]); }, // ihr Wurfei ist gefragt
    wechsle(z) { if (B.chancen.includes(B.zustand) && !B.chancen.includes(z) && !B.ohne && !/^(getroffen|besiegt)$/.test(z)) B.verpasse(); B.zustand = z; B.zeit = 0; B.neu = true; B.n = 0; },
    sage(t, sek = 2.6) { k.sage(B.punkt, B.hoehe + 0.6, B.name, k.text(t), sek); },
    // Wer gerade am nächsten ist (die wartende Figur zählt nicht)
    naechster() { let n = null, a = 1e9; for (const f of k.figuren) { if (!f.dabei || f.wartet) continue; const l = Math.hypot(f.body.x - B.x, f.body.z - B.z); if (l < a) { a = l; n = f; } } B.fern = a; return n; },
    dreheZu(f, dt, v = 3) { if (!f) return 0; const q = kurz(Math.atan2(f.body.x - B.x, f.body.z - B.z) - B.blick); B.blick += Math.max(-dt * v, Math.min(dt * v, q)); return Math.abs(q); },
    geheZu(x, z, dt, v) { const dx = x - B.x, dz = z - B.z, l = Math.hypot(dx, dz); if (l < 0.25) return true; const q = Math.min(l, v * dt); B.x += dx / l * q; B.z += dz / l * q; B.blick += kurz(Math.atan2(dx, dz) - B.blick) * Math.min(1, dt * 9); return false; },
    // Ring am Boden, der nach außen läuft: drüberspringen. hoch: rosa Ring auf Kopfhöhe, drunter ducken
    welle(tempo, { x = B.x, z = B.z, y = B.y0, max = 24, hoch = false, schaden = 10, r = 1 } = {}) { const n = st.neu(hoch ? 'bosswelle-hoch' : 'bosswelle'); n.userData.immer = true; wellen.push({ n, x, y, z, r, tempo, max, hoch, schaden, tot: new Set() }); },
    // Wirft form im Bogen nach (x, z), dauer Sekunden. aufschlag(s): was am Boden passiert
    wirf(form, von, nach, dauer, { schaden = 10, r = 0.9, aufschlag = null, marke = true, puff = 'erde', klang = 'rums', dreh = 6, gr = 1, g = 22, bleibt = 0 } = {}) {
      const n = st.bewege(st.neu(form)), y1 = nach[1] === undefined || nach[1] === null ? k.boden(nach[0], nach[2], von[1] + 2) : nach[1]; n.scale.setScalar(gr); n.userData.immer = true; st.setze(n, von[0], von[1], von[2], 0, true);
      const m = marke ? st.neu('zielmarke') : null; if (m) { m.position.set(nach[0], y1 + 0.06, nach[2]); m.userData.immer = true; }
      const s = { n, m, x: von[0], y: von[1], z: von[2], vx: (nach[0] - von[0]) / dauer, vz: (nach[2] - von[2]) / dauer, vy: (y1 - von[1]) / dauer + g * dauer / 2, g, t: 0, dauer, r, schaden, aufschlag, puff, klang, dreh, y1, bleibt }; schuesse.push(s); return s;
    },
    entferneSchuss(s) { const i = schuesse.indexOf(s); if (i >= 0) schuesse.splice(i, 1); st.entferne(s.n); if (s.m) st.entferne(s.m); },
    // Ein Treffer am Boss
    getroffen(wer) {
      if (B.hp <= 0 || B.blinkt > 0) return false; B.hp--; B.phase = B.max - B.hp; B.blinkt = 1.2; B.verpasst = B.rat = 0; k.klang('bosstreffer'); k.partikel.puff('stern', B.x, B.y + B.hoehe * 0.8, B.z, { faktor: 2 }); k.partikel.puff('gold', B.x, B.y + B.hoehe * 0.6, B.z); k.app.wackle(0.35); k.app.anzeige.boss(B.name, B.hp, B.max);
      for (let i = 0; i < 2; i++) k.herz(B.x + (i ? 1.4 : -1.4), B.y + 1, B.z);
      if (B.hp <= 0) { ohnmachten.delete(d.art); B.wechsle('besiegt'); B.raeumeAuf(); if (B.besiegt) B.besiegt(wer); k.klang('sieg'); B.siegZeit = 0; } else B.wechsle('getroffen');
      return true;
    },
    raeumeAuf() { while (schuesse.length) B.entferneSchuss(schuesse[0]); while (wellen.length) st.entferne(wellen.pop().n); },
    // Landet eine Figur von oben auf (x, y, z)? Dann federt sie ab.
    vonOben(f, x, y, z, r, h) { const b = f.body; if (!(b.vy < -0.5 || f.stampfLandung) || Math.hypot(b.x - x, b.z - z) > r + b.r || b.y < y + h * 0.5 || b.y > y + h + 0.45) return false; f.stampf = 0; b.vy = 11; b.grounded = false; f.doppelFrei = true; f.flatterRest = f.flatterMax; f.stauchung = 0.35; f.imSprung = false; k.klang('stampfen'); return true; },
    // Alles Gemeinsame je Logikschritt. fn: Zustände des Bosses
    step(dt) {
      B.zeit += dt; if (B.blinkt > 0) B.blinkt -= dt; const war = B.neu; B.neu = false; const f = B.zustaende[B.zustand]; if (f) f(dt, B.zeit, war);
      B.punkt.x = B.x; B.punkt.y = B.y; B.punkt.z = B.z;
      { const c = B.hp > 0 && B.chanceJetzt(); if (c && (!B.chance || (B.tonT -= dt) <= 0)) { B.tonT = 2.4; k.klang('schwachstelle'); } B.chance = c; }
      if (B.rat > 0 && !B.chance && (B.rat -= dt) <= 0) { k.klang('funk'); k.app.dialog([['funk', k.text('@' + (d.art === 'rotpelz' ? 'frostomat' : d.art) + '.buddel.' + Math.min(2, Math.floor(B.phase * 3 / B.max)))]]); }
      if (B.hp <= 0) { B.siegZeit += dt; if (B.siegZeit > (d.siegNach || 1.6) && !B.gemeldet) { B.gemeldet = true; k.setze('sieg', true); k.app.onSieg(k, B); } }
      for (let i = wellen.length - 1; i >= 0; i--) {
        const w = wellen[i]; if (!w) continue; w.r += w.tempo * dt; if (w.r > w.max) { st.entferne(w.n); wellen.splice(i, 1); continue; }
        for (const g of k.figuren) { if (!g.dabei || g.wartet || w.tot.has(g)) continue; const b = g.body, l = Math.hypot(b.x - w.x, b.z - w.z); if (Math.abs(l - w.r) > 0.36) continue; if (w.hoch ? b.y + b.h > w.y + 0.8 && b.y < w.y + 1.2 : b.y < w.y + 0.42 && b.y > w.y - 1) { if (k.schaden(g, w.schaden, w.x, w.z)) w.tot.add(g); } }
      }
      for (let i = schuesse.length - 1; i >= 0; i--) {
        const s = schuesse[i]; if (!s) continue; /* ein Treffer kann mehrere auf einmal wegräumen */ if (s.liegt !== undefined) { s.liegt -= dt; if (s.liegt <= 0) { k.partikel.puff(s.puff, s.x, s.y, s.z); B.entferneSchuss(s); } continue; } if (s.gehalten) continue;
        s.t += dt; s.vy -= s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; st.setze(s.n, s.x, s.y, s.z, s.t * s.dreh);
        let weg = false; if (s.frei) { if (s.frei(s, dt)) weg = true; else if (s.y < k.boden(s.x, s.z, s.y + 1) || s.t > 4) weg = true; if (weg) { k.partikel.puff(s.puff, s.x, s.y, s.z); B.entferneSchuss(s); } continue; }
        if (s.t >= s.dauer) { s.y = s.y1; k.klang(s.klang, s.x, s.z); k.partikel.puff(s.puff, s.x, s.y1 + 0.1, s.z); if (s.schaden) for (const g of k.figuren) if (g.dabei && !g.wartet && Math.hypot(g.body.x - s.x, g.body.z - s.z) < s.r + 0.2 && Math.abs(g.body.y - s.y1) < 1.6) k.schaden(g, s.schaden, s.x + 0.01, s.z); if (s.aufschlag) s.aufschlag(s); if (s.m) { st.entferne(s.m); s.m = null; } if (s.bleibt) { s.liegt = s.bleibt; st.setze(s.n, s.x, s.y1 + s.r * 0.4, s.z, 0); } else B.entferneSchuss(s); }
      }
      if (B.immer) B.immer(dt);
    },
    bild(zeit, dt) { for (const w of wellen) { w.n.position.set(w.x, w.y + 0.03, w.z); w.n.scale.set(w.r, 1, w.r); } for (const s of schuesse) if (s.m) s.m.scale.setScalar(s.r * (1.1 - 0.3 * Math.min(1, s.t / s.dauer)) + Math.sin(zeit * 14) * 0.04); if (B.zeichne) B.zeichne(zeit, dt); zeichen(zeit); if (B.wurzel) B.wurzel.visible = !B.weg; { const w = B.wurzel || B.modell, q = B.blinkt > 0 ? trefferlicht(1.2 - B.blinkt) : 0; if (w && q !== B.hell) { B.hell = q; st.hell(w, q); } } },
    ohnmacht(f, allein) { if (B.hp <= 0) return; B.ohnmachten++; if (allein) { B.raeumeAuf(); B.ohne = true; if (B.zurueck) B.zurueck(); B.ohne = false; } },
    knall() {}, ziele: null,
  };
  k.app.anzeige.boss(B.name, B.hp, B.max);
  return B;
}

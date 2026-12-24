// Gemeinsames für alle Bosse: Zustände, Leben, Wellen am Boden, Geschosse mit Schattenmarke, Treffer von oben.
// Ein Boss ist eine Funktion (d, k) => B. d: "boss" aus der Level-Datei, k: Kontext aus level.js.
// Regeln (docs/konzeptmappe/bosse.md): 3 Treffer, nach jedem wird er schneller, vor jedem Angriff eine Warnung.
import * as THREE from 'three';
import { male } from '../maler.js';
import { kunst, trefferlicht } from '../bau.js';

const kurz = (w) => Math.atan2(Math.sin(w), Math.cos(w));
export { kurz };

export function bossBasis(d, k, { name, leben = 3, hoehe = 3, start = 'los' } = {}) {
  const st = k.stapel, x0 = d.x || 0, z0 = d.z || 0, y0 = d.y !== undefined ? d.y : k.welt.hoeheBei(x0, z0);
  const warnung = (m) => (kunst ? kunst.warnung(m) : m); if (kunst) st.stoff = kunst.boss;
  st.form('bosswelle', () => male((m) => { for (let i = 0; i < 40; i++) { const w = i / 40 * Math.PI * 2; m.kasten(0.17, 0.42, 0.05, i % 2 ? '#fff3b0' : '#ffd45e', [Math.sin(w), 0.21, Math.cos(w)], [0, w, 0]); } }), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 }));
  st.form('bosswelle-hoch', () => male((m) => { for (let i = 0; i < 40; i++) { const w = i / 40 * Math.PI * 2; m.kasten(0.17, 0.36, 0.05, i % 2 ? '#ffc0e0' : '#ff7ab8', [Math.sin(w), 0.98, Math.cos(w)], [0, w, 0]); } }), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 }));
  st.form('zielmarke', () => male((m) => { m.teil(new THREE.RingGeometry(0.72, 1, 28), '#e5383b', { rot: [-Math.PI / 2, 0, 0] }); m.teil(new THREE.CircleGeometry(0.3, 18), '#e5383b', { rot: [-Math.PI / 2, 0, 0] }); }), warnung(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false })));
  const wellen = [], schuesse = [];
  const B = {
    d, k, name: d.name || name, x: x0, y: y0, z: z0, x0, y0, z0, blick: 0, hp: leben, max: leben, phase: 0, zustand: start, zeit: 0, neu: true, hoehe, punkt: { x: x0, y: y0, z: z0 },
    zustaende: {}, wellen, schuesse, blinkt: 0,
    wechsle(z) { B.zustand = z; B.zeit = 0; B.neu = true; B.n = 0; },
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
      if (B.hp <= 0 || B.blinkt > 0) return false; B.hp--; B.phase = B.max - B.hp; B.blinkt = 1.2; k.klang('bosstreffer'); k.partikel.puff('stern', B.x, B.y + B.hoehe * 0.8, B.z, { faktor: 2 }); k.partikel.puff('gold', B.x, B.y + B.hoehe * 0.6, B.z); k.app.wackle(0.35); k.app.anzeige.boss(B.name, B.hp, B.max);
      for (let i = 0; i < 2; i++) k.herz(B.x + (i ? 1.4 : -1.4), B.y + 1, B.z);
      if (B.hp <= 0) { B.wechsle('besiegt'); B.raeumeAuf(); if (B.besiegt) B.besiegt(wer); k.klang('sieg'); B.siegZeit = 0; } else B.wechsle('getroffen');
      return true;
    },
    raeumeAuf() { while (schuesse.length) B.entferneSchuss(schuesse[0]); while (wellen.length) st.entferne(wellen.pop().n); },
    // Landet eine Figur von oben auf (x, y, z)? Dann federt sie ab.
    vonOben(f, x, y, z, r, h) { const b = f.body; if (!(b.vy < -0.5 || f.stampfLandung) || Math.hypot(b.x - x, b.z - z) > r + b.r || b.y < y + h * 0.5 || b.y > y + h + 0.45) return false; f.stampf = 0; b.vy = 11; b.grounded = false; f.doppelFrei = true; f.flatterRest = f.flatterMax; f.stauchung = 0.35; f.imSprung = false; k.klang('stampfen'); return true; },
    // Alles Gemeinsame je Logikschritt. fn: Zustände des Bosses
    step(dt) {
      B.zeit += dt; if (B.blinkt > 0) B.blinkt -= dt; const war = B.neu; B.neu = false; const f = B.zustaende[B.zustand]; if (f) f(dt, B.zeit, war);
      B.punkt.x = B.x; B.punkt.y = B.y; B.punkt.z = B.z;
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
    bild(zeit, dt) { for (const w of wellen) { w.n.position.set(w.x, w.y + 0.03, w.z); w.n.scale.set(w.r, 1, w.r); } for (const s of schuesse) if (s.m) s.m.scale.setScalar(s.r * (1.1 - 0.3 * Math.min(1, s.t / s.dauer)) + Math.sin(zeit * 14) * 0.04); if (B.zeichne) B.zeichne(zeit, dt); if (B.wurzel) B.wurzel.visible = !B.weg; { const w = B.wurzel || B.modell, q = B.blinkt > 0 ? trefferlicht(1.2 - B.blinkt) : 0; if (w && q !== B.hell) { B.hell = q; st.hell(w, q); } } },
    ohnmacht(f, allein) { if (allein && B.hp > 0) { B.raeumeAuf(); if (B.zurueck) B.zurueck(); } },
    knall() {}, ziele: null,
  };
  k.app.anzeige.boss(B.name, B.hp, B.max);
  return B;
}

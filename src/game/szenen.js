// Kleine Szenen in der Spielwelt: Kamera, Figuren, Sprechtext. Ablauf steht in content/szenen.json (docs/datenformat.md).
// Ein Schritt: { sek, kamera: [x, y, z, zielX, zielY, zielZ], bis: [...], leute: { name: { x, z, y, blick, nach: [x, z, y], geste, weg } },
//   sagt: ["rotpelz", "Satz"] oder text: "Erzähler", klang, puff: [art, x, y, z], setze, wackle, nacht }
// "ort": [x, z] oder "start" verschiebt alles dorthin, y zählt dann ab dem Boden. Pause: überspringen.
// Schritte mit Text warten auf einen Druck (dialog.js), Schritte ohne Text laufen nach "sek" von selbst weiter.
import * as THREE from 'three';
import { FIGUREN, baueFlugmaschine, kuekenBau } from './figuren.js';
import { baueSchatten, formAus } from './bau.js';
import { animiere } from './animation.js';
import { male } from './maler.js';
import { createDialog } from './dialog.js';

const weich = (t) => t * t * (3 - 2 * t), kurz = (w) => Math.atan2(Math.sin(w), Math.cos(w)), GRAD = Math.PI / 180;

export function createSzene(k, szene, app, fertig) {
  const O = szene.ort === 'start' ? [(k.welt.start.ente.x + k.welt.start.hase.x) / 2, k.welt.start.ente.z] : szene.ort || null;
  const oy = szene.y !== undefined ? szene.y : O ? k.welt.hoeheBei(O[0], O[1]) : 0, ox = O ? O[0] : 0, oz = O ? O[1] : 0;
  const cam = app.camera, leute = {}, P = new THREE.Vector3(), Z = new THREE.Vector3();
  const schritte = szene.schritte.filter((s) => k.wenn(s.wenn)); // wenn: Dieser Schritt kommt nur, wenn die Bedingung beim Beginn der Szene gilt
  let nr = -1, t = 0, S = null, ende = false, gesamt = 0; const rede = createDialog(app);
  const boden = (x, z, y) => (y === undefined ? k.boden(x, z, oy + 3) : y + oy);

  // Szenen am Start: Durch eine Tür kommt man ein paar Schritte daneben an, die Kamera schaut aber auf den Startpunkt
  if (szene.ort === 'start' && szene.figuren !== false) for (const f of k.figuren) { const s = k.welt.start[f.art === 'ente' || f.art === 'hund' ? 'ente' : 'hase']; if (Math.hypot(f.body.x - s.x, f.body.z - s.z) < 12) f.setze(s.x, s.y, s.z); }
  function hole(name) {
    if (leute[name]) return leute[name];
    const f = k.figuren.find((g) => g.art === name); let l;
    if (f) l = { f, m: f.modell, x: f.body.x, y: f.body.y, z: f.body.z, w: f.blick, spieler: true, alt: [f.body.x, f.body.y, f.body.z, f.blick] };
    else if (name.startsWith('maschine')) { const m = baueFlugmaschine(); k.scene.add(m.wurzel); l = { m, maschine: true }; }
    else if (name.startsWith('kueken')) { k.stapel.form('kueken', () => formAus(kuekenBau)); l = { m: { wurzel: k.stapel.neu('kueken') }, ding: true, kueken: true }; l.m.wurzel.userData.immer = true; }
    else if (name.startsWith('ei')) { const kalt = name === 'eikalt', form = kalt ? 'szeneneikalt' : 'szenenei'; k.stapel.form(form, () => male((m) => { m.kugel(0.3, kalt ? '#9fdcf5' : '#ffcf3a', [0, 0.32, 0], [0.84, 1.14, 0.84], kalt ? '#5fb0e0' : '#f0a322'); m.kugel(0.07, kalt ? '#ffffff' : '#fff6c8', [-0.1, 0.48, 0.2]); if (kalt) for (let i = 0; i < 5; i++) m.kugel(0.09, '#ffffff', [Math.sin(i * 1.26) * 0.2, 0.52 - (i % 2) * 0.08, Math.cos(i * 1.26) * 0.2], [1.2, 0.5, 1.2]); })); l = { m: { wurzel: k.stapel.neu(form) }, ding: true }; l.m.wurzel.userData.immer = true; }
    else { const art = name.replace(/\d+$/, ''), m = FIGUREN[art](), s = baueSchatten(); s.scale.setScalar(m.groesse || 1); k.scene.add(m.wurzel, s); l = { m, s, doppelt: k.dinge.filter((q) => q.figur && q.d && (q.wer || q.d.wer) === art) }; for (const q of l.doppelt) q.figur.szeneAus = true; }
    Object.assign(l, { x: l.x || 0, y: l.y || 0, z: l.z || 0, w: l.w || 0, tempo: 0, geste: null, zustand: { amBoden: true }, name }); leute[name] = l; return l;
  }
  if (szene.figuren !== false) for (const f of k.figuren) { hole(f.art); f.modus = 'szene'; f.body.vx = f.body.vz = 0; }
  // Gegner bleiben während der Szene unsichtbar
  const versteckt = szene.gegner ? [] : k.gegner ? k.gegner.liste.filter((g) => g.an && g.node.visible) : []; for (const g of versteckt) g.node.visible = false;
  app.kino(true);

  function weiter() {
    if (S) for (const n in leute) { const l = leute[n]; if (l.nach) { [l.x, l.y, l.z] = l.nach; l.nach = null; } } // wer weiterdrückt, überspringt auch den Weg
    nr++; t = 0; S = schritte[nr];
    if (!S) { schluss(); return; }
    const satz = S.sagt ? S.sagt[1] : S.text; S.d = S.sek || Math.max(1.6, 1.1 + (satz ? satz.length * 0.055 : 0));
    rede.zeige(S.sagt ? S.sagt[0] : '', satz);
    if (S.sagt && leute[S.sagt[0]] && !(S.leute && S.leute[S.sagt[0]] && S.leute[S.sagt[0]].geste)) leute[S.sagt[0]].rede = 1.2;
    for (const n in S.leute || {}) {
      const d = S.leute[n], l = hole(n);
      if (d.x !== undefined) { l.x = d.x + ox; l.z = d.z + oz; l.y = boden(l.x, l.z, d.y); }
      if (d.blick !== undefined) { l.ziel = d.blick * GRAD; if (d.x !== undefined || d.sofort) l.w = l.ziel; }
      l.von = [l.x, l.y, l.z]; l.nach = d.nach ? [d.nach[0] + ox, boden(d.nach[0] + ox, d.nach[1] + oz, d.nach[2]), d.nach[1] + oz] : null; l.hoch = d.hoch || 0;
      if (d.nach && d.blick === undefined) l.ziel = Math.atan2(l.nach[0] - l.x, l.nach[2] - l.z);
      if (d.geste !== undefined) { l.geste = d.geste; l.gesteT = 0; } l.weg = !!d.weg; if (d.rollt !== undefined) l.rollt = d.rollt; if (d.gr) l.m.wurzel.scale.setScalar(d.gr); l.wackeln = d.wackeln || 0; if (d.sitzt !== undefined) l.zustand.sitzt = d.sitzt;
    }
    for (const n of [].concat(S.klang || [])) app.klang.spiele(n);
    if (S.musik) app.klang.musik(S.musik);
    if (S.puff) k.partikel.puff(S.puff[0], S.puff[1] + ox, S.puff[2] + oy, S.puff[3] + oz, { faktor: 1.6 });
    if (S.tau) k.welt.tau.z = S.tau; if (S.setze) k.setze(S.setze, true); if (S.wackle) app.wackle(S.wackle); if (S.blende) app.anzeige.blitz(S.blende);
  }
  function schluss() {
    if (ende) return; ende = true; for (const g of versteckt) g.node.visible = true;
    for (const n in leute) {
      const l = leute[n];
      if (l.spieler) { const f = l.f; f.modell.wurzel.visible = true; f.modus = 'normal'; if (szene.bleibt) { f.setze(l.x, l.y, l.z); f.blick = l.w; } else { f.setze(...l.alt.slice(0, 3)); f.blick = l.alt[3]; } f.sicher.x = f.body.x; f.sicher.y = f.body.y; f.sicher.z = f.body.z; f.warSprungtaste = f.warAktion = true; }
      for (const q of l.doppelt || []) q.figur.szeneAus = false;
      if (l.spieler) continue;
      if (l.ding) k.stapel.entferne(l.m.wurzel); else { k.scene.remove(l.m.wurzel); if (l.s) k.scene.remove(l.s); l.m.wurzel.traverse((o) => { if (o.geometry && o.isSkinnedMesh) { o.geometry.dispose(); o.skeleton.dispose(); } }); }
    }
    rede.zu(); app.kino(false); app.kameraSprung(); if (fertig) fertig();
  }
  weiter();

  return {
    get nr() { return nr; }, get t() { return t; }, get schritt() { return S; }, leute, weiter, // t, schritt und leute liest nur die Prüfung (werkzeuge/szenen.mjs)
    ueberspringe() { while (S && !ende) { if (S.setze) k.setze(S.setze, true); if (S.tau) k.welt.tau.z = S.tau; nr++; S = schritte[nr]; } schluss(); },
    step(dt) {
      if (ende) return false; t += dt; gesamt += dt;
      const e = app.input.all, blaettert = rede.offen ? rede.step(dt) : t >= S.d + (S.warte || 0) || t > 0.25 && (e.jumpDruck || e.actionDruck) || app.schnell; if (blaettert) weiter();
      for (const n in leute) { const l = leute[n]; if (!l.nach || !S) continue; const q = Math.min(1, t / S.d), g = l.maschine ? weich(q) : q; l.x = l.von[0] + (l.nach[0] - l.von[0]) * g; l.z = l.von[2] + (l.nach[2] - l.von[2]) * g; l.y = l.maschine || l.ding || l.hoch ? l.von[1] + (l.nach[1] - l.von[1]) * g + Math.sin(q * Math.PI) * l.hoch : k.boden(l.x, l.z, l.y + 1); l.tempo = q < 1 && !l.hoch ? Math.min(1, Math.hypot(l.nach[0] - l.von[0], l.nach[2] - l.von[2]) / S.d / 5) : 0; if (q >= 1) l.nach = null; }
      return !ende;
    },
    bild(dt, zeit) {
      if (ende) return;
      for (const n in leute) {
        const l = leute[n], w = l.m.wurzel; w.visible = !l.weg; if (l.s) l.s.visible = !l.weg; if (l.f) l.f.schatten.visible = !l.weg; if (l.weg) continue;
        if (l.ziel !== undefined) l.w += kurz(l.ziel - l.w) * Math.min(1, dt * 7); if (!l.nach) l.tempo = 0;
        if (l.maschine) { w.position.set(l.x + Math.sin(zeit * 18) * 0.05 * l.wackeln, l.y + Math.sin(zeit * 2.1) * 0.12, l.z); w.rotation.set(Math.sin(zeit * 1.3) * 0.04, l.w, Math.sin(zeit * 1.7) * 0.05 + Math.sin(zeit * 18) * 0.06 * l.wackeln); l.m.rotor.rotation.y += dt * 26; animiere(l.m.fuchs, { tempo: 0, amBoden: true, geste: l.geste, gesteT: (zeit * 0.8) % 1 }, zeit, dt); continue; }
        w.position.set(l.x, l.y, l.z); w.rotation.y = l.w; if (l.ding) { if (l.kueken) w.position.y += Math.abs(Math.sin(zeit * 9)) * 0.12; else if (l.rollt) { const n = l.nach || [l.x, l.y, l.z], v = l.von || n; if (l.nach) l.richtung = Math.atan2(n[0] - v[0], n[2] - v[2]); const q = Math.hypot(l.x - v[0], l.z - v[2]) / 0.33 + (l.rollAlt || 0); w.rotation.order = 'YXZ'; w.rotation.set(q, l.richtung || 0, 0.25 * Math.sin(q)); w.position.y += 0.32 - 0.32 * Math.cos(q); w.position.x -= Math.sin(q) * 0.32 * Math.sin(l.richtung || 0); w.position.z -= Math.sin(q) * 0.32 * Math.cos(l.richtung || 0); } else w.rotation.y = zeit; continue; }
        if (l.rede > 0) l.rede -= dt; l.gesteT = (l.gesteT || 0) + dt; const u = l.zustand; u.tempo = l.tempo; u.amBoden = !l.hoch; u.vy = l.hoch ? 1 : 0; u.geste = l.geste || (l.rede > 0 ? 'benutzen' : null); u.gesteT = (l.gesteT * 0.6) % 1; l.m.pose.scale.set(1, 1, 1); animiere(l.m, u, zeit, dt);
        if (l.s) l.s.position.set(l.x, l.y + 0.03, l.z); if (l.f) { l.f.schatten.position.set(l.x, l.y + 0.03, l.z); l.f.punkt.x = l.x; l.f.punkt.y = l.y; l.f.punkt.z = l.z; }
      }
      if (S && S.kamera) { const a = S.kamera, b = S.bis || a, q = weich(Math.min(1, t / S.d)); P.set(a[0] + (b[0] - a[0]) * q + ox, a[1] + (b[1] - a[1]) * q + oy, a[2] + (b[2] - a[2]) * q + oz); Z.set(a[3] + (b[3] - a[3]) * q + ox, a[4] + (b[4] - a[4]) * q + oy, a[5] + (b[5] - a[5]) * q + oz); cam.position.copy(P); cam.lookAt(Z); }
      void gesamt;
    },
  };
}

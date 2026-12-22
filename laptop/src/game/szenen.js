// Anfangsszene (3 Bilder) und Schluss-Szene des Mühlenhofs, gespielt in der Spielwelt selbst.
// Ablauf und Sätze: docs/konzeptmappe/welten/00-prolog-muehlenhof.md.
// Jedes Bild hat eine Dauer, stellt Kamera und Figuren und zeigt unten eine Zeile Text.
// Mit Sprung- oder Aktionstaste geht es sofort zum nächsten Bild.
import * as THREE from 'three';
import { baueNest, baueEi, baueSchein } from './dinge.js';
import { STIL } from '../engine/stil.js';
import { baueFlugmaschine } from './tiere.js';
import { animiere } from './animation.js';
import { SAETZE } from './buddel.js';

const mix = (a, b, k) => a + (b - a) * k;
const weich = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

// text(name, satz): Zeile unten im Bild. weltSichtbar(an): Käfige, Freunde und Gegner zeigen oder verstecken.
export function createSzenen({ scene, camera, welt, licht, alle, text, weltSichtbar, klang }) {
  const g = welt.gelaende, level = welt.level;
  const N = level.nest || { x: -3.2, z: 11.1 };
  const ny = g.hoehe(N.x, N.z);
  const emmi = alle.ente.modell, hugo = alle.hase.modell;

  // Nest mit drei goldenen Eiern. Nach der Anfangsszene bleibt das leere Nest am Teich stehen.
  const nest = baueNest();
  nest.position.set(N.x, ny, N.z);
  scene.add(nest);
  const eiOrte = [[0.34, 0.3, 0.2], [-0.36, 0.3, 0.12], [0.02, 0.3, -0.4]];
  const eier = eiOrte.map(() => { const e = baueEi(0.15); e.visible = false; scene.add(e); return e; });
  const nestLicht = new THREE.PointLight('#ffc860', 0, 11, 1.6);
  scene.add(nestLicht);

  const maschine = baueFlugmaschine();
  maschine.wurzel.visible = false;
  scene.add(maschine.wurzel);

  // Die große Sonnenblume leuchtet nach der Schluss-Szene
  const sb = welt.hof && welt.hof.sonnenblume;
  const blumenSchein = baueSchein('#ffe36a', 1);
  const blumenLicht = new THREE.PointLight('#ffd75a', 0, 14, 1.6);
  if (sb) { blumenSchein.position.set(sb.x, sb.y, sb.z + 0.35); blumenLicht.position.set(sb.x, sb.y, sb.z + 1.2); }
  blumenSchein.visible = false;
  scene.add(blumenSchein, blumenLicht);
  let leuchten = 0, leuchtZiel = 0;

  const v = new THREE.Vector3();
  function kamera(px, py, pz, zx, zy, zz) { camera.position.set(px, py, pz); camera.lookAt(zx, zy, zz); }
  function stimmung(nacht) {
    licht.stimmung(nacht ? 'nacht' : 'tag');
    if (welt.hof) welt.hof.nacht(nacht);
    const u = g.wasser.material.uniforms;
    u.flach.value.set(nacht ? '#27507c' : '#8fe0ea'); u.tief.value.set(nacht ? '#0e2147' : '#2a86c8'); u.himmel.value.set(nacht ? '#33487e' : '#dff3ff');
  }
  function stelle(m, x, z, blick, zustand, zeit, dt, y) {
    m.wurzel.visible = true;
    m.wurzel.position.set(x, y === undefined ? g.hoehe(x, z) : y, z);
    m.wurzel.rotation.y = blick;
    m.pose.scale.set(1, 1, 1);
    animiere(m, zustand, zeit, dt);
  }
  function fliege(x, y, z, blick, zeit, dt, wackeln = 0) {
    const w = maschine.wurzel;
    w.visible = true;
    w.position.set(x + Math.sin(zeit * 31) * wackeln, y + Math.sin(zeit * 2.1) * 0.12 + Math.sin(zeit * 27) * wackeln, z);
    w.rotation.set(Math.sin(zeit * 1.3) * 0.04 + Math.sin(zeit * 23) * wackeln, blick, Math.sin(zeit * 1.7) * 0.05);
    maschine.rotor.rotation.y += dt * (wackeln ? 9 + Math.sin(zeit * 9) * 8 : 26);
    animiere(maschine.fuchs, { tempo: 0, amBoden: true }, zeit, dt);
    maschine.fuchs.schwanz.rotation.z = Math.sin(zeit * 3) * 0.2;
  }

  // ------------------------------------------------------------ Anfang
  const anfang = [
    { // 1. Nacht am Teich: Emmi schläft auf ihrem Nest, die Eier leuchten
      dauer: 7,
      start() {
        stimmung(true); weltSichtbar(false);
        hugo.wurzel.visible = false; maschine.wurzel.visible = false;
        eier.forEach((e, i) => { e.visible = true; e.position.set(N.x + eiOrte[i][0], ny + eiOrte[i][1], N.z + eiOrte[i][2]); e.rotation.set(0.3, i * 2, 0.4); });
        nestLicht.position.set(N.x, ny + 0.9, N.z);
        text('', 'Nacht am Mühlenhof. Emmi schläft auf ihrem Nest, und die goldenen Eier leuchten warm.');
      },
      lauf(t, dt, zeit) {
        stelle(emmi, N.x, N.z, -0.5, { tempo: 0, amBoden: true }, zeit, dt, ny + 0.2);
        schlafe(zeit);
        nestLicht.intensity = 16 + Math.sin(zeit * 2) * 2.5;
        const k = weich(t / 7), a = mix(-0.9, -0.45, k), d = mix(7.5, 5.2, k); // von Westen, an der Laterne vorbei
        kamera(N.x + Math.sin(a) * d, ny + mix(2.6, 1.7, k), N.z + Math.cos(a) * d, N.x, ny + 0.75, N.z);
      },
    },
    { // 2. Rotpelz kommt mit der Flugmaschine, der Greifarm schnappt die Eier, Emmi wacht auf
      dauer: 9.5,
      start() { text('', ''); if (klang) klang.spiele('surren'); this.gesagt = false; this.wach = false; },
      lauf(t, dt, zeit) {
        const runter = weich(t / 2.6), weg = weich((t - 5.4) / 4);
        const mx = N.x + weg * 30, my = ny + mix(13, 3.9, runter) + weg * 14, mz = N.z - weg * 38;
        fliege(mx, my, mz, mix(-0.5, 2.4, weg), zeit, dt);
        // Greifarm: fährt aus (2,6 bis 3,6 s), packt zu, fährt wieder ein
        const aus = weich((t - 2.6) / 1.0) - weich((t - 4.0) / 1.0) * 0.72;
        maschine.arm.scale.y = mix(0.3, 1.32, aus);
        const gepackt = t > 3.6;
        if (gepackt) {
          maschine.greifer.getWorldPosition(v);
          eier.forEach((e, i) => e.position.set(v.x + (i - 1) * 0.2, v.y - 0.28 - (i % 2) * 0.12, v.z + (i === 2 ? -0.16 : 0.1)));
          nestLicht.position.set(v.x, v.y, v.z);
        }
        nestLicht.intensity = 16 * (1 - weg);
        if (t > 3.9 && !this.wach) { this.wach = true; if (klang) klang.spiele('quak'); }
        if (!this.wach) { stelle(emmi, N.x, N.z, -0.5, { tempo: 0, amBoden: true }, zeit, dt, ny + 0.2); schlafe(zeit); }
        else {
          // springt auf, flattert und schaut der Maschine nach
          const huepf = Math.max(0, Math.sin((t - 3.9) * 7)) * Math.max(0, 1 - (t - 3.9) / 2.5) * 0.5;
          stelle(emmi, N.x, N.z, Math.atan2(mx - N.x, mz - N.z), { tempo: 0, amBoden: huepf < 0.05, vy: 1, flattert: t < 7 }, zeit, dt, ny + 0.2 + huepf);
          emmi.kopf.rotation.x = -0.45;
        }
        if (t > 4.6 && !this.gesagt) { this.gesagt = true; text('Rotpelz', 'Danke für die Batterien, Entchen!'); if (klang) klang.spiele('lachen'); }
        const zy = mix(ny + 1.4, my - 0.4, 0.62), zx = mix(N.x, mx, 0.6), zz = mix(N.z, mz, 0.6);
        kamera(N.x - 4.2, ny + 1.25, N.z + 6.6, zx, zy, zz);
      },
    },
    { // 3. Morgen: Am Rand der Wiese liegt Schnee, Hugo kommt angerannt
      dauer: 10.5,
      start() {
        stimmung(false); weltSichtbar(true);
        maschine.wurzel.visible = false; nestLicht.intensity = 0;
        for (const e of eier) e.visible = false;
        text('', '');
        this.satz = 0;
      },
      lauf(t, dt, zeit) {
        const ex = N.x + 1.3, ez = N.z + 1.9;
        const k = Math.min(1, t / 2.0), hx = mix(N.x + 10.5, ex + 1.7, k), hz = mix(N.z + 8.5, ez + 0.7, k);
        const blickHugo = k < 1 ? Math.atan2(ex + 1.7 - hx, ez + 0.7 - hz) : Math.atan2(ex - hx, ez - hz);
        stelle(hugo, hx, hz, blickHugo, { tempo: k < 1 ? 1 : 0, amBoden: true }, zeit, dt);
        if (k >= 1 && t < 5.4) hugo.armR.rotation.x = -2.2 + Math.sin(zeit * 8) * 0.12; // zeigt zum Schnee
        const entschlossen = t > 5.4;
        stelle(emmi, ex, ez, entschlossen ? Math.atan2(1, -1.2) : Math.atan2(hx - ex, hz - ez), { tempo: 0, amBoden: true }, zeit, dt);
        if (entschlossen) emmi.kopf.rotation.x = -0.12;
        if (t > 1.9 && this.satz === 0) { this.satz = 1; text('Hugo', 'Emmi! Da hinten schneit es. Im August!'); if (klang) klang.spiele('blase'); }
        if (entschlossen && this.satz === 1) { this.satz = 2; text('Emmi', 'Er hat meine Eier. Und ich hole sie zurück.'); if (klang) klang.spiele('quak'); }
        const z = weich(t / 10.5);
        kamera(N.x - 2.2 + z * 0.7, ny + 2.0, N.z + 7.8 - z * 0.9, ex + 0.9, ny + 0.95, ez);
      },
    },
  ];

  function schlafe(zeit) {
    for (const a of emmi.augen) a.scale.y = 0.07;
    emmi.kopf.rotation.set(0.42, 0.25, 0.18);
    emmi.pose.rotation.x = 0.1;
    emmi.rumpf.scale.y = 1 + Math.sin(zeit * 1.6) * 0.025;
  }

  // ------------------------------------------------------------ Schluss
  const M = level.muehle || { x: -13, z: -19 };
  // Rotpelz schwebt vor der Mühle, die Kamera steht erhöht davor: so sieht man ihn in der Gondel
  const FX = M.x + 4.5, FZ = M.z + 8, my0 = g.hoehe(M.x, M.z) + 8.6;
  const KX = M.x + 8.5, KZ = M.z + 19, ky0 = g.hoehe(M.x, M.z) + 8.2;
  const schluss = [
    { // Rotpelz schwebt über der Windmühle und hält seine Rede
      dauer: 11.5,
      start() {
        text('Rotpelz', 'Ihr habt eure kleinen Freunde befreit? Wie niedlich! Aber die Eier gehören meinem Frostomat 3000. Bald ist hier für immer Winter, und mein Fell wird glänzen wie nie zuvor!');
        maschine.arm.scale.y = 0.3;
        if (klang) { klang.spiele('surren'); klang.spiele('lachen'); }
      },
      lauf(t, dt, zeit) {
        fliege(FX, my0 + weich(1 - t / 1.5) * 9, FZ, 0.35, zeit, dt);
        const k = weich(t / 11.5);
        kamera(KX - k * 1.6, ky0 + k * 0.5, KZ - k * 3.2, FX - 0.4, my0 + 0.7, FZ);
      },
    },
    { // Die Maschine stottert, er fliegt davon
      dauer: 6,
      start() { text('Rotpelz', 'Das ... ist Absicht!'); if (klang) klang.spiele('stottern'); },
      lauf(t, dt, zeit) {
        const weg = weich((t - 2.4) / 3.4), sack = Math.sin(Math.min(1, t / 2.2) * Math.PI) * 1.6;
        const x = FX + weg * 34, y = my0 - sack + weg * 13, z = FZ - weg * 46;
        fliege(x, y, z, 0.35 + weg * 2.1, zeit, dt, t < 2.4 ? 0.07 : 0);
        kamera(KX - 1.6, ky0 + 0.5, KZ - 3.2, mix(FX - 0.4, x, 0.7), mix(my0 + 0.7, y, 0.7), mix(FZ, z, 0.7));
      },
    },
    { // Opa Buddel meldet sich, die große Sonnenblume beginnt zu leuchten
      dauer: 8.5,
      start() { maschine.wurzel.visible = false; leuchtZiel = 1; text('Opa Buddel', SAETZE.schluss); if (klang) { klang.spiele('funke'); klang.spiele('zauber'); } },
      lauf(t) {
        if (!sb) return;
        const k = weich(t / 8.5);
        // von schräg links oben, am Heuwagen vorbei
        kamera(sb.x - 3.2 + k, sb.y + 1.3 - k * 0.3, sb.z + 9 - k * 1.8, sb.x, sb.y - 0.25, sb.z);
      },
    },
  ];

  let bilder = null, nr = 0, t = 0, fertig = null;
  function betrete(i) { nr = i; t = 0; bilder[nr].start(); }

  const szenen = {
    get aktiv() { return !!bilder; },
    spiele(name, wennFertig) {
      bilder = name === 'anfang' ? anfang : schluss;
      fertig = wennFertig;
      betrete(0);
    },
    // weiter: Sprung- oder Aktionstaste wurde gerade gedrückt
    step(dt, weiter) {
      if (!bilder) return;
      t += dt;
      if (t >= bilder[nr].dauer || (weiter && t > 0.6)) {
        if (nr + 1 < bilder.length) betrete(nr + 1);
        else szenen.beende();
      }
    },
    render(dt, zeit) {
      leuchten += (leuchtZiel - leuchten) * Math.min(1, dt * 0.9);
      blumenSchein.visible = leuchten > 0.01;
      blumenSchein.scale.setScalar(leuchten * (STIL.nachbild ? 5 : 6.5) * (1 + Math.sin(zeit * 2.4) * 0.1));
      blumenLicht.intensity = leuchten * (STIL.nachbild ? 9 : 26); // mit Bloom reicht weniger, sonst brennt die Blüte aus
      if (bilder) bilder[nr].lauf(t, dt, zeit);
    },
    // ohneFolge: abbrechen (Esc), ohne dass danach das Spiel beginnt
    beende(ohneFolge) {
      const f = ohneFolge ? null : fertig;
      bilder = null; fertig = null;
      stimmung(false); weltSichtbar(true);
      maschine.wurzel.visible = false; nestLicht.intensity = 0;
      for (const e of eier) e.visible = false;
      text('', '');
      if (f) f();
    },
    zuruecksetzen() { leuchtZiel = 0; leuchten = 0; },
  };
  return szenen;
}

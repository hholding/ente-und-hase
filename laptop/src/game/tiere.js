// Die Nebenfiguren, selbst gebaut wie Emmi und Hugo: Bruno, Mila, Quentin, Tilda, Flitz, Opa Buddel
// und Professor Rotpelz in seiner Flugmaschine. Ursprung bei den Füßen, vorne ist +z.
// Jede Figur gibt dieselben Gelenke zurück wie in figuren.js, damit animation.js sie bewegen kann.
import * as THREE from 'three';
import { Bau, gelenk, kugel as kugelFein, kapsel as kapselFein, zylinder as zylinderFein, ring as ringFein, rundKasten, fell, stoff, glanz, metall, leuchtend, baueAuge } from '../engine/bau.js';
import { baueSchein } from './dinge.js';

const PI = Math.PI;
// Nebenfiguren sind kleiner im Bild als Emmi und Hugo: etwas gröbere Rundungen sparen gut die Hälfte der Dreiecke.
const GROB = 0.72;
const kugel = (r, seg = 28) => kugelFein(r, Math.max(8, Math.round(seg * GROB)));
const kapsel = (r, laenge, seg = 16) => kapselFein(r, laenge, Math.max(8, Math.round(seg * GROB)));
const zylinder = (r1, r2, h, seg = 20) => zylinderFein(r1, r2, h, Math.max(6, Math.round(seg * GROB)));
const ring = (r, dicke, seg = 28) => ringFein(r, dicke, Math.max(10, Math.round(seg * GROB)));
const ROSA = '#ffb0a6';

function gestell(g, kopfY = 0.4) {
  const wurzel = new THREE.Group();
  wurzel.scale.setScalar(g);
  const pose = gelenk(wurzel);
  const rumpf = gelenk(pose, 0, 0.15, 0);
  const kopf = gelenk(rumpf, 0, kopfY, 0.02);
  return { wurzel, pose, rumpf, kopf };
}

function baueArme(rumpf, pelz, pfote, { x = 0.2, y = 0.33, r = 0.05, lang = 0.08, spreiz = 0.4 } = {}) {
  return [1, -1].map((s) => {
    const g = gelenk(rumpf, s * x, y, 0.01);
    new Bau(g)
      .teil(kapsel(r, lang), pelz, { pos: [0, -0.07, 0] })
      .teil(kugel(r * 1.2, 14), pfote, { pos: [0, -0.07 - lang / 2 - r * 0.6, 0.005] })
      .fertig();
    g.rotation.set(-0.15, 0, s * spreiz);
    return g;
  });
}

function baueBeine(pose, pelz, pfote, { x = 0.1, r = 0.06, fuss = [0.9, 0.55, 1.4] } = {}) {
  return [1, -1].map((s) => {
    const g = gelenk(pose, s * x, 0.17, 0);
    new Bau(g)
      .teil(kapsel(r, 0.05), pelz, { pos: [0, -0.04, 0] })
      .teil(kugel(r * 1.25, 14), pfote, { pos: [0, -0.13, 0.035], scale: fuss })
      .fertig();
    g.rotation.y = s * 0.15;
    return g;
  });
}

function wangen(k, x, y, z) {
  for (const s of [1, -1]) k.teil(kugel(0.045, 12), stoff(ROSA, 0.9), { pos: [s * x, y, z], rot: [0, s * 0.8, 0], scale: [1, 0.65, 0.3] });
}

function fertigeFigur(t, teile, g, hoehe = 1.06) {
  return { art: 'freund', ...t, ...teile, groesse: g, hoehe: hoehe * g };
}

// ---------------------------------------------------------------- Bruno, der Hund
function baueBruno(g) {
  const t = gestell(g);
  const pelz = fell('#b9763f'), dunkel = fell('#6b4226'), hell = fell('#f5dfbc');
  const r = new Bau(t.rumpf);
  r.teil(kugel(0.22, 28), pelz, { pos: [0, 0.2, 0], scale: [1, 1.05, 0.95] });
  r.teil(kugel(0.17, 22), hell, { pos: [0, 0.17, 0.08], scale: [0.9, 0.9, 0.7] });
  r.teil(ring(0.15, 0.036, 22), stoff('#d8443f', 0.6), { pos: [0, 0.4, 0.01], rot: [PI / 2, 0, 0] });
  r.teil(zylinder(0.04, 0.04, 0.016, 14), metall('#e3b94f'), { pos: [0, 0.345, 0.155], rot: [PI / 2 - 0.3, 0, 0] });
  r.fertig();
  const schwanz = gelenk(t.rumpf, 0, 0.2, -0.19);
  new Bau(schwanz).teil(kapsel(0.036, 0.15), pelz, { pos: [0, 0.1, -0.03], rot: [-0.45, 0, 0] }).fertig();
  const km = [0, 0.24, 0.02];
  const k = new Bau(t.kopf);
  k.teil(kugel(0.27, 34), pelz, { pos: km, scale: [1.05, 0.95, 0.98] });
  k.teil(kugel(0.1, 16), dunkel, { pos: [0.125, 0.3, 0.19], scale: [1, 1.15, 0.5] }); // Augenfleck
  k.teil(kugel(0.13, 20), hell, { pos: [0, 0.16, 0.2], scale: [1.2, 0.8, 0.95] });
  k.teil(kugel(0.045, 14), glanz('#2a1d18'), { pos: [0, 0.2, 0.325], scale: [1.3, 0.9, 0.8] });
  wangen(k, 0.2, 0.17, 0.17);
  k.fertig();
  const ohren = [1, -1].map((s) => {
    const o = gelenk(t.kopf, s * 0.24, 0.4, -0.02);
    new Bau(o).teil(kugel(0.1, 16), dunkel, { pos: [s * 0.03, -0.13, 0], scale: [0.5, 1.5, 0.9] }).fertig();
    o.rotation.set(0, 0, s * 0.2);
    return o;
  });
  const augen = [1, -1].map((s) => baueAuge(t.kopf, km, [s * 0.125, 0.3, 0.25], { groesse: 0.062 }));
  const [armL, armR] = baueArme(t.rumpf, pelz, hell);
  const [beinL, beinR] = baueBeine(t.pose, pelz, hell);
  return fertigeFigur(t, { augen, ohren, armL, armR, beinL, beinR, schwanz }, g);
}

// ---------------------------------------------------------------- Mila, die Katze
function baueMila(g) {
  const t = gestell(g);
  const pelz = fell('#9ea9b6'), hell = fell('#f1f4f7'), streifen = fell('#7c8794'), rosa = stoff('#f4a7b9', 0.8);
  const r = new Bau(t.rumpf);
  r.teil(kugel(0.2, 28), pelz, { pos: [0, 0.2, 0], scale: [0.98, 1.1, 0.92] });
  r.teil(kugel(0.15, 22), hell, { pos: [0, 0.17, 0.075], scale: [0.85, 0.95, 0.7] });
  r.teil(ring(0.14, 0.028, 22), rosa, { pos: [0, 0.4, 0.01], rot: [PI / 2, 0, 0] });
  r.teil(kugel(0.03, 10), metall('#e3b94f'), { pos: [0, 0.36, 0.14] }); // Glöckchen
  r.fertig();
  const schwanz = gelenk(t.rumpf, 0, 0.12, -0.17);
  new Bau(schwanz)
    .teil(kapsel(0.036, 0.2), pelz, { pos: [0, 0.06, -0.1], rot: [-1.0, 0, 0] })
    .teil(kapsel(0.036, 0.2), pelz, { pos: [0, 0.25, -0.2], rot: [-0.15, 0, 0] })
    .teil(kugel(0.048, 12), hell, { pos: [0, 0.4, -0.19] })
    .fertig();
  const km = [0, 0.24, 0.02];
  const k = new Bau(t.kopf);
  k.teil(kugel(0.27, 34), pelz, { pos: km, scale: [1.1, 0.92, 0.96] });
  for (const s of [1, -1]) {
    k.teil(kugel(0.065, 14), hell, { pos: [s * 0.045, 0.165, 0.245], scale: [1.1, 0.8, 0.7] });
    for (const w of [0.12, -0.12]) k.teil(kapsel(0.004, 0.16, 4), stoff('#ffffff', 0.4), { pos: [s * 0.2, 0.17 + w * 0.25, 0.22], rot: [0, s * 0.5, PI / 2 + s * w] });
  }
  k.teil(kugel(0.022, 10), glanz('#f08a9c'), { pos: [0, 0.2, 0.295], scale: [1.3, 0.85, 0.8] });
  for (const x of [0, 0.075, -0.075]) k.teil(kapsel(0.017, 0.06, 6), streifen, { pos: [x, 0.47 - Math.abs(x) * 0.2, 0.15], rot: [-0.75, 0, 0] });
  wangen(k, 0.21, 0.17, 0.17);
  k.fertig();
  const ohren = [1, -1].map((s) => {
    const o = gelenk(t.kopf, s * 0.17, 0.43, 0);
    new Bau(o)
      .teil(new THREE.ConeGeometry(0.1, 0.2, 14), pelz, { pos: [0, 0.06, 0], scale: [1, 1, 0.6] })
      .teil(new THREE.ConeGeometry(0.06, 0.13, 10), rosa, { pos: [0, 0.05, 0.036], scale: [1, 1, 0.4] })
      .fertig();
    o.rotation.set(0, 0, -s * 0.3);
    return o;
  });
  const augen = [1, -1].map((s) => baueAuge(t.kopf, km, [s * 0.13, 0.29, 0.25], { groesse: 0.066, farbe: '#36553a' }));
  const [armL, armR] = baueArme(t.rumpf, pelz, hell, { x: 0.18, r: 0.045 });
  const [beinL, beinR] = baueBeine(t.pose, pelz, hell, { x: 0.09, r: 0.055 });
  return fertigeFigur(t, { augen, ohren, armL, armR, beinL, beinR, schwanz }, g, 1.2);
}

// ---------------------------------------------------------------- Quentin, der Frosch
function baueQuentin(g) {
  const t = gestell(g, 0.36);
  const gruen = fell('#7fb946'), dunkel = fell('#5f9a34'), bauch = fell('#f5eaa2');
  const r = new Bau(t.rumpf);
  r.teil(kugel(0.23, 28), gruen, { pos: [0, 0.2, 0], scale: [1.1, 0.95, 1] });
  r.teil(kugel(0.19, 22), bauch, { pos: [0, 0.17, 0.08], scale: [0.95, 0.9, 0.7] });
  for (const [x, y] of [[0.1, 0.3], [-0.08, 0.22], [0.02, 0.36]]) r.teil(kugel(0.045, 10), dunkel, { pos: [x, y, -0.2], scale: [1, 1, 0.35] });
  r.fertig();
  const km = [0, 0.2, 0.02];
  const k = new Bau(t.kopf);
  k.teil(kugel(0.26, 34), gruen, { pos: km, scale: [1.25, 0.82, 1] });
  k.teil(kugel(0.26, 30), bauch, { pos: [0, 0.125, 0.035], scale: [1.2, 0.5, 0.99] }); // heller Unterkiefer: die Farbkante ist das Lächeln
  for (const s of [1, -1]) {
    k.teil(kugel(0.1, 18), gruen, { pos: [s * 0.15, 0.4, 0.07] });
    k.teil(kugel(0.012, 6), glanz('#33521c'), { pos: [s * 0.035, 0.27, 0.272] }); // Nasenlöcher
  }
  wangen(k, 0.25, 0.2, 0.14);
  k.fertig();
  const augen = [1, -1].map((s) => baueAuge(t.kopf, [s * 0.15, 0.4, 0.05], [s * 0.155, 0.415, 0.158], { groesse: 0.062 }));
  const [armL, armR] = baueArme(t.rumpf, gruen, gruen, { x: 0.22, y: 0.3, r: 0.042, lang: 0.09, spreiz: 0.55 });
  const [beinL, beinR] = baueBeine(t.pose, gruen, gruen, { x: 0.13, r: 0.06, fuss: [1.35, 0.42, 1.75] });
  return fertigeFigur(t, { augen, armL, armR, beinL, beinR }, g, 0.98);
}

// ---------------------------------------------------------------- Tilda, die Schildkröte
function baueTilda(g) {
  const t = gestell(g);
  const haut = fell('#93b25c'), panzer = stoff('#b98a52'), platte = stoff('#93693a'), bauch = fell('#efe0ae');
  const r = new Bau(t.rumpf);
  r.teil(kugel(0.2, 26), haut, { pos: [0, 0.2, 0.02] });
  r.teil(kugel(0.18, 22), bauch, { pos: [0, 0.18, 0.09], scale: [0.9, 0.95, 0.62] });
  r.teil(kugel(0.27, 28), panzer, { pos: [0, 0.22, -0.1], scale: [1.05, 1.05, 0.8] });
  r.teil(ring(0.265, 0.035, 26), bauch, { pos: [0, 0.22, -0.04], scale: [1.05, 1.05, 1] });
  for (const [x, y] of [[0, 0.24], [0.14, 0.33], [-0.14, 0.33], [0.13, 0.12], [-0.13, 0.12], [0, 0.42], [0, 0.06]]) {
    r.teil(kugel(0.075, 6), platte, { pos: [x, y, -0.1 - 0.2 * Math.sqrt(Math.max(0, 1 - (x * x + (y - 0.22) * (y - 0.22)) / 0.08))], scale: [1, 1, 0.3] });
  }
  r.teil(new THREE.ConeGeometry(0.04, 0.1, 8), haut, { pos: [0, 0.05, -0.3], rot: [-1.9, 0, 0] });
  r.fertig();
  const km = [0, 0.22, 0.03];
  const k = new Bau(t.kopf);
  k.teil(kugel(0.24, 32), haut, { pos: km, scale: [1.05, 0.95, 1] });
  for (const s of [1, -1]) k.teil(kugel(0.011, 6), glanz('#4a6428'), { pos: [s * 0.03, 0.2, 0.268] });
  wangen(k, 0.185, 0.15, 0.17);
  // kleine Blume am Kopf
  for (let i = 0; i < 5; i++) k.teil(kugel(0.03, 8), stoff('#ffd1dc', 0.8), { pos: [0.12 + Math.cos(i * 1.257) * 0.036, 0.445 + Math.sin(i * 1.257) * 0.036, 0.09], scale: [1, 1, 0.5] });
  k.teil(kugel(0.022, 8), stoff('#ffd84f', 0.8), { pos: [0.12, 0.445, 0.105] });
  k.fertig();
  const augen = [1, -1].map((s) => baueAuge(t.kopf, km, [s * 0.115, 0.27, 0.235], { groesse: 0.06 }));
  const [armL, armR] = baueArme(t.rumpf, haut, haut, { x: 0.2, y: 0.3, r: 0.052, lang: 0.05, spreiz: 0.5 });
  const [beinL, beinR] = baueBeine(t.pose, haut, haut, { x: 0.11, r: 0.062, fuss: [1, 0.55, 1.2] });
  return fertigeFigur(t, { augen, armL, armR, beinL, beinR }, g, 1.02);
}

// ---------------------------------------------------------------- Flitz, das Eichhörnchen
function baueFlitz(g) {
  const t = gestell(g);
  const pelz = fell('#cf6a2c'), hell = fell('#f8e0c2'), dunkel = fell('#9a4a1e');
  const r = new Bau(t.rumpf);
  r.teil(kugel(0.2, 28), pelz, { pos: [0, 0.2, 0], scale: [1, 1.05, 0.95] });
  r.teil(kugel(0.15, 22), hell, { pos: [0, 0.17, 0.075], scale: [0.88, 0.95, 0.7] });
  r.fertig();
  const schwanz = gelenk(t.rumpf, 0, 0.1, -0.16);
  new Bau(schwanz)
    .teil(kugel(0.17, 20), pelz, { pos: [0, 0.2, -0.15], scale: [0.78, 1.5, 0.78] })
    .teil(kugel(0.16, 20), pelz, { pos: [0, 0.47, -0.1], scale: [0.82, 1, 0.95] })
    .teil(kugel(0.1, 16), hell, { pos: [0, 0.57, -0.01], scale: [0.9, 0.9, 1] })
    .fertig();
  const km = [0, 0.24, 0.02];
  const k = new Bau(t.kopf);
  k.teil(kugel(0.26, 34), pelz, { pos: km, scale: [1.05, 0.95, 0.98] });
  k.teil(kugel(0.1, 18), hell, { pos: [0, 0.17, 0.2], scale: [1.2, 0.8, 0.85] });
  for (const s of [1, -1]) k.teil(kugel(0.09, 16), hell, { pos: [s * 0.16, 0.16, 0.15], scale: [1, 0.85, 0.8] }); // Backen
  k.teil(kugel(0.026, 10), glanz('#3a221a'), { pos: [0, 0.21, 0.29], scale: [1.3, 0.9, 0.8] });
  k.teil(rundKasten(0.05, 0.036, 0.014, 0.006), stoff('#ffffff', 0.4), { pos: [0, 0.112, 0.262] });
  wangen(k, 0.215, 0.19, 0.16);
  k.fertig();
  const ohren = [1, -1].map((s) => {
    const o = gelenk(t.kopf, s * 0.16, 0.44, 0);
    new Bau(o)
      .teil(kugel(0.07, 14), pelz, { pos: [0, 0.05, 0], scale: [0.8, 1.3, 0.5] })
      .teil(kugel(0.04, 10), stoff(ROSA, 0.9), { pos: [0, 0.045, 0.022], scale: [0.7, 1.2, 0.4] })
      .teil(kapsel(0.014, 0.07, 6), dunkel, { pos: [0, 0.16, 0] })
      .fertig();
    o.rotation.set(0, 0, -s * 0.25);
    return o;
  });
  const augen = [1, -1].map((s) => baueAuge(t.kopf, km, [s * 0.12, 0.3, 0.245], { groesse: 0.064 }));
  const [armL, armR] = baueArme(t.rumpf, pelz, hell, { x: 0.18, r: 0.045 });
  const [beinL, beinR] = baueBeine(t.pose, pelz, hell, { x: 0.09, r: 0.055 });
  return fertigeFigur(t, { augen, ohren, armL, armR, beinL, beinR, schwanz }, g, 1.2);
}

const FREUNDE = { freund1: baueBruno, freund2: baueMila, freund3: baueQuentin, freund4: baueTilda, freund5: baueFlitz };

// kennwort: 'freund1' bis 'freund5', cfg: Eintrag aus figuren.json (für die Größe).
export function baueFreund(kennwort, cfg = {}) {
  const g = (typeof cfg.groesse === 'number' ? cfg.groesse : 0.8) * 1.05;
  return (FREUNDE[kennwort] || baueBruno)(g);
}

// ---------------------------------------------------------------- Opa Buddel, der Maulwurf
// Dicke Brille, Helm mit Grubenlampe, Hosenträger. Dazu sein Maulwurfshügel (baueHuegel).
export function baueBuddel() {
  const t = gestell(1.05);
  const pelz = fell('#6d5a51'), hell = fell('#8d776a'), pfote = fell('#f2b8a8'), gelb = stoff('#f3c433', 0.5), rot = stoff('#c9423a');
  const r = new Bau(t.rumpf);
  r.teil(kugel(0.25, 28), pelz, { pos: [0, 0.2, 0], scale: [1.05, 1, 0.98] });
  r.teil(kugel(0.2, 22), hell, { pos: [0, 0.17, 0.085], scale: [0.9, 0.9, 0.7] });
  r.teil(kugel(0.255, 24), stoff('#4f6f9a'), { pos: [0, 0.14, 0], scale: [1.06, 0.6, 1] }); // Latzhose
  for (const s of [1, -1]) {
    r.teil(kapsel(0.022, 0.3, 6), rot, { pos: [s * 0.11, 0.33, 0.2], rot: [-0.42, 0, s * 0.12] });
    r.teil(kugel(0.026, 8), metall('#e3b94f'), { pos: [s * 0.125, 0.22, 0.245] });
  }
  r.fertig();
  const km = [0, 0.24, 0.02];
  const k = new Bau(t.kopf);
  k.teil(kugel(0.27, 34), pelz, { pos: km, scale: [1.05, 0.95, 1] });
  k.teil(kugel(0.13, 20), hell, { pos: [0, 0.16, 0.2], scale: [1.1, 0.8, 1.05] });
  k.teil(kugel(0.06, 16), glanz('#f29ab0'), { pos: [0, 0.2, 0.345], scale: [1.2, 0.95, 0.9] });
  for (const s of [1, -1]) {
    k.teil(ring(0.082, 0.016, 20), metall('#e3b94f'), { pos: [s * 0.105, 0.3, 0.262], rot: [0, s * 0.3, 0] });
    k.teil(kugel(0.075, 16), glanz('#dcecf5'), { pos: [s * 0.105, 0.3, 0.25], rot: [0, s * 0.3, 0], scale: [1, 1, 0.25] });
    for (const w of [0.1, -0.1]) k.teil(kapsel(0.004, 0.15, 4), stoff('#ffffff', 0.4), { pos: [s * 0.19, 0.15 + w * 0.3, 0.2], rot: [0, s * 0.5, PI / 2 + s * w] });
  }
  k.teil(kapsel(0.012, 0.04, 6), metall('#e3b94f'), { pos: [0, 0.305, 0.285], rot: [0, 0, PI / 2] });
  // Helm mit Lampe
  k.teil(new THREE.SphereGeometry(0.275, 26, 12, 0, PI * 2, 0, PI * 0.42), gelb, { pos: [0, 0.3, 0.01], scale: [1.06, 1, 1.03] });
  k.teil(ring(0.27, 0.03, 26), gelb, { pos: [0, 0.375, 0.01], rot: [PI / 2, 0, 0], scale: [1.06, 1.05, 1] });
  k.teil(zylinder(0.07, 0.055, 0.07, 16), metall('#8b939c'), { pos: [0, 0.47, 0.25], rot: [PI / 2 - 0.25, 0, 0] });
  k.teil(zylinder(0.055, 0.055, 0.02, 16), leuchtend('#fff3b8'), { pos: [0, 0.478, 0.288], rot: [PI / 2 - 0.25, 0, 0] });
  k.fertig();
  const lampe = baueSchein('#fff0a8', 0.9);
  lampe.position.set(0, 0.48, 0.32);
  t.kopf.add(lampe);
  const augen = [1, -1].map((s) => baueAuge(t.kopf, km, [s * 0.105, 0.3, 0.272], { groesse: 0.034 }));
  const arme = [1, -1].map((s) => {
    const g = gelenk(t.rumpf, s * 0.24, 0.33, 0.02);
    const b = new Bau(g);
    b.teil(kapsel(0.06, 0.07), pelz, { pos: [0, -0.07, 0] });
    b.teil(kugel(0.085, 16), pfote, { pos: [0, -0.17, 0.02], scale: [1.1, 1, 0.7] });
    for (const x of [-0.05, 0, 0.05]) b.teil(new THREE.ConeGeometry(0.016, 0.07, 6), stoff('#fff6ea', 0.4), { pos: [x, -0.265, 0.03], rot: [PI, 0, 0] });
    b.fertig();
    g.rotation.set(-0.3, 0, s * 0.5);
    return g;
  });
  const [beinL, beinR] = baueBeine(t.pose, pelz, pfote);
  return { art: 'freund', ...t, augen, armL: arme[0], armR: arme[1], beinL, beinR, lampe, groesse: 1.05, hoehe: 1.15 };
}

export function baueHuegel() {
  const g = new THREE.Group();
  const b = new Bau(g);
  const erde = ['#7d5b3b', '#8b6845', '#6e4f33'];
  b.teil(kugel(0.85, 20), stoff(erde[0]), { pos: [0, 0, 0], scale: [1, 0.42, 1] });
  b.teil(zylinder(0.4, 0.4, 0.04, 18), stoff('#2e2018'), { pos: [0, 0.345, 0] });
  for (let i = 0; i < 11; i++) {
    const w = i * 2.4, d = 0.42 + (i % 4) * 0.12;
    b.teil(kugel(0.1 + (i % 3) * 0.04, 8), stoff(erde[i % 3]), { pos: [Math.sin(w) * d, 0.3 - d * 0.28, Math.cos(w) * d], scale: [1, 0.7, 1] });
  }
  b.fertig();
  return g;
}

// ---------------------------------------------------------------- Professor Rotpelz und seine Flugmaschine
export function baueRotpelz() {
  const t = gestell(1.15);
  const pelz = fell('#ea762c'), weiss = fell('#fff6ea'), dunkel = fell('#4a2c1e'), lila = stoff('#7b4fb0');
  const r = new Bau(t.rumpf);
  r.teil(kugel(0.21, 28), pelz, { pos: [0, 0.2, 0], scale: [1, 1.08, 0.95] });
  r.teil(kugel(0.16, 22), weiss, { pos: [0, 0.2, 0.08], scale: [0.85, 1, 0.7] });
  r.teil(ring(0.15, 0.05, 22), lila, { pos: [0, 0.4, 0.01], rot: [PI / 2, 0, 0] });
  r.teil(kapsel(0.045, 0.16), lila, { pos: [0.1, 0.3, 0.17], rot: [-0.3, 0, -0.25] });
  r.fertig();
  const schwanz = gelenk(t.rumpf, 0, 0.12, -0.16);
  new Bau(schwanz)
    .teil(kugel(0.16, 20), pelz, { pos: [0, 0.16, -0.2], rot: [-0.7, 0, 0], scale: [0.8, 1.7, 0.8] })
    .teil(kugel(0.11, 16), weiss, { pos: [0, 0.36, -0.36], rot: [-0.7, 0, 0], scale: [0.85, 1.2, 0.85] })
    .fertig();
  const km = [0, 0.24, 0.02];
  const k = new Bau(t.kopf);
  k.teil(kugel(0.26, 34), pelz, { pos: km, scale: [1.08, 0.92, 0.98] });
  k.teil(kugel(0.12, 20), weiss, { pos: [0, 0.15, 0.22], scale: [1.05, 0.72, 1.25] });
  k.teil(kugel(0.04, 12), glanz('#2a1d18'), { pos: [0, 0.185, 0.365], scale: [1.2, 0.9, 0.9] });
  for (const s of [1, -1]) {
    k.teil(kugel(0.11, 16), weiss, { pos: [s * 0.21, 0.15, 0.09], rot: [0, 0, s * 0.5], scale: [1.1, 0.6, 0.6] });
    k.teil(rundKasten(0.11, 0.024, 0.03, 0.01), stoff('#4a2c1e', 0.5), { pos: [s * 0.115, 0.365, 0.245], rot: [0, 0, -s * 0.35] }); // listige Braue
    // Fliegerbrille auf der Stirn
    k.teil(ring(0.06, 0.016, 18), metall('#e3b94f'), { pos: [s * 0.085, 0.45, 0.17], rot: [-0.55, 0, 0] });
    k.teil(kugel(0.052, 14), glanz('#7fc4e8'), { pos: [s * 0.085, 0.445, 0.165], rot: [-0.55, 0, 0], scale: [1, 1, 0.3] });
  }
  k.teil(ring(0.262, 0.016, 28), stoff('#3a2a22', 0.5), { pos: [0, 0.42, 0.02], rot: [PI / 2 + 0.25, 0, 0], scale: [1.06, 0.98, 1] });
  k.fertig();
  const ohren = [1, -1].map((s) => {
    const o = gelenk(t.kopf, s * 0.16, 0.42, -0.02);
    new Bau(o)
      .teil(new THREE.ConeGeometry(0.1, 0.24, 14), pelz, { pos: [0, 0.08, 0], scale: [1, 1, 0.6] })
      .teil(new THREE.ConeGeometry(0.05, 0.1, 12), dunkel, { pos: [0, 0.165, 0], scale: [1.05, 1, 0.65] })
      .teil(new THREE.ConeGeometry(0.06, 0.15, 10), weiss, { pos: [0, 0.06, 0.036], scale: [1, 1, 0.4] })
      .fertig();
    o.rotation.set(0, 0, -s * 0.3);
    return o;
  });
  const augen = [1, -1].map((s) => baueAuge(t.kopf, km, [s * 0.115, 0.3, 0.25], { groesse: 0.058, farbe: '#5a3a12' }));
  const [armL, armR] = baueArme(t.rumpf, pelz, dunkel, { x: 0.19, r: 0.045, lang: 0.1 });
  const [beinL, beinR] = baueBeine(t.pose, pelz, dunkel);
  return { art: 'freund', ...t, augen, ohren, armL, armR, beinL, beinR, schwanz, groesse: 1.15, hoehe: 1.3 };
}

// Kupferne Gondel mit Rotor, Scheinwerfer und Greifarm. Rotpelz sitzt drin und schaut über den Rand.
// Ursprung: Mitte des Gondelrands. Rückgabe: { wurzel, rotor, arm, greifer, fuchs }
export function baueFlugmaschine() {
  const wurzel = new THREE.Group();
  const koerper = new THREE.Group();
  wurzel.add(koerper);
  const b = new Bau(koerper);
  const kupfer = metall('#c9774a'), messing = metall('#e3b94f'), eisen = metall('#5d646d');
  b.teil(new THREE.SphereGeometry(0.78, 30, 14, 0, PI * 2, PI / 2, PI / 2), kupfer, { pos: [0, 0, 0] });
  b.teil(zylinder(0.74, 0.74, 0.03, 26), stoff('#3a2a22'), { pos: [0, -0.06, 0] });
  b.teil(ring(0.78, 0.06, 30), messing, { rot: [PI / 2, 0, 0] });
  b.teil(ring(0.69, 0.03, 30), messing, { pos: [0, -0.36, 0], rot: [PI / 2, 0, 0] });
  for (let i = 0; i < 12; i++) b.teil(kugel(0.03, 8), messing, { pos: [Math.sin(i * 0.5236) * 0.745, -0.2, Math.cos(i * 0.5236) * 0.745] });
  b.teil(zylinder(0.22, 0.32, 0.26, 16), eisen, { pos: [0, -0.85, 0] });
  for (const s of [1, -1]) {
    b.teil(kapsel(0.035, 1.8, 8), eisen, { pos: [s * 0.36, 0.86, 0], rot: [0, 0, s * 0.4] });
    b.teil(zylinder(0.07, 0.09, 0.5, 10), eisen, { pos: [s * 0.5, -0.3, -0.62], rot: [0.9, 0, 0] }); // Auspuff
  }
  b.teil(zylinder(0.13, 0.1, 0.12, 16), messing, { pos: [0, -0.3, 0.74], rot: [PI / 2, 0, 0] });
  b.teil(zylinder(0.1, 0.1, 0.02, 16), leuchtend('#fff1b0'), { pos: [0, -0.3, 0.805], rot: [PI / 2, 0, 0] });
  b.fertig();
  const lampe = baueSchein('#fff1b0', 1.6);
  lampe.position.set(0, -0.3, 0.86);
  koerper.add(lampe);

  const rotor = gelenk(koerper, 0, 1.72, 0);
  const rb = new Bau(rotor);
  rb.teil(kugel(0.1, 14), messing, {});
  for (let i = 0; i < 3; i++) {
    const w = (i / 3) * PI * 2;
    rb.teil(rundKasten(1.35, 0.03, 0.22, 0.012), stoff('#f3e7c8', 0.5), { pos: [Math.cos(w) * 0.72, 0, -Math.sin(w) * 0.72], rot: [0.16, w, 0] });
  }
  rb.fertig();

  const arm = gelenk(koerper, 0, -0.95, 0);
  new Bau(arm).teil(zylinder(0.035, 0.035, 1, 8), eisen, { pos: [0, -0.5, 0] }).fertig();
  const greifer = gelenk(arm, 0, -1, 0);
  const gb = new Bau(greifer);
  gb.teil(kugel(0.08, 12), messing, {});
  for (let i = 0; i < 3; i++) gb.teil(new THREE.TorusGeometry(0.2, 0.026, 8, 12, PI * 0.62), eisen, { pos: [0, -0.02, 0], rot: [0, (i / 3) * PI * 2, PI + 0.6] });
  gb.fertig();

  const fuchs = baueRotpelz();
  fuchs.wurzel.position.set(0, -0.62, 0);
  koerper.add(fuchs.wurzel);
  wurzel.scale.setScalar(1.5);
  return { wurzel, koerper, rotor, arm, greifer, fuchs };
}

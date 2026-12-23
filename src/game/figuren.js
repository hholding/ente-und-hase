// Alle Figuren: Emmi, Hugo, ihre Freunde, Opa Buddel, Professor Rotpelz mit Flugmaschine, Kapitän Pelikan, Küken.
// Selbst gebaut aus weichen Formen nach docs/konzeptmappe/bilder/figuren.jpg (Kleidung, Farben, Proportionen;
// Augen und Mund nach Michelles Regeln). Emmi, Hugo und die Freunde sind Kopien aus laptop/, sparsamer gerundet.
// Ursprung bei den Füßen, vorne ist +z. Jede Figur gibt ihre Gelenke zurück, animation.js bewegt sie.
import * as THREE from 'three';
import { Bau, gelenk, vollende, vollendeStarr, faerbe, kugel, kapsel, zylinder, kegel, ring, rundKasten, platte, fell, stoff, glatt, glanz, metall, leuchtend, baueAuge, seg, mitFeinheit, kunst } from './bau.js';

const PI = Math.PI;

// Rucksack mit Schlafrolle, wie ihn alle vier Freunde im Konzeptbild tragen. Mitte am Rücken.
function baueRucksack(b, x, y, z, g = 1) {
  const gruen = stoff('#7d9450'), dunkel = stoff('#63783f'), leder = stoff('#8a5a34', 0.6), rolle = stoff('#dcbf8f');
  b.teil(rundKasten(0.34 * g, 0.34 * g, 0.19 * g, 0.07 * g), gruen, { pos: [x, y, z] });
  b.teil(rundKasten(0.35 * g, 0.15 * g, 0.2 * g, 0.06 * g), dunkel, { pos: [x, y + 0.11 * g, z - 0.005] });
  b.teil(rundKasten(0.2 * g, 0.13 * g, 0.06 * g, 0.03 * g), dunkel, { pos: [x, y - 0.07 * g, z - 0.11 * g] }); // Außentasche
  b.teil(rundKasten(0.035 * g, 0.12 * g, 0.02 * g, 0.008 * g), leder, { pos: [x, y + 0.06 * g, z - 0.105 * g] }); // Riemen
  b.teil(zylinder(0.018 * g, 0.018 * g, 0.012 * g, 10), metall('#d9b24a'), { pos: [x, y + 0.01 * g, z - 0.118 * g], rot: [PI / 2, 0, 0] });
  // Schlafrolle obendrauf
  b.teil(zylinder(0.075 * g, 0.075 * g, 0.4 * g, 18), rolle, { pos: [x, y + 0.25 * g, z], rot: [0, 0, PI / 2] });
  b.teil(ring(0.076 * g, 0.012 * g, 18), leder, { pos: [x - 0.1 * g, y + 0.25 * g, z], rot: [0, PI / 2, 0] });
  b.teil(ring(0.076 * g, 0.012 * g, 18), leder, { pos: [x + 0.1 * g, y + 0.25 * g, z], rot: [0, PI / 2, 0] });
}

// ---------------------------------------------------------------- Emmi
export const baueEmmi = (farben) => mitFeinheit(0.74, () => emmi(farben));
function emmi({ farbe = '#ffd64f', kopf: kopfFarbe = farbe, bauch = '#fff1c4', schnabel = '#f6962a', tuch = '#4f9be0' } = {}) {
  const wurzel = new THREE.Group();
  const pose = gelenk(wurzel);
  const rumpf = gelenk(pose, 0, 0.2, 0);
  const federn = fell(farbe, 'fell'), kopfFedern = fell(kopfFarbe, 'kopf'), hell = fell(bauch), orange = glatt(schnabel, 'akzent'), blau = stoff(tuch, 0.75);

  // Rumpf: rund und birnenförmig, heller Bauch, kleines Schwänzchen
  const r = new Bau(rumpf);
  r.teil(kugel(0.33, 36), federn, { pos: [0, 0.26, 0], scale: [1.0, 1.0, 0.96] });
  r.teil(kugel(0.27, 32), hell, { pos: [0, 0.23, 0.115], scale: [0.92, 0.95, 0.66] });
  r.teil(kugel(0.13, 20), federn, { pos: [0, 0.27, -0.3], rot: [0.7, 0, 0], scale: [0.75, 0.6, 1.3] });
  // Halstuch mit Kompass
  r.teil(ring(0.185, 0.06, 28), blau, { pos: [0, 0.5, 0.02], rot: [PI / 2, 0, 0], scale: [1.08, 1, 0.9] });
  const tuchGelenk = kunst ? gelenk(rumpf, 0, 0.52, 0.2) : null, tb = tuchGelenk ? new Bau(tuchGelenk) : r, ab = (p) => (tuchGelenk ? [p[0], p[1] - 0.52, p[2] - 0.2] : p); // Stufe "hoch": das Tuch schwingt
  const dreieck = new THREE.Shape();
  dreieck.moveTo(-0.19, 0); dreieck.quadraticCurveTo(0, 0.05, 0.19, 0); dreieck.lineTo(0.03, -0.25); dreieck.quadraticCurveTo(0, -0.28, -0.03, -0.25); dreieck.closePath();
  tb.teil(platte(dreieck, 0.05, 0.02), blau, { pos: ab([0, 0.5, 0.25]), rot: [-0.5, 0, 0] });
  tb.teil(zylinder(0.062, 0.062, 0.03, 24), metall('#e0b64c'), { pos: ab([0, 0.335, 0.365]), rot: [PI / 2 - 0.5, 0, 0] });
  tb.teil(zylinder(0.047, 0.047, 0.034, 24), stoff('#fff6dc', 0.4), { pos: ab([0, 0.336, 0.367]), rot: [PI / 2 - 0.5, 0, 0] });
  tb.teil(rundKasten(0.014, 0.04, 0.008, 0.003), stoff('#d2483b', 0.5), { pos: ab([0.011, 0.352, 0.376]), rot: [-0.5, 0, -0.6] });
  tb.teil(rundKasten(0.014, 0.04, 0.008, 0.003), stoff('#2e4a6b', 0.5), { pos: ab([-0.011, 0.336, 0.385]), rot: [-0.5, 0, -0.6] });
  if (tuchGelenk) tb.fertig();
  // Rucksack mit Tragegurten
  baueRucksack(r, 0, 0.29, -0.36, 0.95);
  const leder = stoff('#8a5a34', 0.6);
  r.teil(ring(0.2, 0.022, 24), leder, { pos: [0.17, 0.32, -0.08], rot: [0, PI / 2 - 0.25, 0], scale: [1, 1.05, 1] });
  r.teil(ring(0.2, 0.022, 24), leder, { pos: [-0.17, 0.32, -0.08], rot: [0, PI / 2 + 0.25, 0], scale: [1, 1.05, 1] });
  r.fertig();

  // Kopf: groß und rund, dicke Wangen, offener Schnabel, Federtolle
  const kopf = gelenk(rumpf, 0, 0.5, 0.02);
  const km = [0, 0.25, 0.02]; // Mittelpunkt des Kopfes im Kopf-Gelenk
  const k = new Bau(kopf);
  k.teil(kugel(0.3, 40), kopfFedern, { pos: km, scale: [1.08, 0.96, 1.0] });
  const rosa = stoff('#ff9f8f', 0.9);
  k.teil(kugel(0.05, 14), rosa, { pos: [0.222, 0.175, 0.215], rot: [0, 0.8, 0], scale: [1, 0.65, 0.3] });
  k.teil(kugel(0.05, 14), rosa, { pos: [-0.222, 0.175, 0.215], rot: [0, -0.8, 0], scale: [1, 0.65, 0.3] });
  // Schnabel: klein, rund und geschlossen, die Mundwinkel zeigen nach oben
  k.teil(kugel(0.1, 28), orange, { pos: [0, 0.2, 0.315], rot: [-0.06, 0, 0], scale: [1.25, 0.4, 1.05] });
  k.teil(kugel(0.078, 24), stoff('#e98722', 0.55), { pos: [0, 0.168, 0.298], rot: [0.12, 0, 0], scale: [1.1, 0.36, 0.95] });
  k.teil(kugel(0.022, 10), orange, { pos: [0.105, 0.196, 0.29], scale: [1, 0.9, 1] });
  k.teil(kugel(0.022, 10), orange, { pos: [-0.105, 0.196, 0.29], scale: [1, 0.9, 1] });
  // Federtolle
  k.teil(kapsel(0.035, 0.1), kopfFedern, { pos: [0, 0.575, 0.03], rot: [-0.55, 0, 0] });
  k.teil(kapsel(0.03, 0.08), kopfFedern, { pos: [0.055, 0.56, 0.0], rot: [-0.3, 0, -0.75] });
  k.teil(kapsel(0.03, 0.08), kopfFedern, { pos: [-0.055, 0.56, 0.0], rot: [-0.3, 0, 0.75] });
  k.fertig();
  const augen = [
    baueAuge(kopf, km, [0.138, 0.295, 0.272], { groesse: 0.074 }),
    baueAuge(kopf, km, [-0.138, 0.295, 0.272], { groesse: 0.074 }),
  ];

  // Flügel: hängen an der Schulter, drehen sich nach außen (Flattern)
  const fluegel = [];
  for (const s of [1, -1]) {
    const g = gelenk(rumpf, s * 0.28, 0.42, 0);
    new Bau(g)
      .teil(kugel(0.2, 24), federn, { pos: [s * 0.05, -0.13, 0], scale: [0.34, 0.82, 0.78] })
      .teil(kugel(0.07, 14), federn, { pos: [s * 0.055, -0.27, -0.06], scale: [0.4, 1, 0.75] })
      .teil(kugel(0.07, 14), federn, { pos: [s * 0.055, -0.285, 0.02], scale: [0.4, 1, 0.75] })
      .fertig();
    g.rotation.z = s * 0.16;
    fluegel.push(g);
  }

  // Beine und Paddelfüße
  const beine = [];
  for (const s of [1, -1]) {
    const g = gelenk(pose, s * 0.12, 0.2, 0.02);
    const fuss = new THREE.Shape();
    fuss.moveTo(-0.035, -0.06); fuss.quadraticCurveTo(-0.11, 0.06, -0.1, 0.13); fuss.quadraticCurveTo(-0.06, 0.15, -0.045, 0.12);
    fuss.quadraticCurveTo(-0.02, 0.17, 0, 0.17); fuss.quadraticCurveTo(0.02, 0.17, 0.045, 0.12);
    fuss.quadraticCurveTo(0.06, 0.15, 0.1, 0.13); fuss.quadraticCurveTo(0.11, 0.06, 0.035, -0.06); fuss.quadraticCurveTo(0, -0.09, -0.035, -0.06);
    new Bau(g)
      .teil(zylinder(0.036, 0.04, 0.17, 12), orange, { pos: [0, -0.09, 0] })
      .teil(platte(fuss, 0.045, 0.018), orange, { pos: [0, -0.175, 0.02], rot: [-PI / 2, 0, PI - s * 0.15], scale: [1.05, 1.05, 1] })
      .fertig();
    beine.push(g);
  }

  vollende(wurzel);
  return { art: 'ente', tuch: tuchGelenk, wurzel, pose, rumpf, kopf, augen, armL: fluegel[0], armR: fluegel[1], beinL: beine[0], beinR: beine[1], hoehe: 1.05 };
}

// ---------------------------------------------------------------- Hugo
// Knuffige Proportionen: großer runder Kopf, kurzer Körper, kurze Beine. Größer als Emmi wird er durch die Ohren.
export const baueHugo = (farben) => mitFeinheit(0.63, () => hugo(farben));
function hugo({ farbe = '#f6eedf', innen = '#f7aaa2', weste = '#f28a2c', schuh = '#f2792b' } = {}) {
  const wurzel = new THREE.Group();
  const pose = gelenk(wurzel);
  const rumpf = gelenk(pose, 0, 0.17, 0);
  const pelz = fell(farbe, 'fell'), weiss = fell('#fffaf2'), orange = stoff(weste, 0.7), hellOrange = stoff('#f7b56b', 0.75);

  // Rumpf: rund, mit Weste und Puschelschwanz
  const r = new Bau(rumpf);
  r.teil(kugel(0.25, 32), pelz, { pos: [0, 0.25, 0], scale: [1.0, 1.04, 0.94] });
  r.teil(kugel(0.2, 28), weiss, { pos: [0, 0.17, 0.085], scale: [0.9, 0.85, 0.7] });
  r.teil(kugel(0.1, 18), weiss, { pos: [0, 0.13, -0.24] });
  // Weste: oranger Mantel um den Oberkörper, heller Saum, Kragen, Reißverschluss
  r.teil(new THREE.SphereGeometry(0.262, seg(38), seg(16), 0, PI * 2, 0.2 * PI, 0.38 * PI), orange, { pos: [0, 0.25, 0], scale: [1.03, 1.04, 0.97] });
  r.teil(new THREE.SphereGeometry(0.265, seg(38), 3, 0, PI * 2, 0.58 * PI, 0.09 * PI), hellOrange, { pos: [0, 0.25, 0], scale: [1.03, 1.04, 0.97] });
  r.teil(ring(0.16, 0.045, 24), orange, { pos: [0, 0.455, 0.01], rot: [PI / 2, 0, 0], scale: [1.05, 0.95, 1] });
  r.teil(kapsel(0.011, 0.15, 8), stoff('#fff6e6', 0.4), { pos: [0, 0.3, 0.25], rot: [-0.2, 0, 0] });
  baueRucksack(r, 0, 0.27, -0.31, 0.78);
  const leder = stoff('#8a5a34', 0.6);
  r.teil(ring(0.17, 0.018, 24), leder, { pos: [0.14, 0.3, -0.07], rot: [0, PI / 2 - 0.25, 0] });
  r.teil(ring(0.17, 0.018, 24), leder, { pos: [-0.14, 0.3, -0.07], rot: [0, PI / 2 + 0.25, 0] });
  r.fertig();

  // Kopf: groß und rund, weiche Schnauze, rosa Nase, zwei kleine Zähnchen
  const kopf = gelenk(rumpf, 0, 0.47, 0.01);
  const km = [0, 0.25, 0.02];
  const k = new Bau(kopf);
  k.teil(kugel(0.3, 40), pelz, { pos: km, scale: [1.06, 0.94, 0.98] });
  k.teil(kugel(0.1, 22), weiss, { pos: [0.062, 0.165, 0.255], scale: [1.1, 0.85, 0.7] });
  k.teil(kugel(0.1, 22), weiss, { pos: [-0.062, 0.165, 0.255], scale: [1.1, 0.85, 0.7] });
  k.teil(kugel(0.03, 14), glanz('#f08a94'), { pos: [0, 0.213, 0.325], scale: [1.35, 0.85, 0.75] });
  k.teil(rundKasten(0.03, 0.04, 0.016, 0.007), stoff('#ffffff', 0.4), { pos: [0.016, 0.1, 0.285] });
  k.teil(rundKasten(0.03, 0.04, 0.016, 0.007), stoff('#ffffff', 0.4), { pos: [-0.016, 0.1, 0.285] });
  const rosa = stoff('#ffb3a8', 0.9);
  k.teil(kugel(0.05, 14), rosa, { pos: [0.225, 0.18, 0.2], rot: [0, 0.8, 0], scale: [1, 0.65, 0.3] });
  k.teil(kugel(0.05, 14), rosa, { pos: [-0.225, 0.18, 0.2], rot: [0, -0.8, 0], scale: [1, 0.65, 0.3] });
  // Fellbüschel zwischen den Ohren
  k.teil(kapsel(0.03, 0.06), pelz, { pos: [0, 0.535, 0.07], rot: [0.5, 0, 0] });
  k.teil(kapsel(0.025, 0.05), pelz, { pos: [0.04, 0.525, 0.06], rot: [0.4, 0, -0.6] });
  k.teil(kapsel(0.025, 0.05), pelz, { pos: [-0.04, 0.525, 0.06], rot: [0.4, 0, 0.6] });
  k.fertig();
  const augen = [
    baueAuge(kopf, km, [0.14, 0.3, 0.262], { groesse: 0.07 }),
    baueAuge(kopf, km, [-0.14, 0.3, 0.262], { groesse: 0.07 }),
  ];

  // Lange Ohren, innen rosa
  const ohren = [];
  for (const s of [1, -1]) {
    const g = gelenk(kopf, s * 0.115, 0.47, -0.01);
    new Bau(g)
      .teil(kugel(0.1, 24), pelz, { pos: [0, 0.27, 0], scale: [0.95, 2.9, 0.42] })
      .teil(kugel(0.075, 20), glatt(innen, 'akzent'), { pos: [0, 0.26, 0.026], scale: [0.82, 2.9, 0.3] })
      .fertig();
    g.rotation.set(-0.1, 0, -s * 0.22);
    ohren.push(g);
  }

  // Kurze Arme mit oranger Manschette und Pfote
  const arme = [];
  for (const s of [1, -1]) {
    const g = gelenk(rumpf, s * 0.225, 0.37, 0.01);
    new Bau(g)
      .teil(kapsel(0.056, 0.09), pelz, { pos: [0, -0.08, 0] })
      .teil(zylinder(0.064, 0.064, 0.05, 16), orange, { pos: [0, -0.13, 0] })
      .teil(kugel(0.068, 18), weiss, { pos: [0, -0.195, 0.005] })
      .fertig();
    g.rotation.set(-0.15, 0, s * 0.42);
    arme.push(g);
  }

  // Kurze Beine mit orangen Turnschuhen (weiße Sohle, weiße Kappe, Schnürsenkel)
  const beine = [];
  const schuhM = stoff(schuh, 0.6), sohle = stoff('#fffdf6', 0.5);
  for (const s of [1, -1]) {
    const g = gelenk(pose, s * 0.115, 0.2, 0);
    new Bau(g)
      .teil(kapsel(0.07, 0.05), pelz, { pos: [0, -0.03, 0] })
      .teil(zylinder(0.078, 0.082, 0.07, 16), schuhM, { pos: [0, -0.08, -0.005] })
      .teil(ring(0.078, 0.014, 16), sohle, { pos: [0, -0.045, -0.005], rot: [PI / 2, 0, 0] })
      .teil(kugel(0.1, 22), schuhM, { pos: [0, -0.115, 0.04], scale: [0.88, 0.72, 1.38] })
      .teil(kugel(0.055, 18), sohle, { pos: [0, -0.143, 0.16], scale: [1.15, 0.62, 0.7] })
      .teil(kugel(0.1, 20), sohle, { pos: [0, -0.168, 0.042], scale: [0.92, 0.3, 1.48] })
      .teil(rundKasten(0.075, 0.012, 0.014, 0.005), sohle, { pos: [0, -0.058, 0.08], rot: [0.6, 0, 0.3] })
      .teil(rundKasten(0.075, 0.012, 0.014, 0.005), sohle, { pos: [0, -0.072, 0.105], rot: [0.6, 0, -0.3] })
      .fertig();
    g.rotation.y = s * 0.2;
    beine.push(g);
  }

  vollende(wurzel);
  return { art: 'hase', wurzel, pose, rumpf, kopf, augen, ohren, armL: arme[0], armR: arme[1], beinL: beine[0], beinR: beine[1], hoehe: 1.2 };
}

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
  vollende(t.wurzel);
  return { art: 'freund', ...t, ...teile, groesse: g, hoehe: hoehe * g };
}

// ---------------------------------------------------------------- Bruno, der Hund
function baueBruno(g) {
  const t = gestell(g);
  const pelz = fell('#b9763f'), dunkel = fell('#6b4226'), hell = fell('#f5dfbc');
  const r = new Bau(t.rumpf);
  r.teil(kugel(0.22, 28), pelz, { pos: [0, 0.2, 0], scale: [1, 1.05, 0.95] });
  r.teil(kugel(0.17, 22), hell, { pos: [0, 0.17, 0.08], scale: [0.9, 0.9, 0.7] });
  r.teil(ring(0.15, 0.045, 22), stoff('#d8443f'), { pos: [0, 0.4, 0.01], rot: [PI / 2, 0, 0] });
  r.teil(kegel(0.1, 0.17, 4), stoff('#d8443f'), { pos: [0, 0.3, 0.19], rot: [PI - 0.25, 0, 0], scale: [1.3, 1, 0.35] });
  baueRucksack(r, 0, 0.24, -0.27, 0.72);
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
  const cape = new THREE.Shape(); // lila Umhang wie im Konzeptbild
  cape.moveTo(-0.13, 0.15); cape.lineTo(0.13, 0.15); cape.quadraticCurveTo(0.24, -0.1, 0.22, -0.26); cape.quadraticCurveTo(0, -0.31, -0.22, -0.26); cape.quadraticCurveTo(-0.24, -0.1, -0.13, 0.15);
  r.teil(platte(cape, 0.035, 0.012), stoff('#8a63c4'), { pos: [0, 0.27, -0.19], rot: [0.22, 0, 0] });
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
  const gruen = glatt('#7fb946'), dunkel = glatt('#5f9a34'), bauch = glatt('#f5eaa2');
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
  const haut = glatt('#93b25c'), panzer = stoff('#b98a52'), platte = stoff('#93693a'), bauch = glatt('#efe0ae');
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

const FREUNDE_BAU = { freund1: baueBruno, freund2: (...a) => mitFeinheit(0.9, () => baueMila(...a)), freund3: baueQuentin, freund4: baueTilda, freund5: baueFlitz };

// kennwort: 'freund1' bis 'freund5', cfg: Eintrag aus figuren.json (für die Größe).
export function baueFreund(kennwort, cfg = {}) {
  const g = (typeof cfg.groesse === 'number' ? cfg.groesse : 0.8) * 1.05;
  return (FREUNDE_BAU[kennwort] || baueBruno)(g);
}

// ---------------------------------------------------------------- Opa Buddel, der Maulwurf
// Dicke Brille, Helm mit Grubenlampe, Hosenträger. Dazu sein Maulwurfshügel (baueHuegel).
export const baueBuddel = () => mitFeinheit(0.78, buddel);
function buddel() {
  const t = gestell(1.05);
  const pelz = fell('#6d5a51'), hell = fell('#8d776a'), pfote = glatt('#f2b8a8'), gelb = stoff('#f3c433', 0.5), rot = stoff('#c9423a');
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
  vollende(t.wurzel);
  return { art: 'freund', ...t, augen, armL: arme[0], armR: arme[1], beinL, beinR, groesse: 1.05, hoehe: 1.15 };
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
  return vollendeStarr(g);
}

// ---------------------------------------------------------------- Professor Rotpelz und seine Flugmaschine
export const baueRotpelz = () => mitFeinheit(0.92, rotpelz);
function rotpelz() {
  const t = gestell(1.15);
  const pelz = fell('#ea762c'), weiss = fell('#fff6ea'), dunkel = fell('#4a2c1e'), lila = stoff('#7b4fb0');
  const r = new Bau(t.rumpf);
  r.teil(kugel(0.21, 20), pelz, { pos: [0, 0.2, 0], scale: [1, 1.08, 0.95] });
  r.teil(kugel(0.16, 14), weiss, { pos: [0, 0.2, 0.08], scale: [0.85, 1, 0.7] });
  // weißer Laborkittel mit Kragen und Knöpfen
  const kittel = stoff('#f7f4ee');
  r.teil(new THREE.SphereGeometry(0.225, 18, 10, 0, PI * 2, 0.16 * PI, 0.5 * PI), kittel, { pos: [0, 0.2, -0.012], scale: [1.04, 1.1, 0.98] });
  r.teil(zylinder(0.235, 0.27, 0.12, 18), kittel, { pos: [0, 0.07, -0.01] });
  for (const y of [0.12, 0.21, 0.3]) r.teil(kugel(0.016, 6), dunkel, { pos: [0.02, y, 0.225 - Math.abs(y - 0.19) * 0.25] });
  r.teil(ring(0.15, 0.05, 22), lila, { pos: [0, 0.4, 0.01], rot: [PI / 2, 0, 0] });
  r.teil(kapsel(0.045, 0.16), lila, { pos: [0.1, 0.3, 0.17], rot: [-0.3, 0, -0.25] });
  r.fertig();
  const schwanz = gelenk(t.rumpf, 0, 0.12, -0.16);
  new Bau(schwanz)
    .teil(kugel(0.16, 16), pelz, { pos: [0, 0.16, -0.2], rot: [-0.7, 0, 0], scale: [0.8, 1.7, 0.8] })
    .teil(kugel(0.11, 16), weiss, { pos: [0, 0.36, -0.36], rot: [-0.7, 0, 0], scale: [0.85, 1.2, 0.85] })
    .fertig();
  const km = [0, 0.24, 0.02];
  const k = new Bau(t.kopf);
  k.teil(kugel(0.26, 28), pelz, { pos: km, scale: [1.08, 0.92, 0.98] });
  k.teil(kugel(0.12, 20), weiss, { pos: [0, 0.15, 0.22], scale: [1.05, 0.72, 1.25] });
  k.teil(kugel(0.04, 12), glanz('#2a1d18'), { pos: [0, 0.185, 0.365], scale: [1.2, 0.9, 0.9] });
  for (const s of [1, -1]) k.teil(kapsel(0.018, 0.1, 6), dunkel, { pos: [s * 0.07, 0.135, 0.335], rot: [0, s * 0.35, s * 1.25] }); // Schnurrbart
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
  vollende(t.wurzel);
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
  vollende(wurzel);
  return { wurzel, koerper, rotor, arm, greifer, fuchs };
}

// ---------------------------------------------------------------- Kapitän Pelikan
export function bauePelikan() {
  const t = gestell(1.7);
  const weiss = fell('#fbf7ec'), grau = fell('#c9d2da'), gelb = stoff('#f6b23c'), kehle = stoff('#f0985a'), blau = stoff('#2f4d7a'), gold = metall('#e3b94f');
  const r = new Bau(t.rumpf);
  r.teil(kugel(0.24, 28), weiss, { pos: [0, 0.22, 0], scale: [1, 1.1, 1] });
  r.teil(new THREE.SphereGeometry(0.255, 16, 9, 0, PI * 2, 0.22 * PI, 0.42 * PI), blau, { pos: [0, 0.22, -0.005], scale: [1.03, 1.1, 1.02] }); // Kapitänsjacke
  for (const y of [0.16, 0.26, 0.36]) for (const s of [1, -1]) r.teil(kugel(0.018, 6), gold, { pos: [s * 0.055, y, 0.25 - Math.abs(y - 0.22) * 0.25] });
  r.teil(kugel(0.12, 12), grau, { pos: [0, 0.16, -0.26], rot: [0.5, 0, 0], scale: [0.9, 0.5, 1.3] });
  r.fertig();
  const km = [0, 0.26, 0.02];
  const k = new Bau(t.kopf);
  k.teil(kapsel(0.09, 0.1), weiss, { pos: [0, 0.05, 0] });
  k.teil(kugel(0.22, 26), weiss, { pos: km });
  k.teil(kugel(0.16, 20), gelb, { pos: [0, 0.24, 0.36], scale: [0.55, 0.3, 1.7] });       // Oberschnabel
  k.teil(kugel(0.17, 20), kehle, { pos: [0, 0.16, 0.33], scale: [0.6, 0.62, 1.45] });       // Kehlsack
  k.teil(zylinder(0.24, 0.2, 0.08, 20), blau, { pos: [0, 0.44, 0] });                         // Mütze
  k.teil(zylinder(0.27, 0.25, 0.05, 20), stoff('#ffffff'), { pos: [0, 0.5, 0] });
  k.teil(kugel(0.12, 14), blau, { pos: [0, 0.42, 0.18], scale: [1.4, 0.18, 0.8] });
  k.teil(kugel(0.035, 8), gold, { pos: [0, 0.47, 0.235] });
  wangen(k, 0.17, 0.2, 0.12);
  k.fertig();
  const augen = [1, -1].map((s) => baueAuge(t.kopf, km, [s * 0.11, 0.31, 0.19], { groesse: 0.052 }));
  const fluegel = [1, -1].map((s) => {
    const g = gelenk(t.rumpf, s * 0.23, 0.36, 0);
    new Bau(g).teil(kugel(0.19, 16), blau, { pos: [s * 0.03, -0.13, -0.02], scale: [0.3, 1, 0.75] }).teil(kugel(0.09, 10), grau, { pos: [s * 0.035, -0.29, -0.03], scale: [0.4, 0.8, 0.8] });
    g.rotation.z = s * 0.2;
    return g;
  });
  const [beinL, beinR] = baueBeine(t.pose, gelb, gelb, { fuss: [1.3, 0.4, 1.6] });
  vollende(t.wurzel);
  return { art: 'freund', ...t, augen, armL: fluegel[0], armR: fluegel[1], beinL, beinR, groesse: 1.7, hoehe: 1.9 };
}

// ---------------------------------------------------------------- Küken und Eier
export const kuekenBau = (b) => {
  const gelb = fell('#ffdf5e'), orange = stoff('#f29a38'), dunkel = stoff('#2a1a12');
  b.teil(kugel(0.17, 14), gelb, { pos: [0, 0.2, 0], scale: [1, 0.95, 1.05] });
  b.teil(kugel(0.125, 14), gelb, { pos: [0, 0.4, 0.04] });
  b.teil(kegel(0.045, 0.09, 6), orange, { pos: [0, 0.385, 0.19], rot: [PI / 2, 0, 0], scale: [1, 1, 0.6] });
  for (const s of [1, -1]) {
    b.teil(kugel(0.025, 7), dunkel, { pos: [s * 0.055, 0.43, 0.145], scale: [1, 1.2, 0.6] });
    b.teil(kugel(0.009, 5), stoff('#fff'), { pos: [s * 0.055 + 0.006, 0.442, 0.16] });
    b.teil(kugel(0.08, 9), gelb, { pos: [s * 0.16, 0.22, -0.01], scale: [0.4, 0.8, 1] });
    b.teil(kugel(0.04, 7), orange, { pos: [s * 0.06, 0.03, 0.04], scale: [1, 0.5, 1.5] });
  }
  b.teil(kegel(0.03, 0.08, 5), gelb, { pos: [0, 0.54, 0.02], rot: [-0.4, 0, 0] });
};
export const eiBau = (farbe, tupfen) => (b) => {
  b.teil(new THREE.LatheGeometry([[0, -0.2], [0.09, -0.18], [0.155, -0.09], [0.165, 0], [0.14, 0.11], [0.085, 0.2], [0.035, 0.24], [0, 0.25]].map((p) => new THREE.Vector2(p[0], p[1])), 14), stoff(farbe));
  if (tupfen) for (const [w, y, r] of [[0, 0.02, 0.05], [1.3, 0.1, 0.04], [2.5, -0.05, 0.05], [3.7, 0.08, 0.045], [5, -0.03, 0.045]]) {
    const br = 0.165 * Math.cos(y * 3.6);
    b.teil(kugel(r, 8), stoff(tupfen), { pos: [Math.sin(w) * br * 0.93, y, Math.cos(w) * br * 0.93], rot: [0, w, 0], scale: [1, 1, 0.35] });
  }
};

// ---------------------------------------------------------------- Käfig
export const KAEFIG_RADIUS = 1.0, KAEFIG_HOEHE = 2.2;
export const kaefigBau = (b) => {
  const eisen = metall('#5b6470'), hell = metall('#7d8794'), gold = metall('#e3b94f');
  b.teil(zylinder(1.05, 1.1, 0.12, 20), eisen, { pos: [0, 0.06, 0] });
  b.teil(ring(0.98, 0.05, 24), hell, { pos: [0, 1.75, 0], rot: [PI / 2, 0, 0] });
  b.teil(new THREE.ConeGeometry(1.08, 0.5, 14), eisen, { pos: [0, 2.02, 0] });
  b.teil(kugel(0.1, 10), gold, { pos: [0, 2.32, 0] });
  for (let i = 0; i < 12; i++) { const w = (i / 12) * PI * 2; b.teil(new THREE.CylinderGeometry(0.032, 0.032, 1.7, 5), hell, { pos: [Math.sin(w) * 0.98, 0.9, Math.cos(w) * 0.98] }); }
};

// ---------------------------------------------------------------- Umfärben und Accessoires
// skin: Eintrag aus content/aussehen.json ({ farbe, kopffarbe, akzentfarbe })
export function faerbeFigur(m, skin) {
  if (!skin) return;
  faerbe(m.wurzel, { fell: skin.farbe, kopf: skin.kopffarbe || skin.farbe, akzent: skin.akzentfarbe });
}
// Ankerpunkte für Accessoires (accessoires.js): [Gelenk, x, y, z, Größe]
const ANKER = {
  ente: { kopf: ['kopf', 0, 0.52, 0.03, 1.2], hals: ['rumpf', 0, 0.5, 0.02, 1.15], ruecken: ['rumpf', 0, 0.3, -0.27, 1.12] },
  hase: { kopf: ['kopf', 0, 0.51, 0.03, 1.2], hals: ['rumpf', 0, 0.46, 0.01, 1.0], ruecken: ['rumpf', 0, 0.28, -0.24, 0.95] },
};
export function setzeAccessoire(m, mesh, sitz) {
  if (m.accessoire) { m.accessoire.parent.remove(m.accessoire); m.accessoire = null; }
  const a = mesh && ANKER[m.art] && ANKER[m.art][sitz || 'kopf'];
  if (!a) return;
  mesh.position.set(a[1], a[2], a[3]); mesh.scale.setScalar(a[4]);
  m[a[0]].add(mesh);
  m.accessoire = mesh;
}

// Alle Figuren nach Namen, für Szenen und Nebenfiguren
export const FIGUREN = {
  ente: () => baueEmmi(), hase: () => baueHugo(),
  bruno: () => baueFreund('freund1', { groesse: 0.95 }), mila: () => baueFreund('freund2', { groesse: 0.92 }), quentin: () => baueFreund('freund3', { groesse: 0.8 }),
  tilda: () => baueFreund('freund4', { groesse: 0.95 }), flitz: () => baueFreund('freund5', { groesse: 0.8 }),
  buddel: () => baueBuddel(), rotpelz: () => baueRotpelz(), pelikan: () => bauePelikan(),
};

// Emmi (Ente) und Hugo (Hase) für die Laptop-Version, nach docs/konzeptmappe/bilder/figuren.jpg.
// Selbst gebaut aus weichen Formen. Ursprung bei den Füßen, vorne ist +z.
// Jede Figur gibt ihre Gelenke zurück, damit animation.js sie bewegen kann:
//   { art, wurzel, pose, rumpf, kopf, augen[2], armL, armR, beinL, beinR, ohren?, schwanz }
import * as THREE from 'three';
import { Bau, gelenk, kugel, kapsel, zylinder, ring, rundKasten, platte, fell, stoff, glanz, metall, baueAuge } from '../engine/bau.js';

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
export function baueEmmi({ farbe = '#ffd64f', bauch = '#fff1c4', schnabel = '#f6962a', tuch = '#4f9be0' } = {}) {
  const wurzel = new THREE.Group();
  const pose = gelenk(wurzel);
  const rumpf = gelenk(pose, 0, 0.2, 0);
  const federn = fell(farbe), hell = fell(bauch), orange = stoff(schnabel, 0.55), blau = stoff(tuch, 0.75);

  // Rumpf: rund und birnenförmig, heller Bauch, kleines Schwänzchen
  const r = new Bau(rumpf);
  r.teil(kugel(0.33, 36), federn, { pos: [0, 0.26, 0], scale: [1.0, 1.0, 0.96] });
  r.teil(kugel(0.27, 32), hell, { pos: [0, 0.23, 0.115], scale: [0.92, 0.95, 0.66] });
  r.teil(kugel(0.13, 20), federn, { pos: [0, 0.27, -0.3], rot: [0.7, 0, 0], scale: [0.75, 0.6, 1.3] });
  // Halstuch mit Kompass
  r.teil(ring(0.185, 0.06, 28), blau, { pos: [0, 0.5, 0.02], rot: [PI / 2, 0, 0], scale: [1.08, 1, 0.9] });
  const dreieck = new THREE.Shape();
  dreieck.moveTo(-0.19, 0); dreieck.quadraticCurveTo(0, 0.05, 0.19, 0); dreieck.lineTo(0.03, -0.25); dreieck.quadraticCurveTo(0, -0.28, -0.03, -0.25); dreieck.closePath();
  r.teil(platte(dreieck, 0.05, 0.02), blau, { pos: [0, 0.5, 0.25], rot: [-0.5, 0, 0] });
  r.teil(zylinder(0.062, 0.062, 0.03, 24), metall('#e0b64c'), { pos: [0, 0.335, 0.365], rot: [PI / 2 - 0.5, 0, 0] });
  r.teil(zylinder(0.047, 0.047, 0.034, 24), stoff('#fff6dc', 0.4), { pos: [0, 0.336, 0.367], rot: [PI / 2 - 0.5, 0, 0] });
  r.teil(rundKasten(0.014, 0.04, 0.008, 0.003), stoff('#d2483b', 0.5), { pos: [0.011, 0.352, 0.376], rot: [-0.5, 0, -0.6] });
  r.teil(rundKasten(0.014, 0.04, 0.008, 0.003), stoff('#2e4a6b', 0.5), { pos: [-0.011, 0.336, 0.385], rot: [-0.5, 0, -0.6] });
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
  k.teil(kugel(0.3, 40), federn, { pos: km, scale: [1.07, 0.98, 1.0] });
  k.teil(kugel(0.14, 24), federn, { pos: [0.14, 0.14, 0.16], scale: [1, 0.85, 0.9] });
  k.teil(kugel(0.14, 24), federn, { pos: [-0.14, 0.14, 0.16], scale: [1, 0.85, 0.9] });
  const rosa = stoff('#ff9f8f', 0.9);
  k.teil(kugel(0.055, 14), rosa, { pos: [0.215, 0.15, 0.235], rot: [0, 0.75, 0], scale: [1, 0.7, 0.35] });
  k.teil(kugel(0.055, 14), rosa, { pos: [-0.215, 0.15, 0.235], rot: [0, -0.75, 0], scale: [1, 0.7, 0.35] });
  // Schnabel: oben breit und flach, unten kleiner und leicht geöffnet, innen rot mit Zunge
  k.teil(kugel(0.13, 28), orange, { pos: [0, 0.185, 0.325], rot: [-0.08, 0, 0], scale: [1.12, 0.34, 1.08] });
  k.teil(kugel(0.105, 24), stoff('#ec8a22', 0.55), { pos: [0, 0.09, 0.28], rot: [0.5, 0, 0], scale: [1.0, 0.3, 0.98] });
  k.teil(kugel(0.09, 20), stoff('#a8323a', 0.6), { pos: [0, 0.135, 0.275], rot: [0.2, 0, 0], scale: [1.0, 0.5, 0.95] });
  k.teil(kugel(0.055, 16), stoff('#ff8f8f', 0.5), { pos: [0, 0.108, 0.3], rot: [0.5, 0, 0], scale: [1.0, 0.32, 1.1] });
  // Federtolle
  k.teil(kapsel(0.035, 0.1), federn, { pos: [0, 0.575, 0.03], rot: [-0.55, 0, 0] });
  k.teil(kapsel(0.03, 0.08), federn, { pos: [0.055, 0.56, 0.0], rot: [-0.3, 0, -0.75] });
  k.teil(kapsel(0.03, 0.08), federn, { pos: [-0.055, 0.56, 0.0], rot: [-0.3, 0, 0.75] });
  k.fertig();
  const augen = [
    baueAuge(kopf, km, [0.125, 0.33, 0.265], { groesse: 0.1, nachInnen: 1 }),
    baueAuge(kopf, km, [-0.125, 0.33, 0.265], { groesse: 0.1, nachInnen: -1 }),
  ];

  // Flügel: hängen an der Schulter, drehen sich nach außen (Flattern)
  const fluegel = [];
  for (const s of [1, -1]) {
    const g = gelenk(rumpf, s * 0.28, 0.42, 0);
    new Bau(g)
      .teil(kugel(0.2, 24), fell(farbe), { pos: [s * 0.05, -0.13, 0], scale: [0.34, 0.82, 0.78] })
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

  return { art: 'ente', wurzel, pose, rumpf, kopf, augen, armL: fluegel[0], armR: fluegel[1], beinL: beine[0], beinR: beine[1], hoehe: 1.05 };
}

// ---------------------------------------------------------------- Hugo
export function baueHugo({ farbe = '#f7f0e4', innen = '#f7a7a0', weste = '#f28a2c', schuh = '#f2792b' } = {}) {
  const wurzel = new THREE.Group();
  const pose = gelenk(wurzel);
  const rumpf = gelenk(pose, 0, 0.3, 0);
  const pelz = fell(farbe), weiss = fell('#fffaf3'), orange = stoff(weste, 0.7), hellOrange = stoff('#f6b267', 0.75);

  // Rumpf: schlank, aufrecht, mit Weste und Puschelschwanz
  const r = new Bau(rumpf);
  r.teil(kugel(0.25, 32), pelz, { pos: [0, 0.3, 0], scale: [1.0, 1.25, 0.92] });
  r.teil(kugel(0.2, 28), weiss, { pos: [0, 0.2, 0.09], scale: [0.9, 0.95, 0.7] });
  r.teil(kugel(0.095, 18), weiss, { pos: [0, 0.14, -0.25] });
  // Weste: oranger Mantel um den Oberkörper, heller Saum unten, Kragen, Reißverschluss
  r.teil(new THREE.SphereGeometry(0.262, 36, 18, 0, PI * 2, 0.2 * PI, 0.36 * PI), orange, { pos: [0, 0.3, 0], scale: [1.03, 1.25, 0.96] });
  r.teil(new THREE.SphereGeometry(0.264, 36, 8, 0, PI * 2, 0.56 * PI, 0.1 * PI), hellOrange, { pos: [0, 0.3, 0], scale: [1.03, 1.25, 0.96] });
  r.teil(ring(0.155, 0.045, 24), orange, { pos: [0, 0.545, 0.01], rot: [PI / 2, 0, 0], scale: [1.05, 0.95, 1] });
  r.teil(kapsel(0.012, 0.2, 8), stoff('#fff6e6', 0.4), { pos: [0, 0.37, 0.243], rot: [-0.13, 0, 0] });
  r.teil(rundKasten(0.03, 0.045, 0.015, 0.006), metall('#d9d9d9'), { pos: [0, 0.48, 0.238], rot: [-0.2, 0, 0] });
  r.teil(rundKasten(0.09, 0.06, 0.02, 0.012), hellOrange, { pos: [0.13, 0.3, 0.205], rot: [-0.05, 0.5, 0] }); // Brusttasche
  baueRucksack(r, 0, 0.33, -0.3, 0.8);
  const leder = stoff('#8a5a34', 0.6);
  r.teil(ring(0.17, 0.018, 24), leder, { pos: [0.14, 0.38, -0.06], rot: [0, PI / 2 - 0.25, 0], scale: [1, 1.15, 1] });
  r.teil(ring(0.17, 0.018, 24), leder, { pos: [-0.14, 0.38, -0.06], rot: [0, PI / 2 + 0.25, 0], scale: [1, 1.15, 1] });
  r.fertig();

  // Kopf: rund mit weißen Wangenpolstern, rosa Nase, zwei Zähnchen, Schnurrhaare
  const kopf = gelenk(rumpf, 0, 0.6, 0.01);
  const km = [0, 0.22, 0.02];
  const k = new Bau(kopf);
  k.teil(kugel(0.27, 40), pelz, { pos: km, scale: [1.02, 0.96, 0.96] });
  k.teil(kugel(0.145, 24), weiss, { pos: [0.1, 0.12, 0.165], scale: [1.05, 0.85, 0.85] });
  k.teil(kugel(0.145, 24), weiss, { pos: [-0.1, 0.12, 0.165], scale: [1.05, 0.85, 0.85] });
  k.teil(kugel(0.085, 20), weiss, { pos: [0, 0.165, 0.245], scale: [1.15, 0.8, 0.8] });
  k.teil(kugel(0.036, 14), glanz('#f08a94'), { pos: [0, 0.2, 0.31], scale: [1.35, 0.85, 0.8] });
  k.teil(kugel(0.05, 16), stoff('#8c3040', 0.6), { pos: [0, 0.1, 0.255], scale: [1.1, 0.75, 0.6] });
  k.teil(rundKasten(0.032, 0.045, 0.016, 0.007), glanz('#ffffff'), { pos: [0.017, 0.105, 0.285] });
  k.teil(rundKasten(0.032, 0.045, 0.016, 0.007), glanz('#ffffff'), { pos: [-0.017, 0.105, 0.285] });
  const rosa = stoff('#ffb3a8', 0.9);
  k.teil(kugel(0.05, 14), rosa, { pos: [0.205, 0.13, 0.195], rot: [0, 0.8, 0], scale: [1, 0.7, 0.35] });
  k.teil(kugel(0.05, 14), rosa, { pos: [-0.205, 0.13, 0.195], rot: [0, -0.8, 0], scale: [1, 0.7, 0.35] });
  const haar = stoff('#ffffff', 0.5);
  for (const s of [1, -1]) for (const [w, h] of [[0.12, 0.15], [-0.12, 0.12]]) {
    k.teil(zylinder(0.006, 0.003, 0.15, 6), haar, { pos: [s * 0.25, h, 0.21], rot: [0.25, 0, s * (PI / 2 - w)] });
  }
  // Fellbüschel zwischen den Ohren
  k.teil(kapsel(0.03, 0.06), pelz, { pos: [0, 0.5, 0.06], rot: [0.5, 0, 0] });
  k.teil(kapsel(0.025, 0.05), pelz, { pos: [0.04, 0.49, 0.05], rot: [0.4, 0, -0.6] });
  k.teil(kapsel(0.025, 0.05), pelz, { pos: [-0.04, 0.49, 0.05], rot: [0.4, 0, 0.6] });
  k.fertig();
  const augen = [
    baueAuge(kopf, km, [0.115, 0.29, 0.235], { groesse: 0.088, nachInnen: 1, iris: '#8a5330' }),
    baueAuge(kopf, km, [-0.115, 0.29, 0.235], { groesse: 0.088, nachInnen: -1, iris: '#8a5330' }),
  ];

  // Lange Ohren, innen rosa
  const ohren = [];
  for (const s of [1, -1]) {
    const g = gelenk(kopf, s * 0.105, 0.44, -0.01);
    new Bau(g)
      .teil(kugel(0.1, 24), pelz, { pos: [0, 0.3, 0], scale: [0.95, 3.2, 0.42] })
      .teil(kugel(0.075, 20), fell(innen), { pos: [0, 0.3, 0.026], scale: [0.85, 3.3, 0.3] })
      .fertig();
    g.rotation.set(-0.12, 0, -s * 0.2);
    ohren.push(g);
  }

  // Arme mit oranger Manschette und Pfote
  const arme = [];
  for (const s of [1, -1]) {
    const g = gelenk(rumpf, s * 0.225, 0.47, 0.01);
    new Bau(g)
      .teil(kapsel(0.056, 0.17), pelz, { pos: [0, -0.12, 0] })
      .teil(zylinder(0.064, 0.064, 0.055, 16), orange, { pos: [0, -0.205, 0] })
      .teil(kugel(0.068, 18), weiss, { pos: [0, -0.275, 0.005], scale: [1, 0.95, 1.05] })
      .fertig();
    g.rotation.set(-0.25, 0, s * 0.32);
    arme.push(g);
  }

  // Beine mit orangen Turnschuhen (weiße Sohle, weiße Kappe, Schnürsenkel)
  const beine = [];
  const schuhM = stoff(schuh, 0.6), sohle = stoff('#fffdf6', 0.5);
  for (const s of [1, -1]) {
    const g = gelenk(pose, s * 0.105, 0.3, 0);
    new Bau(g)
      .teil(kapsel(0.07, 0.1), pelz, { pos: [0, -0.08, 0] })
      .teil(zylinder(0.078, 0.082, 0.075, 16), schuhM, { pos: [0, -0.175, -0.005] })
      .teil(ring(0.078, 0.014, 16), sohle, { pos: [0, -0.14, -0.005], rot: [PI / 2, 0, 0] })
      .teil(kugel(0.1, 22), schuhM, { pos: [0, -0.215, 0.04], scale: [0.86, 0.72, 1.42] })
      .teil(kugel(0.055, 18), sohle, { pos: [0, -0.243, 0.165], scale: [1.15, 0.62, 0.7] })
      .teil(kugel(0.1, 20), sohle, { pos: [0, -0.268, 0.042], scale: [0.9, 0.3, 1.5] })
      .teil(rundKasten(0.075, 0.012, 0.014, 0.005), sohle, { pos: [0, -0.158, 0.08], rot: [0.6, 0, 0.3] })
      .teil(rundKasten(0.075, 0.012, 0.014, 0.005), sohle, { pos: [0, -0.172, 0.105], rot: [0.6, 0, -0.3] })
      .fertig();
    g.rotation.y = s * 0.18;
    beine.push(g);
  }

  return { art: 'hase', wurzel, pose, rumpf, kopf, augen, ohren, armL: arme[0], armR: arme[1], beinL: beine[0], beinR: beine[1], hoehe: 1.25 };
}

export function baueFigur(art, aussehen) {
  return art === 'hase' ? baueHugo(aussehen) : baueEmmi(aussehen);
}

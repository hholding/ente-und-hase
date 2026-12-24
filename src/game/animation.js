// Bewegt die Gelenke der Figuren aus figuren.js. Alles wird gerechnet, es gibt keine Animationsdateien.
// (Kopie der Idee aus laptop/src/game/animation.js, erweitert um alle Bewegungen der Hauptversion.)
// zustand: { tempo (0 bis 1), schnell, amBoden, vy, flattert, schwimmt, taucht, duckt, stampft, weit, wand,
//            klettert (Tempo oder -1), haengt, traegt, sitzt, wendet, salto (1 bis 0), geste, gesteT }
// Die Figur merkt sich ihre Ruhehaltung beim ersten Aufruf.
function ruhe(f) {
  if (f._ruhe) return f._ruhe;
  const merke = (g) => (g ? { x: g.rotation.x, y: g.rotation.y, z: g.rotation.z, py: g.position.y } : null);
  f._ruhe = {
    armL: merke(f.armL), armR: merke(f.armR), beinL: merke(f.beinL), beinR: merke(f.beinR),
    kopf: merke(f.kopf), rumpf: merke(f.rumpf), schwanz: merke(f.schwanz), ohren: f.ohren ? f.ohren.map(merke) : null,
    blinzel: 1.5 + Math.random() * 2.5, phase: Math.random() * 6, lauf: 0,
  };
  return f._ruhe;
}
const hin = (jetzt, ziel, k) => jetzt + (ziel - jetzt) * k;
const PI = Math.PI;

export function animiere(f, zustand, zeit, dt) {
  const r = ruhe(f);
  const z = zustand || {};
  const tempo = Math.max(0, Math.min(1, z.tempo || 0));
  const amBoden = z.amBoden !== false;
  const ente = f.art === 'ente';
  const k = Math.min(1, dt * 14); // wie schnell Haltungen ineinander übergehen
  const schnell = Math.min(1, dt * 26);
  r.lauf += dt * (ente ? 15 : 13) * tempo * (z.schnell ? 1.5 : 1);
  const s = Math.sin(r.lauf), c = Math.cos(r.lauf);
  const atem = Math.sin(zeit * 2.2 + r.phase);
  const vy = z.vy || 0;

  // ---------- Zielhaltung ----------
  let poseY = 0, neigung = 0, rollen = 0, kopfX = r.kopf.x, kopfZ = 0;
  let bL = 0, bR = 0;            // Beine: Schwung nach vorn und hinten
  let aLx = 0, aRx = 0, aus = 0; // Arme: Schwung und Abspreizen (aus: zusätzlich zur Ruhe)
  let ohrX = 0;
  let kArm = k;
  const steht = 1 - tempo;

  if (z.sitzt) { // Huckepack
    bL = bR = -1.3; aus = 0.2; neigung = 0.05; poseY = -0.12;
  } else if (z.klettert >= 0) {
    const h = Math.sin(zeit * 9) * Math.min(1, z.klettert / 2);
    aLx = -2.5 + h * 0.5; aRx = -2.5 - h * 0.5; bL = -0.6 - h * 0.6; bR = -0.6 + h * 0.6; neigung = -0.05;
    if (ente) aus = 1.1 + h * 0.3;
  } else if (z.haengt) {
    aLx = aRx = -3.0; aus = ente ? 1.9 : 0.1; bL = 0.4 + Math.sin(zeit * 5) * 0.15; bR = 0.4 - Math.sin(zeit * 5) * 0.15; ohrX = -0.4;
  } else if (z.schwimmt) {
    poseY = Math.sin(zeit * 3) * 0.02;
    rollen = Math.sin(zeit * 2.2) * 0.06;
    neigung = z.taucht ? 0.85 : 0.06 + tempo * 0.12;
    const p = Math.sin(zeit * 9) * 0.5 * (0.3 + tempo);
    bL = 0.5 + p; bR = 0.5 - p; aLx = p; aRx = -p; aus = -0.05;
  } else if (z.duckt) {
    neigung = 0.42; poseY = -0.02; bL = -0.9 - s * 0.5 * tempo; bR = -0.9 + s * 0.5 * tempo; aLx = -0.5; aRx = -0.5; aus = ente ? 0.5 : 0.15; kopfX = r.kopf.x - 0.3; ohrX = -0.95;
  } else if (z.stampft) {
    neigung = 0.25; bL = bR = -1.2; aLx = aRx = -2.6; aus = ente ? 1.3 : 0.3; ohrX = 0.35; kArm = schnell;
  } else if (z.weit) {
    neigung = 1.05; bL = 0.5; bR = 0.8; aLx = aRx = -2.7; aus = ente ? 1.0 : 0.1; kopfX = r.kopf.x - 0.7; ohrX = -1.0;
  } else if (z.wand) {
    neigung = -0.15; bL = -0.7; bR = 0.2; aLx = -2.2; aRx = -1.2; aus = 0.5;
  } else if (amBoden) {
    const huepf = ente ? 0.035 : 0.07;
    poseY = Math.abs(s) * huepf * tempo;
    neigung = z.wendet ? -0.35 : tempo * (z.schnell ? 0.42 : ente ? 0.12 : 0.2);
    rollen = ente ? s * 0.12 * tempo : 0; // die Ente watschelt
    const schritt = s * (ente ? 0.8 : 0.95) * tempo;
    bL = -schritt; bR = schritt;
    if (ente) { aLx = schritt * 0.5; aRx = -schritt * 0.5; aus = tempo * 0.12 * Math.abs(c) + (z.schnell ? 0.4 : 0); }
    else if (z.schnell) { aLx = aRx = 1.3; aus = 0.25; } // Hugo rennt mit den Armen nach hinten
    else { aLx = schritt * 1.1; aRx = -schritt * 1.1; }
    ohrX = -tempo * (z.schnell ? 1.0 : 0.55) + Math.abs(s) * 0.12 * tempo;
  } else {
    neigung = Math.max(-0.3, Math.min(0.3, -vy * 0.02));
    bL = vy > 0 ? -0.5 : 0.35; bR = vy > 0 ? 0.25 : 0.1;
    if (ente) aus = 0.65; else { aLx = aRx = vy > 0 ? -2.4 : -0.9; aus = 0.35; }
    ohrX = Math.max(-1.1, Math.min(0.35, vy * 0.05));
  }
  if (z.traegt) { aLx = aRx = -2.9; aus = ente ? 1.7 : 0.05; }
  if (z.flattert) { aus = 1.1 + Math.sin(zeit * 18) * 0.65; kArm = 1; ohrX += Math.sin(zeit * 18) * 0.3; }

  // ---------- Gesten obendrauf ----------
  const g = z.gesteT || 0, bogen = Math.sin(Math.min(1, g) * PI);
  let dreh = 0;
  switch (z.geste) {
    case 'wurf': aRx = -2.8 + g * 3.4; if (ente) aus = 0.9 * bogen + 0.1; neigung += 0.3 * bogen; kArm = 1; break;
    case 'wirbel': dreh = g * PI * 2; aus = 1.2; kArm = 1; break;
    case 'buddeln': neigung = 0.7; aLx = -1.6 + Math.sin(zeit * 18) * 0.8; aRx = -1.6 - Math.sin(zeit * 18) * 0.8; kArm = 1; break;
    case 'autsch': neigung = -0.45; aus = 1.2; bL = -0.9; bR = -0.6; break;
    case 'jubel': poseY += Math.abs(Math.sin(g * PI * 3)) * 0.35; aLx = aRx = -2.8; aus = ente ? 1.5 + Math.sin(zeit * 18) * 0.4 : 0.25; kopfX -= 0.2; kArm = schnell; break;
    case 'winken': aRx = -2.7; aus = ente ? 1.2 + Math.sin(zeit * 14) * 0.4 : 0.2 + Math.sin(zeit * 14) * 0.3; kArm = schnell; break;
    case 'benutzen': aLx = aRx = -1.5; neigung += 0.15 * bogen; break;
    case 'zeigen': aRx = -1.7 + Math.sin(zeit * 6) * 0.08; break;
    case 'traurig': kopfX = r.kopf.x + 0.45; ohrX = -0.9; neigung = 0.12; aus = -0.02; break;
    case 'schlafen': kopfX = r.kopf.x + 0.42; neigung = 0.1; break;
    case 'schuetteln': rollen = Math.sin(zeit * 18) * 0.12; kopfZ = Math.sin(zeit * 18) * 0.2; break;
    default:
  }
  if (z.salto > 0) neigung += (1 - z.salto) * PI * 2 * (z.salto > 0.02 ? 1 : 0);

  // ---------- Anwenden ----------
  f.pose.position.y = hin(f.pose.position.y, poseY, k);
  f.pose.rotation.x = z.salto > 0 ? neigung : hin(Math.abs(f.pose.rotation.x) > PI ? 0 : f.pose.rotation.x, neigung, k);
  f.pose.rotation.y = dreh;
  f.pose.rotation.z = hin(f.pose.rotation.z, rollen, k);
  const atmen = (1 + atem * 0.012 * steht) * (z.duckt ? 0.72 : 1);
  f.rumpf.scale.y = hin(f.rumpf.scale.y, atmen, k);
  f.rumpf.scale.x = f.rumpf.scale.z = hin(f.rumpf.scale.x, 1 / Math.sqrt(atmen), k);

  const schaut = amBoden && !z.geste ? steht : 0; // schaut sich im Stand ein bisschen um
  f.kopf.rotation.y = hin(f.kopf.rotation.y, schaut * Math.sin(zeit * 0.7 + r.phase) * 0.18, k * 0.3);
  f.kopf.rotation.x = hin(f.kopf.rotation.x, kopfX - (z.salto > 0 ? 0 : Math.min(1, neigung) * 0.5) + c * 0.04 * tempo, k);
  f.kopf.rotation.z = hin(f.kopf.rotation.z, schaut * Math.sin(zeit * 0.9 + r.phase * 2) * 0.05 - rollen * 0.6 + kopfZ, k * 0.5);

  f.beinL.rotation.x = hin(f.beinL.rotation.x, r.beinL.x + bL, k);
  f.beinR.rotation.x = hin(f.beinR.rotation.x, r.beinR.x + bR, k);

  const ruheAus = ente ? 0.16 + atem * 0.02 : Math.abs(r.armL.z);
  f.armL.rotation.x = hin(f.armL.rotation.x, r.armL.x + aLx, kArm);
  f.armR.rotation.x = hin(f.armR.rotation.x, r.armR.x + aRx, kArm);
  f.armL.rotation.z = hin(f.armL.rotation.z, ruheAus + aus, kArm);
  f.armR.rotation.z = hin(f.armR.rotation.z, -(ruheAus + aus), kArm);

  // Ohren: wehen beim Laufen nach hinten, zucken im Stand
  if (f.ohren) {
    for (let i = 0; i < 2; i++) {
      const o = f.ohren[i], ro = r.ohren[i];
      const zuck = Math.max(0, Math.sin(zeit * 0.8 + r.phase + i * 2.1) - 0.93) * 4;
      o.rotation.x = hin(o.rotation.x, Math.max(-1.25, Math.min(0.4, ro.x + ohrX)), k * 0.6);
      o.rotation.z = hin(o.rotation.z, ro.z + (i === 0 ? -1 : 1) * zuck * 0.25, k);
    }
  }
  if (f.schwanz) f.schwanz.rotation.z = Math.sin(zeit * (3 + tempo * 5) + r.phase) * (0.18 + tempo * 0.15);

  // Blinzeln
  r.blinzel -= dt;
  let auf = 1;
  if (r.blinzel < 0.12) auf = Math.max(0.08, Math.abs(r.blinzel - 0.06) / 0.06);
  if (r.blinzel < 0) r.blinzel = 2 + Math.random() * 3.5;
  if (z.geste === 'schlafen') auf = 0.07;
  if (z.geste === 'traurig') auf = Math.min(auf, 0.6);
  if (z.geste === 'autsch') auf = 0.15;
  for (const a of f.augen) a.scale.y = auf;
}

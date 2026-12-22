// Bewegt die Gelenke einer Figur aus figuren.js. Alles wird gerechnet, es gibt keine Animationsdateien.
// zustand: { tempo (0 bis 1), amBoden, vy, flattert, schwimmt, taucht }
// Dazu optional: drehung (Radiant pro Sekunde), landung und wende (1 = gerade eben, fällt auf 0).
// Die Figur merkt sich ihre Ruhehaltung beim ersten Aufruf.

function ruhe(f) {
  if (f._ruhe) return f._ruhe;
  const merke = (g) => (g ? { x: g.rotation.x, y: g.rotation.y, z: g.rotation.z, py: g.position.y } : null);
  f._ruhe = {
    armL: merke(f.armL), armR: merke(f.armR), beinL: merke(f.beinL), beinR: merke(f.beinR),
    kopf: merke(f.kopf), rumpf: merke(f.rumpf), ohren: f.ohren ? f.ohren.map(merke) : null,
    blinzel: 1.5 + Math.random() * 2.5, phase: Math.random() * 6, lauf: 0,
  };
  return f._ruhe;
}

const hin = (jetzt, ziel, k) => jetzt + (ziel - jetzt) * k;

export function animiere(f, zustand, zeit, dt) {
  const r = ruhe(f);
  const z = zustand || {};
  const tempo = Math.max(0, Math.min(1, z.tempo || 0));
  const amBoden = z.amBoden !== false;
  const hase = f.art !== 'ente'; // alle Freunde bewegen Arme und Beine wie der Hase
  const k = Math.min(1, dt * 14); // wie schnell Haltungen ineinander übergehen
  r.lauf += dt * (hase ? 13 : 15) * tempo;
  const s = Math.sin(r.lauf), c = Math.cos(r.lauf);
  const atem = Math.sin(zeit * 2.2 + r.phase);

  // Körper: atmen im Stand, wippen beim Laufen, strecken im Sprung
  let poseY = 0, neigung = 0, rollen = 0;
  if (z.schwimmt) {
    poseY = Math.sin(zeit * 3) * 0.02;
    rollen = Math.sin(zeit * 2.2) * 0.06;
    neigung = z.taucht ? 0.8 : 0.06 + tempo * 0.1;
  } else if (amBoden) {
    poseY = Math.abs(s) * (hase ? 0.07 : 0.035) * tempo;
    neigung = tempo * (hase ? 0.2 : 0.1);
    rollen = hase ? 0 : s * 0.11 * tempo; // die Ente watschelt
  } else {
    neigung = Math.max(-0.3, Math.min(0.3, -(z.vy || 0) * 0.02));
  }
  // In Kurven legt sie sich hinein, bei der Kehrtwende stemmt sie sich nach hinten, beim Landen geht sie in die Knie
  const kurve = Math.max(-1, Math.min(1, (z.drehung || 0) / 7)), landung = z.landung || 0, wende = z.wende || 0;
  if (!z.schwimmt) rollen -= kurve * (0.1 + tempo * 0.2);
  neigung += landung * 0.3 - wende * 0.42;
  poseY -= landung * 0.05;
  f.pose.position.y = hin(f.pose.position.y, poseY, k);
  f.pose.rotation.x = hin(f.pose.rotation.x, neigung, k);
  f.pose.rotation.z = hin(f.pose.rotation.z, rollen, k);
  const atmen = 1 + atem * 0.012 * (1 - tempo);
  f.rumpf.scale.set(1 / Math.sqrt(atmen), atmen, 1 / Math.sqrt(atmen));

  // Kopf: schaut sich im Stand ein bisschen um, nickt beim Laufen
  f.kopf.rotation.y = hin(f.kopf.rotation.y, (1 - tempo) * Math.sin(zeit * 0.7 + r.phase) * 0.18 + kurve * 0.45, kurve || landung ? k * 0.7 : k * 0.3); // schaut voraus in die Kurve
  f.kopf.rotation.x = hin(f.kopf.rotation.x, r.kopf.x - neigung * 0.5 + c * 0.04 * tempo + (z.taucht ? 0.3 : 0) + landung * 0.22 - wende * 0.1, k);
  f.kopf.rotation.z = hin(f.kopf.rotation.z, (1 - tempo) * Math.sin(zeit * 0.9 + r.phase * 2) * 0.05 - rollen * 0.6, k * 0.5);

  // Beine
  const schritt = amBoden && !z.schwimmt ? s * (hase ? 0.9 : 0.75) * tempo : 0;
  let beinLuft = 0;
  if (!amBoden && !z.schwimmt) beinLuft = (z.vy || 0) > 0 ? -0.5 : 0.35;
  if (z.schwimmt) beinLuft = 0.5 + Math.sin(zeit * 9) * 0.5 * (0.3 + tempo);
  f.beinL.rotation.x = hin(f.beinL.rotation.x, r.beinL.x - schritt + beinLuft, k);
  f.beinR.rotation.x = hin(f.beinR.rotation.x, r.beinR.x + schritt + (z.schwimmt ? 1 - beinLuft : beinLuft), k);

  // Beine bei der Landung breit, bei der Kehrtwende nach vorn gestemmt
  if (landung || wende || r.breit) {
    r.breit = landung + wende > 0.001;
    f.beinL.rotation.x -= wende * 0.5 * k; f.beinR.rotation.x -= wende * 0.5 * k;
    f.beinL.rotation.z = r.beinL.z + landung * 0.3 * Math.sign(f.beinL.position.x || 1); f.beinR.rotation.z = r.beinR.z + landung * 0.3 * Math.sign(f.beinR.position.x || -1);
  }

  // Arme oder Flügel
  if (hase) {
    let ax = schritt * 1.1, az = 0;
    if (!amBoden) { ax = (z.vy || 0) > 0 ? -2.4 : -0.9; az = 0.35; }
    az += landung * 0.9 + wende * 0.7 + Math.abs(kurve) * tempo * 0.25; // Arme zum Ausbalancieren
    f.armL.rotation.x = hin(f.armL.rotation.x, r.armL.x + ax, k);
    f.armR.rotation.x = hin(f.armR.rotation.x, r.armR.x - (amBoden ? ax : -ax), k);
    f.armL.rotation.z = hin(f.armL.rotation.z, r.armL.z + az, k);
    f.armR.rotation.z = hin(f.armR.rotation.z, r.armR.z - az, k);
  } else {
    let w = 0.16 + atem * 0.02 + tempo * 0.12 * Math.abs(c);
    if (z.flattert) w = 1.25 + Math.sin(zeit * 40) * 0.6;
    else if (z.schwimmt) w = 0.12;
    else if (!amBoden) w = 0.8;
    else w += landung * 1.0 + wende * 0.9 + Math.abs(kurve) * tempo * 0.3; // Flügel zum Ausbalancieren
    f.armL.rotation.z = hin(f.armL.rotation.z, w, z.flattert ? 1 : k);
    f.armR.rotation.z = hin(f.armR.rotation.z, -w, z.flattert ? 1 : k);
    f.armL.rotation.x = hin(f.armL.rotation.x, schritt * 0.5, k);
    f.armR.rotation.x = hin(f.armR.rotation.x, -schritt * 0.5, k);
  }

  // Ohren: wehen beim Laufen nach hinten, zucken im Stand
  if (f.ohren) {
    for (let i = 0; i < 2; i++) {
      const o = f.ohren[i], ro = r.ohren[i];
      let x = ro.x - tempo * 0.55 + (amBoden ? 0 : (z.vy || 0) * 0.04) + Math.abs(s) * 0.12 * tempo;
      const zuck = Math.max(0, Math.sin(zeit * 0.8 + r.phase + i * 2.1) - 0.93) * 4;
      x = Math.max(-1.2, Math.min(0.4, x));
      o.rotation.x = hin(o.rotation.x, x, k * 0.6);
      o.rotation.z = hin(o.rotation.z, ro.z + (i === 0 ? -1 : 1) * zuck * 0.25, k);
    }
  }

  // Blinzeln
  r.blinzel -= dt;
  let auf = 1;
  if (r.blinzel < 0.12) auf = Math.max(0.08, Math.abs(r.blinzel - 0.06) / 0.06);
  if (r.blinzel < 0) r.blinzel = 2 + Math.random() * 3.5;
  for (const a of f.augen) a.scale.y = auf;
}

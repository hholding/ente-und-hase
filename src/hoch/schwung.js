// Nachschwingen: Ohren, Halstuch und Schwanz hängen an Federn. Sie laufen der Bewegung hinterher und pendeln aus.
// Wer eine Weile steht, tut etwas: umsehen, strecken, wippen, sich putzen, hüpfen.
// Nur Optik: gedreht werden Gelenke, nachdem animation.js fertig ist, beim nächsten Bild nimmt animation.js seinen eigenen Wert wieder.
const feder = () => ({ x: 0, v: 0 });
function ziehe(f, ziel, k, d, dt) { f.v += ((ziel - f.x) * k - f.v * d) * dt; f.x += f.v * dt; if (Math.abs(f.x) > 1.4) { f.x = Math.sign(f.x) * 1.4; f.v = 0; } return f.x; }

// Ruhebewegungen: q läuft von 0 bis 1, b ist der weiche Bogen darüber. Ausgabe wird zur Haltung dazugezählt
const weich = (q, a, b) => { const t = Math.max(0, Math.min(1, (q - a) / (b - a))); return t * t * (3 - 2 * t); }, bogen = (q, r = 0.18) => weich(q, 0, r) * (1 - weich(q, 1 - r, 1));
const RUHE = {
  umsehen: [3.4, (o, q, z) => { const b = bogen(q); o.ky = Math.sin(q * 6.283) * 0.75 * b; o.kx = -0.1 * b; o.kz = Math.sin(q * 6.283 + 0.6) * 0.1 * b; void z; }],
  strecken: [2.6, (o, q) => { const b = bogen(q, 0.3); o.a = 1.5 * b; o.ax = -1.9 * b; o.kx = -0.42 * b; o.px = -0.12 * b; o.py = 0.03 * b; }],
  wippen: [3.2, (o, q, z) => { const b = bogen(q); o.pz = Math.sin(q * 25) * 0.09 * b; o.kz = -Math.sin(q * 25 - 0.5) * 0.12 * b; o.py = Math.abs(Math.sin(q * 25)) * 0.025 * b; o.a = 0.18 * b; void z; }],
  putzen: [2.8, (o, q) => { const b = bogen(q, 0.2); o.ky = 0.95 * b; o.kx = (0.35 + Math.sin(q * 60) * 0.09) * b; o.kz = 0.2 * b; o.a = 0.35 * b; }],
  huepfen: [1.5, (o, q) => { const b = bogen(q, 0.1), h = Math.abs(Math.sin(q * 6.283)); o.py = h * 0.16 * b; o.a = 0.9 * h * b; o.kx = -0.12 * b; }],
};
export function createSchwung() {
  const merk = new WeakMap(), arten = Object.keys(RUHE);
  function lege(m, o, k) { m.kopf.rotation.x += o.kx * k; m.kopf.rotation.y += o.ky * k; m.kopf.rotation.z += o.kz * k; m.pose.rotation.x += o.px * k; m.pose.rotation.z += o.pz * k; m.pose.position.y += o.py * k; if (m.armL) { m.armL.rotation.z += o.a * k; m.armL.rotation.x += o.ax * k; } if (m.armR) { m.armR.rotation.z -= o.a * k; m.armR.rotation.x += o.ax * k; } }
  function ruhe(m, s, dt, z) { // nur wer wirklich ruhig dasteht
    const still = z && z.amBoden !== false && !(z.tempo > 0.05) && !z.geste && !z.duckt && !z.traegt && !z.sitzt && !z.schwimmt && !(z.klettert >= 0) && !z.haengt; if (!still) { s.steht = 0; s.art = null; return; } s.steht += dt;
    if (!s.art) { if (s.steht < s.naechst) return; s.art = arten[Math.floor(Math.random() * arten.length)]; s.q = 0; } const [dauer, fn] = RUHE[s.art]; s.q += dt / dauer; if (s.q >= 1) { s.art = null; s.steht = 0; s.naechst = 2.5 + Math.random() * 4; return; } const o = { kx: 0, ky: 0, kz: 0, px: 0, pz: 0, py: 0, a: 0, ax: 0 }; fn(o, s.q, s); lege(m, o, 1); s.u = o; s.an = true;
  }
  return {
    // vor animation.js: Ausschlag vom letzten Bild wieder abziehen
    zurueck(m) { const s = merk.get(m); if (!s || !s.an) return; s.an = false; if (m.ohren) m.ohren.forEach((o, i) => { o.rotation.x -= s.ax[i]; o.rotation.z -= s.az[i]; }); if (m.schwanz) { m.schwanz.rotation.x -= s.sx; } if (m.tuch) { m.tuch.rotation.x -= s.tx; m.tuch.rotation.z -= s.tw; } const o = s.u; if (o) { lege(m, o, -1); s.u = null; } },
    bild(m, dt, zeit, z) {
      const w = m.wurzel; let s = merk.get(m); if (!s) { s = { p: [w.position.x, w.position.y, w.position.z], g: [0, 0, 0], r: w.rotation.y, o: [feder(), feder()], oq: [feder(), feder()], t: feder(), tz: feder(), s: feder(), ax: [0, 0], az: [0, 0], sx: 0, tx: 0, tw: 0, ph: Math.random() * 9, steht: 0, naechst: 3 + Math.random() * 3, art: null, q: 0, u: null }; merk.set(m, s); }
      if (dt <= 0) return; const d = Math.min(dt, 0.033), p = w.position, vx = (p.x - s.p[0]) / dt, vy = (p.y - s.p[1]) / dt, vz = (p.z - s.p[2]) / dt; s.p[0] = p.x; s.p[1] = p.y; s.p[2] = p.z; if (Math.hypot(vx, vy, vz) > 40) { s.g[0] = s.g[1] = s.g[2] = 0; return; }
      let dr = w.rotation.y - s.r; s.r = w.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)) / dt; const sn = Math.sin(w.rotation.y), cs = Math.cos(w.rotation.y), vor = vx * sn + vz * cs, quer = vx * cs - vz * sn; // Tempo im Bezug zur Figur
      const bv = (vor - s.g[0]) / dt, by = (vy - s.g[1]) / dt; s.g[0] += (vor - s.g[0]) * 0.5; s.g[1] += (vy - s.g[1]) * 0.5; const stoss = Math.max(-1, Math.min(1, by * 0.006)), ruck = Math.max(-0.7, Math.min(0.7, -bv * 0.012)), kurve = Math.max(-0.8, Math.min(0.8, dr * 0.09 + quer * 0.03)), luft = Math.sin(zeit * 1.7 + s.ph) * 0.035;
      for (let i = 0; i < 2; i++) { s.ax[i] = ziehe(s.o[i], ruck - stoss * 0.8 + Math.max(-0.5, Math.min(0.5, -vy * 0.03)) + luft * (i ? 1 : -0.7), 95 - i * 14, 7, d); s.az[i] = ziehe(s.oq[i], kurve * 0.55 + luft * 0.6, 80 + i * 12, 6.5, d); }
      s.sx = ziehe(s.s, stoss * 0.9 + ruck * 0.5, 70, 6, d); const tx = ziehe(s.t, -Math.min(0.35, Math.max(0, vor) * 0.04) - stoss * 0.8 - Math.max(-0.7, Math.min(0.5, vy * 0.05)) + Math.sin(zeit * 2.6 + s.ph) * 0.04 + Math.sin(zeit * 11 + s.ph) * Math.min(0.1, Math.abs(vor) * 0.014), 85, 7, d), tz = ziehe(s.tz, kurve * 0.7, 70, 6, d); s.tx = Math.min(0.12, tx); s.tw = tz;
      if (m.ohren) m.ohren.forEach((o, i) => { o.rotation.x += s.ax[i]; o.rotation.z += s.az[i]; }); if (m.schwanz) m.schwanz.rotation.x += s.sx; if (m.tuch) { m.tuch.rotation.x += s.tx; m.tuch.rotation.z += tz; } s.an = true; if (m.kopf && m.pose) ruhe(m, s, d, z);
    },
  };
}

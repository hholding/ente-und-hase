// Nachschwingen: Ohren, Halstuch und Schwanz hängen an Federn. Sie laufen der Bewegung hinterher und pendeln aus.
// Nur Optik: gedreht werden Gelenke, nachdem animation.js fertig ist, beim nächsten Bild nimmt animation.js seinen eigenen Wert wieder.
const feder = () => ({ x: 0, v: 0 });
function ziehe(f, ziel, k, d, dt) { f.v += ((ziel - f.x) * k - f.v * d) * dt; f.x += f.v * dt; if (Math.abs(f.x) > 1.4) { f.x = Math.sign(f.x) * 1.4; f.v = 0; } return f.x; }

export function createSchwung() {
  const merk = new WeakMap();
  return {
    // vor animation.js: Ausschlag vom letzten Bild wieder abziehen
    zurueck(m) { const s = merk.get(m); if (!s || !s.an) return; s.an = false; if (m.ohren) m.ohren.forEach((o, i) => { o.rotation.x -= s.ax[i]; o.rotation.z -= s.az[i]; }); if (m.schwanz) { m.schwanz.rotation.x -= s.sx; } if (m.tuch) { m.tuch.rotation.x -= s.tx; m.tuch.rotation.z -= s.tw; } },
    bild(m, dt, zeit) {
      const w = m.wurzel; let s = merk.get(m); if (!s) { s = { p: [w.position.x, w.position.y, w.position.z], g: [0, 0, 0], r: w.rotation.y, o: [feder(), feder()], q: [feder(), feder()], t: feder(), tz: feder(), s: feder(), ax: [0, 0], az: [0, 0], sx: 0, tx: 0, tw: 0, ph: Math.random() * 9 }; merk.set(m, s); }
      if (dt <= 0) return; const d = Math.min(dt, 0.033), p = w.position, vx = (p.x - s.p[0]) / dt, vy = (p.y - s.p[1]) / dt, vz = (p.z - s.p[2]) / dt; s.p[0] = p.x; s.p[1] = p.y; s.p[2] = p.z; if (Math.hypot(vx, vy, vz) > 40) { s.g[0] = s.g[1] = s.g[2] = 0; return; }
      let dr = w.rotation.y - s.r; s.r = w.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)) / dt; const sn = Math.sin(w.rotation.y), cs = Math.cos(w.rotation.y), vor = vx * sn + vz * cs, quer = vx * cs - vz * sn; // Tempo im Bezug zur Figur
      const bv = (vor - s.g[0]) / dt, by = (vy - s.g[1]) / dt; s.g[0] += (vor - s.g[0]) * 0.5; s.g[1] += (vy - s.g[1]) * 0.5; const stoss = Math.max(-1, Math.min(1, by * 0.006)), ruck = Math.max(-0.7, Math.min(0.7, -bv * 0.012)), kurve = Math.max(-0.8, Math.min(0.8, dr * 0.09 + quer * 0.03)), luft = Math.sin(zeit * 1.7 + s.ph) * 0.035;
      for (let i = 0; i < 2; i++) { s.ax[i] = ziehe(s.o[i], ruck - stoss * 0.8 + Math.max(-0.5, Math.min(0.5, -vy * 0.03)) + luft * (i ? 1 : -0.7), 95 - i * 14, 7, d); s.az[i] = ziehe(s.q[i], kurve * 0.55 + luft * 0.6, 80 + i * 12, 6.5, d); }
      s.sx = ziehe(s.s, stoss * 0.9 + ruck * 0.5, 70, 6, d); const tx = ziehe(s.t, -Math.min(0.35, Math.max(0, vor) * 0.04) - stoss * 0.8 - Math.max(-0.7, Math.min(0.5, vy * 0.05)) + Math.sin(zeit * 2.6 + s.ph) * 0.04 + Math.sin(zeit * 11 + s.ph) * Math.min(0.1, Math.abs(vor) * 0.014), 85, 7, d), tz = ziehe(s.tz, kurve * 0.7, 70, 6, d); s.tx = Math.min(0.12, tx); s.tw = tz;
      if (m.ohren) m.ohren.forEach((o, i) => { o.rotation.x += s.ax[i]; o.rotation.z += s.az[i]; }); if (m.schwanz) m.schwanz.rotation.x += s.sx; if (m.tuch) { m.tuch.rotation.x += s.tx; m.tuch.rotation.z += tz; } s.an = true;
    },
  };
}

// Taktiken des Test-Bots gegen die Bosse. Jede bekommt je Logikschritt den Blick auf das Spiel und setzt nur Eingaben,
// die ein Mensch auch hätte: laufen, springen, ducken, Aktion. o: { f, b, E, boss, k, m (Gedächtnis je Figur), zu, spring, tat, ducke }
const halb = Math.PI / 2;
// Wellen am Boden: über die gelben springen, unter den rosa ducken. true = beschäftigt
export function wellen(o) {
  const { b, boss, f } = o; let ducken = false;
  for (const w of boss.wellen) {
    if (w.tot.has(f)) continue; const l = Math.hypot(b.x - w.x, b.z - w.z), t = (l - w.r) / w.tempo;
    if (w.hoch) { if (t > -0.12 && t < 0.3) ducken = true; } else if (t > 0.02 && t < 0.2 && b.grounded) { o.spring(); return true; }
  }
  if (ducken) { o.E.moveX = o.E.moveY = 0; o.ducke(); return true; }
  if (b.vy < 0) o.E.jump = false; return false;
}
// Vor Geschossen weglaufen, deren Marke zu nah ist
export function weiche(o, rand = 1.1) {
  const { b, boss } = o; let x = 0, z = 0, n = 0;
  for (const s of boss.schuesse) { if (s.frei || s.liegt !== undefined || s.gehalten) continue; const zx = s.x + s.vx * (s.dauer - s.t), zz = s.z + s.vz * (s.dauer - s.t), d = Math.hypot(b.x - zx, b.z - zz); if (d < s.r + rand) { x += (b.x - zx) / (d || 1) + 0.01; z += (b.z - zz) / (d || 1); n++; } }
  if (!n) return false; const zurMitte = Math.hypot(b.x - boss.x0, b.z - boss.z0) > (boss.d.radius || 12) - 1.5 ? 0.8 : 0; const l = Math.hypot(b.x - boss.x0, b.z - boss.z0) || 1;
  o.zu(b.x + x * 3 - (b.x - boss.x0) / l * zurMitte * 3, b.z + z * 3 - (b.z - boss.z0) / l * zurMitte * 3); return true;
}
// Auf den Boss-Punkt (x, y, z) springen und oben landen
export function draufspringen(o, x, z, hoch = 2) {
  const { b, m, f } = o, d = Math.hypot(x - b.x, z - b.z);
  if (b.grounded) { m.zwei = false; if (o.E.jump) { o.E.jump = false; o.zu(x, z); return; } if (d < 3.2 && d > 1.2) { o.zu(x, z); o.spring(); return; } if (d <= 1.2) { o.zu(b.x + (b.x - x) * 3 + 0.01, b.z + (b.z - z) * 3); return; } o.zu(x, z); return; }
  o.zu(x, z, d < 0.4 ? 0.2 : 1); if (b.vy < 1.5 && !m.zwei && f.doppelFrei && hoch > 1.4) { if (o.E.jump) o.E.jump = false; else { o.spring(); m.zwei = true; } }
}
export const TAKTIK = {
  kikeriki(o) {
    const { b, boss } = o, z = boss.zustand; if (wellen(o)) return;
    if (z === 'stecken') return draufspringen(o, boss.x + Math.sin(boss.blick) * 1.9, boss.z + Math.cos(boss.blick) * 1.9, 1.9);
    const dx = b.x - boss.x, dz = b.z - boss.z, d = Math.hypot(dx, dz);
    if (z === 'sturm') { const w = boss.blick, seite = Math.sin(Math.atan2(dx, dz) - w) >= 0 ? 1 : -1; return o.zu(b.x + Math.sin(w + halb) * seite * 4, b.z + Math.cos(w + halb) * seite * 4); }
    if (z === 'zielen') { o.m.w = (o.m.w || 0); const w = Math.atan2(dx, dz) + 0.6; return o.zu(boss.x + Math.sin(w) * 6.5, boss.z + Math.cos(w) * 6.5); }
    if (d < 6) o.zu(b.x + dx, b.z + dz); else if (d > 8) o.zu(boss.x + dx / d * 7, boss.z + dz / d * 7);
  },
};
// Kürbis zwischen sich und den Käfer bringen, dann auf den Bauch springen
TAKTIK.kaefer = (o) => {
  const { b, boss } = o, z = boss.zustand; if (z === 'liegt') return draufspringen(o, boss.x, boss.z, 1.7); if (b.vy < 0) o.E.jump = false;
  if (weiche(o, 1.4)) return; const da = boss.kuerbisse.filter((q) => q.da); if (!da.length || z === 'getroffen') return;
  const q = da.reduce((a, c) => (Math.hypot(c.x - b.x, c.z - b.z) + Math.max(0, 5 - Math.hypot(c.x - boss.x, c.z - boss.z)) * 3 < Math.hypot(a.x - b.x, a.z - b.z) + Math.max(0, 5 - Math.hypot(a.x - boss.x, a.z - boss.z)) * 3 ? c : a)), l = Math.hypot(q.x - boss.x, q.z - boss.z) || 1, zx = q.x + (q.x - boss.x) / l * 3.4, zz = q.z + (q.z - boss.z) / l * 3.4;
  const dx = zx - b.x, dz = zz - b.z, dq = Math.hypot(q.x - b.x, q.z - b.z), vor = (dx * (q.x - b.x) + dz * (q.z - b.z)); // um den Kürbis herum laufen
  if (vor > 0 && dq < 3.2) { const s = Math.sign(dx * (q.z - b.z) - dz * (q.x - b.x)) || 1; return o.zu(b.x - (q.z - b.z) * s * -2, b.z + (q.x - b.x) * s * -2); } o.zu(zx, zz);
};
// Vor den Armen zur Seite laufen, bei offener Düse werfen (Ente) oder ein warmes Ei holen und werfen (Hase)
TAKTIK.krake = (o) => {
  const { b, boss, f } = o, z = boss.zustand; if (wellen(o)) return; const w = Math.atan2(b.x - boss.x, b.z - boss.z), l = Math.hypot(b.x - boss.x, b.z - boss.z), auf = (a, r = 11.4) => o.zu(boss.x + Math.sin(a) * r, boss.z + Math.cos(a) * r);
  const da = boss.arme.filter((a) => a.z === 'hoch' || a.z === 'schlag'); for (const a of da) { const q = Math.atan2(Math.sin(w - a.ziel), Math.cos(w - a.ziel)); if (Math.abs(q) * l < 2.3) return auf(w + (q >= 0 ? 0.35 : -0.35)); }
  if (z === 'offen') { o.m.t = (o.m.t || 0) + 1;
    if (f.kann.wurf) { const m = boss.mund(), q = Math.atan2(m.x - boss.x, m.z - boss.z), dq = Math.atan2(Math.sin(q - w), Math.cos(q - w)); if (Math.abs(dq) > 0.4) return auf(w + Math.sign(dq) * 0.35, 10.6); if (o.m.t % 40 === 0) o.tat(); else if (o.m.t % 40 > 34) o.zu(m.x, m.z, 0.3); return; }
    const e = boss.eier.filter((q) => q.t > 0.4).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0]; if (e) { const de = Math.hypot(e.x - b.x, e.z - b.z); if (de < 1.2) { if (o.m.t % 12 === 0) o.tat(); return; } const we = Math.atan2(e.x - boss.x, e.z - boss.z), dq = Math.atan2(Math.sin(we - w), Math.cos(we - w)); return Math.abs(dq) > 0.4 ? auf(w + Math.sign(dq) * 0.35, 11) : o.zu(e.x, e.z); } return; }
  if (l < 10 || l > 13) auf(w);
};

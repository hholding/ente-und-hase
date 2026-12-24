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
    if (z === 'sturm' || z === 'finte') { const w = boss.blick, seite = Math.sin(Math.atan2(dx, dz) - w) >= 0 ? 1 : -1; return o.zu(b.x + Math.sin(w + halb) * seite * 4, b.z + Math.cos(w + halb) * seite * 4); }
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
    const e = boss.eier.filter((q) => q.t > 0.4 && boss.vorn(q)).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0]; if (e) { const de = Math.hypot(e.x - b.x, e.z - b.z); if (de < 1.2) { if (o.m.t % 12 === 0) o.tat(); return; } const we = Math.atan2(e.x - boss.x, e.z - boss.z), dq = Math.atan2(Math.sin(we - w), Math.cos(we - w)); return Math.abs(dq) > 0.4 ? auf(w + Math.sign(dq) * 0.35, 11) : o.zu(e.x, e.z); } return; }
  if (l < 10 || l > 13) auf(w);
};

// Affenkönig: Der Hase wartet oben am Korb, die Ente sammelt unten Mangos und wirft sie hinauf. Trommelt der Affe, wirft der Hase.
// Allein wechselt der Bot zwischen beiden (Wechseln kurz drücken).
const wechselZu = (o, art) => { const m = o.m; if (o.f.art === art) return true; m.w = (m.w || 0) + 1; const s = m.w % 24; o.E.wechsel = s < 3; o.E.wechselDruck = s === 1; return false; };
// Auf den hängenden Plattformen von Knoten zu Knoten springen. ziel: Plattform oder null (Steg)
function hangle(o, ziel, punkt) {
  const { b, m, boss, f, E } = o, P = boss.platten, steg = { x: b.x, z: boss.d.steg + 1.2, r: 0, y: 0, steg: true, r0: 1.2 }, sz = boss.schwungZiel(), gut = (p) => p.kippt <= 0 && p !== sz;
  if (b.grounded) { const p = P.find((q) => Math.hypot(q.x - b.x, q.z - b.z) < q.r + 0.35 && Math.abs(b.y - q.y) < 0.5); m.hier = p || (b.y > -1 && b.z > boss.d.steg - 0.6 ? steg : null); m.zwei = false; m.auf = null; }
  const hier = m.hier; if (!hier) return false;
  if (!b.grounded && m.auf) { // in der Luft: hinsteuern, unter der Kante Abstand halten
    const q = m.auf, dx = q.x - b.x, dz = q.z - b.z, l = Math.hypot(dx, dz) || 1; if (q.y > b.y + 0.15 && b.vy > -3) { const s = q.r + 0.55, zx = q.x - dx / l * s, zz = q.z - dz / l * s; o.zu(zx, zz); } else o.zu(q.x, q.z, l < 0.5 ? 0.3 : 1);
    if (b.vy < 1.2 && !m.zwei && f.doppelFrei) { if (E.jump) E.jump = false; else { o.spring(); m.zwei = true; } } else if (m.zwei && f.art !== 'ente' && b.vy < 0) E.jump = false; if (l < 0.6 && b.y > q.y) E.jump = false; return false;
  }
  if (!b.grounded) { o.zu(hier.steg ? b.x : hier.x, hier.z); return false; } if (E.jump && !m.auf) E.jump = false;
  const ZIEL = ziel || steg; if (hier === ZIEL) { if (punkt) o.zu(punkt[0], punkt[1]); return true; }
  const alle = P.concat([steg]), kann = (a, c) => { const d = Math.hypot(a.x - (c.steg ? a.x : c.x), a.z - c.z) - (a.steg ? 0 : a.r) - (c.steg ? 0 : c.r), hoch = c.y - a.y; if (a.steg) return Math.hypot(Math.max(0, Math.abs(c.x) - 8), a.z - c.z) - c.r - 1 < 4 && hoch < 1; return hoch > 1 ? f.art === 'hase' && d < 3 : d < 4.6; };
  const weg = new Map([[hier, null]]), offen = [hier]; while (offen.length && !weg.has(ZIEL)) { const a = offen.shift(); for (const c of alle) if (!weg.has(c) && (gut(c) || c.steg) && kann(a, c)) { weg.set(c, a); offen.push(c); } }
  if (!weg.has(ZIEL)) { if (hier === sz) { const c = alle.filter((q) => q !== hier && (q.steg || gut(q)) && kann(hier, q))[0]; if (c) return spring(c); } return false; }
  let n = ZIEL; while (weg.get(n) !== hier) n = weg.get(n); return spring(n);
  function spring(c) { const cx = c.steg ? Math.max(-7, Math.min(7, b.x)) : c.x, cz = c.z, dx = cx - hier.x, dz = cz - hier.z; let rx, rz, s; if (hier.steg) { rx = cx; rz = boss.d.steg + 0.75; } else { s = hier.r - 0.35; const l = Math.hypot(dx, dz) || 1; rx = hier.x + dx / l * s; rz = hier.z + dz / l * s; } if (Math.hypot(rx - b.x, rz - b.z) > 0.45) { o.zu(rx, rz, 0.9); return false; } if (!E.jump) { m.auf = c.steg ? { x: cx, z: cz + 0.6, y: 0, r: 0.5 } : c; m.zwei = false; o.spring(); } return false; }
}
TAKTIK.affe = (o) => {
  const { b, boss, f, m, k } = o, z = boss.zustand, solo = k.aktive.length < 2; m.t = (m.t || 0) + 1; if (solo) { o.E.wechsel = false; }
  const voll = boss.hoheP.some((p) => p.korb > 0), hase = k.figuren.find((g) => g.art === 'hase'), oben = boss.auf(hase), sz = boss.schwungZiel(), gefahr = () => { let x = 0, zz = 0, n = 0; for (const q of boss.mangos) if (q.m) { const [mx, my, mz] = boss.ort(q.wo); if (Math.abs(my - b.y) < 1.5 && Math.hypot(mx - b.x, mz - b.z) < 1.75) { x += b.x - mx + 0.01; zz += b.z - mz; n++; } } return n ? [x, zz] : null; };
  if (solo) { const hoch = oben && oben.hoch; if (!hoch) { if (!wechselZu(o, 'hase')) return; } else if (boss.offen() && voll) { if (!wechselZu(o, 'hase')) return; } else if (!(sz === oben && f.art === 'hase')) { if (!wechselZu(o, 'ente')) return; } }
  const hier = boss.auf(f), g = b.grounded ? gefahr() : null;
  if (g && hier) { const l = Math.hypot(g[0], g[1]) || 1; let x = b.x + g[0] / l * 2, y = b.z + g[1] / l * 2; const dx = x - hier.x, dy = y - hier.z, w = Math.hypot(dx, dy); if (w > hier.r - 0.6) { const s = Math.sign(dx * g[1] - dy * g[0]) || 1; x = hier.x + (dx / w * 0.75 - dy / w * s * 0.65) * (hier.r - 0.5); y = hier.z + (dy / w * 0.75 + dx / w * s * 0.65) * (hier.r - 0.5); } return o.zu(x, y); }
  if (g && !hier && b.z > boss.d.steg) return o.zu(b.x + Math.sign(g[0]) * 2, b.z + 1);
  if (sz && sz === hier && b.grounded) { m.flucht = boss.platten.find((p) => p !== sz && p.kippt <= 0 && p.hoch === sz.hoch && Math.hypot(p.x - sz.x, p.z - sz.z) < 9) || boss.untereP.find((p) => p !== sz && p.kippt <= 0 && Math.hypot(p.x - sz.x, p.z - sz.z) < 8.8) || null; return hangle(o, m.flucht); }
  if (f.art === 'hase') {
    const Z = m.hz && m.hz.kippt <= 0 && m.hz !== sz ? m.hz : (m.hz = boss.hoheP.filter((p) => p.kippt <= 0 && p !== sz).sort((p, q) => q.korb - p.korb || Math.abs(p.x - b.x) - Math.abs(q.x - b.x))[0]); if (!Z) return hangle(o, hier || null); if (boss.offen() && !Z.korb) { const v = boss.hoheP.find((p) => p.korb && p.kippt <= 0); if (v) m.hz = v; }
    if (hangle(o, m.hz, [m.hz.x, m.hz.z + 0.3]) && boss.nutzbar(f) && m.t % 20 === 0) o.tat(); return;
  }
  const L = boss.mangos.filter((q) => q.z === 'liegt' && (!q.wo.p || (!q.wo.p.hoch && q.wo.p !== sz))).map((q) => ({ q, o: boss.ort(q.wo) })).sort((p, q) => Math.hypot(p.o[0] - b.x, p.o[2] - b.z) - Math.hypot(q.o[0] - b.x, q.o[2] - b.z))[0];
  if (L && boss.hoheP.some((p) => p.korb < 3 && p.kippt <= 0)) { if (hangle(o, L.q.wo.p, [L.o[0], L.o[2]]) && Math.hypot(L.o[0] - b.x, L.o[2] - b.z) < 1.4 && m.t % 20 === 0) o.tat(); return; }
  hangle(o, boss.untereP[1].kippt <= 0 && sz !== boss.untereP[1] ? boss.untereP[1] : boss.untereP[3], null);
};

// Kapitän Pelikan: aus roten Bahnen heraus, über Fässer springen, Wasserkugeln ausweichen. Beim Nachladen zum lockeren Tau und ziehen:
// Tau 1 alle, Tau 2 der Hase (Doppelsprung auf den Ausguck), Tau 3 die Ente (durch die Lücke an der Reling ins Wasser). Allein wird gewechselt.
TAKTIK.pelikan = (o) => {
  const { b, boss, f, m, k, E } = o, z = boss.zustand, solo = k.aktive.length < 2, T = boss.tau(), N = boss.netz, nm = (N[0] + N[1]) / 2; m.t = (m.t || 0) + 1; if (solo) E.wechsel = false; if (b.vy < 0 && !f.schwimmt) E.jump = false;
  if (f.modus === 'klettern') { E.moveX = 0; E.moveY = 1; return; }
  const dran = T && boss.locker() && (T.i === 0 || (T.i === 1 ? 'hase' : 'ente') === f.art); if (T && solo && boss.locker() && !dran) { wechselZu(o, T.i === 1 ? 'hase' : 'ente'); return; }
  if (f.schwimmt && !(dran && T.wasser)) return o.zu(boss.deck.breit - 2, nm); // zurück ans Netz
  if (dran) {
    if (boss.nutzbar(f)) { if (m.t % 24 === 0) o.tat(); if (T.i === 1) o.zu(T.x, T.z + 0.6, 0.4); return; }
    if (T.wasser) return f.schwimmt || Math.abs(b.z - nm) < 1 || b.x > boss.deck.breit - 0.4 ? o.zu(f.schwimmt || b.x > boss.deck.breit + 0.4 ? T.x : 12, f.schwimmt ? T.z : nm) : o.zu(5, nm);
    if (T.i === 1) { const zx = T.x, zz = T.z + 0.4; if (b.grounded) { m.zwei = false; if (b.y > 2) return o.zu(T.x, T.z); if (Math.hypot(zx - b.x, zz - b.z) > 0.45) return o.zu(zx, zz); if (!E.jump) o.spring(); return; } if (b.vy < 1.2 && !m.zwei && f.doppelFrei) { if (E.jump) E.jump = false; else { o.spring(); m.zwei = true; } } o.zu(zx, zz); return; }
    return o.zu(T.x - 0.7, T.z + 0.6);
  }
  for (const q of boss.fass) { if (Math.abs(q.z - b.z) > 1.6) continue; const l = (b.x - q.x) * q.s; if (q.warnt <= 0 && l > 0 && l < 2.9 && b.grounded) { if (E.jump) E.jump = false; else o.spring(); return; } }
  if (weiche(o, 1)) return;
  const zu = boss.bahnen.map((x, i) => boss.kanonen[i].warnt > 0 || boss.raketen.some((r) => r.x === x && r.z < b.z + 1.5)), gut = (x) => boss.bahnen.every((q, i) => !zu[i] || Math.abs(q - x) > 1.35); if (!gut(b.x)) { let best = null; for (let x = -6.6; x <= 6.6; x += 0.3) if (gut(x) && (best === null || Math.abs(x - b.x) < Math.abs(best - b.x))) best = x; if (best !== null) return o.zu(best, b.z); }
  const hx = f.art === 'ente' ? 2.4 : -2.4; if (Math.abs(b.z - 3) > 2.5 || b.z < HALTE[0]) return o.zu(gut(hx) ? hx : b.x, 3.5);
};
const HALTE = [-1];

// Uhu-Wächter: Im Schatten warten, bis das Licht vorbei ist, zur Schraube laufen, drehen, wieder verstecken. Zu zweit winkt der Hase,
// sobald die Ente an der Schraube ist. Im Laub (Phase 3) langsam gehen.
TAKTIK.uhu = (o) => {
  const { b, boss, f, m, k } = o, kz = (w) => Math.atan2(Math.sin(w), Math.cos(w)), X = boss.x0, Z = boss.z0, w = Math.atan2(b.x - X, b.z - Z), r = Math.hypot(b.x - X, b.z - Z), v = boss.dreht(), H = boss.halb(); m.t = (m.t || 0) + 1; if (!boss.wach()) return m.v ? hin() : null;
  // Sekunden, bis das Licht den Winkel a erreicht (0: schon da)
  const bis = (a) => { let t = 99; for (const l of boss.licht) if (l.an) { const q = kz(a - l.w); if (Math.abs(q) < H + 0.16) return 0; if (v) { let s = q * Math.sign(v); if (s < 0) s += Math.PI * 2; t = Math.min(t, (s - H - 0.12) / Math.abs(v)); } } return t; };
  const S = m.s && !m.s.los ? m.s : (m.s = boss.schrauben.filter((s) => !s.los).sort((p, q) => Math.abs(kz(p.w - w)) - Math.abs(kz(q.w - w)))[0]); if (!S) return;
  const winker = k.aktive.length > 1 && f.art === 'hase', zw = winker ? S.w + Math.PI : S.w; if (!m.v || m.fuer !== S) { m.fuer = S; m.v = boss.verstecke.slice().sort((p, q) => Math.abs(kz(Math.atan2(p.x - X, p.z - Z) - zw)) - Math.abs(kz(Math.atan2(q.x - X, q.z - Z) - zw)))[0]; }
  function hin() { const a = Math.atan2(m.v.x - X, m.v.z - Z), l = Math.hypot(m.v.x - X, m.v.z - Z) + m.v.r + 0.75, zx = X + Math.sin(a) * l, zz = Z + Math.cos(a) * l; if (Math.hypot(zx - b.x, zz - b.z) < 0.25) return; const nah = Math.hypot(m.v.x - b.x, m.v.z - b.z); if (nah < m.v.r + 0.9 && r < l - 0.6) { const s = Math.sign(kz(w - a)) || 1; return o.zu(b.x + Math.cos(a) * s * 2 + Math.sin(a), b.z - Math.sin(a) * s * 2 + Math.cos(a)); } if (Math.abs(kz(w - a)) > 1 && r < 9) return o.zu(X + Math.sin(w + Math.sign(kz(a - w)) * 0.6) * 9.4, Z + Math.cos(w + Math.sign(kz(a - w)) * 0.6) * 9.4); o.zu(zx, zz); }
  if (winker) { const e = k.figuren.find((g) => g.art === 'ente').body; hin(); if (Math.hypot(e.x - S.x, e.z - S.z) < 2 && boss.nutzbar(f) === 'Winken!' && bis(w) > 0.4 && m.t % 30 === 0) o.tat(); return; }
  const an = Math.hypot(S.x - b.x, S.z - b.z), leise = boss.laut() && boss.laubOrte.some((q) => Math.hypot(q.x - b.x, q.z - b.z) < q.r + 0.4) ? 0.5 : 1;
  if (m.los) { if (bis(S.w) < 0.9 || bis(w) < 0.5) { m.los = false; return hin(); } if (an < 0.9) { if (m.t % 18 === 0) o.tat(); return; } const q = kz(S.w - w); if (r < 4 && Math.abs(q) > 0.5) return o.zu(X + Math.sin(w + Math.sign(q) * 0.5) * 3.6, Z + Math.cos(w + Math.sign(q) * 0.5) * 3.6, leise); return o.zu(S.x, S.z, leise); }
  hin(); if (bis(S.w) > 2.8 && bis(w) > 0.9 && boss.zustand === 'suchen' || boss.zustand === 'horcht' && bis(S.w) > 0 && boss.zeit < 1.2) m.los = true;
};

// Frost-Yeti: aus den Bahnen der Schneebälle, über die Frostwelle springen, Glocke läuten (zu zweit der Hase), dann auf den Kopf springen
// (zu zweit die Ente, die schon oben wartet). Allein macht es der Hase.
TAKTIK.yeti = (o) => {
  const { b, boss, f, m, k, E } = o, z = boss.zustand, solo = k.aktive.length < 2; m.t = (m.t || 0) + 1; boss.d.radius = 99; if (solo) E.wechsel = false; if (b.vy < 0) E.jump = false;
  if (solo && f.art !== 'hase') { wechselZu(o, 'hase'); return; }
  for (const w of boss.fronten) { const t = (Math.hypot(b.x - w.x, b.z - w.z) - w.r) / w.tempo; if (t > 0 && t < 0.2 && b.grounded) { if (E.jump) E.jump = false; o.spring(); return; } if (t > 0 && t < 0.7 && b.grounded) return; }
  if (boss.nutzbar(f)) { if (m.t % 20 === 0) o.tat(); if (boss.nutzbar(f) === 'Läuten!') return; }
  if (z === 'taub') { if (solo || f.art === 'ente') { if (Math.hypot(b.x - boss.x, b.z - boss.z) > 7) return o.zu(boss.x + (b.x < 0 ? -0.5 : 0.5), boss.z + 5.4); return draufspringen(o, boss.x, boss.z + 1.7, 2.5); } return; }
  if (weiche(o, 1)) return;
  const zu = boss.bahnen.map((c) => c.warnt > 0 || boss.baelle.some((q) => q.x === c.x && q.z < b.z + 1.5)), gut = (x) => boss.bahnen.every((c, i) => !zu[i] || Math.abs(c.x - x) > 1.9 || boss.felsen.some((r) => Math.abs(r.x - c.x) < 0.7 && b.z > r.z + 1 && b.z < r.z + 6));
  if (zu.some(Boolean)) { if (!gut(b.x)) { let best = null; for (let x = -10.5; x <= 10.5; x += 0.3) if (gut(x) && (best === null || Math.abs(x - b.x) < Math.abs(best - b.x))) best = x; if (best !== null) o.zu(best, b.z); return; } if (!boss.frei()) return; }
  const g = boss.frei(); if (g && (solo || f.art === 'hase')) {
    if (!g.h) return o.zu(g.x, g.z + 0.9); const l = Math.hypot(g.x - b.x, g.z - b.z); if (b.grounded) { m.zwei = false; if (b.y > g.y - 0.5) return o.zu(g.x, g.z + 0.3); const zx = g.x - Math.sign(g.x) * 2.7, zz = g.z + 1.2; if (Math.hypot(zx - b.x, zz - b.z) > 0.5 && !m.nah) return o.zu(zx, zz); m.nah = true; if (!E.jump) { o.spring(); m.nah = false; } return; }
    if (b.vy < 1.2 && !m.zwei && f.doppelFrei) { if (E.jump) E.jump = false; else { o.spring(); m.zwei = true; } } if (b.y > g.y - 0.3 || l > 2.4) o.zu(g.x, g.z, l < 0.5 ? 0.3 : 1); return;
  }
  if (z === 'muede' && f.art === 'ente' && !solo) return o.zu(1.5, boss.z + 5.4);
  const hx = f.art === 'ente' ? 1.5 : -1.5; if (Math.abs(b.z + 3) > 2) o.zu(gut(hx) ? hx : b.x, -3);
};

// Frostomat 3000: Lücke in den Schneereihen suchen, auf den kochenden Deckel springen, Frostlinge stampfen, Ei in die Klappe (Hase: draufspringen).
// Beim Laser zieht der Hase oben den Hebel, die Ente wirft. Allein wechselt der Bot dafür.
TAKTIK.rotpelz = (o) => {
  const { b, boss, f, m, k, E } = o, z = boss.zustand, solo = k.aktive.length < 2, X = boss.x0, Z = boss.z0, R = boss.radius; m.t = (m.t || 0) + 1; boss.d.radius = R; if (solo) E.wechsel = false; if (b.vy < 0) E.jump = false;
  // Einschläge: nächster freier Punkt
  const marken = boss.schuesse.map((s) => [s.x + s.vx * (s.dauer - s.t), s.z + s.vz * (s.dauer - s.t), s.r]), frei = (x, y) => marken.every((q) => Math.hypot(q[0] - x, q[1] - y) > q[2] + 0.65);
  if (marken.length && !frei(b.x, b.z)) { let best = null, bd = 99; for (let r = 0.4; r < 7 && !best; r += 0.4) for (let i = 0; i < 16; i++) { const w = i / 16 * Math.PI * 2, x = b.x + Math.sin(w) * r, y = b.z + Math.cos(w) * r; if (Math.hypot(x, y) < R - 0.6 && Math.hypot(x - X, y - Z) > 4.8 && frei(x, y) && r < bd) { best = [x, y]; bd = r; } } if (best) { o.zu(b.x + (best[0] - b.x) * 3, b.z + (best[1] - b.z) * 3); return; } }
  if (z === 'laser' || z === 'letzter') {
    const { lw, lv, heiss } = boss.laserStand(); let duck = false; if (b.y < 1.6 && heiss > -0.1) for (const s of boss.strahlen) { const w = Math.atan2(b.x - X, b.z - Z), d = Math.atan2(Math.sin(w - lw - s.w), Math.cos(w - lw - s.w)) * Math.sign(lv || 1), t = d / Math.max(0.15, Math.abs(lv)); if (s.hoch) { if (t > -0.2 && t < 0.35) duck = true; } else if (t > 0 && t < 0.24 && b.grounded) { if (E.jump) E.jump = false; o.spring(); return; } }
    if (duck) { E.moveX = E.moveY = 0; o.ducke(); return; }
    const werfer = () => { const d = Math.hypot(b.x - X, b.z - 0.6); if (d > 0.8 && !boss.offen()) return o.zu(X, 0.6); if (boss.offen()) { if (m.t % 40 === 0) o.tat(); else if (m.t % 40 > 32) o.zu(X, Z + 3.3, 0.3); } };
    if (z === 'letzter') { if (solo && f.art !== 'ente') return void wechselZu(o, 'ente'); return f.art === 'ente' ? werfer() : undefined; }
    if (solo) { if (boss.offen()) { if (!wechselZu(o, 'ente')) return; } else if (f.art !== 'hase') { if (Math.hypot(b.x - X, b.z - 0.6) > 0.8) return werfer(); return void wechselZu(o, 'hase'); } }
    if (f.art === 'ente') return werfer(); const H = boss.H, hoch = boss.hebelHoch(), l = Math.hypot(H.x - b.x, H.z - b.z);
    if (b.grounded) { m.zwei = false; if (b.y > hoch - 0.4) { if (boss.nutzbar(f)) { if (m.t % 20 === 0) o.tat(); } else if (l > 0.6) o.zu(H.x, H.z); return; } const zx = H.x - 2.5, zz = H.z + 0.6; if (Math.hypot(zx - b.x, zz - b.z) > 0.5) return o.zu(zx, zz); if (!E.jump) o.spring(); return; }
    if (b.vy < 1.2 && !m.zwei && f.doppelFrei) { if (E.jump) E.jump = false; else { o.spring(); m.zwei = true; } } if (b.y > hoch - 0.3) o.zu(H.x, H.z, l < 0.5 ? 0.3 : 1); return;
  }
  if (z === 'heiss') { const q = boss.kocht(); if (solo || k.aktive.indexOf(f) === 0 || boss.zeit > 4) return draufspringen(o, q.x, q.z, 2.3); return; }
  if (z === 'offen') { if (f.kann.werfen || f.kann.wurf) { if (Math.hypot(b.x - X, b.z - 1) > 2) return o.zu(X, 1); if (m.t % 40 === 0) o.tat(); else if (m.t % 40 > 32) o.zu(X, Z + 3.3, 0.3); return; } return draufspringen(o, X, Z + 4.4, 1); }
  if (z === 'kapseln' || z === 'frostlinge') { if (!m.g || !m.g.an) { const l = boss.frostlinge.filter((q) => q.an && q !== boss.botZiel), n = l.length ? l : boss.frostlinge.filter((q) => q.an); m.g = n.sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0]; boss.botZiel = m.g; } const g = m.g; if (g) return draufspringen(o, g.x, g.z, 1); }
  if (Math.hypot(b.x, b.z - 3) > 5) o.zu(0, 3);
};

// Der Test-Bot: spielt das echte Spiel mit denselben Eingaben wie ein Mensch (Stick, Springen, Aktion, Ducken, Wechseln).
// Er läuft in der Seite (werkzeuge/pruefe.mjs lädt ihn) und rechnet die Logik so schnell wie möglich.
// Wege sucht er selbst: Er kennt nur, was die Kollision ihm sagt, und geht jeden Schritt mit der echten Bewegung.
// Schritte (Lösungen in werkzeuge/loesungen/): ["zu", x, z, y?] Weg suchen · ["lauf", x, z] geradeaus · ["auf", x, z, y] hinspringen ·
//   ["figur", "hase"] · ["aktion"] · ["druck", taste, sek] · ["halt", {eingabe}, sek] · ["stampf"] · ["warte", sek] · ["bis", signal, sek] · ["hole"] ·
//   ["wurf", x, z] · ["ei", nr] · ["huckepack"] (hebt die andere Figur) · ["abspringen", x, z, y] · ["mit", ding-id oder index, x, z, y] · ["js", "Ausdruck"]
const S = window.__spiel, DT = 1 / 60;
const leer = () => ({ moveX: 0, moveY: 0, jump: false, action: false, duck: false, wechsel: false, pause: false, camX: 0, jumpDruck: false, actionDruck: false, duckDruck: false, wechselDruck: false, pauseDruck: false });
// Wie weit (waagerecht) die Figur sicher springt, je nach Höhenunterschied: [bis Höhe, Weite]
const SPRUNG = {
  ente: [[-1.5, 7.5], [0.3, 6.5], [1.3, 5], [2.1, 3.8], [2.7, 2.8]],
  hase: [[-1.5, 7], [0.5, 6], [1.8, 5], [2.8, 4], [3.6, 3]],
  hund: [[-1.5, 6], [0.3, 5], [1.3, 4], [2.1, 3.2], [2.6, 2.4]],
  katze: [[-1.5, 6], [0.5, 5], [1.6, 4], [2.6, 3.2], [3.0, 2.6]],
};
const NASS = { ente: SPRUNG.ente, hase: [[-1.5, 8], [0.5, 7], [2, 6], [3.3, 5], [4.1, 4]], hund: [[-1.5, 7], [0.5, 6], [1.8, 5], [2.6, 3.6]], katze: [[-1.5, 7], [0.5, 6], [2, 5], [3, 4]] };
const sprungTab = (art) => (S.L.welt.unterwasser ? NASS : SPRUNG)[art];
let gerechnet = 0;
export const bot = { ein: [leer(), leer()], i: 0, log: [], spur: false, faktor: 1 };
const L = () => S.L, k = () => S.k;
const akt = () => S.aktive[bot.i], ich = () => akt().spieler, B = () => ich().body;
const atme = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });

// Ein Logikschritt mit der aktuellen Eingabe. Die Wege-Eingaben "Druck" gelten nur einen Schritt.
let vorher = null;
export function tick() {
  S.aktive.forEach((a, i) => { a.eingabe = bot.ein[i]; });
  if (S.blick) S.ohneBlick();
  S.logik(DT); gerechnet++;
  for (const e of bot.ein) e.jumpDruck = e.actionDruck = e.duckDruck = e.wechselDruck = false;
  if (vorher) vorher();
}
const e = () => bot.ein[bot.i];
function stick(dx, dz, st = 1) { const l = Math.hypot(dx, dz) || 1; e().moveX = dx / l * st; e().moveY = -dz / l * st; }
function still() { Object.assign(e(), leer()); }
async function lang() { if (gerechnet % 240 === 0) await atme(); }
const fehlt = (t) => { const b = B(); throw new Error(t + ' (' + ich().art + ' bei ' + [b.x, b.y, b.z].map((v) => v.toFixed(1)).join(', ') + ')'); };
const boden = (x, z, y) => k().boden(x, z, y);

// ---------- Bewegen ----------
// Geradeaus zu einem Punkt laufen. hart: genau hin. Gibt false zurück, wenn es nicht weitergeht.
export async function laufe(x, z, { nah = 0.3, sek = 12, sanft = true, tauch = false } = {}) {
  let steckt = 0, best = 1e9;
  for (let t = 0; t < sek; t += DT) {
    const b = B(), dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); if (d < nah) { still(); return true; }
    stick(dx, dz, sanft && d < 1.2 ? Math.max(0.3, d / 1.2) : 1);
    e().action = tauch; if (d < best - 0.02) { best = d; steckt = 0; } else if ((steckt += DT) > 1.2) { still(); return false; }
    tick(); await lang(); if (S.zustand() !== 'spiel') return true;
  }
  still(); return false;
}
// Springen und auf (x, z) landen. y: Höhe dort. Zweiter Druck am Scheitel, wenn nötig. Ente hält für Flattern.
export async function springe(x, z, y, { sek = 5, ziel = null, sofort = true, weit = false, nurOben = false, spaet = false } = {}) {
  const f = ich(); let phase = 0, warte = 0; const y0 = B().y; if (y === undefined) y = boden(x, z, y0 + 4);
  for (let t = 0; t < sek; t += DT) {
    if (ziel) { const p = ziel(); x = p[0]; y = p[1]; z = p[2]; }
    const b = B(), dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), E = e();
    // Sollgeschwindigkeit zum Ziel, passend gebremst
    const hoch = y > b.y + 0.45 && b.vy > 0.5 && y > y0 + 0.8 && d < 2.6; // erst über die Kante, dann hinüber
    const v = hoch ? 0 : Math.min(f.tempo, d * 5), sx = d > 0.01 ? dx / d * v : 0, sz = d > 0.01 ? dz / d * v : 0;
    let ix = sx / f.tempo, iz = sz / f.tempo; if (!b.grounded && d < 1.2) { ix += (sx - b.vx) * 0.12; iz += (sz - b.vz) * 0.12; }
    const st = Math.min(1, Math.hypot(ix, iz)); if (st > 0.16) stick(ix, iz, st); else { E.moveX = E.moveY = 0; }
    if (phase === 0) { if (weit) { E.duck = true; if (Math.hypot(b.vx, b.vz) < f.tempo * 0.5) { tick(); continue; } } if (sofort || (!b.grounded && !(spaet && b.vy > 1))) { E.jump = true; E.jumpDruck = true; phase = 1; warte = 0; } }
    else if (phase === 1) { // erster Sprung läuft
      E.duck = false; warte += DT;
      const reicht = b.y > y + 0.15 && d < 1.0;
      if (b.vy < 1 && !reicht && f.doppelFrei) { E.jump = false; tick(); E.jump = true; E.jumpDruck = true; phase = 2; }
      else if (b.vy < 1 && !f.doppelFrei && !f.weit) phase = 2;
    } else if (phase === 2) { E.jump = !(b.y > y && d < 0.25); if (f.art !== 'ente') E.jump = b.vy > 0; }
    tick(); await lang(); if (S.zustand() !== 'spiel') return true;
    if (nurOben && nurOben()) { still(); return true; }
    if ((b.grounded || f.schwimmt) && t > 0.12) { still(); for (let i = 0; i < 3; i++) tick(); const da = Math.hypot(x - B().x, z - B().z) < 1.3 && Math.abs(B().y - y) < 0.75; if (da) return true; if (b.grounded) return false; }
  }
  still(); return false;
}

// ---------- Wegesuche ----------
const R = 0.5, KEY = (ix, iz, y) => (ix + 600) * 1300 + (iz + 600) + Math.round(y * 2 + 200) * 1700000;
function heap() { const a = []; return { get n() { return a.length; }, push(o) { a.push(o); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (a[p].f <= a[i].f) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }, pop() { const o = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { const q = i * 2 + 1; let m = i; if (q < a.length && a[q].f < a[m].f) m = q; if (q + 1 < a.length && a[q + 1].f < a[m].f) m = q + 1; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return o; } }; }
function standHoehe(x, z, maxY) { // Höhe, auf der die Figur dort steht oder schwimmt, sonst null
  const w = L().welt, f = ich(); let h = boden(x, z, maxY); const wa = w.unterwasser ? null : w.wasserAn(x, z);
  if (wa && h < wa.y - 0.7) { if (!f.kann.schwimmen || maxY < wa.y - 1) return null; return wa.y - 0.3; }
  if (h === -Infinity || h < w.fallHoehe + 1) return null;
  return h;
}
const steil = (x, z, h) => { const g = L().welt.gelaende; return g && Math.abs(h - g.hoehe(x, z)) < 0.02 ? g.neigung(x, z).steil : 0; };
const frei = (x, y, z, r = 0.36) => !k().koerperBei(x, y + 0.32, z, r) && !k().koerperBei(x, y + 0.62, z, r) && !k().koerperBei(x, y + 0.92, z, r * 0.8);
const schlecht = new Map(); // Sprünge, die nicht geklappt haben
// Sucht einen Weg zu (x, z) auf Höhe y (weglassen: egal). hoch: so weit darf das Ziel über dem letzten Stand sein (Ei in der Luft)
export function weg(x, z, y, { hoch = 0, nah = 0.7, max = 90000, springen = true } = {}) {
  const f = ich(), b = B(), tab = sprungTab(f.art), maxHoch = tab[tab.length - 1][0], sx = Math.round(b.x / R), sz = Math.round(b.z / R);
  const offen = heap(), wert = new Map(); const h = (px, pz, py) => Math.hypot(px - x, pz - z) + (y === undefined ? 0 : Math.abs(py - y) * 0.6);
  const start = { ix: sx, iz: sz, x: b.x, z: b.z, y: b.y, g: 0, f: h(b.x, b.z, b.y), von: null, art: 'los' }; offen.push(start); wert.set(KEY(sx, sz, b.y), 0); let n = 0, best = start, bd = 1e9; const bisher = performance.now();
  while (offen.n && n < max) {
    const c = offen.pop(), kc = KEY(c.ix, c.iz, c.y); if (c.g > (wert.get(kc) ?? 1e9) + 1e-6) continue; n++; if ((n & 511) === 0 && performance.now() - bisher > 25000) break; // nach einem Sturz unerreichbar: lieber neu versuchen
    const d = Math.hypot(c.x - x, c.z - z), dy = y === undefined ? 0 : y - c.y; if (d + Math.abs(dy) < bd) { bd = d + Math.abs(dy); best = c; }
    if (d <= nah && dy <= Math.max(0.6, hoch) && dy > -0.9) { const p = []; for (let q = c; q; q = q.von) p.unshift(q); p.n = n; return p; }
    let kante = false; const nass = f.kann.schwimmen && !L().welt.unterwasser && !!L().welt.wasserAn(c.x, c.z) && c.y < L().welt.wasserAn(c.x, c.z).y - 0.2;
    for (let a = 0; a < 8; a++) {
      const ox = [1, 1, 0, -1, -1, -1, 0, 1][a], oz = [0, 1, 1, 1, 0, -1, -1, -1][a], ix = c.ix + ox, iz = c.iz + oz, nx = ix * R, nz = iz * R, hn = standHoehe(nx, nz, c.y + (nass ? 0.7 : 0.45));
      if (hn === null) { kante = true; continue; }
      if (hn > c.y + 0.31 && !nass && !(L().welt.gelaende && Math.abs(hn - L().welt.gelaende.hoehe(nx, nz)) < 0.02)) { kante = true; continue; }
      const st = L().welt.gelaende && Math.abs(hn - L().welt.gelaende.hoehe(nx, nz)) < 0.02 ? L().welt.gelaende.neigung(nx, nz).steil : 0;
      if (st > 1.1 && hn > c.y - 0.1) { kante = true; continue; }
      if (!frei(nx, hn, nz) || (ox && oz && !frei(c.x + ox * R / 2, Math.max(hn, c.y), c.z + oz * R / 2))) { kante = true; continue; }
      if (hn < c.y - 0.6) kante = true;
      const g = c.g + Math.hypot(ox, oz) * R * (hn < c.y - 0.6 ? 1.6 : 1) + (hn < c.y - 0.6 ? 0.6 : 0), key = KEY(ix, iz, hn);
      if (g < (wert.get(key) ?? 1e9)) { wert.set(key, g); offen.push({ ix, iz, x: nx, z: nz, y: hn, g, f: g + h(nx, nz, hn), von: c, art: hn < c.y - 0.6 ? 'fallen' : 'gehen' }); }
    }
    if (!springen || !kante || f.traegtDing && f.traegtDing.schwer) continue;
    for (let a = 0; a < 16; a++) {
      const w = a / 16 * Math.PI * 2, dx = Math.sin(w), dz = Math.cos(w);
      for (let l = 1; l <= tab[0][1]; l += 0.5) {
        const ix = Math.round((c.x + dx * l) / R), iz = Math.round((c.z + dz * l) / R), nx = ix * R, nz = iz * R; let hn = standHoehe(nx, nz, c.y + maxHoch); if (hn === null) continue;
        const up = hn - c.y, zeile = tab.find((q) => up <= q[0]); if (!zeile || l > zeile[1] || up < -14) continue;
        if (!frei(nx, hn, nz) || steil(nx, nz, hn) > 0.9) continue; // Rand: ringsum fast gleich hoch
        let rand = 0; for (const [qx, qz] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) { const q = standHoehe(nx + qx, nz + qz, hn + 0.4); if (q === null || q < hn - 0.35) rand++; } if (rand > 1) continue;
        const key = KEY(ix, iz, hn), sk = kc + '>' + key, g = c.g + l + 2.5 + Math.max(0, up) + (schlecht.get(sk) || 0) * 12; if (g >= (wert.get(key) ?? 1e9)) continue;
        const oben = Math.max(c.y, hn) + (up > 0.3 ? 0.5 : 0.9); let zu = false; for (let yy = c.y + 1; yy < oben + 0.9; yy += 0.2) if (k().koerperBei(c.x, yy, c.z, 0.3)) { zu = true; break; } if (zu) continue; for (let q = 1; q < l * 2; q++) { const t = q / (l * 2), yy = Math.max(oben, c.y + (hn - c.y) * t + 0.6); if (k().koerperBei(c.x + (nx - c.x) * t, yy, c.z + (nz - c.z) * t, 0.36)) { zu = true; break; } } if (zu || k().koerperBei(c.x, oben + 0.7, c.z, 0.3)) continue;
        wert.set(key, g); offen.push({ ix, iz, x: nx, z: nz, y: hn, g, f: g + h(nx, nz, hn), von: c, art: 'sprung', sk });
      }
    }
  }
  bot.naechster = best; return null;
}
// Weg suchen und gehen. Klappt ein Stück nicht, wird neu gesucht.
export async function geh(x, z, y, opt = {}) {
  for (let versuch = 0; versuch < (opt.versuche || 14); versuch++) {
    const p = weg(x, z, y, opt); if (!p) { if (versuch < 3) { for (let i = 0; i < 40; i++) tick(); continue; } fehlt('Kein Weg zu ' + [x, y === undefined ? '?' : y.toFixed(1), z].join(', ') + ', am nächsten ' + [bot.naechster.x, bot.naechster.y.toFixed(1), bot.naechster.z].join(', ')); }
    let gut = true;
    for (let i = 1; i < p.length && gut; i++) {
      const q = p[i];
      if (q.art === 'sprung') { await laufe(p[i - 1].x, p[i - 1].z, { nah: 0.18, sek: 2 }); const t0 = B().y; gut = await springe(q.x, q.z, q.y); if (!gut && Math.abs(B().y - q.y) < 0.6 && Math.hypot(B().x - q.x, B().z - q.z) < 2) gut = true; if (!gut) { schlecht.set(q.sk, (schlecht.get(q.sk) || 0) + 1); bot.log.push('Sprung ' + [p[i - 1].x, p[i - 1].y.toFixed(1), p[i - 1].z] + ' > ' + [q.x, q.y.toFixed(1), q.z] + ' landet ' + [B().x.toFixed(1), B().y.toFixed(1), B().z.toFixed(1)]); } void t0; }
      else { // gerade Stücke zusammenfassen
        let j = i; while (j + 1 < p.length && p[j + 1].art === 'gehen' && j - i < 7 && gerade(p[i - 1], p[j + 1])) j++; const z1 = p[j];
        gut = await laufe(z1.x, z1.z, { nah: j === p.length - 1 ? 0.25 : 0.42, sek: 4, sanft: j === p.length - 1 || (p[j + 1] && p[j + 1].art === 'sprung') }); if (Math.abs(B().y - z1.y) > 1.2 && !ich().schwimmt) { for (let w = 0; w < 60 && !B().grounded; w++) tick(); if (Math.abs(B().y - z1.y) > 1.2) gut = false; } if (!gut && ich().schwimmt && z1.y > B().y + 0.3) gut = await springe(z1.x, z1.z, z1.y); /* aus dem Becken springen */ if (!gut) bot.log.push('Gehen ' + [p[i - 1].x, p[i - 1].y.toFixed(1), p[i - 1].z] + ' > ' + [z1.x, z1.y.toFixed(1), z1.z] + ' endet ' + [B().x.toFixed(1), B().y.toFixed(1), B().z.toFixed(1)]); i = j;
      }
      if (S.zustand() !== 'spiel') return true;
      if (opt.fertig && opt.fertig()) { still(); return true; }
    }
    if (gut) { still(); return true; }
    for (let i = 0; i < 30; i++) tick(); await atme();
  }
  fehlt('Unterwegs gescheitert zu ' + [x, y, z].join(', '));
}
function gerade(a, b) { // freie Sicht am Boden zwischen zwei Wegpunkten?
  const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / 0.25); let y = a.y; for (let i = 1; i <= n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; const h = standHoehe(x, z, y + 0.45); if (h === null || Math.abs(h - y) > 0.4 || !frei(x, h, z) || steil(x, z, h) > 1.0) return false; y = h; } return true;
}

// ---------- Schritte ----------
async function figur(art) {
  const i = S.aktive.findIndex((a) => a.spieler.art === art); if (i >= 0) { still(); bot.i = i; return; }
  if (S.aktive.length > 1) fehlt('Figur nicht dabei: ' + art);
  for (let v = 0; v < 8 && ich().art !== art; v++) { still(); e().wechsel = true; e().wechselDruck = true; tick(); tick(); e().wechsel = false; tick(); tick(); for (let i2 = 0; i2 < 10; i2++) tick(); if (ich().art !== art) for (let j = 0; j < 30; j++) tick(); }
  if (ich().art !== art) fehlt('Wechsel klappt nicht zu ' + art);
}
async function hole() { // die andere Figur herholen (allein: Wechseln halten; zu zweit: der andere hält)
  still(); const zu = S.aktive.length > 1 ? 1 - bot.i : bot.i; const E = bot.ein[zu]; for (let i = 0; i < 30 && !B().grounded; i++) tick(); E.wechsel = true; E.wechselDruck = true; for (let i = 0; i < 64; i++) tick(); E.wechsel = false; for (let i = 0; i < 25; i++) tick();
}
async function aktion() { still(); e().action = true; e().actionDruck = true; tick(); tick(); e().action = false; for (let i = 0; i < 8; i++) tick(); }
async function dreh(x, z) { const b = B(); stick(x - b.x, z - b.z, 0.35); for (let i = 0; i < 6; i++) tick(); still(); for (let i = 0; i < 10; i++) tick(); }
// Bosskampf: je Boss eine Taktik (werkzeuge/bosse.js), die für jede Figur je Schritt die Eingabe setzt
async function boss(sek) {
  const { TAKTIK } = await import('./bosse.js'), B0 = k().boss, T = TAKTIK[B0.d.art], n0 = k().ohnmachten || 0; if (!T) fehlt('Keine Taktik für ' + B0.d.art);
  const merk = [{}, {}];
  for (let t = 0; t < sek; t += DT) {
    const B1 = k().boss; if (B1.hp <= 0) { still(); for (let i = 0; i < 260; i++) { tick(); await lang(); } return; }
    for (let i = 0; i < S.aktive.length; i++) { bot.i = i; const E = e(); E.moveX = E.moveY = 0; E.duck = false; E.action = false; T({ f: ich(), b: B(), E, boss: B1, k: k(), m: merk[i], t, zu: (x, z, v = 1) => { const dx = x - B().x, dz = z - B().z; if (Math.hypot(dx, dz) > 0.15) stick(dx, dz, Math.min(v, Math.hypot(dx, dz) * 1.5)); }, spring: () => { E.jump = true; E.jumpDruck = true; }, tat: () => { E.action = true; E.actionDruck = true; }, ducke: () => { E.duck = true; E.duckDruck = true; } }); }
    bot.i = 0; tick(); await lang();
  }
  fehlt('Boss steht noch: ' + k().boss.hp + ' Treffer übrig, Zustand ' + k().boss.zustand + (n0 ? '' : ''));
}
// Alle Gegner im Umkreis r von (x, z) besiegen: Hase wirbelt, Ente wirft, bis keiner mehr da ist (oder das Signal kommt)
async function kampf(x, z, r, signal) {
  const da = () => k().gegner.liste.filter((g) => g.an && !g.harmlos && Math.hypot(g.x - x, g.z - z) < r);
  for (let t = 0; t < 90; t += DT) {
    if (signal && k().wenn(signal)) return still(); const l = da(); if (!l.length) return still();
    const b = B(); l.sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z)); const g = l[0], d = Math.hypot(g.x - b.x, g.z - b.z), weit = ich().kann.wurf ? 7 : 1.7;
    if (d > weit) { stick(g.x - b.x, g.z - b.z, 1); if (B().wand && B().grounded) { e().jump = true; e().jumpDruck = true; } else if (B().vy < 0) e().jump = false; tick(); await lang(); } else { await dreh(g.x, g.z); await aktion(); for (let i = 0; i < 24; i++) tick(); t += 0.7; await lang(); }
  }
  fehlt('Kampf dauert zu lange');
}
async function huckepack() {
  const f = ich(), o = k().figuren.find((g) => g !== f); if (o.getragenVon === f) return; for (let v = 0; v < 5 && !f.traegt; v++) { if (Math.hypot(o.body.x - f.body.x, o.body.z - f.body.z) > 1.2 || Math.abs(o.body.y - f.body.y) > 0.5) await hole(); await dreh(o.body.x, o.body.z); await aktion(); for (let i = 0; i < 20; i++) tick(); }
  if (!f.traegt) fehlt('Huckepack klappt nicht');
}
// Der Träger springt, am Scheitel springt der Getragene ab und landet auf (x, z, y)
async function abspringen(x, z, y) {
  if (y === undefined) y = boden(x, z, 90); const t = ich(), g = t.traegt; if (!g) fehlt('Niemand auf dem Kopf'); const ti = bot.i; still(); const b = t.body;
  e().jump = true; e().jumpDruck = true; tick(); let zwei = false;
  for (let i = 0; i < 120; i++) { stick(x - b.x, z - b.z, 0.5); if (Math.hypot(x - b.x, z - b.z) < 1.8) { e().moveX = e().moveY = 0; } if (b.vy < 1 && !zwei && t.doppelFrei) { e().jump = false; tick(); e().jump = true; e().jumpDruck = true; zwei = true; } else if (b.vy < 1.2 && (zwei || !t.doppelFrei) && i > 8) break; tick(); }
  if (S.aktive.length > 1) { bot.i = 1 - ti; } else { still(); e().wechsel = true; e().wechselDruck = true; tick(); e().wechsel = false; tick(); }
  bot.ein[ti].jump = S.aktive.length > 1 ? false : bot.ein[ti].jump;
  if (ich() !== g) fehlt('Wechsel in der Luft klappt nicht');
  const gut = await springe(x, z, y, { sofort: !!g.getragenVon }); if (!gut) fehlt('Absprung nach ' + [x, y, z].join(', ') + ' daneben');
}
const ding = (d) => typeof d === 'string' ? k().ding(d) : k().dinge.filter((o) => o.d && o.d.typ === d.typ)[d.nr || 0];
export async function schritt(s) {
  const [was, a, b, c, d] = s;
  if (was === 'zu') await geh(a, b, c, d || {});
  else if (was === 'lauf') { if (!(await laufe(a, b, c || {}))) if (!(c && c.egal)) fehlt('Lauf zu ' + a + ', ' + b + ' bleibt stecken'); }
  else if (was === 'auf') { for (let i = 0; i < 3; i++) if (await springe(a, b, c, d || {})) return; fehlt('Sprung auf ' + [a, c, b].join(', ')); }
  else if (was === 'figur') await figur(a);
  else if (was === 'hole') await hole();
  else if (was === 'aktion') await aktion();
  else if (was === 'dreh') await dreh(a, b);
  else if (was === 'wurf') { await dreh(a, b); await aktion(); for (let i = 0; i < 75; i++) tick(); }
  else if (was === 'warte') { still(); for (let t = 0; t < a; t += DT) { tick(); await lang(); } }
  else if (was === 'bis') { still(); for (let t = 0; !k().wenn(a); t += DT) { if (t > (b || 10)) fehlt('Signal kommt nicht: ' + a); tick(); await lang(); } }
  else if (was === 'bisJs') { still(); const fn = new Function('S', 'k', 'b', 'return ' + a); for (let t = 0; !fn(S, k(), B()); t += DT) { if (t > (b || 10)) fehlt('Bedingung kommt nicht: ' + a); tick(); await lang(); } }
  else if (was === 'halt') { still(); Object.assign(e(), a); if (a.jump) e().jumpDruck = true; if (a.action) e().actionDruck = true; if (a.duck) e().duckDruck = true; for (let t = 0; t < b; t += DT) { tick(); await lang(); } still(); }
  else if (was === 'stampf') { still(); e().jump = true; e().jumpDruck = true; for (let i = 0; i < 16; i++) { if (a !== undefined) stick(a - B().x, b - B().z, Math.min(1, Math.hypot(a - B().x, b - B().z))); tick(); } e().jump = false; e().duck = true; e().duckDruck = true; e().moveX = e().moveY = 0; for (let i = 0; i < 90; i++) { tick(); if (B().grounded && i > 6) break; } still(); for (let i = 0; i < 25; i++) tick(); }
  else if (was === 'triff') { for (let v = 0; v < 6 && !k().wenn(c); v++) { await dreh(a, b); await aktion(); for (let i = 0; i < 75; i++) tick(); } if (!k().wenn(c)) fehlt('Nicht getroffen: ' + c); }
  else if (was === 'draufspringen') { // auf alle Gegner mit diesem Signal springen
    for (let v = 0; v < 40 && !k().wenn(a); v++) { const l = k().gegner.liste.filter((g) => g.d.setzt === a && g.an && !g.gezaehlt); if (!l.length) break; const q = B(); l.sort((p, r) => Math.hypot(p.x - q.x, p.z - q.z) - Math.hypot(r.x - q.x, r.z - q.z)); const g = l[0]; if (Math.hypot(g.x - q.x, g.z - q.z) > 3) await geh(g.x, g.z, undefined, { nah: 2.4 }).catch(() => {}); await springe(0, 0, 0, { ziel: () => [g.x, g.y + 0.7, g.z], sek: 1.6 }); for (let i = 0; i < 30; i++) tick(); }
    if (!k().wenn(a)) fehlt('Nicht alle getroffen: ' + a);
  }
  else if (was === 'feder') { // auf die Feder (a, b) springen und in der Luft zu c = [x, z, y] steuern
    let gut = false; for (let v = 0; v < 4 && !gut; v++) { await springe(a, b, undefined, { sek: 2, nurOben: () => B().vy > 14 && Math.hypot(B().x - a, B().z - b) < 1.6 }); gut = await springe(c[0], c[1], c[2], { sofort: false, spaet: true }); if (!gut) for (let i = 0; i < 40; i++) tick(); } if (!gut) fehlt('Feder wirft nicht ans Ziel'); }
  else if (was === 'laser') { // geradeaus zu (a, b), über drehende Laser hüpfen
    for (let t = 0; Math.hypot(a - B().x, b - B().z) > 0.6; t += DT) { if (c && B().grounded && Math.abs((B().x - c[0]) * (b - c[1]) - (B().z - c[1]) * (a - c[0])) / Math.hypot(a - c[0], b - c[1]) > 1.4) { still(); await geh(c[0], c[1]); } if (t > 90) fehlt('Laser: kein Durchkommen'); const kommt = k().dinge.some((q) => q.laserArme && q.kommt(B())), E = e(); stick(a - B().x, b - B().z, 1); if (kommt && B().grounded) { E.jump = !E.jump; E.jumpDruck = E.jump; } else if (B().grounded || B().vy < 0) E.jump = false; tick(); await lang(); } still();
  }
  else if (was === 'boss') await boss(a || 240);
  else if (was === 'kampf') await kampf(a, b, c, d);
  else if (was === 'huckepack') await huckepack();
  else if (was === 'abspringen') await abspringen(a, b, c);
  else if (was === 'mit') { const d = c; // auf eine Plattform warten, aufspringen und mitfahren, bis sie am Ziel [x, z, y] ist
    const o = ding(a), P = () => o.ort || [o.x, o.y, o.z]; for (let t = 0; Math.hypot(P()[0] - B().x, P()[2] - B().z) > (d && d.ab || 4) || P()[1] - B().y > (d && d.hoch || 1.4); t += DT) { if (t > 30) fehlt('Plattform kommt nicht'); tick(); await lang(); }
    const los = [B().x, B().z, B().y], fern = () => Math.hypot(P()[0] - B().x, P()[2] - B().z) > (d && d.ab || 4) || P()[1] - B().y > (d && d.hoch || 1.4) || (o.solid && Math.abs(o.solid.dy) > 0.02);
    let gut = false; for (let i = 0; i < 6 && !gut; i++) { if (i) { for (let j = 0; j < 30; j++) tick(); if (B().grounded && Math.hypot(B().x - los[0], B().z - los[1]) > 1 && Math.abs(B().y - los[2]) < 1) await geh(los[0], los[1], los[2]).catch(() => {}); for (let t = 0; fern() && t < 12; t += DT) { tick(); await lang(); } } gut = await springe(0, 0, 0, { ziel: P }); } if (!gut) fehlt('Nicht auf die Plattform gekommen');
    for (let t = 0; Math.hypot(P()[0] - b[0], P()[1] - (b[2] === undefined ? P()[1] : b[2]), P()[2] - b[1]) > (d && d.nah || 0.5); t += DT) { if (t > 40) fehlt('Plattform fährt nicht ans Ziel'); const p = P(), dx = p[0] - B().x, dz = p[2] - B().z; if (Math.hypot(dx, dz) > 3 && (d && d.mal || 0) < 4) { still(); return schritt(['mit', a, b, { ...d, mal: (d && d.mal || 0) + 1 }]); } if (Math.hypot(dx, dz) > 0.3) stick(dx, dz, 0.4); else still(); tick(); await lang(); } still();
  }
  else if (was === 'kette') { // Schritte a als Ganzes, nach einem Sturz von vorn ab (b, c), höchstens fünfmal
    for (let v = 0; ; v++) { try { for (const s of a) await schritt(s); break; } catch (f) { if (v > 3) throw f; still(); for (let i = 0; i < 90; i++) tick(); await geh(b, c); } }
  }
  else if (was === 'ruhe') await ruhe();
  else if (was === 'kaefig') { // zum Käfig dieses Freundes gehen und ihn öffnen
    const d = k().dinge.find((q) => q.d && q.d.typ === 'kaefig' && q.d.freund === a); if (!d) fehlt('Kein Käfig ' + a); if (S.speicher.hat('freunde', a)) { await ruhe(); return; } const orte = Array.from({ length: 12 }, (_, i) => [d.x + Math.sin(i / 6 * Math.PI) * (i % 3 ? 1.75 : 1.4), d.z + Math.cos(i / 6 * Math.PI) * (i % 3 ? 1.75 : 1.4)]).filter(([x, z]) => Math.abs(k().boden(x, z, d.y === undefined ? 50 : d.y) - k().boden(d.x + 0.01, d.z, 50)) < 2.4).sort((p, q) => Math.hypot(p[0] - B().x, p[1] - B().z) - Math.hypot(q[0] - B().x, q[1] - B().z)); let da = false; for (const [x, z] of orte.slice(0, 5)) { da = await geh(x, z, k().boden(x, z, d.y === undefined ? 50 : d.y + 1), { nah: 0.5, hoch: 2.9 }).then(() => true, () => false); if (!da) continue; await dreh(d.x, d.z); await aktion(); if (d.offen || S.speicher.hat('freunde', a)) break; } for (let i = 0; i < 60; i++) tick(); await ruhe(); if (!S.speicher.hat('freunde', a)) fehlt('Käfig bleibt zu: ' + a);
  }
  else if (was === 'tor') { // durch die Tür ins Level a gehen, zu zweit gehen beide
    const p = k().dinge.find((q) => q.portal && q.d.ziel === a && (!b || q.d.id === b)); if (!p) fehlt('Keine Tür nach ' + a); if (!p.offen) { for (let i = 0; i < 60; i++) tick(); if (!p.offen) fehlt('Tür nach ' + a + ' ist zu'); }
    const weg0 = () => !S.L || S.L.name !== k0 || S.zustand() !== 'spiel', k0 = S.L.name;
    for (let v = 0; v < 4 && !weg0(); v++) for (let i = S.aktive.length - 1; i >= 0 && !weg0(); i--) { bot.i = i; try { await geh(p.x, p.z, p.d.y === undefined || Math.abs(k().boden(p.x, p.z, p.d.y + 1) - p.d.y) > 0.6 ? undefined : p.d.y + 0.3, { nah: 0.8, fertig: weg0 }); if (!weg0()) await laufe(p.x, p.z, { nah: 0.2, sek: 2 }); if (!weg0() && p.d.bild) await laufe(p.d.bild.x, p.d.bild.z, { nah: 0.2, sek: 0.6 }); } catch (f) { if (!weg0() && Math.hypot(p.x - B().x, p.z - B().z) < 5) await springe(p.x, p.z, p.d.y, {}).catch(() => {}); if (!weg0() && v > 2) throw f; } if (!weg0()) for (let j = 0; j < 40 && !weg0(); j++) tick(); }
    bot.i = 0; if (!weg0()) fehlt('Tür nach ' + a + ' nimmt mich nicht mit'); await ruhe(); if (!S.L || S.L.name !== a) fehlt('Falsches Level: ' + (S.L && S.L.name));
  }
  else if (was === 'greif') { // Liane anspringen und schwingen, dann nach (x, z, y) abspringen
    const o = ding(a); const g = ich(); let ok = false; for (let v = 0; v < 4 && !ok; v++) { await springe(o.x, o.z, o.d.h - Math.min(3, o.d.l - 1.2) - 0.9 + 0.3, { sek: 1.6, nurOben: () => g.modus === 'griff' }); ok = g.modus === 'griff'; if (!ok) for (let i = 0; i < 40; i++) tick(); } if (!ok) fehlt('Liane nicht erwischt');
    const [zx, zz, zy] = b, ux = zx - o.x, uz = zz - o.z, ul = Math.hypot(ux, uz); let weg0 = 0; for (let t = 0; t < 14; t += DT) { const v = (B().vx * ux + B().vz * uz) / ul, q = ((B().x - o.x) * ux + (B().z - o.z) * uz) / ul; stick(ux * (v >= -0.05 ? 1 : -1), uz * (v >= -0.05 ? 1 : -1), 1); weg0 = Math.max(weg0, q); if (q > (d && d.weit || 1.6) && v > 2.2) break; tick(); await lang(); }
    e().jump = true; e().jumpDruck = true; tick(); const gut = await springe(zx, zz, zy, { sofort: false }); if (!gut) fehlt('Von der Liane daneben'); void weg0;
  }
  else if (was === 'kletter') { still(); const h = c === undefined ? 99 : c; for (let t = 0; t < 14; t += DT) { const f = ich(); if (f.modus === 'klettern') { e().moveX = 0; e().moveY = 1; } else if (t > 0.6 && B().grounded && B().y > h - 0.4) break; else { stick(a - B().x, b - B().z, 1); if (B().grounded && t < 1 && Math.floor(t * 60) % 20 === 10) { e().jump = true; e().jumpDruck = true; } else e().jump = !B().grounded && t < 0.6; } tick(); await lang(); } still(); if (B().y < h - 0.6) fehlt('Klettern nicht oben'); }
  else if (was === 'tauch') { await geh(a, b, undefined, { nah: 0.6 }); for (let t = 0; t < 6 && !(d && k().ist(d)); t += DT) { e().action = true; const dx = a - B().x, dz = b - B().z; if (Math.hypot(dx, dz) > 0.25) stick(dx, dz, 0.5); else { e().moveX = e().moveY = 0; } tick(); await lang(); if (c !== undefined && B().y < c) break; } still(); }
  else if (was === 'schwimm') await schwimm(a, b, c, d || {});
  else if (was === 'ei') await holeEi(a, b || {});
  else if (was === 'js') { const r = new Function('S', 'k', 'bot', a)(S, k(), bot); if (r && r.then) await r; }
  else throw new Error('Unbekannter Schritt: ' + was);
}
// Unterwasser: frei zu einem Punkt (x, y, z) schwimmen (Ente, Tilda)
export async function schwimm(x, z, y, { nah = 0.7, sek = 30, fertig = null } = {}) {
  let steckt = 0, best = 1e9;
  for (let t = 0; t < sek; t += DT) { const b = B(), dx = x - b.x, dz = z - b.z, dy = y - b.y, d = Math.hypot(dx, dz); if ((d < nah && Math.abs(dy) < 0.8) || (fertig && fertig())) { still(); return true; } const E = e(); if (d > 0.2) stick(dx, dz, Math.min(1, d / 1.2 + 0.2)); else { E.moveX = E.moveY = 0; } E.jump = dy > -0.2; if (dy > 0.1 && b.vy < 1.2) E.jumpDruck = true; E.duck = dy < -1.2; const m = d + Math.abs(dy); if (m < best - 0.05) { best = m; steckt = 0; } else if ((steckt += DT) > 5) break; tick(); await lang(); }
  still(); fehlt('Schwimmen zu ' + [x, y, z].join(', ') + ' klappt nicht');
}
async function holeEi(nr, opt) {
  const g = k().eier.gold.find((o) => o.nr === nr); if (!g) fehlt('Ei ' + nr + ' gibt es nicht'); const da = () => g.weg;
  for (let t = 0; !g.da && t < 4; t += DT) tick(); if (!g.da) fehlt('Ei ' + nr + ' ist noch nicht erschienen'); if (da()) return;
  if (opt.tauch) await laufe(g.x, g.z, { nah: 0.1, sek: 6, tauch: true });
  else if (L().welt.unterwasser && ich().kann.schwimmen) { await schwimm(g.x, g.z, g.y - 0.2, { fertig: da }); }
  else { const tab = sprungTab(ich().art); await geh(g.x, g.z, g.y - 0.35, { hoch: opt.hoch === undefined ? tab[tab.length - 1][0] + 0.6 : opt.hoch, nah: 0.7, fertig: da }); }
  if (!da()) await laufe(g.x, g.z, { nah: 0.15, sek: 2 }); if (!da()) for (let i = 0; i < 3 && !da(); i++) await springe(g.x, g.z, g.y, { nurOben: da, sek: 2.5 }); for (let i = 0; i < 140; i++) tick(); if (!da()) fehlt('Ei ' + nr + ' nicht erreicht');
}
// Ein Level von vorn, dann die Schritte. Gibt { ok, fehler, sek } zurück.
// Warten, bis das Level steht und keine Szene mehr läuft
async function ruhe() {
  for (let t = 0; t < 4000; t++) { if (S.zustand() === 'abspann') return; if (S.zustand() !== 'spiel' || !S.L || !S.k) { await new Promise((r) => setTimeout(r, 5)); continue; } if (S.k.szene) { S.rendere(1, DT); tick(); await lang(); continue; } for (let i = 0; i < 20; i++) tick(); if (S.zustand() === 'spiel' && !S.k.szene) return; }
  throw new Error('Szene oder Laden endet nicht: ' + S.zustand());
}
export async function spiele(schritte, { wer = 'solo', level, frisch = true, start = 'ente', szenen = false } = {}) {
  S.app.schnell = true; S.app.ohneSzenen = !szenen; S.app.yawFest = 0; S.halte(true); const n0 = gerechnet;
  try {
    if (frisch) { await S.starte(wer === 'duo' ? '2' : start, level); }
    bot.log = []; bot.i = 0; bot.ein = [leer(), leer()]; schlecht.clear(); if (szenen) await ruhe(); for (let i = 0; i < 90; i++) tick();
    for (let i = 0; i < schritte.length; i++) { bot.nrS = i; if (bot.spur) bot.log.push(JSON.stringify(schritte[i])); await schritt(schritte[i]); await atme(); }
    still(); return { ok: true, sek: (gerechnet - n0) / 60 };
  } catch (f) { still(); return { ok: false, fehler: 'Schritt ' + (bot.nrS + 1) + ' ' + JSON.stringify(schritte[bot.nrS] || '') + ': ' + f.message, sek: (gerechnet - n0) / 60, stapel: f.stack, log: bot.log.slice(-8) }; }
}
window.__bot = Object.assign(bot, { spiele, schritt, weg, geh, laufe, springe, tick });

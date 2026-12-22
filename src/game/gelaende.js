// Gelände eines Levels: ein Raster aus Höhenwerten, geformt aus wenigen Angaben in der Level-Datei
// ("gelaende", siehe docs/datenformat.md). Dieselben Höhen benutzen Bild und Kollision, darum stimmt
// immer genau überein, was man sieht und worauf man läuft.
import * as THREE from 'three';

export const glattStufe = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Immer dieselbe Zufallsfolge, damit eine Welt bei jedem Start gleich aussieht
export function zufall(saat) {
  let a = saat >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Weiches Rauschen zwischen -1 und 1
function streu(i, j) { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
export function rauschen(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const o = streu(i, j) * (1 - a) + streu(i + 1, j) * a, w = streu(i, j + 1) * (1 - a) + streu(i + 1, j + 1) * a;
  return (o * (1 - b) + w * b) * 2 - 1;
}

export function abstandLinie(px, pz, punkte, erg) {
  let best = Infinity, lauf = 0;
  for (let i = 0; i < punkte.length - 1; i++) {
    const ax = punkte[i][0], az = punkte[i][1], dx = punkte[i + 1][0] - ax, dz = punkte[i + 1][1] - az;
    const l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
    const d = Math.hypot(px - ax - dx * t, pz - az - dz * t);
    if (d < best) { best = d; if (erg) { erg.i = i; erg.t = t; erg.lauf = lauf + t * Math.sqrt(l2); } }
    lauf += Math.sqrt(l2);
  }
  return best;
}

// Wie weit ein Punkt im Rechteck (b x t, runde Ecken r) liegt: negativ innen, positiv außen
function abstandKasten(px, pz, b, t, r) {
  const qx = Math.abs(px) - b / 2 + r, qz = Math.abs(pz) - t / 2 + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
}

// Eine Form auf die Höhe h am Punkt (x, z) anwenden
function wende(f, h, x, z) {
  switch (f.typ) {
    case 'huegel': { // weiche Kuppe
      const d = f.rz ? Math.hypot((x - f.x) / f.r, (z - f.z) / f.rz) * f.r : Math.hypot(x - f.x, z - f.z);
      return h + f.h * glattStufe(f.r, f.r * (f.kern || 0), d);
    }
    case 'plateau': { // ebene Fläche auf fester Höhe, mit steiler Kante nach außen
      const k = f.kante || 1.2;
      let dx = x - f.x, dz = z - f.z;
      if (f.dreh) { const w = f.dreh * Math.PI / 180, c = Math.cos(w), s = Math.sin(w), a = dx * c - dz * s; dz = dx * s + dz * c; dx = a; }
      let d = f.r ? (f.rz ? (Math.hypot(dx / f.r, dz / f.rz) - 1) * Math.min(f.r, f.rz) : Math.hypot(dx, dz) - f.r) : abstandKasten(dx, dz, f.b, f.t, f.ecke === undefined ? 1.5 : f.ecke);
      if (f.wellig) d += rauschen(x * 0.35 + 7, z * 0.35) * f.wellig;
      return h + (f.h - h) * glattStufe(k, 0, d);
    }
    case 'rampe': { // Band von einem Punkt zum anderen, Höhe steigt gleichmäßig: von [x, h, z] nach [x, h, z]
      const [ax, ah, az] = f.von, [bx, bh, bz] = f.nach, dx = bx - ax, dz = bz - az;
      const t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz);
      if (t < -0.02 || t > 1.02) return h;
      const quer = Math.abs((x - ax) * dz - (z - az) * dx) / Math.hypot(dx, dz);
      return h + (ah + (bh - ah) * Math.max(0, Math.min(1, t)) - h) * glattStufe(f.breite / 2 + 0.9, f.breite / 2, quer);
    }
    case 'graben': { // Bach, Schlucht, Hohlweg
      const d = abstandLinie(x, z, f.punkte);
      return h - f.tiefe * glattStufe(f.breite / 2 + (f.kante || 1), f.breite / 2, d);
    }
    case 'see': {
      const d = Math.hypot((x - f.x) / f.rx, (z - f.z) / (f.rz || f.rx)) + rauschen(x * 0.2, z * 0.2) * (f.wellig || 0);
      return h - f.tiefe * glattStufe(1, f.kern || 0.75, d);
    }
    case 'wellen': return h + rauschen(x / f.laenge + 3, z / f.laenge) * f.h;
    case 'rand': { // Berge am Rand der Welt: ab "ab" Metern von der Mitte steigt das Land an
      const d = f.rund ? Math.hypot(x, z) : Math.max(Math.abs(x) - (f.dx || 0), Math.abs(z) - (f.dz || 0));
      return h + glattStufe(f.ab, f.ab + (f.weite || 14), d) * (f.h + rauschen(x * 0.09, z * 0.09) * (f.zack === undefined ? f.h * 0.35 : f.zack));
    }
    default: return h;
  }
}

// cfg: { breite, tiefe, x, z (Mitte), raster, basis, formen, farben }. thema: Farben (game/themen.js)
export function baueGelaende(cfg, thema) {
  const raster = cfg.raster || 1;
  const nx = Math.round(cfg.breite / raster), nz = Math.round(cfg.tiefe / raster);
  const x0 = (cfg.x || 0) - cfg.breite / 2, z0 = (cfg.z || 0) - cfg.tiefe / 2;
  const w = nx + 1, hoehen = new Float32Array(w * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * raster, z = z0 + j * raster;
    let h = cfg.basis || 0;
    for (const f of cfg.formen || []) h = wende(f, h, x, z);
    hoehen[j * w + i] = h;
  }
  const n = { x: 0, z: 0, steil: 0 }, c1 = new THREE.Color();
  const g = {
    x0, z0, x1: x0 + nx * raster, z1: z0 + nz * raster, hoehen,
    hoehe(x, z) {
      const u = (x - x0) / raster, v = (z - z0) / raster;
      if (u < 0 || v < 0 || u >= nx || v >= nz) return -Infinity;
      const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * w + i;
      const h00 = hoehen[o], h11 = hoehen[o + w + 1];
      if (a > b) { const h10 = hoehen[o + 1]; return h00 + a * (h10 - h00) + b * (h11 - h10); }
      const h01 = hoehen[o + w];
      return h00 + b * (h01 - h00) + a * (h11 - h01);
    },
    // Gefälle: (x, z) zeigt bergauf, steil = Höhe je Meter. Das Objekt wird wiederverwendet.
    neigung(x, z) {
      const u = (x - x0) / raster, v = (z - z0) / raster;
      n.x = n.z = n.steil = 0;
      if (u < 0 || v < 0 || u >= nx || v >= nz) return n;
      const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * w + i;
      const h00 = hoehen[o], h11 = hoehen[o + w + 1];
      if (a > b) { const h10 = hoehen[o + 1]; n.x = (h10 - h00) / raster; n.z = (h11 - h10) / raster; }
      else { const h01 = hoehen[o + w]; n.z = (h01 - h00) / raster; n.x = (h11 - h01) / raster; }
      n.steil = Math.hypot(n.x, n.z);
      return n;
    },
  };

  // ---------- Bild: Farbe je Ecke, dazu "weg" (Abstand zum Weg) und "fels" (wie steil). Weg und Fels malt der Shader (welt.js, mitBoden) ----------
  const pal = Object.assign({}, thema.boden, cfg.palette);
  const C = (f) => new THREE.Color(f);
  const wiese = (pal.wiese || ['#7ab353', '#86bf5b', '#6fa84c']).map(C);
  const ufer = C(pal.ufer || '#e4d2a0'), grund = C(pal.grund || '#6f9fae'), kante = C(pal.kante || '#93cc62');
  const farben = (cfg.farben || []).map((f) => ({ ...f, c: C(f.farbe || pal.weg || '#dcc592') }));
  const wasserY = cfg.wasserY;
  // Flächen weit unter der Welt (Abgrund) werden nicht gezeichnet
  const zuTief = cfg.abgrund === undefined ? -Infinity : cfg.abgrund;
  const abstand = (f, x, z) => (f.punkte ? abstandLinie(x, z, f.punkte) - f.breite / 2 : f.b ? abstandKasten(x - f.x, z - f.z, f.b, f.t, f.ecke || 0.5) : Math.hypot(x - f.x, z - f.z) - f.r);
  const wege = farben.filter((f) => !f.farbe), bunt = farben.filter((f) => f.farbe);
  g.wegFarbe = pal.weg || '#dcc592'; g.felsFarben = pal.fels || ['#a58a66', '#94795a', '#b59b76']; g.felsArt = pal.felsArt || 'mauer'; g.felsAb = pal.felsAb || 0.9; g.wasserY = wasserY; g.felsSchnee = !!pal.felsSchnee;
  const anzahl = w * (nz + 1), pos = new Float32Array(anzahl * 3), nor = new Float32Array(anzahl * 3), col = new Float32Array(anzahl * 3), wegD = new Float32Array(anzahl), felsD = new Float32Array(anzahl), index = [];
  const c = new THREE.Color();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const o = j * w + i, x = x0 + i * raster, z = z0 + j * raster, h = hoehen[o];
    const l = hoehen[i ? o - 1 : o], r = hoehen[i < nx ? o + 1 : o], v = hoehen[j ? o - w : o], u = hoehen[j < nz ? o + w : o];
    const gx = (r - l) / (2 * raster), gz = (u - v) / (2 * raster), steil = Math.hypot(gx, gz), n1 = Math.hypot(gx, 1, gz);
    pos[o * 3] = x; pos[o * 3 + 1] = h; pos[o * 3 + 2] = z;
    nor[o * 3] = -gx / n1; nor[o * 3 + 1] = 1 / n1; nor[o * 3 + 2] = -gz / n1;
    felsD[o] = steil;
    let d = 5; for (const f of wege) d = Math.min(d, abstand(f, x, z)); wegD[o] = d;
    const zuf = streu(i, j), rausch = rauschen(x * 0.09, z * 0.09);
    c.copy(wiese[0]).lerp(rausch > 0 ? wiese[1] : wiese[2], Math.min(1, Math.abs(rausch) * 1.6)).multiplyScalar(0.965 + zuf * 0.07);
    if (h > 0.6) c.lerp(kante, Math.min(0.35, h * 0.05));
    for (const f of bunt) { const k = glattStufe(0.45, -0.45, abstand(f, x, z) + (zuf - 0.5) * (f.franse === undefined ? 0.5 : f.franse)); if (k > 0) c.lerp(c1.copy(f.c).multiplyScalar(0.96 + zuf * 0.08), k); }
    if (wasserY !== undefined) {
      if (h < wasserY - 0.35) c.copy(grund).lerp(ufer, Math.max(0, 1 - (wasserY - 0.35 - h) * 0.8));
      else if (h < wasserY + 0.3) c.lerp(ufer, 0.85);
    }
    col[o * 3] = c.r; col[o * 3 + 1] = c.g; col[o * 3 + 2] = c.b;
    if (i < nx && j < nz) {
      const a = o, b = o + 1, e = o + w, f = o + w + 1;
      if (Math.max(hoehen[a], hoehen[e], hoehen[f]) >= zuTief) index.push(a, e, f);
      if (Math.max(hoehen[a], hoehen[f], hoehen[b]) >= zuTief) index.push(a, f, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('weg', new THREE.BufferAttribute(wegD, 1));
  geo.setAttribute('fels', new THREE.BufferAttribute(felsD, 1));
  geo.setIndex(index);
  g.geometrie = geo;
  // Liegt hier ein Weg oder eine andere Farbfläche? Dann wächst dort kein Gras.
  g.istFrei = (x, z, rand = 0.3) => {
    for (const f of farben) {
      if (f.gras) continue;
      const d = f.punkte ? abstandLinie(x, z, f.punkte) - f.breite / 2 : f.b ? abstandKasten(x - f.x, z - f.z, f.b, f.t, 0.5) : Math.hypot(x - f.x, z - f.z) - f.r;
      if (d < rand) return false;
    }
    if (wasserY !== undefined && g.hoehe(x, z) < wasserY + 0.25) return false;
    return g.neigung(x, z).steil < 0.7;
  };
  return g;
}

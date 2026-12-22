// Einfache Kollision ohne Physik-Engine.
// Die Welt besteht aus festen Körpern ("solids": Kästen und stehende Zylinder) und, wenn das Level
// eins hat, einem Gelände aus Höhenwerten (solids.gelaende, gebaut in src/game/gelaende.js).
// Eine Figur ist ein stehender Zylinder: Position = Mitte der Füße, Radius r, Höhe h.
//
// Eigenschaften eines festen Körpers (alle freiwillig):
//   off      zählt gerade nicht            luftig   verdeckt die Kamera nicht
//   einweg   nur von oben fest             glatt    kein Wandsprung, kein Festhalten
//   belag    'eis' | 'band' | ...          kletter  'alle' oder 'katze': hier kann man hochklettern
//   keinBoden seitlich fest, aber niemand kann darauf stehen (Tafeln)
//   dx,dy,dz Bewegung in diesem Schritt (bewegte Körper): Wer draufsteht, fährt mit.
//   dreh     Drehung in diesem Schritt um (x, z) in Radiant

// Stufen bis zu dieser Höhe läuft eine Figur einfach hoch.
export const STUFE = 0.3;
// Steiler als das (Höhe je Meter) kommt niemand ein Gelände hinauf, dort ist es eine Wand.
export const STEIL = 1.25;

const ZELLE = 8; // Kantenlänge der Suchzellen in Metern

export function addBox(solids, x, z, breite, tiefe, top, bottom) {
  const s = {
    minX: x - breite / 2, maxX: x + breite / 2,
    minZ: z - tiefe / 2, maxZ: z + tiefe / 2,
    top, bottom, off: false,
  };
  solids.push(s);
  return s;
}

export function addCylinder(solids, x, z, radius, top, bottom) {
  const s = { x, z, r: radius, top, bottom, off: false };
  solids.push(s);
  return s;
}

// Körper, die sich bewegen, kommen nicht in die Suchzellen. Danach die Position nur noch mit versetze() ändern.
export function beweglich(solids, s) {
  s.bewegt = true; s.dx = 0; s.dy = 0; s.dz = 0; s.dreh = 0;
  if (!solids.bewegte) solids.bewegte = [];
  if (!solids.bewegte.includes(s)) solids.bewegte.push(s);
  return s;
}

// Einen beweglichen Körper verschieben. (x, z) = neue Mitte, top = neue Oberkante.
export function versetze(s, x, z, top) {
  const mx = s.r !== undefined ? s.x : (s.minX + s.maxX) / 2, mz = s.r !== undefined ? s.z : (s.minZ + s.maxZ) / 2;
  s.dx = x - mx; s.dz = z - mz; s.dy = top - s.top;
  if (s.r !== undefined) { s.x = x; s.z = z; } else { s.minX += s.dx; s.maxX += s.dx; s.minZ += s.dz; s.maxZ += s.dz; }
  s.top += s.dy; s.bottom += s.dy;
}

// Nach dem Bauen der Welt aufrufen: teilt die unbewegten Körper in Suchzellen ein.
export function baueSuche(solids) {
  const zellen = new Map();
  for (const s of solids) {
    if (s.bewegt) continue;
    const x0 = s.r !== undefined ? s.x - s.r : s.minX, x1 = s.r !== undefined ? s.x + s.r : s.maxX;
    const z0 = s.r !== undefined ? s.z - s.r : s.minZ, z1 = s.r !== undefined ? s.z + s.r : s.maxZ;
    for (let i = Math.floor((x0 - 1.6) / ZELLE); i <= Math.floor((x1 + 1.6) / ZELLE); i++) {
      for (let j = Math.floor((z0 - 1.6) / ZELLE); j <= Math.floor((z1 + 1.6) / ZELLE); j++) {
        const k = i * 10000 + j;
        if (!zellen.has(k)) zellen.set(k, []);
        zellen.get(k).push(s);
      }
    }
  }
  solids.zellen = zellen;
}
const LEER = [];
const nahe = (solids, x, z) => (solids.zellen ? solids.zellen.get(Math.floor(x / ZELLE) * 10000 + Math.floor(z / ZELLE)) || LEER : solids);

function contains(s, x, z) {
  if (s.r !== undefined) {
    const dx = x - s.x, dz = z - s.z;
    return dx * dx + dz * dz <= s.r * s.r;
  }
  return x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ;
}

// Der Körper, auf dem man an (x, z) steht, wenn er nicht über maxY liegt. null = Gelände oder nichts.
let _boden = null;
export function bodenKoerper() { return _boden; } // zu dem letzten groundHeightAt()

// Höchste Oberfläche unter dem Punkt (x, z), die nicht über maxY liegt. -Infinity = Abgrund.
export function groundHeightAt(solids, x, z, maxY = Infinity) {
  let best = -Infinity;
  _boden = null;
  if (solids.gelaende) {
    const h = solids.gelaende.hoehe(x, z);
    if (h <= maxY) best = h;
  }
  const liste = nahe(solids, x, z);
  for (let i = 0; i < liste.length; i++) {
    const s = liste[i];
    if (s.off || s.keinBoden || s.top > maxY || s.top <= best) continue;
    if (contains(s, x, z)) { best = s.top; _boden = s; }
  }
  if (solids.zellen && solids.bewegte) {
    for (let i = 0; i < solids.bewegte.length; i++) {
      const s = solids.bewegte[i];
      if (s.off || s.top > maxY || s.top <= best) continue;
      if (contains(s, x, z)) { best = s.top; _boden = s; }
    }
  }
  return best;
}

// Sichtlinie von A nach B: Gibt zurück, welcher Anteil der Strecke frei ist (1 = nichts im Weg).
// Für die Kamera. Körper mit "luftig" (Bäume, Käfige, Zäune) zählen nicht, ebenso Körper,
// in denen A schon steckt.
export function strahl(solids, ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  let frei = 1;
  if (solids.gelaende) {
    const n = 14;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      if (solids.gelaende.hoehe(ax + dx * t, az + dz * t) > ay + dy * t + 0.05) { frei = (i - 1) / n; break; }
    }
  }
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (s.off || s.luftig || s.einweg) continue;
    // t0 bis t1: der Teil der Strecke, der im Körper liegt
    let t0 = 0, t1 = frei;
    if (dy > 1e-9 || dy < -1e-9) {
      const ta = (s.bottom - ay) / dy, tb = (s.top - ay) / dy;
      t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb));
    } else if (ay <= s.bottom || ay >= s.top) continue;
    if (t0 >= t1) continue;
    if (s.r !== undefined) {
      const fx = ax - s.x, fz = az - s.z;
      const a = dx * dx + dz * dz, b = fx * dx + fz * dz, c = fx * fx + fz * fz - s.r * s.r;
      if (a > 1e-12) {
        const disk = b * b - a * c;
        if (disk <= 0) continue;
        const w = Math.sqrt(disk);
        t0 = Math.max(t0, (-b - w) / a); t1 = Math.min(t1, (-b + w) / a);
      } else if (c >= 0) continue;
    } else {
      if (dx > 1e-9 || dx < -1e-9) {
        const ta = (s.minX - ax) / dx, tb = (s.maxX - ax) / dx;
        t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb));
      } else if (ax <= s.minX || ax >= s.maxX) continue;
      if (dz > 1e-9 || dz < -1e-9) {
        const ta = (s.minZ - az) / dz, tb = (s.maxZ - az) / dz;
        t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb));
      } else if (az <= s.minZ || az >= s.maxZ) continue;
    }
    if (t0 >= t1 || t0 <= 0) continue; // nicht getroffen, oder A steckt schon drin
    frei = t0;
  }
  return frei;
}

// So weit schiebt ein Körper die Figur pro Schritt höchstens hinaus (Meter), zusätzlich zu dem Stück,
// das sie in diesem Schritt selbst in ihn hineingelaufen ist. Wer gegen eine Wand läuft, wird also
// immer ganz herausgeschoben. Wer neben einer Kante herunterfällt, gleitet weich von ihr weg, statt
// einen Ruck zu bekommen. Kein Schritt ist damit weiter als das 1,5-Fache des vollen Lauftempos.
const SANFT = 0.04;

function schiebeHinaus(b, solids, liste, warAmBoden, wegX, wegZ) {
  for (let i = 0; i < liste.length; i++) {
    const s = liste[i];
    if (s.off || s.einweg) continue;
    const tief = s.top - b.y; // so weit sind die Füße unter der Oberkante
    if (tief <= 0 || b.y + b.h <= s.bottom) continue; // wir stehen darüber oder sind darunter
    // Richtung (nx, nz) und Weite, um die der Körper hinausgeschoben werden muss
    let nx, nz, schub;
    if (s.r !== undefined) {
      let dx = b.x - s.x, dz = b.z - s.z;
      const rr = b.r + s.r;
      const d2 = dx * dx + dz * dz;
      if (d2 >= rr * rr) continue;
      let d = Math.sqrt(d2);
      if (d < 1e-6) { dx = 1; dz = 0; d = 1; }
      nx = dx / d; nz = dz / d; schub = rr - d;
    } else {
      const cx = b.x < s.minX ? s.minX : b.x > s.maxX ? s.maxX : b.x;
      const cz = b.z < s.minZ ? s.minZ : b.z > s.maxZ ? s.maxZ : b.z;
      const dx = b.x - cx, dz = b.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 === 0) {
        // Mittelpunkt steckt im Kasten: zur nächsten Seite hinaus
        const l = b.x - s.minX, r = s.maxX - b.x, v = b.z - s.minZ, h = s.maxZ - b.z;
        const m = Math.min(l, r, v, h);
        nx = 0; nz = 0;
        if (m === l) nx = -1; else if (m === r) nx = 1; else if (m === v) nz = -1; else nz = 1;
        schub = m + b.r;
      } else if (d2 < b.r * b.r) {
        const d = Math.sqrt(d2);
        nx = dx / d; nz = dz / d; schub = b.r - d;
      } else continue;
    }
    if (tief <= STUFE) {
      // Kleine Stufe: am Boden einfach hochlaufen, im Sprung an der Kante hochrutschen.
      if (warAmBoden || b.vy > 0 || b.vx * nx + b.vz * nz < -0.01) continue;
      // Wer neben der Kante herunterfällt, wird schon jetzt sanft weggeschoben. Sonst käme der
      // ganze Schub auf einmal, sobald die Füße tiefer als eine Stufe sind. Liegt der Boden
      // nur eine Stufe tiefer, landet die Figur vorher: kein Schub nötig.
      if (s.top - groundHeightAt(solids, b.x, b.z, b.y + STUFE) <= STUFE) continue;
    }
    const hinein = -(wegX * nx + wegZ * nz);
    let maxSchub = hinein > 0 ? SANFT + hinein : SANFT;
    // ein bewegter Körper schiebt die Figur vor sich her
    if (s.bewegt) maxSchub += Math.abs(s.dx * nx + s.dz * nz) * 1.05;
    if (schub > maxSchub) schub = maxSchub;
    b.x += nx * schub;
    b.z += nz * schub;
    // Der Teil der Geschwindigkeit, der in die Wand zeigt, ist weg (sonst liefe die Figur auf der Stelle)
    const vn = b.vx * nx + b.vz * nz;
    if (vn < 0) { b.vx -= vn * nx; b.vz -= vn * nz; }
    // Berührte Wand merken (Wandsprung, Klettern): nur wenn sie bis über den Bauch reicht
    if (tief > 0.8 && s.bottom < b.y + b.h * 0.6) { b.wand = s; b.wandX = nx; b.wandZ = nz; }
  }
}

const GELAENDE_WAND = { top: Infinity, bottom: -Infinity, istGelaende: true };

// Bewegt einen Körper { x, y, z, vx, vy, vz, r, h, grounded } um einen Zeitschritt.
// Danach steht in b.stufe, um wie viel ihn eine Stufe gehoben (+) oder gesenkt (-) hat:
// Die Figur zieht ihr Aussehen dann weich nach (Spieler.stufenVersatz).
// b.auf = Körper unter den Füßen (null = Gelände), b.wand / wandX / wandZ = berührte Wand mit Richtung von ihr weg,
// b.steil = Gefälle des Geländes unter den Füßen, b.kopf = in diesem Schritt mit dem Kopf angestoßen.
export function moveBody(b, solids, dt) {
  const warAmBoden = b.grounded;
  const g = solids.gelaende;
  b.wand = null; b.kopf = null;
  // 0. Mitfahren auf dem, worauf die Figur steht
  const a = b.auf;
  if (warAmBoden && a && a.bewegt && !a.off) {
    b.x += a.dx; b.z += a.dz; b.y += a.dy;
    if (a.dreh) {
      const mx = a.r !== undefined ? a.x : (a.minX + a.maxX) / 2, mz = a.r !== undefined ? a.z : (a.minZ + a.maxZ) / 2;
      const c = Math.cos(a.dreh), s = Math.sin(a.dreh), rx = b.x - mx, rz = b.z - mz;
      b.x = mx + rx * c + rz * s; b.z = mz - rx * s + rz * c;
    }
  }
  // 1. Waagerecht bewegen und aus Wänden herausschieben
  let wegX = b.vx * dt, wegZ = b.vz * dt;
  if (g && (wegX || wegZ)) {
    // Gelände, das zu steil ansteigt, ist eine Wand: nur der Teil des Wegs quer dazu bleibt
    const l = Math.hypot(wegX, wegZ), vorX = (wegX / l) * 0.3, vorZ = (wegZ / l) * 0.3;
    const h = g.hoehe(b.x + wegX + vorX, b.z + wegZ + vorZ);
    if (h > b.y + 0.05) {
      const n = g.neigung(b.x + wegX + vorX, b.z + wegZ + vorZ);
      const hier = g.hoehe(b.x + wegX, b.z + wegZ);
      if (n.steil > STEIL && h > b.y + 0.12 && h - hier > 0.12) {
        const nx = -n.x / n.steil, nz = -n.z / n.steil; // zeigt bergab, von der Wand weg
        const vn = b.vx * nx + b.vz * nz;
        if (vn < 0) {
          b.vx -= vn * nx; b.vz -= vn * nz;
          wegX = b.vx * dt; wegZ = b.vz * dt;
          if (g.hoehe(b.x + wegX, b.z + wegZ) > b.y + STUFE) { wegX = 0; wegZ = 0; }
        }
        if (h > b.y + 0.9) { b.wand = GELAENDE_WAND; b.wandX = nx; b.wandZ = nz; }
      }
    }
  }
  b.x += wegX;
  b.z += wegZ;
  schiebeHinaus(b, solids, nahe(solids, b.x, b.z), warAmBoden, wegX, wegZ);
  if (solids.zellen && solids.bewegte) schiebeHinaus(b, solids, solids.bewegte, warAmBoden, wegX, wegZ);

  // 2. Senkrecht bewegen: landen oder mit dem Kopf anstoßen
  const prevY = b.y;
  b.y += b.vy * dt;
  b.grounded = false;
  b.stufe = 0;
  b.steil = 0;
  if (b.vy <= 0) {
    let ground = groundHeightAt(solids, b.x, b.z, prevY + STUFE);
    if (g) { // Gelände ist immer Boden, darunter gibt es nichts
      const h = g.hoehe(b.x, b.z);
      if (h > ground) { ground = h; _boden = null; }
    }
    // Landen. Wer schon am Boden war, bleibt dort, auch wenn es eine Stufe hinuntergeht.
    if (b.y <= ground || (warAmBoden && ground >= prevY - STUFE - 1e-6)) {
      if (warAmBoden || ground > prevY) b.stufe = ground - prevY;
      b.y = ground;
      b.vy = 0;
      b.grounded = true;
      b.auf = _boden;
      if (!_boden && g) {
        const n = g.neigung(b.x, b.z);
        b.steil = n.steil;
        b.hangX = n.x; b.hangZ = n.z;
        if (warAmBoden) b.stufe = 0; // Hang ist keine Stufe
      }
    }
  } else {
    if (g) { // im Aufstieg nicht ins Gelände hinein
      const h = g.hoehe(b.x, b.z);
      if (h > b.y && h < b.y + 1) b.y = h;
    }
    const prevHead = prevY + b.h;
    for (let k = 0; k < 2; k++) {
      const liste = k ? (solids.zellen && solids.bewegte) || LEER : nahe(solids, b.x, b.z);
      for (let i = 0; i < liste.length; i++) {
        const s = liste[i];
        if (s.off || s.einweg || s.bottom < prevHead - 0.01 || b.y + b.h <= s.bottom) continue;
        if (contains(s, b.x, b.z)) {
          b.y = s.bottom - b.h;
          b.vy = 0;
          b.kopf = s;
        }
      }
    }
  }
  if (!b.grounded) b.auf = null;
}

// Steckt an (x, y, z) im Umkreis r etwas Festes im Weg? Für Geschosse und rutschende Dinge.
export function koerperBei(solids, x, y, z, r) {
  if (solids.gelaende && solids.gelaende.hoehe(x, z) > y) return GELAENDE_WAND;
  for (let k = 0; k < 2; k++) {
    const liste = k ? solids.bewegte || LEER : nahe(solids, x, z);
    for (let i = 0; i < liste.length; i++) {
      const s = liste[i];
      if (s.off || s.einweg || y > s.top || y < s.bottom) continue;
      if (s.r !== undefined ? Math.hypot(x - s.x, z - s.z) < s.r + r : x > s.minX - r && x < s.maxX + r && z > s.minZ - r && z < s.maxZ + r) return s;
    }
  }
  return null;
}

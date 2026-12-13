// Einfache Kollision ohne Physik-Engine.
// Die Welt besteht aus festen Körpern ("solids"): Kästen und stehenden Zylindern.
// Eine Figur ist ein stehender Zylinder: Position = Mitte der Füße, Radius r, Höhe h.

// Stufen bis zu dieser Höhe läuft eine Figur einfach hoch.
export const STUFE = 0.3;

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

function contains(s, x, z) {
  if (s.r !== undefined) {
    const dx = x - s.x, dz = z - s.z;
    return dx * dx + dz * dz <= s.r * s.r;
  }
  return x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ;
}

// Höchste Oberfläche unter dem Punkt (x, z), die nicht über maxY liegt. -Infinity = Abgrund.
export function groundHeightAt(solids, x, z, maxY = Infinity) {
  let best = -Infinity;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (s.off || s.top > maxY || s.top <= best) continue;
    if (contains(s, x, z)) best = s.top;
  }
  return best;
}

// Sichtlinie von A nach B: Gibt zurück, welcher Anteil der Strecke frei ist (1 = nichts im Weg).
// Für die Kamera. Körper mit "luftig" (Bäume, Käfige, Zäune) zählen nicht, ebenso Körper,
// in denen A schon steckt.
export function strahl(solids, ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  let frei = 1;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (s.off || s.luftig) continue;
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

// Bewegt einen Körper { x, y, z, vx, vy, vz, r, h, grounded } um einen Zeitschritt.
export function moveBody(b, solids, dt) {
  // 1. Waagerecht bewegen und aus Wänden herausschieben
  b.x += b.vx * dt;
  b.z += b.vz * dt;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (s.off) continue;
    // Kein Kontakt, wenn wir darüber stehen (oder es nur eine kleine Stufe ist) oder darunter sind
    if (b.y >= s.top - STUFE || b.y + b.h <= s.bottom) continue;
    if (s.r !== undefined) {
      let dx = b.x - s.x, dz = b.z - s.z;
      const rr = b.r + s.r;
      const d2 = dx * dx + dz * dz;
      if (d2 < rr * rr) {
        let d = Math.sqrt(d2);
        if (d < 1e-6) { dx = 1; dz = 0; d = 1; }
        b.x = s.x + (dx / d) * rr;
        b.z = s.z + (dz / d) * rr;
      }
    } else {
      const cx = b.x < s.minX ? s.minX : b.x > s.maxX ? s.maxX : b.x;
      const cz = b.z < s.minZ ? s.minZ : b.z > s.maxZ ? s.maxZ : b.z;
      const dx = b.x - cx, dz = b.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 === 0) {
        // Mittelpunkt steckt im Kasten: zur nächsten Seite hinaus
        const l = b.x - s.minX, r = s.maxX - b.x, v = b.z - s.minZ, h = s.maxZ - b.z;
        const m = Math.min(l, r, v, h);
        if (m === l) b.x = s.minX - b.r;
        else if (m === r) b.x = s.maxX + b.r;
        else if (m === v) b.z = s.minZ - b.r;
        else b.z = s.maxZ + b.r;
      } else if (d2 < b.r * b.r) {
        const d = Math.sqrt(d2);
        b.x = cx + (dx / d) * b.r;
        b.z = cz + (dz / d) * b.r;
      }
    }
  }

  // 2. Senkrecht bewegen: landen oder mit dem Kopf anstoßen
  const prevY = b.y;
  b.y += b.vy * dt;
  b.grounded = false;
  if (b.vy <= 0) {
    const ground = groundHeightAt(solids, b.x, b.z, prevY + STUFE);
    if (b.y <= ground) {
      b.y = ground;
      b.vy = 0;
      b.grounded = true;
    }
  } else {
    const prevHead = prevY + b.h;
    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      if (s.off || s.bottom < prevHead - 0.01 || b.y + b.h <= s.bottom) continue;
      if (contains(s, b.x, b.z)) {
        b.y = s.bottom - b.h;
        b.vy = 0;
      }
    }
  }
}

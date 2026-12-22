// Freie Sicht für die Kamera: Wie weit kommt ein Strahl, bevor er an eine Wand stößt?
// Wände sind nur Körper mit "wand": true (Scheune, Anbau, Silo, Mühle), siehe collision.js.
// Bäume, Zäune, Käfige und Tafeln zählen nicht: Laub vor einer Figur wird durchsichtig (wind.js).

// Strahl von (x, y, z) in Richtung (rx, ry, rz) gegen einen Körper, um "dick" aufgeblasen. Gibt die Strecke oder Infinity.
function trifft(s, x, y, z, rx, ry, rz, dick) {
  let a = 0, b = Infinity;
  const scheibe = (o, r, min, max) => {
    if (Math.abs(r) < 1e-6) return o >= min && o <= max;
    let t0 = (min - o) / r, t1 = (max - o) / r;
    if (t0 > t1) { const t = t0; t0 = t1; t1 = t; }
    if (t0 > a) a = t0;
    if (t1 < b) b = t1;
    return a <= b;
  };
  if (!scheibe(y, ry, s.bottom - dick, s.top + dick)) return Infinity;
  if (s.r !== undefined) {
    const R = s.r + dick, dx = x - s.x, dz = z - s.z;
    const A = rx * rx + rz * rz, B = dx * rx + dz * rz, C = dx * dx + dz * dz - R * R;
    if (A < 1e-9) return C <= 0 ? a : Infinity;
    const D = B * B - A * C;
    if (D < 0) return Infinity;
    const w = Math.sqrt(D);
    a = Math.max(a, (-B - w) / A); b = Math.min(b, (-B + w) / A);
  } else if (!scheibe(x, rx, s.minX - dick, s.maxX + dick) || !scheibe(z, rz, s.minZ - dick, s.maxZ + dick)) return Infinity;
  return a <= b ? a : Infinity;
}

// Waagerechter Abstand eines Punktes zur Wand (0 = drin)
function luft(s, x, y, z) {
  if (y > s.top || y < s.bottom) return 1;
  if (s.r !== undefined) return Math.max(0, Math.hypot(x - s.x, z - s.z) - s.r);
  return Math.hypot(Math.max(s.minX - x, 0, x - s.maxX), Math.max(s.minZ - z, 0, z - s.maxZ));
}

export function createSicht(solids) {
  const waende = solids.filter((s) => s.wand);
  const DICK = 0.35;
  return {
    // Freie Strecke vom Punkt aus, höchstens "weit". Wer dicht an der Wand steht, bekommt weniger Abstand zu ihr.
    frei(x, y, z, rx, ry, rz, weit) {
      let best = weit;
      for (const s of waende) {
        const platz = luft(s, x, y, z);
        if (platz <= 0) continue; // der Punkt liegt in der Wand (Mitte zwischen zwei Figuren)
        const t = trifft(s, x, y, z, rx, ry, rz, Math.min(DICK, platz * 0.8));
        if (t < best) best = t;
      }
      return best;
    },
    // Ist der Weg zwischen zwei Punkten frei?
    sieht(ax, ay, az, bx, by, bz) {
      const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz) || 1;
      for (const s of waende) if (trifft(s, ax, ay, az, dx / d, dy / d, dz / d, 0) < d) return false;
      return true;
    },
    // Steckt der Punkt in einer Wand? Dann deren Oberkante, sonst null.
    drin(x, y, z, dick = DICK) {
      for (const s of waende) if (y > s.bottom && y < s.top + dick && luft(s, x, Math.min(y, s.top), z) <= dick) return s.top;
      return null;
    },
  };
}

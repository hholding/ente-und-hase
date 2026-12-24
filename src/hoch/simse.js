// Felsköpfe an den Steilwänden der Alm: runde Blöcke schauen aus der Wand, auf jedem liegt eine dicke Schneehaube mit rundem Rand.
// Nur Optik. Sie stehen höchstens gut einen Meter vor und bleiben weg, wo Eier, Türen, Blöcke oder begehbarer Boden nah sind.
import * as THREE from 'three';
import { Maler, ton } from '../game/maler.js';
import { zufall, rauschen, glattStufe } from '../game/gelaende.js';
import { fels } from './felsen.js';

// Weiche Normalen für eine Form ohne Index: Ecken an derselben Stelle teilen sich eine
function weicheNormalen(g) {
  const p = g.attributes.position, n = g.attributes.normal, summe = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), key = (i) => Math.round(p.getX(i) * 500) + '|' + Math.round(p.getY(i) * 500) + '|' + Math.round(p.getZ(i) * 500);
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); for (let j = 0; j < 3; j++) { const k = key(i + j), s = summe.get(k); if (s) s.add(b); else summe.set(k, b.clone()); } }
  for (let i = 0; i < p.count; i++) { a.copy(summe.get(key(i))).normalize(); n.setXYZ(i, a.x, a.y, a.z); } return g;
}
// Schneehaube zum selben Fels: oben dick, am unteren Rand rund eingeschlagen, darunter im Stein versteckt
function haube(r, saat, fein, dick, hoeher = 0) {
  const g = fels(r, { saat, fein, weich: 24 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, rand = 0.6 + hoeher + (rauschen(x * 1.3 + saat, z * 1.3) - 0.5) * 0.34, t = glattStufe(rand - 0.16, rand + 0.2, y), f = 0.9 + 0.13 * t; p.setXYZ(i, x * r * f, (y * f + dick * t * (0.6 + 0.4 * y)) * r, z * r * f); }
  return weicheNormalen(g);
}
const NASS = new Set(['wasser', 'faelle']);
const _v = new THREE.Vector3(), _e = new THREE.Euler();
// Was in der Wand oder unter dem Stein steckt, wird nicht gezeichnet (spart gut die Hälfte der Dreiecke)
function sichtbar(g, r, bleibt) {
  const p = g.attributes.position, ok = []; for (let i = 0; i < p.count; i += 3) if ([0, 1, 2].some((j) => bleibt(p.getY(i + j) / r, p.getZ(i + j) / r, p.getX(i + j) / r))) ok.push(i, i + 1, i + 2);
  const e = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) { const a = g.attributes[k].array, f = new Float32Array(ok.length * 3); ok.forEach((o, i) => { f[i * 3] = a[o * 3]; f[i * 3 + 1] = a[o * 3 + 1]; f[i * 3 + 2] = a[o * 3 + 2]; }); e.setAttribute(k, new THREE.BufferAttribute(f, 3)); } g.dispose(); return e;
}
export function baueSimse(plan, { gelaende: g, level, baeume = [], scene, material, schweisse, eigene }) {
  const r = zufall(913), farben = plan.farben || g.felsFarben, stellen = [], teile = new Map(), gelegt = [];
  for (const [name, v] of Object.entries(level)) if (Array.isArray(v) && name !== 'streu' && name !== 'deko') for (const o of v) if (o && typeof o.x === 'number' && typeof o.z === 'number') stellen.push([o.x, o.z, Math.max(o.b || 0, o.t || 0, (o.r || 0) * 2, o.breite || 0) / 2 + (plan.um ? 0.1 : 1.0), name]);
  const neig = (x, z) => { const e = 0.7, a = g.hoehe(x + e, z), b = g.hoehe(x - e, z), c = g.hoehe(x, z + e), d = g.hoehe(x, z - e); return [a, b, c, d].every(Number.isFinite) ? [(a - b) / (2 * e), (c - d) / (2 * e)] : null; };
  stellen.push(...baeume); const um = plan.um; let n = Math.round((plan.fest || 0) + (plan.zahl || 0) * (g.x1 - g.x0) * (g.z1 - g.z0) / 16000);
  const orte = (plan.orte || []).slice(); if (plan.baumfuss) for (const [x, z] of baeume) { const q = neig(x, z); if (q && Math.hypot(q[0], q[1]) > 0.9) orte.push([x, z, 1.25]); } /* Bäume am Steilhang stehen auf einem Felsen statt in der Luft */ n += orte.length; // von Hand gesetzte Felsen zuerst: [x, z, Größe]
  for (let v = n * 60; v > 0 && n > 0; v--) {
    const hier = orte.shift(); let x, z; if (hier) [x, z] = hier; else if (um) { const w = r() * 6.2832, l = um[0] + r() * (um[1] - um[0]); x = Math.sin(w) * l; z = Math.cos(w) * l; } else { x = g.x0 + 2 + r() * (g.x1 - g.x0 - 4); z = g.z0 + 2 + r() * (g.z1 - g.z0 - 4); } const q = neig(x, z); if (!q) continue; const s = Math.hypot(q[0], q[1]) || 1; if (s < plan.ab && !hier) continue;
    const gr = hier ? hier[2] : plan.gr[0] + r() * (plan.gr[1] - plan.gr[0]) * (v > n * 40 ? 1 : 0.45), nx = q[0] / s, nz = q[1] / s, y = g.hoehe(x, z); if (!hier && stellen.some(([a, b, w]) => Math.abs(a - x) < w + gr && Math.abs(b - z) < w + gr)) continue;
    let fuss = Infinity; for (const l of plan.weit || [1.2, 2.2, 3.4]) for (const d of [-gr, 0, gr]) { const h = g.hoehe(x - nx * l - nz * d, z - nz * l + nx * d); if (h !== -Infinity) fuss = Math.min(fuss, h); } if (!hier && y - gr * 0.9 - fuss < (plan.fuss ?? 0.8)) continue;
    if (!hier && gelegt.some((o) => Math.hypot(o[0] - x, o[1] - y, o[2] - z) < (o[3] + gr) * (plan.eng || 0.6))) continue; if (!um && gelegt.length > 40 && r() < 0.8 && !gelegt.some((o) => Math.hypot(o[0] - x, o[1] - y, o[2] - z) < (o[3] + gr) * 0.95)) continue; // in Gruppen, damit sie wie gewachsener Fels wirken
    n--; lege(x, y, z, gr, nx, nz, s);
  }
  // Ganze Felswand aus runden Blöcken: [x0, z0, x1, z1, nach außen x, z, Höhe, Lücken von-bis entlang der Linie ...]
  for (const [x0, z0, x1, z1, nx, nz, hoch, ...luecken] of plan.waende || []) {
    const lang = Math.hypot(x1 - x0, z1 - z0); let y = 0.35, reihe = 0; while (y < hoch) { const g0 = 1.5 - 0.45 * y / hoch; for (let l = (reihe % 2) * g0 * 0.95 - 0.3; l < lang + 0.3; l += g0 * (1.35 + r() * 0.4)) { const gr = g0 * (0.86 + r() * 0.36), x = x0 + (x1 - x0) * l / lang, z = z0 + (z1 - z0) * l / lang, yy = Math.min(hoch - gr * 0.72, y + (r() - 0.5) * 0.5); if (luecken.some((q, i) => i % 2 === 0 && l > q - gr * 0.6 && l < luecken[i + 1] + gr * 0.6)) continue; let d = 3.6; while (d > -3 && !(g.hoehe(x + nx * d, z + nz * d) >= yy)) d -= 0.15; if (d <= -3 || d > 3.5) continue; const px = x + nx * d, pz = z + nz * d; if (stellen.some(([a, b, w, n]) => !NASS.has(n) && Math.abs(a - px) < w - 0.4 && Math.abs(b - pz) < w - 0.4)) continue; lege(px, yy, pz, gr, -nx, -nz, 3); } y += g0 * 1.02; reihe++; } }
  function lege(x, y, z, gr, nx, nz, s) {
    gelegt.push([x, y, z, gr]);
    const key = Math.floor(x / 32) + ',' + Math.floor(z / 32); if (!teile.has(key)) teile.set(key, new Maler()); const m = teile.get(key), saat = 1 + Math.floor(r() * 9000), fein = gr > 2.8 ? 5 : gr > 1.1 ? 4 : 3, sk = plan.platt ? [1.2 + r() * 0.5, 0.82 + r() * 0.24, 0.66 + r() * 0.1] : [0.8 + r() * 0.3, 1.0 + r() * 0.35, 0.62 + r() * 0.12], opt = { pos: [0, 0, -gr * (plan.platt ? 0.36 : 0.22)], scale: sk, rot: [0.1 * r(), 0, (r() - 0.5) * 0.25] };
    const dreh = Math.atan2(-nx, -nz) + (r() - 0.5) * 0.3, frei = (py, pz, px) => { if (pz > 0.1) return true; _v.set(px * gr * sk[0], py * gr * sk[1], pz * gr * sk[2]).applyEuler(_e.set(...opt.rot)); _v.z += opt.pos[2]; const s = Math.sin(dreh), c = Math.cos(dreh), wx = x + _v.x * c + _v.z * s, wz = z + _v.z * c - _v.x * s; return y + _v.y > g.hoehe(wx, wz) - 0.3; }; // steckt die Ecke im Hang?
    m.ab(x, y, z, dreh); const zone = plan.zonen ? plan.zonen[Math.min(plan.zonen.length - 1, Math.floor(glattStufe(0.3, 0.7, rauschen(x * 0.075 + 4.2, z * 0.075 + y * 0.05)) * plan.zonen.length))] : farben; m.teil(sichtbar(fels(gr, { saat, fein, weich: 24 }), gr, (a, b, c) => !(plan.schnee && a > 0.92) && frei(a, b, c)), ton(zone[Math.floor(r() * zone.length)], 0.86 + r() * 0.2), { ...opt, art: 'stein' }); const steil = plan.schnee ? glattStufe(1.5, 3, s) : 0, dick = plan.schnee ? 0.07 + r() * 0.06 : 0; /* an steilen Wänden bleibt weniger Schnee liegen, sonst wirkt der Fels gescheckt */ if (plan.schnee && s < 2.6 && saat * 0.618 % 1 > steil * 0.94) m.teil(sichtbar(haube(gr, saat, fein, dick, steil * 0.14), gr, (a, b, c) => a > 0.24 && frei(a, b, c)), plan.schnee, { ...opt, unten: '#a9bde0', art: 'schnee' });
  }
  if (um) for (const d of level.deko || []) if (d.art === 'kristall') for (const [x, z, s = 1] of d.orte) { const key = Math.floor(x / 32) + ',' + Math.floor(z / 32); if (!teile.has(key)) teile.set(key, new Maler()); const m = teile.get(key), l = Math.hypot(x, z) || 1; for (let i = 0; i < 4; i++) { const w = i * 1.57 + 0.5, q = 0.34 * s, gr = (0.42 + r() * 0.14) * s; m.ab(x + Math.sin(w) * q - x / l * 0.25, g.hoehe(x - x / l * 0.3, z - z / l * 0.3), z + Math.cos(w) * q - z / l * 0.25, w); m.teil(fels(gr, { saat: 31 + i, fein: 3, weich: 24 }), ton(farben[i % farben.length], 0.95), { scale: [1.1, 0.8, 1], art: 'stein' }); } } // Eiszapfen stecken zwischen Steinen
  const netze = []; for (const m of teile.values()) { m.ab(); const q = new THREE.Mesh(schweisse(m.geometrie()), material); q.name = 'simse'; q.castShadow = q.receiveShadow = true; q.matrixAutoUpdate = false; scene.add(q); eigene.push(q.geometry); netze.push(q); }
  netze.steine = gelegt; return netze; // steine: [x, y, z, Größe], damit nichts im Fels wächst
}

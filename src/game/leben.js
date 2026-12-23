// Herzen: jede Figur hat 50. Treffer und Abgründe kosten welche, Herzen in der Welt füllen sie auf (docs/konzeptmappe/bosse.md).
// level.herzen: [{ x, z, y? }] liegen fest in der Welt, besiegte Gegner und Kisten lassen welche fallen.
import * as THREE from 'three';
import { groundHeightAt } from '../engine/collision.js';
import { male } from './maler.js';
import { kunst } from './bau.js';

export const MAX_HERZEN = 50, HERZ_WERT = 10, STURZ = 5;

// Rundes Herz: eine Kugel, deren Umriss von vorn der Herzkurve folgt
function herzform() {
  const g = new THREE.SphereGeometry(1, 40, 28), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.hypot(x, y), w = Math.atan2(x, y), s = Math.sin(w), hx = 16 * s * s * s, hy = 13 * Math.cos(w) - 5 * Math.cos(2 * w) - 2 * Math.cos(3 * w) - Math.cos(4 * w), t = Math.sin(q * Math.PI / 2); p.setXYZ(i, hx * t * 0.0185, (hy * t + 2) * 0.0185 - 0.03, z * 0.145); }
  g.computeVertexNormals(); return g;
}
export function createLeben(k, anzeigeEl) {
  const st = k.stapel;
  st.form('herz', () => male((m) => {
    if (kunst) { m.teil(herzform(), '#e5484d', { art: 'glanz' }); m.kugel(0.045, '#ffd1d1', [-0.14, 0.13, 0.135], [1, 1.3, 0.5]); return; } // "hoch": eine runde Form statt zweier Kugeln auf einem Kegel
    for (const s of [-1, 1]) m.kugel(0.17, '#e5484d', [s * 0.12, 0.08, 0]);
    m.teil(new THREE.ConeGeometry(0.255, 0.36, 12), '#e5484d', { pos: [0, -0.16, 0], rot: [Math.PI, 0, 0] });
    m.kugel(0.05, '#ffd1d1', [-0.15, 0.16, 0.13]);
  }));
  const L = [];
  function lege(x, y, z, vx, vy, vz, fest) {
    const n = st.bewege(st.neu('herz')); st.setze(n, x, y, z, 0, true);
    L.push({ n, x, y, z, vx, vy, vz, liegt: !!fest, fest: !!fest, warte: fest ? 0 : 0.45, t: 0, weg: 0 });
  }
  for (const h of k.welt.level.herzen || []) lege(h.x, (h.y === undefined ? k.welt.hoeheBei(h.x, h.z) : h.y) + 0.7, h.z, 0, 0, 0, true);

  let zeilen = [];
  function baueAnzeige() {
    anzeigeEl.innerHTML = '';
    zeilen = k.aktive.map((a) => {
      const el = document.createElement('div'); el.className = 'herzzeile';
      el.innerHTML = '<span class="herz">♥</span><b></b><small></small><i class="luft" hidden></i>';
      anzeigeEl.appendChild(el);
      return { a, el, zahl: el.querySelector('b'), name: el.querySelector('small'), luft: el.querySelector('i'), war: -1, wer: '', luftWar: -1 };
    });
    anzeigeEl.hidden = false;
  }
  return {
    liste: L, baueAnzeige,
    verstecke() { anzeigeEl.hidden = true; },
    fallen(x, y, z) { if (L.filter((h) => !h.fest).length > 16) return; const w = Math.random() * 6.283; lege(x, y + 0.8, z, Math.sin(w) * 2.4, 6, Math.cos(w) * 2.4); },
    step(dt) {
      for (let i = L.length - 1; i >= 0; i--) {
        const h = L[i]; h.t += dt;
        if (h.weg > 0) { h.weg -= dt; h.n.visible = h.weg <= 0; continue; }
        if (h.warte > 0) h.warte -= dt;
        if (!h.liegt) {
          h.vy -= 18 * dt; h.y += h.vy * dt;
          const nx = h.x + h.vx * dt, nz = h.z + h.vz * dt;
          if (!k.wandBei(nx, h.y, nz, 0.2)) { h.x = nx; h.z = nz; }
          let b = groundHeightAt(k.solids, h.x, h.z, h.y + 0.5); const w = k.welt.wasserAn(h.x, h.z);
          if (w && w.y > b) b = w.y - 0.3;
          if (h.y < k.welt.fallHoehe) { st.entferne(h.n); L.splice(i, 1); continue; }
          if (h.vy < 0 && h.y <= b + 0.6) { h.y = b + 0.6; h.liegt = true; }
        } else if (!h.fest && h.t > 25) { st.entferne(h.n); L.splice(i, 1); continue; }
        st.setze(h.n, h.x, h.y, h.z, h.t * 2);
        if (h.warte > 0) continue;
        for (const f of k.figuren) if (f.dabei && !f.wartet && f.herzen < MAX_HERZEN && Math.hypot(f.body.x - h.x, f.body.z - h.z) < 1 && Math.abs(f.body.y + 0.5 - h.y) < 1.3) {
          f.herzen = Math.min(MAX_HERZEN, f.herzen + HERZ_WERT); k.klang('herz', h.x, h.z); k.partikel.puff('herz', h.x, h.y, h.z);
          if (h.fest) { h.weg = 40; h.n.visible = false; } else { st.entferne(h.n); L.splice(i, 1); }
          break;
        }
      }
    },
    bild() {
      for (const z of zeilen) {
        const f = z.a.spieler, h = f.herzen;
        if (z.wer !== f.name) { z.wer = f.name; z.name.textContent = f.name; z.el.style.setProperty('--farbe', f.farbe); z.war = h; z.zahl.textContent = h; z.el.classList.toggle('wenig', h <= 15); }
        if (h !== z.war) { if (h < z.war) { z.el.classList.remove('autsch'); void z.el.offsetWidth; z.el.classList.add('autsch'); } z.war = h; z.zahl.textContent = h; z.el.classList.toggle('wenig', h <= 15); }
        const max = f.luftMax || k.welt.luft, l = (k.welt.unterwasser || f.taucht) && f.luft < max - 0.5 ? Math.max(0, Math.ceil(f.luft / max * 6)) : -1;
        if (l !== z.luftWar) { z.luftWar = l; z.luft.hidden = l < 0; if (l >= 0) z.luft.textContent = '●'.repeat(l) + '○'.repeat(6 - l); }
      }
    },
  };
}

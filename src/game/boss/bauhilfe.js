// Sparsame Kleinteile für die Bossmodelle und zwei kleine Helfer für alle Bosse ab Welt 4.
import * as THREE from 'three';
import { kugel, kunst } from '../bau.js';

// Niete oder Edelstein: 8 Dreiecke statt einer Kugel
export const niete = (m, r, farbe, pos) => m.teil(kunst ? kugel(r * 1.05, 9) : new THREE.OctahedronGeometry(r * 1.25, 0), farbe, { pos });
// Reif mit wenigen Ecken (Bauchreif, Armreif)
export const reif = (m, r, dicke, farbe, pos, rot, scale, ecken = 16) => m.teil(new THREE.TorusGeometry(r, dicke, dicke > 0.1 ? 4 : 3, ecken), farbe, { pos, rot, scale });
// Linie aus runden Stücken durch die Punkte (Mund, Kabel)
export const linie = (m, punkte, dicke, farbe) => { for (let i = 0; i < punkte.length - 1; i++) m.balken(punkte[i], punkte[i + 1], dicke, farbe, dicke, true); };
// Kleine Kugel mit wenigen Ecken (Rüschen, Federn, Finger)
export const tupfer = (m, r, farbe, pos, scale) => m.teil(kugel(r, 8), farbe, { pos, scale });
// Schuppe oder Feder: nur die sichtbare Kuppe, zeigt nach +z
export const schuppe = (m, r, farbe, pos, scale) => m.teil(new THREE.SphereGeometry(r, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), farbe, { pos, scale });
// Knopfauge mit Glanzpunkt
export const auge = (m, x, y, z, r, farbe = '#241712') => { m.teil(new THREE.SphereGeometry(r, 9, 6), farbe, { pos: [x, y, z], scale: [0.85, 1.15, 0.5] }); m.teil(new THREE.SphereGeometry(r * 0.32, 5, 4), '#ffffff', { pos: [x + r * 0.28, y + r * 0.46, z + r * 0.45] }); };

// Die gesteuerten Figuren (die wartende zählt nicht)
export const spielende = (k) => k.figuren.filter((f) => f.dabei && !f.wartet);
// Sitzt der Boss dort, wo niemand hinkommt, fallen seine Herzen beim Treffer an die Orte aus wo(i) = [x, y, z]
export function herzenBei(B, k, wo) {
  const trifft = B.getroffen;
  B.getroffen = (wer) => { const h = k.herz; let i = 0; k.herz = () => h(...wo(i++)); try { return trifft(wer); } finally { k.herz = h; } };
}

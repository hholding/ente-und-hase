// Deko: Formen, die oft vorkommen (je Art ein InstancedMesh). Alle stehen mit dem Fuß auf y = 0 bei Größe 1.
// kollision: { r, h } runder Stamm. kronen: Höhe einer begehbaren Krone gibt es nicht, dafür sind "bloecke" da.
import * as THREE from 'three';
import { ton } from './maler.js';

const PI = Math.PI;
const blattKugel = (m, r, farbe, pos, sk) => m.teil(new THREE.SphereGeometry(r, 14, 10), farbe, { pos, scale: sk, unten: 0.72 });
const blume = (blatt, mitte) => (m) => {
  m.rund(0.025, 0.035, 0.42, '#5f9e4c', [0, 0.21, 0]);
  for (let i = 0; i < 5; i++) { const w = i / 5 * PI * 2; m.kugel(0.085, blatt, [Math.sin(w) * 0.1, 0.44, Math.cos(w) * 0.1], [1, 0.45, 1]); }
  m.kugel(0.06, mitte, [0, 0.47, 0], [1, 0.8, 1]);
  m.teil(new THREE.SphereGeometry(0.1, 6, 5), '#6fb04a', { pos: [0.09, 0.14, 0], rot: [0, 0, 0.5], scale: [1, 0.25, 0.5] });
};
const nadelbaum = (gruen, schnee) => (m) => {
  m.rund(0.16, 0.26, 1.1, '#7a5236', [0, 0.55, 0], undefined, 0.7);
  for (let i = 0; i < 4; i++) {
    const r = 1.35 - i * 0.29, y = 1.25 + i * 0.8;
    m.kegel(r, 1.3, ton(gruen, 0.9 + i * 0.07), [0, y, 0], undefined, 0.62);
    if (schnee) m.kegel(r * 0.78, 0.8, '#ffffff', [0, y + 0.3, 0], undefined, 0.94);
  }
};
const laubbaum = (a, b, c, stamm = '#8a5a3b') => (m) => {
  m.rund(0.2, 0.34, 1.9, stamm, [0, 0.95, 0], undefined, 0.68);
  m.balken([0, 1.4, 0], [0.55, 2.2, 0.1], 0.16, stamm, 0.16, true);
  blattKugel(m, 1.3, a, [0, 2.7, 0], [1, 0.9, 1]); blattKugel(m, 0.95, b, [0.65, 3.35, 0.25]); blattKugel(m, 0.85, c, [-0.7, 3.1, -0.2]); blattKugel(m, 0.7, b, [0.1, 3.7, -0.35]); blattKugel(m, 0.6, c, [-0.3, 2.5, 0.95]);
};
const koralle = (farbe) => (m) => {
  const ast = (x, y, z, l, w, n, k) => {
    const ex = x + Math.sin(k) * Math.sin(w) * l, ey = y + Math.cos(w) * l, ez = z + Math.cos(k) * Math.sin(w) * l;
    const dx = ex - x, dy = ey - y, dz = ez - z, ll = Math.hypot(dx, dy, dz), r0 = 0.05 + n * 0.028; m.teil(new THREE.CylinderGeometry(r0 * 0.9, r0 * 1.1, ll, 6, 1, true), ton(farbe, 0.82 + (3 - n) * 0.09), { pos: [(x + ex) / 2, (y + ey) / 2, (z + ez) / 2], rot: [Math.acos(dy / ll), Math.atan2(dx, dz), 0, 'YXZ'] }); m.teil(new THREE.SphereGeometry(r0 * 1.35, 7, 4), ton(farbe, 1.12), { pos: [ex, ey, ez] });
    if (n > 0) for (let i = 0; i < 2; i++) ast(ex, ey, ez, l * 0.72, w * 0.7 + 0.5, n - 1, k + (i ? 1.5 : -1.2) + n);
  };
  for (let i = 0; i < 3; i++) ast(Math.sin(i * 2.1) * 0.1, 0, Math.cos(i * 2.1) * 0.1, 0.6, 0.35, 2, i * 2.1);
};

const rohre = (farbe) => (m) => { [[0, 0, 0.9, 0.2], [0.34, 0.1, 0.6, 0.16], [-0.3, 0.16, 0.7, 0.17], [0.05, -0.32, 0.5, 0.14], [0.1, 0.36, 0.38, 0.13]].forEach(([x, z, h, r]) => { m.teil(new THREE.CylinderGeometry(r, r * 0.7, h, 10), farbe, { pos: [x, h / 2, z], unten: 0.64 }); m.ring(r * 0.92, r * 0.22, ton(farbe, 1.2), [x, h, z], [PI / 2, 0, 0]); m.rund(r * 0.8, r * 0.8, 0.02, ton(farbe, 0.4), [x, h - 0.01, z]); }); };

export const DEKO = {
  baum: { bau: laubbaum('#62a84a', '#74b856', '#83c462'), kollision: { r: 0.38, h: 2.2 } },
  apfelbaum: { bau: (m) => { laubbaum('#5fa548', '#72b553', '#80c05f')(m); for (let i = 0; i < 9; i++) { const w = i * 2.4; m.kugel(0.13, '#e5483f', [Math.sin(w) * 1.15, 2.5 + (i % 4) * 0.33, Math.cos(w) * 1.15]); } }, kollision: { r: 0.38, h: 2.2 } },
  herbstbaum: { bau: laubbaum('#d98a3a', '#e8a54a', '#c96f34'), kollision: { r: 0.38, h: 2.2 } },
  waldbaum: { bau: (m) => { m.rund(0.42, 0.72, 6.4, '#5d4938', [0, 3.2, 0], undefined, 0.6); for (let i = 0; i < 5; i++) { const w = i * 1.26; m.teil(new THREE.SphereGeometry(0.5, 8, 6), '#54412f', { pos: [Math.sin(w) * 0.75, 0.15, Math.cos(w) * 0.75], rot: [0, w, 0], scale: [0.5, 0.7, 1.4] }); } blattKugel(m, 2.6, '#35684a', [0, 7.4, 0], [1, 0.75, 1]); blattKugel(m, 1.9, '#427a55', [1.5, 8.4, 0.5], [1, 0.8, 1]); blattKugel(m, 1.7, '#3b7050', [-1.5, 8.1, -0.5], [1, 0.8, 1]); }, kollision: { r: 0.62, h: 6 } },
  tanne: { bau: nadelbaum('#3f7d5a'), kollision: { r: 0.32, h: 2 } },
  schneetanne: { bau: nadelbaum('#3f7462', true), kollision: { r: 0.32, h: 2 } },
  palme: {
    bau: (m) => {
      let x = 0, y = 0;
      for (let i = 0; i < 7; i++) { const nx = x + 0.05 + i * 0.045, ny = y + 0.62; m.balken([x, y, 0], [nx, ny, 0], 0.32 - i * 0.022, i % 2 ? '#b98a58' : '#a87a4b', 0.3 - i * 0.02, true); x = nx; y = ny; }
      for (let i = 0; i < 8; i++) { const w = i / 8 * PI * 2; for (let j = 0; j < 4; j++) { const q = 0.3 + j * 0.52, h = y + 0.22 - j * j * 0.13; m.teil(new THREE.SphereGeometry(0.4, 7, 5), ton('#4fa84c', 1.08 - j * 0.06), { pos: [x + Math.sin(w) * q, h, Math.cos(w) * q], rot: [0, w, 0], scale: [0.62 - j * 0.1, 0.13, 0.9] }); } }
      for (let i = 0; i < 3; i++) m.kugel(0.17, '#7a4f2c', [x + Math.sin(i * 2.1) * 0.22, y - 0.12, Math.cos(i * 2.1) * 0.22]);
    }, kollision: { r: 0.28, h: 3.6 },
  },
  mangobaum: { bau: (m) => { laubbaum('#3f8f46', '#4f9f4e', '#5cad55', '#7b5a3e')(m); for (let i = 0; i < 10; i++) { const w = i * 2.4; m.kugel(0.16, i % 2 ? '#ffb03a' : '#f58a34', [Math.sin(w) * 1.2, 2.35 + (i % 4) * 0.36, Math.cos(w) * 1.2], [0.85, 1.2, 0.85]); } }, kollision: { r: 0.38, h: 2.2 } },
  farn: { bau: (m) => { for (let i = 0; i < 9; i++) { const w = i / 9 * PI * 2; for (let j = 0; j < 3; j++) m.teil(new THREE.SphereGeometry(0.3, 6, 4), ton('#4c9a4a', 0.85 + j * 0.12), { pos: [Math.sin(w) * (0.15 + j * 0.24), 0.22 + j * 0.13 - j * j * 0.05, Math.cos(w) * (0.15 + j * 0.24)], rot: [-0.3, w, 0], scale: [0.36, 0.12, 0.8] }); } } },
  hibiskus: { bau: (m) => { blattKugel(m, 0.5, '#3f8f46', [0, 0.36, 0], [1.1, 0.8, 1]); for (let i = 0; i < 5; i++) { const w = i * 1.4; m.kugel(0.15, i % 2 ? '#ff5f7a' : '#ff8a5a', [Math.sin(w) * 0.42, 0.5 + (i % 3) * 0.1, Math.cos(w) * 0.42], [1, 0.6, 1]); m.kugel(0.05, '#ffe26a', [Math.sin(w) * 0.5, 0.56 + (i % 3) * 0.1, Math.cos(w) * 0.5]); } } },
  busch: { bau: (m) => { blattKugel(m, 0.62, '#5fa348', [0, 0.42, 0], [1, 0.85, 1]); blattKugel(m, 0.46, '#7dbb5b', [0.52, 0.34, 0.1]); blattKugel(m, 0.42, '#6fae50', [-0.42, 0.3, 0.25]); } },
  beerenbusch: { bau: (m) => { blattKugel(m, 0.62, '#4f9444', [0, 0.42, 0], [1, 0.85, 1]); blattKugel(m, 0.46, '#66a852', [0.5, 0.34, 0.1]); for (let i = 0; i < 9; i++) { const w = i * 2.4; m.kugel(0.07, '#d8435a', [Math.sin(w) * 0.52, 0.32 + (i % 4) * 0.13, Math.cos(w) * 0.52]); } } },
  stein: { bau: (m) => { m.brocken(0.62, '#a9a497', [0, 0.28, 0], [1.2, 0.75, 1], [0.2, 0.5, 0.1]); m.brocken(0.3, '#bcb7a9', [0.62, 0.12, 0.25], [1, 0.8, 1]); }, kollision: { r: 0.6, h: 0.62 } },
  brocken: { bau: (m) => { m.brocken(1.1, '#9d978a', [0, 0.6, 0], [1.1, 0.9, 1], [0.3, 0.4, 0.2]); m.brocken(0.6, '#b0aa9c', [1.0, 0.25, 0.3], [1, 0.8, 1]); }, kollision: { r: 1.1, h: 1.45 } },
  kristall: { bau: (m) => { for (let i = 0; i < 5; i++) { const w = i * 1.3, h = 0.8 + (i % 3) * 0.45; m.teil(new THREE.ConeGeometry(0.17, h, 5), i % 2 ? '#8fdcff' : '#c9f0ff', { pos: [Math.sin(w) * 0.25, h / 2, Math.cos(w) * 0.25], rot: [Math.cos(w) * 0.3, 0, -Math.sin(w) * 0.3], flach: true }); } } },
  margerite: { bau: blume('#ffffff', '#f7c948') }, mohn: { bau: blume('#ef5a4c', '#4a2b28') }, glockenblume: { bau: blume('#8a9cf0', '#fff2b0') }, tulpe: { bau: (m) => { m.rund(0.03, 0.035, 0.42, '#5f9e4c', [0, 0.21, 0]); m.kugel(0.13, '#f27aa0', [0, 0.5, 0], [0.85, 1.15, 0.85]); m.kegel(0.09, 0.14, '#f59ab6', [0, 0.62, 0]); } },
  sonnenblume: { bau: (m) => { m.rund(0.06, 0.09, 2.5, '#5c9a3c', [0, 1.25, 0], undefined, 0.72); for (const s of [1, -1]) m.teil(new THREE.SphereGeometry(0.4, 8, 5), '#6fb04a', { pos: [s * 0.34, 1.0 + s * 0.2, 0], rot: [0, 0, s * 0.4], scale: [1, 0.12, 0.55] }); m.rund(0.33, 0.33, 0.12, '#6b3f1f', [0, 2.62, 0.12], [PI / 2 - 0.25, 0, 0]); for (let i = 0; i < 13; i++) { const w = i / 13 * PI * 2; m.teil(new THREE.SphereGeometry(0.2, 7, 5), i % 2 ? '#ffd23f' : '#ffc02e', { pos: [Math.sin(w) * 0.46, 2.62 + Math.cos(w) * 0.45, 0.1 - Math.cos(w) * 0.1], rot: [-0.25, 0, -w], scale: [0.6, 1.15, 0.22] }); } }, kollision: { r: 0.12, h: 2.3 } },
  weizen: { bau: (m) => { for (let i = 0; i < 9; i++) { const w = i * 2.4, r = Math.sqrt(i / 9) * 0.42, h = 0.8 + (i % 3) * 0.12; m.kasten(0.03, h, 0.03, '#d9b44e', [Math.sin(w) * r, h / 2, Math.cos(w) * r]); m.teil(new THREE.SphereGeometry(0.07, 5, 5), '#f0cf6a', { pos: [Math.sin(w) * r, h + 0.1, Math.cos(w) * r], scale: [0.8, 2.2, 0.8] }); } } },
  schilf: { bau: (m) => { for (let i = 0; i < 6; i++) { const w = i * 2.4, r = 0.12 + (i % 3) * 0.12, h = 0.9 + (i % 3) * 0.3; m.rund(0.025, 0.035, h, '#6f9a44', [Math.sin(w) * r, h / 2, Math.cos(w) * r], [Math.cos(w) * 0.1, 0, -Math.sin(w) * 0.1]); if (i % 2) m.rund(0.06, 0.06, 0.26, '#6b4a2b', [Math.sin(w) * (r + 0.05), h, Math.cos(w) * (r + 0.05)]); } } },
  seerose: { bau: (m) => { m.teil(new THREE.CylinderGeometry(0.6, 0.55, 0.05, 16, 1, false, 0.3, PI * 2 - 0.6), '#5aa84a', { pos: [0, 0.02, 0] }); for (let i = 0; i < 7; i++) { const w = i / 7 * PI * 2; m.kugel(0.11, '#ffc4dc', [0.15 + Math.sin(w) * 0.13, 0.12, Math.cos(w) * 0.13], [0.7, 1.2, 0.7]); } m.kugel(0.07, '#ffe26a', [0.15, 0.16, 0]); } },
  pilz: { bau: (m) => { m.rund(0.09, 0.13, 0.4, '#f3e6d0', [0, 0.2, 0]); m.teil(new THREE.SphereGeometry(0.32, 14, 8, 0, PI * 2, 0, PI / 2), '#e2574a', { pos: [0, 0.34, 0], scale: [1, 0.8, 1] }); for (let i = 0; i < 6; i++) { const w = i * 2.4; m.kugel(0.05, '#fff6e6', [Math.sin(w) * 0.2, 0.52 - (i % 2) * 0.07, Math.cos(w) * 0.2], [1, 0.5, 1]); } } },
  leuchtpilz: { bau: (m) => { for (const [x, z, g] of [[0, 0, 1], [0.35, 0.15, 0.6], [-0.25, 0.25, 0.45]]) { m.rund(0.06 * g, 0.1 * g, 0.7 * g, '#d8f4e8', [x, 0.35 * g, z]); m.teil(new THREE.SphereGeometry(0.34 * g, 12, 7, 0, PI * 2, 0, PI / 2), '#7ff0d0', { pos: [x, 0.62 * g, z], scale: [1, 0.75, 1], unten: '#3fb8c8' }); } } },
  kelp: { bau: (m) => { for (let i = 0; i < 4; i++) { const w = i * 1.7, x = Math.sin(w) * 0.22, z = Math.cos(w) * 0.22, n = 5 + (i % 3); for (let j = 0; j < n; j++) { const bx = x + Math.sin(j * 0.8 + i) * 0.1, y = 0.1 + j * 0.42; m.teil(new THREE.CylinderGeometry(0.02, 0.025, 0.44, 4, 1, true), '#5a8f3c', { pos: [bx, y + 0.2, z] }); for (const s of [-1, 1]) m.teil(new THREE.SphereGeometry(0.2, 5, 3), ton(j % 2 ? '#5fc46a' : '#48b070', 0.8 + j * 0.05), { pos: [bx + s * 0.13, y + 0.28, z], rot: [0, j * 0.7 + i, s * -0.7], scale: [0.36, 1.25, 0.14] }); } } }, wind: 0.25 },
  koralle: { bau: koralle('#ff8a7a') }, korallelila: { bau: koralle('#b78af0') }, korallegelb: { bau: koralle('#ffc45a') },
  roehrenlila: { bau: rohre('#a86be0') }, roehrenpink: { bau: rohre('#ff7f9e') }, korallepink: { bau: koralle('#f25f8a') }, faecher: { bau: (m) => { for (let i = -4; i <= 4; i++) { const w = i * 0.22; m.balken([0, 0, 0], [Math.sin(w) * 1.1, Math.cos(w) * 1.25, 0], 0.07, '#ff8a5a', 0.07, true); } for (const r of [0.5, 0.8, 1.08]) m.teil(new THREE.TorusGeometry(r, 0.03, 5, 14, 1.8), '#ffa06a', { rot: [0, 0, PI / 2 - 0.9] }); } },
  riffstein: { bau: (m) => { m.teil(new THREE.IcosahedronGeometry(0.8, 2), '#6673b8', { pos: [0, 0.3, 0], scale: [1.2, 0.75, 1], unten: 0.7 }); m.teil(new THREE.IcosahedronGeometry(0.5, 2), '#7a68b0', { pos: [0.8, 0.15, 0.2], scale: [1.1, 0.8, 1], unten: 0.7 }); m.kugel(0.5, '#6fbf6a', [0, 0.72, 0], [1.3, 0.4, 1.1]); }, kollision: { r: 0.8, h: 0.85 } },
  anemone: { bau: (m) => { m.rund(0.3, 0.36, 0.3, '#c86aa0', [0, 0.15, 0]); for (let i = 0; i < 14; i++) { const w = i * 2.4, r = Math.sqrt(i / 14) * 0.3; m.teil(new THREE.SphereGeometry(0.06, 6, 5), i % 2 ? '#ffa8d0' : '#ff8ac0', { pos: [Math.sin(w) * r * 1.2, 0.48, Math.cos(w) * r * 1.2], rot: [Math.cos(w) * r, 0, -Math.sin(w) * r], scale: [1, 4, 1] }); } } },
  seestern: { bau: (m) => { for (let i = 0; i < 5; i++) { const w = i / 5 * PI * 2; m.kapsel(0.09, 0.26, '#ff9a5a', [Math.sin(w) * 0.18, 0.06, Math.cos(w) * 0.18], [PI / 2, 0, -w], [1, 1, 0.6]); } m.kugel(0.14, '#ffb070', [0, 0.07, 0], [1, 0.6, 1]); } },
  muschel: { bau: (m) => { m.teil(new THREE.SphereGeometry(0.3, 12, 6, 0, PI * 2, 0, PI / 2), '#ffd8c8', { pos: [0, 0, 0], scale: [1, 0.55, 0.85] }); for (let i = -2; i <= 2; i++) m.balken([0, 0.08, -0.2], [i * 0.11, 0.1, 0.22], 0.04, '#f5b8a8'); } },
  laterne: { bau: (m) => { m.rund(0.06, 0.09, 2.3, '#4a4440', [0, 1.15, 0]); m.rund(0.2, 0.2, 0.06, '#4a4440', [0, 0.03, 0]); m.kasten(0.34, 0.42, 0.34, '#ffe08a', [0, 2.5, 0]); for (const x of [-1, 1]) for (const z of [-1, 1]) m.kasten(0.05, 0.46, 0.05, '#4a4440', [x * 0.17, 2.5, z * 0.17]); m.teil(new THREE.ConeGeometry(0.34, 0.26, 4), '#4a4440', { pos: [0, 2.85, 0], rot: [0, PI / 4, 0], flach: true }); }, kollision: { r: 0.12, h: 2.6 } },
  holzlaterne: { bau: (m) => { m.balken([0, 0, 0], [0.05, 2.2, 0], 0.13, '#6b4a30', 0.13, true); m.balken([0.05, 2.1, 0], [0.6, 2.3, 0], 0.09, '#6b4a30', 0.09, true); m.kugel(0.21, '#ffd97a', [0.55, 1.95, 0], [1, 1.15, 1]); m.rund(0.13, 0.2, 0.07, '#6b4a30', [0.55, 2.2, 0]); }, kollision: { r: 0.1, h: 2.2 } },
  fass: { bau: (m) => { m.rund(0.36, 0.42, 0.5, '#c08a52', [0, 0.75, 0]); m.rund(0.42, 0.36, 0.5, '#c08a52', [0, 0.25, 0], undefined, 0.75); for (const y of [0.16, 0.5, 0.84]) m.rund(0.42, 0.42, 0.07, '#5d5a64', [0, y, 0]); }, kollision: { r: 0.42, h: 1 } },
  kiste: { bau: (m) => { m.kasten(0.9, 0.9, 0.9, '#c08a52', [0, 0.45, 0], undefined, 0.72); for (const x of [-1, 1]) for (const z of [-1, 1]) m.kasten(0.13, 0.94, 0.13, '#8f6238', [x * 0.42, 0.47, z * 0.42]); for (const y of [0.06, 0.88]) { for (const z of [-1, 1]) m.kasten(0.96, 0.13, 0.1, '#8f6238', [0, y, z * 0.44]); for (const x of [-1, 1]) m.kasten(0.1, 0.13, 0.96, '#8f6238', [x * 0.44, y, 0]); } }, kollision: { r: 0.6, h: 0.94 } },
  schneemann: { bau: (m) => { m.kugel(0.55, '#ffffff', [0, 0.48, 0], undefined, '#cddcf0'); m.kugel(0.38, '#ffffff', [0, 1.2, 0], undefined, '#dce8f6'); m.kugel(0.27, '#ffffff', [0, 1.72, 0]); m.kegel(0.06, 0.32, '#f28a2c', [0, 1.7, 0.36], [PI / 2, 0, 0]); for (const s of [-1, 1]) m.kugel(0.04, '#2e2a2a', [s * 0.1, 1.82, 0.22]); m.rund(0.24, 0.24, 0.3, '#3b3a44', [0, 2.05, 0]); m.rund(0.36, 0.36, 0.05, '#3b3a44', [0, 1.92, 0]); m.ring(0.27, 0.07, '#d8435a', [0, 1.5, 0], [PI / 2, 0, 0]); }, kollision: { r: 0.5, h: 1.9 } },
  pfosten: { bau: (m) => { m.rund(0.11, 0.14, 1.1, '#8a5f3e', [0, 0.55, 0], undefined, 0.7); m.rund(0.13, 0.13, 0.08, '#c89459', [0, 1.1, 0]); }, kollision: { r: 0.14, h: 1.1 } },
  neonpalme: { bau: (m) => { m.rund(0.09, 0.13, 2.6, '#5a4a8f', [0, 1.3, 0]); for (let i = 0; i < 7; i++) { const w = i / 7 * PI * 2; m.balken([0, 2.6, 0], [Math.sin(w) * 1.1, 2.75, Math.cos(w) * 1.1], 0.1, '#ff6fd0', 0.12); m.balken([Math.sin(w) * 1.1, 2.75, Math.cos(w) * 1.1], [Math.sin(w) * 1.6, 2.2, Math.cos(w) * 1.6], 0.08, '#ff9ae0', 0.1); } }, kollision: { r: 0.15, h: 2.5 } },
  strahler: { bau: (m) => { m.rund(0.07, 0.1, 3, '#3a4468', [0, 1.5, 0]); m.kugel(0.24, '#8ff6ff', [0, 3.1, 0]); m.ring(0.32, 0.04, '#ff7ad8', [0, 3.1, 0], [PI / 2, 0, 0]); }, kollision: { r: 0.12, h: 3 } },
  kohlkopf: { bau: (m) => { m.kugel(0.75, '#b9e287', [0, 0.5, 0], [1, 0.8, 1], 0.72); for (let i = 0; i < 7; i++) { const w = i * 0.9; m.teil(new THREE.SphereGeometry(0.7, 10, 7, 0, PI * 2, 0, PI * 0.5), i % 2 ? '#8fcb5e' : '#a2d870', { pos: [Math.sin(w) * 0.62, 0.16, Math.cos(w) * 0.62], rot: [Math.cos(w) * 0.9, 0, -Math.sin(w) * 0.9], scale: [1, 0.8, 1], unten: 0.75 }); } }, kollision: { r: 0.85, h: 1.05 } },
  radieschen: { bau: (m) => { m.kugel(0.55, '#e0406a', [0, 0.3, 0], [1, 0.9, 1], 0.8); m.kegel(0.16, 0.5, '#fbe3ea', [0, -0.3, 0], [PI, 0, 0]); for (let i = 0; i < 5; i++) { const w = i * 1.26; m.teil(new THREE.SphereGeometry(0.34, 8, 5), '#6fb04a', { pos: [Math.sin(w) * 0.26, 1.1, Math.cos(w) * 0.26], rot: [Math.cos(w) * 0.4, 0, -Math.sin(w) * 0.4], scale: [0.5, 1.6, 0.3] }); } }, kollision: { r: 0.5, h: 0.75 } },
  tomatenbusch: { bau: (m) => { m.rund(0.06, 0.08, 3.2, '#a0703f', [0, 1.6, 0]); m.rund(0.08, 0.1, 2.9, '#5c9a3c', [0.12, 1.45, 0]); for (let i = 0; i < 9; i++) { const w = i * 2.2, y = 0.5 + i * 0.32; m.teil(new THREE.SphereGeometry(0.4, 8, 5), i % 2 ? '#6fb04a' : '#5fa040', { pos: [Math.sin(w) * 0.42, y, Math.cos(w) * 0.42], rot: [0, w, 0], scale: [0.5, 0.16, 1] }); if (i % 2) m.kugel(0.24, '#e2402f', [Math.sin(w + 1.4) * 0.36, y, Math.cos(w + 1.4) * 0.36], undefined, 0.75); } }, kollision: { r: 0.18, h: 3 } },
  salat: { bau: (m) => { for (let i = 0; i < 10; i++) { const w = i * 0.63, k = i % 2; m.teil(new THREE.SphereGeometry(0.42, 9, 6, 0, PI * 2, 0, PI * 0.5), k ? '#8fd05a' : '#74b948', { pos: [Math.sin(w) * 0.34, 0.12, Math.cos(w) * 0.34], rot: [Math.cos(w) * 0.8, 0, -Math.sin(w) * 0.8], scale: [1, 0.9, 1] }); } m.kugel(0.3, '#b9e27a', [0, 0.32, 0]); } },
  moehre: { bau: (m) => { m.kegel(0.5, 1.7, '#f08a34', [0, -0.35, 0], [PI, 0, 0]); m.kugel(0.5, '#f59a44', [0, 0.45, 0], [1, 0.45, 1]); for (let i = 0; i < 6; i++) { const w = i * 1.05; m.teil(new THREE.SphereGeometry(0.3, 7, 5), '#5fae48', { pos: [Math.sin(w) * 0.25, 1.05, Math.cos(w) * 0.25], rot: [Math.cos(w) * 0.35, 0, -Math.sin(w) * 0.35], scale: [0.45, 1.7, 0.45] }); } }, kollision: { r: 0.45, h: 0.7 } },
};

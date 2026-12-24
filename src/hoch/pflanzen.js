// Pflanzen der Welten in schöner: gleiche Größe und gleicher Platz wie in src/game/deko.js, aber mit echten Blättern, Wedeln und
// Blüten. Wer hier fehlt, sieht am Laptop aus wie in deko.js. Kollision steht nur dort.
import * as THREE from 'three';
import { ton } from '../game/maler.js';
import { kohl, salat, grossblatt, wedel, bluete, stamm } from './gemuese.js';

const PI = Math.PI;
const frucht = (m, r, f, pos, scale, unten) => m.teil(new THREE.SphereGeometry(r, r > 0.3 ? 20 : 12, r > 0.3 ? 14 : 8), f, { pos, scale, unten, art: 'frucht' });

export const PFLANZEN = {
  kohlkopf: (m) => kohl(m, { r: 0.86, h: 1.12, fein: 0.72 }), salat: (m) => salat(m),
  urwaldriese(m) {
    stamm(m, 0.6, 0.86, 11, '#9c7250', { n: 6 }); const K = ['#4c9f46', '#5cb04c', '#6cbf54', '#80cc5c']; for (let i = 0; i < 7; i++) { const w = i * 2.4, q = i ? 1.7 + (i % 3) * 0.9 : 0; m.teil(new THREE.SphereGeometry(2.1 - (i % 3) * 0.25, 12, 8), K[i % 4], { pos: [Math.sin(w) * q, 11 + (i % 4) * 0.8 - q * 0.2, Math.cos(w) * q], scale: [1.2, 0.66, 1.2], unten: 0.6 }); }
    for (let i = 0; i < 7; i++) { const w = i * 1.7, q = 2 + (i % 3) * 0.6, l = 2.5 + (i % 4) * 1.1, x = Math.sin(w) * q, z = Math.cos(w) * q; m.rund(0.03, 0.03, l, '#6a8a3c', [x, 10.4 - l / 2, z]); for (let j = 0; j < l * 1.1; j++) grossblatt(m, x, 10.2 - j * 0.86, z, j * 2.4 + i, 0.44, j % 2 ? '#7cc050' : '#5fa548', 0.3, { breit: 0.36, steig: 0.05, haengt: 0.6, paare: 0 }); }
  },
  waldriese(m) {
    stamm(m, 0.58, 0.92, 10, '#9c6e49', { n: 7, weit: 2.0, dreh: 1 }); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) m.kugel(0.3 - j * 0.05, j % 2 ? '#7fb544' : '#93c44e', [Math.sin(i * 1.4 + j * 0.35) * (0.86 - i * 0.03), 0.8 + i * 1.3 + j * 0.1, Math.cos(i * 1.4 + j * 0.35) * (0.86 - i * 0.03)], [1, 0.36, 1]);
    for (const [w, y] of [[0.6, 7], [2.8, 7.8], [4.6, 6.4]]) m.balken([0, y, 0], [Math.sin(w) * 2.6, y + 2.2, Math.cos(w) * 2.6], 0.4, '#9c6e49', 0.4, true); const K = ['#4f9440', '#63a848', '#7dbb50', '#9ccc5a']; for (let i = 0; i < 9; i++) { const w = i * 2.4, q = i ? 1.5 + (i % 3) * 0.95 : 0; m.teil(new THREE.SphereGeometry(2.2 - (i % 3) * 0.28, 11, 7), K[(i * 3) % 4], { pos: [Math.sin(w) * q, 9.8 + (i % 4) * 0.8 - q * 0.2, Math.cos(w) * q], scale: [1.2, 0.7, 1.2], unten: 0.72 }); }
  },
  bananenstaude(m) {
    m.rund(0.13, 0.24, 1.3, '#a9bb62', [0, 0.6, 0], undefined, 0.7); for (let i = 0; i < 4; i++) m.rund(0.17 - i * 0.012, 0.2 - i * 0.012, 0.3, i % 2 ? '#94aa50' : '#b7c673', [0, 0.25 + i * 0.27, 0]);
    for (let i = 0; i < 9; i++) { const w = i * 0.7 + (i % 2) * 0.2, hoch = i % 3 === 0; grossblatt(m, 0, 1.1, 0, w, hoch ? 1.75 : 2.0, ['#5cb04c', '#84c95a', '#4f9f45'][i % 3], 0.8, { breit: 0.16, steig: hoch ? 0.85 : 0.5, haengt: hoch ? 0.35 : 0.62, mulde: 0.55, ader: '#d6eea0', paare: 5 }); }
  },
  grossblatt(m) {
    for (let i = 0; i < 9; i++) { const w = i * 0.7 + (i % 2) * 0.2, l = 0.34 + (i % 3) * 0.13, h = 0.42 + (i % 3) * 0.16, x = Math.sin(w) * l, z = Math.cos(w) * l; m.balken([0, 0, 0], [x * 0.6, h * 0.72, z * 0.6], 0.045, '#7fa64c', 0.045); m.balken([x * 0.6, h * 0.72, z * 0.6], [x, h, z], 0.04, '#7fa64c', 0.04); grossblatt(m, x * 0.9, h, z * 0.9, w, 0.95 + (i % 3) * 0.12, i % 2 ? '#56ab4a' : '#6cbf54', 0.7, { paare: 4, breit: 0.38, steig: 0.12, haengt: 0.34, mulde: 0.3 }); }
  },
  helikonie(m) {
    for (let i = 0; i < 6; i++) { const w = i * 1.05; grossblatt(m, Math.sin(w) * 0.06, 0.06, Math.cos(w) * 0.06, w, 1.15 + (i % 2) * 0.2, i % 2 ? '#58ac4a' : '#74c256', 0.7, { paare: 3, breit: 0.17, steig: 1.0, haengt: 0.4, mulde: 0.5 }); }
    for (let k = 0; k < 2; k++) { const x = k ? 0.16 : -0.12, h = k ? 1.05 : 1.35; m.rund(0.022, 0.03, h, '#8fae4c', [x, h / 2, 0]); for (let j = 0; j < 5; j++) { const s = j % 2 ? 1 : -1; m.teil(new THREE.ConeGeometry(0.075, 0.36, 9), j % 2 ? '#ff8a3a' : '#ee3350', { pos: [x + s * 0.13, h - 0.42 + j * 0.11, 0], rot: [0, 0, -s * 0.95], scale: [1, 1, 0.6], art: 'frucht' }); m.kugel(0.03, '#ffe26a', [x + s * 0.27, h - 0.31 + j * 0.11, 0]); } }
  },
  kelp(m) { for (let i = 0; i < 5; i++) { const w = i * 1.7, l = 2.2 + (i % 3) * 0.45; wedel(m, Math.sin(w) * 0.2, 0, Math.cos(w) * 0.2, w, l, { steil: 1.52, haengt: i % 2 ? 0.35 : -0.25, paare: 7, fieder: 0.5, breit: 0.25, farbe: ['#8ee07a', '#62cf8e', '#b4e87a'][i % 3], rippe: '#a8c85a', faellt: -0.35 }); } },
  anemone(m) { m.rund(0.26, 0.36, 0.34, '#c86aa0', [0, 0.17, 0]); m.kugel(0.26, '#e58abb', [0, 0.33, 0], [1, 0.35, 1]); for (let i = 0; i < 11; i++) { const w = i * 2.4, r = Math.sqrt((i + 0.5) / 11) * 0.26, s = Math.sin(w), c = Math.cos(w), n = r * 1.5; m.balken([s * r, 0.36, c * r], [s * (r + n * 0.22), 0.62, c * (r + n * 0.22)], 0.075, i % 2 ? '#ff9ccb' : '#ff84bb', 0.075, true); m.balken([s * (r + n * 0.22), 0.6, c * (r + n * 0.22)], [s * (r + n * 0.6), 0.8, c * (r + n * 0.6)], 0.06, i % 2 ? '#ffb4d8' : '#ff9ccb', 0.06, true); m.kugel(0.05, '#ffe0f0', [s * (r + n * 0.62), 0.82, c * (r + n * 0.62)]); } },
  farn(m) { for (let i = 0; i < 11; i++) wedel(m, 0, 0.02, 0, i / 11 * PI * 2 + (i % 2) * 0.15, 0.85 + (i % 3) * 0.14, { steil: 1.1 - (i % 2) * 0.35, haengt: 1.5, paare: 11, fieder: 0.2, breit: 0.026, farbe: ton('#58a84a', 0.88 + (i % 3) * 0.12), rippe: '#7fa64c', faellt: 0.2 }); },
  palme(m) {
    let x = 0, y = 0; for (let i = 0; i < 7; i++) { const nx = x + 0.05 + i * 0.045, ny = y + 0.62; m.balken([x, y, 0], [nx, ny, 0], 0.32 - i * 0.022, i % 2 ? '#b98a58' : '#a87a4b', 0.3 - i * 0.02, true); m.teil(new THREE.TorusGeometry(0.165 - i * 0.012, 0.026, 6, 14), '#8f6640', { pos: [nx, ny, 0], rot: [PI / 2, 0, 0] }); x = nx; y = ny; }
    for (let i = 0; i < 12; i++) wedel(m, x, y + 0.05, 0, i / 12 * PI * 2 + (i % 2) * 0.12, 2.15 + (i % 3) * 0.22, { steil: [0.95, 0.4, 0.05][i % 3], haengt: [1.75, 1.5, 1.2][i % 3], paare: 15, fieder: 0.62, breit: 0.05, farbe: ['#6cc258', '#4faa4c', '#419544'][i % 3], faellt: 0.55 });
    m.kugel(0.2, '#8ab554', [x, y + 0.04, 0], [1, 0.8, 1]); for (let i = 0; i < 3; i++) m.kugel(0.17, '#7a4f2c', [x + Math.sin(i * 2.1) * 0.22, y - 0.12, Math.cos(i * 2.1) * 0.22]);
  },
  hibiskus(m) {
    m.kugel(0.5, '#3f8f46', [0, 0.36, 0], [1.1, 0.8, 1]); for (let i = 0; i < 6; i++) { const w = i * 1.12 + 0.3, h = 0.44 + (i % 3) * 0.15, q = 0.56 - (i % 3) * 0.09, x = Math.sin(w) * q, z = Math.cos(w) * q, dx = Math.sin(w), dz = Math.cos(w); bluete(m, x, h, z, 0.2, ['#ff4f6e', '#ff8a4a', '#ff6f9c'][i % 3], { n: 5, breit: 0.46, auf: 0.55, kipp: 0.75, dreh: w }); m.balken([x, h, z], [x + dx * 0.15, h + 0.13, z + dz * 0.15], 0.022, '#ffe27a', 0.022, true); m.kugel(0.03, '#ffd23f', [x + dx * 0.16, h + 0.14, z + dz * 0.16]); }
  },
  sonnenblume(m) {
    m.rund(0.055, 0.09, 2.5, '#6aa543', [0, 1.25, 0], undefined, 0.72); for (const [y, w, l] of [[0.55, 1.4, 0.72], [0.95, 4.4, 0.78], [1.5, 2.6, 0.62]]) grossblatt(m, 0, y, 0, w, l, '#6fb04a', 0.6, { breit: 0.36, steig: 0.32, haengt: 0.5 });
    const K = PI / 2 - 0.25, y = 2.62, z = 0.1; bluete(m, 0, y, z - 0.02, 0.5, '#f7a91e', { n: 12, breit: 0.2, auf: 0.1, kipp: K, versatz: 0.5, fein: [5, 2], spitz: 0.58, falte: 0.2 }); bluete(m, 0, y, z + 0.02, 0.52, '#ffd02f', { n: 12, breit: 0.205, auf: 0.26, kipp: K, fein: [5, 2], spitz: 0.58, falte: 0.2 });
    m.teil(new THREE.SphereGeometry(0.3, 14, 5, 0, PI * 2, 0, PI / 2), '#5d3518', { pos: [0, y - 0.015, z + 0.02], rot: [K, 0, 0], scale: [1, 0.42, 1], art: 'erde' }); m.teil(new THREE.TorusGeometry(0.27, 0.045, 5, 16), '#8a5324', { pos: [0, y, z + 0.055], rot: [-0.25, 0, 0], art: 'erde' }); m.kugel(0.13, '#5f9a3e', [0, y - 0.03, z - 0.08], [2.5, 2.5, 0.6]); bluete(m, 0, y - 0.02, z - 0.06, 0.4, '#7cb04a', { n: 9, breit: 0.3, auf: 0.02, kipp: K, versatz: 0.3, fein: [3, 1] });
  },
  seerose(m) {
    m.teil(new THREE.CylinderGeometry(0.6, 0.52, 0.045, 26, 1, false, 0.3, PI * 2 - 0.6), '#5fae4c', { pos: [0, 0.02, 0], art: 'blatt' }); m.teil(new THREE.TorusGeometry(0.585, 0.022, 6, 28, PI * 2 - 0.6), '#8fcf6a', { pos: [0, 0.045, 0], rot: [PI / 2, 0, PI / 2 - 0.3 - (PI * 2 - 0.6)], art: 'blatt' });
    bluete(m, 0.12, 0.06, 0, 0.26, '#ffb3d2', { n: 9, breit: 0.24, auf: 0.7 }); bluete(m, 0.12, 0.08, 0, 0.19, '#ffe0ee', { n: 7, breit: 0.26, auf: 1.2, versatz: 0.4 }); m.kugel(0.055, '#ffd84a', [0.12, 0.15, 0]);
  },
  tomatenbusch(m) {
    m.rund(0.05, 0.07, 3.2, '#b07f4a', [0, 1.6, 0]); m.rund(0.05, 0.08, 2.9, '#6aa843', [0.12, 1.45, 0]); for (let i = 0; i < 11; i++) { const w = i * 2.2, y = 0.4 + i * 0.26; grossblatt(m, 0.08, y, 0, w, 0.78, i % 2 ? '#74b84c' : '#5fa442', 0.6, { breit: 0.3, steig: 0.3, haengt: 0.55 }); }
    for (let i = 1; i < 10; i += 2) { const w = i * 2.2 + 1.4, y = 0.5 + i * 0.3, x = Math.sin(w) * 0.36, z = Math.cos(w) * 0.36; frucht(m, 0.24, i % 4 === 1 ? '#e8402c' : '#f0562e', [x, y, z], [1.05, 0.92, 1.05], 0.78); bluete(m, x, y + 0.2, z, 0.14, '#5c9a3c', { n: 5, breit: 0.22, auf: 0.1, fein: [3, 1] }); m.balken([x, y + 0.2, z], [0.1, y + 0.36, 0], 0.03, '#5c9a3c', 0.03); }
  },
  radieschen(m) { frucht(m, 0.55, '#e63a68', [0, 0.3, 0], [1, 0.9, 1], '#f7b8c8'); m.kegel(0.16, 0.5, '#fbe3ea', [0, -0.3, 0], [PI, 0, 0]); for (let i = 0; i < 6; i++) grossblatt(m, 0, 0.72, 0, i * 1.05, 1.0, i % 2 ? '#74b84c' : '#8ccb58', 0.8, { breit: 0.2, steig: 1.0, haengt: 0.45 }); },
  moehre(m) {
    m.teil(new THREE.ConeGeometry(0.5, 1.7, 18), '#f08a34', { pos: [0, -0.35, 0], rot: [PI, 0, 0], art: 'frucht' }); frucht(m, 0.5, '#f79a42', [0, 0.45, 0], [1, 0.45, 1]); for (const y of [0.1, 0.28]) m.teil(new THREE.TorusGeometry(0.47 + (y - 0.28) * 0.25, 0.016, 5, 20, 4), '#d8702a', { pos: [0, y, 0], rot: [PI / 2, 0, y * 9] });
    for (let i = 0; i < 7; i++) wedel(m, 0, 0.6, 0, i * 0.9, 0.95 + (i % 2) * 0.2, { steil: 1.4 - (i % 3) * 0.2, haengt: 1.0, paare: 8, fieder: 0.2, breit: 0.035, farbe: i % 2 ? '#5fae48' : '#7cc458', rippe: '#7fb04a', faellt: 0.1 });
  },
};

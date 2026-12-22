// Gelände des Mühlenhofs: Wiese, Teich mit Insel, Bach, Mühlenhügel, Hügel am Rand.
// Die Höhe ist eine Rechenformel (hoehe(x, z)), daraus entstehen das sichtbare Gelände, die bemalte
// Bodentextur und das Wasser. Die Kollision fragt dieselbe Formel ab (engine/collision.js, "fn").
// Alle Maße kommen aus content/level1.json.
import * as THREE from 'three';
import { STIL } from '../engine/stil.js';

const FLAECHE = 128;      // Kantenlänge des sichtbaren Geländes (Meter)
const RASTER = 224;       // Unterteilungen des Geländes
const BILD = 4096;        // Bodentextur in Pixeln (mit ?q=low 1024)

// weicher Übergang: 0 bei a, 1 bei b (geht auch mit a > b)
export const glatt = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function abstandLinie(px, pz, punkte) {
  let best = Infinity;
  for (let i = 0; i < punkte.length - 1; i++) {
    const ax = punkte[i][0], az = punkte[i][1], bx = punkte[i + 1][0], bz = punkte[i + 1][1];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(px - ax - dx * t, pz - az - dz * t);
    if (d < best) best = d;
  }
  return best;
}

// Macht aus einem eckigen Linienzug eine Folge kurzer Stücke, die weich durch die Ecken schwingt
function rundeLinie(p, stuecke = 5) {
  const aus = [p[0]];
  let von = p[0];
  for (let i = 1; i < p.length - 1; i++) {
    const ecke = p[i], n = p[i + 1], bis = i === p.length - 2 ? n : [(ecke[0] + n[0]) / 2, (ecke[1] + n[1]) / 2];
    for (let k = 1; k <= stuecke; k++) {
      const t = k / stuecke, u = 1 - t;
      aus.push([0, 1].map((a) => u * u * von[a] + 2 * u * t * ecke[a] + t * t * bis[a]));
    }
    von = bis;
  }
  return aus;
}

function zufall(saat) { // immer dieselbe Zufallsfolge, damit der Hof bei jedem Start gleich aussieht
  let a = saat >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function createGelaende(level, scene, { low = false } = {}) {
  const T = level.teich, I = level.insel, G = level.groesse;
  // Neuer Look: Der Bach schwingt in Bögen statt in Knicken. Bett, Wasser und Ufer folgen derselben Linie.
  const B = STIL.schick ? { ...level.bach, punkte: rundeLinie(level.bach.punkte) } : level.bach;
  const wasserY = T.wasserY;
  // Das Ufer ist kein glattes Oval, sondern leicht gewellt
  const ufer = (w) => 1 + 0.07 * Math.sin(3 * w + 1.3) + 0.045 * Math.sin(5 * w + 0.4) + 0.03 * Math.sin(8 * w + 2);
  function teichMass(x, z) { // 0 in der Mitte, 1 am Ufer
    const dx = (x - T.x) / T.rx, dz = (z - T.z) / T.rz;
    return Math.hypot(dx, dz) / ufer(Math.atan2(dz, dx));
  }

  // Neuer Look: Am westlichen Ende des Bachs steht eine Felskante mit Wasserfall. Davor bleibt das Tal flach.
  // Das liegt außerhalb der Spielfläche, an den Wegen der Figuren ändert sich nichts.
  const F = STIL.schick ? level.wasserfall : null;

  function hoehe(x, z) {
    let h = 0;
    for (const hg of level.huegel || []) h += hg.hoehe * glatt(hg.radius, hg.radius * 0.35, Math.hypot(x - hg.x, z - hg.z));
    const r = Math.hypot(x, z);
    if (r > G + 4) h += glatt(G + 4, G + 30, r) * (7 + 2.5 * Math.sin(x * 0.11 + 1) * Math.cos(z * 0.13));
    const zumBach = abstandLinie(x, z, B.punkte);
    let bach = -B.tiefe * glatt(B.breite / 2 + 0.5, B.breite / 2 - 0.7, zumBach);
    if (F && x < -30) {
      const hinten = glatt(F.x + 0.5, F.x - 1.3, x), quer = Math.abs(z - F.z);
      h *= 1 - glatt(7.5, 3, zumBach) * (1 - hinten);
      h += F.hoehe * hinten * glatt(16, 6, quer) * (0.92 + 0.08 * Math.sin(z * 0.9));
      bach *= 1 - hinten;
    }
    const teich = -T.tiefe * glatt(1.0, 0.72, teichMass(x, z));
    h += Math.min(bach, teich);
    const di = Math.hypot(x - I.x, z - I.z);
    if (di < I.radius + 1.6) h = Math.max(h, I.hoehe - (I.hoehe + T.tiefe) * glatt(I.radius, I.radius + 1.6, di));
    return h;
  }
  // Wie tief das Wasser an einer Stelle ist (0 = trocken)
  const wasserTiefe = (x, z) => Math.max(0, wasserY - hoehe(x, z));

  // ---------------------------------------------------------------- Bodentextur
  const cv = document.createElement('canvas');
  cv.width = cv.height = low ? 1024 : BILD;
  const c = cv.getContext('2d');
  const px = cv.width / FLAECHE;
  const X = (x) => (x + FLAECHE / 2) * px, Z = (z) => (z + FLAECHE / 2) * px;
  const rnd = zufall(7);
  c.fillStyle = '#7ab353';
  c.fillRect(0, 0, cv.width, cv.height);
  // fleckige Wiese
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * cv.width, y = rnd() * cv.height, r = (1.2 + rnd() * 4.5) * px;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    const hell = rnd() > 0.5;
    g.addColorStop(0, hell ? 'rgba(160,214,104,0.16)' : 'rgba(92,158,66,0.16)');
    g.addColorStop(1, hell ? 'rgba(160,214,104,0)' : 'rgba(92,158,66,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Schnee von Rotpelz: liegt im Norden und Osten auf den Hügeln und kriecht in die Wiese
  for (let i = 0; i < 520; i++) {
    const w = rnd() * Math.PI * 2, d = G + 1 + rnd() * 34;
    const x = Math.cos(w) * d, z = Math.sin(w) * d;
    const nordost = Math.max(0, (x - z) / (Math.hypot(x, z) * 1.414)); // 1 genau im Nordosten
    if (nordost < 0.25 + rnd() * 0.45) continue;
    const r = (2.5 + rnd() * 6) * px, g = c.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r);
    g.addColorStop(0, 'rgba(250,253,255,0.85)'); g.addColorStop(0.6, 'rgba(240,248,255,0.5)'); g.addColorStop(1, 'rgba(240,248,255,0)');
    c.fillStyle = g;
    c.fillRect(X(x) - r, Z(z) - r, r * 2, r * 2);
  }
  for (let i = 0; i < 46; i++) { // erste Schneeflecken auf der Wiese im Nordosten
    const x = 14 + rnd() * 18, z = -31 + rnd() * 16;
    if (x - z < 38 + rnd() * 6) continue;
    const r = (0.6 + rnd() * 1.6) * px, g = c.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r);
    g.addColorStop(0, 'rgba(250,253,255,0.9)'); g.addColorStop(1, 'rgba(240,248,255,0)');
    c.fillStyle = g;
    c.fillRect(X(x) - r, Z(z) - r, r * 2, r * 2);
  }
  // Gemüsebeet
  if (level.garten) {
    const g = level.garten;
    c.fillStyle = '#8b6240';
    c.beginPath(); c.roundRect(X(g.x - g.breite / 2), Z(g.z - g.tiefe / 2), g.breite * px, g.tiefe * px, 0.6 * px); c.fill();
    c.strokeStyle = 'rgba(92,60,36,0.55)'; c.lineWidth = 0.22 * px;
    for (let zz = g.z - g.tiefe / 2 + 0.8; zz < g.z + g.tiefe / 2; zz += 1.0) { c.beginPath(); c.moveTo(X(g.x - g.breite / 2 + 0.4), Z(zz)); c.lineTo(X(g.x + g.breite / 2 - 0.4), Z(zz)); c.stroke(); }
  }
  // Felder im neuen Look: Erde unter Weizen und Lavendel
  if (STIL.schick) for (const f of level.felder || []) {
    c.fillStyle = f.art === 'weizen' ? '#b08a4c' : '#8a6a48';
    c.beginPath(); c.roundRect(X(f.x - f.breite / 2), Z(f.z - f.tiefe / 2), f.breite * px, f.tiefe * px, 1.1 * px); c.fill();
  }
  // Wege aus hellem Sand, mit weichem Rand
  c.lineCap = 'round'; c.lineJoin = 'round';
  const zieheLinie = (punkte) => {
    c.beginPath();
    if (STIL.schick && punkte.length > 2) { // neuer Look: weiche Kurven statt Ecken
      c.moveTo(X(punkte[0][0]), Z(punkte[0][1]));
      for (let i = 1; i < punkte.length - 1; i++) {
        const p = punkte[i], n = punkte[i + 1], ende = i === punkte.length - 2;
        c.quadraticCurveTo(X(p[0]), Z(p[1]), X(ende ? n[0] : (p[0] + n[0]) / 2), Z(ende ? n[1] : (p[1] + n[1]) / 2));
      }
      c.stroke();
      return;
    }
     punkte.forEach((p, i) => (i ? c.lineTo(X(p[0]), Z(p[1])) : c.moveTo(X(p[0]), Z(p[1])))); c.stroke(); };
  for (const [farbe, plus] of [['rgba(196,176,120,0.55)', 0.7], ['#e4d2a0', 0]]) {
    c.strokeStyle = farbe;
    for (const w of level.wege || []) { c.lineWidth = (w.breite + plus) * px; zieheLinie(w.punkte); }
  }
  for (let i = 0; i < 2600; i++) { // Kiesel auf den Wegen
    const w = level.wege[Math.floor(rnd() * level.wege.length)], k = Math.floor(rnd() * (w.punkte.length - 1)), t = rnd();
    const x = w.punkte[k][0] + (w.punkte[k + 1][0] - w.punkte[k][0]) * t + (rnd() - 0.5) * w.breite * 0.8;
    const z = w.punkte[k][1] + (w.punkte[k + 1][1] - w.punkte[k][1]) * t + (rnd() - 0.5) * w.breite * 0.8;
    c.fillStyle = rnd() > 0.5 ? 'rgba(255,246,214,0.45)' : 'rgba(176,152,104,0.3)';
    c.beginPath(); c.arc(X(x), Z(z), (0.025 + rnd() * 0.04) * px, 0, 7); c.fill();
  }
  // Bach: Sandufer, dann Bachbett
  c.strokeStyle = '#d9c68e'; c.lineWidth = (B.breite + 1.5) * px; zieheLinie(B.punkte);
  c.strokeStyle = '#6fb4cf'; c.lineWidth = (B.breite - 0.3) * px; zieheLinie(B.punkte);
  // Teich: Sandstrand, dann Teichgrund von hell (flach) nach dunkel (tief)
  const teichForm = (mass) => {
    c.beginPath();
    for (let i = 0; i <= 96; i++) {
      const w = (i / 96) * Math.PI * 2, f = ufer(w) * mass;
      const x = T.x + Math.cos(w) * T.rx * f, z = T.z + Math.sin(w) * T.rz * f;
      if (i) c.lineTo(X(x), Z(z)); else c.moveTo(X(x), Z(z));
    }
    c.closePath();
  };
  c.fillStyle = '#dccb92'; teichForm(1.1); c.fill();
  c.fillStyle = '#e9dcab'; teichForm(1.03); c.fill();
  const tg = c.createRadialGradient(X(T.x), Z(T.z), 0, X(T.x), Z(T.z), T.rx * px);
  tg.addColorStop(0, '#2f79ad'); tg.addColorStop(0.55, '#4795c2'); tg.addColorStop(1, '#8cc9dc');
  c.fillStyle = tg; teichForm(0.95); c.fill();
  // Insel
  c.fillStyle = '#e3d39c'; c.beginPath(); c.arc(X(I.x), Z(I.z), (I.radius + 0.9) * px, 0, 7); c.fill();
  c.fillStyle = '#86c25a'; c.beginPath(); c.arc(X(I.x), Z(I.z), (I.radius - 0.1) * px, 0, 7); c.fill();

  if (F) { // hinter der Kante ist wieder Wiese
    c.fillStyle = '#7ab353';
    c.fillRect(X(-FLAECHE / 2), Z(F.z - 5), X(F.x - 1.2) - X(-FLAECHE / 2), 10 * px);
  }
  // Farbe des Bodens zum Nachschlagen (Gras nimmt sie an), auf ein Achtel verkleinert
  let farbeBei = null;
  if (STIL.schick) {
    const k = document.createElement('canvas'), N = k.width = k.height = 640, kc = k.getContext('2d', { willReadFrequently: true });
    kc.imageSmoothingQuality = 'high';
    kc.drawImage(cv, 0, 0, N, N);
    const daten = kc.getImageData(0, 0, N, N).data, farbe = new THREE.Color();
    farbeBei = (x, z) => {
      const i = Math.max(0, Math.min(N - 1, Math.floor((x / FLAECHE + 0.5) * N))), j = Math.max(0, Math.min(N - 1, Math.floor((z / FLAECHE + 0.5) * N))), o = (j * N + i) * 4;
      return farbe.setRGB(daten[o] / 255, daten[o + 1] / 255, daten[o + 2] / 255, THREE.SRGBColorSpace);
    };
  }

  const textur = new THREE.CanvasTexture(cv);
  textur.colorSpace = THREE.SRGBColorSpace;
  textur.anisotropy = 8;

  // ---------------------------------------------------------------- Gelände
  const geo = new THREE.PlaneGeometry(FLAECHE, FLAECHE, low ? 128 : RASTER, low ? 128 : RASTER);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, hoehe(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  const boden = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: textur, roughness: 0.95, metalness: 0 }));
  boden.name = 'gelaende';
  boden.receiveShadow = true;
  scene.add(boden);

  // ---------------------------------------------------------------- Wasser
  // Eine Fläche auf Wasserhöhe. Wo das Gelände höher liegt, verdeckt es sie von selbst.
  const wx0 = -46, wx1 = T.x + T.rx * 1.25, wz0 = T.z - T.rz * 1.3, wz1 = T.z + T.rz * 1.3 + (STIL.schick ? 1.6 : 0); // bis über das südliche Bachufer
  const tb = 384, th = 160, tiefen = new Uint8Array(tb * th);
  for (let j = 0; j < th; j++) for (let i = 0; i < tb; i++) {
    const x = wx0 + ((i + 0.5) / tb) * (wx1 - wx0), z = wz1 - ((j + 0.5) / th) * (wz1 - wz0);
    tiefen[j * tb + i] = Math.round(255 * Math.min(1, wasserTiefe(x, z) / 1.4));
  }
  const tiefenBild = new THREE.DataTexture(tiefen, tb, th, THREE.RedFormat, THREE.UnsignedByteType);
  tiefenBild.magFilter = tiefenBild.minFilter = THREE.LinearFilter;
  tiefenBild.needsUpdate = true;
  const wasserMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      zeit: { value: 0 }, tiefen: { value: tiefenBild },
      sonne: { value: new THREE.Vector3(0.55, 0.78, 0.5).normalize() },
      flach: { value: new THREE.Color('#8fe0ea') }, tief: { value: new THREE.Color('#2a86c8') }, himmel: { value: new THREE.Color('#dff3ff') },
    },
    vertexShader: `
      varying vec2 vUv; varying vec3 vWelt;
      void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWelt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      uniform float zeit; uniform sampler2D tiefen; uniform vec3 sonne, flach, tief, himmel;
      varying vec2 vUv; varying vec3 vWelt;
      void main() {
        float t = texture2D(tiefen, vUv).r;
        if (t <= 0.004) discard;
        vec2 p = vWelt.xz;
        // kleine Wellen: mehrere Sinuswellen übereinander ergeben die Neigung der Oberfläche
        vec2 n2 = vec2(0.0);
        n2 += vec2(cos(p.x * 1.7 + zeit * 1.3), cos(p.y * 1.9 - zeit * 1.1)) * 0.035;
        n2 += vec2(cos(p.x * 3.9 - p.y * 2.1 + zeit * 2.2), cos(p.y * 4.3 + p.x * 1.7 + zeit * 1.9)) * 0.022;
        n2 += vec2(cos(p.x * 9.0 + p.y * 7.0 - zeit * 3.1), cos(p.y * 8.0 - p.x * 6.0 + zeit * 2.7)) * 0.012;
        vec3 n = normalize(vec3(n2.x, 1.0, n2.y));
        vec3 v = normalize(cameraPosition - vWelt);
        float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        vec3 farbe = mix(flach, tief, smoothstep(0.05, 0.85, t));
        farbe = mix(farbe, himmel, fresnel * 0.75);
        // Glitzern in der Sonne
        float glanz = pow(max(dot(reflect(-sonne, n), v), 0.0), 140.0);
        farbe += vec3(1.0, 0.97, 0.88) * glanz * 1.6;
        // Schaumrand am Ufer, wandert leicht
        float welle = sin(zeit * 1.6 + p.x * 2.3 + p.y * 1.7) * 0.5 + 0.5;
        float schaum = smoothstep(0.16 + welle * 0.06, 0.03, t) * 0.8;
        farbe = mix(farbe, vec3(1.0), schaum);
        float alpha = mix(0.5, 0.86, smoothstep(0.0, 0.5, t)) + schaum * 0.3 + glanz;
        gl_FragColor = vec4(farbe, min(1.0, alpha));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const wasser = new THREE.Mesh(new THREE.PlaneGeometry(wx1 - wx0, wz1 - wz0), wasserMat);
  wasser.rotation.x = -Math.PI / 2;
  wasser.position.set((wx0 + wx1) / 2, wasserY, (wz0 + wz1) / 2);
  wasser.name = 'wasser';
  wasser.renderOrder = 1;
  scene.add(wasser);

  return {
    hoehe, wasserTiefe, wasserY, teichMass, boden, wasser, farbeBei, groesse: G,
    // Ist hier Platz auf der Wiese (nicht im Wasser, nicht auf einem Weg)? Für Blumen und Gras.
    istWiese(x, z) {
      if (Math.abs(x) > G || Math.abs(z) > G) return false;
      if (teichMass(x, z) < 1.15 || abstandLinie(x, z, B.punkte) < B.breite / 2 + 0.9) return false;
      for (const w of level.wege || []) if (abstandLinie(x, z, w.punkte) < w.breite / 2 + 0.25) return false;
      if (STIL.schick) for (const f of level.felder || []) if (Math.abs(x - f.x) < f.breite / 2 + 0.2 && Math.abs(z - f.z) < f.tiefe / 2 + 0.2) return false;
      const g = level.garten;
      if (g && Math.abs(x - g.x) < g.breite / 2 + 0.3 && Math.abs(z - g.z) < g.tiefe / 2 + 0.3) return false;
      return true;
    },
    update(zeit) { wasserMat.uniforms.zeit.value = zeit; },
  };
}

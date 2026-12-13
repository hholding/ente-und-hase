// Himmel und Licht: sonniger Spätsommer-Nachmittag (Michelles Wahl, 13.12.2026).
// Warme Sonne von schräg vorne rechts, blauer Himmel mit hellem Horizont, weiche Schatten.
import * as THREE from 'three';

const OBEN = new THREE.Color('#4f9fe6'), MITTE = new THREE.Color('#9fd2f5'), HORIZONT = new THREE.Color('#fdf0d8'), UNTEN = new THREE.Color('#d9d2b0');

function himmelKugel(radius) {
  const g = new THREE.SphereGeometry(radius, 32, 24);
  const p = g.attributes.position, farben = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i) / radius; // -1 unten bis 1 oben
    if (h > 0.14) c.copy(MITTE).lerp(OBEN, Math.min(1, (h - 0.14) / 0.6));
    else if (h > 0) c.copy(HORIZONT).lerp(MITTE, h / 0.14);
    else c.copy(HORIZONT).lerp(UNTEN, Math.min(1, -h / 0.15));
    farben[i * 3] = c.r; farben[i * 3 + 1] = c.g; farben[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(farben, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
  m.name = 'himmel';
  m.frustumCulled = false;
  m.renderOrder = -10;
  return m;
}

// bereich: halbe Kantenlänge der Fläche, auf die die Sonne Schatten wirft (Meter).
export function createLicht(scene, renderer, { bereich = 30, karte = 2048, low = false } = {}) {
  const himmel = himmelKugel(400);
  scene.add(himmel);
  scene.fog = new THREE.Fog('#d6ecf7', 70, 260);

  // Umgebungslicht aus dem Himmel selbst: gibt Fell und Augen weiche Spiegelungen
  const pmrem = new THREE.PMREMGenerator(renderer);
  const nurHimmel = new THREE.Scene();
  nurHimmel.add(himmelKugel(50));
  scene.environment = pmrem.fromScene(nurHimmel, 0.04).texture;
  scene.environmentIntensity = 0.75;
  pmrem.dispose();

  const sonne = new THREE.DirectionalLight('#fff0d2', 2.6);
  const richtung = new THREE.Vector3(0.55, 0.78, 0.5).normalize();
  sonne.castShadow = !low;
  sonne.shadow.mapSize.set(karte, karte);
  sonne.shadow.camera.left = -bereich; sonne.shadow.camera.right = bereich;
  sonne.shadow.camera.top = bereich; sonne.shadow.camera.bottom = -bereich;
  sonne.shadow.camera.near = 1; sonne.shadow.camera.far = 160;
  sonne.shadow.bias = -0.0004; sonne.shadow.normalBias = 0.03;
  sonne.shadow.radius = 4;
  scene.add(sonne, sonne.target);
  const hemi = new THREE.HemisphereLight('#dff0ff', '#e6d9b0', 0.8);
  scene.add(hemi);

  // Sterne und Mond für die Nacht in der Anfangsszene
  const sternOrte = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) {
    const w = Math.random() * Math.PI * 2, h = 0.12 + Math.random() * 0.85, r = Math.sqrt(1 - h * h) * 380;
    sternOrte[i * 3] = Math.cos(w) * r; sternOrte[i * 3 + 1] = h * 380; sternOrte[i * 3 + 2] = Math.sin(w) * r;
  }
  const sternGeo = new THREE.BufferGeometry();
  sternGeo.setAttribute('position', new THREE.BufferAttribute(sternOrte, 3));
  const sterne = new THREE.Points(sternGeo, new THREE.PointsMaterial({ color: '#fff8dc', size: 2.2, sizeAttenuation: false, fog: false, depthWrite: false, toneMapped: false }));
  sterne.frustumCulled = false; sterne.renderOrder = -9; sterne.visible = false;
  const mond = new THREE.Mesh(new THREE.SphereGeometry(13, 20, 14), new THREE.MeshBasicMaterial({ color: '#fbf6d9', fog: false, toneMapped: false }));
  mond.position.set(-150, 190, -260); mond.renderOrder = -8; mond.visible = false;
  himmel.add(sterne, mond);

  const licht = {
    sonne, hemi, himmel, richtung,
    // 'tag' oder 'nacht' (Anfangsszene)
    stimmung(name) {
      const nacht = name === 'nacht';
      sonne.intensity = nacht ? 0.5 : 2.6;
      sonne.color.set(nacht ? '#9db8ff' : '#fff0d2');
      hemi.intensity = nacht ? 0.3 : 0.8;
      hemi.color.set(nacht ? '#5f7fd0' : '#dff0ff');
      himmel.material.color.set(nacht ? '#141d3d' : '#ffffff');
      scene.fog.color.set(nacht ? '#141d3d' : '#d6ecf7');
      scene.environmentIntensity = nacht ? 0.15 : 0.75;
      sterne.visible = mond.visible = nacht;
    },
    // Die Schattenfläche folgt dem Punkt, um den gerade gespielt wird.
    folge(x, y, z) {
      sonne.target.position.set(x, y, z);
      sonne.position.set(x + richtung.x * 60, y + richtung.y * 60, z + richtung.z * 60);
      himmel.position.set(x, 0, z);
    },
  };
  licht.folge(0, 0, 0);
  return licht;
}

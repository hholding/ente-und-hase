// Lädt ein .glb-Modell aus assets/ als Ersatz für eine Figur aus einfachen Formen und spielt
// seine Animationen ab. Die Absprachen dazu stehen in docs/modelle.md.
// Der Lader (vendor/three-addons) wird erst geholt, wenn wirklich ein Modell eingetragen ist.
import * as THREE from 'three';

const params = new URLSearchParams(location.search);
// Modelle gibt es vorerst nur mit ?modelle=1. Ohne den Schalter bleiben die einfachen Figuren,
// auch wenn in figuren.json schon ein Modell steht.
const MODELLE_AN = params.get('modelle') === '1';
const DEBUG = params.get('debug') === '1';

const UEBERGANG = 0.15; // Sekunden für den weichen Wechsel zwischen zwei Animationen
const ZUSTAENDE = ['stehen', 'laufen', 'springen'];
const BUDGET = { dreiecke: 1500, materialien: 4, knochen: 30 }; // pro Figuren-Modell, siehe docs/modelle.md

const animierte = []; // alle Figuren, deren Modell Animationen abspielt

let lader = null;
function holeLader() {
  if (!lader) lader = import('../../vendor/three-addons/loaders/GLTFLoader.js').then((m) => new m.GLTFLoader());
  return lader;
}

// Liefert eine Gruppe: Füße auf Höhe 0, mittig, auf "hoehe" Meter skaliert, vorne ist +z.
// In gruppe.userData stehen "szene" (das Modell selbst) und "clips" (seine Animationen).
export async function ladeModell(pfad, { hoehe = 1, drehung = 0 } = {}) {
  const gltf = await (await holeLader()).loadAsync(pfad);
  const szene = gltf.scene;
  // glTF bringt MeshStandardMaterial mit: für unser Budget durch Lambert mit flachen Flächen ersetzen.
  // Der Name bleibt, damit sich Materialien später gezielt umfärben lassen.
  const ersatz = new Map();
  const wandle = (alt) => {
    if (ersatz.has(alt)) return ersatz.get(alt);
    const neu = new THREE.MeshLambertMaterial({
      color: alt.color ? alt.color.clone() : 0xffffff,
      map: alt.map || null,
      vertexColors: !!alt.vertexColors,
      flatShading: true,
      transparent: !!alt.transparent,
      opacity: alt.opacity === undefined ? 1 : alt.opacity,
      alphaTest: alt.alphaTest || 0,
      side: alt.side,
    });
    neu.name = alt.name;
    ersatz.set(alt, neu);
    alt.dispose();
    return neu;
  };
  szene.traverse((o) => {
    if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(wandle) : wandle(o.material);
  });
  // Größe messen. Bei Modellen mit Knochen zählt die Form nach den Knochen, nicht die rohe Geometrie.
  szene.updateMatrixWorld(true);
  szene.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.update(); });
  const box = new THREE.Box3().setFromObject(szene);
  const mass = box.getSize(new THREE.Vector3());
  szene.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  const halter = new THREE.Group();
  halter.add(szene);
  halter.scale.setScalar(mass.y > 0 ? hoehe / mass.y : 1);
  halter.rotation.y = (drehung * Math.PI) / 180;
  halter.userData.szene = szene;
  halter.userData.clips = gltf.animations || [];
  return halter;
}

// ?debug=1: schreibt in die Konsole, was im Modell steckt (für figuren.json und das Budget).
function beschreibe(pfad, szene, clips, cfg) {
  const materialien = new Set(), knochen = new Set();
  let dreiecke = 0;
  szene.traverse((o) => {
    if (o.isBone) knochen.add(o);
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) materialien.add(m.name || '(ohne Namen)');
    const g = o.geometry;
    dreiecke += Math.floor((g.index ? g.index.count : g.attributes.position.count) / 3);
  });
  const zuViel = [];
  if (dreiecke > BUDGET.dreiecke) zuViel.push('Dreiecke');
  if (materialien.size > BUDGET.materialien) zuViel.push('Materialien');
  if (knochen.size > BUDGET.knochen) zuViel.push('Knochen');
  const namen = (cfg && cfg.animationen) || {};
  const fehlt = ZUSTAENDE.filter((z) => typeof namen[z] === 'string' && !THREE.AnimationClip.findByName(clips, namen[z]))
    .map((z) => z + ' = "' + namen[z] + '"');
  console.log('Modell ' + pfad
    + '\n  Clips: ' + (clips.map((c) => c.name).join(', ') || 'keine')
    + '\n  Materialien: ' + [...materialien].join(', ')
    + '\n  Dreiecke: ' + dreiecke + ' · Knochen: ' + knochen.size
    + (zuViel.length ? '\n  Über dem Budget: ' + zuViel.join(', ') : '')
    + (fehlt.length ? '\n  In figuren.json eingetragen, aber nicht im Modell: ' + fehlt.join(', ') : ''));
}

// Baut den Mixer für ein Modell. "animationen" aus figuren.json sagt, welcher Clip zu welchem
// Zustand gehört: { "stehen": "Idle", "laufen": "Walk", "springen": "Jump" }.
// Liefert null, wenn kein einziger Clip passt. Dann bewegt sich das Modell nur als Ganzes.
function baueAnimation(figur, halter, cfg) {
  const namen = cfg.animationen;
  const clips = halter.userData.clips;
  if (!namen || typeof namen !== 'object' || !clips.length) return null;
  const mixer = new THREE.AnimationMixer(halter.userData.szene);
  const aktionen = {};
  let anzahl = 0;
  for (const z of ZUSTAENDE) {
    const clip = typeof namen[z] === 'string' ? THREE.AnimationClip.findByName(clips, namen[z]) : null;
    if (!clip) continue;
    const aktion = mixer.clipAction(clip);
    // Der Sprung läuft einmal durch und bleibt am Ende stehen, bis die Figur landet.
    if (z === 'springen') { aktion.setLoop(THREE.LoopOnce, 1); aktion.clampWhenFinished = true; }
    aktionen[z] = aktion;
    anzahl++;
  }
  if (!anzahl) return null;
  return {
    figur, mixer, aktionen,
    zustand: 'stehen', // 'stehen' | 'laufen' | 'springen'
    laeuft: null,      // die Aktion, die gerade zu sehen ist
    spieler: null,     // die Spielfigur dazu (Freunde haben keine und stehen immer)
    luft: 0,           // Sekunden ohne Boden unter den Füßen
    ausgleich: 0,      // 0 bis 1: wie stark die Bewegung als Ganzes gerade herausgerechnet wird
    gegen: null,       // Gruppe zwischen figur.pose und dem Modell, die das Herausrechnen übernimmt
  };
}

// Zustand aus dem Spieler: in der Luft = springen, am Boden mit Tempo = laufen, sonst stehen.
function zustandVon(a, dt) {
  const s = a.spieler, b = s.body;
  a.luft = b.grounded ? 0 : a.luft + dt;
  // Kurz kein Boden (Stufe, Kante) ist noch kein Sprung. Geht es deutlich nach oben, sofort.
  if (!b.grounded && (a.luft > 0.08 || b.vy > 2)) return 'springen';
  const tempo = Math.hypot(b.vx, b.vz);
  if (tempo <= 0.5) return 'stehen';
  if (a.aktionen.laufen) a.aktionen.laufen.timeScale = Math.max(0.5, Math.min(1.5, tempo / s.tempo));
  return 'laufen';
}

// Weicher Wechsel zur Aktion des Zustands. Fehlt der Clip, läuft "stehen" weiter (falls vorhanden).
function wechsle(a) {
  const neu = a.aktionen[a.zustand] || a.aktionen.stehen || null;
  if (neu === a.laeuft) return;
  const alt = a.laeuft;
  if (neu) {
    neu.reset().play();
    if (alt) neu.crossFadeFrom(alt, UEBERGANG, false); else neu.fadeIn(UEBERGANG);
  } else if (alt) {
    alt.fadeOut(UEBERGANG);
  }
  a.laeuft = neu;
}

// Hat der Zustand einen eigenen Clip, übernimmt der die Bewegung. Das Wippen, Watscheln, Neigen
// und Stauchen der ganzen Figur (figur.pose, kommt aus spieler.js) wird dann für das Modell
// herausgerechnet, sonst wäre beides doppelt. Ohne Clip bleibt die Bewegung als Ganzes wie bisher.
const _m = new THREE.Matrix4(), _rest = new THREE.Matrix4();
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
function gleicheAus(a, dt) {
  const ziel = a.spieler && a.aktionen[a.zustand] ? 1 : 0;
  const schritt = dt / UEBERGANG;
  a.ausgleich += Math.max(-schritt, Math.min(schritt, ziel - a.ausgleich));
  const pose = a.figur.pose, rest = 1 - a.ausgleich;
  // pose mal gegen soll genau den Rest der Pose übrig lassen
  _p.copy(pose.position).multiplyScalar(rest);
  _q.identity().slerp(pose.quaternion, rest);
  _s.set(1, 1, 1).lerp(pose.scale, rest);
  _rest.compose(_p, _q, _s);
  a.gegen.matrix.compose(pose.position, pose.quaternion, pose.scale).invert().multiply(_rest);
  a.gegen.matrixWorldNeedsUpdate = true;
}

// Einmal pro Bild, nach dem render() der Spielfiguren. spielerListe: die Spieler aus spieler.js.
export function bewegeModelle(dt, spielerListe) {
  if (!animierte.length) return;
  for (const s of spielerListe) {
    const a = s.modell.animation;
    if (!a) continue;
    a.spieler = s;
    a.zustand = zustandVon(a, dt);
  }
  for (const a of animierte) {
    wechsle(a);
    a.mixer.update(dt);
    gleicheAus(a, dt);
  }
}

// Tauscht die einfachen Formen einer Figur ({ pose, ... } aus figuren.js) gegen das Modell aus cfg.modell.
// Ohne ?modelle=1 passiert nichts. Klappt das Laden nicht, bleibt die einfache Figur stehen.
export function tauscheModell(figur, cfg, standardHoehe) {
  if (!MODELLE_AN) return;
  if (!cfg || typeof cfg.modell !== 'string' || !cfg.modell) return;
  const hoehe = typeof cfg.modellHoehe === 'number' ? cfg.modellHoehe : standardHoehe;
  const drehung = typeof cfg.modellDrehung === 'number' ? cfg.modellDrehung : 0;
  ladeModell(cfg.modell, { hoehe, drehung }).then((modell) => {
    if (DEBUG) beschreibe(cfg.modell, modell.userData.szene, modell.userData.clips, cfg);
    for (const kind of figur.pose.children.slice()) figur.pose.remove(kind);
    const gegen = new THREE.Group();
    gegen.matrixAutoUpdate = false;
    gegen.add(modell);
    figur.pose.add(gegen);
    // Die Ankerpunkte für Accessoires bleiben (Maße der einfachen Figur). Skins färben nur die einfachen Formen.
    if (figur.anker) for (const a of Object.values(figur.anker)) figur.pose.add(a);
    figur.koerper = null;
    figur.fluegel = null;
    figur.ohren = null;
    figur.kopfHoehe = hoehe + 0.2;
    const animation = baueAnimation(figur, modell, cfg);
    if (animation) {
      animation.gegen = gegen;
      figur.animation = animation;
      animierte.push(animation);
    }
  }).catch((fehler) => {
    console.warn('Das Modell ' + cfg.modell + ' konnte nicht geladen werden, die einfache Figur bleibt.', fehler && fehler.message);
  });
}

// Lädt ein .glb-Modell aus assets/ als Ersatz für eine Figur aus einfachen Formen.
// Der Lader (vendor/three-addons) wird erst geholt, wenn wirklich ein Modell eingetragen ist.
import * as THREE from 'three';

let lader = null;
function holeLader() {
  if (!lader) lader = import('../../vendor/three-addons/loaders/GLTFLoader.js').then((m) => new m.GLTFLoader());
  return lader;
}

// Liefert eine Gruppe: Füße auf Höhe 0, mittig, auf "hoehe" Meter skaliert, vorne ist +z.
export async function ladeModell(pfad, { hoehe = 1, drehung = 0 } = {}) {
  const gltf = await (await holeLader()).loadAsync(pfad);
  const szene = gltf.scene;
  // glTF bringt MeshStandardMaterial mit: für unser Budget durch Lambert mit flachen Flächen ersetzen
  szene.traverse((o) => {
    if (!o.isMesh) return;
    const wandle = (alt) => {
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
      alt.dispose();
      return neu;
    };
    o.material = Array.isArray(o.material) ? o.material.map(wandle) : wandle(o.material);
  });
  const box = new THREE.Box3().setFromObject(szene);
  const mass = box.getSize(new THREE.Vector3());
  szene.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  const halter = new THREE.Group();
  halter.add(szene);
  halter.scale.setScalar(mass.y > 0 ? hoehe / mass.y : 1);
  halter.rotation.y = (drehung * Math.PI) / 180;
  return halter;
}

// Tauscht die einfachen Formen einer Figur ({ pose, ... } aus figuren.js) gegen das Modell aus cfg.modell.
// Klappt das Laden nicht, bleibt die einfache Figur stehen.
export function tauscheModell(figur, cfg, standardHoehe) {
  if (!cfg || typeof cfg.modell !== 'string' || !cfg.modell) return;
  const hoehe = typeof cfg.modellHoehe === 'number' ? cfg.modellHoehe : standardHoehe;
  const drehung = typeof cfg.modellDrehung === 'number' ? cfg.modellDrehung : 0;
  ladeModell(cfg.modell, { hoehe, drehung }).then((modell) => {
    for (const kind of figur.pose.children.slice()) figur.pose.remove(kind);
    figur.pose.add(modell);
    figur.fluegel = null;
    figur.ohren = null;
    figur.kopfHoehe = hoehe + 0.2;
  }).catch((fehler) => {
    console.warn('Das Modell ' + cfg.modell + ' konnte nicht geladen werden, die einfache Figur bleibt.', fehler && fehler.message);
  });
}

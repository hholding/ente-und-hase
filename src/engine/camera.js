// Verfolgerkamera: schaut von schräg hinten auf die Mitte aller Figuren, zoomt heraus,
// wenn sie sich voneinander entfernen, und lässt sich mit camX um die Figuren drehen.
import * as THREE from 'three';

const NAH = 10;        // Abstand, wenn alle beieinander stehen (Meter)
const FERN = 38;       // weiter zoomt die Kamera nicht heraus
const NEIGUNG = 0.5;   // Blick von oben, in Radiant (rund 29 Grad)
const DREHTEMPO = 2.2; // Radiant pro Sekunde bei vollem Ausschlag

export function createFollowCamera(camera) {
  const ziel = new THREE.Vector3();
  const mitte = new THREE.Vector3();
  const cam = { yaw: 0, abstand: NAH, ziel };
  let erstesMal = true;

  // punkte: Array von { x, y, z }. camX: -1 bis 1.
  cam.update = function (dt, punkte, camX) {
    cam.yaw -= camX * DREHTEMPO * dt;

    mitte.set(0, 0, 0);
    for (const p of punkte) { mitte.x += p.x; mitte.y += p.y; mitte.z += p.z; }
    mitte.multiplyScalar(1 / punkte.length);
    let streuung = 0;
    for (const p of punkte) {
      const d = Math.hypot(p.x - mitte.x, p.y - mitte.y, p.z - mitte.z);
      if (d > streuung) streuung = d;
    }
    const wunsch = Math.min(FERN, NAH + streuung * 1.6);

    if (erstesMal) {
      ziel.copy(mitte);
      cam.abstand = wunsch;
      erstesMal = false;
    } else {
      const k = 1 - Math.exp(-dt * 6);
      ziel.x += (mitte.x - ziel.x) * k;
      ziel.z += (mitte.z - ziel.z) * k;
      ziel.y += (mitte.y - ziel.y) * (1 - Math.exp(-dt * 3)); // Höhe träger, damit Sprünge nicht wackeln
      cam.abstand += (wunsch - cam.abstand) * (1 - Math.exp(-dt * 2.5));
    }

    const flach = Math.cos(NEIGUNG) * cam.abstand;
    camera.position.set(
      ziel.x + Math.sin(cam.yaw) * flach,
      ziel.y + Math.sin(NEIGUNG) * cam.abstand,
      ziel.z + Math.cos(cam.yaw) * flach,
    );
    camera.lookAt(ziel.x, ziel.y + 1, ziel.z);
  };

  cam.springe = function () { erstesMal = true; };

  return cam;
}

// Sprechblasen und kleine Tastenhinweise, die an einem Punkt in der Welt hängen.
// Sie sind HTML über dem Bild und werden nach jedem Bild neu an ihren Punkt gesetzt, auch im geteilten Bild.
import * as THREE from 'three';

export function createBlasen(ebene, size) {
  const liste = [];
  const v = new THREE.Vector3();

  function hole(punkt, art) {
    let b = liste.find((x) => x.punkt === punkt && x.art === art);
    if (b) return b;
    const el = document.createElement('div');
    el.className = art;
    el.innerHTML = art === 'blase' ? '<b></b><span></span>' : '<span></span>';
    el.hidden = true;
    ebene.appendChild(el);
    b = { el, punkt, art, hoehe: 0, rest: 0, text: '', name: '' };
    liste.push(b);
    return b;
  }

  const blasen = {
    // punkt: ein THREE.Vector3, der sich mit der Figur bewegt. hoehe: Meter über dem Punkt.
    sage(punkt, hoehe, name, text, sekunden = 3.5, farbe = '') {
      const b = hole(punkt, 'blase');
      if (b.text !== text || b.name !== name) {
        b.text = text; b.name = name;
        b.el.querySelector('b').textContent = name;
        b.el.querySelector('span').textContent = text;
        b.el.style.setProperty('--farbe', farbe || '#b5733f');
        b.el.classList.remove('neu'); void b.el.offsetWidth; b.el.classList.add('neu');
      }
      b.hoehe = hoehe; b.rest = sekunden;
    },
    // Kleiner Hinweis wie "E" über einem Käfig. Muss jedes Bild neu gerufen werden, sonst verschwindet er.
    taste(punkt, hoehe, text) {
      const b = hole(punkt, 'tastenhinweis');
      if (b.text !== text) { b.text = text; b.el.querySelector('span').textContent = text; }
      b.hoehe = hoehe; b.rest = 0.12;
    },
    schweige(punkt) { for (const b of liste) if (!punkt || b.punkt === punkt) b.rest = 0; },
    spricht(punkt) { return liste.some((b) => b.punkt === punkt && b.art === 'blase' && b.rest > 0); },

    // Nach dem Zeichnen. ansicht(punkt) gibt { camera, x0, breite } zurück: die Kamera und der
    // Bildstreifen (in Pixeln), in dem der Punkt zu sehen ist.
    update(dt, ansicht) {
      const H = size.height;
      for (const b of liste) {
        if (b.rest <= 0) { if (!b.el.hidden) b.el.hidden = true; continue; }
        b.rest -= dt;
        const a = ansicht(b.punkt);
        v.set(b.punkt.x, b.punkt.y + b.hoehe, b.punkt.z).applyMatrix4(a.camera.matrixWorldInverse);
        if (v.z > -0.3) { b.el.hidden = true; continue; } // hinter der Kamera
        v.applyMatrix4(a.camera.projectionMatrix);
        const rand = b.art === 'blase' ? Math.min(170, a.breite / 2 - 4) : 30;
        const x = Math.max(a.x0 + rand, Math.min(a.x0 + a.breite - rand, a.x0 + (v.x * 0.5 + 0.5) * a.breite));
        const y = Math.max(b.art === 'blase' ? 120 : 40, Math.min(H - 90, (-v.y * 0.5 + 0.5) * H));
        b.el.hidden = false;
        b.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-100%)';
      }
    },
  };
  return blasen;
}

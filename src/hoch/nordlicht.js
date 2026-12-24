// Nordlicht in "hoch": alles außer dem Meer (nordmeer.js). Die Kate leuchtet warm in den Sturm hinaus, drinnen rechnen Lampe und Ofen ihr
// Licht je Bildpunkt, und an der Scheibe sitzen echte Tropfen, in denen das Meer auf dem Kopf steht.
import * as THREE from 'three';
import { G, KOPF } from './gemeinsam.js';

// ---------- Scheibe ----------
// Tropfen als kleine Linsen: Sie zeigen das letzte Bild (hBild) verschoben und auf dem Kopf, mit hellem Rand oben und dunklem unten.
// Große laufen herunter und wischen eine klare Spur in den Beschlag
export function scheibenStoff(alt, breit, hoch) {
  const U = alt.uniforms; alt.dispose();
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { zeit: U.zeit, nass: U.nass, mass: { value: new THREE.Vector2(breit, hoch) } },
    vertexShader: 'varying vec2 vU; varying vec3 vP; void main() { vU = uv; vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
    fragmentShader: `${KOPF} uniform float zeit, nass; uniform vec2 mass; varying vec2 vU; varying vec3 vP;
      vec3 zuf(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
      // eine Lage stiller Tropfen: xy = Neigung, z = Deckung
      vec3 stille(vec2 p, float eng, float saat, float menge) { vec2 g = p * eng, i = floor(g), f = fract(g) - 0.5; vec3 z = zuf(i + saat); float leben = fract(zeit * 0.035 * (0.6 + z.y) + z.x * 7.0), r = (0.12 + 0.2 * z.y * z.y) * smoothstep(0.0, 0.12, leben) * smoothstep(1.0, 0.86, leben); vec2 d = f - (z.xy - 0.5) * 0.5; d.y *= 0.86; float l = length(d); if (z.z > menge) return vec3(0.0); return vec3(d / max(r, 0.01), smoothstep(r, r * 0.82, l)); }
      // laufende Tropfen in Bahnen: Kopf und Spur
      vec4 laufende(vec2 p, float bahn, float saat, float menge) { float x = p.x * bahn, i = floor(x); vec3 z = zuf(vec2(i, saat)); float v = p.y * 0.55 + zeit * (0.05 + z.x * 0.13) + z.y * 9.0, n = floor(v), q = fract(v); vec3 y = zuf(vec2(i, n + saat * 7.0)); if (y.x > menge) return vec4(0.0);
        float m = 0.5 + (y.y - 0.5) * 0.45 + sin(p.y * 7.0 + y.z * 20.0) * 0.06, dx = (fract(x) - m) / bahn, dy = (q - 0.1) / 0.55, r = 0.021 + 0.014 * y.z; vec2 d = vec2(dx, dy * (dy > 0.0 ? 0.62 : 1.0)); float kopf = smoothstep(r, r * 0.8, length(d)), spur = smoothstep(r * 0.62, r * 0.3, abs(dx)) * smoothstep(0.1, 0.13, q) * smoothstep(0.95, 0.2, q);
        float perle = smoothstep(0.011, 0.007, length(vec2(dx, (fract(p.y * 13.0 + y.z) - 0.5) / 13.0))) * spur; return vec4(kopf > 0.0 ? d / r : vec2(dx, 0.0) / r * 0.7, max(kopf, perle), spur); }
      vec3 dahinter(vec2 u, float weich) { vec2 e = vec2(weich, weich * 1.7); vec3 c = textureLod(hBild, u, 0.0).rgb * 2.0; c += textureLod(hBild, u + e * vec2(1.0, 0.4), 0.0).rgb + textureLod(hBild, u - e * vec2(1.0, 0.4), 0.0).rgb + textureLod(hBild, u + e * vec2(-0.4, 1.0), 0.0).rgb + textureLod(hBild, u - e * vec2(-0.4, 1.0), 0.0).rgb; return c / 6.0; }
      void main() {
        vec2 p = vU * mass; vec4 a = laufende(p, 5.5, 1.0, nass * 0.95), b = laufende(p + 3.7, 9.0, 5.0, nass * 0.85); vec3 s1 = stille(p, 9.0, 3.0, nass * 0.42), s2 = stille(p + 0.37, 21.0, 11.0, nass * 0.42); float frei = max(a.w, b.w); s1.z *= 1.0 - frei; s2.z *= 1.0 - frei;
        vec3 t = vec3(a.xy, a.z); if (b.z > t.z) t = b.xyz; if (s1.z > t.z) t = s1; if (s2.z > t.z) t = s2;
        vec2 rand = min(vU, 1.0 - vU) * mass; float hauch = smoothstep(0.5, 0.0, min(rand.x, rand.y * 1.3) + (textureLod(hRauschA, vec3(p * 0.35, 0.2), 0.0).r - 0.5) * 0.5) * (0.25 + 0.75 * nass) * (1.0 - frei * 0.85);
        vec3 zu = normalize(vP - cameraPosition); float spiegel = 0.04 + 0.2 * pow(1.0 - abs(zu.z), 3.0);
        if (hBildAn <= 0.0) { gl_FragColor = vec4(vec3(0.82, 0.9, 0.95), max(t.z * 0.5, hauch * 0.2)); return; }
        vec4 k = hBildPV * vec4(vP, 1.0); vec2 u = k.xy / k.w * 0.5 + 0.5; float gross = 1.0 / max(k.w, 0.5);
        vec2 n = t.xy; float woelb = sqrt(max(0.0, 1.0 - min(1.0, dot(n, n)))); vec3 linse = dahinter(u - n * gross * vec2(0.075, 0.12), 0.001) * vec3(0.93, 1.0, 1.06) * (0.58 + 0.75 * smoothstep(-0.8, 0.9, n.y)); linse += vec3(1.0, 0.93, 0.82) * pow(max(0.0, dot(normalize(vec3(n, woelb + 0.2)), normalize(vec3(-0.35, 0.6, 0.7)))), 40.0) * 0.55; linse *= mix(1.0, 0.72, smoothstep(0.75, 1.0, length(n)));
        vec3 trueb = mix(dahinter(u, 0.006 * gross * 3.0), vec3(0.9, 0.82, 0.7) * 0.6, 0.35); vec3 c = mix(trueb, linse, t.z); float al = max(hauch * 0.62, t.z); c = mix(vec3(1.0, 0.78, 0.5), c, al / max(al + spiegel * 0.35, 0.001)); al = clamp(al + spiegel * 0.35, 0.0, 1.0);
        gl_FragColor = vec4(c, al);
      }` });
}

// ---------- Das Zimmer ----------
// Farben ohne eingebranntes Licht (baueInnen(true)). Lampe und Ofen leuchten je Bildpunkt, dazu Maserung, Putz und ein wenig Glanz
export function zimmerStoff(lampe, ofen) {
  const m = new THREE.ShaderMaterial({ vertexColors: true, uniforms: { lampe: { value: new THREE.Vector3(...lampe) }, ofen: { value: new THREE.Vector3(...ofen) }, flacker: { value: 1 }, draussen: { value: new THREE.Color(0) }, fenster: { value: new THREE.Vector4(-0.7, 1.65, -3.3, 4.6) } },
    vertexShader: 'varying vec3 vC, vL, vN, vW; void main() { vC = color; vL = position; vN = normal; vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
    fragmentShader: `${KOPF} uniform vec3 lampe, ofen, draussen; uniform vec4 fenster; uniform float flacker; varying vec3 vC, vL, vN, vW;
      void main() { vec3 n = normalize(vN), v = normalize(cameraPosition - vW), an = abs(n), c = vC; float braun = smoothstep(0.08, 0.3, (c.r - c.b) / max(c.r, 0.02)) * smoothstep(0.62, 0.3, c.b), weit = length(cameraPosition - vW);
        vec2 q = an.y > 0.6 ? vL.xz : an.x > 0.6 ? vL.zy : vL.xy; vec4 g1 = texture(hRauschA, vec3(q * vec2(0.35, 3.2), 0.3)), g2 = texture(hRauschA, vec3(q * vec2(1.1, 9.0), 0.7)), pu = texture(hRauschA, vec3(q * 0.6, 0.15)), pf = texture(hRauschA, vec3(q * 2.7, 0.5));
        c *= mix(0.93 + 0.12 * pu.r + 0.05 * (pf.r - 0.5), 0.72 + 0.34 * g1.r + 0.26 * g2.r, braun); vec3 stoer = mix(vec3(pu.ga - 0.5 + (pf.ga - 0.5) * 0.7, 0.0) * 0.16, vec3((g1.ga - 0.5) * 0.2, 0.0), braun); n = normalize(n + (an.y > 0.6 ? stoer.xzy : an.x > 0.6 ? stoer.zyx : stoer));
        vec3 l = vec3(0.3, 0.255, 0.25), gl = vec3(0.0); { vec3 d = lampe - vL; float e = length(d); d /= max(e, 0.01); float k = 1.2 * (0.28 + 0.72 * max(0.0, dot(n, d))) / (1.0 + e * e * 0.148); l += vec3(1.0, 0.74, 0.42) * k; gl += vec3(1.0, 0.8, 0.5) * pow(max(0.0, dot(n, normalize(d + v))), 36.0) * k; }
        { vec3 d = ofen + vec3(0.0, -0.2, 0.35) - vL; float e = length(d); d /= max(e, 0.01); float k = 1.35 * flacker * (0.2 + 0.8 * max(0.0, dot(n, d))) / (1.0 + e * e * 0.3); l += vec3(1.0, 0.46, 0.17) * k; gl += vec3(1.0, 0.5, 0.2) * pow(max(0.0, dot(n, normalize(d + v))), 24.0) * k; }
        { vec3 d = vec3(fenster.x, fenster.y, fenster.z) - vL; float e = length(d); d /= max(e, 0.01); l += draussen * (0.15 + 0.85 * max(0.0, dot(n, d))) / (1.0 + e * e * 0.16) * smoothstep(-0.1, 0.5, vL.z - fenster.z); } /* Tageslicht oder Polarlicht vom Fenster */
        { float sch = smoothstep(0.56, 0.4, length((vL - lampe - vec3(0.0, 0.2, 0.0)) * vec3(1.0, 1.5, 1.0))); l += vec3(1.05, 0.66, 0.36) * sch * 1.15; } /* der Lampenschirm leuchtet durch */
        float ecke = smoothstep(0.0, 0.7, min(min(4.2 - abs(vL.x), 3.3 - abs(vL.z)) + 0.12, min(vL.y, 3.1 - vL.y) + 0.2)); l *= 0.72 + 0.28 * ecke; gl_FragColor = vec4(c * l + gl * (0.1 + 0.12 * (1.0 - braun)), 1.0);
      }` });
  return m;
}

// Flamme im Ofen: weich, züngelt nach oben, innen heller
export function flammenStoff(b, h) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vQ; varying float vS; void main() { vQ = position.xy; mat4 m = modelMatrix;\n#ifdef USE_INSTANCING\n m = modelMatrix * instanceMatrix;\n#endif\n vS = m[3].x * 7.0; gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0); }',
    fragmentShader: `${KOPF} varying vec2 vQ; varying float vS;
      void main() { float x = vQ.x / ${(b / 2).toFixed(3)}, y = vQ.y / ${h.toFixed(3)}, a = textureLod(hRauschA, vec3(vQ.x * 1.2 + vS, vQ.y * 0.9 - hZeit * 0.5, hZeit * 0.1), 0.0).r - 0.5, c = textureLod(hRauschA, vec3(vQ.x * 3.0 - vS, vQ.y * 2.0 - hZeit * 1.1, 0.4 + hZeit * 0.16), 0.0).r - 0.5; x += (a * 2.6 + c * 1.1) * y;
        float br = 0.94 * sqrt(max(0.0, 1.0 - y)) * smoothstep(-0.14, 0.24, y), f = smoothstep(1.0, 0.4, abs(x) / max(br, 0.01)) * smoothstep(1.0, 0.7, y + c * 0.9), k = f * (1.0 - y * 0.85); vec3 l = mix(vec3(0.9, 0.16, 0.02), vec3(1.0, 0.5, 0.07), smoothstep(0.12, 0.55, k)); l = mix(l, vec3(1.0, 0.86, 0.45), smoothstep(0.55, 0.95, k)); gl_FragColor = vec4(l * 1.25, f * 0.96); }` });
}

// ---------- Lichthöfe und Laternen ----------
// lichter: [{ x, y, z, r (Reichweite am Boden), gr (Hof), k (Stärke), farbe, hof (Ort des Hofs, wenn er nicht am Licht sitzt), kh (Stärke des Hofs) }]. Die ersten fünf beleuchten Sand, Holz und Figuren
export function baueLichter(scene, lichter, nah = 0) { // nah: so dicht vor der Kamera verblasst ein Hof (dort löst sich auch die Laterne auf)
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const ort = [], far = []; for (const l of lichter) { const c = new THREE.Color(l.farbe || '#ffb868'); ort.push(...(l.hof || [l.x, l.y, l.z]), l.gr); { const k = l.kh || l.k; far.push(c.r * k, c.g * k, c.b * k); } }
  g.setAttribute('ortL', new THREE.InstancedBufferAttribute(new Float32Array(ort), 4)); g.setAttribute('farL', new THREE.InstancedBufferAttribute(new Float32Array(far), 3)); g.instanceCount = lichter.length; const an = { value: 0 };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { an }, vertexShader: 'attribute vec4 ortL; attribute vec3 farL; varying vec2 vQ; varying vec3 vF; void main() { vQ = position.xy; vec4 p = viewMatrix * vec4(ortL.xyz, 1.0); vF = farL * smoothstep(' + (nah * 0.7).toFixed(2) + ', ' + (nah + 0.01).toFixed(2) + ', -p.z); p.xyz *= 1.0 - (farL.r > 5.0 ? 2.4 : 0.5) / max(1.0, -p.z); /* der helle Kern des Leuchtfeuers liegt vor dem Lampenraum */ p.xy += position.xy * ortL.w; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float an; varying vec2 vQ; varying vec3 vF; void main() { float d = length(vQ), a = max(0.0, 1.0 - d); gl_FragColor = vec4(vF * an * (a * a * a * 0.34 + exp(-d * 9.0) * 0.25), 1.0); }' })); m.frustumCulled = false; m.renderOrder = 7; m.name = 'lichthof'; scene.add(m);
  const fuenf = lichter.slice(0, 5), ALT = [G.hLampe.value, G.hLampenfarbe.value]; G.hLampe.value = Array.from({ length: 5 }, (_, i) => { const l = fuenf[i]; return l ? new THREE.Vector4(l.x, l.y, l.z, l.r) : new THREE.Vector4(0, -99, 0, 0.01); }); G.hLampenfarbe.value = Array.from({ length: 5 }, () => new THREE.Color(0));
  const lampen = G.hLampe.value, alle = lichter.filter((l) => l.lampe), rang = alle.map((l) => ({ l, d: 0 }));
  return { bild(staerke, wo) { an.value = staerke; if (wo && alle.length > 5) { /* mehr Laternen als Plätze: die fünf nächsten zur Figur, die fünfte blendet weich aus */ for (const r of rang) r.d = Math.hypot(r.l.x - wo.x, r.l.z - wo.z); rang.sort((a, b) => a.d - b.d); const aus = rang[5].d; for (let i = 0; i < 5; i++) { const { l, d } = rang[i]; lampen[i].set(l.x, l.y + 1.9, l.z, l.r) /* etwas höher als die Lampe: So überstrahlt nichts, was dicht daneben steht */; G.hLampenfarbe.value[i].set(l.farbe || '#ffb868').multiplyScalar(l.k * staerke * 2.6 * Math.min(1, Math.max(0, (aus - d) / 2.5))); } return; } fuenf.forEach((l, i) => G.hLampenfarbe.value[i].set(l.farbe || '#ffb868').multiplyScalar(l.k * staerke * 2.6)); }, entsorge() { [G.hLampe.value, G.hLampenfarbe.value] = ALT; for (const c of ALT[1]) c.set(0); g.dispose(); m.material.dispose(); } };
}

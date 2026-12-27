// "El mismo estudiante, dos salones": dos escenas 3D con la misma cámara.
// La línea que arrastra el visitante decide qué parte se ve de cada una.
import * as T from 'three';
import { RoundedBoxGeometry } from './lib/RoundedBoxGeometry.js';

const marco = document.querySelector('.comparar'), lienzo = document.querySelector('#salon'), manija = document.querySelector('#manija');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, TAU = Math.PI * 2;

const mats = {};
const mat = (c, o = {}) => mats[c + JSON.stringify(o)] ??= new T.MeshStandardMaterial({ color: c, roughness: .75, ...o });
const pieza = (g, c, p = [0, 0, 0], r = [0, 0, 0], o) => { const m = new T.Mesh(g, typeof c === 'string' ? mat(c, o) : c); m.position.set(...p); m.rotation.set(...r); m.castShadow = m.receiveShadow = true; return m; };
const caja = (w, h, d, c, p, r, k = .04) => pieza(new RoundedBoxGeometry(w, h, d, 3, Math.min(k, w / 2.1, h / 2.1, d / 2.1)), c, p, r);
const tubo = (a, b, h, c, p, r, n = 20) => pieza(new T.CylinderGeometry(a, b, h, n), c, p, r);
const bola = (r, c, p, o) => pieza(new T.SphereGeometry(r, 28, 20), c, p, [0, 0, 0], o);
const capsula = (r, l, c, p, rot) => pieza(new T.CapsuleGeometry(r, l, 8, 16), c, p, rot);
const grupo = (...h) => { const g = new T.Group(); g.add(...h.filter(Boolean)); return g; };
const en = (g, x, y, z, ry = 0, s = 1) => { g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); return g; };

// ---------- Personas y pupitres (iguales en los dos salones) ----------
function persona({ camisa, pantalon, pelo, piel, zapato = '#33343a', audifonos, boca = 'seria', cola }) {
  const ojos = [-.115, .115].map(x => pieza(new T.CapsuleGeometry(.032, .035, 6, 12), '#2a1a18', [x, .02, .3]));
  const labios = boca === 'feliz'
    ? pieza(new T.CircleGeometry(.095, 20, Math.PI, Math.PI), '#7a1f2a', [0, -.085, .315], [-.2, 0, 0])
    : pieza(new T.CapsuleGeometry(.012, .09, 4, 8), '#7a4a40', [0, -.13, .303], [0, 0, Math.PI / 2]);
  const casco = pieza(new T.SphereGeometry(.365, 32, 20, 0, TAU, 0, 1.75), pelo, [0, .035, -.035], [-.5, 0, 0]);
  const cabeza = grupo(bola(.33, piel), casco, bola(.05, piel, [.33, -.02, 0]), bola(.05, piel, [-.33, -.02, 0]), bola(.03, piel, [0, -.04, .33]), ...ojos, labios,
    cola && bola(.17, pelo, [0, .3, -.33]), cola && bola(.13, pelo, [0, .12, -.46]),
    audifonos && pieza(new T.TorusGeometry(.39, .035, 10, 32, Math.PI), audifonos, [0, .03, 0]), audifonos && tubo(.13, .13, .1, audifonos, [.38, 0, 0], [0, 0, Math.PI / 2]), audifonos && tubo(.13, .13, .1, audifonos, [-.38, 0, 0], [0, 0, Math.PI / 2]));
  if (boca === 'feliz') cabeza.add(...[-.2, .2].map(x => pieza(new T.CircleGeometry(.045, 16), '#ff8d7e', [x, -.07, .275], [0, x * 2.6, 0])));
  cabeza.position.y = 1.84;
  const brazo = s => { const codo = grupo(capsula(.07, .22, piel, [0, -.16, 0]), bola(.085, piel, [0, -.34, 0])); codo.position.y = -.36; const h = grupo(capsula(.092, .24, camisa, [0, -.17, 0]), codo); h.position.set(s * .31, 1.38, 0); h.userData.codo = codo; return h; };
  const izq = brazo(-1), der = brazo(1);
  const torso = pieza(new T.CapsuleGeometry(.27, .36, 8, 20), camisa, [0, 1.13, 0]); torso.scale.z = .82;
  const g = grupo(torso, tubo(.1, .1, .14, piel, [0, 1.52, 0]), cabeza, izq, der, ...[-.14, .14].flatMap(x => [capsula(.11, .34, pantalon, [x, .77, .2], [Math.PI / 2, 0, 0]), capsula(.095, .4, pantalon, [x, .4, .44]), caja(.19, .13, .34, zapato, [x, .08, .5], undefined, .06)]));
  return Object.assign(g, { cabeza, izq, der, ojos, torso });
}
const silla = (c, m) => grupo(caja(.68, .08, .62, c, [0, .6, 0]), caja(.68, .5, .07, c, [0, 1.12, -.36], [-.08, 0, 0]), ...[[-.28, .25], [.28, .25], [-.28, -.28], [.28, -.28]].map(([x, z]) => tubo(.03, .03, .6, m, [x, .3, z])));
const mesa = (c, m) => grupo(caja(1.5, .08, .82, c, [0, 1.02, 0]), ...[[-.66, .32], [.66, .32], [-.66, -.32], [.66, -.32]].map(([x, z]) => tubo(.035, .035, 1, m, [x, .5, z])));
// Pose de brazos sobre la mesa
const apoyar = (p, k = 1) => { for (const [b, s] of [[p.izq, -1], [p.der, 1]]) { b.rotation.set(-.75 * k, 0, s * .12); b.userData.codo.rotation.set(-.85, 0, -s * .35); } };

function luces(e, cielo, piso, c, f, h) {
  e.add(new T.HemisphereLight(cielo, piso, h)); const s = new T.DirectionalLight(c, f); s.position.set(-4, 9, 7); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.radius = 6; s.shadow.normalBias = .03; s.shadow.bias = -.0005;
  Object.assign(s.shadow.camera, { left: -9, right: 9, top: 9, bottom: -7, near: 1, far: 30 }); e.add(s);
}
const lona = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return [c.getContext('2d'), t]; };

// ---------- Salón tradicional ----------
const gris = new T.Scene(); gris.background = new T.Color('#aeb0a8');
luces(gris, '#e6e8e2', '#77766f', '#f4f4ea', 1.5, 1.7);
gris.add(pieza(new T.PlaneGeometry(40, 14), '#c3c5bb', [0, 7, -4.3]), pieza(new T.PlaneGeometry(40, 2.1), '#94998f', [0, 1.05, -4.28]), pieza(new T.PlaneGeometry(40, 30), '#96938a', [0, 0, 0], [-Math.PI / 2, 0, 0]));
for (let i = -9; i < 10; i++) gris.add(caja(.02, .006, 26, '#85827a', [i * 1.3, .003, 0], undefined, .002)); for (let i = -4; i < 8; i++) gris.add(caja(30, .006, .02, '#85827a', [0, .003, i * 1.3], undefined, .002));
{
  const [x, t] = lona(1280, 660); x.fillStyle = '#40574c'; x.fillRect(0, 0, 1280, 660); x.fillStyle = '#ffffff0b'; for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(Math.random() * 1280, Math.random() * 660, 170, 34, -.3, 0, TAU); x.fill(); }
  const texto = () => { x.fillStyle = '#e9ece2'; x.font = '68px Gochi, cursive'; x.fillText('Copiar de la página 47 a la 52', 90, 130); x.font = '54px Gochi, cursive'; ['1. En silencio.', '2. Sin adelantarse.', '3. Entra en el examen.'].forEach((l, i) => x.fillText(l, 130, 250 + i * 92)); x.fillRect(90, 156, 720, 3); t.needsUpdate = true; };
  texto(); document.fonts?.load('60px Gochi').then(texto);
  gris.add(caja(6.7, 3.6, .1, '#8a7a63', [0, 2.95, -4.24]), pieza(new T.PlaneGeometry(6.4, 3.3), new T.MeshStandardMaterial({ map: t, roughness: .95 }), [0, 2.95, -4.18]), caja(6.4, .07, .2, '#8a7a63', [0, 1.13, -4.12]));
}
const aguja = (l, g, c) => { const h = grupo(caja(g, l, .02, c, [0, l / 2, 0], undefined, .008)); h.position.z = .07; return h; };
const horas = aguja(.24, .05, '#33343a'), minutos = aguja(.36, .035, '#33343a'), segundos = aguja(.4, .016, '#a4433c');
gris.add(en(grupo(tubo(.55, .55, .1, '#4c4d50', [0, 0, 0], [Math.PI / 2, 0, 0], 40), tubo(.49, .49, .02, '#f1f1ea', [0, 0, .05], [Math.PI / 2, 0, 0], 40), ...Array.from({ length: 12 }, (_, i) => caja(.025, .07, .01, '#55565a', [Math.sin(i / 12 * TAU) * .42, Math.cos(i / 12 * TAU) * .42, .065], [0, 0, -i / 12 * TAU], .004)), horas, minutos, segundos), -4.15, 4.1, -4.2));
const UNIF = { camisa: '#8d949c', pantalon: '#5c626b', pelo: '#4a4440', piel: '#b89a86' }, filas = [];
for (const z of [-2.35, -.55, 1.25]) for (const x of [-4.8, -2.4, 0, 2.4, 4.8]) {
  if (z > 1 && x === 0) continue;
  const p = persona({ ...UNIF, piel: ['#b89a86', '#957663', '#c4aa97'][(filas.length * 7) % 3] }); apoyar(p); p.cabeza.rotation.x = .38; p.rotation.y = Math.PI;
  p.position.set(x, 0, z); gris.add(p, en(silla('#8c8577', '#66686c'), x, 0, z, Math.PI), en(mesa('#a89c88', '#66686c'), x, 0, z - .88)); filas.push(p);
}
const profe = persona({ camisa: '#777d84', pantalon: '#4d5158', pelo: '#6b6761', piel: '#b89a86' }); // de pie, junto al tablero
profe.children.slice(5).forEach((m, i) => { const x = i < 3 ? -.14 : .14; if (i % 3 === 0) { m.rotation.x = 0; m.position.set(x, .65, 0); } else m.position.z = i % 3 === 1 ? 0 : .08; });
profe.der.rotation.set(-2.2, 0, .2); en(profe, 2.5, 0, -3.5, -.5, 1.22); gris.add(profe);

const triste = persona({ ...UNIF, pelo: '#4a2f28', piel: '#c08d72', cola: true });
gris.add(en(silla('#8c8577', '#66686c'), 0, 0, 1.25, Math.PI), en(mesa('#a89c88', '#66686c'), 0, 0, .37), caja(.62, .04, .42, '#e4e2d8', [-.1, 1.08, .4], [0, .1, 0], .01));

// ---------- Salón dentro de la computadora ----------
const color = new T.Scene(); color.background = new T.Color('#69bdf2');
luces(color, '#ffffff', '#ffb98a', '#fff1d4', 3, 1.75);
const V = '#3b0610', B = '#fff6e6', O = '#f7b02c', C = '#ff6550', M = '#58b98a', A = '#3f8fd0';
color.add(caja(10.6, .5, 9.4, '#f3e3cf', [0, -.32, .3], undefined, .2), caja(9.6, .03, 5.9, '#e0cbb1', [0, -.075, -.75], undefined, .015), caja(3.4, .03, 1.5, '#e8d6bf', [0, -.068, 3.45], undefined, .015));
for (let f = 0; f < 6; f++) for (let k = 0; k < 11; k++) { const n = f * 11 + k, t = { 3: O, 14: C, 31: M, 40: O, 52: C, 8: M, 64: A, 22: A }[n]; color.add(caja(.76, .12, .82, t || B, [(k - 5) * .86, -.045, -3.2 + f * .95], undefined, .07)); }
color.add(caja(8.5, 5.3, .26, '#f3e3cf', [0, 2.95, -4.45], undefined, .2), caja(8.05, 4.85, .05, V, [0, 2.95, -4.31], undefined, .12), tubo(.16, .16, 7.6, '#d9c3a8', [0, .16, -4.42], [0, 0, Math.PI / 2]));
const [px, pantalla] = lona(1500, 880);
color.add(pieza(new T.PlaneGeometry(7.75, 4.55), new T.MeshBasicMaterial({ map: pantalla, toneMapped: false }), [0, 2.95, -4.27]));
const brilloP = new T.PointLight('#ffe2a8', 14, 9); brilloP.position.set(0, 3, -2.6); color.add(brilloP);

// Compañeros en videollamada: 12 en total, contando al profe y a la estudiante
const GENTE = [['#f7b02c', '#8a5237', '#2a1a18', '#3f8fd0', 0], ['#58b98a', '#f0c3a0', '#b8622b', '#ff6550', 1], ['#ff9db0', '#c98a63', '#3a2018', '#58b98a', 2], ['#7cc8f5', '#5c3524', '#17100e', '#f7b02c', 3], ['#ff6550', '#eab58f', '#5a3420', '#fff6e6', 1], ['#3b7f6c', '#c98a63', '#1f1512', '#ff9db0', 4], ['#c9a0e8', '#f5d0b2', '#e0a040', '#3b0610', 0], ['#ffd98f', '#8a5237', '#2a1a18', '#ff6550', 2], ['#4fb4ee', '#eab58f', '#7a3a1c', '#58b98a', 3], ['#ff8f70', '#5c3524', '#17100e', '#7cc8f5', 4], ['#8fd6b0', '#c98a63', '#4a2a1c', '#c9a0e8', 1]];
function pintarPantalla(t) {
  const x = px, W = 355, H = 236; x.fillStyle = V; x.fillRect(0, 0, 1500, 880);
  x.fillStyle = B; x.font = '700 40px Gabarito, sans-serif'; x.fillText('Clase de robótica', 34, 66);
  x.fillStyle = Math.sin(t * 3) > -.4 ? C : '#8c1a2c'; x.beginPath(); x.arc(1318, 52, 13, 0, TAU); x.fill(); x.fillStyle = B; x.font = '600 32px Figtree, sans-serif'; x.fillText('En vivo', 1346, 63);
  for (let i = 0; i < 12; i++) {
    const X = 28 + (i % 4) * (W + 9), Y = 104 + Math.floor(i / 4) * (H + 14); x.save(); x.beginPath(); x.roundRect(X, Y, W, H, 20); x.clip(); x.translate(X + W / 2, Y);
    if (i === 5) { // el profe muestra un robot
      x.fillStyle = '#10304f'; x.fillRect(-W / 2, 0, W, H); x.save(); x.translate(0, 118 + Math.sin(t * 3) * 7); x.fillStyle = O; x.beginPath(); x.roundRect(-62, -72, 124, 90, 28); x.fill(); x.fillStyle = V; x.beginPath(); x.roundRect(-46, -54, 92, 52, 20); x.fill(); x.fillStyle = '#8ff0ff'; const p = t % 3 < .15 ? 4 : 26; x.fillRect(-27, -28 - p / 2, 15, p); x.fillRect(12, -28 - p / 2, 15, p); x.fillStyle = B; x.beginPath(); x.roundRect(-46, 26, 92, 80, 18); x.fill(); x.strokeStyle = O; x.lineWidth = 16; x.lineCap = 'round'; x.beginPath(); x.moveTo(56, 48); x.lineTo(92, 20 + Math.sin(t * 7) * 18); x.moveTo(-56, 48); x.lineTo(-88, 78); x.stroke(); x.restore();
    } else {
      const [f, piel, pelo, ropa, e] = GENTE[i > 5 ? i - 1 : i], b = Math.sin(t * (1.6 + i * .13) + i * 2) * 5; x.fillStyle = f; x.fillRect(-W / 2, 0, W, H);
      x.fillStyle = '#ffffff40'; if (i % 3 === 0) { x.beginPath(); x.moveTo(-178, 190); x.lineTo(-104, 74); x.lineTo(-20, 190); x.lineTo(60, 100); x.lineTo(178, 210); x.lineTo(178, 240); x.lineTo(-178, 240); x.fill(); } else if (i % 3 === 1) { x.fillRect(74, 34, 78, 92); x.fillRect(-150, 60, 60, 9); x.fillRect(-140, 26, 13, 34); x.fillRect(-122, 18, 13, 42); } else { x.beginPath(); x.arc(118, 74, 38, 0, TAU); x.fill(); x.fillRect(-156, 40, 66, 66); }
      x.translate(0, b); x.fillStyle = ropa; x.beginPath(); x.roundRect(-88, 186, 176, 130, 58); x.fill(); x.fillStyle = piel; x.fillRect(-19, 160, 38, 40);
      x.fillStyle = pelo; if (e === 2) { x.beginPath(); x.roundRect(-74, 56, 148, 140, 60); x.fill(); } if (e === 3) for (let k = 0; k < 9; k++) { x.beginPath(); x.arc(Math.cos(k / 8 * Math.PI) * 62, 100 - Math.sin(k / 8 * Math.PI) * 56, 31, 0, TAU); x.fill(); } if (e === 4) { x.beginPath(); x.arc(0, 34, 30, 0, TAU); x.fill(); }
      x.fillStyle = piel; x.beginPath(); x.ellipse(0, 114, 58, 62, 0, 0, TAU); x.fill(); x.fillStyle = pelo; x.beginPath(); x.ellipse(0, 86, 62, 44, 0, Math.PI, 0); x.quadraticCurveTo(e === 1 ? 10 : -10, 62, -62, 90); x.fill();
      x.fillStyle = '#2a1410'; const ab = (t + i * .7) % 3.4 < .14 ? 2 : 9; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 22, 112, 6.5, ab, 0, 0, TAU); x.fill(); } x.beginPath(); x.arc(0, 130, 17 + (Math.sin(t * 5 + i * 3) > .3 ? 4 : 0), 0, Math.PI); x.fill();
      if (i % 4 === 1 || i === 10) { x.save(); x.translate(104, 192); x.rotate(Math.sin(t * 7 + i) * .35); x.strokeStyle = piel; x.lineCap = 'round'; x.lineWidth = 27; x.beginPath(); x.moveTo(0, 24); x.lineTo(0, -40); x.stroke(); x.lineWidth = 10; for (let k = -1; k < 2; k++) { x.beginPath(); x.moveTo(k * 8, -46); x.lineTo(k * 14, -74); x.stroke(); } x.restore(); }
    } x.restore();
  } pantalla.needsUpdate = true;
}

const feliz = persona({ camisa: C, pantalon: '#24507e', pelo: '#4a2f28', piel: '#d59a78', zapato: B, audifonos: O, boca: 'feliz', cola: true });
color.add(en(silla(M, B), 0, 0, 1.25, Math.PI), en(mesa(B, O), 0, 0, .37));
const llama = pieza(new T.ConeGeometry(.12, .42, 14), '#ffb52e', [0, -.08, 0], [Math.PI, 0, 0], { emissive: '#ff7a1c', emissiveIntensity: 1.6 });
const cohete = grupo(pieza(new T.LatheGeometry([[0, 0], [.17, 0], [.27, .28], [.28, .58], [.21, .92], [.1, 1.16], [0, 1.26]].map(q => new T.Vector2(...q)), 28), B, [0, .1, 0]), pieza(new T.ConeGeometry(.135, .3, 20), C, [0, 1.24, 0]), pieza(new T.TorusGeometry(.11, .03, 10, 28), V, [0, .8, .25]), pieza(new T.CircleGeometry(.1, 24), A, [0, .8, .262]), ...[0, 1, 2].map(i => { const h = grupo(caja(.05, .38, .25, C, [0, .2, .33], [.25, 0, 0])); h.rotation.y = i * TAU / 3 + .5; return h; }), llama); color.add(cohete);
const saturno = grupo(bola(.48, O), pieza(new T.TorusGeometry(.76, .06, 10, 48), C, [0, 0, 0], [1.25, 0, 0])); color.add(saturno);
const lunita = bola(.24, M); color.add(lunita);
const brazo = grupo(tubo(.05, .05, .32, '#5b6475', [0, -.15, 0]), bola(.085, O, [0, -.34, 0])); brazo.position.set(.35, .8, 0); const brazo2 = brazo.clone(); brazo2.position.x = -.35; brazo2.rotation.z = -.25;
const cara = grupo(caja(.68, .5, .48, O, [0, 0, 0], undefined, .15), caja(.52, .3, .04, V, [0, 0, .225], undefined, .02), ...[-.13, .13].map(x => pieza(new T.CapsuleGeometry(.04, .05, 6, 12), '#8ff0ff', [x, .01, .245], [0, 0, 0], { emissive: '#46d9ff', emissiveIntensity: 1.4 })), tubo(.02, .02, .18, '#5b6475', [0, .33, 0]), bola(.06, C, [0, .45, 0])); cara.position.y = 1.26;
const robot = grupo(cara, brazo, brazo2, caja(.58, .52, .42, B, [0, .68, 0], undefined, .12), caja(.3, .18, .03, A, [0, .72, .21], undefined, .01), ...[-.15, .15].flatMap(x => [tubo(.07, .07, .24, '#5b6475', [x, .34, 0]), caja(.22, .16, .36, C, [x, .14, .05], undefined, .06)])); color.add(en(robot, 2.55, 0, .9, -.35, 1.15));
const colaG = grupo(capsula(.05, .5, '#e8923a', [0, .28, 0])); colaG.position.set(-.38, .16, 0);
const cabezaG = grupo(bola(.23, '#e8923a'), ...[-.13, .13].map(x => pieza(new T.ConeGeometry(.08, .16, 4), '#e8923a', [x, .2, 0])), ...[-.08, .08].map(x => pieza(new T.CapsuleGeometry(.012, .05, 4, 8), V, [x, 0, .222], [0, 0, 1.57])), bola(.03, C, [0, -.055, .225])); cabezaG.position.set(.36, .33, .08);
const lomo = pieza(new T.CapsuleGeometry(.23, .42, 8, 20), '#e8923a', [0, .22, 0], [0, 0, 1.5]); color.add(en(grupo(lomo, colaG, cabezaG), -2.5, .02, 1.9, .35, 1.15));
color.add(en(grupo(tubo(.3, .22, .42, C, [0, .21, 0]), ...[0, 1, 2, 3, 4, 5, 6].map(i => { const h = pieza(new T.SphereGeometry(.17, 14, 10), M, [Math.sin(i * .9) * .2, .72 + i % 3 * .16, Math.cos(i * .9) * .2], [Math.cos(i * .9) * .5, 0, -Math.sin(i * .9) * .6]); h.scale.set(.6, 1.9, .35); return h; })), -3.75, 0, .3));
color.add(en(grupo(...[[-.3, .1, .16], [.3, .1, -.16]].map(([x, z, r]) => tubo(.04, .04, 1.9, '#a8683a', [x, .92, z], [-.1, 0, -r])), tubo(.04, .04, 1.85, '#a8683a', [0, .9, -.35], [.28, 0, 0]), caja(1.3, .06, .16, '#a8683a', [0, .72, .3]), caja(1.25, .95, .05, B, [0, 1.24, .2], [-.1, 0, 0]), pieza(new T.CircleGeometry(.24, 26), C, [-.2, 1.32, .225], [-.1, 0, 0]), pieza(new T.CircleGeometry(.16, 26), A, [.28, 1.1, .255], [-.1, 0, 0])), -3.4, 0, -1.7, .4));
color.add(caja(.85, .04, .55, V, [0, 1.09, .32], undefined, .015), caja(.85, .54, .035, V, [0, 1.35, .03], [-.2, 0, 0], .015));
const nubes = [[-7.2, 5, -7, 1.5], [7.4, 3.6, -7, 1.7], [-6.6, 1.2, -6, 1.2], [6.4, 6.6, -8, 1.3], [-3, 7.4, -9, 1.6]].map(([x, y, z, s]) => { const n = grupo(...[[0, 0, .62], [.6, -.1, .46], [-.62, -.12, .44], [.22, .3, .42]].map(([a, b, r]) => { const m = bola(r, '#ffffff', [a, b, 0], { emissive: '#ffffff', emissiveIntensity: .25 }); m.castShadow = false; return m; })); color.add(en(n, x, y, z, 0, s)); return n; });
const bloques = [['</>', C], ['<3', M], ['+1', O]].map(([s, c], i) => { const [x, t] = lona(128, 128); x.fillStyle = c; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fff6e6'; x.font = '800 52px Gabarito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 64, 68); const m = pieza(new RoundedBoxGeometry(.55, .55, .55, 3, .07), new T.MeshStandardMaterial({ map: t, roughness: .6 })); color.add(m); return m; });

for (const [e, p] of [[gris, triste], [color, feliz]]) { p.position.set(0, 0, 1.25); p.rotation.y = Math.PI - (p === feliz ? .8 : .42); e.add(p); }
apoyar(triste); apoyar(feliz);

// ---------- Cámara, línea y movimiento ----------
let render, camara, ancho = 1, alto = 1, corte = .34, destino = .34, tocado = false, visible = false, inicio = 0, mx = 0, ultimaPantalla = -1, sucio = true;
function medir() {
  ancho = lienzo.clientWidth; alto = lienzo.clientHeight; render.setSize(ancho, alto, false); camara.aspect = ancho / alto;
  camara.fov = camara.aspect < 1 ? 50 : 36; camara.updateProjectionMatrix(); sucio = true;
}
function poner(v) { destino = Math.min(.97, Math.max(.03, v)); manija.setAttribute('aria-valuenow', Math.round(destino * 100)); sucio = true; }
const suave = (a, b, k) => a + (b - a) * k;
function cuadro(ms) {
  if (!visible) return; const t = quieto ? 1 : ms / 1000;
  if (!tocado && !quieto) { inicio ||= t; const s = t - inicio; destino = s < 1 ? .9 : s < 4.2 ? .9 - .72 * (1 - Math.cos(Math.min(1, (s - 1) / 3.2) * Math.PI)) / 2 : suave(destino, .34, .04); }
  if (quieto && !sucio) return; sucio = false;
  corte = quieto ? destino : suave(corte, destino, .22); marco.style.setProperty('--corte', corte * 100 + '%');
  const chico = camara.aspect < 1, lado = 1.5 + mx * 1.1; camara.position.set(lado, chico ? 4.1 : 3.7, chico ? 10.8 : 9.2); camara.lookAt(chico ? .1 : 0, chico ? 2.05 : 2.25, -1);
  // Aburrida: cabeceo lento, mano en la cara, reloj que casi no avanza
  const r = Math.sin(t * .7); triste.cabeza.rotation.set(.3 + r * .07, -1.1, .2); triste.cabeza.position.set(.03, 1.79 + r * .012, .1); triste.torso.rotation.x = .1;
  triste.izq.rotation.set(-.85, 0, -.25); triste.izq.userData.codo.rotation.set(-1.95, 0, .1); triste.ojos.forEach(o => o.scale.y = .35 + .15 * r);
  const tic = Math.floor(t * .5); segundos.rotation.z = -(tic / 60) * TAU; minutos.rotation.z = -.62 * TAU; horas.rotation.z = -.3 * TAU;
  filas.forEach((p, i) => p.cabeza.rotation.x = .38 + Math.sin(t * .6 + i % 5 * .2) * .03);
  // Feliz: saluda, se ríe y todo a su alrededor se mueve
  const b = Math.sin(t * 3.2); feliz.cabeza.rotation.set(-.12 + b * .04, -1.3 + Math.sin(t * .8) * .28, -.12 + b * .05); feliz.cabeza.position.y = 1.86 + Math.abs(b) * .03;
  feliz.der.rotation.set(0, 0, 2.2 + Math.sin(t * 7) * .1); feliz.der.userData.codo.rotation.set(0, 0, .5 + Math.sin(t * 7) * .38); feliz.ojos.forEach(o => o.scale.y = t % 3.6 < .13 ? .12 : 1);
  const v = t * .55; cohete.position.set(Math.sin(v) * 4.1, 3.7 + Math.sin(v * 2) * .8, -1.7 + Math.cos(v) * 1.5); cohete.rotation.set(0, 0, -Math.cos(v) * 1.25); llama.scale.y = 1 + Math.sin(t * 36) * .2;
  saturno.position.set(3.75, 3.5 + Math.sin(t * .9) * .16, -1.6); saturno.rotation.set(.2, t * .5, .3); lunita.position.set(3.75 + Math.cos(t) * 1.15, 3.5 + Math.sin(t) * .5, -1.6 + Math.sin(t) * .8);
  brazo.rotation.z = 2.4 + Math.sin(t * 6) * .3; cara.rotation.y = -.2 + Math.sin(t * .9) * .3; robot.position.y = Math.abs(Math.sin(t * 2.4)) * .1;
  colaG.rotation.z = .5 + Math.sin(t * 1.6) * .4; lomo.scale.set(1 + Math.sin(t * 1.8) * .03, 1, 1 + Math.sin(t * 1.8) * .03);
  bloques.forEach((m, i) => { m.position.set([-2.5, -4.2, 1.7][i], [3.5, 3.1, 4.7][i] + Math.sin(t * 1.3 + i * 2) * .18, [-1.6, -2.4, -2.2][i]); m.rotation.set(Math.sin(t * .7 + i) * .35, Math.sin(t * .6 + i) * .6, .1); });
  nubes.forEach((n, i) => n.position.x += Math.sin(t * .2 + i) * .002);
  if (t - ultimaPantalla > .08 || quieto) { pintarPantalla(t); ultimaPantalla = t; }
  const X = Math.round(ancho * corte); render.setScissorTest(true);
  render.setScissor(0, 0, X, alto); render.render(gris, camara); render.setScissor(X, 0, ancho - X, alto); render.render(color, camara);
}
function empezar() {
  try { render = new T.WebGLRenderer({ canvas: lienzo, antialias: true }); } catch { return; }
  render.setPixelRatio(Math.min(devicePixelRatio, 1.75)); render.shadowMap.enabled = true; render.shadowMap.type = T.PCFSoftShadowMap; render.toneMapping = T.ACESFilmicToneMapping; render.toneMappingExposure = 1.1;
  camara = new T.PerspectiveCamera(36, 1, .1, 60); new ResizeObserver(medir).observe(lienzo); medir(); marco.classList.add('lista');
  render.setAnimationLoop(cuadro);
}
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); empezar(); } }, { rootMargin: '700px' }).observe(marco);
new IntersectionObserver(e => { visible = e[0].isIntersecting; sucio = true; }, { threshold: .25 }).observe(marco);

let agarrado = false; const lugar = e => (e.clientX - marco.getBoundingClientRect().left) / marco.clientWidth;
marco.addEventListener('pointerdown', e => { agarrado = tocado = true; marco.setPointerCapture(e.pointerId); poner(lugar(e)); });
marco.addEventListener('pointermove', e => { mx = lugar(e) - .5; if (agarrado) poner(lugar(e)); });
for (const f of ['pointerup', 'pointercancel']) marco.addEventListener(f, () => agarrado = false);
manija.addEventListener('keydown', e => { const d = { ArrowLeft: -.05, ArrowDown: -.05, ArrowRight: .05, ArrowUp: .05, Home: -1, End: 1 }[e.key]; if (d) { e.preventDefault(); tocado = true; poner(destino + d); } });

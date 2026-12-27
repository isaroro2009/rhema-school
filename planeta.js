// El planeta 3D de la portada. Cada aldea ocupa un cuarto del planeta;
// al bajar por la página, el planeta gira hasta poner arriba la que toca.
import * as T from 'three';
import { RoundedBoxGeometry } from './lib/RoundedBoxGeometry.js';

const escena = document.querySelector('.viaje'), lienzo = document.querySelector('#planeta');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const R = 2, TAU = Math.PI * 2;

const render = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
render.setPixelRatio(Math.min(devicePixelRatio, 2));
render.shadowMap.enabled = true;
render.shadowMap.type = T.PCFSoftShadowMap;
render.toneMapping = T.ACESFilmicToneMapping;
render.toneMappingExposure = 1.25;

const mundo = new T.Scene(), camara = new T.PerspectiveCamera(30, 1, .1, 60);
camara.position.set(0, 2.2, 14); camara.lookAt(0, 0, 0);
mundo.add(new T.HemisphereLight('#ffe9cf', '#5a1a3a', 1.5));
const sol = new T.DirectionalLight('#fff0d6', 3.4);
sol.position.set(-5, 8, 7); sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 5; sol.shadow.bias = -.0006; sol.shadow.normalBias = .03;
Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 26 });
const contra = new T.DirectionalLight('#7fb8ff', 1.6); contra.position.set(6, 3, -6);
mundo.add(sol, contra);

// ---------- Piezas ----------
const mats = {};
const mat = (c, o = {}) => mats[c + JSON.stringify(o)] ??= new T.MeshStandardMaterial({ color: c, roughness: .72, ...o });
const pieza = (g, c, p = [0, 0, 0], r = [0, 0, 0], o) => { const m = new T.Mesh(g, typeof c === 'string' ? mat(c, o) : c); m.position.set(...p); m.rotation.set(...r); m.castShadow = m.receiveShadow = true; return m; };
const caja = (w, h, d, c, p, r, k = .03) => pieza(new RoundedBoxGeometry(w, h, d, 3, Math.min(k, w / 2.1, h / 2.1, d / 2.1)), c, p, r);
const tubo = (a, b, h, c, p, r, n = 24) => pieza(new T.CylinderGeometry(a, b, h, n), c, p, r);
const bola = (r, c, p, o) => pieza(new T.SphereGeometry(r, 28, 20), c, p, [0, 0, 0], o);
const aro = (r, t, c, p, rot) => pieza(new T.TorusGeometry(r, t, 12, 32), c, p, rot);
const grupo = (...h) => { const g = new T.Group(); g.add(...h.filter(Boolean)); return g; };
const V = '#4a0815', B = '#fff6e6', O = '#f7b02c', C = '#ff6550', A = '#4fb4ee', M = '#58b98a', W = '#a8683a', G = '#5b6475';

const rueda = new T.Group();       // gira
const base = new T.Group(); base.add(rueda); mundo.add(base);
const arriba = new T.Vector3(0, 1, 0);
// ang: posición en la rueda (grados desde la aldea); prof: hacia la cámara (+) o hacia atrás (-)
function poner(aldea, ang, prof, obj, escala = 1, giro = 0) {
  const a = (aldea * 90 + ang) * Math.PI / 180, p = prof * Math.PI / 180;
  const d = new T.Vector3(Math.sin(a) * Math.cos(p), Math.cos(a) * Math.cos(p), Math.sin(p));
  const caja = new T.Group(); caja.add(obj); obj.rotation.y += giro; obj.scale.multiplyScalar(escala);
  // primero gira con la rueda, luego se inclina hacia la cámara
  caja.quaternion.setFromAxisAngle(new T.Vector3(0, 0, 1), -a).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), p));
  caja.position.copy(d.multiplyScalar(R - .02)); caja.userData.a = a; rueda.add(caja); return obj;
}

// ---------- Terreno ----------
const suelos = ['#3f8fd0', '#eba52b', '#e8614f', '#57ad7f'].map(c => new T.Color(c));
{
  const g = new T.IcosahedronGeometry(R, 22), p = g.attributes.position, col = new Float32Array(p.count * 3), v = new T.Vector3(), t = new T.Color();
  const ruido = v => Math.sin(v.x * 3.1 + v.z * 2.3) * Math.cos(v.y * 2.7 - v.z * 1.9) + .5 * Math.sin(v.x * 6.3 - v.y * 5.1 + v.z * 7.7);
  for (let i = 0; i < p.count; i += 3) {
    v.set(0, 0, 0); for (let j = 0; j < 3; j++) v.add(new T.Vector3().fromBufferAttribute(p, i + j)); v.divideScalar(3);
    const n = ruido(v), a = (Math.atan2(v.x, v.y) + TAU + n * .09) % TAU, k = Math.round(a / (TAU / 4)) % 4;
    t.copy(suelos[k]).offsetHSL(n * .008, 0, n * .022 + (Math.random() - .5) * .028);
    for (let j = 0; j < 3; j++) t.toArray(col, (i + j) * 3);
  }
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + ruido(v) * .009); p.setXYZ(i, v.x, v.y, v.z); }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals();
  const tierra = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .9 }));
  tierra.receiveShadow = tierra.castShadow = true; rueda.add(tierra);
}
const arbol = (c = M, alto = 1) => grupo(tubo(.035, .05, .3 * alto, W, [0, .15 * alto, 0]), bola(.17, c, [0, .4 * alto, 0]), bola(.12, c, [.1, .32 * alto, .05]), bola(.11, c, [-.1, .34 * alto, .02]));
const pino = (c = '#2f8a6a') => grupo(tubo(.03, .04, .12, W, [0, .06, 0]), tubo(0, .18, .26, c, [0, .24, 0], undefined, 9), tubo(0, .14, .22, c, [0, .38, 0], undefined, 9), tubo(0, .09, .18, c, [0, .51, 0], undefined, 9));
const roca = (s = .1) => pieza(new T.DodecahedronGeometry(s), '#d9cdbf', [0, s * .5, 0], [s * 9, s * 20, 0], { flatShading: true });
const farol = () => grupo(tubo(.015, .02, .5, V, [0, .25, 0]), bola(.06, '#ffe08a', [0, .53, 0], { emissive: '#ffb52e', emissiveIntensity: 1.2 }));

// ---------- Tecnología ----------
const brazoD = grupo(tubo(.035, .035, .24, G, [0, -.1, 0]), bola(.06, O, [0, -.24, 0])); brazoD.position.set(.25, .52, 0);
const brazoI = brazoD.clone(); brazoI.position.x = -.25; brazoI.rotation.z = -.25;
const ojos = [-.09, .09].map(x => pieza(new T.CapsuleGeometry(.03, .035, 6, 12), '#8ff0ff', [x, .01, .162], [0, 0, 0], { emissive: '#46d9ff', emissiveIntensity: 1.6 }));
const cabeza = grupo(caja(.46, .34, .32, O, [0, 0, 0], undefined, .1), caja(.36, .2, .03, V, [0, 0, .15], undefined, .015), ...ojos, tubo(.012, .012, .14, G, [0, .23, 0]), bola(.04, C, [0, .31, 0]), tubo(.05, .05, .05, C, [.25, 0, 0], [0, 0, Math.PI / 2]), tubo(.05, .05, .05, C, [-.25, 0, 0], [0, 0, Math.PI / 2]));
cabeza.position.y = .83;
const robot = grupo(cabeza, brazoD, brazoI, tubo(.06, .06, .08, G, [0, .63, 0]), caja(.4, .36, .28, B, [0, .43, 0], undefined, .08), caja(.2, .13, .02, A, [0, .46, .14], undefined, .01), bola(.022, C, [-.06, .34, .14]), bola(.022, O, [0, .34, .14]), bola(.022, M, [.06, .34, .14]), tubo(.055, .055, .16, G, [-.1, .2, 0]), tubo(.055, .055, .16, G, [.1, .2, 0]), caja(.15, .1, .24, C, [-.1, .08, .03], undefined, .04), caja(.15, .1, .24, C, [.1, .08, .03], undefined, .04));
poner(0, 0, 14, robot, 1.05);
const antena = grupo(pieza(new T.SphereGeometry(.24, 28, 12, 0, TAU, 0, 1.15), mat(B, { side: T.DoubleSide }), [0, 0, 0], [Math.PI, 0, 0]), tubo(.01, .01, .2, G, [0, .0, 0]), bola(.03, C, [0, .11, 0]));
antena.position.y = .98; antena.rotation.set(.7, 0, -.4);
poner(0, -23, -3, grupo(caja(.6, .5, .5, B, [0, .25, 0]), caja(.66, .07, .56, V, [0, .53, 0]), caja(.15, .27, .03, A, [-.14, .15, .25]), caja(.2, .15, .03, '#ffdf8a', [.14, .3, .25]), tubo(.03, .04, .3, G, [0, .7, 0]), antena), 1);
const llama = pieza(new T.ConeGeometry(.07, .26, 14), '#ffb52e', [0, -.02, 0], [Math.PI, 0, 0], { emissive: '#ff7a1c', emissiveIntensity: 1.8 });
const cohete = grupo(pieza(new T.LatheGeometry([[0, 0], [.1, 0], [.16, .16], [.17, .34], [.13, .55], [.06, .7], [0, .76]].map(q => new T.Vector2(...q)), 28), B, [0, .12, 0]), pieza(new T.ConeGeometry(.085, .19, 20), C, [0, .8, 0]), aro(.065, .02, V, [0, .52, .158]), pieza(new T.CircleGeometry(.062, 20), A, [0, .52, .168]), ...[0, 1, 2].map(i => { const h = grupo(caja(.03, .22, .15, C, [0, .18, .2], [.25, 0, 0])); h.rotation.y = i * TAU / 3 + .5; return h; }), llama);
poner(0, 24, -4, grupo(tubo(.28, .32, .06, G, [0, .03, 0]), caja(.06, .8, .06, V, [-.27, .42, -.08]), caja(.2, .03, .04, V, [-.17, .62, -.08])), 1);
poner(0, 24, -4, cohete, 1);
poner(0, 14, 24, grupo(tubo(.02, .02, .3, W, [-.07, .13, 0], [0, 0, -.3]), tubo(.02, .02, .3, W, [.07, .13, 0], [0, 0, .3]), tubo(.02, .02, .3, W, [0, .13, -.07], [-.3, 0, 0]), grupo(tubo(.06, .045, .34, A, [0, 0, 0]), tubo(.075, .075, .07, V, [0, .18, 0]))), .9, .4).children[3].position.set(0, .32, 0);
rueda.children.at(-1).children[0].children[3].rotation.z = -.9;
poner(0, -13, 26, grupo(caja(.34, .02, .24, G, [0, .03, 0], undefined, .01), caja(.34, .23, .02, V, [0, .15, -.13], [-.2, 0, 0], .01), caja(.29, .18, .01, A, [0, .152, -.115], [-.2, 0, 0], .004), caja(.12, .015, .005, B, [-.05, .19, -.115], [-.2, 0, 0], .002), caja(.16, .015, .005, O, [-.02, .15, -.107], [-.2, 0, 0], .002)), 1.05, .2);
poner(0, 37, 8, pino()); poner(0, -38, 10, pino(), .8); poner(0, 34, 22, roca(.09)); poner(0, 5, -16, pino(), 1.1); poner(0, -34, -10, farol());

// ---------- Emprendimiento ----------
const toldo = (n, w) => grupo(...Array.from({ length: n }, (_, i) => caja(w / n, .035, .42, i % 2 ? B : C, [-w / 2 + w / n * (i + .5), 0, 0], undefined, .012)), ...Array.from({ length: n }, (_, i) => tubo(w / n / 2, w / n / 2, .03, i % 2 ? B : C, [-w / 2 + w / n * (i + .5), -.02, .21], [Math.PI / 2, 0, 0])));
const techo = toldo(8, 1.02); techo.position.set(0, .84, .12); techo.rotation.x = .38;
poner(1, 0, 8, grupo(caja(.92, .36, .36, W, [0, .18, .08]), caja(.98, .05, .44, B, [0, .38, .08]), ...[[-.42, .24], [.42, .24], [-.42, -.16], [.42, -.16]].map(([x, z]) => tubo(.022, .022, .9, B, [x, .45, z])), techo, ...[-.3, -.2, -.25].map((x, i) => bola(.055, C, [x, .455 + (i === 2) * .07, .12])), ...[-.05, .05].map(x => tubo(.045, .045, .13, A, [x, .47, .1])), caja(.17, .15, .12, O, [.26, .48, .1]), caja(.05, .15, .13, C, [.26, .482, .1]), caja(.34, .15, .02, V, [0, .21, .27])), 1.08);
const moneda = grupo(tubo(.2, .2, .05, '#ffcf4a', [0, 0, 0], [Math.PI / 2, 0, 0], 40), aro(.17, .018, '#e09a18', [0, 0, .025]), caja(.05, .2, .02, '#e09a18', [0, 0, .03]), caja(.13, .035, .02, '#e09a18', [0, .05, .03]), caja(.13, .035, .02, '#e09a18', [0, -.05, .03]));
poner(1, 21, 14, grupo(...[0, 1, 2, 3, 4].map(i => tubo(.13, .13, .045, i % 2 ? '#e8a21d' : '#ffcf4a', [i % 2 * .015, .03 + i * .048, 0])), ...[0, 1].map(i => tubo(.13, .13, .045, '#ffcf4a', [.24, .03 + i * .048, .08])), moneda), 1); moneda.position.set(.05, .62, 0);
const casa = (c, t, h = .5) => grupo(caja(.42, h, .4, c, [0, h / 2, 0]), pieza(new T.ConeGeometry(.38, .26, 4), t, [0, h + .13, 0], [0, Math.PI / 4, 0]), caja(.11, .2, .03, V, [-.08, .11, .2]), caja(.11, .11, .03, '#ffdf8a', [.09, h - .14, .2]), caja(.11, .11, .03, '#ffdf8a', [-.08, h - .14, .2]));
poner(1, -25, -2, casa(B, V, .72), 1); poner(1, -36, 6, casa(A, B, .45), .9); poner(1, 32, -4, casa(C, V, .6), 1);
poner(1, -16, 24, grupo(caja(.26, .2, .22, W, [0, .1, 0]), caja(.05, .205, .225, B, [0, .1, 0]), caja(.19, .15, .17, '#c98a55', [.02, .28, 0], [0, .3, 0])), 1, -.3);
poner(1, 12, 27, grupo(caja(.3, .17, .2, A, [0, .16, 0]), caja(.14, .13, .19, B, [.2, .14, 0]), ...[[-.09, .1], [.18, .1], [-.09, -.1], [.18, -.1]].map(([x, z]) => tubo(.05, .05, .04, V, [x, .05, z], [Math.PI / 2, 0, 0]))), 1.05, -.35);
poner(1, 40, 14, arbol('#e07a2c')); poner(1, -44, 16, arbol('#e07a2c', .9), .85); poner(1, 8, -14, arbol('#c95f2a', 1.4), 1.1); poner(1, 28, 24, farol());

// ---------- Arte ----------
const pincel = pieza(new T.SphereGeometry(.07, 16, 12), C, [0, 1.02, 0]); pincel.scale.y = 1.7;
poner(2, 0, 10, grupo(...[[-.22, .12, .16], [.22, .12, -.16]].map(([x, z, r]) => tubo(.022, .026, 1.02, W, [x, .5, z], [-.1, 0, -r])), tubo(.022, .026, 1, W, [0, .48, -.2], [.28, 0, 0]), caja(.86, .035, .1, W, [0, .33, .2]), caja(.84, .62, .04, B, [0, .67, .13], [-.1, 0, 0]), caja(.76, .54, .015, '#8fd2f5', [0, .672, .155], [-.1, 0, 0], .005), bola(.075, O, [.2, .78, .16]), grupo(pieza(new T.CircleGeometry(.26, 24, 0, Math.PI), M, [-.15, .425, .185], [-.1, 0, 0]), pieza(new T.CircleGeometry(.2, 24, 0, Math.PI), '#2f8a6a', [.17, .425, .19], [-.1, 0, 0]))), 1.02);
poner(2, -22, 4, grupo(tubo(.095, .095, .72, O, [0, .62, 0], undefined, 6), tubo(.1, .1, .07, G, [0, 1.01, 0], undefined, 20), tubo(.09, .1, .1, C, [0, 1.09, 0]), pieza(new T.ConeGeometry(.095, .19, 6), '#f3d3a4', [0, .165, 0], [Math.PI, 0, 0]), pieza(new T.ConeGeometry(.035, .07, 6), V, [0, .1, 0], [Math.PI, 0, 0])), 1).rotation.z = .16;
poner(2, 20, 2, grupo(tubo(.03, .05, .8, W, [0, .45, 0]), tubo(.06, .06, .1, G, [0, .88, 0]), pincel), 1).rotation.z = -.2;
const lata = c => grupo(tubo(.11, .11, .2, B, [0, .1, 0]), tubo(.095, .095, .02, c, [0, .2, 0]), caja(.05, .13, .02, c, [.03, .14, .105]));
poner(2, 13, 25, lata(A)); poner(2, 19, 21, lata(O), .85); poner(2, 7, 29, lata(C), .75);
const claqueta = caja(.5, .07, .05, B, [.0, .43, 0], undefined, .01); claqueta.rotation.z = .22; claqueta.position.y = .47;
poner(2, -14, 25, grupo(caja(.5, .34, .05, V, [0, .19, 0]), caja(.5, .06, .055, B, [0, .37, 0], undefined, .01), claqueta, ...[-.15, 0, .15].map(x => caja(.05, .065, .06, V, [x, .37, 0], [0, 0, -.5], .005)), caja(.34, .02, .055, B, [-.02, .24, 0], undefined, .005), caja(.24, .02, .055, B, [-.07, .16, 0], undefined, .005)), .8, .25);
poner(2, 35, 6, grupo(caja(.7, .1, .45, W, [0, .05, 0]), caja(.76, .1, .08, V, [0, .82, -.12]), ...[-.28, -.17, .17, .28].map(x => tubo(.06, .075, .7, '#b3202e', [x, .45, -.12]))), 1);
poner(2, -37, 4, arbol('#ff9db0', 1.3), 1.1); poner(2, -33, 20, arbol('#ff9db0'), .8); poner(2, 4, -16, arbol('#ff9db0', 1.5), 1.1); poner(2, 29, 25, farol());

// ---------- Mentalidad ----------
const hoja = s => { const f = new T.Shape(); f.moveTo(0, 0); f.quadraticCurveTo(.2, .12, .42, .03); f.lineTo(.42, .055); f.quadraticCurveTo(.2, .16, 0, .05); const m = pieza(new T.ExtrudeGeometry(f, { depth: .5, bevelEnabled: false, curveSegments: 12 }), B); m.scale.x = s; m.material = mat(B, { side: T.DoubleSide }); return m; };
const libro = grupo(hoja(1), hoja(-1), caja(.92, .025, .56, '#b3202e', [0, -.01, .25], undefined, .01), ...[0, 1, 2, 3].flatMap(i => [-1, 1].map(s => caja(.24, .004, .018, G, [s * .21, .128, .11 + i * .09], [0, 0, -s * .02], .001))));
libro.position.set(0, .36, -.2); libro.rotation.x = .5;
poner(3, 0, 13, grupo(tubo(.16, .24, .22, W, [0, .1, -.1]), libro), 1.15);
poner(3, 20, 0, arbol(M, 1.9), 1.5); poner(3, -34, 8, arbol('#7fd0a0', 1.3), 1.1); poner(3, 36, 14, pino(), 1.1); poner(3, -9, -16, pino(), 1.3); poner(3, 8, -18, arbol(M, 1.4), 1.2);
poner(3, -21, 6, grupo(pieza(new T.ConeGeometry(.42, .66, 4), O, [0, .33, 0], [0, Math.PI / 4, 0]), pieza(new T.ConeGeometry(.2, .42, 3), V, [0, .21, .17], [-.32, Math.PI, 0]), tubo(.012, .012, .25, W, [0, .72, 0]), caja(.14, .08, .01, C, [.08, .79, 0], undefined, .004)), 1);
const fuego = grupo(pieza(new T.ConeGeometry(.07, .2, 9), '#ffb52e', [0, .15, 0], [0, 0, 0], { emissive: '#ff8a1c', emissiveIntensity: 1.7 }), pieza(new T.ConeGeometry(.045, .13, 9), '#ff6550', [.05, .11, .03], [0, 0, 0], { emissive: '#ff5a2a', emissiveIntensity: 1.4 }));
poner(3, -13, 26, grupo(...[0, 1, 2].map(i => tubo(.025, .025, .28, W, [0, .04, 0], [Math.PI / 2, 0, i * TAU / 6 + .3])), fuego), 1);
poner(3, 13, 25, grupo(tubo(.24, .24, .02, '#5cc3f2', [0, .015, 0]), ...[0, 1, 2, 3, 4, 5].map(i => { const h = grupo(pieza(new T.SphereGeometry(.055, 12, 8), '#ff9db0', [0, .07, .05], [.6, 0, 0])); h.children[0].scale.set(.7, 1.3, .4); h.rotation.y = i * TAU / 6; return h; }), bola(.03, O, [0, .07, 0])), 1);
poner(3, 26, 24, roca(.1)); poner(3, -28, 22, roca(.08)); poner(3, -43, 14, farol());

// ---------- Cielo ----------
const nube = () => grupo(...[[0, 0, 0, .2], [.2, -.03, 0, .15], [-.21, -.04, .02, .14], [.08, .09, 0, .14]].map(([x, y, z, r]) => bola(r, B, [x, y, z], { emissive: '#ffffff', emissiveIntensity: .12 })));
const orbita = new T.Group(); base.add(orbita);
[[.55, 3.05, .4], [2.3, 3.15, -.5], [3.9, 3, .6], [5.3, 3.2, -.2]].forEach(([a, r, z], i) => { const n = nube(); n.position.set(Math.sin(a) * r, Math.cos(a) * r, z); n.rotation.z = -a; n.scale.setScalar(.75 + i % 2 * .25); orbita.add(n); });
const satelite = grupo(caja(.2, .16, .16, B), caja(.36, .02, .14, A, [.3, 0, 0]), caja(.36, .02, .14, A, [-.3, 0, 0]), pieza(new T.ConeGeometry(.08, .08, 16), O, [0, -.12, 0]), bola(.02, C, [0, .1, 0])); base.add(satelite);
{
  const n = 420, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) p.set([(Math.random() - .5) * 34, (Math.random() - .5) * 20, -6 - Math.random() * 12], i * 3);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
  mundo.add(new T.Points(g, new T.PointsMaterial({ color: '#ffe6bf', size: .055, transparent: true, opacity: .75 })));
}

// ---------- Movimiento ----------
let ancho = 0, alto = 0, chico = false, extra = 0, vel = 0, arrastra = null, mx = 0, my = 0, avance = 0, visible = true;
const mezcla = (a, b, t) => a + (b - a) * t, suave = t => t * t * (3 - 2 * t), lim = (x, a, b) => Math.min(b, Math.max(a, x));
function medir() {
  ancho = lienzo.clientWidth; alto = lienzo.clientHeight; chico = ancho < 820;
  render.setSize(ancho, alto, false); camara.aspect = ancho / alto; camara.updateProjectionMatrix();
}
new ResizeObserver(medir).observe(lienzo); medir();
new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(lienzo);
const meta = () => lim(-escena.getBoundingClientRect().top / (escena.offsetHeight - innerHeight) * 4, 0, 4);

lienzo.addEventListener('pointerdown', e => { arrastra = { x: e.clientX, x0: e.clientX, y0: e.clientY }; lienzo.setPointerCapture(e.pointerId); lienzo.classList.add('agarrado'); });
lienzo.addEventListener('pointermove', e => {
  mx = e.clientX / ancho - .5; my = e.clientY / alto - .5;
  if (arrastra) { vel = (e.clientX - arrastra.x) * .0055; extra += vel; arrastra.x = e.clientX; }
});
const rayo = new T.Raycaster();
lienzo.addEventListener('pointerup', e => {
  if (arrastra && Math.hypot(e.clientX - arrastra.x0, e.clientY - arrastra.y0) < 6) {
    const c = lienzo.getBoundingClientRect();
    rayo.setFromCamera(new T.Vector2((e.clientX - c.left) / ancho * 2 - 1, 1 - (e.clientY - c.top) / alto * 2), camara);
    const h = rayo.intersectObject(rueda, true)[0];
    if (h) { const p = rueda.worldToLocal(h.point.clone()); const k = Math.round(((Math.atan2(p.x, p.y) + TAU) % TAU) / (TAU / 4)) % 4; document.querySelectorAll('.parada')[k + 1].scrollIntoView(); }
  }
  arrastra = null; lienzo.classList.remove('agarrado');
});
lienzo.addEventListener('pointercancel', () => { arrastra = null; lienzo.classList.remove('agarrado'); });

function cuadro(ms) {
  const t = quieto ? 0 : ms / 1000;
  const m = meta(); avance = quieto ? m : mezcla(avance, m, .11);
  if (!arrastra) { extra += vel; vel *= .94; if (m > .05) extra = mezcla(extra, Math.round(extra / TAU) * TAU, .08); }
  const zoom = suave(lim(avance, 0, 1)), tramo = Math.max(0, avance - 1), n = Math.floor(tramo), f = suave(lim((tramo - n - .2) / .6, 0, 1));
  // En la portada gira despacio; en cada aldea se queda quieto
  const giro = (n + f) * Math.PI / 2 * (avance > 1 ? 1 : 0);
  const libre = (1 - zoom) * (Math.sin(t * .22) * .35 + .0);
  rueda.rotation.z = giro + libre - extra * (1 - 0);
  const vista = 2 * 14.2 * Math.tan(Math.PI / 12), medio = vista * camara.aspect / 2;
  if (chico) { base.position.set(0, mezcla(-1.68, -.95, zoom), 0); base.scale.setScalar(mezcla(Math.min(.62, medio / 2.95), Math.min(1.0, medio / 1.55), zoom)); }
  else { base.position.set(mezcla(medio * .46, medio * .47, zoom), mezcla(-.3, -3.75, zoom), 0); base.scale.setScalar(mezcla(Math.min(1.02, medio / 5.6), Math.min(1.72, medio / 3.3), zoom)); }
  // Los objetos brotan del suelo cuando su aldea llega arriba
  for (const h of rueda.children) if (h.userData.a !== undefined) {
    const lejos = Math.abs(((h.userData.a - rueda.rotation.z + Math.PI) % TAU + TAU) % TAU - Math.PI), k = 1 - zoom * suave(lim((lejos - .8) / .3, 0, 1));
    h.visible = k > .01; h.scale.setScalar(Math.max(k, .01));
  }
  base.rotation.x = mezcla(.12, .2, zoom) + my * .06; base.rotation.y = mx * .16;
  orbita.rotation.z = -t * .05; const s = t * .35 + 1; satelite.position.set(Math.sin(s) * 3.25, Math.cos(s) * 3.25, Math.sin(s * .7) * .8); satelite.rotation.set(t * .3, t * .5, -s);
  brazoD.rotation.z = 2.5 + Math.sin(t * 5) * .28 * (Math.sin(t * .8) > -.2); cabeza.rotation.y = mx * .9 + Math.sin(t * .7) * .12; cabeza.rotation.x = my * .4;
  ojos.forEach(o => o.scale.y = t % 3.7 < .13 ? .1 : 1);
  antena.rotation.y = t * .6; moneda.rotation.y = t * 1.6; moneda.position.y = .62 + Math.sin(t * 2) * .04;
  cohete.position.y = .07 + Math.max(0, Math.sin(t * .9)) * .22; llama.visible = Math.sin(t * .9) > .02; llama.scale.y = 1 + Math.sin(t * 34) * .18;
  claqueta.rotation.z = .1 + Math.abs(Math.sin(t * 1.4)) * .25; fuego.scale.set(1, 1 + Math.sin(t * 11) * .14, 1);
  render.render(mundo, camara);
}
document.documentElement.classList.add('con3d');
let previo = -1;
render.setAnimationLoop(ms => { if (!visible) return; if (quieto && meta() === previo && !arrastra && Math.abs(vel) < .001) return; previo = meta(); cuadro(ms); });

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const quietud = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Barra y viaje ---------- */
const viaje = $('.viaje'), barra = $('.barra'), nav = $('#nav'), menu = $('.menu');
function alBajar() {
  const c = viaje.getBoundingClientRect();
  viaje.dataset.paso = Math.max(0, Math.min(4, Math.round(-c.top / innerHeight)));
  barra.classList.toggle('solida', c.bottom < 72 || nav.classList.contains('abierto'));
}
addEventListener('scroll', alBajar, { passive: true }); addEventListener('resize', alBajar); alBajar();
function abrirMenu(si) { nav.classList.toggle('abierto', si); menu.setAttribute('aria-expanded', si); alBajar(); }
menu.addEventListener('click', () => abrirMenu(!nav.classList.contains('abierto')));
nav.addEventListener('click', () => abrirMenu(false));

/* ---------- Dos salones: la misma escena contada por el estudiante o por su familia ---------- */
const MIRADAS = {
  estudiante: ['Miro el reloj. Todavía falta.', 'Ya se acabó la clase y yo sigo armando mi proyecto.'],
  familia: ['—¿Cómo te fue hoy? —Bien. Y no cuenta nada más.', 'Llega a la mesa contando lo que inventó.']
};
function mirar(m) { [$('#frase-a').textContent, $('#frase-b').textContent] = MIRADAS[m]; $$('.miradas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mirada === m)); }
$('.miradas').addEventListener('click', e => e.target.dataset.mirada && mirar(e.target.dataset.mirada)); mirar('estudiante');

/* ---------- Reto: programa el robot ---------- */
// dir: 0 derecha, 1 abajo, 2 izquierda, 3 arriba
const NIVELES = [
  { t: 5, robot: [0, 2, 0], meta: [3, 2], rocas: [[1, 1], [2, 3], [4, 0]], max: 6, mision: 'Lleva el robot hasta la estrella. Agrega órdenes y luego ejecuta tu programa.' },
  { t: 5, robot: [0, 3, 0], meta: [3, 1], rocas: [[1, 1], [2, 1], [1, 2], [2, 2], [4, 3], [0, 0]], max: 8, mision: 'Ahora hay rocas en el camino. El robot necesita girar para esquivarlas.' },
  { t: 5, robot: [0, 4, 0], meta: [4, 0], rocas: [[0, 2], [1, 1], [2, 0], [3, 4], [4, 3]], max: 5, repetir: true, mision: 'Solo caben 5 líneas. Usa «repetir» para que el robot haga lo mismo 4 veces: eso es un bucle.' }
];
const ORDENES = { avanzar: 'Avanzar', izq: 'Girar a la izquierda', der: 'Girar a la derecha', rep: 'Repetir 4 veces' };
const CODIGO = { avanzar: '<span class="c1">robot</span>.<span class="c2">avanzar</span>()', izq: '<span class="c1">robot</span>.<span class="c2">girar</span>(izquierda)', der: '<span class="c1">robot</span>.<span class="c2">girar</span>(derecha)', rep: '<span class="c1">repetir</span> 4 veces:' };
const PASO = [[1, 0], [0, 1], [-1, 0], [0, -1]];
let nivel = 0, prog = [], pos, corriendo = false; const ganados = new Set();
const iso = (c, f) => [(c - f) * 46, (c + f) * 27];
const pol = (p, c) => `<polygon points="${p.map(q => q.join()).join(' ')}" fill="${c}"/>`;
function bloque(c, f, alto, arriba, izq, der) {
  const [x, y] = iso(c, f), t = [[x, y - 27 - alto], [x + 46, y - alto], [x, y + 27 - alto], [x - 46, y - alto]];
  return pol([t[3], t[2], [x, y + 27], [x - 46, y]], izq) + pol([t[2], t[1], [x + 46, y], [x, y + 27]], der) + pol(t, arriba);
}
function pintarTablero() {
  const n = NIVELES[nivel]; let s = '<ellipse cx="0" cy="142" rx="262" ry="146" fill="#0a233c"/>';
  for (let f = 0; f < n.t; f++) for (let c = 0; c < n.t; c++) { const p = (c + f) % 2; s += `<g transform="translate(0 22)">${bloque(c, f, 22, p ? '#57b2ec' : '#7cc8f5', '#2b78ad', '#1f6090')}</g>`; }
  const cosas = [...n.rocas.map(([c, f]) => ({ z: c + f, h: () => { const [x, y] = iso(c, f); return `<g transform="translate(${x} ${y})"><ellipse cy="3" rx="32" ry="15" fill="#10304f" opacity=".35"/><path d="M-29 4-19-25 3-37 25-19 30 5 8 15Z" fill="#e6d8c3"/><path d="M-29 4-19-25-3-15 8 15Z" fill="#b9a68d"/><path d="M-19-25 3-37 25-19-3-15Z" fill="#fff6e6"/></g>`; } })),
    { z: n.meta[0] + n.meta[1], h: () => { const [x, y] = iso(...n.meta); return `<g transform="translate(${x} ${y})"><ellipse rx="22" ry="11" fill="#10304f" opacity=".3"/><g><path d="M0-62 8-43 28-41 13-28 18-8 0-19-18-8-13-28-28-41-8-43Z" fill="#f7b02c" stroke="#fff3df" stroke-width="4" stroke-linejoin="round"/>${quietud ? '' : '<animateTransform attributeName="transform" type="translate" values="0 0;0 -7;0 0" dur="1.8s" repeatCount="indefinite"/>'}</g></g>`; } }];
  $('#tablero').innerHTML = s + cosas.sort((a, b) => a.z - b.z).map(c => c.h()).join('') + `<g id="bot"><ellipse rx="25" ry="12" fill="#10304f" opacity=".4"/><path id="flecha" d="M20-9 38 0 20 9Z" fill="#fff"/><g id="cuerpo">
    <rect x="-15" y="-14" width="11" height="14" rx="3" fill="#5b6475"/><rect x="4" y="-14" width="11" height="14" rx="3" fill="#5b6475"/><rect x="-20" y="-42" width="40" height="32" rx="9" fill="#fff6e6"/><rect x="-9" y="-33" width="18" height="11" rx="3" fill="#4fb4ee"/><path d="M0-78V-88" stroke="#5b6475" stroke-width="3"/><circle cy="-90" r="5" fill="#ff6550"/><rect x="-26" y="-78" width="52" height="38" rx="13" fill="#f7b02c"/><rect x="-19" y="-70" width="38" height="22" rx="9" fill="#3b0610"/><g id="ojos"><rect x="-11" y="-65" width="7" height="12" rx="3.5" fill="#8ff0ff"/><rect x="4" y="-65" width="7" height="12" rx="3.5" fill="#8ff0ff"/></g></g></g>`;
  pos = [...n.robot]; colocar(pos);
}
function colocar([c, f, d], salto = 0) {
  const [x, y] = iso(c, f), [dx, dy] = iso(...PASO[((Math.round(d) % 4) + 4) % 4]);
  $('#bot').setAttribute('transform', `translate(${x} ${y})`);
  $('#cuerpo').setAttribute('transform', `translate(0 ${-salto})`);
  $('#flecha').setAttribute('transform', `rotate(${Math.atan2(dy, dx) * 180 / Math.PI})`);
  const frente = ((Math.round(d) % 4) + 4) % 4; $('#ojos').setAttribute('transform', `translate(${frente === 0 || frente === 3 ? 4 : -4} ${frente > 1 ? -2 : 1})`);
}
const animar = (ms, fn) => new Promise(ok => { if (quietud) { fn(1); return setTimeout(ok, 150); } const t0 = performance.now(); (function p(t) { const k = Math.min(1, Math.max(0, (t - t0) / ms)); fn(k); k < 1 ? requestAnimationFrame(p) : ok(); })(t0); });
function pintarPrograma() {
  const r = prog.indexOf('rep'), n = NIVELES[nivel];
  $('#programa').innerHTML = prog.length ? prog.map((o, i) => `<li class="${r >= 0 && i > r ? 'dentro' : ''}"><span>${CODIGO[o]}</span><button type="button" data-i="${i}" aria-label="Quitar línea ${i + 1}">×</button></li>`).join('') : '<li class="vacio">Tu código aparecerá aquí.</li>';
  $$('#ordenes button').forEach(b => b.disabled = corriendo || prog.length >= n.max || (b.dataset.o === 'rep' && r >= 0));
  $('#ejecutar').disabled = corriendo;
}
function cargar(i) {
  nivel = i; prog = []; const n = NIVELES[i];
  $('#mision').textContent = n.mision; $('#resultado').textContent = '';
  $('#ordenes').innerHTML = Object.entries(ORDENES).filter(([k]) => k !== 'rep' || n.repetir).map(([k, t]) => `<button type="button" data-o="${k}" class="${k}">${t}</button>`).join('');
  $('#niveles').innerHTML = NIVELES.map((_, j) => `<button type="button" data-n="${j}" aria-pressed="${j === i}">Nivel ${j + 1}${ganados.has(j) ? ' ✓' : ''}</button>`).join('');
  pintarTablero(); pintarPrograma();
}
async function ejecutar() {
  if (corriendo) return; const n = NIVELES[nivel], res = $('#resultado');
  if (!prog.length) { res.textContent = 'Agrega al menos una orden primero.'; return; }
  corriendo = true; res.textContent = ''; pos = [...n.robot]; colocar(pos); pintarPrograma();
  const r = prog.indexOf('rep'), idx = prog.map((_, i) => i);
  const plan = r < 0 ? idx : [...idx.slice(0, r), ...Array(4).fill(idx.slice(r + 1)).flat()];
  let fin = '';
  for (const i of plan) {
    $$('#programa li').forEach((l, j) => l.classList.toggle('corre', j === i));
    const o = prog[i];
    if (o === 'avanzar') {
      const [dx, dy] = PASO[pos[2]], a = [...pos], b = [pos[0] + dx, pos[1] + dy];
      const roca = n.rocas.some(([c, f]) => c === b[0] && f === b[1]), fuera = Math.min(...b) < 0 || Math.max(...b) >= n.t;
      if (roca || fuera) { await animar(320, k => { const e = Math.sin(k * Math.PI) * .22; colocar([a[0] + dx * e, a[1] + dy * e, a[2]]); }); fin = roca ? 'Chocó con una roca. Revisa la línea marcada y vuelve a probar.' : 'Casi se cae del planeta. Revisa la línea marcada.'; break; }
      await animar(360, k => { const e = k * k * (3 - 2 * k); colocar([a[0] + dx * e, a[1] + dy * e, a[2]], Math.sin(k * Math.PI) * 14); });
      pos = [...b, a[2]];
      if (b[0] === n.meta[0] && b[1] === n.meta[1]) { fin = 'gana'; break; }
    } else { pos[2] = (pos[2] + (o === 'der' ? 1 : 3)) % 4; await animar(260, k => colocar(pos, Math.sin(k * Math.PI) * 6)); }
  }
  corriendo = false;
  if (fin === 'gana') {
    ganados.add(nivel); $$('#niveles button')[nivel].textContent = `Nivel ${nivel + 1} ✓`; $$('#programa li').forEach(l => l.classList.remove('corre'));
    res.innerHTML = nivel < 2 ? `¡Lo lograste! <button type="button" class="claro" data-sig>Ir al nivel ${nivel + 2}</button>` : '¡Acabas de programar un bucle! <a href="https://rhemaschool.com/rhema-day">Sigue en una clase real</a>';
    await animar(900, k => colocar(pos, Math.abs(Math.sin(k * Math.PI * 3)) * 22));
  } else res.textContent = fin || 'El programa terminó antes de llegar. ¿Qué orden falta?';
  $$('#ordenes button').forEach(b => b.disabled = prog.length >= n.max || (b.dataset.o === 'rep' && r >= 0)); $('#ejecutar').disabled = false;
}
$('#ordenes').addEventListener('click', e => { const o = e.target.dataset.o; if (o && !corriendo) { prog.push(o); pintarPrograma(); $('#resultado').textContent = prog.length >= NIVELES[nivel].max ? 'Tu programa está lleno. Quita una línea si necesitas cambiar algo.' : ''; } });
$('#programa').addEventListener('click', e => { const i = e.target.dataset.i; if (i !== undefined && !corriendo) { prog.splice(i, 1); pintarPrograma(); } });
$('#niveles').addEventListener('click', e => { if (e.target.dataset.n && !corriendo) cargar(+e.target.dataset.n); });
$('#resultado').addEventListener('click', e => { if ('sig' in e.target.dataset) cargar(nivel + 1); });
$('#borrar').addEventListener('click', () => { if (!corriendo) cargar(nivel); });
$('#ejecutar').addEventListener('click', ejecutar);
cargar(0);

/* ---------- Horario: 8:30 a 12:50 en Colombia (UTC-5) ---------- */
const PAISES = [['Colombia', 'America/Bogota'], ['Panamá', 'America/Panama'], ['Ecuador', 'America/Guayaquil'], ['Perú', 'America/Lima'], ['Bolivia', 'America/La_Paz'], ['Chile', 'America/Santiago'], ['México (centro)', 'America/Mexico_City'], ['Estados Unidos (este)', 'America/New_York'], ['España', 'Europe/Madrid']];
const pais = $('#pais');
pais.innerHTML = PAISES.map(([n, z]) => `<option value="${z}">${n}</option>`).join('');
try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; if (PAISES.some(p => p[1] === z)) pais.value = z; } catch {}
function horario() {
  const ahora = new Date(), co = new Date(ahora - 5 * 36e5), dia = co.toISOString().slice(0, 10), min = co.getUTCHours() * 60 + co.getUTCMinutes(), sem = co.getUTCDay();
  $$('[data-h]').forEach(b => b.textContent = new Intl.DateTimeFormat('es-CO', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: pais.value }).format(new Date(`${dia}T${b.dataset.h}:00-05:00`)));
  const habil = sem > 0 && sem < 6, x = (min - 510) / 410, m = $('#ahora');
  m.hidden = !(habil && x >= 0 && x <= 1); m.style.setProperty('--x', x * 100 + '%');
  const falta = 510 - min, h = Math.floor(falta / 60), mm = falta % 60;
  $('#estado').textContent = !habil ? 'Hoy es fin de semana: la próxima jornada es el lunes.' : min < 510 ? `La jornada empieza en ${h ? h + ' h ' : ''}${mm} min.` : min < 770 ? 'A esta hora hay clases en un día normal.' : 'La jornada de hoy ya terminó.' + (sem === 5 ? ' La próxima es el lunes.' : ' La próxima es mañana.');
}
pais.addEventListener('change', horario); setInterval(horario, 30000); horario();

/* ---------- Edad ---------- */
const ETAPAS = [[9, 'Etapa de gramática', 'Descubres las bases: jugar, preguntar, nombrar el mundo.'], [13, 'Etapa de lógica', 'Conectas ideas y empiezas a preguntar por qué. Los retos se vuelven más grandes.'], [17, 'Etapa de retórica', 'Defiendes lo que piensas, lo presentas y lo conviertes en algo real.']];
const anios = $('#anios');
function edad() {
  const n = +anios.value, e = ETAPAS.find(x => n <= x[0]); $('#num').textContent = n; $('#etapa').textContent = e[1];
  $('#etapa-texto').textContent = e[2] + (n === 6 ? ' A los 6 años te acompaña un adulto durante la clase.' : n === 17 ? ' Es tu último tramo antes de salir al mundo.' : ` Compartes grupo con estudiantes de ${e[0] === 9 ? '6 a 9' : e[0] === 13 ? '10 a 13' : '14 a 17'} años.`);
}
anios.addEventListener('input', edad); edad();

/* ---------- Videos: solo cargan YouTube cuando alguien los toca ---------- */
$$('.video').forEach(b => b.addEventListener('click', () => {
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.v}?autoplay=1&rel=0`; f.title = b.textContent.trim();
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.className = b.classList.contains('grande') ? 'grande' : '';
  b.replaceWith(f); f.focus();
}));

/* ---------- Moneda ---------- */
const moneda = m => { $$('[data-cop]').forEach(x => x.textContent = x.dataset[m]); $$('.cambio button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); };
$('.cambio').addEventListener('click', e => e.target.dataset.m && moneda(e.target.dataset.m)); moneda('cop');

/* ---------- Mensaje de WhatsApp: nada se guarda ni se envía desde aquí ---------- */
const ficha = (tipo, nombre) => v => `<label><input type="${tipo}" name="${nombre}" value="${v}">${v}</label>`;
$('#edades').innerHTML = ['6 a 9', '10 a 13', '14 a 17'].map(ficha('radio', 'edad')).join('');
$('#gustos').innerHTML = ['programación', 'robótica', 'cosmos', 'emprendimiento', 'arte', 'inglés'].map(ficha('checkbox', 'gusto')).join('');
const lista = new Intl.ListFormat('es', { type: 'conjunction' });
function mensaje() {
  const e = $('[name=edad]:checked')?.value, g = $$('[name=gusto]:checked').map(x => x.value);
  const t = 'Hola, quiero información sobre Rhema E-School y el Rhema Day.' + (e ? ` El estudiante tiene entre ${e.replace(' a ', ' y ')} años.` : '') + (g.length ? ` Le interesa: ${lista.format(g)}.` : '');
  const v = $('#vista'); v.textContent = t; v.classList.remove('nuevo'); void v.offsetWidth; v.classList.add('nuevo');
  $('#wa').href = 'https://wa.me/573103570679?text=' + encodeURIComponent(t);
}
$('#armar').addEventListener('change', mensaje); $('#armar').addEventListener('submit', e => e.preventDefault()); mensaje();

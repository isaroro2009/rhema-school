// Edita aquí los textos de las aldeas
const ALDEAS = {
  tecnologia: { nombre: 'Tecnología', que: 'Pasas de usar la tecnología a crearla. Aprendes a pensar como quien inventa.',
    temas: ['Programación y código', 'Robótica', 'Inteligencia artificial', 'Diseño web y modelado 3D', 'Cosmos'],
    proyecto: 'Programar un robot explorador y presentar la misión al resto del grupo.' },
  emprendimiento: { nombre: 'Emprendimiento', que: 'Tus ideas valen. Aprendes a ponerlas a prueba, contarlas y manejar el dinero.',
    temas: ['Crear tu emprendimiento', 'Educación financiera', 'Matemáticas aplicadas', 'Comunicar una idea'],
    proyecto: 'Diseñar un producto, calcular cuánto cuesta hacerlo y venderle la idea a tu clase.' },
  arte: { nombre: 'Arte', que: 'Encuentras tu forma de contar el mundo, con las manos o en la pantalla.',
    temas: ['Dibujo e ilustración', 'Animación', 'Diseño audiovisual', 'Costura'],
    proyecto: 'Crear un personaje, animarlo y estrenar tu corto en una muestra virtual.' },
  mentalidad: { nombre: 'Mentalidad', que: 'Antes que saber y hacer está el ser. Aprendes a conocerte y a pensar por tu cuenta.',
    temas: ['Mindfulness', 'Lectura crítica', 'Expresar lo que piensas', 'Habilidades socioemocionales'],
    proyecto: 'Elegir una noticia, investigar si es cierta y debatirla con tu grupo.' }
};
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

// Aldeas: el mapa y las pestañas eligen lo mismo
const seccion = $('.aldeas'), pestanas = $('.pestanas');
pestanas.innerHTML = Object.entries(ALDEAS).map(([id, a]) =>
  `<button type="button" role="tab" id="tab-${id}" aria-controls="panel" data-aldea="${id}">${a.nombre}</button>`).join('');
function elegir(id) {
  const a = ALDEAS[id];
  seccion.dataset.activa = id;
  $('#panel').setAttribute('aria-labelledby', 'tab-' + id);
  $('#panel h3').textContent = a.nombre;
  $('.que').textContent = a.que;
  $('.temas').innerHTML = a.temas.map(t => `<li>${t}</li>`).join('');
  $('.proyecto').textContent = a.proyecto;
  $$('.pestanas button').forEach(b => { const si = b.dataset.aldea === id; b.setAttribute('aria-selected', si); b.tabIndex = si ? 0 : -1; });
  $$('.planeta').forEach(p => p.classList.toggle('activa', p.dataset.aldea === id));
}
pestanas.addEventListener('click', e => e.target.dataset.aldea && elegir(e.target.dataset.aldea));
pestanas.addEventListener('keydown', e => {
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
  const ids = Object.keys(ALDEAS), id = ids[(ids.indexOf(seccion.dataset.activa) + d + ids.length) % ids.length];
  elegir(id); $('#tab-' + id).focus();
});
$$('.planeta').forEach(p => {
  const ir = () => { elegir(p.dataset.aldea); seccion.scrollIntoView(); };
  p.addEventListener('click', ir);
  p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ir(); } });
});
elegir('tecnologia');

// Horario: 8:30 a 12:50 en Colombia (UTC-5)
const PAISES = [['Colombia', 'America/Bogota'], ['Panamá', 'America/Panama'], ['Ecuador', 'America/Guayaquil'], ['Perú', 'America/Lima'], ['Bolivia', 'America/La_Paz'], ['Chile', 'America/Santiago'], ['México (centro)', 'America/Mexico_City'], ['Estados Unidos (este)', 'America/New_York'], ['España', 'Europe/Madrid']];
const pais = $('#pais');
pais.innerHTML = PAISES.map(([n, z]) => `<option value="${z}">${n}</option>`).join('');
const dia = new Date().toISOString().slice(0, 10);
const hora = (h, z) => new Intl.DateTimeFormat('es-CO', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: z }).format(new Date(`${dia}T${h}:00-05:00`));
const horario = () => { $('#h1').textContent = hora('08:30', pais.value); $('#h2').textContent = hora('12:50', pais.value); };
pais.addEventListener('change', horario); horario();

// Moneda
$('.cambio').addEventListener('click', e => {
  const m = e.target.dataset.m; if (!m) return;
  $$('.cambio button').forEach(b => b.setAttribute('aria-pressed', b === e.target));
  $$('[data-cop]').forEach(x => x.textContent = x.dataset[m]);
});

// Mensaje de WhatsApp: nada se guarda ni se envía desde esta página
const ficha = (tipo, nombre) => v => `<label><input type="${tipo}" name="${nombre}" value="${v}">${v}</label>`;
$('#edades').innerHTML = ['6 a 9', '10 a 13', '14 a 17'].map(ficha('radio', 'edad')).join('');
$('#gustos').innerHTML = ['programación', 'robótica', 'cosmos', 'emprendimiento', 'arte', 'inglés'].map(ficha('checkbox', 'gusto')).join('');
const lista = new Intl.ListFormat('es', { type: 'conjunction' });
function mensaje() {
  const edad = $('[name=edad]:checked')?.value, gustos = $$('[name=gusto]:checked').map(x => x.value);
  const t = 'Hola, quiero información sobre Rhema E-School y el Rhema Day.' +
    (edad ? ` El estudiante tiene entre ${edad.replace(' a ', ' y ')} años.` : '') +
    (gustos.length ? ` Le interesa: ${lista.format(gustos)}.` : '');
  $('#vista').textContent = t;
  $('#wa').href = 'https://wa.me/573103570679?text=' + encodeURIComponent(t);
}
$('#armar').addEventListener('change', mensaje);
$('#armar').addEventListener('submit', e => e.preventDefault());
mensaje();

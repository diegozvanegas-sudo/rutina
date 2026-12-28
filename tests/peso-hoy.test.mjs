// ⚖️ Un solo peso de hoy (src/peso-hoy.js) y una sola forma de anotar (src/anotar-serie.js): el día, Hoy, Resumen, la imagen
// y la hoja tienen que decir y guardar lo mismo
import { test } from 'node:test';
import assert from 'node:assert/strict';
const caja = () => ({ hidden: true, textContent: '', append() {}, querySelector: () => null, dataset: {} }), aviso = caja();
globalThis.document = { getElementById: (id) => (id === 'toast' ? aviso : null), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: () => caja(), activeElement: null };
globalThis.confirm = () => true;
const { e, guardar, empezarDePrueba, semanaActual } = await import('../src/estado.js');
const { iso, sumarDias, diaSemana } = await import('../src/fechas.js');
const { ejecutar } = await import('../src/ui.js');
const { piezasGym: G, diasEnOrden, gymRapidoDeHoy } = await import('../src/vistas/gym.js');
const { momento, metaVista } = await import('../src/peso-hoy.js');
const { pesoAlAnotar } = await import('../src/anotar-serie.js');
const { resumenRutina } = await import('../src/imagen-rutina.js');

// Un día que toca hoy con una máquina; la semana pasada 60 kg al tope de reps (tocaría subir a 65)
function sembrar({ nombre = 'Remo en máquina X', peso = '60', unidad = 'kg', biserie = false } = {}) {
  empezarDePrueba(true);
  const sem = semanaActual(), d = diasEnOrden()[0], est = e();
  for (const x of est.rutina) if (x !== d && x.diaSemana === diaSemana(iso())) x.diaSemana = null;
  d.diaSemana = diaSemana(iso());
  const ej = (id, n) => ({ id, nombre: n, musculo: 'Espalda', nota: '', filas: [{ id: id + '-1', tipo: 'Series', esquema: '2×8-10', series: 2, min: 8, max: 10, descanso: 90 }] });
  d.ejercicios = biserie ? [{ ...ej('zz', nombre), biserie: true }, ej('yy', 'Curl con mancuerna')] : [ej('zz', nombre)];
  est.semanas = { [sem - 1]: Object.fromEntries(d.ejercicios.map((x) => [x.id + '-1', { peso, unidad, reps: '10 10', rir: 2 }])), [sem]: {} };
  est.config.futbol = []; est.dias = {}; est.descargas = {};
  guardar(); G.ver();
  return { sem, d, ej: d.ejercicios[0], f: d.ejercicios[0].filas[0] };
}
const enDia = (s) => G.pesoDeHoy(s.f, s.ej, s.sem);
const deFecha = (s, fecha) => metaVista(momento(e(), s.sem, { actual: s.sem, fecha }), s.ej, s.f);
const enImagen = (s) => resumenRutina(s.sem, e()).dias.flatMap((d) => d.entrenos).flatMap((d) => d.ejercicios).find((x) => x.nombre === s.ej.nombre).meta;

const CASOS = {
  normal: [() => {}, 65],
  'molestia fuerte': [(s) => { e().dias[iso()] = { molestias: { [s.ej.nombre]: 2 } }; }, 55],
  'descargar hoy': [() => { e().dias[iso()] = { listo: { descarga: 1 } }; }, 50],
  'día suave': [() => { e().dias[iso()] = { listo: { energia: 1 } }; }, 60],
  'semana de descarga': [(s) => { e().descargas = { [s.sem]: true }; }, 60],
};
for (const [nombre, [poner, espera]] of Object.entries(CASOS)) test('mismo peso en el día, en Hoy y Resumen y en la imagen: ' + nombre, () => {
  const s = sembrar();
  poner(s); guardar();
  assert.equal(enDia(s).peso, espera);
  assert.equal(deFecha(s, iso()).peso, espera);
  assert.equal(enImagen(s), enDia(s).texto);
});

test('bajar por estancamiento también llega a todas partes', () => {
  const s = sembrar();
  for (let k = 1; k < 5; k++) e().semanas[s.sem - k] = { 'zz-1': { peso: '60', unidad: 'kg', reps: k < 3 ? '6 5' : '9 8', rir: 0 } };
  guardar();
  assert.equal(enDia(s).peso, 55);
  assert.equal(deFecha(s, iso()).peso, 55);
  assert.equal(enImagen(s), enDia(s).texto);
});

test('un entreno de mañana no cuenta lo que es solo de hoy, pero sí la descarga de la semana y el tope', () => {
  const s = sembrar(), manana = sumarDias(iso(), 1);
  e().dias[iso()] = { molestias: { [s.ej.nombre]: 2 }, listo: { descarga: 1, energia: 1 } }; guardar();
  assert.equal(deFecha(s, manana).peso, 65);
  e().descargas = { [s.sem]: true }; guardar();
  assert.equal(deFecha(s, manana).peso, 60);
  const t = sembrar({ nombre: 'Elevaciones de pantorrilla', peso: '134' });
  assert.equal(deFecha(t, manana).peso, 134);
  assert.equal(enDia(t).peso, 134);
});

test('una sesión vieja por encima del tope: no se pide ni se guarda más de lo que la máquina tiene', () => {
  const s = sembrar({ nombre: 'Elevaciones de pantorrilla', peso: '136,5' });
  e().semanas[s.sem - 1]['zz-1'].reps = '9 8'; guardar();
  assert.equal(enDia(s).peso, 134);
  assert.match(enDia(s).texto, /^134 kg/);
});

test('cambiar un dato sin cambiar su largo no deja el peso de antes', () => {
  const s = sembrar({ biserie: true });
  e().dieta.config = { ...(e().dieta.config || {}), meta: null };
  e().dias[iso()] = { listo: { energia: 1 } }; guardar();
  assert.equal(enDia(s).peso, 60);
  e().dias[iso()] = { listo: { energia: 3 } }; guardar();
  assert.equal(enDia(s).peso, 65);
});

test('no toca los datos ni crea la semana al preguntar', () => {
  const s = sembrar();
  delete e().semanas[s.sem];
  const antes = JSON.stringify(e());
  metaVista(momento(e(), s.sem, { actual: s.sem }), s.ej, s.f);
  assert.equal(JSON.stringify(e()), antes);
});

test('la rutina de un cliente (sin días ni semanas) también tiene su imagen', () => {
  const s = sembrar(), r = resumenRutina(s.sem, { rutina: e().rutina, sesiones: [], semanas: {}, config: { futbol: [] } });
  assert.equal(r.dias.length, 7);
});

// ---------- Anotar ----------
const casilla = (v) => ({ value: v, dataset: {}, focus() {} });
const CAMINOS = {
  serie(reps) { ejecutar('gym-rir-antes', { dataset: { fila: 'zz-1', v: 2 } }); const c = casilla(reps); ejecutar('serie', { dataset: { fila: 'zz-1' }, parentNode: { querySelector: () => c } }); },
  hoja(reps) { const f = gymRapidoDeHoy().ejercicios[0].filas[0]; ejecutar('gym-rapido', { dataset: { filas: JSON.stringify([{ id: f.id, reps: [reps], peso: f.pesoSugerido, unidad: f.unidadPeso }]), rirs: JSON.stringify({ [f.id]: [2] }) } }); },
  ronda(reps) { const a = casilla(reps), b = casilla(reps); ejecutar('gym-ronda', { dataset: { a: 'zz', b: 'yy' }, closest: () => ({ querySelector: (q) => (q.includes('zz') ? a : b) }) }); },
};
const anotar = (camino, datos, poner = () => {}) => {
  const s = sembrar({ ...datos, biserie: camino === 'ronda' });
  poner(e().semanas[s.sem]); guardar();
  CAMINOS[camino]('9');
  const { peso, unidad, reps, rir } = e().semanas[s.sem]['zz-1'];
  return { peso, unidad, reps, rir };
};
for (const camino of Object.keys(CAMINOS)) {
  test('anotar por «' + camino + '»: mismo peso y unidad que los otros caminos', () => {
    const rir = camino === 'ronda' ? undefined : 2; // en la ronda «Te quedaban» se elige después
    assert.deepEqual(anotar(camino, {}), { peso: '65', unidad: 'kg', reps: '9', rir });
    assert.deepEqual(anotar(camino, { peso: '4', unidad: 'discos' }), { peso: '4', unidad: 'discos', reps: '9', rir });
    assert.deepEqual(anotar(camino, { nombre: 'Press con mancuerna', peso: '12,5' }, (r) => { r['zz-1'] = { peso: '12,5', unidad: 'kg' }; }), { peso: '12,5', unidad: 'kg', reps: '9', rir });
    // Más de lo que la máquina tiene: baja al tope y avisa
    assert.deepEqual(anotar(camino, { nombre: 'Elevaciones de pantorrilla', peso: '134' }, (r) => { r['zz-1'] = { peso: '140', unidad: 'kg' }; }), { peso: '134', unidad: 'kg', reps: '9', rir });
    assert.match(aviso.textContent, /máximo de la máquina/);
    // «Sí hay más» (0): se respeta lo escrito
    assert.equal(anotar(camino, { nombre: 'Elevaciones de pantorrilla', peso: '134' }, (r) => { e().config.topesMaquina = { zz: 0 }; r['zz-1'] = { peso: '140', unidad: 'kg' }; }).peso, '140');
  });
}

test('la hoja guarda en la semana actual aunque se esté viendo otra, y no la cambia', () => {
  const s = sembrar();
  ejecutar('semana', { value: String(s.sem - 1), dataset: {} });
  CAMINOS.hoja('9');
  assert.equal(e().semanas[s.sem]['zz-1'].reps, '9');
  assert.equal(e().semanas[s.sem - 1]['zz-1'].reps, '10 10');
  assert.equal(G.ver().semana, s.sem - 1);
  ejecutar('semana', { value: String(s.sem), dataset: {} });
});

test('pesoAlAnotar: vacío, peso corporal y series ya hechas', () => {
  assert.deepEqual(pesoAlAnotar({ sugerido: 62.5 }), { peso: '62,5', alTope: false });
  assert.deepEqual(pesoAlAnotar({}), { peso: null, alTope: false });
  assert.deepEqual(pesoAlAnotar({ reg: { peso: '50' }, sugerido: 60 }), { peso: null, alTope: false }); // manda lo escrito
  assert.deepEqual(pesoAlAnotar({ sugerido: 60, propio: true }), { peso: null, alTope: false });
  assert.deepEqual(pesoAlAnotar({ reg: { peso: '140', reps: '9' }, tope: 134 }), { peso: null, alTope: false }); // no cambia lo ya hecho
  assert.deepEqual(pesoAlAnotar({ sugerido: 134, tope: 134 }), { peso: '134', alTope: false });
});

// Las acciones de las pantallas (src/vistas) guardan lo que la persona escribió y lo que la tarjeta muestra.
// Se ejecutan de verdad, con un documento mínimo: sin navegador
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
const caja = () => ({ hidden: true, textContent: '', append() {}, querySelector: () => null, dataset: {} });
const aviso = caja();
let respuesta = true, preguntas = [];
globalThis.document = { getElementById: (id) => (id === 'toast' ? aviso : null), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: () => caja(), activeElement: null };
globalThis.confirm = (t) => { preguntas.push(t); return respuesta; };
const { e, guardar, empezarDePrueba, importar, exportar } = await import('../src/estado.js');
const { iso, sumarDias } = await import('../src/fechas.js');
const { ejecutar } = await import('../src/ui.js');
const gym = await import('../src/vistas/gym.js');
await import('../src/vistas/metas.js');
await import('../src/vistas/recordatorios.js');
await import('../src/vistas/dieta.js');
await import('../src/vistas/finanzas.js');
const { semanaActual } = await import('../src/estado.js');
const campo = (value, dataset = {}) => ({ value, dataset, focus() {}, closest: () => null });
const hacer = (nombre, datos = {}, value = '') => ejecutar(nombre, campo(value, datos));
const limpio = (ejemplo = true) => { empezarDePrueba(ejemplo); respuesta = true; preguntas = []; };
const hoyD = () => e().dias[iso()] || {};

test('F13 · pasos, comida, pantalla y kilómetros con punto de miles', () => {
  limpio();
  hacer('meta', { k: 'pasos' }, '8.000'); assert.equal(hoyD().metas.pasos, 8000);
  hacer('meta', { k: 'pasos' }, '8,000'); assert.equal(hoyD().metas.pasos, 8000);
  hacer('meta', { k: 'pasos' }, ''); assert.equal(hoyD().metas.pasos, 0);
  hacer('meta', { k: 'pasos' }, '-50'); assert.equal(hoyD().metas.pasos, 0);
  hacer('comida', {}, '1.200'); assert.equal(hoyD().metas.calorias, 1200);
  hacer('comida', {}, 'abc'); assert.equal(hoyD().metas.calorias, 1200);
  hacer('meta-pantalla', {}, '90'); assert.equal(hoyD().metas.pantalla, 90);
  hacer('meta-pantalla', {}, ''); assert.equal('pantalla' in hoyD().metas, false);
  const moto = e().recordatorios.vehiculos[0];
  moto.km = [];
  hacer('rec-km', { v: moto.id }, '12.345'); assert.equal(moto.km.at(-1).km, 12345);
  hacer('rec-km', { v: moto.id }, 'x'); assert.equal(moto.km.length, 1);
});

test('⛽ tanqueo: guarda km, galones y gasto; deshacer y borrar quitan los tres', async () => {
  const { guardarTanqueo } = await import('../src/vistas/recordatorios.js');
  limpio();
  const moto = e().recordatorios.vehiculos[0], fin = e().finanzas, n = fin.movimientos.length, ayer = sumarDias(iso(), -9);
  moto.km = [{ fecha: ayer, km: 22690 }];
  moto.tanqueos = [{ id: 'a', fecha: ayer, km: 22690, gal: 2, lleno: true, pago: 0 }];
  const con = (d) => guardarTanqueo({ v: moto.id, lleno: true, ...d });
  // Lo que no se entiende no guarda nada
  assert.equal(con({ km: '', gal: '2' }), false);
  assert.equal(con({ km: '22.921', gal: 'x' }), false);
  assert.equal(con({ km: '22.921', gal: '', pago: '30.000' }), false);
  respuesta = false; assert.equal(con({ km: '22.921', gal: '21' }), false); // 11 km por galón: preguntó
  assert.equal(con({ km: '22.000', gal: '2,1' }), false); // menos km que antes: preguntó
  assert.deepEqual([moto.tanqueos.length, moto.km.length, fin.movimientos.length, preguntas.length], [1, 1, n, 2]);
  respuesta = true; preguntas = [];
  assert.equal(con({ km: '22.921', gal: '2,1', pago: '33.600' }), true);
  const t = moto.tanqueos.at(-1), m = fin.movimientos.at(-1);
  assert.deepEqual([t.km, t.gal, t.pago, t.mov, moto.km.at(-1).km], [22921, 2.1, 33600, m.id, 22921]);
  assert.deepEqual([m.monto, m.categoria, m.fecha, fin.movimientos.length, preguntas.length], [33600, 'gasolina', iso(), n + 1, 0]);
  // Borrar quita también la lectura y el gasto; Deshacer los devuelve
  hacer('rec-borrar-tanqueo', { v: moto.id, id: t.id });
  assert.deepEqual([moto.tanqueos.length, moto.km.at(-1).km, fin.movimientos.length], [1, 22690, n]);
  hacer('toast-deshacer');
  assert.deepEqual([moto.tanqueos.length, moto.km.at(-1).km, fin.movimientos.at(-1).id], [2, 22921, m.id]);
  // Solo los km: ni tanqueo ni gasto, y una sola lectura por día
  assert.equal(con({ km: '22.930' }), true);
  assert.deepEqual([moto.tanqueos.length, moto.km.filter((k) => k.fecha === iso()).length, moto.km.at(-1).km, fin.movimientos.length], [2, 1, 22930, n + 1]);
});

test('⛽ tanqueo: el mismo pago ya anotado a mano hoy no se repite', async () => {
  const { guardarTanqueo } = await import('../src/vistas/recordatorios.js');
  limpio();
  const moto = e().recordatorios.vehiculos[0], fin = e().finanzas;
  moto.km = []; moto.tanqueos = [];
  hacer('fin-rapido', { texto: '33.600 gasolina' });
  const n = fin.movimientos.length;
  guardarTanqueo({ v: moto.id, km: '100', gal: '2', pago: '33.600', lleno: true });
  assert.deepEqual([fin.movimientos.length, moto.tanqueos[0].mov], [n, fin.movimientos.at(-1).id]);
});

test('F12 · el primer peso mal escrito no entra, y corregirlo el mismo día recalcula los planes', () => {
  limpio(false);
  const c = () => e().dieta.config, tipo = Object.keys(e().dieta.planes)[0];
  hacer('dieta-peso', {}, '805');
  assert.equal(hoyD().peso, undefined); assert.equal(c().pesoInicio, null);
  hacer('dieta-peso', {}, '8'); assert.equal(c().pesoInicio, null);
  hacer('dieta-peso', {}, '180,5'); assert.equal(c().pesoInicio, 180.5);
  const con180 = JSON.stringify(e().dieta.planes[tipo]);
  hacer('dieta-peso', {}, '80,5');
  assert.deepEqual([hoyD().peso, c().pesoInicio, c().pesoBase], [80.5, 80.5, 80.5]);
  assert.notEqual(JSON.stringify(e().dieta.planes[tipo]), con180);
  // Otro día ya no cambia el inicio
  c().pesoInicioFecha = sumarDias(iso(), -1);
  hacer('dieta-peso', {}, '79'); assert.deepEqual([hoyD().peso, c().pesoInicio], [79, 80.5]);
  hacer('dieta-peso', {}, '900'); assert.equal(hoyD().peso, 79); // fuera de rango: queda el de antes
  hacer('dieta-peso', {}, ''); assert.equal(hoyD().peso, undefined);
});

test('F8 · un gasto de menos de $100 se pregunta antes de guardarlo', () => {
  limpio();
  const n = e().finanzas.movimientos.length;
  respuesta = false; hacer('fin-rapido', { texto: '2 empanadas' }); assert.equal(e().finanzas.movimientos.length, n);
  assert.equal(preguntas.length, 1);
  respuesta = true; hacer('fin-rapido', { texto: '2 empanadas 5000' }); assert.equal(e().finanzas.movimientos.at(-1).monto, 5000);
  assert.equal(preguntas.length, 1);
});

test('F14 · pagar por adelantado cuenta para el mes que viene', () => {
  limpio();
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-29T10:00:00') });
  try {
    const fin = e().finanzas, x = { id: 'arr', tipo: 'gasto', nombre: 'Arriendo', monto: 800000, categoria: fin.categorias.gasto[0].id, metodo: 'debito', dia: 2 };
    fin.fijos = [x]; fin.movimientos = [{ id: 'a', tipo: 'gasto', fijo: 'arr', fecha: '2026-12-02', monto: 800000, categoria: x.categoria, metodo: 'debito', nota: '' }];
    hacer('fin-pagar-fijo', { id: 'arr' });
    assert.deepEqual([fin.movimientos[1].fecha, fin.movimientos[1].mesFijo], ['2026-12-29', '2027-01']);
    // Un pago normal, dentro de su mes, no lleva la marca
    fin.movimientos = [];
    hacer('fin-pagar-fijo', { id: 'arr' });
    assert.equal('mesFijo' in fin.movimientos[0], false);
  } finally { mock.timers.reset(); }
});

test('F11 · lo que se crea con fecha fija queda con su día de creación', () => {
  limpio();
  hacer('rec-crear', { texto: 'pagar la luz cada mes el día 5' });
  const x = e().recordatorios.lista.at(-1);
  assert.equal(x.creado, iso());
});

// ---------- Gym ----------
// Un ejercicio de máquina con la semana pasada al tope de reps: hoy tocaría subir
function sembrarGym({ unidad = 'kg', peso = '60', nombre = 'Remo en máquina X' } = {}) {
  limpio();
  const sem = semanaActual(), d = gym.diasEnOrden()[0];
  const f = { id: 'zz-1', tipo: 'Series', esquema: '2×8-10', series: 2, min: 8, max: 10, descanso: 90 };
  const ej = { id: 'zz', nombre, musculo: 'Espalda', nota: '', filas: [f] };
  d.ejercicios = [ej];
  e().semanas[sem - 1] = { 'zz-1': { peso, unidad, reps: '10 10', rir: 2 } };
  e().semanas[sem] = {};
  gym.piezasGym.ver(); // como al abrir la pantalla
  const ult = e().semanas[sem - 1]['zz-1'];
  return { sem, d, ej, f, ult, meta: () => gym.metaDe(f, ult, sem), dec: () => gym.decisionFila(ej, f, 0, sem, null, gym.metaDe(f, ult, sem), ult) };
}
const anotar = (id, reps) => {
  ejecutar('gym-rir-antes', campo('', { fila: id, v: 2 }));
  const c = campo(reps, { serie: id });
  document.querySelector = (s) => (String(s).includes('data-serie') ? c : null);
  try { ejecutar('serie', { ...campo('', { fila: id }), parentNode: { querySelector: () => c } }); } finally { document.querySelector = () => null; }
};

test('F1 · lo que se anota es el peso que muestra la tarjeta', () => {
  const s = sembrarGym();
  assert.equal(gym.piezasGym.pesoDeHoy(s.f, s.ej, s.sem).peso, s.dec().peso);
  assert.ok(s.dec().peso > 60);
  // Molestia fuerte hoy: la tarjeta baja y lo que se anota también
  (e().dias[iso()] ??= {}).molestias = { [s.ej.nombre]: 2 };
  guardar();
  assert.ok(s.dec().peso <= 60);
  assert.equal(gym.piezasGym.pesoDeHoy(s.f, s.ej, s.sem).peso, s.dec().peso);
  // Descargar hoy
  e().dias[iso()] = { listo: { descarga: true } };
  guardar();
  assert.ok(s.dec().peso < 60);
  assert.equal(gym.piezasGym.pesoDeHoy(s.f, s.ej, s.sem).peso, s.dec().peso);
  anotar('zz-1', '10');
  assert.equal(Number(String(e().semanas[s.sem]['zz-1'].peso).replace(',', '.')), s.dec().peso);
});

test('F19 · en un día suave ninguna fila pide subir', () => {
  const s = sembrarGym();
  assert.equal(s.dec().accion, 'sube');
  e().dias[iso()] = { listo: { energia: 1 } };
  guardar();
  const d = s.dec();
  assert.notEqual(d.accion, 'sube');
  assert.equal(d.peso, 60);
  assert.match(d.porque, /suave/);
  assert.equal(s.meta().suave, true);
  assert.equal(gym.piezasGym.pesoDeHoy(s.f, s.ej, s.sem).peso, 60);
});

test('F2 · abierta de domingo a lunes, pasa a la semana nueva; una vieja elegida a propósito se queda', () => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-27T20:00:00') }); // domingo
  try {
    limpio();
    const antes = gym.piezasGym.ver();
    assert.equal(antes.semana, antes.actual);
    mock.timers.setTime(new Date('2026-12-28T07:00:00').getTime());
    const luego = gym.piezasGym.ver();
    assert.equal(luego.actual, antes.actual + 1);
    assert.equal(luego.semana, luego.actual);
    hacer('semana', {}, String(luego.actual - 1));
    mock.timers.setTime(new Date('2027-01-04T07:00:00').getTime());
    assert.equal(gym.piezasGym.ver().semana, luego.actual - 1);
  } finally { mock.timers.reset(); }
  hacer('semana', {}, String(semanaActual()));
});

test('F3 · el tope en discos no se vuelve kilos', () => {
  const s = sembrarGym({ unidad: 'discos', peso: '5' });
  hacer('gym-tope', { fila: 'zz-1', v: 'no', peso: 5, unidad: 'discos' });
  assert.equal(s.meta().peso, 5);
  assert.ok(s.meta().topeMaquina);
  Object.assign(s.ult, { unidad: 'kg', peso: '60' });
  assert.ok(s.meta().peso > 60, 'en kg no hay tope: ' + s.meta().peso);
  // En kilos sigue igual que siempre
  hacer('gym-tope', { fila: 'zz-1', v: 'no', peso: 60, unidad: 'kg' });
  assert.equal(s.meta().peso, 60);
  assert.equal(e().config.topesMaquina.zz, 60);
});

test('F5 · un entreno que pasa de medianoche queda en un solo día', () => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-22T23:40:00') }); // martes
  try {
    const s = sembrarGym();
    hacer('gym-entreno-empezar', { dia: s.d.id });
    anotar('zz-1', '10');
    mock.timers.setTime(new Date('2026-12-23T00:10:00').getTime());
    assert.ok(gym.entrenoHoy());
    anotar('zz-1', '9');
    assert.equal((e().dias['2026-12-23'] || {}).entreno, undefined);
    assert.equal(e().dias['2026-12-22'].entreno.ultimo, Date.now());
    hacer('gym-entreno-terminar');
    assert.equal(e().dias['2026-12-22'].entreno.fin, Date.now());
    // Uno que se quedó abierto ayer hace horas no cuenta como el de hoy
    e().dias['2026-12-22'].entreno = { dia: s.d.id, inicio: Date.now() - 5 * 36e5 };
    assert.equal(gym.entrenoHoy(), null);
  } finally { mock.timers.reset(); }
});

test('F15 · una copia dañada no entra; la buena sí, y lo de antes se puede recuperar', () => {
  limpio();
  const buena = exportar(), antes = JSON.stringify(e().rutina);
  for (const mala of [{ version: 1, rutina: 'x' }, { version: 1, rutina: [null] }, { version: 1, rutina: [{ id: 'a' }] }, { version: 1, rutina: [{ id: 'a', ejercicios: [{ nombre: 'x' }] }] }, { version: 1, rutina: [], semanas: [1], dias: 'no' }, { version: 2, rutina: [] }, null]) {
    assert.throws(() => importar(JSON.stringify(mala)), /copia/);
    assert.equal(JSON.stringify(e().rutina), antes);
  }
  assert.throws(() => importar(buena.slice(0, 500)));
  importar(buena);
  assert.equal(JSON.stringify(e().rutina), antes);
  importar(JSON.stringify({ version: 1, rutina: [] })); // una cuenta vacía es válida
});

test('el peso planeado del calentamiento es el mismo de la tarjeta', () => {
  const s = sembrarGym();
  assert.equal(gym.piezasGym.pesoPlaneado(s.d, s.sem).peso, s.dec().peso);
});

// ---------- 👆 Modo Directo: anotar de un toque ----------
const conReloj = (f) => { let t = Date.now(); const m = mock.method(Date, 'now', () => t); try { f((ms) => { t += ms; }); } finally { m.mock.restore(); } };
const regDe = (s) => e().semanas[s.sem]['zz-1'];

test('👆 un toque guarda reps, «Te quedaban» y el peso que muestra la tarjeta, y arranca el descanso', () => conReloj((pasa) => {
  const s = sembrarGym(), peso = s.dec().peso;
  pasa(5000);
  hacer('gym-toque', { fila: 'zz-1', reps: '8', v: '2' });
  assert.equal(regDe(s).reps, '8');
  assert.deepEqual(regDe(s).rirs, [2]);
  assert.equal(Number(regDe(s).peso.replace(',', '.')), peso);
  assert.equal(e().activo.tipo, 'descanso');
  assert.ok(hoyD().entreno.inicio);
  // Dos toques seguidos son uno; pasado un momento, sí es otra serie
  pasa(200); hacer('gym-toque', { fila: 'zz-1', reps: '8', v: '2' });
  assert.equal(regDe(s).reps, '8');
  pasa(2000); hacer('gym-toque', { fila: 'zz-1', reps: '7', v: '4' });
  assert.equal(regDe(s).reps, '8 7');
  assert.deepEqual(regDe(s).rirs, [2, 4]);
}));

test('👆 lo que no vale no se guarda', () => conReloj((pasa) => {
  const s = sembrarGym();
  for (const [reps, v] of [['', '2'], ['0', '2'], ['abc', '2'], ['999', '2'], ['8', ''], ['8', '7']]) { pasa(5000); hacer('gym-toque', { fila: 'zz-1', reps, v }); }
  assert.equal(regDe(s), undefined);
}));

test('👆 Deshacer deja la fila, el entreno y el descanso como estaban', () => conReloj((pasa) => {
  const s = sembrarGym();
  pasa(5000);
  hacer('gym-toque', { fila: 'zz-1', reps: '8', v: '2' });
  hacer('toast-deshacer');
  assert.equal(regDe(s), undefined);
  assert.equal(hoyD().entreno, undefined);
  assert.equal(e().activo, null);
  // Con una serie antes, solo quita la última
  pasa(5000); hacer('gym-toque', { fila: 'zz-1', reps: '9', v: '1' });
  const antes = JSON.stringify(regDe(s));
  pasa(5000); hacer('gym-toque', { fila: 'zz-1', reps: '8', v: '0' });
  hacer('toast-deshacer');
  assert.equal(JSON.stringify(regDe(s)), antes);
}));

test('👆 corregir y borrar una serie no tocan las demás, y se pueden deshacer', () => conReloj((pasa) => {
  const s = sembrarGym();
  for (const [reps, v] of [['10', '3'], ['9', '2'], ['8', '1']]) { pasa(5000); hacer('gym-toque', { fila: 'zz-1', reps, v }); }
  hacer('gym-corregir', { fila: 'zz-1', serie: '0', reps: '11', v: '4' });
  assert.equal(regDe(s).reps, '11 9 8');
  assert.deepEqual(regDe(s).rirs, [4, 2, 1]);
  const horas = [...regDe(s).horas];
  hacer('gym-borrar-serie', { fila: 'zz-1', serie: '1' });
  assert.equal(regDe(s).reps, '11 8');
  assert.deepEqual(regDe(s).rirs, [4, 1]);
  assert.deepEqual(regDe(s).horas, [horas[0], horas[2]]);
  hacer('toast-deshacer');
  assert.equal(regDe(s).reps, '11 9 8');
  hacer('gym-borrar-serie', { fila: 'zz-1', serie: '9' });
  assert.equal(regDe(s).reps, '11 9 8');
}));

test('👆 Deshacer respeta el peso que cambiaste después de guardar', () => conReloj((pasa) => {
  const s = sembrarGym();
  pasa(5000); hacer('gym-toque', { fila: 'zz-1', reps: '8', v: '2' });
  hacer('peso', { fila: 'zz-1' }, '70');
  hacer('toast-deshacer');
  assert.equal(regDe(s).peso, '70');
  assert.equal(regDe(s).reps, undefined);
}));

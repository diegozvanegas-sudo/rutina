// ＋ Día extra (src/dia-extra.js): vale solo para su fecha, no se mezcla con el plan y cuenta donde debe
import { test } from 'node:test';
import assert from 'node:assert/strict';
const caja = () => ({ hidden: true, textContent: '', append() {}, querySelector: () => null, dataset: {} }), aviso = caja();
globalThis.document = { getElementById: (id) => (id === 'toast' ? aviso : null), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: () => caja(), activeElement: null };
globalThis.window ??= { addEventListener() {}, scrollTo() {} };
const { e, guardar, empezarDePrueba, semanaActual, sesionesDeFecha, sesionesDelPlan, tipoDietaAuto } = await import('../src/estado.js');
const { iso, sumarDias, diaSemana, lunesDe } = await import('../src/fechas.js');
const { ejecutar } = await import('../src/ui.js');
const { piezasGym: G, ejDeLinea } = await import('../src/vistas/gym.js');
const X = await import('../src/dia-extra.js');
const { diaActivo } = await import('../src/descanso.js');
const { estadoGym, constanciaGym, disposicion } = await import('../src/entrenador.js');
const { puntajeDia } = await import('../src/progreso.js');
const { resumenSemana } = await import('../src/gym.js');
const { rutinaDe } = await import('../src/descarga.js');
const { resumenSemanaGym } = await import('../src/resumen-semana-gym.js');
const { csvGym } = await import('../src/csv.js');
const { cargasDiarias } = await import('../src/prediccion.js');

const ej = (id, nombre, musculo = 'Pecho') => ({ id, nombre, musculo, nota: '', filas: [{ id: id + '-1', tipo: 'Series', esquema: '2×8-10', series: 2, min: 8, max: 10, unidad: 'reps', descanso: 90 }] });
const hoy = iso();
// El plan: un solo día, Empuje, que cae en `cae` (por defecto ayer si se puede; si hoy es lunes, mañana)
function sembrar(cae = diaSemana(hoy) > 1 ? diaSemana(hoy) - 1 : 2) {
  empezarDePrueba(true);
  const est = e(), sem = semanaActual();
  est.rutina = [{ id: 'd1', nombre: 'Empuje', diaSemana: cae, calentamiento: 'empuje', ejercicios: [ej('a', 'Press en máquina X'), ej('b', 'Curl', 'Bíceps')] }];
  est.rutinaVersiones = []; est.semanas = { [sem - 1]: { 'a-1': { peso: '60', unidad: 'kg', reps: '10 10', rir: 2 } }, [sem]: {} };
  est.dias = {}; est.descargas = {}; est.config.futbol = []; est.config.topesMaquina = {};
  guardar(); G.ver();
  return { est, sem };
}
const crear = (datos) => ejecutar('extra-crear', { dataset: { fecha: hoy, de: '', nombre: '', ejercicios: '[]', ...datos } });

test('sin extras la rutina es la misma (no una copia)', () => {
  const { est, sem } = sembrar();
  assert.equal(X.semanaConExtras(est, sem), est.rutina);
  assert.equal(X.rutinaConExtras(est), est.rutina);
});

test('repetir un día: ids propios, el plan no cambia y las series no se mezclan', () => {
  const { est, sem } = sembrar(), plan = JSON.stringify(est.rutina);
  crear({ de: 'd1' });
  const x = X.extraDe(est, hoy);
  assert.equal(x.nombre, 'Empuje'); assert.equal(x.calentamiento, 'empuje'); assert.equal(x.ejercicios.length, 2);
  assert.equal(JSON.stringify(est.rutina), plan);
  assert.equal(G.ver().dia, x.id);
  const f = x.ejercicios[0].filas[0];
  est.semanas[sem][f.id] = { peso: '60', unidad: 'kg', reps: '10 9', rir: 1 };
  assert.equal(resumenSemana([est.rutina[0]], est.semanas[sem]).hechas, 0);
  assert.equal(resumenSemana(X.semanaConExtras(est, sem), est.semanas[sem]).musculos.Pecho.hechas, 2);
  // Un solo extra por día
  crear({ de: 'd1' });
  assert.equal(X.extraDe(est, hoy), x);
});

test('el peso sale de la misma regla: la última vez es la del plan, aunque fuera esta misma semana', () => {
  const { est, sem } = sembrar();
  crear({ de: 'd1' });
  const x = X.extraDe(est, hoy), y = x.ejercicios[0];
  assert.equal(G.pesoDeHoy(y.filas[0], y, sem).peso, 65);
  if (est.rutina[0].diaSemana < x.diaSemana) {
    est.semanas[sem]['a-1'] = { peso: '70', unidad: 'kg', reps: '8 8', rir: 1 }; guardar();
    assert.equal(G.pesoDeHoy(y.filas[0], y, sem).peso, 70);
  }
});

test('y lo hecho en un extra es «la última vez» del plan la semana siguiente', () => {
  const { est, sem } = sembrar(), antes = sumarDias(lunesDe(sem - 1), 6);
  const x = X.crearExtra(est, antes, { de: 'd1' });
  est.semanas[sem - 1][x.ejercicios[0].filas[0].id] = { peso: '80', unidad: 'kg', reps: '8 8', rir: 1 }; guardar();
  const a = est.rutina[0].ejercicios[0];
  assert.equal(G.pesoDeHoy(a.filas[0], a, sem).peso, 80);
});

test('hereda el tope de la máquina y anotar pasa por él', () => {
  const { est, sem } = sembrar();
  est.config.topesMaquina.a = 62;
  crear({ de: 'd1' });
  const y = X.extraDe(est, hoy).ejercicios[0], id = y.filas[0].id;
  assert.equal(G.pesoDeHoy(y.filas[0], y, sem).peso, 62);
  ejecutar('gym-rir-antes', { dataset: { fila: id, v: '2' } });
  ejecutar('serie', { dataset: { fila: id }, parentNode: { querySelector: () => ({ value: '9' }) } });
  assert.equal(est.semanas[sem][id].reps, '9'); assert.equal(est.semanas[sem][id].peso, '62');
});

test('libre: con uno tuyo y uno nuevo; sin ejercicios o en el futuro no se crea', () => {
  const { est } = sembrar();
  crear({}); assert.equal(X.extraDe(est, hoy), null);
  crear({ fecha: sumarDias(hoy, 1), de: 'd1' }); assert.equal(X.extraDe(est, sumarDias(hoy, 1)), null);
  const nuevo = ejDeLinea('sentadilla búlgara 3x8-12 cuádriceps'), mio = ejDeLinea('press en máquina x 3x5');
  assert.equal(mio.nombre, 'Press en máquina X'); assert.equal(mio.musculo, 'Pecho');
  assert.equal(ejDeLinea('sin series'), null); assert.equal(ejDeLinea(''), null); assert.equal(ejDeLinea('Remo 3x8').musculo, 'Otro');
  crear({ nombre: '  Piernas  ', ejercicios: JSON.stringify([{ ...est.rutina[0].ejercicios[1], biserie: true }, nuevo]) });
  const x = X.extraDe(est, hoy);
  assert.equal(x.nombre, 'Piernas'); assert.equal(x.calentamiento, 'pierna'); assert.equal(x.ejercicios[0].biserie, undefined);
  assert.equal(new Set(x.ejercicios.flatMap((y) => [y.id, ...y.filas.map((f) => f.id)])).size, 4);
});

test('agregar y quitar ejercicios: el último no se quita y se puede deshacer', () => {
  const { est } = sembrar();
  crear({ de: 'd1' });
  const x = X.extraDe(est, hoy);
  ejecutar('extra-agregar', { dataset: { fecha: hoy, ejercicio: JSON.stringify(ejDeLinea('Remo 3x8 espalda')) } });
  ejecutar('extra-agregar', { dataset: { fecha: hoy, ejercicio: JSON.stringify(ejDeLinea('Remo 3x8 espalda')) } });
  assert.equal(x.ejercicios.length, 3);
  const volver = X.quitarDeExtra(x, x.ejercicios[1].id); assert.equal(x.ejercicios.length, 2);
  volver(); assert.equal(x.ejercicios.length, 3);
  X.quitarDeExtra(x, x.ejercicios[0].id); X.quitarDeExtra(x, x.ejercicios[0].id);
  assert.equal(X.quitarDeExtra(x, x.ejercicios[0].id), null); assert.equal(x.ejercicios.length, 1);
});

test('quitar el día: deja de contar, se lleva su contador y su core, y se puede deshacer', () => {
  const { est, sem } = sembrar();
  crear({ de: 'd1' });
  const x = X.extraDe(est, hoy), f = x.ejercicios[0].filas[0].id;
  est.semanas[sem][f] = { peso: '60', reps: '10' }; est.semanas[sem]['core-1-1@' + x.id] = { reps: '15' }; est.dias[hoy].entreno = { dia: x.id, inicio: 1 };
  const volver = X.quitarExtra(est, hoy);
  assert.deepEqual([X.extraDe(est, hoy), est.dias[hoy].entreno, est.semanas[sem]['core-1-1@' + x.id]], [null, undefined, undefined]);
  assert.equal(resumenSemana(X.semanaConExtras(est, sem), est.semanas[sem]).hechas, 0);
  volver();
  assert.equal(X.extraDe(est, hoy), x); assert.equal(est.dias[hoy].entreno.dia, x.id); assert.equal(est.semanas[sem]['core-1-1@' + x.id].reps, '15');
  assert.equal(X.quitarExtra(est, sumarDias(hoy, -20)), null);
});

test('cuenta para la comida, los días seguidos y la carga; no para los días del plan', () => {
  const { est, sem } = sembrar();
  assert.equal(tipoDietaAuto(hoy), 'descanso');
  est.dias[hoy] = { descanso: true };
  assert.equal(diaActivo(hoy, hoy, est), false);
  const antes = constanciaGym(hoy.slice(0, 7), hoy);
  crear({ de: 'd1' });
  const x = X.extraDe(est, hoy);
  assert.deepEqual([sesionesDeFecha(hoy).length, sesionesDelPlan(hoy).length], [1, 0]);
  assert.notEqual(tipoDietaAuto(hoy), 'descanso');
  assert.equal(diaActivo(hoy, hoy, est), true);
  assert.equal(estadoGym(hoy), null); // sin hacer no es faltar
  assert.equal(puntajeDia(hoy).partes.gym, undefined);
  est.semanas[sem][x.ejercicios[0].filas[0].id] = { peso: '60', unidad: 'kg', reps: '10 10' };
  assert.equal(estadoGym(hoy), 'hecho');
  assert.ok(cargasDiarias(est, hoy)[hoy] > 0);
  const luego = constanciaGym(hoy.slice(0, 7), hoy);
  assert.deepEqual([luego.hechos, luego.plan], [antes.hechos, antes.plan]);
  assert.match(csvGym(est), /Empuje \(extra\)/);
});

test('avisos: el músculo de ayer y el fútbol de hoy o mañana', () => {
  const { est } = sembrar(), f = '2026-12-16', ayer = { ejercicios: [ej('p', 'Press')] };
  const pecho = [ej('q', 'Aperturas')], pierna = [ej('r', 'Sentadilla', 'Cuádriceps')], juega = (d) => d === '2026-12-17';
  assert.deepEqual(X.avisosExtra(est, f, pecho, { ayer: [ayer], juega }), []);
  est.semanas = Object.fromEntries(Array.from({ length: 400 }, (_, n) => [n, { 'p-1': { reps: '10' } }]));
  assert.match(X.avisosExtra(est, f, pecho, { ayer: [ayer], juega })[0], /pecho/);
  assert.match(X.avisosExtra(est, f, pierna, { ayer: [ayer], juega })[0], /día siguiente juegas/);
  assert.match(X.avisosExtra(est, '2026-12-17', pierna, { juega })[0], /Ese día juegas/);
});

test('«Tu entrenador hoy»: una molestia marcada en un ejercicio ya no deja decir «sin molestias»', () => {
  const { est } = sembrar(), ayer = sumarDias(hoy, -1);
  assert.equal(disposicion(hoy).puntos, 100);
  est.dias = { [hoy]: { molestias: { 'Press en máquina X': 2 } } };
  let d = disposicion(hoy);
  assert.deepEqual([d.nivel, d.puntos], ['amarillo', 65]); assert.ok(d.razones.includes('Molestia fuerte en press en máquina x'));
  est.dias = { [hoy]: { molestias: { Curl: 1 } } };
  d = disposicion(hoy);
  assert.deepEqual([d.nivel, d.puntos], ['verde', 90]); assert.match(d.consejo, /En curl no subas hoy/);
  est.dias = { [ayer]: { molestias: { Curl: 2 } } };
  assert.equal(disposicion(hoy).puntos, 65);
  // El dolor 0-10 de ayer ya se contaba: no se resta dos veces
  est.dias = { [ayer]: { molestias: { Curl: 2 }, dolor: { Curl: 7 } } };
  assert.equal(disposicion(hoy).puntos, 85);
});

test('un extra de otra fecha no arranca el contador de hoy; el de hoy sí', () => {
  const { est } = sembrar(), otro = diaSemana(hoy) > 1 ? sumarDias(hoy, -1) : null;
  const anotar = (x) => { const id = x.ejercicios[0].filas[0].id; ejecutar('gym-rir-antes', { dataset: { fila: id, v: '2' } }); ejecutar('serie', { dataset: { fila: id }, parentNode: { querySelector: () => ({ value: '9' }) } }); return est.semanas[semanaActual()][id]; };
  if (otro) {
    crear({ fecha: otro, de: 'd1' });
    const reg = anotar(X.extraDe(est, otro));
    assert.equal(reg.reps, '9'); assert.ok(!reg.horas);
    assert.equal((est.dias[hoy] || {}).entreno, undefined);
  }
  crear({ de: 'd1' });
  assert.ok(anotar(X.extraDe(est, hoy)).horas);
  assert.equal(est.dias[hoy].entreno.dia, X.extraDe(est, hoy).id);
});

test('en un día o una semana de descanso el extra conserva sus series por hacer', () => {
  const { est, sem } = sembrar();
  est.dias[hoy] = { descanso: true };
  crear({ de: 'd1' });
  const plan = () => resumenSemana(rutinaDe([X.extraDe(est, hoy)], sem, est), {}).plan;
  assert.equal(plan(), 4);
  est.descargas = { [sem]: 'descanso' };
  assert.equal(plan(), 2);
});

test('repetir conserva el peso traído de la hoja si nunca se anotó en la app', () => {
  const { est, sem } = sembrar(), a = est.rutina[0].ejercicios[0];
  est.semanas = { [sem]: {} }; a.filas[0].ultimo = { peso: '50', unidad: 'kg', reps: '8 8' }; guardar();
  const espera = G.pesoDeHoy(a.filas[0], a, sem).peso;
  crear({ de: 'd1' });
  const y = X.extraDe(est, hoy).ejercicios[0];
  assert.equal(espera, 50); assert.equal(G.pesoDeHoy(y.filas[0], y, sem).peso, espera);
});

test('el resumen de la semana compara con lo hecho en un extra de la semana pasada', () => {
  const { est, sem } = sembrar(), x = X.crearExtra(est, sumarDias(lunesDe(sem - 1), 6), { de: 'd1' });
  est.semanas[sem - 2] = { 'b-1': { peso: '10', unidad: 'kg', reps: '10 10' } };
  est.semanas[sem - 1][x.ejercicios[1].filas[0].id] = { peso: '14', unidad: 'kg', reps: '10 10' };
  est.semanas[sem]['b-1'] = { peso: '14', unidad: 'kg', reps: '10 10' };
  const r = resumenSemanaGym({ rutina: est.rutina, todas: X.rutinaConExtras(est), semanas: est.semanas, sem });
  assert.equal(r.filas.find((f) => f.nombre === 'Curl').cambio, 'igual');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { empezarDePrueba } from '../src/estado.js';
import { ponerSemana1 } from '../src/fechas.js';
import { comoVas, avance, detalleSemana, rangoRir, estadoRir, siguienteFase, semanaGymDe } from '../src/plan12-resumen.js';
import { FASES } from '../src/plan12.js';
empezarDePrueba(true);

// Semana 1 del gym = lunes 2 nov 2026; el plan empieza el 9 nov (semana 2 del gym)
ponerSemana1('2026-11-02');
const fila = (id, series) => ({ id, series, min: 8, max: 12, unidad: 'kg' });
const rutina = [{ id: 'd1', nombre: 'Torso', ejercicios: [
  { id: 'e1', nombre: 'Press', musculo: 'Pecho', filas: [fila('f1', 3)] },
  { id: 'e2', nombre: 'Remo', musculo: 'Espalda', filas: [fila('f2', 3)] },
] }, { id: 'd2', nombre: 'Pierna', ejercicios: [{ id: 'e3', nombre: 'Sentadilla', musculo: 'Cuádriceps', filas: [fila('f3', 4)] }] }];
const base = (semanas = {}, dias = {}) => ({ rutina, semanas, dias, config: {} });
const p = { inicio: '2026-11-09', pesoInicio: 90, pruebas: [], casa: {} };

test('rango de RIR y su estado', () => {
  assert.deepEqual(rangoRir({ rir: '2-3' }), [2, 3]);
  assert.deepEqual(rangoRir({ rir: '0-1' }), [0, 1]);
  assert.equal(estadoRir(0.5, [2, 3]), 'fallo');
  assert.equal(estadoRir(4, [2, 3]), 'guardas');
  assert.equal(estadoRir(2.5, [2, 3]), 'bien');
  assert.equal(estadoRir(null, [2, 3]), 'sin-dato');
  assert.equal(siguienteFase(FASES[0]).id, 'progresion');
  assert.equal(siguienteFase(FASES[3]), null);
});

test('cómo vas: al día, atrasado y RIR fuera de la fase', () => {
  // Miércoles 11 nov (día 3 de 7), semana 1 del plan (base, RIR 2-3), semana 2 del gym. Plan: 10 series → al día ~4
  const s2 = { f1: { reps: '10 10 10', peso: '60', rir: 0 }, f2: { reps: '10 10', peso: '50', rir: 1 } };
  const r = comoVas(base({ 2: s2 }), p, '2026-11-11');
  assert.equal(r.semana, 1);
  assert.equal(r.fase.id, 'base');
  assert.deepEqual(r.series, { hechas: 5, meta: 10 });
  assert.deepEqual(r.dias, { hechos: 1, plan: 2 });
  assert.equal(r.rir.estado, 'fallo');
  assert.match(r.consejos[0], /Vas al día/);
  assert.match(r.consejos[1], /más al fallo/);
  assert.equal(r.estado, 'ojo');
  // Sábado sin nada: atrasado, y como queda poco no manda a meter todo
  const t = comoVas(base({}), p, '2026-11-14');
  assert.match(t.consejos[0], /Vas atrasado: 0 de 10.*déjalo/);
  // Proteína baja
  assert.ok(comoVas(base({ 2: s2 }), p, '2026-11-11', { gkg: 1.2 }).consejos.some((c) => /Proteína 1,2/.test(c)));
  // Fuera del plan
  assert.equal(comoVas(base(), p, '2026-11-08'), null);
});

test('cómo vas: en la descarga la meta es la mitad', () => {
  // Semana 9 del plan empieza el 4 ene 2027
  const r = comoVas(base({}), p, '2027-01-05');
  assert.equal(r.fase.id, 'descarga');
  assert.equal(r.series.meta, 5);
});

test('avance: peso contra el inicio, cintura y fuerza', () => {
  const dias = { '2026-11-09': { peso: 90, medidas: { cintura: 95 } }, '2026-11-16': { peso: 89.4 }, '2026-11-23': { peso: 88.6 }, '2026-11-24': { peso: 88.8, medidas: { cintura: 93.5 } } };
  const semanas = { 2: { f1: { reps: '8 8 8', peso: '60' } }, 4: { f1: { reps: '10 10 10', peso: '60' } } };
  const a = avance(base(semanas, dias), p, '2026-11-25');
  assert.equal(a.semana, 3);
  assert.equal(a.peso.inicio, 90);
  assert.equal(a.peso.serie.length, 3);
  assert.equal(a.peso.serie[0], 90);
  assert.ok(a.peso.dif < 0);
  assert.deepEqual(a.cintura, { inicio: 95, ahora: 93.5, dif: -1.5 });
  assert.equal(a.fuerza.length, 1);
  assert.equal(a.fuerza[0].nombre, 'Press');
  assert.ok(a.fuerza[0].pct > 0);
  assert.equal(a.suben, 1);
  assert.equal(avance(base(), p, '2026-11-01'), null);
});

test('detalle de una semana: futura, actual y pasada', () => {
  const est = base({ 2: { f1: { reps: '10 10 10', peso: '60', rir: 2 } } }, { '2026-11-10': { peso: 89.8 } });
  const fut = detalleSemana(est, p, 4, '2026-11-11');
  assert.equal(fut.cuando, 'futura');
  assert.equal(fut.revision, true);
  assert.equal(fut.siguiente.id, 'progresion');
  assert.equal(fut.series, undefined);
  const pas = detalleSemana(est, p, 1, '2026-11-20');
  assert.equal(pas.cuando, 'pasada');
  assert.deepEqual(pas.series, { hechas: 3, plan: 10 });
  assert.equal(pas.peso, 89.8);
  assert.equal(pas.rir, 2);
  assert.equal(semanaGymDe(p, 1), 2);
});

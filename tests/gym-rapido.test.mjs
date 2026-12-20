import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerLineaGym, interpretarGym } from '../src/gym-rapido.js';

const dia = [
  { id: 'a', nombre: 'Press plano (barra/máquina)', biserie: false, corporal: false, filas: [
    { id: 'a1', series: 1, unidad: '', reps: '', pesoSugerido: 80 },
    { id: 'a2', series: 2, unidad: '', reps: '', pesoSugerido: 70 },
  ] },
  { id: 'b', nombre: 'Press inclinado mancuerna', biserie: false, corporal: false, filas: [
    { id: 'b1', series: 3, unidad: '', reps: '', pesoSugerido: 28 },
  ] },
  { id: 'c', nombre: 'Plancha', biserie: false, corporal: false, filas: [
    { id: 'c1', series: 1, unidad: 's', reps: '', pesoSugerido: null },
  ] },
  { id: 'd', nombre: 'Remo T', biserie: true, corporal: false, filas: [
    { id: 'd1', series: 3, unidad: '', reps: '', pesoSugerido: 50 },
  ] },
  { id: 'e', nombre: 'Dominadas', biserie: false, corporal: true, filas: [
    { id: 'e1', series: 3, unidad: '', reps: '', pesoSugerido: null },
  ] },
];

test('🏋️ separa el peso de las reps; sin peso, o con kg y con ×', () => {
  assert.deepEqual(leerLineaGym('press 80 10 10 9'), { nombre: 'press', peso: 80, reps: [10, 10, 9], cruda: 'press 80 10 10 9' });
  assert.deepEqual(leerLineaGym('press 10 10 9'), { nombre: 'press', peso: null, reps: [10, 10, 9], cruda: 'press 10 10 9' });
  assert.deepEqual(leerLineaGym('plano 80,5 8 8'), { nombre: 'plano', peso: 80.5, reps: [8, 8], cruda: 'plano 80,5 8 8' });
  assert.equal(leerLineaGym('curl 14kg 12 12').peso, 14);
  assert.deepEqual(leerLineaGym('curl 14 x 12 12').reps, [12, 12]);
  assert.equal(leerLineaGym('   '), null);
});

test('🏋️ un renglón cae en el ejercicio de hoy y reparte las series; lo dudoso se queda', () => {
  const uno = interpretarGym('plano 80 10 10 9', dia);
  assert.equal(uno.listos.length, 1);
  assert.equal(uno.listos[0].nombre, 'Press plano (barra/máquina)');
  assert.deepEqual(uno.listos[0].filas.map((f) => f.reps), [[10], [10, 9]]);
  assert.equal(uno.listos[0].filas[0].peso, 80);
  assert.equal(uno.listos[0].filas[0].deLaApp, false);
  assert.equal(uno.quedan.length, 0);

  const app = interpretarGym('plano 10 10 9', dia);
  assert.equal(app.listos[0].filas[0].peso, 80);
  assert.equal(app.listos[0].filas[1].peso, 70);
  assert.equal(app.listos[0].filas[0].deLaApp, true);
  assert.match(app.listos[0].texto, /peso de la última vez/);

  const deMas = interpretarGym('plano 100 10 10 9 8', dia);
  assert.deepEqual(deMas.listos[0].filas.map((f) => f.reps), [[10], [10, 9, 8]]);

  const dudas = interpretarGym('press 10 10 9\nnoexiste 10 10\nplancha 60\nremo 40 8 8 8\nplano', dia);
  assert.equal(dudas.listos.length, 0);
  assert.deepEqual(dudas.quedan.map((q) => q.motivo), [
    'puede ser Press plano (barra/máquina) o Press inclinado mancuerna',
    'no está en el día de hoy',
    'lo de segundos se anota en el día',
    'la biserie se anota en el día',
    'faltan las reps',
  ]);
});

test('🏋️ no pisa lo ya anotado, ni repite el ejercicio, y el corporal no lleva peso de barra', () => {
  const ya = [{ ...dia[0], filas: [{ ...dia[0].filas[0], reps: '6' }, dia[0].filas[1]] }];
  const r = interpretarGym('plano 80 10 10 9\nplano 70 8', ya);
  assert.equal(r.listos.length, 0);
  assert.match(r.quedan[0].motivo, /ya tiene series/);
  assert.match(r.quedan[1].motivo, /ya va en otro renglón|ya tiene series/);

  const cor = interpretarGym('dominadas 8 8 8', dia);
  assert.equal(cor.listos[0].corporal, true);
  assert.equal(cor.listos[0].filas[0].peso, null);
  assert.match(cor.listos[0].texto, /con tu peso/);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { repsSugeridas, moverPeso, conSerie, quitarSerie, rirValido, repsValidas } from '../src/gym-toque.js';

const fila = { min: 8, max: 10, series: 3 };

test('la primera serie trae las reps de la última vez; las demás, las de tu serie anterior de hoy', () => {
  const ult = { peso: '60', reps: '9 8 8' };
  assert.equal(repsSugeridas({ fila, reg: {}, ult, peso: 60 }), 9);
  assert.equal(repsSugeridas({ fila, reg: { reps: '9 7' }, ult, peso: 60 }), 7);
});

test('con más peso que la última vez, o sin última vez, trae el mínimo del plan', () => {
  assert.equal(repsSugeridas({ fila, reg: {}, ult: { peso: '60', reps: '10 10' }, peso: 62.5 }), 8);
  assert.equal(repsSugeridas({ fila, reg: {}, ult: { peso: '60', reps: '10 10' }, peso: 50 }), 10);
  assert.equal(repsSugeridas({ fila, reg: null, ult: null }), 8);
  assert.equal(repsSugeridas({ fila: {}, reg: {}, ult: null }), 1);
});

test('el peso va a saltos, sin bajar de 0 ni pasar el máximo de la máquina', () => {
  assert.equal(moverPeso(60, 1, 2.5), 62.5);
  assert.equal(moverPeso(2, -1, 5), 0);
  assert.equal(moverPeso(null, 1, 5), 5);
  assert.equal(moverPeso(null, -1, 5), 0);
  assert.equal(moverPeso(98, 1, 5, 100), 100);
  assert.equal(moverPeso(105, 1, 5, 100), 105, 'si ya estaba por encima no lo baja al tocar +');
  assert.equal(moverPeso(105, -1, 5, 100), 100);
  assert.equal(moverPeso(0.1, 1, 0.2), 0.3);
});

test('corregir una serie deja igual las demás', () => {
  assert.equal(conSerie({ reps: '9 8,5 8' }, 0, 10), '10 8,5 8');
  assert.equal(conSerie({ reps: '9 8' }, 1, 7), '9 7');
});

test('quitar una serie de la mitad no corre lo de las demás', () => {
  const reg = { peso: '60', reps: '10 9 8', rirs: [3, 2, 1], rir: 1, horas: [100, 200, 300], incompletas: [1, 2], revisadas: ['p', 0] };
  quitarSerie(reg, 1);
  assert.deepEqual(reg, { peso: '60', reps: '10 8', rirs: [3, 1], rir: 1, horas: [100, 300], incompletas: [1], revisadas: ['p', 0] });
});

test('quitar la única serie no deja restos, y una que no existe no toca nada', () => {
  const reg = { peso: '60', reps: '10', rirs: [3], rir: 3, horas: [100], incompletas: [0] };
  quitarSerie(reg, 4);
  assert.equal(reg.reps, '10');
  quitarSerie(reg, 0);
  assert.deepEqual(reg, { peso: '60', reps: '' });
});

test('solo valen de 0 a 4 en reserva y reps con sentido', () => {
  assert.deepEqual([0, '4', 2].map(rirValido), [true, true, true]);
  assert.deepEqual([null, '', 5, -1, 1.5, 'x'].map(rirValido), [false, false, false, false, false, false]);
  assert.deepEqual([1, 8.5, 0, NaN, 999].map(repsValidas), [true, true, false, false, false]);
});

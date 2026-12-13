import { test } from 'node:test';
import assert from 'node:assert/strict';
import { veredicto, mismoPeso, pesoSinDolor, pesoBajado } from '../src/veredicto.js';
import { unoRM } from '../src/gym.js';

const p = (semana, peso, reps, unidad = 'discos') => ({ semana, peso, reps, unidad, rm: unoRM(peso, reps) });
const fila = { min: 6, max: 8, series: 1 };

test('cuántos entrenos con el mismo peso', () => {
  const m = mismoPeso([p(1, 4.5, 8), p(2, 5, 6), p(3, 5, 7), p(4, 5, 8)]);
  assert.deepEqual([m.peso, m.entrenos, m.desde], [5, 3, 2]);
  assert.equal(mismoPeso([]), null);
});

test('sube con la meta que sube; mantén si va sumando reps', () => {
  const h = [p(1, 5, 6), p(2, 5, 7)];
  assert.equal(veredicto({ fila, hist: h, meta: { sube: true } }).tipo, 'sube');
  const v = veredicto({ fila, hist: h, meta: { sube: false } });
  assert.equal(v.tipo, 'mantener');
  assert.match(v.texto, /5 discos hace 2 entrenos/);
});

test('3 entrenos sin superar: avisa; 5: baja 10 %', () => {
  const igual = [p(1, 5, 8), p(2, 5, 7), p(3, 5, 8), p(4, 5, 7)];
  assert.equal(veredicto({ fila, hist: igual, meta: {} }).tipo, 'igual');
  const v = veredicto({ fila, hist: [...igual, p(5, 5, 8), p(6, 5, 7)], meta: {} });
  assert.equal(v.tipo, 'baja');
  assert.equal(v.peso, 4.5);
});

test('reps por debajo del mínimo dos veces o fallo estancado: baja', () => {
  assert.equal(veredicto({ fila, hist: [p(1, 6, 6), p(2, 6, 5), p(3, 6, 5)], meta: {} }).tipo, 'baja');
  const est = [p(1, 5, 8), p(2, 5, 7), p(3, 5, 8), p(4, 5, 7)];
  assert.equal(veredicto({ fila, hist: est, meta: {}, rir: 0 }).tipo, 'baja');
});

test('con plan de cuidado no opina sobre subir; sin historial, nada', () => {
  assert.equal(veredicto({ fila, hist: [p(1, 5, 8), p(2, 5, 8)], meta: { plan: 'rodilla' } }).tipo, 'plan');
  assert.equal(veredicto({ fila, hist: [p(1, 5, 8)] }), null);
  assert.equal(veredicto({ fila: { ...fila, unidad: 's' }, hist: [p(1, 5, 8), p(2, 5, 8)] }), null);
});

test('baja 10 % redondeado: medio disco o 2,5 kg', () => {
  assert.equal(pesoBajado(5, 'discos'), 4.5);
  assert.equal(pesoBajado(100, 'kg'), 90);
  assert.equal(pesoBajado(42, 'kg'), 37.5);
});

test('último peso sin dolor (sin dato cuenta como sin dolor)', () => {
  const h = [p(1, 4, 10), p(2, 4.5, 10), p(3, 5, 10)];
  assert.equal(pesoSinDolor(h, (s) => ({ 3: 5 })[s] ?? null).peso, 4.5);
  assert.equal(pesoSinDolor(h, (s) => ({ 2: 4, 3: 6 })[s] ?? null).peso, 4);
  assert.equal(pesoSinDolor(h, () => 7), null);
});

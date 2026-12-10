import test from 'node:test';
import assert from 'node:assert/strict';
import { JUGOS, MOMENTOS, EVIDENCIA, jugoDe, jugosPara } from '../src/jugos.js';

test('los 10 jugos están completos y con ids únicos', () => {
  assert.equal(JUGOS.length, 10);
  assert.equal(new Set(JUGOS.map((j) => j.id)).size, 10);
  const momentos = MOMENTOS.map((m) => m.id);
  for (const j of JUGOS) {
    for (const k of ['nombre', 'icono', 'preparacion', 'sirve', 'cuando', 'ojo', 'promesa']) assert.ok(j[k], j.id + ' sin ' + k);
    assert.ok(j.ingredientes.length > 0, j.id + ' sin ingredientes');
    assert.ok(EVIDENCIA[j.evidencia], j.id + ' con evidencia rara');
    assert.ok(j.momentos.length && j.momentos.every((m) => momentos.includes(m)), j.id + ' con momento raro');
  }
});

test('filtrar por momento', () => {
  assert.equal(jugosPara('todos').length, 10);
  assert.equal(jugosPara('').length, 10);
  assert.ok(jugosPara('noche').some((j) => j.id === 'cereza'));
  assert.ok(jugosPara('antes').every((j) => j.momentos.includes('antes')));
  assert.equal(jugoDe('remolacha').icono, '🧃');
  assert.equal(jugoDe('nada'), null);
});

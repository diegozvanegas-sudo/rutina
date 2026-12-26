import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trasMover, trasBorrar, trasInsertar } from '../src/item-abierto.js';
const R = 'dieta.alimentos';

test('mover: el abierto se va con su elemento, y el vecino no se abre', () => {
  assert.equal(trasMover(R + '.3', R, 3, 2), R + '.2');
  assert.equal(trasMover(R + '.2', R, 3, 2), R + '.3');
  assert.equal(trasMover(R + '.9', R, 3, 2), R + '.9');
});
test('borrar: cierra el abierto, corre los de abajo y no toca los de arriba', () => {
  assert.equal(trasBorrar(R + '.3', R, 3), null);
  assert.equal(trasBorrar(R + '.3', R, 0), R + '.2');
  assert.equal(trasBorrar(R + '.0', R, 3), R + '.0');
  assert.equal(trasBorrar(R + '.10', R, 9), R + '.9');
});
test('insertar: corre el abierto desde ese puesto', () => {
  assert.equal(trasInsertar(R + '.3', R, 3), R + '.4');
  assert.equal(trasInsertar(R + '.2', R, 3), R + '.2');
});
test('sin nada abierto, con otra lista o con una lista de adentro no cambia', () => {
  for (const x of [null, undefined, 'habitos.3', 'dieta.alimentosX.3', R + '.3.items.1']) {
    assert.equal(trasMover(x, R, 3, 2), x);
    assert.equal(trasBorrar(x, R, 3), x);
    assert.equal(trasInsertar(x, R, 0), x);
  }
});

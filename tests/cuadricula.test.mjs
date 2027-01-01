import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aOcho, espacio, enCuadricula } from '../src/cuadricula.js';

test('cada espacio va al múltiplo de 8 más cercano; hasta 4 se queda igual', () => {
  assert.deepEqual([0, 1, 2, 4, 5, 6, 10, 11, 12, 14, 18, 20, 24, 28].map(aOcho), [0, 1, 2, 4, 8, 8, 8, 8, 16, 16, 16, 24, 24, 32]);
  assert.deepEqual([-1, -4, -6, -14].map(aOcho), [-1, -4, -8, -16]);
});
test('textos de CSS: varios valores, auto, y calc o var sin tocar', () => {
  assert.equal(espacio('10px 14px'), '8px 16px');
  assert.equal(espacio('0 auto 6px'), '0 auto 8px');
  assert.equal(espacio('calc(10px + var(--abajo, 0px))'), 'calc(10px + var(--abajo, 0px))');
  assert.equal(espacio('var(--redondos-der, 0px)'), 'var(--redondos-der, 0px)');
  assert.equal(espacio(14), 16);
  assert.equal(espacio(undefined), undefined);
});
test('un objeto con tamaños de pantalla adentro', () => {
  assert.deepEqual(enCuadricula({ paddingLeft: '10px', '@media (min-width:900px)': { paddingLeft: 20 } }), { paddingLeft: '8px', '@media (min-width:900px)': { paddingLeft: 24 } });
  assert.equal(enCuadricula(null), null);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MINIMO, esMalo, alternarMalo, marcarMinimo, hechosMalo } from '../src/dia-malo.js';
import { e, empezarDePrueba } from '../src/estado.js';
empezarDePrueba(true);
const F = '2026-11-28';

test('día malo: deja el gym en 30 min y suave, y al quitarlo vuelve como estaba', () => {
  assert.equal(esMalo(F), false);
  assert.equal(marcarMinimo(0, F), false); // sin día malo no se marca
  assert.equal(alternarMalo(F), true);
  assert.deepEqual(e().dias[F].listo, { min: 30, energia: 1 });
  assert.equal(marcarMinimo(2, F), true);
  assert.deepEqual(hechosMalo(F), { 2: true });
  assert.equal(alternarMalo(F), false);
  assert.equal(e().dias[F].listo, undefined);
  assert.equal(e().dias[F].malo, undefined);
  assert.equal(MINIMO.length, 5);
});

test('día malo: no pisa lo que tú elegiste y conserva lo que cambiaste después', () => {
  const G = '2026-11-29';
  e().dias[G] = { listo: { min: 45 } };
  alternarMalo(G);
  assert.deepEqual(e().dias[G].listo, { min: 45, energia: 1 });
  e().dias[G].listo.energia = 2; // después dijiste que tenías energía normal
  alternarMalo(G);
  assert.deepEqual(e().dias[G].listo, { min: 45, energia: 2 });
});

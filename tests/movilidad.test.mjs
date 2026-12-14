import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOVILIDAD, RUTINAS_MOVILIDAD, listaMovilidad, usaMovilidad, movilidadDelDia, calentadoHoy, marcarMovilidad, ejMovilidad, rutinaDeLista } from '../src/movilidad.js';

test('20 de la rutina + lumbar e isométrica + 22 de las guías con imagen, ids únicos y rutinas válidas', () => {
  assert.equal(MOVILIDAD.length, 44);
  assert.equal(new Set(MOVILIDAD.map((x) => x.id)).size, 44);
  for (const r of Object.values(RUTINAS_MOVILIDAD)) for (const id of r.ids) assert.ok(ejMovilidad(id), id);
});

test('sin lista propia: la de pre-entreno y no frena nada', () => {
  assert.deepEqual(listaMovilidad({}), RUTINAS_MOVILIDAD.pre.ids);
  assert.equal(usaMovilidad({}), false);
  assert.equal(calentadoHoy({ config: {}, dias: {} }, '2026-12-12'), null);
});

test('con lista propia: completa solo con todo marcado', () => {
  const config = { movilidad: { lista: ['90-90', 'gato-vaca', 'no-existe'] } };
  assert.deepEqual(listaMovilidad(config), ['90-90', 'gato-vaca']);
  const est = { config, dias: { '2026-12-12': { movilidad: ['90-90'] } } };
  assert.deepEqual(movilidadDelDia(est, '2026-12-12').faltan, 1);
  assert.equal(calentadoHoy(est, '2026-12-12'), false);
  est.dias['2026-12-12'].movilidad.push('gato-vaca');
  assert.equal(calentadoHoy(est, '2026-12-12'), true);
});

test('marcar uno, desmarcar y todos', () => {
  const l = ['a', 'b'];
  assert.deepEqual(marcarMovilidad([], 'a', l), ['a']);
  assert.deepEqual(marcarMovilidad(['a'], 'a', l), []);
  assert.deepEqual(marcarMovilidad(['a'], '*', l), ['a', 'b']);
  assert.deepEqual(marcarMovilidad(['a', 'b'], '*', l), []);
});

test('guías con imagen: 8 de espalda, 9 de tren inferior, 9 de cuello; post-entreno no cambia; se reconoce tu lista', () => {
  assert.deepEqual(['espalda', 'piernas', 'cuello'].map((k) => RUTINAS_MOVILIDAD[k].ids.length), [8, 9, 9]);
  assert.equal(RUTINAS_MOVILIDAD.post.ids.length, 12);
  assert.equal(rutinaDeLista([...RUTINAS_MOVILIDAD.cuello.ids].reverse()), 'cuello');
  assert.equal(rutinaDeLista(RUTINAS_MOVILIDAD.pre.ids), null);
  assert.equal(rutinaDeLista(RUTINAS_MOVILIDAD.espalda.ids.slice(1)), null);
});

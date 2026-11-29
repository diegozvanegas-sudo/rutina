import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sumarPlanes, cantidad, alMercado } from '../src/mercado-plan.js';
import { ALIMENTOS, PLANES } from '../src/datos_dieta.js';

test('suma los planes de los días: gramos, unidades, arroz en crudo y sin el café', () => {
  const l = sumarPlanes([PLANES.inferior, PLANES.inferior, PLANES.superior], ALIMENTOS);
  const de = (id) => l.find((x) => x.id === id);
  assert.equal(de('cafe'), undefined);
  assert.equal(de('huevo').por, 'u');
  assert.ok(de('arroz').texto.endsWith('en crudo'));
  assert.equal(de('arroz').dias, 3);
  // Inferior: 6 huevos al día × 2 = 12 más los del superior
  const sup = PLANES.superior.comidas.flatMap((c) => c.items).filter((i) => i.alimento === 'huevo').reduce((s, i) => s + i.cant, 0);
  assert.equal(de('huevo').cant, 12 + sup);
  assert.deepEqual(sumarPlanes([], ALIMENTOS), []);
});

test('cantidades legibles', () => {
  assert.equal(cantidad({ id: 'pollo', nombre: 'Pollo', por: 'g', cant: 1850 }), '1,9 kg');
  assert.equal(cantidad({ id: 'pollo', nombre: 'Pollo', por: 'g', cant: 444 }), '440 g');
  assert.equal(cantidad({ id: 'arroz', nombre: 'Arroz (cocido)', por: 'g', cant: 3000 }), '1 kg en crudo');
  assert.equal(cantidad({ id: 'huevo', nombre: 'Huevos', por: 'u', cant: 30 }), '30 unidades');
  assert.equal(cantidad({ id: 'platano', nombre: 'Plátano', por: 'u', cant: 2.25 }), '2,5 unidades');
  assert.equal(cantidad({ id: 'proteina', nombre: 'Proteína (scoop)', por: 'u', cant: 7 }), '7 scoops');
  assert.equal(cantidad({ id: 'ensalada', nombre: 'Ensalada', por: 'libre', cant: 1 }), '1 porción');
});

test('a la lista del mercado: agrega lo nuevo y actualiza la cantidad de lo que ya estaba', () => {
  const compras = { lista: [{ id: 'a', tipo: 'mercado', nombre: 'Pollo', cant: '1 kg', hecho: false }, { id: 'b', tipo: 'mercado', nombre: 'Avena', hecho: true }] };
  const lista = [{ nombre: 'Pollo', texto: '1,4 kg' }, { nombre: 'Arroz (cocido)', texto: '1 kg en crudo' }, { nombre: 'Avena', texto: '840 g' }];
  let n = 0;
  const r = alMercado(compras, lista, '2026-11-28', () => 'n' + n++);
  assert.deepEqual(r, { nuevos: 2, cambiados: 1 });
  assert.equal(compras.lista[0].cant, '1,4 kg');
  assert.deepEqual(compras.lista.slice(2).map((x) => [x.nombre, x.cant, x.tipo, x.hecho]), [['Arroz', '1 kg en crudo', 'mercado', false], ['Avena', '840 g', 'mercado', false]]);
  assert.deepEqual(alMercado(compras, lista, '2026-11-28'), { nuevos: 0, cambiados: 0 });
});

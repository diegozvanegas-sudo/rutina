import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enOrdenGuardado, pestanasDe, moverPestana, fijarPestana, restablecerPestanas, atajosDe, fijarAtajo, moverAtajo } from '../src/orden-manual.js';

const IDS = ['registrar', 'mes', 'viene', 'deudas', 'ahorro'], USO = ['registrar', 'mes', 'viene'];

test('sin orden a mano manda el de siempre (o por uso)', () => {
  assert.deepEqual(pestanasDe({}, 'finanzas', IDS, USO), { orden: IDS, principales: USO, manual: false });
});

test('subir una pestaña guarda el orden y las de arriba que se veían', () => {
  const c = {};
  assert.equal(moverPestana(c, 'finanzas', IDS, USO, 'deudas', -1), true);
  const p = pestanasDe(c, 'finanzas', IDS, ['otra']);
  assert.deepEqual(p.orden, ['registrar', 'mes', 'deudas', 'viene', 'ahorro']);
  assert.deepEqual(p.principales, USO);
  assert.equal(p.manual, true);
  assert.equal(moverPestana(c, 'finanzas', IDS, USO, 'registrar', -1), false);
});

test('fijar y soltar de arriba; la última no se suelta', () => {
  const c = {};
  fijarPestana(c, 'finanzas', IDS, ['mes'], 'deudas');
  assert.deepEqual(pestanasDe(c, 'finanzas', IDS, []).principales, ['mes', 'deudas']);
  fijarPestana(c, 'finanzas', IDS, [], 'mes');
  assert.equal(fijarPestana(c, 'finanzas', IDS, [], 'deudas'), false);
  assert.deepEqual(pestanasDe(c, 'finanzas', IDS, []).principales, ['deudas']);
  assert.equal(restablecerPestanas(c, 'finanzas'), true);
  assert.equal(pestanasDe(c, 'finanzas', IDS, USO).manual, false);
});

test('una pestaña nueva va al final del orden guardado', () => {
  assert.deepEqual(enOrdenGuardado(['a', 'b', 'nueva', 'c'], ['c', 'a', 'b']), ['c', 'a', 'b', 'nueva']);
});

test('atajos: los fijados primero y en su orden, después los frecuentes hasta 6', () => {
  const fin = {}, frec = [1, 2, 3, 4, 5, 6].map((n) => ({ categoria: 'c' + n, sub: null }));
  fijarAtajo(fin, 'gasto', { categoria: 'mercado', sub: null });
  fijarAtajo(fin, 'gasto', { categoria: 'c3', sub: null });
  fijarAtajo(fin, 'gasto', { categoria: 'comida', sub: 'mango' });
  moverAtajo(fin, 'gasto', 'comida|mango', -1);
  const a = atajosDe(fin, 'gasto', frec);
  assert.deepEqual(a.map((x) => x.categoria + (x.sub ? '/' + x.sub : '')), ['mercado', 'comida/mango', 'c3', 'c1', 'c2', 'c4']);
  assert.equal(a[0].fijo, true);
  assert.equal(a[3].fijo, undefined);
  // Quitar el fijado y los que ya no existen
  assert.equal(fijarAtajo(fin, 'gasto', { categoria: 'mercado' }), false);
  assert.deepEqual(atajosDe(fin, 'gasto', [], (c) => c !== 'comida').map((x) => x.categoria), ['c3']);
});

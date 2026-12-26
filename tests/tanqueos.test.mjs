import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerTanqueo, tramos, resumenTanqueos, previaTanqueo, noCuadra, categoriaGasolina, gastoRepetido, pagoDe } from '../src/tanqueos.js';

const HOY = '2026-12-26';
const t = (id, km, gal, extra = {}) => ({ id, fecha: HOY, km, gal, lleno: true, pago: 0, ...extra });
const cerca = (a, b) => assert.ok(Math.abs(a - b) < 0.01, a + ' ≠ ' + b);

test('lee lo escrito: coma o punto en galones, miles en km y pago, y lo mal escrito', () => {
  assert.deepEqual(leerTanqueo({ km: '22.921', gal: '2,1', pago: '33.600', lleno: true }), { km: 22921, gal: 2.1, pago: 33600, lleno: true });
  assert.equal(leerTanqueo({ km: '22921', gal: '2.1' }).gal, 2.1);
  assert.equal(leerTanqueo({ km: '1', gal: ' ' }).gal, null);
  for (const gal of ['abc', '0', '-2', '900']) assert.ok(Number.isNaN(leerTanqueo({ km: '1', gal }).gal), gal);
  assert.equal(leerTanqueo({}).km, null);
});

test('sin tanqueos o con uno solo no hay rendimiento', () => {
  assert.deepEqual(tramos(undefined), []);
  assert.deepEqual(tramos([t('a', 100, 2)]), []);
  const r = resumenTanqueos({ km: [] }, null, HOY);
  assert.deepEqual([r.promedio, r.ultimo, r.lista.length, r.mes.pago], [null, null, 0, 0]);
});

test('de lleno a lleno: km recorridos entre los galones del segundo, sin importar el orden en que llegaron', () => {
  const [x] = tramos([t('b', 22921, 2.1), t('a', 22690, 2)]);
  assert.deepEqual([x.id, x.km], ['b', 231]);
  cerca(x.rinde, 110);
});

test('lo que se echa sin llenar se suma al próximo lleno; lo de antes del primer lleno no cuenta', () => {
  const l = [t('0', 900, 1, { lleno: false }), t('a', 1000, 2), t('b', 1100, 1, { lleno: false }), t('c', 1200, 1)];
  const r = tramos(l);
  assert.equal(r.length, 1);
  assert.deepEqual([r[0].km, r[0].gal, r[0].rinde], [200, 2, 100]);
});

test('dos llenos con los mismos km no dividen por cero ni inventan un tramo', () => {
  const r = tramos([t('a', 1000, 2), t('b', 1000, 0.1), t('c', 1100, 1)]);
  assert.deepEqual(r.map((x) => [x.id, x.rinde]), [['c', 100]]);
});

test('el promedio pesa los km (no es el promedio de promedios) y el mes no mezcla otros meses', () => {
  const v = { tanqueos: [t('a', 0, 1, { fecha: '2026-11-30', pago: 9000 }), t('b', 100, 1, { pago: 16000 }), t('c', 400, 2, { pago: 32000 })] };
  const r = resumenTanqueos(v, null, HOY);
  cerca(r.promedio, 400 / 3);
  assert.deepEqual([r.mes.veces, r.mes.gal, r.mes.pago], [2, 3, 48000]);
  assert.deepEqual(r.lista.map((x) => x.id), ['c', 'b', 'a']);
  assert.equal(r.lista[2].rinde, null);
});

test('si el gasto se corrige o se borra en Finanzas, manda Finanzas', () => {
  const x = t('a', 1, 1, { pago: 30000, mov: 'm1' });
  assert.equal(pagoDe(x, { movimientos: [{ id: 'm1', monto: 28000 }] }), 28000);
  assert.equal(pagoDe(x, { movimientos: [] }), 0);
  assert.equal(pagoDe(t('b', 1, 1, { pago: 5000 }), null), 5000);
});

test('el pago del tramo suma los parciales, y si falta alguno no se inventa', () => {
  const l = [t('a', 0, 1), t('b', 50, 1, { lleno: false, pago: 10000 }), t('c', 100, 1, { pago: 10000 })];
  assert.equal(tramos(l)[0].pago, 20000);
  l[1].pago = 0;
  assert.equal(tramos(l)[0].pago, null);
});

test('qué decir antes de guardar', () => {
  const v = { tanqueos: [t('a', 22690, 2)] }, x = (km, gal, lleno = true) => ({ km, gal, lleno, pago: 0 });
  assert.equal(previaTanqueo(v, x(null, 2)).tipo, 'sin-km');
  assert.equal(previaTanqueo(v, x(22921, NaN)).tipo, 'galones-mal');
  assert.equal(previaTanqueo(v, x(22921, null)).tipo, 'solo-km');
  assert.equal(previaTanqueo(v, x(22921, 1, false)).tipo, 'sin-llenar');
  assert.equal(previaTanqueo(v, x(22000, 2)).tipo, 'revisa-km');
  assert.equal(previaTanqueo({}, x(22921, 2)).tipo, 'primero');
  cerca(previaTanqueo(v, x(22921, 2.1)).tramo.rinde, 110);
  assert.equal(v.tanqueos.length, 1); // mirar no guarda
});

test('un rendimiento que no cuadra: contra el promedio, o contra lo posible si es el primero', () => {
  assert.equal(noCuadra(11, 110), true);
  assert.equal(noCuadra(100, 110), false);
  assert.equal(noCuadra(110, null), false);
  assert.equal(noCuadra(11, null), true); // «21» galones por «2,1»
  assert.equal(noCuadra(35, null), false); // un carro
  assert.equal(noCuadra(1100, null), true);
});

test('la categoría es Gasolina; si no existe, Transporte y luego Otros', () => {
  const fin = (...ids) => ({ categorias: { gasto: ids.map((id) => ({ id })) } });
  assert.equal(categoriaGasolina(fin('gasolina', 'transporte')), 'gasolina');
  assert.equal(categoriaGasolina(fin('transporte')), 'transporte');
  assert.equal(categoriaGasolina(null), 'otros');
});

test('reconoce el mismo pago anotado hoy a mano, no el de otro tanqueo ni el de otro día', () => {
  const m = (id, extra = {}) => ({ id, tipo: 'gasto', categoria: 'gasolina', monto: 30000, fecha: HOY, ...extra });
  const fin = (...ms) => ({ categorias: { gasto: [{ id: 'gasolina' }] }, movimientos: ms });
  assert.equal(gastoRepetido(fin(m('a')), [], 30000, HOY).id, 'a');
  assert.equal(gastoRepetido(fin(m('a')), [{ tanqueos: [t('x', 1, 1, { mov: 'a' })] }], 30000, HOY), null);
  assert.equal(gastoRepetido(fin(m('a', { fecha: '2026-12-25' }), m('b', { monto: 1000 })), [], 30000, HOY), null);
});

// ✍️ Recordatorio propio: la categoría y cada cuánto salen de lo que escribes
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adivinarRecordatorio, GRUPOS, grupoDe } from '../src/recordatorios.js';

const g = (t) => adivinarRecordatorio(t).grupo;

test('categoría por palabras clave', () => {
  assert.equal(g('Pagar el agua'), 'pagos');
  assert.equal(g('Renovar el SOAT'), 'papeles');
  assert.equal(g('Cita con el dentista'), 'salud');
  assert.equal(g('Lavar la moto'), 'moto');
  assert.equal(g('Purgar al perro'), 'mascota');
  assert.equal(g('Lavar las sábanas'), 'hogar');
  assert.equal(g('Regar las plantas'), 'casa');
  assert.equal(g('Cambiar contraseñas'), 'digital');
  assert.equal(g('Llamar a mamá'), 'personal');
  assert.equal(g('Partido de fútbol'), 'deporte');
  assert.equal(g('Tomar agua'), 'salud');
  assert.equal(g('Recibo de la luz'), 'pagos');
  assert.equal(g('Cita con Laura'), 'personal');
});

test('sin pista queda por asignar', () => {
  const a = adivinarRecordatorio('Xyz qwerty');
  assert.equal(a.grupo, 'otros');
  assert.equal(a.porAsignar, true);
  assert.equal(GRUPOS.otros, '❓ Por asignar');
  assert.equal(a.cadaDias, 30);
  assert.equal(a.frecuenciaDicha, false);
  assert.equal(grupoDe({ nombre: 'Xyz' }), 'otros');
  assert.equal(adivinarRecordatorio('   '), null);
});

test('cada cuánto y el nombre sin la frecuencia', () => {
  const a = adivinarRecordatorio('pagar el agua cada mes');
  assert.equal(a.nombre, 'Pagar el agua'); assert.equal(a.cadaMeses, 1); assert.equal(a.cadaDias, 0); assert.equal(a.frecuenciaDicha, true);
  assert.equal(adivinarRecordatorio('Regar matas cada 3 días').cadaDias, 3);
  assert.equal(adivinarRecordatorio('Cortarme el pelo cada dos semanas').cadaDias, 14);
  assert.equal(adivinarRecordatorio('Revisar extintor cada año').cadaMeses, 12);
  const d = adivinarRecordatorio('Tomar vitamina todos los días');
  assert.equal(d.diario, true); assert.equal(d.cadaDias, 1); assert.equal(d.grupo, 'salud'); assert.equal(d.nombre, 'Tomar vitamina');
  assert.equal(adivinarRecordatorio('Pago quincenal del arriendo').cadaDias, 15);
});

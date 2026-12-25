import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerMonto, leerEntero, leerDecimal } from '../src/numeros.js';
import { precioDe } from '../src/compras.js';

test('leerMonto: los centavos no multiplican por 100', () => {
  const casos = { '119.900,00': 119900, '$ 1.250.000,50': 1250001, '1,250,000.00': 1250000, '15,5': 16, '25.000': 25000, '1,500': 1500, '1.500': 1500, '25k': 25000, '1,5M': 1500000, '25000': 25000, '': 0, abc: 0, '-500': 0, 0: 0 };
  for (const [t, n] of Object.entries(casos)) assert.equal(leerMonto(t), n, t);
});
test('leerEntero: el punto o la coma de miles no parte pasos ni kilómetros', () => {
  const casos = { '8.000': 8000, '8,000': 8000, '12.345': 12345, '1.234.567': 1234567, '12 345': 12345, 8000: 8000, '90': 90, '7,6': 8, '0': 0 };
  for (const [t, n] of Object.entries(casos)) assert.equal(leerEntero(t), n, t);
  for (const t of ['', '  ', 'abc', null, undefined, '1.2.3']) assert.equal(leerEntero(t), null, String(t));
});
test('leerDecimal: coma o punto, y solo dentro del rango', () => {
  assert.equal(leerDecimal('80,5'), 80.5);
  assert.equal(leerDecimal('80.5'), 80.5);
  assert.equal(leerDecimal('805', 20, 300), null);
  assert.equal(leerDecimal('8', 20, 300), null);
  for (const t of ['', 'abc', '-3']) assert.equal(leerDecimal(t, 0), null, t);
});
test('precio de Compras con centavos', () => {
  const casos = { '119.900,00': 119900, '1.500.000,50': 1500001, '12.500': 12500, '12,5k': 12500, '8,5': 9 };
  for (const [t, n] of Object.entries(casos)) assert.equal(precioDe(t), n, t);
  assert.equal(precioDe('-500'), null);
});

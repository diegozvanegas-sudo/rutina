import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FINANZAS } from '../src/datos_finanzas.js';
import { leerGastoRapido, categoriaRapida, metodoRapido, gastoRapido, recordatorioRapido } from '../src/anotar-rapido.js';
import { estadoRecordatorio, tocaYa, frecuenciaDe } from '../src/recordatorios.js';

const HOY = '2026-12-19';

test('💸 separa el monto del texto en cualquier orden y formato', () => {
  assert.deepEqual(leerGastoRapido('15.000 almuerzo'), { monto: 15000, nota: 'Almuerzo' });
  assert.deepEqual(leerGastoRapido('almuerzo 15mil'), { monto: 15000, nota: 'Almuerzo' });
  assert.deepEqual(leerGastoRapido('$25k gasolina'), { monto: 25000, nota: 'Gasolina' });
  assert.deepEqual(leerGastoRapido('1,5M arriendo'), { monto: 1500000, nota: 'Arriendo' });
  assert.deepEqual(leerGastoRapido('8000'), { monto: 8000, nota: '' });
  assert.equal(leerGastoRapido('almuerzo').monto, 0);
});

test('💸 categoría: lo de antes manda, luego palabras del día a día, comercios y si no Otros', () => {
  const fin = FINANZAS();
  assert.equal(categoriaRapida('Almuerzo', fin).categoria, 'comida');
  assert.equal(categoriaRapida('tanqueo', fin).categoria, 'gasolina');
  assert.equal(categoriaRapida('D1', fin).categoria, 'mercado');
  assert.equal(categoriaRapida('cosa rara', fin).categoria, 'otros');
  assert.equal(categoriaRapida('', fin).categoria, 'otros');
  fin.movimientos.push({ tipo: 'gasto', monto: 9000, categoria: 'regalos', nota: 'Donde Juan', fecha: '2026-12-01' });
  assert.equal(categoriaRapida('donde juan', fin).categoria, 'regalos');
});

test('💸 cuenta: la que más usas en gastos (sin tarjetas de crédito); si no, efectivo', () => {
  const fin = FINANZAS();
  assert.equal(metodoRapido(fin, HOY), 'efectivo');
  for (const metodo of ['nequi', 'nequi', 'credito', 'credito', 'credito']) fin.movimientos.push({ tipo: 'gasto', monto: 1, categoria: 'otros', metodo, fecha: '2026-12-10' });
  fin.deudas.push({ id: 'd1', nombre: 'Visa', metodo: 'credito', saldo: 0 });
  assert.equal(metodoRapido(fin, HOY), 'nequi');
});

test('💸 sin monto no hay gasto; con monto, listo para guardar hoy', () => {
  const fin = FINANZAS();
  assert.equal(gastoRapido('almuerzo', fin, HOY), null);
  assert.deepEqual(gastoRapido('12.000 tinto y empanada', fin, HOY), { tipo: 'gasto', monto: 12000, categoria: 'comida', metodo: 'efectivo', nota: 'Tinto y empanada', fecha: HOY });
});

test('✅ tarea sin fecha: pendiente sin aviso arriba; hecha queda terminada', () => {
  const x = recordatorioRapido('comprar pilas', {}, HOY);
  assert.equal(x.unaVez, true);
  assert.equal(x.icono, '✅');
  assert.equal(frecuenciaDe(x), 'una-vez');
  const s = estadoRecordatorio(x, null, HOY);
  assert.equal(s.estado, 'pendiente');
  assert.equal(s.tarea, true);
  assert.equal(tocaYa(x, s), false);
  x.hechos.push({ fecha: HOY });
  assert.equal(estadoRecordatorio(x, null, HOY).terminado, true);
});

test('🔔 de una vez con fecha: programado, pronto el día antes, toca ese día y vencido después', () => {
  const x = recordatorioRapido('Llamar al banco', { fecha: '2026-12-22', hora: '09:00' }, HOY);
  assert.equal(x.hora, '09:00');
  assert.equal(estadoRecordatorio(x, null, HOY).estado, 'programado');
  assert.equal(estadoRecordatorio(x, null, '2026-12-21').estado, 'pronto');
  const s = estadoRecordatorio(x, null, '2026-12-22');
  assert.equal(tocaYa(x, s), true);
  assert.equal(estadoRecordatorio(x, null, '2026-12-23').estado, 'vencido');
});

test('🔁 si el texto dice cada cuánto, se repite desde ese día', () => {
  const x = recordatorioRapido('Pagar el agua cada mes', {}, HOY);
  assert.equal(x.unaVez, undefined);
  assert.equal(x.cadaMeses, 1);
  assert.equal(x.empieza, HOY);
  assert.equal(recordatorioRapido('   ', {}, HOY), null);
});

test('gasto rápido: cantidades, fechas y letras pegadas no son el monto', () => {
  const casos = { '2 empanadas 5000': 5000, 'cena 24/12 80.000': 80000, 'almuerzo para 2 30.000': 30000, 'vitamina D3 45.000': 45000, '3 cervezas $12000': 12000, '2 cafés 9mil': 9000, '15.000 almuerzo': 15000, '8000': 8000, '25k gasolina': 25000, '1,5M arriendo': 1500000 };
  for (const [t, n] of Object.entries(casos)) assert.equal(leerGastoRapido(t).monto, n, t);
  assert.equal(leerGastoRapido('2 empanadas 5000').nota, '2 empanadas');
  assert.equal(leerGastoRapido('cena 24/12 80.000').nota, 'Cena 24/12');
  assert.equal(leerGastoRapido('almuerzo').monto, 0);
});

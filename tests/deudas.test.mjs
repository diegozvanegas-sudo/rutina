import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FINANZAS } from '../src/datos_finanzas.js';
import { pagoDeuda, agregarMovimiento } from '../src/finanzas.js';
import {
  tipoDeuda, eaAMensual, mensualAEa, eaDe, crearDeuda, movimientosDeuda, esFichaVacia, quitarFichasVacias, proximaFecha, avanceDeuda, deudaPagada, resumenDeudas,
} from '../src/deudas.js';

test('tipo: las de antes se deducen (con método = tarjeta)', () => {
  assert.equal(tipoDeuda({ metodo: 'credito' }), 'tarjeta');
  assert.equal(tipoDeuda({}), 'prestamo');
  assert.equal(tipoDeuda({ tipo: 'persona' }), 'persona');
  assert.equal(tipoDeuda({ tipo: 'raro', metodo: 'x' }), 'tarjeta');
});

test('E.A. ↔ mensual', () => {
  assert.equal(eaAMensual(28), 2.078);
  assert.equal(mensualAEa(2), 26.82);
  assert.equal(eaAMensual(0), 0);
  assert.equal(eaDe({ tasa: 2 }), 26.82);
  assert.equal(eaDe({ tasa: 2.078, ea: 28 }), 28);
});

test('crear una tarjeta: cupo, corte, manejo, últimos 4 y E.A.', () => {
  const fin = FINANZAS();
  const { deuda, error } = crearDeuda(fin, { tipo: 'tarjeta', nombre: 'Visa Bancolombia', saldo: 500000, cupo: 3000000, corte: 15, dia: 5, manejo: 25000, ultimos4: '4512 3456 7890 1234', ea: 28, cuota: 150000, metodo: 'credito' }, '2026-12-03');
  assert.equal(error, undefined);
  assert.equal(fin.deudas.length, 1);
  assert.deepEqual({ ...deuda, id: 'x' }, { id: 'x', tipo: 'tarjeta', nombre: 'Visa Bancolombia', saldo: 500000, tasa: 2.078, ea: 28, cuota: 150000, creada: '2026-12-03', dia: 5, cupo: 3000000, corte: 15, manejo: 25000, ultimos4: '1234', metodo: 'credito' });
});

test('crear: errores claros y no agrega nada', () => {
  const fin = FINANZAS();
  assert.equal(crearDeuda(fin, { tipo: 'tarjeta', nombre: '' }).error, 'Escribe el nombre');
  assert.equal(crearDeuda(fin, { tipo: 'persona', nombre: ' ' }).error, 'Escribe a quién le debes');
  assert.equal(crearDeuda(fin, { tipo: 'tarjeta', nombre: 'Visa' }).error, 'Escribe el cupo o lo que debes hoy');
  assert.equal(crearDeuda(fin, { tipo: 'prestamo', nombre: 'Moto', saldo: 0 }).error, 'Escribe cuánto debes');
  crearDeuda(fin, { tipo: 'tarjeta', nombre: 'Visa', cupo: 1000000, metodo: 'credito' });
  assert.equal(crearDeuda(fin, { tipo: 'tarjeta', nombre: 'Master', cupo: 1000000, metodo: 'credito' }).error, 'Ese método de pago ya es de otra tarjeta');
  assert.equal(fin.deudas.length, 1);
});

test('crear un préstamo y una deuda con una persona', () => {
  const fin = FINANZAS();
  const p = crearDeuda(fin, { tipo: 'prestamo', nombre: 'Libre inversión', saldo: 8000000, monto: 10000000, cuotas: 36, tasa: 1.8, dia: 40 }).deuda;
  assert.equal(p.monto, 10000000); assert.equal(p.cuotas, 36); assert.equal(p.tasa, 1.8); assert.equal(p.dia, undefined); // día 40 no existe
  const sinMonto = crearDeuda(fin, { tipo: 'prestamo', nombre: 'Moto', saldo: 3000000 }).deuda;
  assert.equal(sinMonto.monto, 3000000);
  const per = crearDeuda(fin, { tipo: 'persona', nombre: 'Mi tío', saldo: 400000, limite: '2027-01-15', nota: 'lo del computador' }).deuda;
  assert.equal(per.limite, '2027-01-15'); assert.equal(per.nota, 'lo del computador'); assert.equal(per.tasa, 0); assert.equal(per.cupo, undefined);
});

test('fichas vacías de antes: se quitan solo las que no tienen nada', () => {
  const fin = FINANZAS();
  fin.deudas = [
    { id: 'a', nombre: 'Tarjeta o crédito', saldo: 0, tasa: 2, cuota: 0, dia: 1 },
    { id: 'b', nombre: 'Tarjeta o crédito', saldo: 0, tasa: 2, cuota: 0, dia: 1 },
    { id: 'c', nombre: 'Tarjeta o crédito', saldo: 100, tasa: 2, cuota: 0, dia: 1 },
    { id: 'd', nombre: 'Visa', saldo: 0, tasa: 2, cuota: 0, dia: 1 },
    { id: 'e', nombre: 'Tarjeta o crédito', saldo: 0, tasa: 2, cuota: 0, dia: 1 },
  ];
  fin.movimientos = [{ id: 'm', fecha: '2026-11-01', tipo: 'gasto', monto: 10, deuda: 'e' }];
  assert.equal(esFichaVacia(fin, fin.deudas[0]), true);
  assert.equal(quitarFichasVacias(fin), 2);
  assert.deepEqual(fin.deudas.map((d) => d.id), ['c', 'd', 'e']);
  assert.equal(quitarFichasVacias(fin), 0);
});

test('próxima fecha de corte o pago', () => {
  assert.deepEqual(proximaFecha(15, '2026-12-03'), { fecha: '2026-12-15', faltan: 12 });
  assert.deepEqual(proximaFecha(3, '2026-12-03'), { fecha: '2026-12-03', faltan: 0 });
  assert.deepEqual(proximaFecha(1, '2026-12-03'), { fecha: '2027-01-01', faltan: 29 });
  assert.deepEqual(proximaFecha(31, '2027-02-10'), { fecha: '2027-02-28', faltan: 18 });
});

test('movimientos de una deuda y avance del préstamo', () => {
  const fin = FINANZAS();
  fin.metodos.push({ id: 'visa', nombre: 'Visa' });
  const t = crearDeuda(fin, { tipo: 'tarjeta', nombre: 'Visa', cupo: 2000000, metodo: 'visa' }).deuda;
  const p = crearDeuda(fin, { tipo: 'prestamo', nombre: 'Moto', saldo: 1000000, monto: 2000000, cuotas: 10, tasa: 0, cuota: 100000 }).deuda;
  agregarMovimiento(fin, { tipo: 'gasto', monto: 50000, categoria: 'mercado', metodo: 'visa' }, '2026-12-01');
  pagoDeuda(fin, t, 20000, '2026-12-02');
  pagoDeuda(fin, p, 100000, '2026-12-02');
  assert.equal(t.saldo, 30000);
  assert.deepEqual(movimientosDeuda(fin, t.id).map((m) => m.fecha), ['2026-12-02', '2026-12-01']);
  assert.deepEqual(avanceDeuda(fin, p), { parte: 0.55, pagado: 1100000, cuota: 1 });
  assert.equal(deudaPagada(t), false);
  assert.equal(deudaPagada({ tipo: 'persona', saldo: 0 }), true);
});

test('resumen: total, cuotas, intereses, cupo libre y próximo pago', () => {
  const fin = FINANZAS();
  crearDeuda(fin, { tipo: 'tarjeta', nombre: 'Visa', saldo: 1000000, cupo: 3000000, tasa: 2, cuota: 200000, manejo: 20000, dia: 20 });
  crearDeuda(fin, { tipo: 'prestamo', nombre: 'Moto', saldo: 2000000, tasa: 1, cuota: 300000, dia: 10 });
  crearDeuda(fin, { tipo: 'persona', nombre: 'Mi tío', saldo: 400000 });
  const r = resumenDeudas(fin, '2026-12-03');
  assert.equal(r.total, 3400000);
  assert.deepEqual(r.porTipo, { tarjeta: 1000000, prestamo: 2000000, persona: 400000 });
  assert.equal(r.cuotas, 500000);
  assert.equal(r.intereses, 40000);
  assert.equal(r.manejo, 20000);
  assert.equal(r.libre, 2000000);
  assert.equal(r.proximo.nombre, 'Moto');
  assert.equal(r.atrasadas, 0);
  assert.equal(resumenDeudas(fin, '2026-12-25').atrasadas, 2);
});

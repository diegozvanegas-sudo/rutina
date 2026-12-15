import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FINANZAS } from '../src/datos_finanzas.js';
import { cupoDeHoy, gastadoHoy } from '../src/gasto-hoy.js';
import { loQueViene } from '../src/flujo.js';

const HOY = '2026-11-22';
// 1.000.000 en débito el 20, salario el 30 y celular (60.000) el 25: 940.000 libres en 8 días
function ejemplo() {
  const fin = FINANZAS();
  fin.metodos.find((m) => m.id === 'debito').ajuste = { monto: 1000000, fecha: '2026-11-20', ts: 0 };
  fin.metodos.push({ id: 'visa', nombre: 'Visa', icono: '💳' });
  fin.fijos = [
    { id: 'sal', tipo: 'ingreso', nombre: 'Salario', monto: 3000000, categoria: 'salario', metodo: 'debito', dia: 30 },
    { id: 'cel', nombre: 'Celular', monto: 60000, categoria: 'servicios', metodo: 'debito', dia: 25 },
  ];
  fin.deudas = [{ id: 'tc', nombre: 'Visa', saldo: 2000000, tasa: 2, cuota: 400000, dia: 5, metodo: 'visa' }];
  // La cuota de noviembre ya se pagó
  fin.movimientos = [{ id: 'n2', fecha: '2026-11-05', tipo: 'pago-tarjeta', monto: 400000, interes: 40000, metodo: 'debito', categoria: 'deudas', fijo: 'deuda:tc', deuda: 'tc' }];
  return fin;
}
const gasto = (id, monto, extra = {}) => ({ id, fecha: HOY, tipo: 'gasto', monto, metodo: 'debito', categoria: 'comida', ...extra });

test('sin gastar hoy: lo libre hasta el salario entre los días que faltan', () => {
  const c = cupoDeHoy(ejemplo(), HOY);
  assert.equal(c.cupo, 117500);
  assert.equal(c.gastado, 0);
  assert.equal(c.quedan, 117500);
  assert.equal(c.dias, 8);
  assert.equal(c.pago.nombre, 'Salario');
  assert.equal(c.estado, 'bien');
});

test('lo gastado hoy no baja el cupo del día (no cuenta dos veces)', () => {
  const fin = ejemplo();
  fin.movimientos.push(gasto('g1', 50000));
  // El saldo sí bajó: lo libre ahora es 890.000
  assert.equal(loQueViene(fin, HOY).libres, 890000);
  const c = cupoDeHoy(fin, HOY);
  assert.equal(c.cupo, 117500);
  assert.equal(c.gastado, 50000);
  assert.equal(c.quedan, 67500);
  fin.movimientos.push(gasto('g2', 50000));
  assert.equal(cupoDeHoy(fin, HOY).estado, 'cerca');
  fin.movimientos.push(gasto('g3', 30000));
  const p = cupoDeHoy(fin, HOY);
  assert.equal(p.estado, 'pasado');
  assert.equal(p.quedan, -12500);
});

test('con tarjeta, pagos fijos o de otro día no cuenta como gasto de hoy', () => {
  const fin = ejemplo();
  fin.movimientos.push(gasto('t', 80000, { metodo: 'visa' }), gasto('f', 60000, { fijo: 'cel' }), { ...gasto('ayer', 20000), fecha: '2026-11-21' });
  assert.equal(gastadoHoy(fin, HOY), 0);
});

test('sin saldo en las cuentas no se inventa el cupo', () => {
  const fin = ejemplo();
  delete fin.metodos.find((m) => m.id === 'debito').ajuste;
  assert.deepEqual(cupoDeHoy(fin, HOY), { sinSaldo: true });
  assert.equal(cupoDeHoy(null), null);
});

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
  assert.deepEqual({ ...deuda, id: 'x' }, { id: 'x', tipo: 'tarjeta', nombre: 'Visa Bancolombia', saldo: 500000, tasa: 2.078, ea: 28, cuota: 150000, creada: '2026-12-03', monto: 500000, dia: 5, cupo: 3000000, corte: 15, manejo: 25000, ultimos4: '1234', metodo: 'credito' });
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
  assert.deepEqual(avanceDeuda(fin, p), { inicial: 2000000, pagado: 1100000, intereses: 0, parte: 0.55, cuota: 1 });
  // Tarjeta: empezó en 0, compró 50.000 y abonó 20.000
  assert.deepEqual(avanceDeuda(fin, t), { inicial: 0, pagado: 20000, intereses: 0, parte: null, cuota: null });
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

test('deuda inicial de las de antes (sin monto): saldo de hoy + lo abonado', () => {
  const fin = FINANZAS();
  fin.deudas = [{ id: 'x', tipo: 'persona', nombre: 'Mister', saldo: 26000000, tasa: 0, cuota: 1000000, dia: 30 }];
  pagoDeuda(fin, fin.deudas[0], 1000000, '2026-12-03');
  const d = fin.deudas[0];
  assert.equal(d.saldo, 25000000);
  assert.deepEqual(avanceDeuda(fin, d), { inicial: 26000000, pagado: 1000000, intereses: 0, parte: 1 / 26, cuota: null });
  d.monto = 30000000; // se corrige a mano en Editar
  assert.equal(avanceDeuda(fin, d).pagado, 5000000);
  const nueva = crearDeuda(fin, { tipo: 'persona', nombre: 'Ana', saldo: 300000, monto: 500000 }).deuda;
  assert.equal(nueva.monto, 500000);
  assert.equal(crearDeuda(fin, { tipo: 'persona', nombre: 'Leo', saldo: 300000 }).deuda.monto, 300000);
});

test('ajustar con el extracto: la diferencia queda como movimiento y se puede deshacer', async () => {
  const { ajustarConExtracto } = await import('../src/deudas.js');
  const { resumenMes, quitarMovimiento, saldoCuenta } = await import('../src/finanzas.js');
  const fin = FINANZAS();
  const d = crearDeuda(fin, { tipo: 'tarjeta', nombre: 'Visa', saldo: 1000000, cupo: 3000000 }).deuda;
  const m = ajustarConExtracto(fin, d, 1085000, '2026-12-03');
  assert.equal(d.saldo, 1085000);
  assert.equal(m.interes, 85000);
  assert.equal(resumenMes(fin, '2026-12', '2026-12-03').gastos, 85000); // intereses que no anotaste: son gasto
  assert.deepEqual(avanceDeuda(fin, d), { inicial: 1000000, pagado: 0, intereses: 85000, parte: 0, cuota: null });
  assert.equal(ajustarConExtracto(fin, d, 1085000), null);
  const baja = ajustarConExtracto(fin, d, 900000, '2026-12-03'); // un pago que no anotaste
  assert.equal(d.saldo, 900000);
  assert.equal(baja.interes, 0);
  assert.equal(resumenMes(fin, '2026-12', '2026-12-03').gastos, 85000);
  assert.equal(avanceDeuda(fin, d).pagado, 185000);
  assert.equal(fin.metodos.every((x) => saldoCuenta(fin, { ...x, ajuste: { monto: 0, fecha: '2026-01-01', ts: 0 } }) === 0), true); // no toca tus cuentas
  quitarMovimiento(fin, baja.id); quitarMovimiento(fin, m.id);
  assert.equal(d.saldo, 1000000);
});

test('cuotas frente al ingreso y nivel del cupo', async () => {
  const { cargaDeudas, nivelCupo } = await import('../src/deudas.js');
  const fin = FINANZAS();
  crearDeuda(fin, { tipo: 'prestamo', nombre: 'Moto', saldo: 5000000, cuota: 900000 });
  assert.equal(cargaDeudas(fin, '2026-12-03').parte, null);
  fin.fijos.push({ id: 'sal', tipo: 'ingreso', nombre: 'Sueldo', monto: 2000000, dia: 30 });
  assert.deepEqual(cargaDeudas(fin, '2026-12-03'), { ingreso: 2000000, cuotas: 900000, parte: 0.45, nivel: 'alto' });
  fin.fijos[0].monto = 2700000;
  assert.equal(cargaDeudas(fin, '2026-12-03').nivel, 'medio');
  assert.deepEqual([nivelCupo(0.2), nivelCupo(0.5), nivelCupo(0.82)], ['bien', 'medio', 'alto']);
});

test('plan para salir: avalancha paga menos interés, bola de nieve termina antes la pequeña', async () => {
  const { planSalida } = await import('../src/deudas.js');
  const deudas = [
    { id: 'a', nombre: 'Tarjeta', saldo: 3000000, tasa: 2.5, cuota: 150000 },
    { id: 'b', nombre: 'Tío', saldo: 500000, tasa: 0, cuota: 50000 },
    { id: 'c', nombre: 'Libre', saldo: 4000000, tasa: 1.5, cuota: 200000 },
  ];
  const av = planSalida(deudas, 800000, 'avalancha'), bo = planSalida(deudas, 800000, 'bola');
  assert.equal(av.minimo, 400000);
  assert.equal(av.alcanza, true);
  assert.equal(av.orden[0].id, 'a');
  assert.equal(bo.orden[0].id, 'b');
  assert.ok(av.intereses < bo.intereses);
  assert.ok(av.meses <= 12 && bo.meses <= 12);
  assert.deepEqual(deudas.map((d) => d.saldo), [3000000, 500000, 4000000]); // no cambia las deudas
  assert.equal(planSalida(deudas, 100000).alcanza, false);
  assert.equal(planSalida([{ id: 'x', nombre: 'X', saldo: 1000000, tasa: 5, cuota: 10000 }], 10000).meses, Infinity);
  assert.equal(planSalida([], 1000).meses, 0);
});

test('compras a cuotas con la tarjeta', async () => {
  const { comprasACuotas } = await import('../src/deudas.js');
  const fin = FINANZAS();
  fin.metodos.push({ id: 'visa', nombre: 'Visa' });
  const t = crearDeuda(fin, { tipo: 'tarjeta', nombre: 'Visa', cupo: 5000000, metodo: 'visa' }).deuda;
  agregarMovimiento(fin, { tipo: 'gasto', monto: 1200000, categoria: 'tecnologia', metodo: 'visa', nota: 'Celular', cuotasTarjeta: 12 }, '2026-10-15');
  agregarMovimiento(fin, { tipo: 'gasto', monto: 300000, categoria: 'ropa', metodo: 'visa', cuotasTarjeta: 3 }, '2026-08-10');
  agregarMovimiento(fin, { tipo: 'gasto', monto: 80000, categoria: 'mercado', metodo: 'visa' }, '2026-12-01');
  const r = comprasACuotas(fin, t, '2026-12-03');
  assert.equal(t.saldo, 1580000);
  assert.equal(r.lista.length, 1); // la de 3 cuotas de agosto ya terminó
  assert.deepEqual({ cuota: r.lista[0].cuota, van: r.lista[0].van, termina: r.lista[0].termina }, { cuota: 100000, van: 3, termina: '2027-09-15' });
  assert.equal(r.alMes, 100000);
  assert.equal(r.unaCuota, 80000);
});

test('¿alcanzas a pagar cuando quedaste?', async () => {
  const { cumplePlazo, cuotaFija } = await import('../src/deudas.js');
  assert.equal(cumplePlazo({ saldo: 100 }), null);
  assert.deepEqual(cumplePlazo({ saldo: 1200000, cuota: 400000, tasa: 0, limite: '2027-06-30' }, '2026-12-03'), { ok: true, termina: '2027-03-03' });
  const mister = cumplePlazo({ saldo: 25000000, cuota: 1000000, tasa: 0, limite: '2027-06-03' }, '2026-12-03');
  assert.equal(mister.ok, false); assert.equal(mister.termina, '2029-01-03'); assert.equal(mister.meses, 6); assert.equal(mister.necesitas, 4166667);
  const hoy = cumplePlazo({ saldo: 25000000, cuota: 1000000, tasa: 0, limite: '2026-12-03' }, '2026-12-03');
  assert.equal(hoy.ok, false); assert.equal(hoy.vencido, false); assert.equal(hoy.necesitas, 25000000);
  assert.equal(cumplePlazo({ saldo: 100, cuota: 10, limite: '2026-11-01' }, '2026-12-03').vencido, true);
  assert.equal(cuotaFija(1000000, 2, 12), 94560);
});

test('corte de la tarjeta en recordatorios, 3 días antes', async () => {
  const { recordatoriosAutomaticos } = await import('../src/finanzas.js');
  const fin = FINANZAS();
  crearDeuda(fin, { tipo: 'tarjeta', nombre: 'Visa', saldo: 500000, cupo: 1000000, corte: 15 });
  crearDeuda(fin, { tipo: 'prestamo', nombre: 'Moto', saldo: 500000, corte: 15 }); // un préstamo no tiene corte
  assert.deepEqual(recordatoriosAutomaticos(fin, '2026-12-12').map((a) => [a.tipo, a.nombre, a.faltan]), [['corte', 'Corte de Visa', 3]]);
  assert.equal(recordatoriosAutomaticos(fin, '2026-12-11').length, 0);
  assert.equal(recordatoriosAutomaticos(fin, '2026-12-16').length, 0);
});

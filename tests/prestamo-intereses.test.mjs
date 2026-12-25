// 🤝 Me deben: los intereses que no se pagan se van sumando (simple o compuesto). Las cuentas están hechas a mano
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FINANZAS } from '../src/datos_finanzas.js';
import { cuentaPrestamo, totalPrestamo, cobroPrestamo, prestarMas, patrimonio, quitarMovimiento, interesPorCobrar, proximoInteres, recordatoriosAutomaticos } from '../src/finanzas.js';
import { loQueViene } from '../src/flujo.js';

const crear = (x = {}) => { const fin = FINANZAS(), p = { id: 'b', nombre: 'Persona', monto: 750000, tasa: 2, dia: 10, acumula: 'simple', desde: '2026-09-10', ...x }; fin.prestamos.push(p); return { fin, p }; };
const T = (fin, p, hoy) => cuentaPrestamo(fin, p, hoy).total;

test('simple y compuesto: suman cada mes cumplido', () => {
  const { fin, p } = crear();
  assert.deepEqual(['2026-09-10', '2026-10-09', '2026-10-10', '2026-12-10'].map((h) => T(fin, p, h)), [750000, 750000, 765000, 795000]);
  p.acumula = 'compuesto';
  assert.equal(T(fin, p, '2026-12-10'), 795906);
  assert.equal(p.monto, 750000); // calcular no cambia nada guardado
  assert.equal(proximoInteres(p, '2026-12-10'), '2027-01-10');
});
test('sin prender, sin % o sin fecha queda como siempre', () => {
  for (const x of [{ acumula: '' }, { acumula: undefined }, { tasa: 0 }, { desde: '' }, { acumula: 'otro' }]) { const { fin, p } = crear(x); assert.equal(T(fin, p, '2027-12-10'), 750000); }
  const { fin, p } = crear({ desde: '2027-05-01' });
  assert.deepEqual([T(fin, p, '2026-12-10'), cuentaPrestamo(fin, p, '2026-12-10').renglones], [750000, []]);
});
test('un pago cubre primero los intereses atrasados y luego lo prestado; borrarlo lo deshace', () => {
  const { fin, p } = crear();
  const m = cobroPrestamo(fin, p, 100000, '2026-12-10');
  assert.deepEqual([m.interes, m.abono, p.monto, T(fin, p, '2026-12-10')], [45000, 55000, 695000, 695000]);
  assert.equal(T(fin, p, '2027-01-10'), 708900); // 2 % de 695.000
  quitarMovimiento(fin, m.id);
  assert.deepEqual([p.monto, T(fin, p, '2026-12-10')], [750000, 795000]);
  // Menos que los intereses: lo prestado no baja
  const c = cobroPrestamo(fin, p, 20000, '2026-12-10');
  assert.deepEqual([c.interes, c.abono, T(fin, p, '2026-12-10')], [20000, 0, 775000]);
});
test('paga todo: queda en cero y no suma más', () => {
  for (const acumula of ['simple', 'compuesto']) {
    const { fin, p } = crear({ acumula }), total = totalPrestamo(fin, p, '2026-12-08');
    cobroPrestamo(fin, p, total, '2026-12-08');
    assert.deepEqual([p.monto, T(fin, p, '2026-12-08'), T(fin, p, '2027-06-10')], [0, 0, 0]);
  }
});
test('lo que se presta o se abona a mitad de mes cuenta solo por sus días', () => {
  const { fin, p } = crear({ monto: 300000, desde: '2026-11-01' }); // noviembre: 30 días
  prestarMas(fin, p, 300000, '2026-11-16'); // 15 días de 30
  assert.equal(T(fin, p, '2026-12-01'), 609000); // 2 % de (300.000 + la mitad de 300.000)
  // Prestar más el mismo día en que se cumple el mes no entra en el mes que pasó
  const b = crear({ monto: 300000, desde: '2026-11-01' });
  prestarMas(b.fin, b.p, 300000, '2026-12-01');
  assert.equal(T(b.fin, b.p, '2026-12-01'), 606000);
});
test('el que paga el interés unos días antes no baja lo prestado', () => {
  const { fin, p } = crear();
  assert.equal(interesPorCobrar(fin, p, '2026-10-02'), 0);
  assert.equal(interesPorCobrar(fin, p, '2026-10-05'), 15000);
  const m = cobroPrestamo(fin, p, 15000, '2026-10-05');
  assert.deepEqual([m.interes, m.abono, p.monto], [15000, 0, 750000]);
  assert.deepEqual(['2026-10-05', '2026-10-10'].map((h) => T(fin, p, h)), [735000, 750000]);
});
test('el 31 no se corre y el año bisiesto cuadra', () => {
  const { fin, p } = crear({ desde: '2027-12-31', dia: 31 });
  assert.deepEqual(cuentaPrestamo(fin, p, '2028-03-31').renglones.map((x) => x.fecha), ['2028-01-31', '2028-02-29', '2028-03-31']);
});
test('la cuenta mes a mes, el patrimonio, el recordatorio y lo que viene dicen lo mismo', () => {
  const { fin, p } = crear();
  assert.equal(patrimonio(fin, '2026-12-10').porCobrar, 795000);
  assert.deepEqual(recordatoriosAutomaticos(fin, '2026-12-08').filter((r) => r.tipo === 'cobro').map((r) => [r.monto, r.fecha]), [[45000, '2026-12-10']]);
  // El día en que se presta no hay nada que cobrar
  assert.equal(recordatoriosAutomaticos(fin, '2026-09-10').length, 0);
  assert.deepEqual(loQueViene(fin, '2026-09-10', 32).eventos.filter((x) => x.tipo === 'cobro').map((x) => x.dia), ['2026-10-10']);
  cobroPrestamo(fin, p, 45000, '2026-12-10');
  const r = cuentaPrestamo(fin, p, '2026-12-10').renglones;
  assert.deepEqual(r.map((x) => [x.tipo, x.total]), [['interes', 765000], ['interes', 780000], ['interes', 795000], ['cobro', 750000]]);
});

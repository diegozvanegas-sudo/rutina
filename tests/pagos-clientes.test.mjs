import { test } from 'node:test';
import assert from 'node:assert/strict';
import { anotarPago, quitarPago, pagoRepetido, textoRecordarPago, proximoCobro, estadoCobro } from '../src/clientes.js';
import { fechaDicha } from '../src/anotar-rapido.js';
import { agregarUnaPorUna } from '../src/imagenes.js';

const fin = () => ({ movimientos: [], deudas: [], metodos: [{ id: 'transferencia' }], categorias: { gasto: [], ingreso: [{ id: 'freelance', nombre: 'Freelance' }, { id: 'otro-ingreso', nombre: 'Otro' }] } });
const cliente = () => ({ id: 'c1', nombre: 'Ana', cobro: { precio: 150000, cada: 'mes', inicio: '2026-12-10', pagos: [] } });

test('F20 · un doble toque no registra dos pagos', () => {
  assert.equal(pagoRepetido(null, 'c1', 1000), false);
  assert.equal(pagoRepetido({ id: 'c1', ts: 1000 }, 'c1', 1150), true);
  assert.equal(pagoRepetido({ id: 'c1', ts: 1000 }, 'c2', 1150), false);
  assert.equal(pagoRepetido({ id: 'c1', ts: 1000 }, 'c1', 4000), false);
});
test('N2 · el pago y su ingreso se quitan juntos, y solo ese', () => {
  const f = fin(), c = cliente();
  const uno = anotarPago(c, f, { conIngreso: true }, '2026-12-24'), dos = anotarPago(c, f, { conIngreso: true }, '2026-12-24');
  assert.deepEqual([c.cobro.pagos.length, f.movimientos.length, f.movimientos[0].categoria, f.movimientos[0].monto], [2, 2, 'freelance', 150000]);
  assert.equal(quitarPago(c, f, uno), true);
  assert.deepEqual([c.cobro.pagos, f.movimientos.map((m) => m.id)], [[dos], [dos.mov]]);
  assert.equal(quitarPago(c, f, uno), false);
  // Sin ingreso, o un pago de antes que no dice cuál era: no se toca Finanzas
  const sin = anotarPago(c, f, { conIngreso: false }, '2026-12-25');
  assert.equal('mov' in sin, false);
  quitarPago(c, f, sin);
  assert.equal(f.movimientos.length, 1);
});
test('F21 · el día de cobro es fijo aunque pague antes o tarde', () => {
  const p = (...f) => f.map((fecha) => ({ fecha, monto: 1 }));
  const casos = [
    ['2026-12-10', 'mes', [], '2026-12-10'],
    ['2026-12-10', 'mes', ['2026-12-10'], '2027-01-10'],
    ['2026-12-10', 'mes', ['2026-12-20'], '2027-01-10'], // 10 días tarde
    ['2026-12-10', 'mes', ['2026-12-05'], '2027-01-10'], // antes
    ['2026-01-31', 'mes', ['2026-01-31'], '2026-02-28'],
    ['2026-01-31', 'mes', ['2026-01-31', '2026-02-25'], '2026-03-31'], // el 31 vuelve
    ['2026-12-10', 'mes', ['2026-12-10', '2026-12-10'], '2027-02-10'], // dos meses juntos
    ['2026-11-10', 'mes', ['2026-12-24', '2026-12-24'], '2027-01-10'], // pagó los dos atrasados
    ['2026-01-10', 'mes', ['2026-12-24'], '2027-01-10'], // meses sin anotar no quedan como deuda
    ['2026-12-10', 'mes', ['2026-08-01', '2026-10-15'], '2026-12-10'], // cambió la fecha del primer cobro
    ['2026-12-01', 'quincena', ['2026-12-04'], '2026-12-16'],
    ['2026-12-01', 'semana', ['2026-12-01', '2026-12-09'], '2026-12-15'],
  ];
  for (const [ini, cada, pagos, espera] of casos) assert.equal(proximoCobro(ini, cada, p(...pagos)), espera, ini + ' ' + cada + ' ' + pagos);
  const c = cliente(); delete c.cobro.inicio; c.cobro.pagos = p('2026-12-20');
  assert.equal(estadoCobro(c, '2026-12-24').proximo, '2027-01-20'); // sin primer cobro, como siempre
});
test('N1 · el mensaje para recordar el pago', () => {
  const c = cliente();
  assert.match(textoRecordarPago(c, '2026-12-08'), /^Hola, Ana.*150\.000.*10 dic/s);
  assert.match(textoRecordarPago(c, '2026-12-24'), /era el 10 dic/);
  assert.match(textoRecordarPago(c, '2026-12-10'), /es hoy/);
  assert.equal(textoRecordarPago({ ...c, cobro: { ...c.cobro, precio: 0 } }, '2026-12-24'), '');
});

test('M2 · entiende el día escrito y lo quita del nombre', () => {
  const H = '2026-12-24'; // jueves
  const casos = {
    'llamar al banco el viernes': ['2026-12-25', 'llamar al banco'], 'Reunión el próximo lunes': ['2026-12-28', 'Reunión'], 'pagar mañana': ['2026-12-25', 'pagar'],
    'cita médica 30 de enero': ['2027-01-30', 'cita médica'], 'llamar a Juan pasado mañana': ['2026-12-26', 'llamar a Juan'], 'comprar regalo para el 31 de diciembre': ['2026-12-31', 'comprar regalo'],
    'pagar hoy': [H, 'pagar'], 'vencimiento 5 de marzo de 2028': ['2028-03-05', 'vencimiento'], 'el sábado lavar la moto': ['2026-12-26', 'lavar la moto'], 'entregar el jueves': ['2026-12-31', 'entregar'],
  };
  for (const [t, [fecha, texto]] of Object.entries(casos)) assert.deepEqual(fechaDicha(t, H), { fecha, texto }, t);
  for (const t of ['llamar al banco', 'sacar la basura los viernes', 'cada mañana leer', 'correr por la mañana', 'llamar a Domingo', 'fiesta 31 de febrero', 'pagar cada mes el viernes', '', 'hoy', 'todos los lunes gym'])
    assert.equal(fechaDicha(t, H), null, t);
});

test('F22 · una imagen dañada no corta las demás', async () => {
  const r = await agregarUnaPorUna([{ name: 'a' }, { name: 'mala' }, { name: 'c' }], async (a) => { if (a.name === 'mala') throw new Error('x'); return a.name; });
  assert.deepEqual(r, { nuevas: ['a', 'c'], fallaron: ['mala'] });
});

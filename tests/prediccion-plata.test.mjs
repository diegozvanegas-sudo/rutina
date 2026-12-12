import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FINANZAS } from '../src/datos_finanzas.js';
import { perfilGasto, gastoEsperado, probarPlata, textoPruebaPlata, hastaCuando } from '../src/prediccion-plata.js';
import { loQueViene } from '../src/flujo.js';
import { sumarDias, diaSemana } from '../src/fechas.js';

const HOY = '2026-11-15';
// Gastos de cada día entre dos fechas con `cuanto(fecha)`
function conGastos(desde, hasta, cuanto) {
  const fin = FINANZAS();
  fin.movimientos = [];
  for (let f = desde; f <= hasta; f = sumarDias(f, 1)) {
    const monto = cuanto(f);
    if (monto) fin.movimientos.push({ id: f, fecha: f, tipo: 'gasto', monto, metodo: 'efectivo', categoria: 'comida' });
  }
  return fin;
}
const finde = (f) => (diaSemana(f) >= 6 ? 100000 : 10000);

test('aprende que el fin de semana se gasta más', () => {
  const p = perfilGasto(conGastos('2026-05-01', '2026-11-14', finde), HOY);
  assert.deepEqual(p.meses, ['2026-10', '2026-09', '2026-08']);
  assert.ok(p.semana[5] > 2 * p.semana[0], 'sábado ' + p.semana[5] + ' contra lunes ' + p.semana[0]);
  assert.ok(gastoEsperado(p, '2026-11-21') > 3 * gastoEsperado(p, '2026-11-17'));
});

test('el perfil se usa solo si le gana al promedio con tus meses pasados', () => {
  const conPatron = probarPlata(conGastos('2026-05-01', '2026-11-14', finde), HOY);
  assert.equal(conPatron.veredicto, 'gana');
  assert.ok(conPatron.n >= 3);
  assert.match(textoPruebaPlata(conPatron), /se usa el día a día/);
  // Siempre lo mismo: no hay nada que aprender, se queda el promedio de siempre
  const plano = probarPlata(conGastos('2026-05-01', '2026-11-14', () => 30000), HOY);
  assert.equal(plano.veredicto, 'pierde');
  // Sin meses pasados no se prueba
  assert.equal(probarPlata(conGastos('2026-11-01', '2026-11-14', () => 30000), HOY).n, 0);
});

test('diciembre: sin el del año pasado no inventa; con él, sabe que se gasta más', () => {
  const sin = perfilGasto(conGastos('2026-08-01', '2026-11-30', () => 30000), '2026-12-01');
  assert.equal(Math.round(gastoEsperado(sin, '2026-12-10')), 30000);
  const con = perfilGasto(conGastos('2025-09-01', '2026-11-30', (f) => (f.slice(5, 7) === '12' ? 60000 : 30000)), '2026-12-01');
  assert.ok(gastoEsperado(con, '2026-12-10') > 50000);
});

test('hasta cuándo alcanza y el escenario prudente de Lo que viene', () => {
  assert.deepEqual(hastaCuando(100, [], '2026-11-15', 30, () => 30), { fecha: '2026-11-19', saldo: -20 });
  assert.equal(hastaCuando(100, [{ fecha: '2026-11-16', cuenta: true, signo: 1, monto: 1000 }], '2026-11-15', 5, () => 30), null);
  // Un mes caro (octubre) entre meses normales: el prudente se acaba antes
  const fin = conGastos('2026-05-01', '2026-11-14', (f) => (f.slice(5, 7) === '10' ? 60000 : 30000));
  fin.metodos.find((m) => m.id === 'efectivo').ajuste = { monto: 1000000, fecha: HOY, ts: 0 };
  fin.fijos = []; fin.deudas = []; fin.prestamos = [];
  const r = loQueViene(fin, HOY);
  assert.equal(r.mesMalo, 60000);
  assert.ok(r.seAcabaPrudente && r.seAcaba && r.seAcabaPrudente.fecha < r.seAcaba.fecha);
});

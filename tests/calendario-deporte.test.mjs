import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calendarioDeporte, cargaDia, TOPE } from '../src/calendario-deporte.js';
import { mapaSemana, zonaDe, ZONAS } from '../src/mapa-musculos.js';
import { sumarDias } from '../src/fechas.js';

const HOY = '2026-12-03'; // jueves

test('carga del día: series más fútbol (1 serie cada 15 min)', () => {
  assert.deepEqual(cargaDia({ entreno: { n: 12 }, partido: { minutos: 90 } }), { series: 12, futbol: 90, carga: 18 });
  assert.equal(cargaDia().carga, 0);
});

test('calendario: semanas de lunes a domingo, lo futuro vacío y el texto de cada día', () => {
  const est = { dias: { [HOY]: { entreno: { n: TOPE * 2 } }, [sumarDias(HOY, -1)]: { partido: { minutos: 60 }, peso: 72 } }, semanas: {}, config: {} };
  const c = calendarioDeporte(est, HOY, 4);
  assert.equal(c.semanas.length, 4);
  const ultima = c.semanas[3];
  assert.equal(ultima[3].v, 1);
  assert.match(ultima[3].tip, /Jue .*🏋️ 48 series/);
  assert.equal(ultima[4], null, 'el viernes todavía no llega');
  assert.match(ultima[2].tip, /⚽ 60 min · ⚖️ 72 kg/);
  assert.ok(ultima[2].v >= 0.15);
  assert.equal(ultima[0].v, 0);
  assert.match(ultima[0].tip, /descanso/);
  assert.deepEqual(c.resumen, { gym: 1, futbol: 1, activos: 2 });
});

test('mapa muscular: nombres de la rutina a zonas y el peor estado manda', () => {
  assert.equal(zonaDe('Deltoide posterior'), 'posterior');
  assert.equal(zonaDe('Hombro'), 'hombro');
  assert.equal(zonaDe('Cuádriceps'), 'cuadriceps');
  assert.equal(zonaDe('Glúteo'), 'gluteo');
  assert.equal(zonaDe('Algo raro'), null);
  const m = mapaSemana([
    { musculo: 'Espalda', hechas: 12, plan: 14, min: 10, max: 20, estado: 'listo' },
    { musculo: 'Trapecio', hechas: 2, plan: 4, min: 4, max: 8, estado: 'corto', consejo: 'Suma 2' },
    { musculo: 'Cuello', hechas: 2, plan: 2, min: 2, max: 4, estado: 'listo' },
  ]);
  assert.equal(m.zonas.espalda.estado, 'corto');
  assert.equal(m.zonas.espalda.hechas, 14);
  assert.deepEqual(m.zonas.espalda.musculos, ['Espalda', 'Trapecio']);
  assert.equal(m.otros[0].musculo, 'Cuello');
  for (const z of Object.values(ZONAS)) assert.ok(z.formas.every((f) => f[0] === 'frente' || f[0] === 'espalda'));
});

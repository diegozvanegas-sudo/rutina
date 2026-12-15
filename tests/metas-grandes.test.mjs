import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nuevaMeta, activas, avance, tiempo, ritmo, ponerPaso, marcarPaso, pasoDe, constancia, pasosDeHoy, semanaDePaso, MAX_METAS, numeroEscrito } from '../src/metas-grandes.js';

const HOY = '2026-12-15'; // martes; su lunes es el 14
const est = () => ({ metasGrandes: [] });

test('crear: pide texto, máximo 3 activas y fecha futura', () => {
  const s = est();
  assert.equal(nuevaMeta({ texto: ' ' }, HOY, s).error, 'Escribe la meta');
  assert.match(nuevaMeta({ texto: 'x', limite: '2026-12-01' }, HOY, s).error, /después de hoy/);
  for (let i = 0; i < MAX_METAS; i++) assert.ok(nuevaMeta({ texto: 'Meta ' + i }, HOY, s).meta);
  assert.match(nuevaMeta({ texto: 'otra' }, HOY, s).error, /Ya tienes 3/);
  s.metasGrandes[0].lograda = HOY;
  assert.equal(activas(s).length, 2);
  assert.ok(nuevaMeta({ texto: 'otra' }, HOY, s).meta);
});

test('avance sirve para subir y para bajar; sin números es null', () => {
  assert.equal(avance({ inicio: 0, actual: 2500000, objetivo: 10000000 }), 0.25);
  assert.equal(avance({ inicio: 90, actual: 85, objetivo: 80 }), 0.5);
  assert.equal(avance({ inicio: 90, actual: 95, objetivo: 80 }), 0);
  assert.equal(avance({ inicio: null, actual: null, objetivo: 10 }), null);
  const { meta } = nuevaMeta({ texto: 'Ahorrar', inicio: '0', objetivo: '1000' }, HOY, est());
  assert.equal(meta.actual, 0);
  assert.equal(avance(meta), 0);
});

test('ritmo: compara el avance con el tiempo que pasó', () => {
  const m = { creada: '2026-10-01', limite: '2027-01-29', inicio: 0, actual: 20, objetivo: 100 }; // 120 días
  assert.equal(tiempo(m, '2026-11-30'), 0.5);
  assert.equal(ritmo(m, '2026-11-30'), 'atrasada');
  m.actual = 45;
  assert.equal(ritmo(m, '2026-11-30'), 'a tiempo');
  m.actual = 100;
  assert.equal(ritmo(m, '2026-11-30'), 'lograda');
  m.actual = 50;
  assert.equal(ritmo(m, '2027-02-01'), 'vencida');
  assert.equal(ritmo({ creada: HOY, limite: '', inicio: 0, actual: 1, objetivo: 2 }, HOY), null);
});

test('paso de la semana: poner, marcar y constancia', () => {
  const m = { creada: '2026-11-20', pasos: {} }, lunes = semanaDePaso(HOY);
  assert.equal(lunes, '2026-12-14');
  ponerPaso(m, '2026-11-30', 'Abrir la cuenta de ahorro'); marcarPaso(m, '2026-11-30');
  ponerPaso(m, '2026-12-07', 'Pasar 200 mil');
  ponerPaso(m, lunes, 'Vender la bici');
  assert.deepEqual(pasoDe(m, lunes), { texto: 'Vender la bici' });
  // Semanas desde el 16-nov (la de creación): 16, 23 sin paso, 30 hecha, 7 sin hacer; la actual sin hacer no cuenta
  assert.deepEqual(constancia(m, HOY), { hechas: 1, total: 4 });
  marcarPaso(m, lunes);
  assert.deepEqual(constancia(m, HOY), { hechas: 2, total: 5 });
  ponerPaso(m, lunes, '');
  assert.equal(pasoDe(m, lunes), null);
});

test('Hoy: el paso de esta semana; el domingo también el de la próxima', () => {
  const s = est();
  nuevaMeta({ texto: 'Ahorrar' }, HOY, s);
  const [x] = pasosDeHoy(HOY, s);
  assert.equal(x.lunes, '2026-12-14');
  assert.equal(x.proxima, null);
  const [d] = pasosDeHoy('2026-12-20', s);
  assert.equal(d.lunes, '2026-12-14');
  assert.equal(d.proxima, '2026-12-21');
});

test('números escritos: miles con punto y decimales con coma o punto', () => {
  assert.equal(numeroEscrito('1.500.000'), 1500000);
  assert.equal(numeroEscrito('$ 2.000'), 2000);
  assert.equal(numeroEscrito('82,5'), 82.5);
  assert.equal(numeroEscrito('82.5'), 82.5);
  assert.equal(numeroEscrito('1.234,5'), 1234.5);
  assert.equal(numeroEscrito(''), '');
  assert.equal(numeroEscrito('abc'), '');
});

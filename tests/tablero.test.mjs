import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tablero } from '../src/tablero.js';
import { sumarDias, semanaDe } from '../src/fechas.js';

const HOY = '2026-12-03', SEM = semanaDe(HOY);
const rutina = () => [{ id: 'd1', nombre: 'Pierna', ejercicios: [{ id: 'a', nombre: 'Sentadilla', musculo: 'Cuádriceps', filas: [{ id: 'a-1', tipo: 'Series', series: 3, min: 6, max: 10 }] }] }];
const vacio = () => ({ rutina: rutina(), semanas: {}, dias: {}, config: {}, dieta: { config: {} } });
const por = (t) => Object.fromEntries(t.map((x) => [x.id, x]));

test('cuenta vacía: 6 cifras, todas sin dato salvo lo que no depende de anotar', () => {
  const t = tablero(vacio(), HOY);
  assert.deepEqual(t.map((x) => x.id), ['objetivo', 'cuerpo', 'entreno', 'nutricion', 'actividad', 'recuperacion']);
  for (const x of t) { assert.equal(x.estado, 'sin-dato', x.id); assert.ok(x.titulo && x.ir, x.id); }
  for (const x of t.filter((x) => x.serie)) assert.equal(x.serie.length, 8);
});

test('con datos: peso por semana, series, proteína baja y sueño corto', () => {
  const est = vacio();
  est.config.deportista = { objetivo: 'grasa' };
  est.dieta.config.meta = 70;
  for (let i = 0; i < 56; i++) { const d = (est.dias[sumarDias(HOY, -i)] = {}); d.peso = 80 - (56 - i) * 0.02; d.sueno = { acoste: '00:30', levante: '06:00' }; d.metas = { pasos: 6000 }; }
  for (let k = 0; k < 4; k++) est.semanas[SEM - k] = { 'a-1': { peso: '100', unidad: 'kg', reps: '8 8 8' } };
  est.dias[sumarDias(HOY, -1)].partido = { minutos: 90, rpe: 7 };
  const t = por(tablero(est, HOY, { fase: { fase: 'corte', ritmo: -0.3, gkg: 1.3, tope: 1 } }));
  assert.equal(t.objetivo.valor, 'Bajar grasa');
  assert.ok(t.objetivo.anillo > 0 && t.objetivo.anillo < 1);
  assert.equal(t.cuerpo.serie.filter((x) => x != null).length, 8);
  assert.ok(t.cuerpo.serie[0] > t.cuerpo.serie[7], 'el peso baja');
  assert.equal(t.cuerpo.estado, 'bien');
  assert.equal(t.entreno.valor, '3/3');
  assert.equal(t.entreno.serie[7], 3);
  assert.equal(t.nutricion.estado, 'mal');
  assert.equal(t.actividad.estado, 'ojo');
  assert.match(t.actividad.nota, /1 partido/);
  assert.equal(t.recuperacion.valor, '5,5 h');
  assert.equal(t.recuperacion.estado, 'mal');
});

test('bajar más de 1 % por semana es ojo', () => {
  const est = vacio();
  for (let i = 0; i < 10; i++) est.dias[sumarDias(HOY, -i)] = { peso: 80 };
  const t = por(tablero(est, HOY, { fase: { fase: 'corte', ritmo: -1.2, gkg: 2, tope: 1 } }));
  assert.equal(t.cuerpo.estado, 'ojo');
  assert.equal(t.nutricion.estado, 'bien');
});

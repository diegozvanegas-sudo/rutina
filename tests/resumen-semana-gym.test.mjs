import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comparar, proxima, resumenSemanaGym, textoResumen } from '../src/resumen-semana-gym.js';

const fila = (id, extra = {}) => ({ id, tipo: 'Series', esquema: '3×8-12', series: 3, min: 8, max: 12, unidad: 'kg', ...extra });
const rutina = [
  { id: 'a', nombre: 'Empuje', ejercicios: [
    { id: 'e1', nombre: 'Press inclinado mancuerna', musculo: 'Pecho', filas: [fila('f1')] },
    { id: 'e2', nombre: 'Elevaciones laterales', musculo: 'Hombro', filas: [fila('f2')] },
    { id: 'e3', nombre: 'Dominadas', musculo: 'Espalda', filas: [fila('f3', { min: 6, max: 10 })] },
    { id: 'c', nombre: 'Movilidad', calentamiento: true, filas: [fila('fc')] },
  ] },
];
const r = (peso, reps) => ({ peso: String(peso), reps, unidad: 'kg' });

test('comparar: peso primero, con el mismo peso las reps en total', () => {
  assert.equal(comparar({ peso: 42, total: 24 }, { peso: 40, total: 36 }), 'sube');
  assert.equal(comparar({ peso: 40, total: 36 }, { peso: 40, total: 34 }), 'reps');
  assert.equal(comparar({ peso: 40, total: 34 }, { peso: 40, total: 34 }), 'igual');
  assert.equal(comparar({ peso: 40, total: 30 }, { peso: 40, total: 34 }), 'menos');
  assert.equal(comparar({ peso: 36, total: 36 }, { peso: 40, total: 34 }), 'baja');
  assert.equal(comparar({ peso: 40 }, null), 'nuevo');
});

test('próxima: sube un salto solo con todas las series en el tope', () => {
  const f = fila('x');
  assert.equal(proxima({ fila: f, reps: [12, 12, 12], peso: 40, paso: 2 }).tipo, 'sube');
  assert.match(proxima({ fila: f, reps: [12, 12, 12], peso: 40, paso: 2 }).texto, /42 kg \(\+2\)/);
  const m = proxima({ fila: f, reps: [13, 11, 10], peso: 40, paso: 2 });
  assert.equal(m.tipo, 'mantener');
  assert.match(m.texto, /40 kg.*hasta 12 en las 2 series/);
  // Con peso corporal nunca pide más peso
  assert.doesNotMatch(proxima({ fila: f, reps: [12, 12, 12], peso: 70, corporal: true }).texto, /kg/);
});

test('resumen: compara con la semana anterior, se salta la descarga y no cuenta el calentamiento', () => {
  const semanas = {
    1: { f1: r(38, '12 12 11'), f2: r(8, '12 12 12'), f3: r(70, '8 7 6') },
    2: { f1: r(40, '6 6'), f2: r(8, '10 10') }, // descarga
    3: { f1: r(40, '13 11 10'), f2: r(8, '12 12 12'), f3: r(70, '9 8 7'), fc: r(0, '10') },
  };
  const s = resumenSemanaGym({ rutina, semanas, sem: 3, esDescarga: (n) => n === 2 });
  assert.equal(s.filas.length, 3);
  const [press, lat, dom] = s.filas;
  assert.equal(press.cambio, 'sube');
  assert.equal(press.antes.peso, 38); // la descarga (semana 2) no cuenta como "antes"
  assert.equal(press.proxima.tipo, 'mantener');
  assert.equal(lat.cambio, 'igual');
  assert.equal(lat.proxima.tipo, 'sube');
  assert.equal(dom.cambio, 'reps');
  assert.equal(s.mejoran, 2);
  assert.equal(s.series, 3 + 3 + 3 + 1);
  assert.equal(s.kg, Math.round(40 * 34 + 8 * 36 + 70 * 24));
  const t = textoResumen(s);
  assert.match(t, /Semana 3/);
  assert.match(t, /⬆️ Press inclinado mancuerna: 40 kg × 13 11 10 · antes 38 × 12/);
});

test('semana de descarga: no compara y la próxima vuelve al peso de antes', () => {
  const semanas = { 1: { f1: r(40, '12 11 10') }, 2: { f1: r(40, '6 6') } };
  const s = resumenSemanaGym({ rutina, semanas, sem: 2, esDescarga: (n) => n === 2 });
  assert.equal(s.descarga, true);
  assert.equal(s.filas[0].cambio, 'descarga');
  assert.equal(s.filas[0].proxima.tipo, 'descarga');
  assert.equal(resumenSemanaGym({ rutina, semanas: {}, sem: 5 }).filas.length, 0);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRECIOS, TAREAS, tareaDe, costo, huella, usarCuentaIA, leerIA, anotarLlamada, respuestaGuardada, resumenIA } from '../src/ia-uso.js';

// Almacén de mentira (como localStorage)
const almacen = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };
const AHORA = new Date('2026-12-07T15:00:00Z');
const horas = (h) => new Date(AHORA.getTime() + h * 3600e3);

test('costo: tokens × precio por millón; sin precio conocido no se inventa', () => {
  assert.equal(costo('claude-opus-5-5', { input_tokens: 1000, output_tokens: 2000 }), (1000 * 4 + 2000 * 20) / 1e6);
  assert.equal(costo('claude-sonnet-5-5', { input_tokens: 1e6, output_tokens: 0 }), 2);
  assert.equal(costo('modelo-raro', { input_tokens: 10, output_tokens: 10 }), null);
  assert.equal(costo('claude-opus-5-5', null), null);
});

test('cada tarea tiene un modelo con precio; la nota usa uno más barato que la revisión', () => {
  for (const t of Object.values(TAREAS)) assert.ok(PRECIOS[t.modelo], t.nombre);
  assert.ok(PRECIOS[TAREAS.nota.modelo].s < PRECIOS[TAREAS.semana.modelo].s);
  assert.equal(tareaDe('no-existe'), TAREAS.semana);
});

test('huella: igual para el mismo pedido, distinta si cambia el modelo, las instrucciones o el texto', () => {
  const h = huella('m', 'sis', 'texto');
  assert.equal(h, huella('m', 'sis', 'texto'));
  assert.notEqual(h, huella('m2', 'sis', 'texto'));
  assert.notEqual(h, huella('m', 'sis2', 'texto'));
  assert.notEqual(h, huella('m', 'sis', 'texto.'));
});

test('anotar y reusar: misma pregunta en menos de 24 h devuelve lo guardado y lo cuenta como ahorro', () => {
  const al = almacen();
  usarCuentaIA(':ana');
  const usd = anotarLlamada({ tarea: 'semana', modelo: 'claude-opus-5-5', uso: { input_tokens: 1000, output_tokens: 3000 }, ms: 20000, h: 'h1', texto: 'respuesta', ahora: AHORA }, al);
  assert.equal(usd, 0.064);
  assert.equal(respuestaGuardada('semana', 'h1', horas(2), al), 'respuesta');
  assert.equal(respuestaGuardada('semana', 'otra', horas(2), al), null, 'otra pregunta: va a la API');
  assert.equal(respuestaGuardada('gastos', 'h1', horas(2), al), null, 'otra tarea: no se mezcla');
  assert.equal(respuestaGuardada('semana', 'h1', horas(25), al), null, 'pasadas 24 h se pregunta de nuevo');
  const r = resumenIA(leerIA(al).usos, horas(3));
  assert.equal(r.llamadas, 1);
  assert.equal(r.guardadas, 1);
  assert.equal(r.entrada, 1000);
  assert.equal(r.salida, 3000);
  assert.equal(r.usd, 0.064);
  assert.equal(r.ahorro, 0.064);
  assert.equal(r.seg, 20);
  assert.equal(r.tareas[0].nombre, TAREAS.semana.nombre);
});

test('cada cuenta ve solo lo suyo; sin saber quién entra no se guarda nada', () => {
  const al = almacen();
  usarCuentaIA(':ana');
  anotarLlamada({ tarea: 'nota', modelo: 'claude-sonnet-5-5', uso: { input_tokens: 10, output_tokens: 10 }, h: 'h', texto: 'privado', ahora: AHORA }, al);
  usarCuentaIA(':beto');
  assert.equal(leerIA(al).usos.length, 0);
  assert.equal(respuestaGuardada('nota', 'h', AHORA, al), null, 'la respuesta de otra cuenta no se reusa');
  usarCuentaIA(null);
  anotarLlamada({ tarea: 'nota', modelo: 'claude-sonnet-5-5', uso: { input_tokens: 10, output_tokens: 10 }, ahora: AHORA }, al);
  assert.deepEqual([...al.m.keys()], ['rutina.ia:ana']);
});

test('resumen: solo los últimos 30 días, ordenado por lo que más cuesta; guarda como máximo 300 llamadas', () => {
  const al = almacen();
  usarCuentaIA(':c');
  anotarLlamada({ tarea: 'semana', modelo: 'claude-opus-5-5', uso: { input_tokens: 1, output_tokens: 1 }, ahora: horas(-24 * 40) }, al);
  anotarLlamada({ tarea: 'nota', modelo: 'claude-sonnet-5-5', uso: { input_tokens: 100, output_tokens: 100 }, ahora: AHORA }, al);
  anotarLlamada({ tarea: 'asesor', modelo: 'claude-opus-5-5', uso: { input_tokens: 100, output_tokens: 100 }, ahora: AHORA }, al);
  const r = resumenIA(leerIA(al).usos, AHORA);
  assert.equal(r.llamadas, 2);
  assert.deepEqual(r.tareas.map((t) => t.tarea), ['asesor', 'nota']);
  for (let i = 0; i < 310; i++) anotarLlamada({ tarea: 'nota', modelo: 'claude-haiku-5-5', uso: {}, ahora: AHORA }, al);
  assert.equal(leerIA(al).usos.length, 300);
});

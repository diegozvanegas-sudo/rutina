import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modoFoco, pasoEnFoco, moverPaso, siguientePaso, posicion, cuantosPendientes } from '../src/gym-foco.js';

// 4 pasos: press, biserie (curl + extensión), remo, sentadilla
const ej = (id) => ({ id });
const grupos = [[ej('press')], [ej('curl'), ej('ext')], [ej('remo')], [ej('sent')]];
const hechos = (...ids) => (x) => !ids.includes(x.id);

test('modoFoco: solo hoy, en la semana actual y en el día que corre', () => {
  const base = { entreno: { dia: 'd1', inicio: 1 }, diaId: 'd1', sem: 5, actual: 5, verTodo: false, pendientes: 3 };
  assert.equal(modoFoco(base), 'entrenando');
  assert.equal(modoFoco({ ...base, entreno: null }), null, 'sin entreno: el día completo');
  assert.equal(modoFoco({ ...base, diaId: 'd2' }), null, 'otro día');
  assert.equal(modoFoco({ ...base, sem: 4 }), null, 'otra semana');
  assert.equal(modoFoco({ ...base, verTodo: true }), null, 'Ver todo manda');
  assert.equal(modoFoco({ ...base, diaId: 'core', entreno: { dia: 'core', inicio: 1 } }), null, 'el core no entra');
});

test('modoFoco: la cuenta cliente abre un ejercicio sin el reloj', () => {
  const base = { entreno: null, diaId: 'd3', sem: 5, actual: 5, verTodo: false, pendientes: 4, cliente: true };
  assert.equal(modoFoco(base), 'entrenando');
  assert.equal(modoFoco({ ...base, cliente: false }), null, 'sin reloj y sin ser cliente: el día completo');
  assert.equal(modoFoco({ ...base, verTodo: true }), null, 'Ver todo manda');
  assert.equal(modoFoco({ ...base, sem: 4 }), null, 'una semana pasada se ve entera');
  assert.equal(modoFoco({ ...base, diaId: 'core' }), null, 'el core no entra');
  assert.equal(modoFoco({ ...base, pendientes: 0 }), 'listo');
});

test('modoFoco: 🏁 listo cuando no queda nada; terminado a medias vuelve a la lista', () => {
  const base = { entreno: { dia: 'd1', inicio: 1 }, diaId: 'd1', sem: 5, actual: 5, verTodo: false };
  assert.equal(modoFoco({ ...base, pendientes: 0 }), 'listo');
  assert.equal(modoFoco({ ...base, pendientes: 0, entreno: { dia: 'd1', inicio: 1, fin: 2 } }), 'listo');
  assert.equal(modoFoco({ ...base, pendientes: 2, entreno: { dia: 'd1', inicio: 1, fin: 2 } }), null);
});

test('pasoEnFoco: el elegido, si no el actual, si no el primero pendiente', () => {
  const falta = hechos('press');
  assert.equal(pasoEnFoco(grupos, { actualId: 'remo', elegido: null, falta }), 2);
  assert.equal(pasoEnFoco(grupos, { actualId: 'remo', elegido: 'ext', falta }), 1, 'la biserie se encuentra por cualquiera de los dos');
  assert.equal(pasoEnFoco(grupos, { actualId: null, elegido: 'otro', falta }), 1, 'elegido que ya no existe: el primero pendiente');
  assert.equal(pasoEnFoco(grupos, { actualId: null, elegido: null, falta: () => false }), -1);
});

test('moverPaso da la vuelta', () => {
  assert.equal(moverPaso(grupos, 3, 1), 0);
  assert.equal(moverPaso(grupos, 0, -1), 3);
  assert.equal(moverPaso([], 0, 1), -1);
});

test('siguientePaso: el próximo pendiente después de este', () => {
  assert.equal(siguientePaso(grupos, 0, hechos('curl', 'ext')), 2, 'salta la biserie hecha');
  assert.equal(siguientePaso(grupos, 3, hechos()), 0, 'da la vuelta');
  assert.equal(siguientePaso(grupos, 1, hechos('press', 'remo', 'sent')), null, 'no queda otro');
});

test('posicion y pendientes', () => {
  assert.deepEqual(posicion(grupos, 2, hechos('press')), { n: 3, total: 4, listos: 1 });
  assert.equal(cuantosPendientes(grupos, hechos('press', 'curl')), 3, 'la biserie a medias sigue pendiente');
});

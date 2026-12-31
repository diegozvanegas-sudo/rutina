import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { e, empezarDePrueba } from '../src/estado.js';
import { semanaDeMetas, configSemana, ponerMetaSemana, cumplidoEl } from '../src/metas-semana.js';
import { lunesDe, sumarDias } from '../src/fechas.js';

const lunes = lunesDe(40), f = (i) => sumarDias(lunes, i);
const fila = (k, fecha) => semanaDeMetas(fecha).filas.find((x) => x.k === k);
beforeEach(() => { empezarDePrueba(true); e().dias = {}; e().config.metas.pasos = 10000; delete e().config.metasSemana; });

test('sin cambiar nada: 5 entrenos, pasos y calorías todos los días, 2.100 kcal', () => {
  const c = configSemana();
  assert.deepEqual([c.dias.entrenos, c.dias.pasos, c.dias.calorias, c.kcal], [5, 7, 7, 2100]);
  assert.equal(e().config.metasSemana, undefined); // mirar no guarda nada
});

test('cuenta entrenos y pasos de lunes a hoy, no los de otra semana ni los que faltan por llegar', () => {
  for (const i of [-1, 0, 1, 5]) e().dias[f(i)] = { entreno: { dia: 'x', inicio: 1 }, metas: { pasos: 10000 } };
  e().dias[f(2)] = { metas: { pasos: 9999 } };
  assert.equal(fila('entrenos', f(2)).llevas, 2);
  assert.deepEqual(fila('pasos', f(2)).marcas, [true, true, false, null, null, null, null]);
  assert.equal(fila('entrenos', f(6)).llevas, 3);
});

test('estado: va, ya no alcanza y lista; hoy cuenta mientras no se haya cumplido', () => {
  assert.equal(fila('pasos', f(0)).estado, 'va');   // lunes: quedan los 7
  assert.equal(fila('pasos', f(1)).estado, 'no');   // martes sin el lunes: ya no son 7
  assert.equal(fila('entrenos', f(2)).estado, 'va'); // miércoles en cero: quedan 5 justos
  e().dias[f(2)] = { entreno: { inicio: 1 } };
  assert.deepEqual([fila('entrenos', f(2)).faltan, fila('entrenos', f(2)).quedan], [4, 4]);
  for (let i = 0; i < 6; i++) e().dias[f(i)] = { entreno: { inicio: 1 } };
  const x = fila('entrenos', f(6));
  assert.deepEqual([x.llevas, x.estado, x.parte], [6, 'lista', 1]);
});

test('calorías: hasta 10 % arriba o abajo; sin anotar o muy corto no cuenta', () => {
  const con = (n) => { e().dias[f(0)] = { metas: { calorias: n } }; return cumplidoEl(f(0)).calorias; };
  assert.deepEqual([0, 1889, 1890, 2100, 2310, 2311].map(con), [false, false, true, true, true, false]);
});

test('sueño: 7 horas o más', () => {
  e().dias[f(0)] = { sueno: { acoste: '23:00', levante: '06:00' } };
  e().dias[f(1)] = { sueno: { acoste: '23:30', levante: '06:00' } };
  assert.equal(fila('sueno', f(1)).llevas, 1);
});

test('cambiar: 0 la quita, se acota a 0-7 y rechaza lo que no sirve', () => {
  const c = e().config;
  assert.ok(ponerMetaSemana(c, 'agua', 0));
  assert.equal(fila('agua', f(0)), undefined);
  ponerMetaSemana(c, 'pasos', 12); assert.equal(configSemana().dias.pasos, 7);
  assert.equal(ponerMetaSemana(c, 'kcal', 0), false);
  assert.equal(ponerMetaSemana(c, 'entrenos', NaN), false);
  assert.equal(ponerMetaSemana(c, 'otra', 3), false);
  assert.deepEqual([configSemana().kcal, configSemana().dias.entrenos], [2100, 5]);
});

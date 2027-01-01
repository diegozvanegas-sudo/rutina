import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leerApariencia, temaActual, ponerTema, ponerLetra, ponerColor, alternarFoto } from '../src/apariencia.js';

let caja, claro, recargas;
beforeEach(() => {
  caja = {}; claro = false; recargas = 0;
  globalThis.localStorage = { getItem: (k) => caja[k] ?? null, setItem: (k, v) => { caja[k] = String(v); } };
  globalThis.window = { matchMedia: () => ({ matches: claro }) };
  globalThis.location = { reload: () => { recargas++; } };
  globalThis.document = { documentElement: { style: {} } };
});
const guardado = (tema) => { caja.rutina_apariencia = JSON.stringify({ tema, letra: 1.12 }); };

test('sin elegir nada, o con el «oscuro» de antes, abre en Noche y conserva la letra', () => {
  assert.equal(temaActual(), 'noche');
  guardado('oscuro');
  assert.deepEqual([temaActual(), leerApariencia().letra], ['noche', 1.12]);
});
test('Clásico y Claro se respetan; «como el equipo» es claro o noche', () => {
  guardado('clasico'); assert.equal(temaActual(), 'clasico');
  guardado('claro'); assert.equal(temaActual(), 'claro');
  guardado('sistema'); assert.equal(temaActual(), 'noche');
  claro = true; assert.equal(temaActual(), 'claro');
});
test('cambiar recarga solo si cambia lo que se ve, y la letra no cambia el diseño', () => {
  ponerTema('clasico'); assert.equal(recargas, 1);
  ponerLetra(1.25); assert.deepEqual([temaActual(), recargas], ['clasico', 1]);
  ponerTema('noche'); ponerTema('sistema'); assert.equal(recargas, 2);
});
test('index.html pinta el fondo de espera con el mismo color de cada diseño', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), tema = readFileSync(new URL('../src/react/tema.ts', import.meta.url), 'utf8');
  for (const n of ['OSCURO', 'CLARO', 'NOCHE']) assert.ok(html.includes("'" + tema.slice(tema.indexOf('const ' + n)).match(/bg: '(#\w+)'/)[1] + "'"), 'falta el fondo de ' + n);
});
test('color y foto: naranja con foto de inicio; un color raro no entra y lo guardado dañado no rompe', () => {
  const ver = () => { const a = leerApariencia(); return [a.color, a.foto]; };
  assert.deepEqual(ver(), ['naranja', true]);
  ponerColor('fucsia'); assert.deepEqual([...ver(), recargas], ['naranja', true, 0]);
  ponerColor('azul'); alternarFoto(); assert.deepEqual([...ver(), recargas], ['azul', false, 2]);
  ponerColor('azul'); assert.equal(recargas, 2);
  alternarFoto(); ponerLetra(1.12); assert.deepEqual(ver(), ['azul', true]);
  caja.rutina_apariencia = '{"color":7,"foto":null}'; assert.deepEqual(ver(), ['naranja', true]);
});
test('fuera de Noche el color no recarga, pero al volver sigue elegido', () => {
  ponerTema('clasico'); ponerColor('rosa'); assert.equal(recargas, 1);
  ponerTema('noche'); assert.equal(leerApariencia().color, 'rosa');
});

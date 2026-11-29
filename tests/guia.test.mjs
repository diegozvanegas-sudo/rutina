import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SECCIONES } from '../src/orden.js';
import { SECCION, FLUJOS, DIA, ROLES, ATAJOS } from '../src/guia.js';

test('guía: cada sección del menú está explicada (si agregas una sección, explícala en src/guia.js)', () => {
  for (const id of Object.keys(SECCIONES)) {
    const s = SECCION[id];
    assert.ok(s, 'falta en la guía: ' + id);
    assert.ok(s.para && s.puedes.length >= 2, 'incompleta en la guía: ' + id);
  }
  for (const id of Object.keys(SECCION)) assert.ok(SECCIONES[id], 'la guía explica una sección que ya no existe: ' + id);
});

test('guía: diagramas y listas completos, y los enlaces van a secciones que existen', () => {
  for (const f of FLUJOS) { assert.ok(f.titulo && f.pasos.length >= 3, f.titulo); for (const p of f.pasos) assert.equal(p.length, 3); }
  for (const [, , , ir] of DIA) assert.ok(SECCIONES[ir.slice(1)], ir);
  assert.equal(ROLES.length, 4);
  assert.ok(ATAJOS.length >= 4);
});

// docs/FRONTEND.md no cita archivos ni comandos que ya no existen, y las skills de frontend no se copian aquí: son globales
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { comparar } from '../tools/comparar-pantallas.mjs';

const raiz = new URL('../', import.meta.url), leer = (r) => readFileSync(new URL(r, raiz), 'utf8');
const GLOBALES = ['ui-ux-designer', 'design-system-architect', 'responsive-design-expert', 'user-experience-optimizer', 'frontend-architect', 'advanced-data-tables', 'form-experience-engineer',
  'interaction-motion-designer', 'frontend-performance', 'accessibility-auditor', 'api-integration-expert', 'state-management-architect', 'frontend-security-auditor', 'visual-regression-tester', 'frontend-quality-auditor'];

test('las skills globales de frontend no están repetidas en el proyecto', () => {
  assert.deepEqual(GLOBALES.filter((s) => existsSync(new URL('.claude/skills/' + s + '/SKILL.md', raiz))), []);
});

test('los archivos y comandos que cita docs/FRONTEND.md existen', () => {
  const { scripts } = JSON.parse(leer('package.json')), t = leer('docs/FRONTEND.md'), faltan = [];
  const archivos = [...t.matchAll(/((?:src|tests|docs|supabase|tools|\.claude)\/[\w./-]+\.(?:tsx?|m?js|md|sql))/g)].map((m) => m[1]);
  assert.ok(archivos.length > 20, 'la búsqueda de archivos no encontró casi nada');
  for (const r of archivos) if (!existsSync(new URL(r, raiz))) faltan.push(r);
  for (const [, r] of t.matchAll(/`ui\/(\w+\.tsx)`/g)) if (!existsSync(new URL('src/react/ui/' + r, raiz))) faltan.push('ui/' + r);
  for (const [, c] of t.matchAll(/npm run ([\w:]+)/g)) if (!scripts[c]) faltan.push('npm run ' + c);
  assert.deepEqual(faltan, []);
});

const M = { pantallas: 2, chicos: 1, sinNombre: 0, sinEtiqueta: 0, letraChica: 3, tapados: 1, desborde: 0 };
test('comparar: igual contra igual no marca nada', () => {
  assert.deepEqual(comparar({ a: M }, { a: { ...M } }), { empeoro: [], mejoro: [], revisar: [], faltan: [], nuevas: [] });
});
test('comparar: separa lo que empeoró de lo que mejoró', () => {
  const r = comparar({ a: M }, { a: { ...M, chicos: 4, tapados: 0 } });
  assert.deepEqual(r.empeoro, ['a · chicos: 1 → 4']);
  assert.deepEqual(r.mejoro, ['a · tapados: 1 → 0']);
});
test('comparar: el largo avisa desde media pantalla, no antes', () => {
  assert.equal(comparar({ a: M }, { a: { ...M, pantallas: 2.4 } }).empeoro.length, 0);
  assert.equal(comparar({ a: M }, { a: { ...M, pantallas: 2.5 } }).empeoro.length, 1);
  assert.equal(comparar({ a: M }, { a: { ...M, pantallas: 1.5 } }).mejoro.length, 1);
});
test('comparar: pantalla que falta, pantalla nueva y medidas vacías', () => {
  assert.deepEqual(comparar({ a: M }, { b: M }), { empeoro: [], mejoro: [], revisar: [], faltan: ['a'], nuevas: ['b'] });
  assert.deepEqual(comparar({}, {}), { empeoro: [], mejoro: [], revisar: [], faltan: [], nuevas: [] });
  assert.deepEqual(comparar({ a: {} }, { a: { desborde: 5 } }).empeoro, ['a · desborde: 0 → 5']);
});
test('comparar: una pantalla que perdió la mitad de los controles se manda a revisar aunque quede más corta', () => {
  const r = comparar({ a: { ...M, controles: 58, pantallas: 4.3 } }, { a: { ...M, controles: 0, pantallas: 0.2 } });
  assert.deepEqual(r.revisar, ['a · controles: 58 → 0']);
  assert.equal(comparar({ a: { ...M, controles: 10 } }, { a: { ...M, controles: 5 } }).revisar.length, 0);
});

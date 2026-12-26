// Las skills de frontend: completas, sin repetirse y sin citar archivos, comandos o pruebas que ya no existen
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { comparar } from '../.claude/skills/visual-regression-tester/scripts/comparar.mjs';

const raiz = new URL('../', import.meta.url), leer = (r) => readFileSync(new URL(r, raiz), 'utf8');
const SKILLS = ['ui-ux-designer', 'design-system-architect', 'responsive-design-expert', 'user-experience-optimizer', 'frontend-architect', 'advanced-data-tables', 'form-experience-engineer',
  'interaction-motion-designer', 'frontend-performance', 'accessibility-auditor', 'api-integration-expert', 'state-management-architect', 'frontend-security-auditor', 'visual-regression-tester', 'frontend-quality-auditor'];
const SECCIONES = ['Objetivo', 'Rol profesional', 'Cuándo utilizarla', 'Procedimiento de análisis', 'Reglas de implementación', 'Criterios de calidad', 'Herramientas de verificación', 'Restricciones'];
const texto = Object.fromEntries(SKILLS.map((s) => [s, leer('.claude/skills/' + s + '/SKILL.md').replace(/\r\n/g, '\n')]));

for (const s of SKILLS) test('skill ' + s + ': encabezado válido y las 8 partes con contenido', () => {
  const m = texto[s].match(/^---\nname: (.+)\ndescription: (.+)\n---\n/);
  assert.ok(m, 'encabezado mal formado');
  assert.equal(m[1], s);
  assert.ok(m[2].length <= 1024, 'descripción muy larga');
  assert.doesNotMatch(m[2], /: | #/, 'eso rompe el YAML sin comillas');
  assert.match(m[2], /Usar /, 'la descripción no dice cuándo usarla');
  for (const t of SECCIONES) assert.match(texto[s], new RegExp('\n## ' + t + '\n(?!\n)[^#\n]'), 'falta o está vacía: ' + t);
});

test('las descripciones no se repiten', () => {
  assert.equal(new Set(SKILLS.map((s) => texto[s].match(/description: (.+)/)[1])).size, SKILLS.length);
});

test('los archivos, comandos y skills que citan existen', () => {
  const { scripts } = JSON.parse(leer('package.json')), faltan = [];
  for (const [s, t] of [...Object.entries(texto), ['FRONTEND.md', leer('docs/FRONTEND.md')]]) {
    for (const [, r] of t.matchAll(/((?:src|tests|docs|supabase|\.claude)\/[\w./-]+\.(?:tsx?|m?js|md|sql))/g)) if (!existsSync(new URL(r, raiz))) faltan.push(s + ': ' + r);
    for (const [, r] of t.matchAll(/`ui\/(\w+\.tsx)`/g)) if (!existsSync(new URL('src/react/ui/' + r, raiz))) faltan.push(s + ': ui/' + r);
    for (const [, c] of t.matchAll(/npm run ([\w:]+)/g)) if (!scripts[c]) faltan.push(s + ': npm run ' + c);
    for (const [, k] of t.matchAll(/[Ss]kill `([\w-]+)`/g)) if (!existsSync(new URL('.claude/skills/' + k + '/SKILL.md', raiz))) faltan.push(s + ': skill ' + k);
  }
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

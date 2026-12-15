// 🤖 Los prompts que van a la IA no crecen sin que nadie lo note (medido el 2026-12-07 con el ejemplo: semana ≈ 3.400
// caracteres, asesor ≈ 1.900, gastos ≈ 1.400). Si una prueba falla, revisa qué se agregó antes de subir el tope.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e, empezarDePrueba } from '../src/estado.js';
empezarDePrueba(true);
import { promptSemanal } from '../src/prediccion.js';
import { promptAsesor } from '../src/asesor.js';
import { promptGastos } from '../src/prompt-gastos.js';

const HOY = '2026-12-07';
const texto = (x) => (typeof x === 'string' ? x : x.texto);
const repetidas = (s) => { const n = new Map(); for (const l of s.split('\n')) if (l.trim().length > 8) n.set(l, (n.get(l) || 0) + 1); return [...n].filter(([, k]) => k > 1).map(([l]) => l); };

for (const [nombre, armar, tope] of [
  ['semana', () => promptSemanal(HOY, e()), 8000],
  ['asesor', () => promptAsesor(e().finanzas, HOY), 5000],
  ['gastos', () => promptGastos(e().finanzas, HOY.slice(0, 7), HOY), 5000],
]) {
  test('prompt ' + nombre + ': menos de ' + tope + ' caracteres y sin líneas repetidas', () => {
    const s = texto(armar());
    assert.ok(s.length > 200, 'el prompt salió vacío');
    assert.ok(s.length < tope, nombre + ' mide ' + s.length);
    assert.deepEqual(repetidas(s), []);
    assert.doesNotMatch(s, /sk-ant-|@\w+\.\w+/, 'ni claves ni correos en el prompt');
  });
}

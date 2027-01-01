import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

// Un enlace largo en una nota estiraba la fila y se salía de la pantalla (2026-12-19). La base lo parte: no quitarlo
test('el texto sin espacios se parte en toda la app (overflow-wrap: anywhere en body)', () => {
  const css = readFileSync(new URL('../src/react/armazon/estilosArmazon.ts', import.meta.url), 'utf8');
  const body = css.match(/\nbody \{ visibility[^\n]*/);
  assert.ok(body, 'no encuentro la regla de body');
  assert.match(body[0], /overflow-wrap:\s*anywhere/);
});

// 🔤 Escala de la app (TAMANO y ESQUINA en tema.ts): un tamaño que ya tiene nombre no se escribe con el número
test('las pantallas usan los tamaños de letra y las esquinas con nombre del tema', () => {
  const raiz = new URL('../src/react/', import.meta.url), tema = readFileSync(new URL('tema.ts', raiz), 'utf8');
  const valores = (nombre) => [...tema.match(new RegExp('const ' + nombre + ' = \\{([^}]*)\\}'))[1].matchAll(/\w+: '?(\d+)/g)].map((m) => m[1]);
  const letras = valores('TAMANO'), esquinas = valores('ESQUINA');
  assert.ok(letras.length >= 10 && esquinas.length >= 5, 'no pude leer la escala en tema.ts');
  const suelto = new RegExp('fontSize: (' + letras.join('|') + ")(?![\\d.])|borderRadius: '(" + esquinas.join('|') + ")px'", 'g'), malos = [];
  for (const f of readdirSync(raiz, { recursive: true }).map((x) => String(x).replaceAll('\\', '/'))) {
    if (!f.endsWith('.tsx') || f.endsWith('CarpetaVidrio.tsx')) continue;
    for (const m of readFileSync(new URL(f, raiz), 'utf8').matchAll(suelto)) malos.push(f + ': ' + m[0]);
  }
  assert.deepEqual(malos, []);
});

// Un @media sin cerrar se traga todo lo que venga después (2026-12-31: los estilos de 🔥 Noche quedaron solo para imprimir)
test('los bloques de estilosArmazon.ts están cerrados', () => {
  const css = readFileSync(new URL('../src/react/armazon/estilosArmazon.ts', import.meta.url), 'utf8').replaceAll('${', '{');
  for (const [nombre, desde] of [['NOCHE', 'const NOCHE = noche ? `'], ['ARMAZON', 'export const ARMAZON = `']]) {
    const i = css.indexOf(desde) + desde.length, bloque = css.slice(i, css.indexOf('`', i));
    assert.ok(i > desde.length && bloque.length > 100, 'no encuentro ' + nombre);
    assert.equal(bloque.split('{').length, bloque.split('}').length, 'llaves sin cerrar en ' + nombre);
  }
});

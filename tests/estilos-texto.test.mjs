import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Un enlace largo en una nota estiraba la fila y se salía de la pantalla (2026-12-19). La base lo parte: no quitarlo
test('el texto sin espacios se parte en toda la app (overflow-wrap: anywhere en body)', () => {
  const css = readFileSync(new URL('../src/react/armazon/estilosArmazon.ts', import.meta.url), 'utf8');
  const body = css.match(/\nbody \{ visibility[^\n]*/);
  assert.ok(body, 'no encuentro la regla de body');
  assert.match(body[0], /overflow-wrap:\s*anywhere/);
});

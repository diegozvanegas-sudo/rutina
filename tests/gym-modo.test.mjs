import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modoGym, puedeElegirModo } from '../src/gym-modo.js';

test('el admin y diegozvanegas@gmail.com pueden elegir el modo', () => {
  assert.equal(puedeElegirModo('admin', 'otro@x.com'), true);
  assert.equal(puedeElegirModo('estudiante', 'diegozvanegas@gmail.com'), true);
  assert.equal(puedeElegirModo('estudiante', ' DiegoZvanegas@gmail.com '), true);
  assert.equal(puedeElegirModo('estudiante', 'ana@x.com'), false);
  assert.equal(puedeElegirModo(null, ''), false);
});

test('sin guardarlo, ellos siguen en aprender y el resto ve solo qué hacer', () => {
  assert.equal(modoGym({}, 'admin', 'otro@x.com'), 'aprender');
  assert.equal(modoGym({}, 'estudiante', 'diegozvanegas@gmail.com'), 'aprender');
  assert.equal(modoGym({}, 'estudiante', 'ana@x.com'), 'directo');
  assert.equal(modoGym({}, 'familia', 'ana@x.com'), 'directo');
});

test('sin cuenta (pruebas o sin sesión) sigue en aprender', () => {
  assert.equal(modoGym({}, null, null), 'aprender');
  assert.equal(modoGym(null, undefined, ''), 'aprender');
});

test('config.gymModo manda sobre el rol y el correo', () => {
  assert.equal(modoGym({ gymModo: 'directo' }, 'admin', 'diegozvanegas@gmail.com'), 'directo');
  assert.equal(modoGym({ gymModo: 'aprender' }, 'estudiante', 'ana@x.com'), 'aprender');
  assert.equal(modoGym({ gymModo: 'otro' }, 'estudiante', 'ana@x.com'), 'directo');
});

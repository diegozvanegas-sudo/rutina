import { test } from 'node:test';
import assert from 'node:assert/strict';
const mem = {};
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } } });
const { CAMPOS, leerEmergencia, ponerEmergencia, llenos, textoEmergencia } = await import('../src/emergencia.js');

test('emergencia: se guarda en el equipo, campo por campo, y arma el texto para compartir', () => {
  assert.deepEqual(leerEmergencia(), {});
  assert.equal(textoEmergencia({}), '');
  ponerEmergencia('sangre', ' O+ ');
  ponerEmergencia('contacto1', 'Ana (mamá) 300 000 0000');
  ponerEmergencia('inventado', 'x'); // solo los campos conocidos
  const d = leerEmergencia();
  assert.deepEqual(d, { sangre: 'O+', contacto1: 'Ana (mamá) 300 000 0000' });
  assert.equal(llenos(d), 2);
  assert.equal(textoEmergencia(d), '🆘 Mis datos de emergencia\n• Contacto de emergencia 1: Ana (mamá) 300 000 0000\n• Tipo de sangre: O+');
  ponerEmergencia('sangre', '');
  assert.deepEqual(leerEmergencia(), { contacto1: 'Ana (mamá) 300 000 0000' });
  assert.ok(!Object.keys(mem).some((k) => k.startsWith('rutina_v1')), 'no toca los datos de la app');
  assert.equal(new Set(CAMPOS.map((c) => c[0])).size, CAMPOS.length);
});

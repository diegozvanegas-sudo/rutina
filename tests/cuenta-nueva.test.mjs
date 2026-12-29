import test from 'node:test';
import assert from 'node:assert/strict';
import { codigoDeEnlace, codigoRecordado, olvidarCodigo, recordarEnlace, limpiarCodigo, revisarRegistro } from '../src/cuenta-nueva.js';

test('el código sale del enlace de la invitación y de ningún otro', () => {
  assert.equal(codigoDeEnlace('#entrenador/a1b2c3d4e5f6'), 'A1B2C3D4E5F6');
  for (const h of ['', '#entrenador', '#gym/lunes', '#clientes/cl1:app', undefined]) assert.equal(codigoDeEnlace(h), '');
  assert.equal(limpiarCodigo(' a1b2 c3 '), 'A1B2C3');
});

test('el código del enlace se recuerda aunque después se abra otra cosa, hasta que se usa', () => {
  assert.equal(codigoRecordado(), '');
  recordarEnlace('#entrenador/a1b2c3d4e5f6');
  recordarEnlace('#gym/lunes');
  assert.equal(codigoRecordado(), 'A1B2C3D4E5F6');
  olvidarCodigo();
  assert.equal(codigoRecordado(), '');
});

test('dice lo primero que falta, y nada si está bien', () => {
  const bien = { codigo: 'A1B2C3D4E5F6', correo: ' ana@correo.com ', clave: '12345678', repetida: '12345678' };
  assert.equal(revisarRegistro(bien), '');
  assert.match(revisarRegistro({ ...bien, codigo: ' ' }), /código/);
  for (const correo of ['', 'ana', 'ana@correo']) assert.match(revisarRegistro({ ...bien, correo }), /correo/);
  assert.match(revisarRegistro({ ...bien, clave: '1234567', repetida: '1234567' }), /al menos 8/);
  assert.match(revisarRegistro({ ...bien, clave: 'ñ'.repeat(37), repetida: 'ñ'.repeat(37) }), /72/);
  assert.match(revisarRegistro({ ...bien, repetida: '12345679' }), /iguales/);
});

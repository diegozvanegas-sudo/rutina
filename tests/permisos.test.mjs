import { test } from 'node:test';
import assert from 'node:assert/strict';

const guardado = new Map();
globalThis.localStorage = { getItem: (k) => (guardado.has(k) ? guardado.get(k) : null), setItem: (k, v) => guardado.set(k, String(v)), removeItem: (k) => guardado.delete(k) };
const { puedeVer, puedeVerRuta, permisosDe, reglaDe, catalogo, registrarCatalogo, tiposCatalogo, ponerPermisos, permisosGuardados, quitarPermisos,
  esAdmin, ve, ponerVerComo, viendoComo, esSinAcceso, esCuentaCliente, fueraDelRol, puedeAbrir, ponerCorreoSesion, correoSesion } = await import('../src/permisos.js');

test('cuenta sin acceso a Rutina: se reconoce el error de la nube', () => {
  assert.equal(esSinAcceso('Sin acceso a Rutina: esta cuenta no tiene acceso a la app. Pídele al administrador que te la active.'), true);
  assert.equal(esSinAcceso('Protección: esta subida borraría más de la mitad'), false);
  assert.equal(esSinAcceso('Inicia sesión'), false);
  assert.equal(esSinAcceso(null), false);
});

const estudiante = { rol: 'estudiante', reglas: [{ tipo: 'seccion', id: 'finanzas', visible: false }, { tipo: 'seccion', id: 'gym', visible: false },
  { tipo: 'seccion', id: 'gym', visible: true, usuario: true }] };

test('usuario > rol > visible; el admin y sin nube ven todo', () => {
  assert.equal(puedeVer(estudiante, 'seccion', 'finanzas'), false); // regla del rol
  assert.equal(puedeVer(estudiante, 'seccion', 'gym'), true); // la del usuario gana
  assert.equal(puedeVer(estudiante, 'seccion', 'dieta'), true); // sin regla: visible
  assert.equal(puedeVer(null, 'seccion', 'finanzas'), true); // sin nube
  assert.equal(puedeVer({ rol: 'admin', reglas: estudiante.reglas }, 'seccion', 'finanzas'), true);
  // Hoy y Ajustes no se pueden esconder
  assert.equal(puedeVer({ rol: 'x', reglas: [{ tipo: 'seccion', id: 'ajustes', visible: false }] }, 'seccion', 'ajustes'), true);
});

test('esconder lo de afuera esconde lo de adentro', () => {
  const p = { rol: 'familia', reglas: [{ tipo: 'seccion', id: 'estudiar', visible: false }] };
  assert.equal(puedeVerRuta(p, [['seccion', 'estudiar'], ['area', 'mente'], ['curso', 'aprender']]), false);
  assert.equal(puedeVerRuta(estudiante, [['seccion', 'dieta'], ['area', 'mente']]), true);
});

test('catálogo: las secciones del menú, y otros tipos se suman después', () => {
  assert.equal(catalogo('seccion').gym, '🏋️ Gym');
  assert.deepEqual(tiposCatalogo(), ['seccion']);
  registrarCatalogo('area', () => ({ mente: '🧠 Aprender y pensar' }));
  assert.deepEqual(tiposCatalogo(), ['seccion', 'area']);
});

test('"Ver como" un rol o un usuario, y las reglas de la tabla del admin', () => {
  const datos = { usuarios: [{ id: 'u1', rol: 'familia' }], reglas: [
    { tipo: 'seccion', id: 'finanzas', rol: 'familia', usuario: null, visible: false },
    { tipo: 'seccion', id: 'finanzas', rol: null, usuario: 'u1', visible: true },
    { tipo: 'seccion', id: 'gym', rol: 'estudiante', usuario: null, visible: false }] };
  assert.equal(puedeVer(permisosDe(datos, { rol: 'familia' }), 'seccion', 'finanzas'), false);
  assert.equal(puedeVer(permisosDe(datos, { usuario: 'u1' }), 'seccion', 'finanzas'), true);
  assert.equal(puedeVer(permisosDe(datos, { usuario: 'u1' }), 'seccion', 'gym'), true); // la de estudiante no le aplica
  assert.equal(reglaDe(datos, 'seccion', 'finanzas', { rol: 'familia' }), false);
  assert.equal(reglaDe(datos, 'seccion', 'finanzas', { usuario: 'u1' }), true);
  assert.equal(reglaDe(datos, 'seccion', 'dieta', { rol: 'familia' }), null);
});

test('se guardan en el celular por usuario, y la vista previa no cambia los propios', () => {
  ponerPermisos('A', { rol: 'admin', reglas: [] });
  quitarPermisos();
  assert.equal(esAdmin(), false);
  permisosGuardados('A');
  assert.equal(esAdmin(), true);
  ponerVerComo('Familia', { rol: 'familia', reglas: [{ tipo: 'seccion', id: 'gym', visible: false }] });
  assert.equal(viendoComo(), 'Familia');
  assert.equal(ve('seccion', 'gym'), false);
  assert.equal(esAdmin(), true);
  ponerVerComo(null);
  assert.equal(ve('seccion', 'gym'), true);
  permisosGuardados('B'); // nada guardado para B: sin restricciones
  assert.equal(ve('seccion', 'finanzas'), true);
});

test('la cuenta cliente solo abre lo del gym (dieta, suplementos, progreso y sesiones), a su entrenador y Ajustes', () => {
  ponerPermisos('C', { rol: 'cliente', reglas: [] });
  assert.equal(esCuentaCliente(), true);
  assert.equal(ve('seccion', 'gym'), true);
  assert.equal(ve('seccion', 'entrenador'), true);
  assert.equal(ve('seccion', 'ajustes'), true);
  assert.equal(ve('seccion', 'hoy'), false);
  assert.equal(ve('seccion', 'finanzas'), false);
  assert.equal(ve('seccion', 'vida'), false);
  for (const id of ['dieta', 'suplementos', 'progreso', 'sesiones']) assert.equal(ve('seccion', id), true, id);
  for (const id of ['recordatorios', 'estudiar', 'editar', 'clientes', 'panel']) assert.equal(ve('seccion', id), false, id);
  assert.equal(ve('curso', 'aprender'), false);
  // Los enlaces: con pestaña, sin almohadilla o vacíos
  assert.equal(puedeAbrir('#dieta/peso'), true);
  assert.equal(puedeAbrir('#finanzas/mes'), false);
  assert.equal(puedeAbrir('#hoy'), false);
  assert.equal(puedeAbrir(''), false);
  // Una excepción «Ver» no le abre lo que no es del gym; una de «No ver» sí le esconde lo suyo
  ponerPermisos('C', { rol: 'cliente', reglas: [{ tipo: 'seccion', id: 'finanzas', visible: true, usuario: true }, { tipo: 'seccion', id: 'sesiones', visible: false, usuario: true }] });
  assert.equal(ve('seccion', 'finanzas'), false);
  assert.equal(ve('seccion', 'sesiones'), false);
  // «Ver como» cliente le muestra al admin lo mismo que ve el cliente, y al salir vuelve todo
  ponerPermisos('A', { rol: 'admin', reglas: [] });
  ponerVerComo('Cliente', { rol: 'cliente', reglas: [] });
  assert.equal(esCuentaCliente(), true);
  assert.equal(esAdmin(), true);
  assert.equal(ve('seccion', 'finanzas'), false);
  assert.equal(ve('seccion', 'progreso'), true);
  ponerVerComo(null);
  assert.equal(esCuentaCliente(), false);
  assert.equal(ve('seccion', 'finanzas'), true);
  quitarPermisos();
});

test('fueraDelRol: solo limita al cliente', () => {
  assert.equal(fueraDelRol('cliente', 'seccion', 'finanzas'), true);
  assert.equal(fueraDelRol('cliente', 'seccion', 'gym'), false);
  assert.equal(fueraDelRol('cliente', 'area', 'gym'), true); // un área de Estudiar, aunque se llame como una sección
  for (const rol of ['estudiante', 'entrenador', 'admin', null]) assert.equal(fueraDelRol(rol, 'seccion', 'finanzas'), false);
});

test('el correo de la sesión se guarda aparte de la nube', () => {
  assert.equal(correoSesion(), '');
  ponerCorreoSesion({ correo: 'DiegoZvanegas@gmail.com' });
  assert.equal(correoSesion(), 'DiegoZvanegas@gmail.com');
  ponerCorreoSesion(null);
  assert.equal(correoSesion(), '');
});

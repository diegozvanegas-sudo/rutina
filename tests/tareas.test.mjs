import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esTarea, estaHaciendo, cuandoTarea, tareasDe, resumenTareas, nuevaTarea, etiquetaDe, nombreEtiqueta, LARGO_ETIQUETA } from '../src/tareas.js';
import { estadoRecordatorio, tocaYa } from '../src/recordatorios.js';

const HOY = '2026-12-19';
const t = (nombre, extra = {}) => ({ ...nuevaTarea(nombre, '', 'id-' + nombre), ...extra });

test('qué es tarea: la marca, o las de antes (de una vez y sin fecha); un recordatorio de un día no', () => {
  assert.equal(esTarea(t('Pilas')), true);
  assert.equal(esTarea({ unaVez: true, nombre: 'Vieja', hechos: [] }), true);
  assert.equal(esTarea({ unaVez: true, fecha: HOY, nombre: 'Banco', hechos: [] }), false);
  assert.equal(esTarea({ tarea: true, unaVez: true, fecha: HOY, hechos: [] }), true);
  assert.equal(esTarea({ cadaDias: 30, nombre: 'Motilada', hechos: [] }), false);
});

test('nueva tarea: con mayúscula, sin espacios de más, fecha solo si es válida; vacía no', () => {
  const x = nuevaTarea('  comprar   pilas ', '2026-12-24', 'a');
  assert.equal(x.nombre, 'Comprar pilas');
  assert.equal(x.fecha, '2026-12-24');
  assert.equal(nuevaTarea('x', 'mañana', 'b').fecha, undefined);
  assert.equal(nuevaTarea('   '), null);
});

test('para cuándo: sin fecha, vencida, hoy, mañana y después', () => {
  assert.equal(cuandoTarea(t('a'), HOY).tipo, 'sin-fecha');
  assert.equal(cuandoTarea(t('a', { fecha: '2026-12-17' }), HOY).texto, 'Vencida hace 2 días');
  assert.equal(cuandoTarea(t('a', { fecha: HOY }), HOY).tipo, 'hoy');
  assert.equal(cuandoTarea(t('a', { fecha: '2026-12-20' }), HOY).tipo, 'manana');
  assert.equal(cuandoTarea(t('a', { fecha: '2026-12-25' }), HOY).tipo, 'despues');
});

test('orden: ⭐ primero, luego con fecha (la más cercana), luego sin fecha de la más nueva; hechas aparte', () => {
  const lista = [
    t('Vieja'), t('Nueva'), t('Viernes', { fecha: '2026-12-25' }), t('Vencida', { fecha: '2026-12-10' }),
    t('Clave', { importante: true }), t('Lista', { hechos: [{ fecha: '2026-12-18' }] }), t('Otra lista', { hechos: [{ fecha: HOY }] }),
    { id: 'm', nombre: 'Motilada', cadaDias: 30, hechos: [] },
  ];
  const { pendientes, hechas } = tareasDe(lista, HOY);
  assert.deepEqual(pendientes.map((p) => p.x.nombre), ['Clave', 'Vencida', 'Viernes', 'Nueva', 'Vieja']);
  assert.deepEqual(hechas.map((p) => p.x.nombre), ['Otra lista', 'Lista']);
  assert.equal(pendientes[1].i, 3);
  assert.deepEqual(resumenTareas(lista, HOY), { pendientes: 5, haciendo: 0, vencidas: 1, hoy: 0, hechasSemana: 2, hechas: 2 });
});

test('haciéndolo va en el medio: no está por hacer ni hecha; si además está hecha, manda hecha', () => {
  const lista = [
    t('Quieta'), t('A medias', { haciendo: true }), t('Para hoy', { fecha: HOY, haciendo: true }),
    t('Ya', { haciendo: true, hechos: [{ fecha: HOY }] }),
  ];
  const { pendientes, haciendo, hechas } = tareasDe(lista, HOY);
  assert.equal(estaHaciendo(lista[1]), true);
  assert.equal(estaHaciendo(lista[3]), false);
  assert.deepEqual(pendientes.map((p) => p.x.nombre), ['Quieta']);
  assert.deepEqual(haciendo.map((p) => p.x.nombre), ['Para hoy', 'A medias']);
  assert.deepEqual(hechas.map((p) => p.x.nombre), ['Ya']);
  assert.equal(resumenTareas(lista, HOY).haciendo, 2);
  assert.equal(resumenTareas(lista, HOY).hoy, 1);
  assert.equal(resumenTareas(lista, HOY).pendientes, 1);
});

test('una tarea con fecha avisa ese día como recordatorio; sin fecha no avisa', () => {
  const con = t('Banco', { fecha: HOY }), sin = t('Pilas');
  assert.equal(tocaYa(con, estadoRecordatorio(con, null, HOY)), true);
  assert.equal(tocaYa(sin, estadoRecordatorio(sin, null, HOY)), false);
});

const ETIQUETAS = [{ id: 'e1', nombre: 'Esperando' }, { id: 'e2', nombre: 'Compras' }];

test('etiquetas propias: cada tarea sale en una sola parte y con el mismo orden', () => {
  const lista = [
    t('Suelta'), t('Vieja', { etiqueta: 'e1' }), t('Con fecha', { etiqueta: 'e1', fecha: '2026-12-10' }), t('Clave', { etiqueta: 'e1', importante: true }),
    t('Empezada', { etiqueta: 'e1', haciendo: true }), t('Lista', { etiqueta: 'e1', hechos: [{ fecha: HOY }] }),
  ];
  const r = tareasDe(lista, HOY, ETIQUETAS), nombres = (l) => l.map((p) => p.x.nombre);
  assert.deepEqual(nombres(r.pendientes), ['Suelta']);
  assert.deepEqual(nombres(r.propias.e1), ['Clave', 'Con fecha', 'Vieja']);
  assert.deepEqual(r.propias.e2, []);
  assert.deepEqual(nombres(r.haciendo), ['Empezada']);
  assert.deepEqual(nombres(r.hechas), ['Lista']);
  assert.equal(resumenTareas(lista, HOY).vencidas, 1);
});

test('si la etiqueta ya no existe, la tarea vuelve a Por hacer y no se pierde', () => {
  const x = t('Huérfana', { etiqueta: 'borrada' });
  assert.equal(etiquetaDe(x, ETIQUETAS), null);
  assert.equal(etiquetaDe(x, undefined), null);
  assert.equal(tareasDe([x], HOY, ETIQUETAS).pendientes.length, 1);
  assert.equal(tareasDe([x], HOY).pendientes.length, 1);
});

test('nombre de etiqueta: limpio y corto; vacío o repetido (aunque cambien tildes o mayúsculas) no', () => {
  assert.equal(nombreEtiqueta('  En   revisión ', ETIQUETAS).nombre, 'En revisión');
  assert.equal([...nombreEtiqueta('a'.repeat(80), []).nombre].length, LARGO_ETIQUETA);
  assert.ok(nombreEtiqueta('   ', []).error);
  assert.ok(nombreEtiqueta('ESPERANDO', ETIQUETAS).error);
  assert.ok(nombreEtiqueta('haciendolo', []).error);
  assert.ok(nombreEtiqueta('Compras', ETIQUETAS, 'e1').error);
  assert.equal(nombreEtiqueta('esperando', ETIQUETAS, 'e1').nombre, 'esperando');
});

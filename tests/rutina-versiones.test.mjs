import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rutinaDeSemana, congelarAntesDe, esDeRutina, diaDelEjercicio, cambiosDesde } from '../src/rutina-versiones.js';

const rutina = () => [{ id: 'd1', nombre: 'Pierna', ejercicios: [
  { id: 'd1-a', nombre: 'Prensa', filas: [{ id: 'd1-a-1', series: 3 }] },
  { id: 'd1-b', nombre: 'Curl femoral', filas: [{ id: 'd1-b-1', series: 3 }] },
] }];
const est = () => ({ rutina: rutina(), semanas: { 1: { 'd1-a-1': { reps: '10' } }, 2: { 'd1-a-1': { reps: '11' } } } });

test('sin copias, todas las semanas ven la rutina de ahora', () => {
  const e = est();
  assert.equal(rutinaDeSemana(e, 1), e.rutina);
  assert.equal(rutinaDeSemana(e, 3), e.rutina);
});

test('cambiar en la semana 3 guarda la de antes para la 1 y la 2', () => {
  const e = est();
  assert.equal(congelarAntesDe(e, 3), true);
  e.rutina[0].ejercicios[0].nombre = 'Prensa 45°';
  e.rutina[0].ejercicios.reverse();
  e.rutina[0].ejercicios.pop();
  assert.equal(rutinaDeSemana(e, 2)[0].ejercicios[0].nombre, 'Prensa');
  assert.equal(rutinaDeSemana(e, 1)[0].ejercicios.length, 2);
  assert.equal(rutinaDeSemana(e, 3), e.rutina);
  assert.deepEqual(cambiosDesde(e, 2), { renombrados: [], quitados: ['Prensa'], agregados: [] });
});

test('varios cambios en la misma semana guardan una sola copia', () => {
  const e = est();
  congelarAntesDe(e, 3);
  e.rutina[0].nombre = 'Pierna A';
  assert.equal(congelarAntesDe(e, 3), false);
  assert.equal(e.rutinaVersiones.length, 1);
  assert.equal(rutinaDeSemana(e, 2)[0].nombre, 'Pierna');
});

test('la semana siguiente guarda la que se usó en la 3', () => {
  const e = est();
  congelarAntesDe(e, 3);
  e.rutina[0].ejercicios[0].nombre = 'Prensa 45°';
  e.semanas[3] = { 'd1-a-1': { reps: '12' } };
  assert.equal(congelarAntesDe(e, 4), true);
  e.rutina[0].ejercicios[0].nombre = 'Hack';
  assert.equal(rutinaDeSemana(e, 2)[0].ejercicios[0].nombre, 'Prensa');
  assert.equal(rutinaDeSemana(e, 3)[0].ejercicios[0].nombre, 'Prensa 45°');
  assert.equal(rutinaDeSemana(e, 4)[0].ejercicios[0].nombre, 'Hack');
  assert.deepEqual(cambiosDesde(e, 3).renombrados, [{ antes: 'Prensa 45°', ahora: 'Hack' }]);
});

test('sin nada anotado antes, o en la semana 1, no guarda copia', () => {
  const e = { rutina: rutina(), semanas: {} };
  assert.equal(congelarAntesDe(e, 3), false);
  assert.equal(congelarAntesDe(est(), 1), false);
  assert.equal(e.rutinaVersiones, undefined);
});

test('si la rutina no cambió entre copias, alarga la anterior', () => {
  const e = est();
  congelarAntesDe(e, 3);
  e.semanas[3] = { 'd1-a-1': { reps: '12' } };
  congelarAntesDe(e, 4);
  assert.equal(e.rutinaVersiones.length, 1);
  assert.equal(e.rutinaVersiones[0].hasta, 3);
});

test('ruta de la rutina y día de un ejercicio de una copia', () => {
  assert.equal(esDeRutina('rutina'), true);
  assert.equal(esDeRutina('rutina.0.ejercicios.1.nombre'), true);
  assert.equal(esDeRutina('rutinas'), false);
  assert.equal(esDeRutina('habitos'), false);
  const e = est();
  congelarAntesDe(e, 3);
  const viejo = rutinaDeSemana(e, 1)[0].ejercicios[1];
  assert.equal(diaDelEjercicio(e, viejo).d.id, 'd1');
  assert.notEqual(diaDelEjercicio(e, viejo).rutina, e.rutina);
  assert.equal(diaDelEjercicio(e, e.rutina[0].ejercicios[0]).rutina, e.rutina);
});

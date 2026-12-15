import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diaPorHoras, indiceAhora, aMin } from '../src/dia-horas.js';

const MARTES = '2026-12-15', SABADO = '2026-12-19';
const AVISOS = [{ id: 'pastilla', hora: '05:45', icono: '💊', nombre: 'Pastilla en ayunas' }, { id: 'dormir', hora: '22:30', icono: '🌙', nombre: 'Prepararte para dormir' }];
const base = (extra = {}) => ({ config: {}, fecha: MARTES, gym: { nombre: 'Tirón' }, futbol: false, cama: '23:00', partido: '20:00', avisos: AVISOS, recordatorios: [], ...extra });
const ks = (r) => r.lista.map((x) => x.k);

test('un martes con gym: bloques en orden, la pastilla como aviso y la cama al final', () => {
  const r = diaPorHoras(base());
  assert.deepEqual(ks(r), ['levantarse', 'aviso-pastilla', 'desayuno', 'trabajo', 'almuerzo', 'gym', 'cena', 'estudio', 'cierre', 'cama']);
  const lev = r.lista.find((x) => x.k === 'levantarse'), gym = r.lista.find((x) => x.k === 'gym');
  assert.equal(lev.hora, '05:45'); // con la pastilla
  assert.equal(gym.nombre, 'Gym · Tirón');
  assert.equal(gym.fin, '18:45');
  assert.equal(r.lista.find((x) => x.k === 'cierre').hora, '22:15');
  assert.deepEqual(r.cruces, []);
});

test('sábado de fútbol: sin trabajo ni gym; el partido a la hora de los avisos', () => {
  const r = diaPorHoras(base({ fecha: SABADO, futbol: true, partido: '19:00', avisos: [...AVISOS, { id: 'pre-partido', hora: '16:00', icono: '🍚', nombre: 'Comida pre-partido' }] }));
  assert.ok(!ks(r).includes('trabajo') && !ks(r).includes('gym'));
  assert.equal(r.lista.find((x) => x.k === 'futbol').hora, '19:00');
  assert.ok(ks(r).includes('aviso-pre-partido'));
  // La cena de las 19:30 se cruza con el partido
  assert.deepEqual(r.cruces, [['futbol', 'cena']]);
});

test('mover y quitar: las horas propias mandan y lo quitado no sale', () => {
  const r = diaPorHoras(base({ config: { dia: { horas: { gym: '06:30', estudio: '21:00' }, ocultos: { almuerzo: true } } } }));
  assert.equal(r.lista.find((x) => x.k === 'gym').hora, '06:30');
  assert.ok(!ks(r).includes('almuerzo'));
  assert.deepEqual(r.ocultos, ['almuerzo']);
  // Gym a las 6:30 se cruza con levantarse (5:45-6:30 no; 6:30-7:45 con el desayuno de las 7)
  assert.deepEqual(r.cruces, [['gym', 'desayuno']]);
});

test('recordatorios con hora y lo de la madrugada al final', () => {
  const r = diaPorHoras(base({ cama: '00:30', recordatorios: [{ id: 'r1', hora: '10:00', icono: '🦷', nombre: 'Odontólogo' }] }));
  assert.equal(ks(r).at(-1), 'cama');
  assert.ok(ks(r).indexOf('rec-r1') > ks(r).indexOf('trabajo'));
});

test('lo de ahora: el bloque en curso o lo siguiente', () => {
  const { lista } = diaPorHoras(base());
  assert.equal(lista[indiceAhora(lista, aMin('09:00'))].k, 'trabajo');
  assert.equal(lista[indiceAhora(lista, aMin('11:00'))].k, 'almuerzo');
  assert.equal(indiceAhora(lista, aMin('23:30')), lista.length);
});

test('recordatorios con hora que tocan hoy (aunque su hora no haya pasado)', async () => {
  const { recordatoriosConHoraHoy } = await import('../src/recordatorios.js');
  const rec = { lista: [
    { id: 'a', nombre: 'Vitamina', hora: '21:00', diario: true, hechos: [] },
    { id: 'b', nombre: 'Sin hora', diario: true, hechos: [] },
    { id: 'c', nombre: 'Pausado', hora: '08:00', diario: true, pausado: true, hechos: [] },
  ] };
  assert.deepEqual(recordatoriosConHoraHoy(rec, MARTES).map((x) => x.id + ' ' + x.hora), ['a 21:00']);
  assert.deepEqual(recordatoriosConHoraHoy(undefined, MARTES), []);
});

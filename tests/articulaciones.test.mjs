import { test } from 'node:test';
import assert from 'node:assert/strict';
import { articulacionesDe, necesitaRepsAltas, avisoReps, molestiasRecientes, resumenArticulaciones, semaforo, cuidarMeta, cambioEstancado, cuidadoDelDia, contextoCuidado, zonaDe } from '../src/articulaciones.js';

const ej = (nombre, musculo) => ({ nombre, musculo, filas: [] });

test('articulaciones que carga cada ejercicio', () => {
  assert.deepEqual(articulacionesDe(ej('Jalón invertido tríceps', 'Tríceps')), ['codo']);
  assert.deepEqual(articulacionesDe(ej('Press francés', 'Tríceps')), ['codo']);
  assert.deepEqual(articulacionesDe(ej('Curl martillo', 'Bíceps')).sort(), ['codo', 'muneca']);
  assert.deepEqual(articulacionesDe(ej('Curl femoral sentado', 'Isquios')).sort(), ['cadera', 'rodilla']);
  assert.deepEqual(articulacionesDe(ej('Jalón polea alta', 'Espalda')).sort(), ['codo', 'hombro']);
  assert.deepEqual(articulacionesDe(ej('Posterior polea', 'Hombro')), ['hombro']);
  assert.deepEqual(articulacionesDe(ej('Remo hammer abierto', 'Espalda')), ['hombro']);
  assert.deepEqual(articulacionesDe(ej('Extensión de cuádriceps', 'Cuádriceps')), ['rodilla']);
  assert.deepEqual(articulacionesDe(ej('Pantorrilla de pie', 'Pantorrilla')), ['tobillo']);
  assert.deepEqual(articulacionesDe(ej('Peso muerto rumano', 'Isquios')).sort(), ['cadera', 'espalda']);
});

test('reps bajas en polea y aislamiento: aviso; en básicos con barra, no', () => {
  assert.equal(necesitaRepsAltas(ej('Jalón invertido tríceps', 'Tríceps')), true);
  assert.equal(necesitaRepsAltas(ej('Press de banca', 'Pecho')), false);
  assert.equal(necesitaRepsAltas(ej('Sentadilla', 'Cuádriceps')), false);
  assert.match(avisoReps(ej('Jalón polea alta', 'Espalda'), { min: 4, max: 6 }), /4-6 reps.*el codo y el hombro/);
  assert.equal(avisoReps(ej('Jalón polea alta', 'Espalda'), { min: 8, max: 12 }), '');
  assert.equal(avisoReps(ej('Press de banca', 'Pecho'), { min: 4, max: 6 }), '');
});

test('molestias de 14 días: gym con su zona, fútbol, y resumen por articulación', () => {
  const rutina = [{ ejercicios: [ej('Jalón invertido tríceps', 'Tríceps'), ej('Jalón polea alta', 'Espalda')] }];
  const est = { rutina, dias: {
    '2026-12-01': { molestias: { 'Jalón invertido tríceps': 1 } },
    '2026-11-26': { molestias: { 'Jalón polea alta': 2 }, molestiaZona: { 'Jalón polea alta': 'codo' } },
    '2026-11-20': { molestias: { 'Jalón polea alta': 1 } },
    '2026-11-29': { partido: { molestias: ['Tobillo'] } },
    '2026-11-01': { molestias: { 'Jalón invertido tríceps': 2 } },
  } };
  const l = molestiasRecientes(est, '2026-12-02');
  assert.equal(l.length, 4);
  assert.equal(l[0].zona, 'codo'); // tríceps: una sola articulación, se deduce
  assert.equal(l.find((m) => m.fecha === '2026-11-20').zona, null); // jalón sin anotar dónde: no se adivina
  assert.equal(l.find((m) => m.futbol).zona, 'tobillo');
  const r = resumenArticulaciones(l);
  assert.equal(r[0].zona, 'codo');
  assert.equal(r[0].veces, 2);
  assert.equal(r[0].peor, 2);
  assert.equal(zonaDe('Jalón polea alta', 'hombro', rutina), 'hombro');
});

test('semáforo: molestia fuerte baja, leve mantiene, sueño y proteína frenan el peso', () => {
  const tri = ej('Jalón invertido tríceps', 'Tríceps'), curl = ej('Curl con barra', 'Bíceps'), sent = ej('Sentadilla', 'Cuádriceps');
  assert.equal(semaforo(tri, {}).accion, 'normal');
  assert.equal(semaforo(tri, { molestias: [{ nombre: tri.nombre, nivel: 2, dias: 2, zona: 'codo' }] }).accion, 'bajar');
  assert.equal(semaforo(tri, { molestias: [{ nombre: tri.nombre, nivel: 1, dias: 10, zona: 'codo' }] }).accion, 'mantener');
  // El codo molestó en el tríceps: el curl (también codo) no sube peso; la sentadilla sigue normal
  const codo = { molestias: [{ nombre: tri.nombre, nivel: 1, dias: 3, zona: 'codo' }] };
  assert.equal(semaforo(curl, codo).accion, 'reps');
  assert.equal(semaforo(sent, codo).accion, 'normal');
  assert.equal(semaforo(sent, { sueno: 5.5 }).accion, 'reps');
  assert.equal(semaforo(sent, { proteina: { conDato: 6, cumplidos: 2 } }).accion, 'reps');
  assert.equal(semaforo(sent, { proteina: { conDato: 2, cumplidos: 0 } }).accion, 'normal'); // pocos datos: no juzga
  assert.match(semaforo(sent, { deficit: true }).nota, /mantener la fuerza/);
});

test('la meta con el semáforo: verde igual, rojo −10 %, amarillo no sube el peso', () => {
  const fila = { series: 3, min: 8, max: 12 }, ult = { peso: '60', reps: '12 12 12', unidad: 'kg' };
  const meta = { peso: 62, reps: 8, unidad: 'kg', sube: true, texto: '62 kg × 8', motivo: 'Llegaste al tope.' };
  assert.equal(cuidarMeta(meta, fila, ult, { accion: 'normal', nivel: 'verde', razones: [], nota: '' }), meta);
  const rojo = cuidarMeta(meta, fila, ult, { accion: 'bajar', nivel: 'rojo', razones: ['Molestia fuerte aquí ayer'], nota: '' });
  assert.equal(rojo.peso, 54);
  assert.equal(rojo.sube, false);
  assert.match(rojo.texto, /54 kg × 12 12 12/);
  const amarillo = cuidarMeta(meta, fila, ult, { accion: 'reps', nivel: 'amarillo', razones: ['Duermes 5,5 h'], nota: '' });
  assert.equal(amarillo.peso, 60);
  assert.equal(amarillo.sube, false);
  assert.ok(amarillo.cuidado);
  assert.equal(cuidarMeta({ ...meta, descarga: true }, fila, ult, rojo.cuidado).descarga, true); // la descarga manda
});

test('estancado 4 semanas o más: propone cambiar algo', () => {
  assert.equal(cambioEstancado(ej('Jalón polea alta', 'Espalda'), 3), '');
  assert.match(cambioEstancado(ej('Jalón polea alta', 'Espalda'), 6), /6 entrenos.*10-12 reps/);
  assert.match(cambioEstancado(ej('Sentadilla', 'Cuádriceps'), 4), /descarga/);
});

test('cuidar las articulaciones del día: primero lo que molesta, después lo que más se carga', () => {
  const d = { ejercicios: [ej('Jalón polea alta', 'Espalda'), ej('Jalón invertido tríceps', 'Tríceps'), ej('Curl martillo', 'Bíceps'), { ...ej('Dominadas', 'Espalda'), calentamiento: true }] };
  const sin = cuidadoDelDia(d, [], '2026-12-02');
  assert.equal(sin.length, 2);
  assert.equal(sin[0].zona, 'codo');
  assert.ok(sin.every((x) => x.ej && x.ej.z === x.zona));
  const con = cuidadoDelDia(d, [{ zona: 'rodilla', nivel: 1, dias: 2 }], '2026-12-02');
  assert.equal(con[0].zona, 'rodilla');
  assert.equal(con[0].ej.nv, 1);
  assert.equal(contextoCuidado({ dias: {}, rutina: [] }, '2026-12-02', { ritmo: -0.4 }).deficit, true);
  assert.equal(contextoCuidado({ dias: {}, rutina: [] }, '2026-12-02', { ritmo: 0, quiereBajar: true }).deficit, false);
});

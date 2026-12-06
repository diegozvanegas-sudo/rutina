import { test } from 'node:test';
import assert from 'node:assert/strict';
import { revisionSemana, nivelSesion, seriesDelDia, porVenir, reparto, rangoNivel, nivelDe, baseDe, subirOQuedarse, recuperacionSemana } from '../src/revision-gym.js';
import { lecturaHoy, tragoDeAyer } from '../src/entreno-hoy.js';
import { antojoDe } from '../src/antojos.js';
import { ponerSemana1 } from '../src/fechas.js';

const fila = (id, series) => ({ id, series, min: 8, max: 12 });
const ej = (id, musculo, filas, extra = {}) => ({ id, nombre: id, musculo, filas, ...extra });
const lun = { id: 'lun', nombre: 'Torso', diaSemana: 1, ejercicios: [
  ej('cal', 'Pecho', [fila('f0', 2)], { calentamiento: true }),
  ej('press', 'Pecho', [fila('f1', 4)]), ej('remo', 'Espalda', [fila('f2', 4)]), ej('lat', 'Hombro', [fila('f3', 12)]) ] };
const jue = { id: 'jue', nombre: 'Torso B', diaSemana: 4, ejercicios: [ej('press2', 'Pecho', [fila('f4', 3)]), ej('remo2', 'Espalda', [fila('f5', 4)]), ej('lat2', 'Hombro', [fila('f6', 12)])] };
const obj = { _: [10, 20] };

test('revisión: cuánto llevas, cuánto falta y si con lo que queda llegas', () => {
  const registros = { f0: { reps: '10 10' }, f1: { reps: '10 9 8 8' }, f2: { reps: '10 10 9 9' }, f3: { reps: '15 15 14 14 13 13 12 12 12 12 12 12' } };
  const r = revisionSemana({ rutina: [lun, jue], registros, objetivos: obj, porVenir: ['jue'] });
  const m = Object.fromEntries(r.musculos.map((x) => [x.musculo, x]));
  // Pecho: 4 hechas (sin calentamiento), quedan 3 → 7 < 10: corto, suma 3 el jueves
  assert.deepEqual([m.Pecho.hechas, m.Pecho.quedan, m.Pecho.llega, m.Pecho.falta, m.Pecho.estado], [4, 3, 7, 6, 'corto']);
  assert.match(m.Pecho.consejo, /suma 3 series en Jue · Torso B/);
  // Hombro: 12 en rango pero llega a 24: puede quitar 4
  assert.deepEqual([m.Hombro.estado, m.Hombro.sobra], ['listo', 4]);
  assert.equal(r.musculos[0].musculo, 'Espalda'); // los cortos primero (Espalda 4+4 = 8 < 10)
  assert.equal(r.hechas, 20);
  assert.equal(r.consejos.length, 3);
  assert.match(r.consejos[0], /Espalda \+2, Pecho \+3/);
  assert.match(r.consejos[1], /Hombro/);
  assert.match(r.consejos[2], /^⚖️ Hombro/); // 12 y 12: más de ~10 por sesión
  assert.match(m.Hombro.reparto, /^Mucho por sesión: 12 el Lun · Torso y 12 el Jue · Torso B/);
  assert.match(r.consejos[0], /Súmalas/); // Jue quedaría en 19 + 5 = 24
  // Si el día que queda pasaría de 25 series, no manda a meter todo ahí
  const pocas = revisionSemana({ rutina: [lun, jue], registros, objetivos: { _: [14, 30] }, porVenir: ['jue'] });
  assert.match(pocas.consejos[0], /No metas todo en un día \(Jue · Torso B quedaría en 3\d series\)/);
});

test('revisión: semana cerrada, músculo que la rutina deja corto y series que se caen', () => {
  const r = revisionSemana({ rutina: [lun], registros: { f2: { reps: '12 10 8' } }, objetivos: obj, porVenir: [] });
  const esp = r.musculos.find((x) => x.musculo === 'Espalda');
  assert.match(esp.consejo, /solo planea 4/);
  assert.deepEqual(r.caidas.map((c) => [c.nombre, c.de, c.a]), [['remo', 12, 8]]);
  assert.ok(r.consejos.some((c) => /bajaste de 12 a 8/.test(c)));
  // Todo en rango: un solo consejo, que vas bien
  const ok = revisionSemana({ rutina: [lun], registros: {}, objetivos: { _: [0, 30] }, porVenir: ['lun'] });
  assert.deepEqual(ok.consejos.length, 1);
  assert.match(ok.consejos[0], /Vas bien/);
});

test('sesión: 15-25 series está bien, 26-30 alta, más de 30 es mucha', () => {
  assert.equal(nivelSesion(15).estado, 'bien');
  assert.equal(nivelSesion(25).estado, 'bien');
  assert.equal(nivelSesion(14).estado, 'corta');
  assert.equal(nivelSesion(28).estado, 'alta');
  assert.equal(nivelSesion(31).estado, 'mucha');
  assert.equal(nivelSesion(6).estado, 'corta');
  const r = revisionSemana({ rutina: [lun], objetivos: obj, porVenir: ['lun'] });
  assert.deepEqual(r.sesiones.map((s) => [s.plan, s.estado]), [[20, 'bien']]); // sin las 2 de calentamiento
});

test('días por venir: de hoy al domingo en la semana actual', () => {
  ponerSemana1('2026-11-02');
  const sesiones = (f) => ({ '2026-11-16': [lun], '2026-11-19': [jue] }[f] || []);
  assert.deepEqual(porVenir([lun, jue], 3, 3, '2026-11-17', sesiones), ['jue']);
  assert.deepEqual(porVenir([lun, jue], 3, 3, '2026-11-16', sesiones), ['lun', 'jue']);
  assert.deepEqual(porVenir([lun, jue], 2, 3, '2026-11-17', sesiones), []);
  assert.deepEqual(porVenir([lun, jue], 4, 3, '2026-11-17', sesiones), ['lun', 'jue']);
  ponerSemana1(null);
});

test('🍹 anoche tomé: poco no quita el día a full del todo, bastante lo vuelve suave', () => {
  assert.equal(lecturaHoy({ sueno: 3, energia: 3, trago: 1 }).nivel, 'normal');
  assert.match(lecturaHoy({ sueno: 3, energia: 3, trago: 1 }).consejos[0], /500 ml/);
  assert.equal(lecturaHoy({ sueno: 3, energia: 3, trago: 2 }).nivel, 'suave');
  assert.equal(lecturaHoy({ trago: 1 }).nivel, 'normal');
  assert.equal(lecturaHoy({ trago: 2 }).nivel, 'suave');
  assert.equal(lecturaHoy({ sueno: 3, energia: 3 }).nivel, 'full');
});

test('🍹 lo anotado ayer en Antojos propone el trago', () => {
  const antojos = [{ fecha: '2026-11-27', antojo: 'granizado', decision: 'comi' }, { fecha: '2026-11-26', antojo: 'trago', decision: 'paso' }];
  assert.equal(tragoDeAyer(antojos, '2026-11-27'), 1);
  assert.equal(tragoDeAyer(antojos, '2026-11-26'), 0); // se le pasó
  assert.equal(tragoDeAyer([], '2026-11-27'), 0);
  assert.equal(antojoDe('granizado').icono, '🍧');
});

// ---------- Reparto, niveles y subir ----------
test('reparto: más de 10 series de un músculo en una sesión se avisa', () => {
  assert.equal(reparto({ 'Lun · Torso': 8, 'Jue · Torso': 6 }), null);
  assert.match(reparto({ 'Lun · Torso': 14, 'Jue · Torso': 4 }), /^Disparejo: 14 el Lun · Torso y 4 el Jue · Torso/);
  assert.equal(reparto({ 'Mar · Pierna': 12 }), null); // un solo día: no se marca
  const jue = { id: 'jue', nombre: 'Hombro', diaSemana: 4, ejercicios: [ej('mil', 'Hombro', [fila('f9', 3)])] };
  const r = revisionSemana({ rutina: [lun, jue], registros: {}, porVenir: ['lun', 'jue'] });
  assert.match(r.musculos.find((x) => x.musculo === 'Hombro').reparto, /^Disparejo: 12 el Lun · Torso y 3 el Jue · Hombro/);
  assert.ok(r.consejos.some((c) => /^⚖️ Hombro/.test(c)));
});
test('niveles: 10-20 da mantener 6-8, crecer 10-20 y avanzado 15-25; se reconoce el nivel', () => {
  assert.deepEqual(rangoNivel([10, 20], 'mantener'), [6, 8]);
  assert.deepEqual(rangoNivel([10, 20], 'crecer'), [10, 20]);
  assert.deepEqual(rangoNivel([10, 20], 'avanzado'), [15, 25]);
  assert.deepEqual(baseDe('Core'), [6, 10]);
  assert.equal(nivelDe([6, 8], [10, 20]), 'mantener');
  assert.equal(nivelDe([11, 18], [10, 20]), null);
});
test('subir: sin datos pregunta, cansado se queda, progresa y recupera sube', () => {
  const m = [{ musculo: 'Pecho', hechas: 12, min: 10, max: 20 }, { musculo: 'Espalda', hechas: 8, min: 10, max: 20 }];
  assert.equal(subirOQuedarse(m, { sueno: [3], energia: [] }, []).estado, 'sin-datos');
  assert.match(subirOQuedarse(m, { sueno: [1, 2], energia: [1, 2] }, []).texto, /cansado/);
  const s = subirOQuedarse(m, { sueno: [3, 3], energia: [2, 3] }, [{ musculo: 'Pecho', cambio: 0.04 }, { musculo: 'Espalda', cambio: 0.05 }]);
  assert.equal(s.estado, 'subir');
  assert.deepEqual(s.musculos, ['Pecho']); // Espalda aún no llega al mínimo
  assert.match(subirOQuedarse(m, { sueno: [3, 3], energia: [3, 3] }, [{ musculo: 'Pecho', cambio: 0 }]).texto, /no estás subiendo/);
});
test('recuperación de la semana: Antes de entrenar primero, si no las horas de Hoy; nada después de hoy', () => {
  ponerSemana1('2026-11-02');
  const dias = { '2026-11-02': { listo: { sueno: 3, energia: 2 } }, '2026-11-03': { sueno: { acoste: '23:00', levante: '05:00' } }, '2026-11-05': { listo: { sueno: 1, energia: 1 } } };
  assert.deepEqual(recuperacionSemana(dias, 1, '2026-11-04'), { sueno: [3, 2], energia: [2] });
});

test('semana cerrada con músculos cortos: lo dice y no sale «Vas bien»', () => {
  const r = revisionSemana({ rutina: [lun], registros: { f1: { reps: '10 10' }, f2: { reps: '10 10 10 10' } }, objetivos: { _: [10, 20] }, porVenir: [] });
  assert.match(r.consejos[0], /^🔴 .*Pecho 2 de 10.*ya no queda día/);
  assert.ok(!r.consejos.some((c) => /Vas bien/.test(c)));
});

test('series del día: sin calentamiento, por músculo y los que pasan de 10', () => {
  const d = { ejercicios: [
    { musculo: 'Pecho', calentamiento: true, filas: [{ series: 2 }] },
    { musculo: 'Pecho', filas: [{ series: 4 }, { series: 2 }] },
    { musculo: 'Pecho', filas: [{ series: 5 }] },
    { musculo: 'Espalda', filas: [{ series: '4' }] },
  ] };
  const r = seriesDelDia(d);
  assert.equal(r.total, 15);
  assert.deepEqual(r.porMusculo, { Pecho: 11, Espalda: 4 });
  assert.deepEqual(r.altos, [{ musculo: 'Pecho', series: 11 }]);
  assert.equal(r.estado, 'bien');
  assert.equal(seriesDelDia(null).total, 0);
});

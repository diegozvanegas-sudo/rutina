import { test } from 'node:test';
import assert from 'node:assert/strict';
import { patronDe, cargaZona, patronDolor, causasDolor, nuevoPlan, afectaPlan, metaPlan, decisionPlan, cambioPorDolor, molestiaDeDolor, zonaPlanDe } from '../src/dolor.js';

const ej = (id, nombre, musculo, filas = [{ id: id + '-f', series: 3, min: 8, max: 12 }]) => ({ id, nombre, musculo, filas });
const jalon = ej('j', 'Jalón al pecho', 'Espalda'), curl = ej('c', 'Curl predicador', 'Bíceps'), remo = ej('r', 'Remo T / hammer abierto', 'Espalda');
const press = ej('p', 'Press inclinado barra', 'Pecho'), triceps = ej('t', 'Press francés', 'Tríceps'), sentadilla = ej('s', 'Sentadilla', 'Cuádriceps');
const rutina = [{ id: 'd1', nombre: 'Torso', ejercicios: [jalon, curl, remo, press, triceps] }, { id: 'd2', nombre: 'Pierna', ejercicios: [sentadilla] }];

test('tirando o empujando', () => {
  assert.equal(patronDe(jalon), 'tiron');
  assert.equal(patronDe(curl), 'tiron');
  assert.equal(patronDe(remo), 'tiron');
  assert.equal(patronDe(press), 'empuje');
  assert.equal(patronDe(triceps), 'empuje');
  assert.equal(patronDe(ej('x', 'Elevaciones laterales', 'Hombro')), 'empuje');
  assert.equal(patronDe(sentadilla), null);
  assert.equal(patronDe(ej('x', 'Prensa de pierna', 'Cuádriceps')), null);
});

test('para el codo cuenta todo lo que tira o empuja (remo y press también)', () => {
  assert.equal(cargaZona(remo, 'codo'), true);
  assert.equal(cargaZona(press, 'codo'), true);
  assert.equal(cargaZona(sentadilla, 'codo'), false);
  assert.equal(cargaZona(remo, 'rodilla'), false);
  assert.equal(cargaZona({ ...jalon, calentamiento: true }, 'codo'), false);
});

test('patrón del dolor según dónde salen las molestias', () => {
  const m = (nombre, zona = 'codo') => ({ nombre, zona, nivel: 1, dias: 1 });
  assert.equal(patronDolor([m('Jalón al pecho'), m('Curl predicador'), m('Remo T / hammer abierto')], rutina, 'codo').patron, 'tiron');
  assert.equal(patronDolor([m('Press francés'), m('Press inclinado barra')], rutina, 'codo').patron, 'empuje');
  assert.equal(patronDolor([m('Jalón al pecho'), m('Press francés')], rutina, 'codo').patron, 'ambos');
  assert.equal(patronDolor([m('Jalón al pecho', 'hombro')], rutina, 'codo').patron, null);
  assert.equal(patronDolor([], rutina, 'codo').total, 0);
});

test('causas: salto de peso, reps bajas, día cargado y recuperación', () => {
  const est = { rutina, semanas: { 7: { 'j-f': { peso: '3.5', unidad: 'discos', reps: '10 10' } }, 8: { 'j-f': { peso: '4', unidad: 'discos', reps: '5 5' }, 't-f': { peso: '20', reps: '12' } } } };
  const c = causasDolor(est, 'codo', { sem: 8, molestias: [{ nombre: 'Jalón al pecho', zona: 'codo', nivel: 1, dias: 1 }, { nombre: 'Press francés', zona: 'codo', nivel: 1, dias: 2 }], cuidado: { deficit: true, sueno: 5.5 }, partidos: 2 });
  const claves = c.map((x) => x.clave);
  assert.deepEqual(claves, ['patron', 'salto', 'reps', 'dia', 'recuperacion']);
  assert.match(c[1].detalle, /Jalón al pecho: 3,5 → 4 discos \(\+14 %, semana 8\)/);
  assert.match(c[2].detalle, /Jalón al pecho \(5\)/);
  assert.match(c[3].titulo, /5 ejercicios del Torso cargan el codo/);
  assert.match(c[4].detalle, /déficit.*5,5 h.*2 partidos/);
  // Sin datos no inventa causas
  assert.deepEqual(causasDolor({ rutina: [{ ejercicios: [jalon] }], semanas: {} }, 'codo', { sem: 1 }), []);
});

test('el plan toca solo lo de su tipo y deja la pierna en paz', () => {
  const tiron = nuevoPlan('codo', '2026-12-12', 9, 'tiron');
  assert.equal(tiron.hasta, '2026-12-25');
  assert.equal(afectaPlan(jalon, 'codo', tiron), true);
  assert.equal(afectaPlan(press, 'codo', tiron), false);
  assert.equal(afectaPlan(sentadilla, 'codo', tiron), false);
  const ambos = nuevoPlan('codo', '2026-12-12', 9);
  assert.equal(afectaPlan(press, 'codo', ambos), true);
  assert.equal(nuevoPlan('codo', '2026-12-12', 9, 'raro').patron, 'ambos');
  assert.equal(zonaPlanDe({ cuidadoPlan: { codo: ambos } }, triceps, '2026-12-12'), 'codo');
  assert.equal(zonaPlanDe({ cuidadoPlan: { codo: ambos } }, sentadilla, '2026-12-12'), null);
  assert.equal(zonaPlanDe({ cuidadoPlan: { codo: ambos } }, triceps, '2026-12-11'), null);
});

test('meta del plan: 25 % menos una sola vez y 12-15 reps, sin subir', () => {
  const plan = nuevoPlan('codo', '2026-12-12', 9), meta = { peso: 62, unidad: 'kg', sube: true, texto: '62 kg × 6', motivo: '' }, fila = { series: 2, min: 4 };
  const a = metaPlan(meta, fila, { peso: '60', unidad: 'kg', semana: 8 }, plan, 'codo');
  assert.equal(a.peso, 45); assert.equal(a.sube, false); assert.equal(a.texto, '45 kg × 12-15'); assert.deepEqual(a.series, [12, 12]);
  assert.match(a.motivo, /25 % menos/);
  // Lo anotado durante el plan ya viene bajado: no baja otra vez
  const b = metaPlan(meta, fila, { peso: '45', unidad: 'kg', semana: 9 }, plan, 'codo');
  assert.equal(b.peso, 45); assert.match(b.motivo, /el mismo peso/);
  assert.equal(metaPlan(meta, fila, { peso: '4', unidad: 'discos', semana: 8 }, plan, 'codo').peso, 3);
  assert.match(metaPlan(meta, fila, { peso: '60', semana: 8 }, plan, 'codo', true).motivo, /cámbialo/);
  assert.equal(metaPlan(null, fila, null, plan, 'codo'), null);
});

test('decisión con el dolor 0-10', () => {
  const base = (dias, hoy = '2026-12-14', desde = '2026-12-12') => decisionPlan({ rutina, cuidadoPlan: { codo: { desde, hasta: '2026-12-25', sem: 9, patron: 'ambos' } }, dias }, 'codo', hoy);
  assert.equal(base({}).estado, 'empezar');
  assert.equal(base({ '2026-12-12': { dolor: { 'Jalón al pecho': 3 } } }).estado, 'seguir');
  // 6/10 una vez o 4+ dos veces: cambiar ese ejercicio
  assert.deepEqual(base({ '2026-12-12': { dolor: { 'Curl predicador': 6, 'Jalón al pecho': 2 } } }).cambiar, ['Curl predicador']);
  assert.deepEqual(base({ '2026-12-12': { dolor: { 'Press francés': 4 } }, '2026-12-14': { dolor: { 'Press francés': 5 } } }).cambiar, ['Press francés']);
  // Amaneció 2 puntos peor
  assert.equal(base({ '2026-12-13': { dolorManana: { codo: 2 } }, '2026-12-14': { dolorManana: { codo: 4 } } }).estado, 'aliviar');
  // 2 entrenos con 2/10 o menos, desde el día 7: volver a subir
  const bien = { '2026-12-16': { dolor: { 'Jalón al pecho': 2 } }, '2026-12-18': { dolor: { 'Press francés': 1 } } };
  assert.equal(base(bien, '2026-12-18').estado, 'volver');
  assert.equal(base(bien, '2026-12-17', '2026-12-16').estado, 'seguir'); // antes del día 7, no
  // La pierna no cuenta para el codo
  assert.equal(base({ '2026-12-12': { dolor: { Sentadilla: 8 } } }).estado, 'empezar');
  // Vencido y sin mejorar
  assert.equal(base({ '2026-12-24': { dolor: { 'Jalón al pecho': 5 } } }, '2026-12-27').estado, 'alargar');
  assert.equal(decisionPlan({ rutina }, 'codo', '2026-12-12'), null);
});

test('cambios sugeridos y dolor → molestia', () => {
  assert.match(cambioPorDolor(curl), /martillo/i);
  assert.match(cambioPorDolor(triceps), /polea con cuerda/);
  assert.match(cambioPorDolor(remo), /agarre neutro/);
  assert.match(cambioPorDolor(press), /mancuernas/);
  assert.equal(cambioPorDolor(ej('x', 'Curl martillo', 'Bíceps')), '');
  assert.deepEqual([0, 3, 4, 6, 7, 10].map(molestiaDeDolor), [0, 0, 1, 1, 2, 2]);
});

test('🦵 vuelta suave: sin fecha de fin, sube medio disco solo si se cumple todo', async () => {
  const { metaVuelta, REPS_VUELTA } = await import('../src/dolor.js');
  const plan = nuevoPlan('rodilla', '2026-12-01', 10, 'ambos', true);
  assert.equal(plan.hasta, null);
  assert.equal(plan.vuelta, true);
  const f = { id: 'pr', series: 1, min: 6, max: 8 }, ult = { peso: '5', unidad: 'discos', reps: '10' }, meta = { sube: true, peso: 5.5, reps: 6, unidad: 'discos' };
  const ok = { dolorOk: true, partidoManana: false, calentado: null, semanasDesdeSubida: 3 };
  const m = metaVuelta(meta, f, ult, 'rodilla', ok);
  assert.equal(m.sube, true);
  assert.equal(m.peso, 5.5);
  assert.equal(m.reps, REPS_VUELTA);
  for (const [k, v, t] of [['partidoManana', true, /fútbol/], ['dolorOk', false, /dolió/], ['calentado', false, /movilidad/], ['semanasDesdeSubida', 1, /subiste hace 1 semana/]]) {
    const x = metaVuelta(meta, f, ult, 'rodilla', { ...ok, [k]: v });
    assert.equal(x.sube, false, k);
    assert.equal(x.peso, 5, k);
    assert.match(x.motivo, t);
  }
  // sin llegar a 12 reps ni a la meta de subir: mismo peso
  const igual = metaVuelta({ sube: false, peso: 5, reps: 7, unidad: 'discos' }, f, { ...ult, reps: '9' }, 'rodilla', ok);
  assert.equal(igual.sube, false);
  assert.match(igual.texto, /× 10-12/);
  // en kg sube 2,5
  assert.equal(metaVuelta({ ...meta, unidad: 'kg' }, f, { peso: '80', unidad: 'kg', reps: '12' }, 'rodilla', ok).peso, 82.5);
});

test('🦵 vuelta suave: la decisión pide volver al peso sin dolor si dolió', () => {
  const plan = nuevoPlan('rodilla', '2026-12-01', 10, 'ambos', true);
  const est = { rutina, cuidadoPlan: { rodilla: plan }, dias: { '2026-12-03': { dolor: { Sentadilla: 5 } } } };
  assert.equal(decisionPlan(est, 'rodilla', '2026-12-04').estado, 'aliviar');
  assert.equal(decisionPlan(est, 'rodilla', '2026-12-04').vencido, false);
  est.dias = {};
  assert.equal(decisionPlan(est, 'rodilla', '2027-02-01').estado, 'seguir');
  const mm = { sube: true, peso: 5 };
  assert.equal(metaPlan(mm, { min: 6 }, { peso: '5' }, plan, 'rodilla'), mm, 'en la vuelta, metaPlan no baja el 25 %');
});

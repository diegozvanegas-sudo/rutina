import { test } from 'node:test';
import assert from 'node:assert/strict';
import { faseNutricional, topeSubidas, pesoConTope, elegirSubidas, metaSinSubir, cuidadoSemana, subirNivelCuidado, alternarCuidado, cargaSemana, cargaArticulaciones, textoCarga } from '../src/progresion.js';
import { lunesDe, lunesDeFecha, sumarDias } from '../src/fechas.js';

test('fase de la comida: por la meta de peso o, sin meta, por el ritmo', () => {
  assert.equal(faseNutricional({ peso: 80, meta: 75 }), 'corte');
  assert.equal(faseNutricional({ peso: 70, meta: 74 }), 'volumen');
  assert.equal(faseNutricional({ peso: 74.3, meta: 74 }), 'mantener');
  assert.equal(faseNutricional({ ritmo: -0.4 }), 'corte');
  assert.equal(faseNutricional({ ritmo: 0.3 }), 'volumen');
  assert.equal(faseNutricional({}), 'mantener');
});

test('tope de subidas: corte 1, mantener 2, volumen 3; poca proteína baja 1 (nunca menos de 1)', () => {
  assert.deepEqual(topeSubidas('volumen', 2), { tope: 3, proteinaBaja: false });
  assert.deepEqual(topeSubidas('volumen', 1.2), { tope: 2, proteinaBaja: true });
  assert.equal(topeSubidas('mantener').tope, 2);
  assert.equal(topeSubidas('corte', 1).tope, 1);
});

test('una subida no pasa de +5 %, salvo el salto mínimo de 2,5 kg', () => {
  assert.equal(pesoConTope(100, 110), 105);
  assert.equal(pesoConTope(100, 102.5), 102.5);
  assert.equal(pesoConTope(20, 25), 22.5);
  assert.equal(pesoConTope(20, 22.5), 22.5);
  assert.equal(pesoConTope(3, 4, 'discos'), 4);
});

test('suben primero los principales y los que llevan más sin subir', () => {
  const c = [
    { id: 'lat', ej: { nombre: 'Elevaciones laterales', musculo: 'Hombro' }, pos: 0, semanasSinSubir: 5 },
    { id: 'sen', ej: { nombre: 'Sentadilla', musculo: 'Cuádriceps' }, pos: 1, semanasSinSubir: 1 },
    { id: 'rem', ej: { nombre: 'Remo con barra', musculo: 'Espalda' }, pos: 2, semanasSinSubir: 3 },
  ];
  assert.deepEqual([...elegirSubidas(c, 2)], ['rem', 'sen']);
  assert.deepEqual([...elegirSubidas(c, 5)].length, 3);
});

test('el que no sube hoy repite el peso con una rep más', () => {
  const m = metaSinSubir({ sube: true, peso: 62.5, unidad: 'kg', texto: '62,5 kg × 6' }, { series: 2, min: 6, max: 10 }, { peso: '60', unidad: 'kg', reps: '10 10' }, 'Hoy no');
  assert.equal(m.sube, false);
  assert.equal(m.peso, 60);
  assert.equal(m.texto, '60 kg × 10 10');
  assert.equal(m.motivo, 'Hoy no');
  const m2 = metaSinSubir({ sube: true, peso: 62.5 }, { series: 3, min: 6, max: 12 }, { peso: '60', reps: '8 7' }, '');
  assert.deepEqual(m2.series, [9, 8, 8]);
  const m3 = metaSinSubir({ sube: true, peso: 62.5, unidad: 'kg' }, { series: 2, min: 6, max: 10 }, { peso: '60', unidad: 'kg', reps: '10 10 6' }, 'Hoy no');
  assert.equal(m3.texto, '60 kg × 10 7');
  assert.equal(m3.series.length, 2);
});

test('plan de articulaciones: contar la semana y subir de nivel', () => {
  const hoy = '2026-12-03', est = { dias: {} };
  for (let k = 0; k < 7; k++) { const d = (est.dias[sumarDias(hoy, -k * 3)] ??= {}); alternarCuidado(d, 'hombro'); }
  assert.equal(cuidadoSemana(est, lunesDeFecha(hoy)).hombro, 2);
  assert.equal(subirNivelCuidado(est, 'hombro', hoy), true);
  assert.equal(subirNivelCuidado(est, 'hombro', hoy, [{ zona: 'hombro' }]), false);
  assert.equal(subirNivelCuidado(est, 'rodilla', hoy), false);
  const d = { cuidado: ['codo'] };
  assert.equal(alternarCuidado(d, 'codo'), false);
  assert.equal(d.cuidado, undefined);
});

test('carga por articulación con el fútbol y la alerta', () => {
  const rutina = [{ id: 'd1', ejercicios: [
    { id: 'a', nombre: 'Sentadilla', musculo: 'Cuádriceps', filas: [{ id: 'a-1' }] },
    { id: 'b', nombre: 'Press francés', musculo: 'Tríceps', filas: [{ id: 'b-1' }] },
  ] }];
  const sem = 10, est = { semanas: {}, dias: {} };
  for (let s = 6; s <= 9; s++) est.semanas[s] = { 'a-1': { reps: '8 8 8 8' }, 'b-1': { reps: '10 10' } };
  est.semanas[10] = { 'a-1': { reps: '8 8 8 8 8 8' }, 'b-1': { reps: '10 10' } };
  est.dias[sumarDias(lunesDe(10), 2)] = { partido: { minutos: 90, rpe: 7 } };
  const c = cargaSemana(est, 10, rutina);
  assert.equal(c.series.rodilla, 6);
  assert.equal(c.futbol.rodilla, 6);
  assert.equal(c.partidos, 1);
  const r = cargaArticulaciones(est, sem, () => rutina, [{ zona: 'rodilla' }]), rod = r.zonas.find((x) => x.zona === 'rodilla');
  assert.equal(rod.total, 12);
  assert.equal(rod.prom, 4);
  assert.equal(rod.alerta, true);
  assert.match(textoCarga(rod), /baja series de rodilla/);
  const codo = r.zonas.find((x) => x.zona === 'codo');
  assert.equal(codo.alerta, false);
  // Sin molestia no hay alerta aunque suba
  assert.equal(cargaArticulaciones(est, sem, () => rutina, []).zonas.find((x) => x.zona === 'rodilla').alerta, false);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sugerencia, metaSesion, esCorporal, pasoDe, alSalto, estancamiento, nivelEstancamiento, mejorSerie, unoRM, historial, rirDeSerie, ponerRir, recortarRirs } from '../src/gym.js';
import { veredicto, pesoBajado } from '../src/veredicto.js';
import { pesoConTope } from '../src/progresion.js';
import { decisionEjercicio, siguienteSerie, cumplimiento, resumenCumplimiento, fotoDecision } from '../src/decision-gym.js';
import { aplicarTope } from '../src/maquinas-tope.js';

const tres = { tipo: 'Series', series: 3, min: 8, max: 12, descanso: 120 };
const top = { tipo: 'Top', series: 1, min: 6, max: 8, descanso: 180 };
const back = { tipo: 'Back-off', series: 2, min: 8, max: 12, descanso: 120 };
// Punto de historial como lo arma historial(): mejor serie + total
const pt = (semana, peso, reps, extra = {}) => { const r = String(reps).split(' ').map(Number); const m = Math.max(...r); return { semana, peso, reps: m, unidad: 'kg', rm: unoRM(peso, m), total: r.reduce((a, b) => a + b, 0), n: r.length, ...extra }; };

test('🤸 peso corporal: se reconoce por el nombre y se puede marcar o desmarcar', () => {
  assert.equal(esCorporal({ nombre: 'Dominadas' }), true);
  assert.equal(esCorporal({ nombre: 'Fondos en paralelas' }), true);
  assert.equal(esCorporal({ nombre: 'Flexiones' }), true);
  assert.equal(esCorporal({ nombre: 'Press banca' }), false);
  assert.equal(esCorporal({ nombre: 'Press banca', corporal: true }), true);
  assert.equal(esCorporal({ nombre: 'Dominadas', corporal: false }), false);
});

test('🤸 peso corporal nunca sube el peso: suma reps sin tope', () => {
  const ult = { peso: '78', unidad: 'kg', reps: '12 12 12' };
  assert.equal(sugerencia(tres, ult, { corporal: true }).sube, false);
  const m = metaSesion(tres, ult, { corporal: true });
  assert.equal(m.sube, false);
  assert.equal(m.peso, 78);
  assert.deepEqual(m.series, [12, 12, 13]);
  assert.match(m.motivo, /Peso corporal/);
  // Sin peso corporal, el mismo registro sube
  assert.equal(metaSesion(tres, ult).sube, true);
});

test('⚖️ salto del equipo por nombre y a mano', () => {
  assert.equal(pasoDe({ nombre: 'Press con mancuernas' }), 2);
  assert.equal(pasoDe({ nombre: 'Jalón al pecho' }), 5);
  assert.equal(pasoDe({ nombre: 'Press en máquina' }), 5);
  assert.equal(pasoDe({ nombre: 'Sentadilla' }), 2.5);
  assert.equal(pasoDe({ nombre: 'Press plano (barra/máquina)' }), 2.5);
  assert.equal(pasoDe({ nombre: 'Jalón', paso: 7 }), 7);
  assert.equal(pasoDe({ nombre: 'Jalón' }, 'discos'), 0.5);
});

test('⚖️ sube justo un salto y nunca a un peso que no existe', () => {
  const ult = (peso, reps) => ({ peso: String(peso), unidad: 'kg', reps });
  assert.equal(sugerencia(top, ult(100, '8'), { paso: 2.5 }).peso, 102.5);
  assert.equal(sugerencia(top, ult(200, '8'), { paso: 2.5 }).peso, 205); // el 2,5 % da para dos saltos
  assert.equal(sugerencia(tres, ult(16, '12 12 12'), { paso: 2 }).sube, false); // 2 kg es 12,5 % de 16: antes 14 en todas
  assert.equal(sugerencia(tres, ult(16, '14 14 14'), { paso: 2 }).peso, 18);
  assert.equal(sugerencia(tres, ult(50, '12 12 12'), { paso: 5 }).peso, 55);
  // Sin paso, como siempre
  assert.equal(sugerencia(top, ult(40, '8')).texto, '41–42 kg');
});

test('⚖️ salto grande: la meta pasa del tope y lo explica', () => {
  const m = metaSesion(tres, { peso: '16', unidad: 'kg', reps: '12 12 12' }, { paso: 2 });
  assert.equal(m.sube, false);
  assert.deepEqual(m.series, [12, 12, 13]);
  assert.equal(m.saltoGrande, 2);
});

test('⚖️ bajar y topes caen en pesos reales del equipo', () => {
  assert.equal(pesoBajado(50, 'kg', 5), 45);
  assert.equal(pesoBajado(20, 'kg', 5), 15);
  assert.equal(pesoBajado(100, 'kg'), 90);
  assert.equal(pesoConTope(20, 25, 'kg', 5), 25); // la máquina va de 5 en 5: el tope no deja 22,5
  assert.equal(pesoConTope(100, 110, 'kg', 2.5), 105);
  const m = alSalto({ peso: 37.5, unidad: 'kg', texto: '37,5 kg × 12-15' }, { peso: '50' }, 5);
  assert.deepEqual([m.peso, m.texto], [35, '35 kg × 12-15']);
  assert.equal(alSalto({ peso: 49, unidad: 'kg', texto: '' }, { peso: '50' }, 5).peso, 45); // bajar baja al menos un salto
  assert.equal(alSalto({ peso: 4.5, unidad: 'discos', texto: '' }, { peso: '5' }, 0.5).peso, 4.5);
});

test('📈 doble progresión: 12 11 10 → 12 12 12 con el mismo peso es avanzar', () => {
  const h = [pt(1, 80, '10 9 8'), pt(2, 80, '11 10 9'), pt(3, 80, '12 11 10'), pt(4, 80, '12 12 12')];
  assert.equal(estancamiento(h).semanas, 0);
  assert.equal(nivelEstancamiento(h).nivel, 0);
  assert.deepEqual([mejorSerie({ peso: '80', reps: '12 11 10' }).total, mejorSerie({ peso: '80', reps: '12 11 10' }).n], [33, 3]);
  // Menos series no cuenta como más reps
  assert.equal(estancamiento([pt(1, 80, '12 12 12'), pt(2, 80, '12 12')]).semanas, 1);
});

test('📶 niveles: alerta, posible, estancado y bajando', () => {
  const igual = (n) => Array.from({ length: n + 1 }, (_, k) => pt(k + 1, 80, '10 10 10'));
  assert.equal(nivelEstancamiento(igual(2)).nivel, 1);
  assert.equal(nivelEstancamiento(igual(3)).nivel, 2);
  assert.equal(nivelEstancamiento(igual(5)).nivel, 3);
  assert.equal(nivelEstancamiento([pt(1, 80, '12 12 12'), pt(2, 80, '8 8 8'), pt(3, 80, '8 7 7')]).nivel, 4);
  assert.equal(nivelEstancamiento([]), null);
});

test('🤸 historial de peso corporal compara reps, no el 1RM del peso del día', () => {
  const rutina = [{ id: 'd', ejercicios: [{ id: 'e', nombre: 'Dominadas', filas: [{ ...tres, id: 'f', unidad: 'reps' }] }] }];
  const semanas = { 1: { f: { peso: '80', reps: '8 8 8' } }, 2: { f: { peso: '78', reps: '9 8 8' } } };
  const h = historial(semanas, rutina, rutina[0].ejercicios[0], 0);
  assert.equal(h.every((p) => p.corporal), true);
  assert.equal(estancamiento(h).semanas, 0); // bajó el peso del cuerpo pero sumó reps: avanzó
});

test('🔋 RIR serie por serie, compatible con el RIR viejo', () => {
  const reg = { reps: '10 9 8' };
  ponerRir(reg, 2);
  assert.deepEqual([reg.rirs, reg.rir], [[null, null, 2], 2]);
  ponerRir(reg, 3, 0);
  assert.deepEqual(reg.rirs, [3, null, 2]);
  assert.equal(rirDeSerie(reg, 0), 3);
  ponerRir(reg, 2, 2); // el mismo número se queda: no puede quedar vacío
  assert.deepEqual([reg.rirs, reg.rir], [[3, null, 2], 2]);
  reg.reps = '10'; recortarRirs(reg);
  assert.deepEqual(reg.rirs, [3]);
  assert.equal(rirDeSerie({ reps: '10 9', rir: 1 }, 1), 1); // registro viejo: vale para la última
  assert.equal(rirDeSerie({ reps: '10 9', rir: 1 }, 0), null);
  // La meta usa la reserva de la serie más floja
  assert.equal(metaSesion(tres, { peso: '80', reps: '10 10 9', rirs: [1, 1, 3] }).texto, '80 kg × 10 10 11');
  assert.equal(metaSesion(tres, { peso: '80', reps: '10 10 9', rirs: [1, 1, 1] }).texto, '80 kg × 10 10 10');
  // Serie de más más floja: la meta sigue en 3 series y usa la reserva de esa serie. Al tope en todas, sí sube; si una se quedó, no.
  const deMas = metaSesion(tres, { peso: '80', reps: '10 10 10 9', rirs: [1, 1, 1, 3] });
  assert.equal(deMas.texto, '80 kg × 10 10 11');
  assert.equal(deMas.series.length, 3);
  assert.equal(deMas.sube, false);
  assert.equal(metaSesion(tres, { peso: '80', reps: '12 12 12 11' }).sube, false);
  assert.equal(metaSesion(tres, { peso: '80', reps: '12 12 12 12' }).sube, true);
  assert.equal(metaSesion(top, { peso: '100', reps: '7 5' }).texto, '100 kg × 6');
});

test('🎯 una sola voz: si la meta sube, el veredicto no baja', () => {
  const h = [pt(1, 5, '8'), pt(2, 5, '7'), pt(3, 5, '8'), pt(4, 5, '7'), pt(5, 5, '8'), pt(6, 5, '8')];
  assert.equal(veredicto({ fila: top, hist: h, meta: {} }).tipo, 'baja');
  assert.notEqual(veredicto({ fila: top, hist: h, meta: { sube: true } }).tipo, 'baja');
  const ult = { peso: '100', unidad: 'kg', reps: '8' }, meta = metaSesion(top, ult, { paso: 2.5 });
  const d = decisionEjercicio({ fila: top, ult, meta, ver: { tipo: 'baja', peso: 90, texto: 'x', mismo: {} }, hist: h });
  assert.equal(d.accion, 'sube');
  assert.deepEqual([d.peso, d.pesoAntes, d.diferencia, d.pct], [102.5, 100, 2.5, 2.5]);
});

test('🎯 decisión: sube, suma reps, mantén, baja, descarga y cuidado', () => {
  const ult = { peso: '80', unidad: 'kg', reps: '12 12 12', rir: 2 }, hist = [pt(1, 80, '10 10 10'), pt(2, 80, '11 11 11'), pt(3, 80, '12 12 12')];
  const sube = decisionEjercicio({ fila: tres, ult, meta: metaSesion(tres, ult, { paso: 2.5 }), hist });
  assert.deepEqual([sube.accion, sube.peso, sube.confianza, sube.reps.min, sube.rir.min, sube.descanso], ['sube', 82.5, 'alta', 8, 1, 120]);
  assert.ok(sube.porque && sube.planB && sube.factores.length >= 2);
  const u2 = { peso: '80', unidad: 'kg', reps: '10 10 9' };
  assert.equal(decisionEjercicio({ fila: tres, ult: u2, meta: metaSesion(tres, u2), hist }).accion, 'reps');
  const baja = decisionEjercicio({ fila: tres, ult: u2, meta: metaSesion(tres, u2), ver: { tipo: 'baja', peso: 72.5, texto: 'Baja 10 %', mismo: {} }, hist });
  assert.deepEqual([baja.accion, baja.peso, baja.texto], ['baja', 72.5, '72,5 kg × 8-12']);
  assert.equal(decisionEjercicio({ fila: tres, ult: u2, meta: { ...metaSesion(tres, u2), descarga: true }, hist }).accion, 'descarga');
  assert.equal(decisionEjercicio({ fila: tres, ult: u2, meta: { ...metaSesion(tres, u2), plan: 'codo' }, hist }).accion, 'cuidado');
  assert.equal(decisionEjercicio({ fila: tres, ult: u2, meta: { ...metaSesion(tres, u2), cuidado: { nivel: 'amarillo' } }, hist }).accion, 'cuidado');
  assert.equal(decisionEjercicio({ fila: tres, ult: u2, meta: { ...metaSesion(tres, u2), plan: 'rodilla', vuelta: true }, hist }).accion, 'vuelta');
});

test('⚪ sin historial: no inventa un peso', () => {
  const d = decisionEjercicio({ fila: tres, ult: null, meta: null, hist: [] });
  assert.deepEqual([d.accion, d.peso, d.confianza], ['sinDatos', null, 'baja']);
  assert.match(d.porque, /8-12 reps/);
  assert.equal(decisionEjercicio({ fila: { ...tres, unidad: 's' } }), null);
  // Sin RIR baja la confianza
  const ult = { peso: '80', unidad: 'kg', reps: '10 10 10' };
  assert.equal(decisionEjercicio({ fila: tres, ult, meta: metaSesion(tres, ult), hist: [pt(1, 80, '9 9 9'), pt(2, 80, '10 10 10'), pt(3, 80, '10 10 10')] }).confianza, 'media');
});

test('🧱 top set y back-off se deciden cada uno con lo suyo', () => {
  const uTop = { peso: '100', unidad: 'kg', reps: '8', rir: 1 }, uBack = { peso: '85', unidad: 'kg', reps: '10 9' };
  const dt = decisionEjercicio({ fila: top, ult: uTop, meta: metaSesion(top, uTop, { paso: 2.5 }), hist: [] });
  const db = decisionEjercicio({ fila: back, ult: uBack, meta: metaSesion(back, uBack, { paso: 2.5 }), hist: [] });
  assert.deepEqual([dt.accion, dt.peso], ['sube', 102.5]);
  assert.deepEqual([db.accion, db.peso, db.texto], ['reps', 85, '85 kg × 10 10']);
});

test('🤸 veredicto con peso corporal no pide bajar peso', () => {
  const h = [pt(1, 78, '8'), pt(2, 78, '7'), pt(3, 78, '8'), pt(4, 78, '7'), pt(5, 78, '8'), pt(6, 78, '7')];
  const v = veredicto({ fila: top, hist: h, meta: {}, corporal: true });
  assert.equal(v.tipo, 'igual');
  assert.match(v.texto, /el peso no se toca/);
});

test('🔁 siguiente serie: más reps si sobraron, descanso si quedaste corto; nunca cambia el peso a mitad', () => {
  const s = siguienteSerie({ fila: tres, reg: { peso: '80', reps: '14', rirs: [3], rir: 3 } });
  assert.equal(s.tipo, 'mas');
  assert.match(s.texto, /82,5 kg/);
  assert.equal(s.peso, undefined);
  const c = siguienteSerie({ fila: tres, reg: { peso: '80', reps: '5', rir: 0 } });
  assert.equal(c.tipo, 'descansa');
  assert.match(c.texto, /77,5 kg/);
  assert.equal(siguienteSerie({ fila: tres, reg: { peso: '80', reps: '9' } }), null); // sin RIR no opina
  assert.equal(siguienteSerie({ fila: tres, reg: { peso: '80', reps: '10 8', rir: 1 } }), null); // bajada normal
  assert.equal(siguienteSerie({ fila: tres, reg: { peso: '80', reps: '12 12 12', rir: 3 } }), null); // ya terminó
  assert.doesNotMatch(siguienteSerie({ fila: tres, reg: { peso: '78', reps: '5', rir: 0 }, corporal: true }).texto, /prueba/);
});

test('📸 lo recomendado contra lo hecho', () => {
  const foto = fotoDecision({ accion: 'reps', peso: 80, seriesMeta: [10, 10, 11] });
  assert.deepEqual(foto.reps, [10, 10, 11]);
  assert.equal(cumplimiento({ peso: '80', reps: '10 10 11', meta: foto }, tres).estado, 'cumplido');
  assert.equal(cumplimiento({ peso: '80', reps: '10 10 11 8', meta: foto }, tres).estado, 'pasado');
  assert.equal(cumplimiento({ peso: '80', reps: '11 10 11', meta: foto }, tres).estado, 'pasado');
  assert.equal(cumplimiento({ peso: '80', reps: '10 9 9', meta: foto }, tres).estado, 'debajo');
  assert.equal(cumplimiento({ peso: '75', reps: '10 10 11', meta: foto }, tres).estado, 'otroPeso');
  assert.equal(cumplimiento({ peso: '80', reps: '10' }, tres), null);
  assert.equal(fotoDecision({ accion: 'sinDatos', peso: null }), null);
  const r = resumenCumplimiento([{ c: { estado: 'cumplido' } }, { c: { estado: 'pasado' } }, { c: { estado: 'debajo' } }, { c: null }]);
  assert.deepEqual([r.total, r.cumplidos, r.pasados, r.debajo], [3, 2, 1, 1]);
});

test('🏋️ al tope de la máquina no pide más peso: menos descanso y un plan B', () => {
  const fila = { tipo: 'Series', series: 3, min: 10, max: 15, descanso: 105 };
  const meta = aplicarTope(
    { sube: true, peso: 136.5, unidad: 'kg', reps: 10, texto: '136,5 kg × 10', motivo: 'sube' },
    { id: 'p', nombre: 'Elevaciones de pantorrilla' },
    {},
    fila,
  );
  const ult = { peso: '134', unidad: 'kg', reps: '15 15 15', rir: 2, rirs: [2, 2, 2] };
  const d = decisionEjercicio({ fila, ult, meta, hist: [] });
  assert.notEqual(d.accion, 'sube');
  assert.equal(d.peso, 134);
  assert.equal(d.descanso, 90);
  assert.match(d.porque, /1:30/);
  assert.match(d.planB, /1:15/);
  assert.equal(d.topeMaquina.metodo, 'descanso');
  // Sin tope, la subida de siempre no cambia
  const sube = decisionEjercicio({ fila: tres, ult: { peso: '80', unidad: 'kg', reps: '12 12 12', rir: 2 }, meta: metaSesion(tres, { peso: '80', unidad: 'kg', reps: '12 12 12', rir: 2 }, { paso: 2.5 }), hist: [] });
  assert.equal(sube.topeMaquina, null);
  assert.equal(sube.descanso, 120);
});

test('⚡ rápido con historiales largos', () => {
  const h = Array.from({ length: 500 }, (_, k) => pt(k + 1, 80 + (k % 7), '10 9 8'));
  const t = Date.now();
  for (let k = 0; k < 20; k++) nivelEstancamiento(h);
  assert.ok(Date.now() - t < 200, 'tardó ' + (Date.now() - t) + ' ms');
});

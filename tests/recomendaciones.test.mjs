import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sincronizar, aplicar, posponer, ignorar, evaluar, aciertos, metricaDe, base } from '../src/recomendaciones.js';
import { decisionesDe } from '../src/motor.js';
import { sumarDias } from '../src/fechas.js';

const HOY = '2026-12-03';
const d = (id, impacto = 2) => ({ id, impacto, titulo: 'T ' + id, porque: 'P', ir: '#gym' });
const vacio = () => ({ rutina: [], semanas: {}, dias: {}, config: {} });

test('tipo base', () => {
  assert.equal(base('cuidar-codo'), 'cuidar');
  assert.equal(base('carga-rodilla'), 'carga');
  assert.equal(base('peso-rapido'), 'peso-rapido');
  assert.equal(base('proteina'), 'proteina');
});

test('sincronizar: crea una por decisión (sin la fase), no duplica y quita las que ya no salen', () => {
  const est = vacio();
  assert.equal(sincronizar(est, [d('proteina'), d('sueno'), d('fase', 1)], HOY), true);
  assert.deepEqual(est.recomendaciones.map((r) => r.tipo), ['proteina', 'sueno']);
  assert.equal(sincronizar(est, [d('proteina'), d('sueno')], HOY), false);
  sincronizar(est, [d('proteina')], sumarDias(HOY, 1));
  assert.deepEqual(est.recomendaciones.map((r) => r.tipo), ['proteina']);
});

test('posponer 7 días e ignorar 14', () => {
  const est = vacio();
  sincronizar(est, [d('proteina'), d('sueno')], HOY);
  const [p, s] = est.recomendaciones;
  posponer(est, p.id, HOY);
  ignorar(est, s.id, HOY);
  sincronizar(est, [d('proteina'), d('sueno')], sumarDias(HOY, 3));
  assert.equal(est.recomendaciones.length, 2, 'no crea otras mientras están pospuesta o ignorada');
  sincronizar(est, [d('proteina'), d('sueno')], sumarDias(HOY, 7));
  assert.equal(p.estado, 'nueva', 'la pospuesta vuelve a los 7 días');
  sincronizar(est, [d('proteina'), d('sueno')], sumarDias(HOY, 14));
  assert.equal(est.recomendaciones.filter((r) => r.tipo === 'sueno').length, 2, 'la ignorada vuelve como nueva a los 14 días');
});

test('evaluar: funcionó si la cifra va hacia donde debe; sin medir si falta el dato', () => {
  const est = vacio();
  sincronizar(est, [d('proteina'), d('cuidar-codo'), d('descarga')], HOY);
  const [p, c, x] = est.recomendaciones;
  aplicar(est, p.id, HOY, 1.3);
  aplicar(est, c.id, HOY, 3);
  aplicar(est, x.id, HOY, null);
  assert.deepEqual(evaluar(est, sumarDias(HOY, 13), () => 0), [], 'antes de 14 días no mide');
  const medir = (t) => ({ proteina: 1.2, 'cuidar-codo': 0 }[t] ?? null);
  assert.equal(evaluar(est, sumarDias(HOY, 14), medir).length, 3);
  assert.equal(p.resultado, 'no');
  assert.equal(c.resultado, 'funciono');
  assert.equal(x.resultado, 'sin-medir');
  assert.deepEqual(aciertos(est), { proteina: 0.33, cuidar: 0.67 });
});

test('metricaDe: molestias de la zona en 14 días y proteína de la fase', () => {
  const est = vacio();
  est.dias[sumarDias(HOY, -2)] = { molestias: { 'Curl': 1 }, molestiaZona: { 'Curl': 'codo' } };
  assert.equal(metricaDe(est, 'cuidar-codo', HOY), 1);
  assert.equal(metricaDe(est, 'proteina', HOY, { fase: { gkg: 1.456 } }), 1.46);
  assert.equal(metricaDe(est, 'descarga', HOY), null);
});

test('el motor desempata las de igual impacto por lo que te ha funcionado', () => {
  const est = vacio();
  for (let i = 0; i < 7; i++) est.dias[sumarDias(HOY, -i)] = { sueno: { acoste: '01:00', levante: '06:00' } };
  est.dias[sumarDias(HOY, -2)].molestias = { 'Curl': 1 }; est.dias[sumarDias(HOY, -2)].molestiaZona = { 'Curl': 'codo' };
  est.dias[sumarDias(HOY, -9)] = { molestias: { 'Curl': 1 }, molestiaZona: { 'Curl': 'codo' } };
  const perfil = { sensibles: [{ zona: 'codo', veces: 2 }], sueno: 5, gkg: null, estancados: [], ventanaDias: 28 };
  const ids = (pesos) => decisionesDe(est, HOY, perfil, { pesos }).map((x) => x.id);
  assert.deepEqual(ids({ sueno: 0.9, cuidar: 0.2 }), ['sueno', 'cuidar-codo']);
  assert.deepEqual(ids({ sueno: 0.2, cuidar: 0.9 }), ['cuidar-codo', 'sueno']);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aplicarTope, esMaquina, planBMaquina, planBSiguiente, topeConocido, topeDe } from '../src/maquinas-tope.js';

const fila = { min: 10, max: 15, descanso: 105 };
const meta = { sube: true, peso: 136.5, unidad: 'kg', reps: 10, texto: '136,5 kg × 10', motivo: 'sube' };

test('🏋️ topes conocidos y qué cuenta como máquina', () => {
  assert.equal(topeConocido('Elevaciones de pantorrilla'), 134);
  assert.equal(topeConocido('Extensión de cuádriceps'), 134);
  assert.equal(topeConocido('Máquina laterales'), 91);
  assert.equal(topeConocido('Apertura pecho máquina'), 134);
  assert.equal(topeConocido('Press plano (barra/máquina)'), null);
  assert.equal(esMaquina('Press plano (barra/máquina)'), false);
  assert.equal(esMaquina('Prensa'), true);
  assert.equal(esMaquina('Elevaciones de pantorrilla'), true);
});

test('🏋️ por encima del tope no sube: mismo peso y menos descanso', () => {
  const ej = { id: 'p', nombre: 'Elevaciones de pantorrilla' };
  const out = aplicarTope(meta, ej, {}, fila);
  assert.equal(out.sube, false);
  assert.equal(out.peso, 134);
  assert.match(out.texto, /134 kg × 10-15/);
  assert.match(out.motivo, /1:30/);
  assert.match(out.motivo, /1:45/);
  assert.equal(out.topeMaquina.descanso, 90);
  assert.equal(aplicarTope({ ...meta, peso: 120 }, ej, {}, fila).sube, true);
  assert.equal(topeDe(ej, { p: 0 }), null);
  assert.equal(aplicarTope(meta, ej, { p: 0 }, fila).peso, 136.5);
});

test('🏋️ con el descanso ya corto, el plan B es bajar lento', () => {
  const p = planBMaquina(91, 'kg', 60);
  assert.equal(p.metodo, 'lento');
  assert.match(p.texto, /3 segundos/);
  assert.match(planBSiguiente(p), /otra forma/);
  const corto = planBMaquina(134, 'kg', 105);
  assert.equal(corto.descanso, 90);
  assert.match(planBSiguiente(corto), /1:15/);
});

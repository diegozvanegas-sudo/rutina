import { test } from 'node:test';
import assert from 'node:assert/strict';
import { correrMotor, decisionesDe, perfilDe, ritmoFuerza, huella } from '../src/motor.js';
import { lunesDe, sumarDias, semanaDe } from '../src/fechas.js';

const HOY = '2026-12-03', SEM = semanaDe(HOY);
const rutina = () => [{ id: 'd1', nombre: 'Pierna', ejercicios: [
  { id: 'a', nombre: 'Sentadilla', musculo: 'Cuádriceps', filas: [{ id: 'a-1', tipo: 'Top', series: 1, min: 4, max: 7 }] },
  { id: 'b', nombre: 'Press francés', musculo: 'Tríceps', filas: [{ id: 'b-1', tipo: 'Series', series: 2, min: 8, max: 12 }] },
] }];
const vacio = () => ({ rutina: rutina(), semanas: {}, dias: {}, config: {} });

test('sin datos: no inventa decisiones (solo la fase si se la dan)', () => {
  const r = correrMotor(vacio(), HOY);
  assert.deepEqual(r.decisiones, []);
  assert.equal(r.perfil.ritmoFuerza, null);
  assert.equal(r.perfil.sueno, null);
  const f = correrMotor(vacio(), HOY, { fase: { fase: 'corte', tope: 1, gkg: null } });
  assert.deepEqual(f.decisiones.map((d) => d.id), ['fase']);
});

test('poca proteína, poco sueño y peso que baja muy rápido salen primero', () => {
  const est = vacio();
  for (let i = 0; i < 7; i++) est.dias[sumarDias(HOY, -i)] = { sueno: { horas: 5.5 } };
  const fase = { fase: 'corte', tope: 1, gkg: 1.2, peso: 80, ritmo: -1.2 };
  const r = correrMotor(est, HOY, { fase });
  const ids = r.decisiones.map((d) => d.id);
  assert.ok(ids.includes('proteina'));
  assert.ok(ids.includes('peso-rapido'));
  assert.equal(r.decisiones[0].impacto, 3);
  assert.equal(ids[ids.length - 1], 'fase');
  assert.match(r.decisiones.find((d) => d.id === 'proteina').porque, /144 g/);
});

test('articulación que se queja seguido pide su ejercicio de cuidado hasta 3 veces', () => {
  const est = vacio();
  est.dias[sumarDias(HOY, -2)] = { molestias: { 'Press francés': 1 } };
  est.dias[sumarDias(HOY, -9)] = { molestias: { 'Press francés': 2 } };
  const p = perfilDe(est, HOY);
  assert.deepEqual(p.sensibles, [{ zona: 'codo', veces: 2 }]);
  const d = decisionesDe(est, HOY, p).find((x) => x.id === 'cuidar-codo');
  assert.match(d.titulo, /Cuida el codo/);
  assert.match(d.porque, /llevas 0/);
  const lunes = sumarDias(HOY, 1 - 4); // jueves → lunes
  for (let k = 0; k < 3; k++) (est.dias[sumarDias(lunes, k)] ??= {}).cuidado = ['codo'];
  assert.equal(decisionesDe(est, HOY, perfilDe(est, HOY)).find((x) => x.id === 'cuidar-codo'), undefined);
});

test('ritmo de fuerza: mediana del cambio semanal del 1RM', () => {
  const est = vacio();
  for (let k = 0; k < 4; k++) est.semanas[SEM - 4 + k] = { 'a-1': { peso: String(100 + 2.5 * k), unidad: 'kg', reps: '5' } };
  const r = ritmoFuerza(est, SEM);
  assert.equal(r.ejercicios.length, 1);
  assert.ok(r.mediana > 0.02 && r.mediana < 0.03, String(r.mediana));
});

test('la huella no cambia con la hora ni el equipo (no se guarda de más)', () => {
  const a = correrMotor(vacio(), HOY, { hora: 1, equipo: '💻 PC' }), b = correrMotor(vacio(), HOY, { hora: 2, equipo: '📱 Celular' });
  assert.equal(huella(a), huella(b));
  assert.notEqual(huella(a), huella(correrMotor(vacio(), HOY, { completo: true })));
  assert.equal(lunesDe(SEM) <= HOY, true);
});

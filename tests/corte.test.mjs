import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALIMENTOS, PLANES, CONFIG_DIETA } from '../src/datos_dieta.js';
import { totalPlan, macrosPorKg } from '../src/dieta.js';
import { CORTE, macrosCorte, planCorte, empezarCorte, terminarCorte, estadoCorte, promedioSemana, planMini, empezarMini, mantenimiento, seriesMini } from '../src/corte.js';
import { aplicarPlan, volverAntes } from '../src/coach.js';

const copia = (o) => JSON.parse(JSON.stringify(o));
// La dieta de partida de una cuenta (como dietaInicial de estado.js)
function dieta() {
  const d = { config: copia(CONFIG_DIETA), alimentos: copia(ALIMENTOS), planes: copia(PLANES), anterior: null };
  Object.assign(d.config, macrosPorKg(d.planes, d.alimentos, d.config.pesoBase));
  d.config.protFija = 185;
  return d;
}

test('con 87 kg: pierna ~2.150, torso ~2.000, descanso ~1.700 y fútbol ~2.400 kcal, 200 g de proteína y 57 g de grasa', () => {
  const m = macrosCorte(87);
  for (const [t, k] of [['inferior', 2150], ['superior', 2000], ['descanso', 1700], ['futbol', 2400]]) assert.ok(Math.abs(m[t].kcal - k) <= 15, t + ': ' + m[t].kcal);
  assert.equal(m.descanso.p, 200);
  assert.equal(m.descanso.g, 57);
  assert.ok(m.futbol.c > m.inferior.c && m.inferior.c > m.superior.c && m.superior.c > m.descanso.c);
});

test('la proteína nunca baja: una proteína fija mayor que 2,3 g/kg se queda; y los carbos tienen un mínimo', () => {
  assert.equal(macrosCorte(70, 185).descanso.p, 185);
  const flaco = macrosCorte(50);
  for (const t of Object.keys(CORTE.kcalKg)) assert.ok(flaco[t].c >= Math.round(CORTE.carbMinKg * 50));
});

test('planCorte recalcula los planes cerca de lo que pide cada día sin tocar la recarga', () => {
  const d = dieta(), r = planCorte(d, 87);
  const tipos = r.resultados.map(([t]) => t);
  assert.ok(!tipos.includes('recarga'));
  for (const [t, x] of r.resultados) {
    assert.ok(Math.abs(x.despues.kcal - r.objetivos[t].kcal) < 120, t + ': ' + Math.round(x.despues.kcal) + ' vs ' + r.objetivos[t].kcal);
    assert.ok(x.despues.p >= x.antes.p - 5, t + ': la proteína no baja');
  }
  assert.deepEqual(d.planes, PLANES, 'planCorte solo calcula: no cambia nada');
});

test('empezar y terminar: guarda tus macros de antes, cambia los planes y al terminar vuelven (con el peso nuevo)', () => {
  const d = dieta(), antes = copia(d.config), semanaAntes = promedioSemana(d.planes, d.alimentos);
  const r = empezarCorte(d, 87, '2026-11-22');
  assert.equal(d.corte.inicio, '2026-11-22');
  assert.equal(d.corte.fin, '2027-01-03');
  assert.deepEqual(d.corte.antes.carbKg, antes.carbKg);
  assert.equal(d.config.recarga, undefined);
  assert.equal(d.config.carbKg.recarga, antes.carbKg.recarga, 'la recarga queda igual');
  assert.equal(d.config.meta, antes.meta, 'lo demás de la configuración no se pierde');
  assert.equal(d.anterior, null);
  assert.ok(r.resultados.length >= 4);
  const semanaCorte = promedioSemana(d.planes, d.alimentos);
  assert.ok(semanaCorte < semanaAntes, semanaCorte + ' < ' + semanaAntes);
  assert.ok(Math.abs(totalPlan(d.planes.descanso, d.alimentos).kcal - 1700) < 120);

  const fin = terminarCorte(d, 84);
  assert.equal(d.corte, undefined);
  assert.equal(fin.fue.inicio, '2026-11-22');
  assert.deepEqual(d.config.carbKg, antes.carbKg);
  assert.equal(d.config.protFija, 185);
  assert.equal(d.config.pesoBase, 84);
  assert.equal(terminarCorte(d, 84), null, 'sin corte no hace nada');
});

test('estadoCorte: semana, días que faltan, kg bajados y cuándo se pasa de las 6 semanas', () => {
  const d = dieta();
  assert.equal(estadoCorte(d, '2026-11-22', 87), null);
  empezarCorte(d, 87, '2026-11-01');
  const e = estadoCorte(d, '2026-11-22', 85.4);
  assert.equal(e.semana, 4);
  assert.equal(e.faltan, 21);
  assert.equal(e.bajado, 1.6);
  assert.equal(e.vencido, false);
  const tarde = estadoCorte(d, '2026-12-20', null);
  assert.equal(tarde.vencido, true);
  assert.equal(tarde.semana, 6);
  assert.equal(tarde.bajado, null);
});

// ---------- ⚡ Minicut ----------
test('minicut con 91 kg: las kcal de cada día, 175 g o más de proteína y la recarga como un descanso', () => {
  const d = dieta(), antes = copia(d), r = planMini(d, 91), k = Object.fromEntries(r.resultados);
  for (const [t, kcal] of [['descanso', 1705], ['recarga', 1705], ['superior', 1918], ['inferior', 2038], ['futbol', 2294]]) {
    assert.ok(Math.abs(k[t].despues.kcal - kcal) <= 5, t + ': ' + k[t].despues.kcal);
    assert.ok(k[t].despues.p >= 175, t + ' proteína: ' + k[t].despues.p);
  }
  assert.equal(r.disponible, true);
  assert.deepEqual(d, antes, 'planMini solo calcula');
});

test('minicut: con otro peso cambian las cantidades; con poco peso no se ofrece ni se puede empezar', () => {
  const k = (peso) => Object.fromEntries(planMini(dieta(), peso).resultados).superior.despues.kcal;
  assert.ok(k(75) < k(91) && k(91) < k(105));
  const d = dieta(), antes = copia(d);
  assert.equal(planMini(d, 50).disponible, false);
  assert.equal(empezarMini(d, 50, '2027-01-01'), null);
  assert.deepEqual(d, antes);
});

test('minicut: empezar y terminar devuelve tus comidas, tus macros y tu proteína fija', () => {
  const d = dieta();
  d.planes.descanso.comidas[0].nombre = 'Mi desayuno';
  d.planes.superior.comidas[3].items[1].cant = 300; // ajustado a mano
  const antes = copia(d);
  empezarMini(d, 91, '2027-01-01');
  assert.equal(d.corte.fin, '2027-01-22');
  assert.equal(d.planes.descanso.comidas[0].nombre, 'Desayuno');
  assert.equal(empezarMini(d, 91, '2027-01-02'), null, 'con un corte en marcha no pisa lo guardado');
  assert.deepEqual(d.corte.antes.planes, antes.planes);
  terminarCorte(d, 87);
  assert.equal(d.corte, undefined);
  assert.deepEqual(d.planes, antes.planes, 'vuelven con las mismas cantidades');
  assert.deepEqual(d.config, antes.config);
});

test('minicut: un alimento borrado vuelve, y un plan que no existe no se crea', () => {
  const d = dieta();
  d.alimentos = d.alimentos.filter((a) => a.id !== 'platano');
  delete d.planes.futbol; delete d.planes.recarga;
  empezarMini(d, 91, '2027-01-01');
  assert.ok(d.alimentos.some((a) => a.id === 'platano'));
  assert.equal(d.planes.futbol, undefined);
  terminarCorte(d, 88);
  assert.deepEqual(Object.keys(d.planes).sort(), ['descanso', 'inferior', 'superior']);
  assert.equal(planMini({ ...dieta(), planes: {} }, 91).disponible, false);
});

test('minicut: dura 21 días, y las series y el mantenimiento', () => {
  const d = dieta();
  empezarMini(d, 91, '2027-01-01');
  const a = estadoCorte(d, '2027-01-01', 91), z = estadoCorte(d, '2027-01-21', 89);
  assert.deepEqual([a.mini, a.dia, a.semana, a.semanas, a.faltan], [true, 1, 1, 3, 21]);
  assert.deepEqual([z.semana, z.faltan, z.bajado, z.vencido], [3, 1, 2, false]);
  assert.equal(estadoCorte(d, '2027-01-22', 89).vencido, true);
  assert.equal(mantenimiento(91), 2500);
  assert.deepEqual([5, 4, 3, 2, 1].map(seriesMini), [3, 3, 2, 2, 1]);
});

test('minicut y plan del entrenador: en cualquier orden, tus comidas no se pierden', () => {
  const suyo = { nombre: 'Del entrenador', comidas: [{ nombre: 'Único', items: [{ alimento: 'arroz', cant: 90 }] }] };
  const a = { id: 'x', plan_version: 1, plan: { rutina: [], dieta: { planes: { descanso: suyo } } } };
  const nuevo = () => ({ rutina: [], dieta: dieta() }), mios = dieta().planes;
  // Plan del entrenador → minicut → volver a lo de antes → terminar
  let e = nuevo();
  aplicarPlan(e, a); empezarMini(e.dieta, 91, '2027-01-01'); volverAntes(e);
  assert.equal(e.dieta.planes.descanso.comidas.length, 4, 'sigue el minicut');
  terminarCorte(e.dieta, 89);
  assert.deepEqual(e.dieta.planes, mios);
  // Minicut → plan del entrenador → terminar (queda el suyo) → volver a lo de antes
  e = nuevo();
  empezarMini(e.dieta, 91, '2027-01-01'); aplicarPlan(e, a);
  assert.notDeepEqual(e.dieta.planes.descanso, suyo, 'durante el minicut no cambia las comidas');
  terminarCorte(e.dieta, 89);
  assert.deepEqual(e.dieta.planes.descanso, suyo);
  volverAntes(e);
  assert.deepEqual(e.dieta.planes, mios);
});

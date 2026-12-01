import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sumar, pocoUsadas, masUsadas, diasContando, puntaje, conFoto, ordenarPorUso, masUsadasDe, pestanasPorUso, ordenaPorUso } from '../src/uso.js';
import { idsAbajo } from '../src/barra-abajo.js';
import { colocar, restablecer } from '../src/orden.js';
import { agrupar, alternarGrupo, gruposAbiertos } from '../src/orden.js';

test('suma secciones y pestañas con la fecha', () => {
  let u = { desde: '2026-11-01', s: {}, p: {} };
  u = sumar(u, 'finanzas', 'mes', '2026-11-02');
  u = sumar(u, 'finanzas', undefined, '2026-11-03');
  assert.equal(u.s.finanzas.n, 2); assert.equal(u.s.finanzas.ultima, '2026-11-03');
  assert.deepEqual(u.p['finanzas/mes'], { n: 1, ultima: '2026-11-02', pt: 1 });
  assert.deepEqual(masUsadas(u)[0], ['finanzas', 2, '2026-11-03']);
});
test('poco usado: nada antes de 14 días contando', () => {
  const u = { desde: '2026-11-20', s: {}, p: {} };
  assert.deepEqual(pocoUsadas(['lugares'], u, '2026-11-25'), []);
  assert.equal(diasContando(u, '2026-11-25'), 5);
});
test('poco usado: lo que no se abre hace 30 días, nunca Hoy, Editar ni Ajustes', () => {
  const u = { desde: '2026-09-01', s: { gym: { n: 9, ultima: '2026-11-24' }, lugares: { n: 1, ultima: '2026-10-01' } }, p: {} };
  assert.deepEqual(pocoUsadas(['hoy', 'gym', 'lugares', 'voz', 'ajustes'], u, '2026-11-25'), ['lugares', 'voz']);
});
test('el menú manda lo poco usado al grupo 💤, menos la sección abierta', () => {
  const items = [{ k: 'hoy' }, { k: 'lugares' }, { k: 'voz', actual: true }];
  const g = agrupar({}, items, ['lugares', 'voz']);
  assert.deepEqual(g.map((x) => [x.g, x.items.map((i) => i.k)]), [['dia', ['hoy']], ['mente', ['voz']], ['poco', ['lugares']]]);
});
test('el grupo 💤 se abre y se cierra', () => {
  const b = {};
  assert.equal(alternarGrupo(b, 'poco'), true);
  assert.ok(gruposAbiertos(b).includes('poco'));
});

// ---------- ⭐ Ordenar por uso ----------
test('el puntaje pierde la mitad cada 14 días y lo viejo sin puntaje vale sus veces', () => {
  assert.equal(puntaje({ n: 1, ultima: '2026-11-01', pt: 4 }, '2026-11-15'), 2);
  assert.equal(puntaje({ n: 6, ultima: '2026-11-15' }, '2026-11-15'), 6);
  let u = { desde: '2026-11-01', s: {}, p: {} };
  u = sumar(u, 'gym', undefined, '2026-11-01');
  u = sumar(u, 'gym', undefined, '2026-11-15');
  assert.equal(u.s.gym.pt, 1.5);
});
test('lo reciente le gana a lo que se usaba mucho antes', () => {
  const s = { finanzas: { n: 20, ultima: '2026-09-01', pt: 20 }, gym: { n: 5, ultima: '2026-11-30', pt: 5 } };
  const f = conFoto({ desde: '2026-09-01', s, p: {} }, '2026-12-01').foto;
  assert.deepEqual(ordenarPorUso(['finanzas', 'gym'], f.s), ['gym', 'finanzas']);
});
test('la foto es del día: lo que abres hoy no mueve el orden hasta mañana', () => {
  let u = conFoto({ desde: '2026-11-01', s: { gym: { n: 3, ultima: '2026-11-30', pt: 3 } }, p: {} }, '2026-12-01');
  for (let i = 0; i < 10; i++) u = sumar(u, 'dieta', undefined, '2026-12-01');
  assert.equal(conFoto(u, '2026-12-01').foto.s.dieta, undefined);
  assert.ok(conFoto(u, '2026-12-02').foto.s.dieta > 9);
});
test('Hoy siempre primero; empates y lo nunca abierto quedan como estaban', () => {
  assert.deepEqual(ordenarPorUso(['gym', 'dieta', 'hoy', 'notas', 'metas'], { metas: 3, dieta: 3, hoy: 0 }), ['hoy', 'dieta', 'metas', 'gym', 'notas']);
});
test('⭐ Lo más usado: sin Hoy, solo con puntaje de 2 o más, y nada si salen menos de 3', () => {
  assert.deepEqual(masUsadasDe(['hoy', 'gym', 'dieta'], { hoy: 9, gym: 5, dieta: 4 }), []);
  assert.deepEqual(masUsadasDe(['hoy', 'gym', 'dieta', 'metas', 'notas'], { hoy: 9, gym: 5, dieta: 4, metas: 2, notas: 1 }), ['gym', 'dieta', 'metas']);
});
test('pestañas a la vista: las más abiertas, tantas como las de siempre', () => {
  const ids = ['registrar', 'mes', 'viene', 'deudas', 'ahorro'];
  assert.deepEqual(pestanasPorUso('finanzas', ids, ['registrar', 'mes', 'viene'], {}), ['registrar', 'mes', 'viene']);
  assert.deepEqual(pestanasPorUso('finanzas', ids, ['registrar', 'mes', 'viene'], { 'finanzas/deudas': 4, 'finanzas/registrar': 2 }), ['deudas', 'registrar', 'mes']);
});
test('barra de abajo por uso: Hoy y las más abiertas; lo elegido a mano se respeta', () => {
  const disp = ['hoy', 'gym', 'dieta', 'finanzas', 'notas', 'metas'];
  assert.deepEqual(idsAbajo({}, disp), ['hoy', 'gym', 'dieta', 'finanzas']);
  assert.deepEqual(idsAbajo({}, disp, { notas: 6, metas: 3, gym: 1 }), ['hoy', 'notas', 'metas', 'gym']);
  assert.deepEqual(idsAbajo({ abajo: ['metas', 'gym'] }, disp, { notas: 6 }), ['metas', 'gym']);
});
test('el interruptor: prendido de inicio, apagado si ordenó el menú a mano, y vuelve al restablecer', () => {
  const c = {};
  assert.equal(ordenaPorUso(c), true);
  colocar(c, 'menu', 'gym', 'hoy');
  assert.equal(ordenaPorUso(c), false);
  restablecer(c, 'menu');
  assert.equal(ordenaPorUso(c), true);
  assert.equal(ordenaPorUso({ orden: { menu: ['gym'] }, barra: { porUso: true } }), true);
  assert.equal(ordenaPorUso({ orden: { menu: ['gym'] } }), false);
});

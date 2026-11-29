import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMAS, bloqueDe, periodo, marcasDe, hechos, marcar, avanceTema, basicosAlMercado, temaDe } from '../src/adulto.js';
import { e, empezarDePrueba } from '../src/estado.js';
empezarDePrueba(true);

test('contenido: 8 temas, ids únicos y lo de cada imagen', () => {
  assert.deepEqual(TEMAS.map((t) => t.id), ['hogar', 'cocinar', 'casa', 'energia', 'olvidar', 'compras', 'emergencia', 'trucos']);
  const bloques = TEMAS.flatMap((t) => t.bloques), items = bloques.flatMap((b) => b.items);
  assert.equal(new Set(bloques.map((b) => b.id)).size, bloques.length);
  assert.equal(new Set(items.map((x) => x.id)).size, items.length);
  for (const b of bloques) assert.ok(b.titulo && b.items.length && [null, 'dia', 'semana', 'mes', 'siempre'].includes(b.cada), b.id);
  assert.equal(bloqueDe('hd').items.length, 7); // rutina diaria del hogar
  assert.equal(bloqueDe('pb').items.length, 13); // básicos del mercado
  assert.equal(temaDe('nada').id, 'hogar');
});

test('periodos: el día, el lunes de la semana, el mes o siempre', () => {
  assert.equal(periodo('dia', '2026-11-28'), '2026-11-28');
  assert.equal(periodo('semana', '2026-11-28'), '2026-11-23');
  assert.equal(periodo('mes', '2026-11-28'), '2026-11');
  assert.equal(periodo('siempre', '2026-11-28'), 'siempre');
});

test('marcar: lo del día se reinicia mañana, lo de la semana sigue hasta el domingo y «lo tengo» no se reinicia', () => {
  const hd = bloqueDe('hd'), hs = bloqueDe('hs'), kc = bloqueDe('kc');
  assert.equal(marcar('hd', 'hd0', '2026-11-24'), true);
  assert.equal(marcar('hs', 'hs1', '2026-11-24'), true);
  assert.equal(marcar('kc', 'kc0', '2026-11-24'), true);
  assert.equal(hechos(hd, '2026-11-24'), 1);
  assert.equal(hechos(hd, '2026-11-25'), 0);
  assert.equal(hechos(hs, '2026-11-29'), 1);
  assert.equal(hechos(hs, '2026-11-30'), 0);
  assert.equal(hechos(kc, '2027-05-01'), 1);
  assert.equal(marcar('hd', 'hd0', '2026-11-24'), false); // tocar de nuevo lo quita
  assert.equal(marcasDe(hd, '2026-11-24').hd0, undefined);
  assert.equal(marcar('ca', 'ca0'), false); // los consejos no se marcan
  assert.equal(marcar('hd', 'no-existe'), false);
  // Avance del tema: día + semana + mes, sin «lo tengo»
  assert.deepEqual(avanceTema(TEMAS[0], '2026-11-24'), { hechas: 1, total: 20 });
  // Lo viejo (más de 40 días) se borra solo
  marcar('hd', 'hd1', '2027-02-01');
  assert.ok(!Object.keys(e().adulto.marcas).some((k) => k.startsWith('hs@2026')));
  assert.ok(Object.keys(e().adulto.marcas).includes('kc@siempre'));
});

test('compras: los básicos que no tengo pasan a la lista del mercado sin repetir', () => {
  e().compras = { lista: [{ id: 'x', tipo: 'mercado', nombre: 'arroz', hecho: false }], veces: {} };
  marcar('pb', 'pb2', '2026-11-28'); // huevos: los tengo
  const nuevos = basicosAlMercado('2026-11-28');
  assert.equal(nuevos.length, 11); // 13 − arroz (ya en la lista) − huevos (los tengo)
  assert.ok(nuevos.every((x) => x.tipo === 'mercado' && !x.hecho && x.cat));
  assert.equal(basicosAlMercado('2026-11-28').length, 0);
});

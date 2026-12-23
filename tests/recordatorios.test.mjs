// 🔔 Motor de recordatorios (src/recordatorios.js): posponer, omitir, pausar, aviso anticipado, anual por fecha,
// categoría, frecuencia, duplicados, orden, próximos 7 días, historial y estadísticas
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  estadoRecordatorio, tocaYa, rachaRecordatorio, proximaAnual, grupoDe, frecuenciaDe, yaExiste, ordenarRecordatorios,
  proximos7, historialRecordatorios, estadisticasRecordatorios, avisosDeRecordatorios, notaParaCopiar, enlaceDeNota,
} from '../src/recordatorios.js';
import * as fin from '../src/finanzas.js';

const HOY = '2026-12-10';

test('finanzas.js sigue exportando las reglas (lo que ya las importaba no se rompe)', () => {
  assert.equal(fin.estadoRecordatorio, estadoRecordatorio);
  assert.equal(fin.tocaYa, tocaYa);
});

test('pausado: nunca avisa; pospuesto: no avisa hasta la fecha y después vuelve', () => {
  const x = { cadaDias: 7, hechos: [{ fecha: '2026-12-01' }] };
  assert.equal(estadoRecordatorio(x, null, HOY).estado, 'vencido');
  const p = { ...x, pausado: true }, sp = estadoRecordatorio(p, null, HOY);
  assert.equal(sp.estado, 'pausado');
  assert.equal(sp.antes, 'vencido');
  assert.equal(tocaYa(p, sp), false);
  const q = { ...x, posponerHasta: '2026-12-13' };
  assert.equal(estadoRecordatorio(q, null, HOY).estado, 'pospuesto');
  assert.equal(tocaYa(q, estadoRecordatorio(q, null, HOY)), false);
  assert.equal(estadoRecordatorio(q, null, '2026-12-13').estado, 'vencido');
  // Posponer algo que está al día no cambia nada
  assert.equal(estadoRecordatorio({ cadaDias: 30, hechos: [{ fecha: HOY }], posponerHasta: '2026-12-20' }, null, HOY).estado, 'al-dia');
});

test('omitir corre la fecha pero no cuenta en la racha', () => {
  const x = { cadaDias: 7, hechos: [{ fecha: '2026-12-01' }, { fecha: HOY, omitido: true }] };
  assert.equal(estadoRecordatorio(x, null, HOY).estado, 'al-dia');
  assert.equal(estadoRecordatorio(x, null, HOY).proxFecha, '2026-12-17');
  const d = { diario: true, hechos: [{ fecha: '2026-12-08' }, { fecha: '2026-12-09', omitido: true }, { fecha: HOY }] };
  assert.deepEqual(rachaRecordatorio(d, HOY), { actual: 1, mejor: 1 });
});

test('aviso anticipado por recordatorio; sin él, igual que antes', () => {
  const x = { cadaMeses: 12, hechos: [{ fecha: '2026-01-20' }] }; // toca el 20 de enero: faltan 41 días
  assert.equal(estadoRecordatorio(x, null, HOY).estado, 'al-dia');
  assert.equal(estadoRecordatorio({ ...x, avisarDias: 45 }, null, HOY).estado, 'pronto');
  const m = { diaMes: 15, hechos: [] }; // faltan 5 días: con el aviso de 7, pronto; con 3, al día
  assert.equal(estadoRecordatorio(m, null, HOY).estado, 'pronto');
  assert.equal(estadoRecordatorio({ ...m, avisarDias: 3 }, null, HOY).estado, 'al-dia');
});

test('anual por fecha: el próximo, y lo hecho cerca de la fecha cuenta para ese año', () => {
  assert.equal(proximaAnual('12-20', HOY), '2026-12-20');
  assert.equal(proximaAnual('01-05', HOY), '2027-01-05');
  assert.equal(proximaAnual('02-29', '2027-01-01'), '2027-02-28');
  const x = { fechaAnual: '12-15', hechos: [] };
  assert.equal(estadoRecordatorio(x, null, HOY).estado, 'pronto');
  const hecho = { fechaAnual: '12-15', hechos: [{ fecha: '2026-12-12' }] };
  assert.equal(estadoRecordatorio(hecho, null, HOY).proxFecha, '2027-12-15');
  assert.equal(estadoRecordatorio(hecho, null, HOY).estado, 'al-dia');
});

test('los datos viejos dan el mismo estado que antes (sin campos nuevos)', () => {
  assert.equal(estadoRecordatorio({ hechos: [] }, null, HOY).estado, 'sin-dato');
  assert.equal(estadoRecordatorio({ diario: true, hechos: [] }, null, HOY).estado, 'pendiente');
  assert.equal(estadoRecordatorio({ cadaDias: 20, hechos: [{ fecha: '2026-12-01' }] }, null, HOY).estado, 'al-dia');
  assert.equal(estadoRecordatorio({ diaMes: 12, hechos: [] }, null, HOY).estado, 'pronto');
});

test('categoría: la guardada, la de la plantilla con el mismo nombre, moto si tiene vehículo; frecuencia', () => {
  assert.equal(grupoDe({ nombre: 'x', grupo: 'salud' }), 'salud');
  assert.equal(grupoDe({ nombre: 'Lavar la ropa' }), 'hogar');
  assert.equal(grupoDe({ nombre: 'Algo mío', vehiculo: 'moto' }), 'moto');
  assert.equal(grupoDe({ nombre: 'Algo mío' }), 'otros');
  assert.equal(frecuenciaDe({ diario: true }), 'diario');
  assert.equal(frecuenciaDe({ cadaKm: 2000, cadaMeses: 3 }), 'km');
  assert.equal(frecuenciaDe({ cadaDias: 7 }), 'semanal');
  assert.equal(frecuenciaDe({ diaMes: 12 }), 'mensual');
  assert.equal(frecuenciaDe({ cadaMeses: 3 }), 'meses');
  assert.equal(frecuenciaDe({ cadaMeses: 12 }), 'anual');
  assert.equal(frecuenciaDe({ fechaAnual: '05-01' }), 'anual');
  assert.equal(frecuenciaDe({}), 'sin-fecha');
});

test('duplicados sin tildes ni mayúsculas; orden con ⭐ primero dentro del estado', () => {
  const lista = [{ id: 'a', nombre: 'Cambiar sábanas' }];
  assert.equal(yaExiste(lista, 'cambiar sabanas ').id, 'a');
  assert.equal(yaExiste(lista, 'Otra cosa'), null);
  const f = (id, estado, importante, proxFecha) => ({ x: { id, importante }, s: { estado, proxFecha } });
  const orden = ordenarRecordatorios([f('a', 'al-dia', false, '2026-12-11'), f('b', 'pronto', false, '2026-12-12'), f('c', 'pronto', true, '2026-12-14'), f('d', 'vencido', false, '2026-12-01'), f('e', 'pausado', true)]);
  assert.deepEqual(orden.map((y) => y.x.id), ['d', 'c', 'b', 'a', 'e']);
});

test('próximos 7 días: recordatorios, vencidos en hoy, eventos, pagos y cumpleaños; diarios como número', () => {
  const est = {
    recordatorios: { vehiculos: [], eventos: [{ nombre: 'Concierto', fecha: '2026-12-12' }, { nombre: 'Lejos', fecha: '2027-03-01' }], lista: [
      { id: 'a', nombre: 'Uñas', cadaDias: 7, hechos: [{ fecha: '2026-12-06' }] },
      { id: 'b', nombre: 'Baño', cadaDias: 7, hechos: [{ fecha: '2026-11-25' }] },
      { id: 'c', nombre: 'Gastos', diario: true, hechos: [] },
      { id: 'd', nombre: 'Pausado', cadaDias: 7, hechos: [{ fecha: '2026-12-06' }], pausado: true },
    ] },
    finanzas: { fijos: [], deudas: [], prestamos: [], movimientos: [] },
    circulo: [{ nombre: 'Mamá', cumple: '12-14' }],
  };
  const { dias, diarios } = proximos7(est, HOY);
  assert.equal(dias.length, 7);
  assert.equal(diarios, 1);
  assert.deepEqual(dias[0].cosas.map((c) => [c.nombre, c.vencido]), [['Baño', true]]);
  assert.deepEqual(dias[2].cosas.map((c) => c.nombre), ['Concierto']);
  assert.deepEqual(dias[3].cosas.map((c) => c.nombre), ['Uñas']);
  assert.deepEqual(dias[4].cosas.map((c) => c.nombre), ['Cumpleaños de Mamá']);
});

test('historial: hechos, omitidos y pospuestos, lo más nuevo primero', () => {
  const h = historialRecordatorios([
    { id: 'a', nombre: 'Uñas', hechos: [{ fecha: '2026-12-01', costo: 0 }, { fecha: '2026-12-08', omitido: true }], registro: [{ fecha: '2026-12-05', tipo: 'pospuesto', hasta: '2026-12-08' }] },
    { id: 'b', nombre: 'Aceite', vehiculo: 'moto', hechos: [{ fecha: '2026-12-03', km: 12000, costo: 45000 }] },
  ]);
  assert.deepEqual(h.map((f) => [f.fecha, f.tipo]), [['2026-12-08', 'omitido'], ['2026-12-05', 'pospuesto'], ['2026-12-03', 'hecho'], ['2026-12-01', 'hecho']]);
  assert.equal(h[2].costo, 45000);
  assert.equal(h[2].grupo, 'moto');
});

test('estadísticas: con datos reales y solo «suficiente» con 2 semanas de registros', () => {
  const vacio = estadisticasRecordatorios({ lista: [], vehiculos: [] }, HOY);
  assert.equal(vacio.suficiente, false);
  assert.equal(vacio.mes.diarios, null);
  const rec = { vehiculos: [], lista: [
    { id: 'g', nombre: 'Gastos', diario: true, hechos: ['2026-11-20', '2026-12-08', '2026-12-09', '2026-12-10'].map((fecha) => ({ fecha })) },
    { id: 'l', nombre: 'Lavar la ropa', cadaDias: 7, hechos: [{ fecha: '2026-11-01' }] },
    { id: 's', nombre: 'Barrer o trapear el piso', cadaDias: 7, hechos: [] },
    { id: 'b', nombre: 'Organizar las superficies', cadaDias: 7, hechos: [{ fecha: '2026-12-05', omitido: true }] },
  ] };
  const e = estadisticasRecordatorios(rec, HOY);
  assert.equal(e.suficiente, true);
  assert.equal(e.semana.hechos, 3);
  assert.equal(e.semana.omitidos, 1);
  assert.equal(e.semana.diarios, 43); // 3 de 7 días
  assert.equal(e.vencidos, 1);
  assert.equal(e.descuidada.grupo, 'hogar');
  assert.equal(e.serie.length, 8);
  assert.equal(e.serie[7], 3);
  assert.ok(e.sugerencias[0].includes('Rutina del hogar'));
});

test('pausados no van al calendario', () => {
  const av = avisosDeRecordatorios({ lista: [{ id: 'a', nombre: 'x', diario: true, hora: '09:00', pausado: true, hechos: [] }] }, HOY);
  assert.equal(av.length, 0);
});

test('se copia la nota larga o un enlace; una nota corta no', () => {
  assert.equal(notaParaCopiar(''), '');
  assert.equal(notaParaCopiar('   '), '');
  assert.equal(notaParaCopiar('vaso'), '');
  assert.equal(notaParaCopiar('x'.repeat(60)), '');
  const larga = 'x'.repeat(61);
  assert.equal(notaParaCopiar('  ' + larga + '  '), larga);
  const url = 'https://docs.google.com/forms/d/e/abc/viewform?usp=pp_url';
  assert.equal(notaParaCopiar(url), url);
  assert.equal(enlaceDeNota(url), url);
  assert.equal(enlaceDeNota('  ' + url + '  '), url);
  assert.equal(enlaceDeNota('vaso'), '');
  assert.equal(enlaceDeNota('mira ' + url), '');
  assert.equal(enlaceDeNota('javascript:alert(1)'), '');
});

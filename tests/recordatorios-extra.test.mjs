// 🔔 Recordatorios: ventana de «Pronto» al programar, racha, repartir los sin registro, avisos con hora (app y calendario)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estadoRecordatorio, rachaRecordatorio, repartirInicios, avisosDeRecordatorios, recordatoriosParaAvisar } from '../src/finanzas.js';
import { calendarioIcs } from '../src/registro.js';

test('con «empieza», lo semanal sale Pronto solo 2 días antes; lo mensual sigue con 14', () => {
  const semanal = { cadaDias: 7, empieza: '2026-12-15', hechos: [] };
  assert.equal(estadoRecordatorio(semanal, null, '2026-12-10').estado, 'programado');
  assert.equal(estadoRecordatorio(semanal, null, '2026-12-13').estado, 'pronto');
  const hipoteca = { diaMes: 12, empieza: '2026-12-20', hechos: [] };
  assert.equal(estadoRecordatorio(hipoteca, null, '2026-12-10').estado, 'pronto');
});

test('racha: días seguidos hasta hoy o ayer, y la mejor', () => {
  const h = (...f) => ({ hechos: f.map((fecha) => ({ fecha })) });
  assert.deepEqual(rachaRecordatorio(h('2026-12-01', '2026-12-02', '2026-12-03', '2026-12-08', '2026-12-09', '2026-12-10'), '2026-12-10'), { actual: 3, mejor: 3 });
  assert.deepEqual(rachaRecordatorio(h('2026-12-08', '2026-12-09'), '2026-12-10'), { actual: 2, mejor: 2 }); // hoy aún no
  assert.deepEqual(rachaRecordatorio(h('2026-12-01', '2026-12-02'), '2026-12-10'), { actual: 0, mejor: 2 });
  assert.deepEqual(rachaRecordatorio({ hechos: [] }, '2026-12-10'), { actual: 0, mejor: 0 });
});

test('repartir: los semanales en los próximos 7 días y los mensuales en los próximos 30, sin caer todos el mismo día', () => {
  const sem = Array.from({ length: 8 }, (_, k) => ({ id: 's' + k, cadaDias: 7 }));
  const mes = Array.from({ length: 8 }, (_, k) => ({ id: 'm' + k, cadaMeses: 1 }));
  const plan = repartirInicios([...sem, ...mes], '2026-12-10');
  assert.equal(plan.length, 16);
  const fechasSem = plan.filter(({ x }) => x.cadaDias).map((p) => p.empieza), fechasMes = plan.filter(({ x }) => x.cadaMeses).map((p) => p.empieza);
  assert.ok(fechasSem.every((f) => f > '2026-12-10' && f <= '2026-12-17'));
  assert.ok(new Set(fechasSem).size >= 7);
  assert.ok(fechasMes.every((f) => f > '2026-12-10' && f <= '2027-01-09'));
  assert.equal(new Set(fechasMes).size, 8);
});

test('avisos al calendario: diario, día fijo del mes y la próxima fecha; sin hora no van', () => {
  const rec = { vehiculos: [], lista: [
    { id: 'a', nombre: 'Anotar gastos', diario: true, hora: '21:00', hechos: [] },
    { id: 'b', nombre: 'Hipoteca', diaMes: 12, hora: '08:00', hechos: [] },
    { id: 'c', nombre: 'Motilada', cadaDias: 20, hora: '10:00', hechos: [{ fecha: '2026-12-01' }] },
    { id: 'd', nombre: 'Sin hora', diario: true, hechos: [] },
  ] };
  const av = avisosDeRecordatorios(rec, '2026-12-10');
  assert.deepEqual(av.map((a) => a.id), ['rec-a', 'rec-b', 'rec-c']);
  assert.equal(av[1].diaMes, 12);
  assert.equal(av[2].fecha, '2026-12-21');
  const ics = calendarioIcs({}, '2026-12-10', av);
  assert.match(ics, /UID:rutina-rec-a@rutina[\s\S]*?RRULE:FREQ=DAILY/);
  assert.match(ics, /DTSTART:20261212T080000\r\nDURATION:PT10M\r\nRRULE:FREQ=MONTHLY;BYMONTHDAY=12/);
  assert.match(ics, /DTSTART:20261221T100000\r\nDURATION:PT10M\r\nSUMMARY/); // un solo aviso, sin repetir
  // Día fijo que ya pasó este mes: empieza el mes que viene
  assert.match(calendarioIcs({}, '2026-12-20', [av[1]]), /DTSTART:20270112T080000/);
});

test('aviso en la app: solo los que tocan hoy y ya pasó su hora', () => {
  const rec = { vehiculos: [], lista: [
    { id: 'a', nombre: 'Gastos', diario: true, hora: '21:00', hechos: [] },
    { id: 'b', nombre: 'Hecho', diario: true, hora: '08:00', hechos: [{ fecha: '2026-12-10' }] },
  ] };
  assert.deepEqual(recordatoriosParaAvisar(rec, new Date(2026, 11, 10, 20, 0)).map((x) => x.id), []);
  assert.deepEqual(recordatoriosParaAvisar(rec, new Date(2026, 11, 10, 21, 5)).map((x) => x.id), ['a']);
});

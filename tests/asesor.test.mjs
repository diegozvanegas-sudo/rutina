import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FINANZAS } from '../src/datos_finanzas.js';
import { promptAsesor, INSTRUCCIONES_ASESOR, opcionesAsesor, TEMAS_ASESOR } from '../src/asesor.js';

const HOY = '2026-12-04';
function ejemplo() {
  const fin = FINANZAS();
  fin.deudas = [{ id: 'lb', nombre: 'Libre inversión', saldo: 5000000, tasa: 2, cuota: 500000, dia: 15 }];
  fin.movimientos = [
    { id: 'a', fecha: '2026-11-03', tipo: 'gasto', monto: 300000, categoria: 'comida', metodo: 'debito' },
    { id: 'b', fecha: '2026-11-01', tipo: 'ingreso', monto: 3000000, categoria: 'salario', metodo: 'debito' },
    { id: 'c', fecha: '2026-10-05', tipo: 'gasto', monto: 500000, categoria: 'comida', metodo: 'debito' },
    { id: 'd', fecha: '2026-10-01', tipo: 'ingreso', monto: 3000000, categoria: 'salario', metodo: 'debito' },
  ];
  return fin;
}

test('el prompt trae las instrucciones del asesor y los meses con datos', () => {
  const r = promptAsesor(ejemplo(), HOY);
  assert.ok(r.texto.startsWith(INSTRUCCIONES_ASESOR));
  assert.equal(r.meses, 2);
  assert.match(r.texto, /2026-11 \| \$ 3\.000\.000 \| \$ 300\.000/);
  assert.match(r.texto, /Promedio al mes: ingresos \$ 3\.000\.000, gastos \$ 400\.000/);
  assert.match(r.texto, /Préstamo o crédito «Libre inversión»: saldo \$ 5\.000\.000, tasa 2 % mensual \(26,8 % E\.A\.\)/);
  assert.match(r.texto, /Patrimonio neto/);
});

test('sin perfil pide edad, riesgo y metas; con perfil los manda', () => {
  const fin = ejemplo();
  let r = promptAsesor(fin, HOY);
  assert.deepEqual(r.faltan, ['tu edad', 'tu perfil de riesgo', 'tus metas']);
  assert.match(r.texto, /Pregúntamelo antes/);
  fin.asesor = { edad: '30', riesgo: 'moderado', largo: 'Casa propia', tema: 'deudas' };
  r = promptAsesor(fin, HOY);
  assert.deepEqual(r.faltan, []);
  assert.match(r.texto, /Perfil de riesgo: Moderado/);
  assert.match(r.texto, /largo plazo \(más de 5 años\): Casa propia/);
  assert.ok(r.texto.includes(TEMAS_ASESOR.deudas.foco));
});

test('sin movimientos dice que faltan ingresos y gastos', () => {
  const fin = FINANZAS();
  const r = promptAsesor(fin, HOY);
  assert.equal(r.meses, 0);
  assert.ok(r.faltan.some((x) => x.includes('ingresos y gastos')));
});

test('opciones por defecto y las instrucciones propias mandan', () => {
  const fin = FINANZAS();
  assert.equal(opcionesAsesor(fin).tema, 'todo');
  fin.asesor = { tema: 'nada', instrucciones: 'Sé breve.' };
  assert.equal(opcionesAsesor(fin).tema, 'todo');
  assert.ok(promptAsesor(fin, HOY).texto.startsWith('Sé breve.'));
});

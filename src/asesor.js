// 🧑‍💼 Asesor financiero: arma el prompt de un asesor financiero personal (educación, presupuesto, ahorro, deudas, inversión y
// patrimonio) con los datos de Finanzas de los últimos 3 meses, el patrimonio, las deudas, las metas y tu perfil (riesgo, edad,
// metas a corto/mediano/largo plazo). Se elige un tema (plan completo o una de las opciones) y se copia o se pregunta aquí.
// Lo que eliges se guarda en finanzas.asesor. Sin nombre ni correo.
import { iso } from './fechas.js';
import { mesDe, sumarMeses, pesos, resumenMes, mesesParaPagar, valorMeta, objetivoMeta, patrimonio, gastoPromedio } from './finanzas.js';
import { tipoDeuda, TIPOS_DEUDA } from './deudas.js';

export const INSTRUCCIONES_ASESOR = `Actúa como un asesor financiero profesional especializado en educación financiera, planificación económica y gestión inteligente del dinero. Tu misión es ayudarme a organizar mis finanzas, controlar mis gastos, ahorrar más dinero y desarrollar estrategias para construir patrimonio. Vivo en Colombia; los montos están en pesos colombianos (COP).

Con la información financiera que te doy abajo, haz lo siguiente:
1. Analiza mis ingresos mensuales y gastos habituales.
2. Identifica gastos innecesarios y oportunidades de ahorro.
3. Diseña un presupuesto mensual adaptado a mi situación.
4. Calcula mi capacidad real de ahorro.
5. Crea estrategias para reducir y eliminar deudas.
6. Explícame cómo funcionan los intereses simples y compuestos (con mis propias deudas o ahorros como ejemplo).
7. Identifica alternativas de inversión según mi perfil de riesgo.
8. Diseña un plan financiero con objetivos a corto, mediano y largo plazo.

Reglas importantes:
- No inventes cifras ni rendimientos.
- Explica los riesgos de cada alternativa.
- No prometas ganancias garantizadas.
- Diferencia rentabilidad bruta y neta (impuestos, comisiones, inflación).
- Justifica tus recomendaciones con cálculos claros.
- Si falta información, pregunta antes de sacar conclusiones.

Al finalizar, entrega un plan de acción organizado, con cantidades, porcentajes, plazos y objetivos medibles.

Habla de manera sencilla y profesional, como un asesor financiero que quiere enseñarme a tomar mejores decisiones con mi dinero.`;

// Los temas: 'todo' es el plan completo; los demás le piden a la IA que se centre en uno
export const TEMAS_ASESOR = {
  todo: { icono: '🧭', nombre: 'Plan completo', foco: '' },
  ahorro: { icono: '🐷', nombre: 'Plan de ahorro mensual', foco: 'Plan de ahorro mensual: cuánto puedo ahorrar de verdad cada mes, de dónde sale y en qué orden (fondo de emergencia, metas, inversión).' },
  deudas: { icono: '💳', nombre: 'Salir de deudas', foco: 'Estrategias para salir de deudas: compara avalancha y bola de nieve con mis deudas reales, mes a mes, y dime cuál me conviene y cuándo quedo libre.' },
  inversion: { icono: '📈', nombre: 'Planificar inversiones', foco: 'Planificación de inversiones: qué alternativas existen en Colombia para mi perfil de riesgo (CDT, fondos, acciones, etc.), cuándo tiene sentido empezar y con cuánto.' },
  rentabilidad: { icono: '🧮', nombre: 'Análisis de rentabilidad', foco: 'Análisis de rentabilidad: compara opciones con rentabilidad bruta vs. neta (impuestos, comisiones e inflación) y frente al costo de mis deudas.' },
  patrimonio: { icono: '🏛️', nombre: 'Construir patrimonio', foco: 'Construcción de patrimonio: cómo pasar de mi patrimonio neto actual a uno mayor, con metas a 1, 5 y 10 años.' },
  educacion: { icono: '🎓', nombre: 'Educación desde cero', foco: 'Educación financiera desde cero: enséñame los conceptos básicos (presupuesto, interés simple y compuesto, inflación, riesgo, diversificación) usando mis propios números como ejemplo, paso a paso.' },
};
export const RIESGOS = { conservador: 'Conservador (no quiero perder plata)', moderado: 'Moderado (acepto algo de riesgo)', arriesgado: 'Arriesgado (acepto subidas y bajadas fuertes)' };

export const instruccionesAsesor = (fin) => (fin.asesor && fin.asesor.instrucciones && fin.asesor.instrucciones.trim()) || INSTRUCCIONES_ASESOR;

// Lo que se elige en la pestaña
export function opcionesAsesor(fin) {
  const a = fin.asesor || {};
  return { tema: TEMAS_ASESOR[a.tema] ? a.tema : 'todo', riesgo: RIESGOS[a.riesgo] ? a.riesgo : '', edad: a.edad || '', corto: a.corto || '', mediano: a.mediano || '', largo: a.largo || '', notas: a.notas || '' };
}

const pct = (x) => Math.round(x * 100) + ' %';

/** El prompt completo (instrucciones + tema + datos). Devuelve { texto, meses, faltan } */
export function promptAsesor(fin, hoy = iso(), op = opcionesAsesor(fin)) {
  const L = [instruccionesAsesor(fin)];
  const tema = TEMAS_ASESOR[op.tema] || TEMAS_ASESOR.todo;
  if (tema.foco) L.push('', '## En esta conversación céntrate en', tema.foco, 'Si para eso necesitas algo de los 8 puntos de arriba, úsalo; lo demás déjalo para después.');
  L.push('', '---', '', '# Mi información financiera (al ' + hoy + ')');

  // Mi perfil
  const faltan = [];
  const perfil = [];
  if (op.edad) perfil.push('- Edad: ' + op.edad); else faltan.push('tu edad');
  if (op.riesgo) perfil.push('- Perfil de riesgo: ' + RIESGOS[op.riesgo]); else faltan.push('tu perfil de riesgo');
  if (op.corto) perfil.push('- Meta a corto plazo (menos de 1 año): ' + op.corto.trim());
  if (op.mediano) perfil.push('- Meta a mediano plazo (1 a 5 años): ' + op.mediano.trim());
  if (op.largo) perfil.push('- Meta a largo plazo (más de 5 años): ' + op.largo.trim());
  if (!op.corto && !op.mediano && !op.largo) faltan.push('tus metas');
  if (op.notas) perfil.push('- Más sobre mí: ' + op.notas.trim());
  if (perfil.length) L.push('', '## Mi perfil', ...perfil);

  // Los últimos 3 meses completos con datos, más el actual
  const filas = [];
  for (let i = 1; i <= 12 && filas.length < 3; i++) {
    const m = mesDe(sumarMeses(hoy.slice(0, 8) + '01', -i)), r = resumenMes(fin, m, hoy);
    if (r.ingresos || r.gastos) filas.push([m, r]);
  }
  const cats = fin.categorias.gasto;
  if (filas.length) {
    L.push('', '## Ingresos y gastos de los últimos ' + filas.length + ' meses completos', 'Mes | Ingresos | Gastos | Ahorro | Abonos a deudas | % ahorrado');
    for (const [m, r] of filas) L.push([m, pesos(r.ingresos), pesos(r.gastos), pesos(r.ahorro), pesos(r.abonoDeudas), r.tasaAhorro == null ? '—' : pct(r.tasaAhorro)].join(' | '));
    const n = filas.length, prom = (k) => filas.reduce((s, [, r]) => s + r[k], 0) / n;
    L.push('- Promedio al mes: ingresos ' + pesos(prom('ingresos')) + ', gastos ' + pesos(prom('gastos')) + ', ahorro ' + pesos(prom('ahorro')));
    // Gasto habitual por categoría (promedio), de mayor a menor
    const suma = {};
    for (const [, r] of filas) for (const [c, v] of Object.entries(r.porCategoria)) suma[c] = (suma[c] || 0) + v;
    const orden = Object.entries(suma).sort((a, b) => b[1] - a[1]);
    if (orden.length) {
      L.push('', '## Gasto habitual por categoría (promedio al mes)', 'Categoría | Tipo | Promedio | Tope en mi presupuesto');
      for (const [id, v] of orden) {
        const c = cats.find((x) => x.id === id) || { nombre: id, icono: '' };
        L.push([(c.icono ? c.icono + ' ' : '') + c.nombre, c.grupo === 'necesidad' ? 'necesidad' : 'deseo', pesos(v / n), c.presupuesto ? pesos(c.presupuesto) : 'sin tope'].join(' | '));
      }
    }
  } else faltan.push('tus ingresos y gastos (anótalos en ➕ Registrar o súbelos en 🏦 Extracto)');

  const actual = resumenMes(fin, mesDe(hoy), hoy);
  if (actual.ingresos || actual.gastos) L.push('', '## Este mes (va hasta el ' + Number(hoy.slice(8, 10)) + ')', '- Ingresos: ' + pesos(actual.ingresos) + ' · Gastos: ' + pesos(actual.gastos) + (actual.proyeccion ? ' · Gasto proyectado al cierre: ' + pesos(actual.proyeccion) : ''));

  const fijos = fin.fijos || [];
  if (fijos.length) {
    L.push('', '## Ingresos y pagos fijos de cada mes');
    for (const f of fijos) L.push('- ' + (f.tipo === 'ingreso' ? 'Ingreso' : 'Pago') + ': ' + f.nombre + ' ' + pesos(f.monto));
  }

  const deudas = (fin.deudas || []).filter((d) => d.saldo > 0);
  if (deudas.length) {
    L.push('', '## Deudas', 'Tasa: la mensual (la E.A. entre paréntesis).');
    for (const d of deudas) {
      const meses = mesesParaPagar(d.saldo, d.tasa || 0, d.cuota || 0), ea = d.tasa ? Math.round((Math.pow(1 + d.tasa / 100, 12) - 1) * 1000) / 10 : 0;
      L.push('- ' + TIPOS_DEUDA[tipoDeuda(d)].nombre + ' «' + d.nombre + '»: saldo ' + pesos(d.saldo) + ', tasa ' + (d.tasa || 0) + ' % mensual (' + String(ea).replace('.', ',') + ' % E.A.), cuota ' + pesos(d.cuota || 0) +
        ', ' + (meses === Infinity ? 'con esa cuota no se paga nunca' : meses ? 'faltan ' + meses + ' meses' : 'pagada'));
    }
  }

  const metas = (fin.metas || []).map((m) => ({ ...m, lleva: valorMeta(fin, m), meta: objetivoMeta(fin, m, hoy) })).filter((m) => m.lleva || m.objetivo);
  if (metas.length) {
    L.push('', '## Ahorros y metas');
    for (const m of metas) L.push('- ' + m.nombre + ': llevo ' + pesos(m.lleva) + (m.meta ? ' de ' + pesos(m.meta) : ''));
  }

  const p = patrimonio(fin), gp = gastoPromedio(fin, hoy);
  L.push('', '## Patrimonio', '- Ahorros: ' + pesos(p.ahorro) + ' · En cuentas: ' + pesos(p.cuentas) + ' · Me deben: ' + pesos(p.porCobrar) + ' · Deudas: ' + pesos(p.deudas), '- Patrimonio neto: ' + pesos(p.neto));
  if (gp > 0) L.push('- Mis ahorros cubren ' + String(Math.round(((p.ahorro + p.cuentas) / gp) * 10) / 10).replace('.', ',') + ' meses de gasto (gasto promedio ' + pesos(gp) + ' al mes)');

  if (faltan.length) L.push('', '## Lo que todavía no te di', 'Me falta contarte: ' + faltan.join(', ') + '. Pregúntamelo antes de sacar conclusiones que dependan de eso.');
  return { texto: L.join('\n'), meses: filas.length, faltan };
}

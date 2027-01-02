// 📋 Resumen de una semana del gym (en 📊 Resumen): cada ejercicio con lo que hiciste esa semana contra la anterior
// (⬆️ subió peso, ➕ más reps, ➖ igual, ⬇️ bajó), cuántos entrenos llevas en ese peso y qué hacer la próxima con la doble
// progresión (sube un salto solo cuando todas las series llegan al tope del rango). Más totales y un texto para copiar.
// Sin DOM, para probarlo. Lo pinta GymResumenSemana.tsx.
import { historial, records, registrosDeFila, mejorSerie, repsValidas, numero, formatoPeso, repsDe, esCorporal, pasoDe } from './gym.js';
import { mismoPeso, veredicto } from './veredicto.js';

export const CAMBIOS = {
  sube: { icono: '⬆️', texto: 'Subió peso' },
  reps: { icono: '➕', texto: 'Más reps' },
  igual: { icono: '➖', texto: 'Igual' },
  menos: { icono: '🔽', texto: 'Menos reps' },
  baja: { icono: '⬇️', texto: 'Bajó peso' },
  nuevo: { icono: '🆕', texto: 'Primera vez' },
};

// ¿Cómo le fue esta semana contra la anterior? Primero el peso; con el mismo peso, las reps en total (doble progresión)
// mini: en el ⚡ minicut hay menos series a propósito: se compara la mejor serie, no el total
export function comparar(ahora, antes, mini = false) {
  if (!ahora) return null;
  if (!antes) return 'nuevo';
  if (ahora.peso > antes.peso) return 'sube';
  if (ahora.peso < antes.peso) return 'baja';
  const a = mini ? ahora.reps : ahora.total ?? ahora.reps, b = mini ? antes.reps : antes.total ?? antes.reps;
  return a > b ? 'reps' : a < b ? 'menos' : 'igual';
}

// Qué hacer la próxima vez: ⬆️ un salto si todas las series llegaron al tope; si no, el veredicto (baja / cambia / mantén)
export function proxima({ fila, reps = [], hist = [], paso = 2.5, corporal = false, unidad = 'kg', peso = null }) {
  if (!fila || !reps.length) return null;
  if (fila.mini) return { tipo: 'mantener', icono: '⚡', texto: 'Minicut: mismo peso' + (peso != null && !corporal ? ' (' + formatoPeso(peso) + ' ' + unidad + ')' : '') + ', sin subir y con 2-3 en reserva.' };
  const tope = Number(fila.max) || Number(fila.min) || 0, completas = reps.length >= Number(fila.series || 1);
  if (tope && completas && reps.every((r) => r >= tope)) {
    return corporal
      ? { tipo: 'sube', icono: '⬆️', texto: 'Llegaste a ' + tope + ' en todas: pasa a una variante más difícil o suma 1 serie.' }
      : { tipo: 'sube', icono: '⬆️', texto: 'Sube a ' + formatoPeso(peso + paso) + ' ' + unidad + ' (+' + formatoPeso(paso) + ') y vuelve a ' + (fila.min || tope) + ' reps.' };
  }
  const v = veredicto({ fila, hist, paso, corporal });
  if (v && (v.tipo === 'baja' || v.tipo === 'igual')) return { tipo: v.tipo, icono: v.icono, texto: v.titulo + ': ' + v.texto };
  const falta = tope ? reps.filter((r) => r < tope).length : 0;
  return { tipo: 'mantener', icono: '➖', texto: 'Mismo peso' + (peso != null && !corporal ? ' (' + formatoPeso(peso) + ' ' + unidad + ')' : '') + ': suma reps hasta ' + tope + (falta ? ' en ' + (falta === reps.length ? 'todas las series' : 'las ' + falta + ' series que faltan') : '') + '.' };
}

// La mejor serie (de más 1RM) del ejercicio esa semana, con el registro de donde sale
function mejorDeSemana(regs) {
  let mejor = null;
  for (const r of regs) { const m = mejorSerie(r); if (m && (!mejor || m.rm > mejor.m.rm)) mejor = { m, r }; }
  return mejor;
}

// rutina: la de esa semana; todas: la misma con los ＋ días extra de cualquier semana (para comparar con lo de antes); semanas: e().semanas; esDescarga(n): si esa semana fue de descarga; filaEn(f): la fila con las series de esa semana (src/descarga.js filaDe)
export function resumenSemanaGym({ rutina = [], todas = rutina, semanas = {}, sem, esDescarga = () => false, filaEn = (f) => f }) {
  const regsSem = semanas[sem] || {}, descarga = esDescarga(sem);
  // Para comparar: las semanas de descarga no cuentan (menos series a propósito), salvo la que se mira
  const base = {};
  for (const k of Object.keys(semanas)) if (Number(k) === sem || !esDescarga(Number(k))) base[k] = semanas[k];
  const vistos = new Set(), filas = [];
  let kg = 0, series = 0;
  for (const d of rutina) {
    for (const ej of d.ejercicios || []) {
      (ej.filas || []).forEach((f, i) => {
        for (const r of registrosDeFila(regsSem, f)) {
          const p = numero(r.peso), rs = repsDe(r.reps);
          series += rs.length;
          if (p != null && (r.unidad || 'kg') === 'kg') kg += p * rs.reduce((a, b) => a + b, 0);
        }
        if (ej.calentamiento || f.unidad === 's') return;
        const clave = ej.nombre + '|' + i;
        if (vistos.has(clave)) return;
        // El mismo ejercicio en dos días (pierna A y B) se junta, como en el historial
        const pares = rutina.flatMap((x) => (x.ejercicios || []).filter((y) => y.nombre === ej.nombre && y.filas && y.filas[i]).map((y) => y.filas[i]));
        const mejor = mejorDeSemana(pares.flatMap((pf) => registrosDeFila(regsSem, pf)));
        if (!mejor) return;
        vistos.add(clave);
        const hist = historial(base, todas, ej, i, sem), ahora = hist.length && hist[hist.length - 1].semana === sem ? hist[hist.length - 1] : null;
        const previos = ahora ? hist.slice(0, -1) : hist, antes = previos.length ? previos[previos.length - 1] : null;
        const corporal = esCorporal(ej), unidad = mejor.m.unidad, reps = repsValidas(mejor.r);
        const cambio = descarga ? 'descarga' : comparar(mejor.m, antes, !!filaEn(f).mini);
        const record = !descarga && records(hist).some((x) => x.semana === sem);
        const mp = mismoPeso(hist);
        filas.push({
          id: f.id, nombre: ej.nombre, dia: d.nombre, tipo: ej.filas.length > 1 ? f.tipo : '', esquema: f.esquema || '',
          peso: mejor.m.peso, unidad, reps, antes: antes ? { peso: antes.peso, reps: antes.reps, total: antes.total, semana: antes.semana } : null,
          cambio, record, entrenosIgual: mp && mp.peso === mejor.m.peso ? mp.entrenos : 1,
          proxima: descarga ? { tipo: 'descarga', icono: '🔻', texto: 'Fue descarga: la próxima vuelve a tu peso de antes, sin subir todavía.' }
            : proxima({ fila: filaEn(f), reps, hist, paso: pasoDe(ej, unidad), corporal, unidad, peso: mejor.m.peso }),
        });
      });
    }
  }
  const cuenta = (t) => filas.filter((x) => x.cambio === t).length;
  return {
    sem, descarga, filas, series, kg: Math.round(kg),
    mejoran: cuenta('sube') + cuenta('reps'), iguales: cuenta('igual'), empeoran: cuenta('menos') + cuenta('baja'),
    records: filas.filter((x) => x.record).length, suben: filas.filter((x) => x.proxima && x.proxima.tipo === 'sube').length,
  };
}

const lineaPeso = (x) => (x.unidad === 'kg' || x.unidad === 'discos' ? formatoPeso(x.peso) + ' ' + x.unidad + ' × ' : '') + x.reps.join(' ');

// 📋 Texto para copiar (WhatsApp o el entrenador)
export function textoResumen(r) {
  if (!r || !r.filas.length) return '';
  const l = ['🏋️ Semana ' + r.sem + (r.descarga ? ' (🔻 descarga)' : ''),
    r.series + ' series · ' + r.kg.toLocaleString('es-CO') + ' kg movidos' + (r.descarga ? '' : ' · ' + r.mejoran + ' mejoran, ' + r.iguales + ' igual, ' + r.empeoran + ' bajan') + (r.records ? ' · 🏆 ' + r.records + ' récord' + (r.records > 1 ? 's' : '') : ''), ''];
  for (const x of r.filas) {
    const c = CAMBIOS[x.cambio];
    l.push((c ? c.icono + ' ' : '') + x.nombre + (x.tipo ? ' (' + x.tipo + ')' : '') + ': ' + lineaPeso(x) + (x.antes ? ' · antes ' + formatoPeso(x.antes.peso) + ' × ' + x.antes.reps : '') + (x.record ? ' 🏆' : ''));
    if (x.proxima) l.push('   → ' + x.proxima.texto);
  }
  return l.join('\n');
}
export { lineaPeso };

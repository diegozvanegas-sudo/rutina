// ⚖️ Veredicto de cada ejercicio: ⬆️ sube, ➖ mantén, ⚠️ llevas N entrenos igual o ⬇️ baja 10 %, con cuánto llevas en ese
// peso y tu último peso sin dolor. Sin DOM, para probarlo. Lo pinta GymDia.tsx debajo de «🎯 Hoy».
// hist: historial(...) del ejercicio hasta la semana anterior ({ semana, peso, reps, rm, unidad }), de gym.js
import { estancamiento, formatoPeso } from './gym.js';

export const BAJA = 0.1;          // ⬇️ 10 % menos
export const BAJA_ENTRENOS = 5;   // 5 entrenos o más sin superar la marca → bajar y volver a subir
const redondear = (n, paso) => Math.round(n / paso) * paso;
// paso: el salto del equipo (src/gym.js pasoDe); sin él, 2,5 kg. Nunca un peso que no existe en la máquina
export const pesoBajado = (peso, unidad, paso = 2.5) => (unidad === 'discos' ? Math.max(0.5, redondear(peso * (1 - BAJA), 0.5))
  : Math.max(0, Math.min(peso - paso, Math.round(redondear(peso * (1 - BAJA), paso) * 100) / 100)));

// Cuántos entrenos seguidos (los últimos) llevas con el mismo peso: { peso, unidad, entrenos, desde }
export function mismoPeso(hist) {
  if (!hist || !hist.length) return null;
  const ult = hist[hist.length - 1];
  let k = hist.length - 1;
  while (k > 0 && hist[k - 1].peso === ult.peso && hist[k - 1].semana > 0) k--;
  return { peso: ult.peso, unidad: ult.unidad, entrenos: hist.length - k, desde: hist[k].semana };
}

// El peso más reciente que no dolió: dolorDe(semana) → dolor máximo de ese ejercicio esa semana (0-10, null sin dato).
// Sin dato cuenta como sin dolor (quien no siente nada no lo anota); más de `tope` no vale
export function pesoSinDolor(hist, dolorDe, tope = 2) {
  for (let k = (hist || []).length - 1; k >= 0; k--) {
    const d = dolorDe(hist[k].semana);
    if (d == null || d <= tope) return hist[k];
  }
  return null;
}

// fila: { min, max }; meta: la de metaDe (sube / plan); rir: reps en reserva del último; paso: salto del equipo;
// corporal: con tu peso no se baja el peso (se cambia el rango o el descanso)
export function veredicto({ fila, hist, meta = null, rir = null, paso = 2.5, corporal = false }) {
  if (!fila || fila.unidad === 's' || !hist || hist.length < 2) return null;
  const mp = mismoPeso(hist), est = estancamiento(hist), u = mp.unidad || 'kg';
  const enPeso = formatoPeso(mp.peso) + ' ' + u + (mp.entrenos >= 2 ? ' hace ' + mp.entrenos + ' entrenos' : ' desde el último');
  const ultimos = hist.slice(-2).filter((p) => p.semana > 0);
  const bajoMin = ultimos.length === 2 && ultimos.every((p) => Number(p.reps) < fila.min);
  const alFallo = rir != null && rir !== '' && Number(rir) <= 0 && est && est.estancado;
  if (meta && meta.plan) return { tipo: 'plan', icono: '🛡️', texto: enPeso, mismo: mp };
  // Si la meta de hoy sube, el veredicto no puede decir que bajes: manda la meta (una sola voz)
  if (((est && est.semanas >= BAJA_ENTRENOS) || bajoMin || alFallo) && !(meta && meta.sube)) {
    if (corporal) {
      const por = bajoMin ? 'las reps quedaron por debajo de ' + fila.min + ' dos veces' : alFallo ? 'llegas al fallo y no sube' : est.semanas + ' entrenos sin sumar reps';
      return { tipo: 'igual', icono: '⚠️', titulo: 'Cambia algo', texto: 'Con tu peso, ' + por + '. Descansa 30 s más entre series o haz una serie más con menos reps; el peso no se toca.', mismo: mp };
    }
    const p = pesoBajado(mp.peso, u, paso);
    const por = bajoMin ? 'las reps quedaron por debajo de ' + fila.min + ' dos veces' : alFallo ? 'llegas al fallo y no sube' : est.semanas + ' entrenos sin superar tu marca';
    return { tipo: 'baja', icono: '⬇️', titulo: 'Baja a ' + formatoPeso(p) + ' ' + u, peso: p, texto: enPeso + ' y ' + por + '. Baja 10 %, haz el rango completo y vuelve a subir desde ahí.', mismo: mp };
  }
  if (meta && meta.sube) return { tipo: 'sube', icono: '⬆️', titulo: 'Sube', texto: enPeso + ': ya lo dominas.', mismo: mp };
  if (est && est.estancado) return { tipo: 'igual', icono: '⚠️', titulo: est.semanas + ' entrenos igual', texto: enPeso + '. Cambia algo: otro rango de reps o una serie menos; si llega a ' + BAJA_ENTRENOS + ', baja 10 %.', mismo: mp };
  return { tipo: 'mantener', icono: '➖', titulo: 'Mantén', texto: enPeso + ': mismo peso y suma reps hasta el tope (' + fila.max + ').', mismo: mp };
}

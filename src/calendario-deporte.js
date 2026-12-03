// 📅 Calendario deportivo (📈 Progreso): el año en cuadros, un día por cuadro (columnas = semanas, filas = lunes a
// domingo). Entre más claro, más carga: series del gym (dias[f].entreno.n) más el fútbol (1 serie cada 15 min).
// El cuadro dice qué hiciste: gym, fútbol, semana de descarga, peso o medidas. Sin pantalla, para poder probarlo.
import { sumarDias, diaSemana, fechaCorta, semanaDe } from './fechas.js';
import { esDescarga } from './descarga.js';

export const TOPE = 24; // carga de un día fuerte (24 series o 6 h de fútbol) = el cuadro más claro
const LETRA = ['', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function cargaDia(d = {}) {
  const series = Number((d.entreno || {}).n) || 0, futbol = Number((d.partido || {}).minutos) || 0;
  return { series, futbol, carga: series + futbol / 15 };
}

// { semanas: [[{ v, tip, futuro? } | null × 7] × n], titulos: ['', 'dic', …], resumen: { gym, futbol, activos } }
export function calendarioDeporte(est, hoy, n = 53) {
  const dias = est.dias || {}, lunesHoy = sumarDias(hoy, 1 - diaSemana(hoy)), semanas = [], titulos = [], resumen = { gym: 0, futbol: 0, activos: 0 };
  for (let s = n - 1; s >= 0; s--) {
    const lunes = sumarDias(lunesHoy, -7 * s), sem = semanaDe(lunes), descarga = sem >= 1 && esDescarga(sem, est);
    titulos.push(Number(lunes.slice(8, 10)) <= 7 ? MES[Number(lunes.slice(5, 7)) - 1] : '');
    semanas.push(Array.from({ length: 7 }, (_, k) => {
      const f = sumarDias(lunes, k);
      if (f > hoy) return null;
      const d = dias[f] || {}, c = cargaDia(d), partes = [];
      if (c.series) { partes.push('🏋️ ' + c.series + ' series'); resumen.gym++; }
      if (c.futbol) { partes.push('⚽ ' + c.futbol + ' min'); resumen.futbol++; }
      if (descarga && c.series) partes.push('🔻 descarga');
      if (Number(d.peso) > 0) partes.push('⚖️ ' + d.peso + ' kg');
      if (d.medidas && Object.keys(d.medidas).length) partes.push('📏 medidas');
      if (c.carga) resumen.activos++;
      return { v: c.carga ? Math.max(0.15, Math.min(1, c.carga / TOPE)) : 0, tip: LETRA[k + 1] + ' ' + fechaCorta(f) + ': ' + (partes.length ? partes.join(' · ') : 'descanso') };
    }));
  }
  return { semanas, titulos, resumen };
}

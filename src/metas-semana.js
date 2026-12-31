// 🎯 Metas de la semana (lunes a domingo): cuántos días cumpliste cada cosa. Sin pantalla; la tarjeta está arriba en
// src/react/pantallas/Metas.tsx. No se anota nada aquí: se cuenta solo con lo del gym, las metas del día, la comida y el sueño.
// Guardado: config.metasSemana = { entrenos: 5, pasos: 7, …, kcal: 2100 } (solo lo que la persona cambió; 0 días = no la usa).
import { e, avanceMetas } from './estado.js';
import { iso, sumarDias, lunesDeFecha, diasEntre } from './fechas.js';
import { horasSueno } from './registro.js';

export const HORAS_SUENO = 7;
// Calorías: el día cuenta si quedó a 10 % o menos de la meta. Quedarse muy corto (o no anotar todo) no es cumplir
export const MARGEN_KCAL = 0.1;
export const METAS_SEMANA = {
  entrenos: ['🏋️', 'Entrenos de fuerza', 5], pasos: ['👟', 'Pasos', 7], calorias: ['🍽️', 'Calorías', 7],
  sueno: ['😴', 'Dormir ' + HORAS_SUENO + ' h o más', 5], agua: ['💧', 'Agua', 5], lectura: ['📖', 'Lectura', 5],
};
export const KCAL_INICIAL = 2100;

const entre = (n, min, max) => Math.min(max, Math.max(min, Math.round(n)));
/** { dias: { entrenos: 5, … }, kcal } con lo que eligió la persona y, si no, lo de siempre */
export function configSemana(config = e().config) {
  const c = config.metasSemana || {};
  return {
    dias: Object.fromEntries(Object.entries(METAS_SEMANA).map(([k, [, , n]]) => [k, Number.isFinite(c[k]) ? entre(c[k], 0, 7) : n])),
    kcal: c.kcal > 0 ? c.kcal : KCAL_INICIAL,
  };
}
export function ponerMetaSemana(config, k, n) {
  if (k !== 'kcal' && !METAS_SEMANA[k]) return false;
  if (!Number.isFinite(n) || (k === 'kcal' && n <= 0)) return false;
  (config.metasSemana ??= {})[k] = k === 'kcal' ? entre(n, 800, 6000) : entre(n, 0, 7);
  return true;
}

// Qué se cumplió en una fecha: { entrenos: true, pasos: false, … }
export function cumplidoEl(fecha, kcal = configSemana().kcal) {
  const d = e().dias[fecha];
  if (!d) return {};
  const a = avanceMetas(fecha);
  return {
    entrenos: !!d.entreno, pasos: a.partes.pasos >= 1, agua: a.partes.agua >= 1, lectura: a.partes.lectura >= 1,
    calorias: a.valores.calorias > 0 && Math.abs(a.valores.calorias - kcal) <= kcal * MARGEN_KCAL,
    sueno: (horasSueno(d.sueno) || 0) >= HORAS_SUENO,
  };
}

// La semana de `fecha` hasta ese día. estado: 'lista' · 'va' (todavía alcanza) · 'no' (ya no alcanzan los días)
export function semanaDeMetas(fecha = iso()) {
  const { dias, kcal } = configSemana(), lunes = lunesDeFecha(fecha), van = diasEntre(lunes, fecha) + 1;
  const fechas = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i)), hechos = fechas.slice(0, van).map((f) => cumplidoEl(f, kcal));
  const filas = Object.keys(METAS_SEMANA).filter((k) => dias[k] > 0).map((k) => {
    const marcas = fechas.map((_, i) => (i < van ? !!hechos[i][k] : null)), llevas = marcas.filter(Boolean).length, meta = dias[k];
    const faltan = Math.max(0, meta - llevas), quedan = 7 - van + (marcas[van - 1] ? 0 : 1); // hoy cuenta si aún no se cumplió
    return { k, icono: METAS_SEMANA[k][0], nombre: METAS_SEMANA[k][1], meta, llevas, faltan, quedan, marcas, parte: Math.min(1, llevas / meta), estado: !faltan ? 'lista' : faltan <= quedan ? 'va' : 'no' };
  });
  return { lunes, domingo: fechas[6], kcal, filas, listas: filas.filter((x) => x.estado === 'lista').length };
}

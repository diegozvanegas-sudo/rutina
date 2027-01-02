// 🎯 Metas de la semana (lunes a domingo): cuántos días cumpliste cada cosa. Sin pantalla; la tarjeta está arriba en
// src/react/pantallas/Metas.tsx. No se anota nada aquí: se cuenta solo con lo del gym, las metas del día, la comida y el sueño.
// Guardado: config.metasSemana = { entrenos: 5, pasos: 7, …, kcal: 2100 } (solo lo que la persona cambió; 0 días = no la usa).
import { e, avanceMetas, sesionesDeFecha, tipoDieta, hayFutbol } from './estado.js';
import { iso, sumarDias, lunesDeFecha, diasEntre, semanaDe } from './fechas.js';
import { kcalMini, semanaMini } from './corte.js';
import { horasSueno } from './registro.js';

export const HORAS_SUENO = 7;
// Calorías: el día cuenta si quedó a 10 % o menos de la meta. Quedarse muy corto (o no anotar todo) no es cumplir
export const MARGEN_KCAL = 0.1;
// 🚶 Inclinada: el cardio del día en Gym con estos minutos e inclinación o más
export const INCLINADA = { min: 15, incl: 5 };
export const METAS_SEMANA = {
  entrenos: ['🏋️', 'Entrenos de fuerza', 5], inclinada: ['🚶', 'Caminata inclinada', 3], pasos: ['👟', 'Pasos', 7], calorias: ['🍽️', 'Calorías', 7],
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

/** 🚶 Lo que toca ese día en el ⚡ minicut: { inclinada: '25-30 min' | null, pasosMas }. Se reparte por semanas de lunes a domingo,
 *  así no se corre al pasar los días. Lo usan la tarjeta del minicut y el cardio del Gym */
export function inclinadaDe(fecha) {
  const lunes = lunesDeFecha(fecha), semana = Array.from({ length: 7 }, (_, n) => sumarDias(lunes, n));
  const dias = semana.map((f) => { const s = sesionesDeFecha(f); return { fuerza: s.length > 0, pierna: s.some((x) => x.calentamiento === 'pierna'), futbol: hayFutbol(f), futbolManana: hayFutbol(sumarDias(f, 1)), futbolAyer: hayFutbol(sumarDias(f, -1)) }; });
  return semanaMini(dias, configSemana().dias.inclinada)[diasEntre(lunes, fecha)];
}

// El día en que se hizo cada cardio de la semana: el del cronómetro, el del entreno de esa sesión o el que le toca
function hizoInclinada(fecha) {
  const n = semanaDe(fecha), semanas = e().semanas || {}, regs = semanas[n] || {}, lunes = lunesDeFecha(fecha), semana = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  const num = (v) => Number(String(v ?? '').replace(',', '.')) || 0;
  const vale = (k, c) => k.startsWith('cardio@') && c && num(c.min) >= INCLINADA.min && num(c.incl) >= INCLINADA.incl;
  // Si abriste la semana siguiente por adelantado, el cronómetro dice qué día fue
  if (Object.entries(semanas[n + 1] || {}).some(([k, c]) => vale(k, c) && c.inicio && iso(new Date(c.inicio)) === fecha)) return true;
  return Object.entries(regs).some(([k, c]) => {
    if (!vale(k, c)) return false;
    const id = k.slice(7);
    const f = c.inicio ? iso(new Date(c.inicio)) : semana.find((x) => ((e().dias[x] || {}).entreno || {}).dia === id) || semana.find((x) => sesionesDeFecha(x).some((s) => s.id === id));
    return f === fecha;
  });
}
/** Las calorías con que se mide un día: las del minicut si ese día estabas en uno; si no, la meta de la semana */
export const kcalDelDia = (fecha, kcal = configSemana().kcal) => kcalMini(e().dieta, fecha, tipoDieta(fecha)) ?? kcal;

// Qué se cumplió en una fecha: { entrenos: true, pasos: false, … }
export function cumplidoEl(fecha, kcal = configSemana().kcal) {
  const d = e().dias[fecha], inclinada = hizoInclinada(fecha);
  if (!d) return { inclinada };
  const a = avanceMetas(fecha), toca = kcalDelDia(fecha, kcal);
  return {
    inclinada, entrenos: !!d.entreno, pasos: a.partes.pasos >= 1, agua: a.partes.agua >= 1, lectura: a.partes.lectura >= 1,
    calorias: a.valores.calorias > 0 && Math.abs(a.valores.calorias - toca) <= toca * MARGEN_KCAL,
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
  return { lunes, domingo: fechas[6], kcal, kcalHoy: kcalDelDia(fecha, kcal), mini: kcalMini(e().dieta, fecha, tipoDieta(fecha)) != null, filas, listas: filas.filter((x) => x.estado === 'lista').length };
}

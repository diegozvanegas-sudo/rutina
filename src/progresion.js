// 🎚️ Progresar sin locuras: cuántos ejercicios suben hoy según la fase de la comida (corte, mantener, volumen) y la
// proteína, cuánto puede subir uno por semana, el plan de articulaciones (✓ hecho, 3 por semana, cuándo pasar a la versión
// difícil) y la carga semanal de cada articulación con el fútbol. Sin pantalla, para poder probarlo; se usa en
// src/vistas/gym.js (metaDe), GymDia.tsx (TocaSubir), GymExtras.tsx (Cuida tus articulaciones) y GymRevision.tsx.
// Guardado (se agrega a lo de antes): dias[fecha].cuidado = ['hombro', 'codo', …] (zonas del banco hechas ese día)
import { sumarDias, lunesDe } from './fechas.js';
import { formatoPeso, repsDe, numero, baseDelPlan } from './gym.js';
import { articulacionesDe, necesitaRepsAltas, ARTICULACIONES } from './articulaciones.js';

// ---------- Fase de la comida ----------
// peso: la tendencia (promedio de 7); meta: la de Dieta → Peso; ritmo: kg por semana de las últimas semanas
export function faseNutricional({ peso = null, meta = null, ritmo = null } = {}) {
  if (meta > 0 && peso > 0) return peso > meta + 0.5 ? 'corte' : peso < meta - 0.5 ? 'volumen' : 'mantener';
  if (ritmo != null) return ritmo <= -0.15 ? 'corte' : ritmo >= 0.15 ? 'volumen' : 'mantener';
  return 'mantener';
}
export const FASES = {
  corte: { nombre: '🔥 Corte', tope: 1, texto: 'Estás bajando de peso: mantener la fuerza ya es ganar.' },
  mantener: { nombre: '⚖️ Mantenimiento', tope: 2, texto: 'Peso estable: sube poco a poco.' },
  volumen: { nombre: '🌱 Volumen', tope: 3, texto: 'Comes para crecer: es el mejor momento para subir.' },
};
export const PROTEINA_MIN = 1.6; // g por kg de peso al día
// Cuántos ejercicios pueden subir de peso hoy. gkg: proteína promedio de la semana por kg (null = sin dato)
export function topeSubidas(fase, gkg = null) {
  const base = (FASES[fase] || FASES.mantener).tope, baja = gkg != null && gkg < PROTEINA_MIN;
  return { tope: Math.max(1, base - (baja ? 1 : 0)), proteinaBaja: baja };
}

// ---------- Tope de la subida de un ejercicio ----------
export const SUBIDA_MAX = 0.05;
const SALTO_MIN = { kg: 2.5, lb: 5 };
const redondear = (n, paso) => Math.round(n / paso) * paso;
// El peso nuevo con tope: máximo +5 % por vez, pero nunca menos que el salto mínimo de disco (2,5 kg)
// paso: el salto del equipo (src/gym.js pasoDe): el tope cae en un peso que existe (múltiplo del salto, mínimo uno)
export function pesoConTope(peso, nuevo, unidad = 'kg', paso = null) {
  if (paso > 0 && unidad !== 'discos' && peso > 0 && nuevo > peso) {
    const max = Math.max(peso + paso, Math.floor((peso * (1 + SUBIDA_MAX)) / paso + 1e-9) * paso);
    return Math.min(nuevo, Math.round(max * 100) / 100);
  }
  if (!(peso > 0) || !(nuevo > peso) || !SALTO_MIN[unidad]) return nuevo;
  const max = Math.max(peso + SALTO_MIN[unidad], redondear(peso * (1 + SUBIDA_MAX), unidad === 'kg' ? 0.5 : 1));
  return Math.min(nuevo, max);
}

// ---------- Quiénes suben hoy ----------
// candidatos: [{ id, ej, pos, semanasSinSubir }] los que hoy tocaría subir. Primero los principales (no aislados de codo
// u hombro), después los que llevan más semanas sin subir y, a igualdad, el orden del día
export function elegirSubidas(candidatos, tope) {
  const peso = (c) => (necesitaRepsAltas(c.ej) ? 1 : 0);
  const orden = [...candidatos].sort((a, b) => peso(a) - peso(b) || (b.semanasSinSubir || 0) - (a.semanasSinSubir || 0) || a.pos - b.pos);
  return new Set(orden.slice(0, tope).map((c) => c.id));
}
// La meta de un ejercicio que hoy no sube: el mismo peso y una rep más en la serie más floja
// sumar: reps de más por serie (0 = repetir exactamente lo de la última vez)
export function metaSinSubir(meta, fila, ult, motivo, sumar = 1) {
  const peso = numero(ult && ult.peso);
  if (!meta || !meta.sube || peso == null) return meta;
  const u = (ult && ult.unidad) || meta.unidad || 'kg', todas = repsDe(ult.reps).filter((x) => x > 0);
  const { base: reps } = baseDelPlan((fila && fila.series) || 1, todas);
  const metas = reps.map((r) => Math.min((fila && fila.max) || r + sumar, r + sumar));
  const texto = formatoPeso(peso) + ' ' + u + ' × ' + (metas.length ? metas.join(' ') : String((fila && fila.max) || ''));
  return { ...meta, peso, unidad: u, sube: false, esperaSubir: true, series: metas, reps: metas.length ? Math.max(...metas) : meta.reps, texto, motivo };
}

// ---------- 🛡️ Plan de articulaciones ----------
export const CUIDADO_SEMANA = 3, CUIDADO_NIVEL = 6, CUIDADO_DIAS_NIVEL = 21;
const hechosEn = (est, f) => (((est.dias || {})[f] || {}).cuidado) || [];
// Cuántas veces hiciste cada zona del banco en la semana del lunes `lunes` (hasta hoy)
export function cuidadoSemana(est, lunes) {
  const out = {};
  for (let k = 0; k < 7; k++) for (const z of hechosEn(est, sumarDias(lunes, k))) out[z] = (out[z] || 0) + 1;
  return out;
}
// ¿Ya toca la versión difícil? 6 o más veces en 21 días y sin molestias en esa zona (molestias: de molestiasRecientes)
export function subirNivelCuidado(est, zona, hoy, molestias = []) {
  let n = 0;
  for (let k = 0; k < CUIDADO_DIAS_NIVEL; k++) if (hechosEn(est, sumarDias(hoy, -k)).includes(zona)) n++;
  return n >= CUIDADO_NIVEL && !molestias.some((m) => m.banco === zona || m.zona === zona || (zona === 'codo' && m.zona === 'muneca'));
}
export function alternarCuidado(dia, zona) {
  const l = (dia.cuidado ??= []), i = l.indexOf(zona);
  if (i < 0) l.push(zona); else l.splice(i, 1);
  if (!l.length) delete dia.cuidado;
  return i < 0;
}

// ---------- Carga por articulación ----------
export const CARGA_ALTA = 1.3, MIN_PROMEDIO = 4;
const FUTBOL_ZONAS = ['rodilla', 'tobillo', 'cadera'];
// Series hechas esa semana por articulación (cada ejercicio carga las de articulacionesDe) y el fútbol aparte, como
// series equivalentes estimadas (1 cada 15 minutos jugados). rutina: la de esa semana (src/rutina-versiones.js)
export function cargaSemana(est, sem, rutina) {
  const regs = (est.semanas || {})[sem] || {}, series = {}, futbol = {};
  for (const d of rutina || []) for (const ej of d.ejercicios || []) {
    if (ej.calentamiento) continue;
    const hechas = ej.filas.reduce((s, f) => s + repsDe((regs[f.id] || {}).reps).filter((x) => x > 0).length, 0);
    if (!hechas) continue;
    for (const a of articulacionesDe(ej)) series[a] = (series[a] || 0) + hechas;
  }
  const lunes = lunesDe(sem);
  let partidos = 0, minutos = 0;
  for (let k = 0; k < 7; k++) {
    const p = ((est.dias || {})[sumarDias(lunes, k)] || {}).partido;
    if (p && Number(p.minutos) > 0) { partidos++; minutos += Number(p.minutos); }
  }
  if (minutos) for (const z of FUTBOL_ZONAS) futbol[z] = Math.round(minutos / 15);
  return { series, futbol, partidos, minutos };
}
// Esta semana contra el promedio de las 4 anteriores con datos. Alerta si sube más de 30 % y hubo molestia ahí en 14 días
export function cargaArticulaciones(est, sem, rutinaDe, molestias = []) {
  const ahora = cargaSemana(est, sem, rutinaDe(sem)), previas = [];
  for (let s = sem - 1; s >= 1 && previas.length < 4; s--) {
    const c = cargaSemana(est, s, rutinaDe(s));
    if (Object.keys(c.series).length || c.minutos) previas.push(c);
  }
  const total = (c, z) => (c.series[z] || 0) + (c.futbol[z] || 0);
  const zonas = Object.keys(ARTICULACIONES).map((z) => {
    const v = total(ahora, z), prom = previas.length ? previas.reduce((s, c) => s + total(c, z), 0) / previas.length : null;
    const sube = prom != null && prom >= MIN_PROMEDIO ? v / prom - 1 : null, molestia = molestias.some((m) => m.zona === z);
    return { zona: z, series: ahora.series[z] || 0, futbol: ahora.futbol[z] || 0, total: v, prom, sube, alerta: sube != null && sube > CARGA_ALTA - 1 && molestia, molestia };
  }).filter((x) => x.total || x.prom);
  return { zonas, partidos: ahora.partidos, minutos: ahora.minutos, semanas: previas.length };
}
export function textoCarga(x) {
  const nombre = ARTICULACIONES[x.zona], f = x.futbol ? ' (+⚽ ' + x.futbol + ')' : '';
  const prom = x.prom != null ? ' · promedio ' + Math.round(x.prom) : '';
  return nombre + ': ' + x.series + ' series' + f + prom + (x.alerta ? ' ⚠️ subió ' + Math.round(x.sube * 100) + ' % y te molestó: baja series de ' + nombre.split(' ').slice(1).join(' ').toLowerCase() + ' esta semana' : '');
}

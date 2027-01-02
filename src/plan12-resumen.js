// 📆 Lo que dice el plan de 12 semanas con tus datos (sin pantalla, para poder probarlo; lo pinta GymPlan12.tsx):
// · comoVas: la semana actual del plan contra la fase (series hechas, días de gym y casa, RIR anotado, proteína) y qué hacer
// · avance: peso, cintura y fuerza desde que empezó el plan, con el peso de cada semana para la mini gráfica
// · detalleSemana: lo que toca (o tocó) en una semana cualquiera del plan, con lo que hiciste si ya pasó
import { sumarDias, semanaDe, diaSemana } from './fechas.js';
import { rutinaConExtras } from './dia-extra.js';
import { resumenSemana, historial, lineasFuerza, registrosDeFila } from './gym.js';
import { rutinaDe } from './descarga.js';
import { rutinaDeSemana } from './rutina-versiones.js';
import { pesos, tendencia, medidasDe } from './dieta.js';
import { FASES, SEMANAS_PLAN, REVISIONES, faseDe, pesoEsperado, casaHecha, semanaPlan, pruebaDeSemana } from './plan12.js';

const f1 = (n) => (Math.round(n * 10) / 10).toLocaleString('es-CO');
const prom = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
export const PROTEINA_META = 1.6;

// Fechas de la semana n del plan (7 días desde inicio + (n-1)·7) y la semana del gym en la que cae su primer día
export const fechasSemana = (p, n) => Array.from({ length: 7 }, (_, i) => sumarDias(p.inicio, (n - 1) * 7 + i));
export const semanaGymDe = (p, n) => semanaDe(sumarDias(p.inicio, (n - 1) * 7));
// '2-3' → [2, 3]
export const rangoRir = (fase) => { const n = String((fase && fase.rir) || '').match(/\d+/g)?.map(Number) || []; return n.length ? [n[0], n[n.length - 1]] : null; };
export const siguienteFase = (fase) => (fase ? FASES[FASES.findIndex((f) => f.id === fase.id) + 1] || null : null);

// Series de la rutina (sin core) en una semana del gym, días entrenados y el RIR anotado en sus series
function entrenoDe(est, sem) {
  const rutina = rutinaDeSemana(est, sem).filter((d) => d.id !== 'core'), regs = (est.semanas || {})[sem] || {};
  const r = resumenSemana(rutinaDe(rutina, sem, est), regs, (est.config || {}).objetivos);
  const rirs = rutina.flatMap((d) => d.ejercicios.filter((ej) => !ej.calentamiento).flatMap((ej) => ej.filas.flatMap((f) => registrosDeFila(regs, f).map((x) => x.rir))))
    .filter((x) => x != null && x !== '' && !Number.isNaN(Number(x))).map(Number);
  return { hechas: r.hechas, plan: r.plan, diasHechos: r.dias.filter((d) => d.hechas > 0).length, diasPlan: r.dias.filter((d) => d.plan > 0).length, rirs };
}

export function estadoRir(promedio, rango) {
  if (promedio == null || !rango) return 'sin-dato';
  return promedio < rango[0] - 0.5 ? 'fallo' : promedio > rango[1] + 0.5 ? 'guardas' : 'bien';
}

/** La semana actual del plan contra su fase. gkg: proteína por kg de la semana (analisis.faseDe), o null */
export function comoVas(est, p, hoy, { gkg = null } = {}) {
  const s = semanaPlan(p, hoy);
  if (s == null || s > SEMANAS_PLAN) return null;
  const fase = faseDe(s), descarga = fase.id === 'descarga', t = entrenoDe(est, semanaDe(hoy));
  // En la descarga del plan la meta es la mitad de las series (si el gym no la puso ya a la mitad)
  const meta = descarga ? Math.round(t.plan / 2) : t.plan, dia = diaSemana(hoy), alDia = Math.round((meta * dia) / 7);
  const semanaCal = Array.from({ length: dia }, (_, i) => sumarDias(hoy, i + 1 - dia)), casa = semanaCal.filter((f) => casaHecha(f, p)).length;
  const rango = rangoRir(fase), rir = prom(t.rirs), eRir = estadoRir(rir, rango);
  const consejos = [];
  if (!t.plan) consejos.push('🏋️ Arma tu rutina en ✏️ Editar para que el plan pueda medir tus series.');
  else if (descarga && t.hechas > meta) consejos.push('🔻 Semana de descarga: llevas ' + t.hechas + ' series y la meta es ~' + meta + '. Para aquí: descansar también es entrenar.');
  else if (t.hechas >= meta) consejos.push('✅ Ya hiciste todas las series de la semana (' + t.hechas + ' de ' + meta + ').');
  else if (t.hechas >= alDia * 0.8) consejos.push('✅ Vas al día: ' + t.hechas + ' de ' + meta + ' series' + (descarga ? ' (la mitad, por la descarga)' : '') + '.');
  else consejos.push('⏳ Vas atrasado: ' + t.hechas + ' de ' + meta + ' series. ' + (dia >= 6 ? 'Lo que no alcances, déjalo: una semana corta no te quita músculo.' : 'Te faltan ' + (meta - t.hechas) + ' en los días que quedan.'));
  if (eRir === 'fallo') consejos.push('🔥 Tu RIR promedio es ' + f1(rir) + ' y en esta fase toca ' + fase.rir + ': vas más al fallo de lo que toca. Guárdate una rep más.');
  else if (eRir === 'guardas') consejos.push('💪 Te guardas ' + f1(rir) + ' reps en promedio y en esta fase toca ' + fase.rir + ': sube el peso o haz más reps.');
  else if (eRir === 'sin-dato' && t.hechas) consejos.push('📝 Anota el RIR (las reps que te quedaban) en la última serie: así sabes si vas con el esfuerzo de la fase (' + fase.rir + ').');
  if (gkg != null && gkg < PROTEINA_META) consejos.push('🍗 Proteína ' + f1(gkg) + ' g por kg: súbela a 1,6-2. Es lo que protege el músculo mientras bajas.');
  const malo = consejos.some((c) => /^(⏳|🔥|💪|🍗|🔻)/u.test(c));
  return { semana: s, fase, series: { hechas: t.hechas, meta }, dias: { hechos: t.diasHechos, plan: t.diasPlan }, casa, rir: { promedio: rir, rango, estado: eRir }, gkg,
    estado: !t.plan ? 'sin-dato' : malo ? 'ojo' : 'bien', consejos: consejos.slice(0, 3) };
}

/** Peso, cintura y fuerza desde el inicio del plan */
export function avance(est, p, hoy) {
  const s = Math.min(semanaPlan(p, hoy) || 0, SEMANAS_PLAN);
  if (!s) return null;
  const lista = pesos(est.dias).filter((x) => x.fecha <= hoy), desde = lista.filter((x) => x.fecha >= p.inicio);
  const ini = p.pesoInicio > 0 ? p.pesoInicio : desde.length ? desde[0].peso : null, ahora = tendencia(lista);
  const serie = Array.from({ length: s }, (_, i) => { const f = fechasSemana(p, i + 1); return prom(lista.filter((x) => f.includes(x.fecha)).map((x) => x.peso)); });
  const esp = pesoEsperado(ini, s - 1);
  const ePeso = !esp || ahora == null || s < 3 ? 'pronto' : ahora > esp.max + 0.5 ? 'lento' : ahora < esp.min - 0.5 ? 'rapido' : 'bien';
  const peso = ini != null && ahora != null ? { inicio: ini, ahora, dif: ahora - ini, esperado: esp, estado: ePeso, serie } : null;
  // Cintura: la de la revisión 1 o la primera medida desde una semana antes de empezar, contra la última
  const med = medidasDe(est.dias).filter((m) => m.cintura > 0 && m.fecha <= hoy), p1 = pruebaDeSemana(1, p);
  const cIni = p1 && p1.cintura > 0 ? p1.cintura : (med.find((m) => m.fecha >= sumarDias(p.inicio, -7)) || {}).cintura, cAhora = med.length ? med[med.length - 1].cintura : null;
  const cintura = cIni && cAhora && med[med.length - 1].fecha >= p.inicio ? { inicio: cIni, ahora: cAhora, dif: cAhora - cIni } : null;
  // Fuerza: 1RM estimado de cada ejercicio la primera semana del plan con datos contra la última
  const semIni = semanaDe(p.inicio), semHoy = semanaDe(hoy), fuerza = [];
  for (const l of lineasFuerza((est.rutina || []).filter((d) => d.id !== 'core'))) {
    if (l.ej.calentamiento) continue;
    const h = historial(est.semanas, rutinaConExtras(est), l.ej, 0, semHoy, l.v).filter((x) => x.semana >= semIni && x.unidad === 'kg');
    if (h.length < 2 || h[h.length - 1].semana === h[0].semana || !(h[0].rm > 0)) continue;
    fuerza.push({ nombre: l.nombre, antes: h[0].rm, ahora: h[h.length - 1].rm, pct: h[h.length - 1].rm / h[0].rm - 1 });
  }
  fuerza.sort((a, b) => b.pct - a.pct);
  const suben = fuerza.filter((x) => x.pct > 0.005).length;
  return { semana: s, peso, cintura, fuerza, suben };
}

/** Una semana cualquiera del plan: qué toca y, si ya pasó o es la actual, lo que hiciste */
export function detalleSemana(est, p, n, hoy) {
  const fase = faseDe(n), f = fechasSemana(p, n), s = semanaPlan(p, hoy) || 0;
  const cuando = n < s ? 'pasada' : n === s ? 'actual' : 'futura', revision = REVISIONES.includes(n);
  const out = { n, fase, desde: f[0], hasta: f[6], cuando, revision, pruebaHecha: revision && !!pruebaDeSemana(n, p), siguiente: n === fase.hasta ? siguienteFase(fase) : null };
  if (cuando === 'futura') return out;
  const t = entrenoDe(est, semanaGymDe(p, n)), hasta = cuando === 'actual' ? f.filter((x) => x <= hoy) : f;
  const ps = pesos(est.dias).filter((x) => f.includes(x.fecha)).map((x) => x.peso);
  return { ...out, series: { hechas: t.hechas, plan: fase.id === 'descarga' ? Math.round(t.plan / 2) : t.plan }, dias: t.diasHechos, casa: hasta.filter((x) => casaHecha(x, p)).length,
    rir: prom(t.rirs), peso: prom(ps) };
}

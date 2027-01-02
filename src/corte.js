// 🔥 Corte agresivo: unas 6 semanas con ~25 % menos que el mantenimiento (0,8-1 % del peso por semana). Recalcula todos los planes
// de comida: la proteína sube a 2,3 g/kg (protege el músculo), la grasa queda en 0,65 g/kg (hormonas) y los carbos son lo que
// sobra de las calorías de cada día. El fútbol come más (el partido gasta 600-900 kcal) y la recarga no se toca.
// Al terminarlo vuelven tus macros de antes y los planes se recalculan con tu peso de ese momento. Sin pantalla.
import { objetivo, recalcular, totalPlan, kcalDeMacros, macrosPorKg } from './dieta.js';
import { sumarDias, diasEntre } from './fechas.js';
import { ALIMENTOS } from './datos_dieta.js';

// kcal por kg de cada día (con 87 kg: pierna 2.150, torso 2.000, descanso 1.700, fútbol 2.400)
export const CORTE = { kcalKg: { inferior: 24.7, superior: 23, descanso: 19.5, futbol: 27.6 }, protKg: 2.3, grasaKg: 0.65, carbMinKg: 0.7, semanas: 6 };
export const TIPOS_CORTE = Object.keys(CORTE.kcalKg);

// Lo que pide cada día con un peso: { p, c, g, kcal } y los factores por kg para la configuración
// protFija: si tu proteína fija ya es más que 2,3 g/kg, se queda la tuya (nunca baja la proteína)
export function macrosCorte(peso, protFija = 0) {
  const r2 = (n) => Math.round(n * 100) / 100, out = {};
  for (const t of TIPOS_CORTE) {
    const p = Math.max(Math.round(CORTE.protKg * peso), Math.round(protFija || 0)), g = Math.round(CORTE.grasaKg * peso);
    const c = Math.max(Math.round(CORTE.carbMinKg * peso), Math.round((CORTE.kcalKg[t] * peso - 4 * p - 9 * g) / 4));
    out[t] = { p, c, g, kcal: Math.round(kcalDeMacros(p, c, g)), kg: { prot: r2(p / peso), carb: r2(c / peso), grasa: CORTE.grasaKg } };
  }
  return out;
}

// La configuración del corte sobre la de ahora (la recarga y los tipos que no son de corte quedan como están)
function configCorte(config, peso) {
  const m = macrosCorte(peso, config.protFija), c = { ...config, protKg: { ...config.protKg }, carbKg: { ...(config.carbKg || {}) }, grasaKg: { ...(config.grasaKg || {}) } };
  if (!(config.protFija > CORTE.protKg * peso)) delete c.protFija;
  for (const t of TIPOS_CORTE) { c.protKg[t] = m[t].kg.prot; c.carbKg[t] = m[t].kg.carb; c.grasaKg[t] = m[t].kg.grasa; }
  return c;
}

/** Lo que cambiaría: [tipo, { plan, antes, despues }] para los planes que existen y lo que pide cada día.
 *  La grasa de los huevos y la carne no siempre deja llegar a 0,65 g/kg: lo que sobre de calorías se quita de los carbos
 *  (una segunda pasada, sin bajar del mínimo), así cada día queda lo más cerca posible de sus calorías */
export function planCorte(dt, peso) {
  const base = dt.config.carbKg ? dt.config : { ...dt.config, ...macrosPorKg(dt.planes, dt.alimentos, dt.config.pesoBase || peso) };
  const c = configCorte(base, peso), objetivos = macrosCorte(peso, base.protFija), minimo = Math.round(CORTE.carbMinKg * peso);
  const resultados = TIPOS_CORTE.filter((t) => dt.planes[t]).map((t) => {
    let r = recalcular(dt.planes[t], dt.alimentos, objetivo(c, t, peso));
    for (let i = 0; i < 3; i++) {
      const sobra = r.despues.kcal - objetivos[t].kcal, ahora = objetivo(c, t, peso).c;
      if (Math.abs(sobra) <= 40 || (sobra > 0 && ahora <= minimo)) break;
      c.carbKg[t] = Math.round((Math.max(minimo, Math.round(ahora - sobra / 4)) / peso) * 100) / 100;
      r = recalcular(dt.planes[t], dt.alimentos, objetivo(c, t, peso));
    }
    return [t, r];
  });
  return { config: c, resultados, objetivos };
}

/** Empieza el corte: guarda tus macros de antes, cambia la configuración y recalcula los planes. Devuelve lo que cambió */
export function empezarCorte(dt, peso, hoy) {
  const r = planCorte(dt, peso), cfg = dt.config;
  dt.corte = { inicio: hoy, fin: sumarDias(hoy, CORTE.semanas * 7), peso, antes: { protKg: cfg.protKg, carbKg: cfg.carbKg, grasaKg: cfg.grasaKg, protFija: cfg.protFija ?? null } };
  dt.anterior = null; // "Deshacer" de 📋 Planes no aplica: el corte se deshace con "Terminar el corte"
  delete dt.carbAnterior;
  dt.config = { ...r.config, pesoBase: peso };
  for (const [t, x] of r.resultados) dt.planes[t] = x.plan;
  return r;
}

/** Termina el corte: vuelven tus macros de antes y los planes se recalculan con el peso de hoy
 * @param {any} dt @param {number} peso @param {string | null} [hoy] */
export function terminarCorte(dt, peso, hoy = null) {
  if (!dt.corte) return null;
  const mini = dt.corte.antes.planes, a = dt.corte.antes, c = { ...dt.config, protKg: a.protKg, carbKg: a.carbKg, grasaKg: a.grasaKg };
  if (a.protFija) c.protFija = a.protFija; else delete c.protFija;
  if (!c.carbKg) delete c.carbKg;
  if (!c.grasaKg) delete c.grasaKg;
  dt.anterior = null;
  // El minicut cambió las comidas enteras: vuelven las tuyas tal cual, sin recalcular (lo que ajustaste a mano no se toca)
  if (mini) {
    const fue = dt.corte;
    // Las calorías de esos días quedan anotadas: 🎯 Esta semana los sigue midiendo con lo que tocaba comer
    // Para el Gym: qué días fueron de minicut (con sus series de menos), aunque después hagas otro
    const fin = hoy && hoy < fue.fin ? hoy : fue.fin;
    if (fin > fue.inicio) dt.minis = [...(dt.minis || []), { id: fue.inicio, inicio: fue.inicio, fin }];
    dt.ultimoMini = { inicio: fue.inicio, fin: hoy || fue.fin, kcal: Object.fromEntries(Object.entries(dt.planes).map(([t, p]) => [t, Math.round(totalPlan(p, dt.alimentos).kcal)])) };
    dt.planes = mini;
    dt.config = { ...c, pesoBase: a.pesoBase };
    delete dt.corte;
    return { resultados: [], fue };
  }
  const resultados = TIPOS_CORTE.filter((t) => dt.planes[t]).map((t) => [t, recalcular(dt.planes[t], dt.alimentos, objetivo(c, t, peso))]);
  for (const [t, x] of resultados) dt.planes[t] = x.plan;
  dt.config = { ...c, pesoBase: peso };
  const fue = dt.corte;
  delete dt.corte;
  return { resultados, fue };
}

/** El peso con que se mide lo bajado: el registrado el día que empezó (si ese día se corrige, cambia solo); si no se pesó, el
 *  último de la semana anterior y, sin ninguno, el promedio guardado. dt.corte.peso es un promedio: sirve para las cantidades,
 *  pero restarle el peso de un solo día daba kilos que no eran */
export function pesoInicial(k, lista = []) {
  const antes = lista.filter((x) => x.fecha <= k.inicio && diasEntre(x.fecha, k.inicio) <= 7);
  return antes.length ? antes[antes.length - 1].peso : k.peso;
}
/** Cómo va: semana, días que faltan, kg bajados desde el inicio y si ya se pasó de las 6 semanas. lista: tus pesos anotados */
export function estadoCorte(dt, hoy, pesoHoy, lista = []) {
  const k = dt.corte;
  if (!k) return null;
  const empezo = pesoInicial(k, lista), semanas = k.semanas || CORTE.semanas, dias = diasEntre(k.inicio, hoy), total = semanas * 7;
  return {
    mini: k.tipo === 'mini', dia: dias + 1, semana: Math.min(semanas, Math.floor(dias / 7) + 1), semanas, faltan: Math.max(0, diasEntre(hoy, k.fin)),
    vencido: hoy >= k.fin, parte: Math.min(1, dias / total), empezo, bajado: pesoHoy ? Math.round((empezo - pesoHoy) * 10) / 10 : null,
  };
}

// Promedio de kcal de una semana tipo (2 de pierna, 2 de torso, 2 de fútbol, 1 de descanso) con los planes que haya
export function promedioSemana(planes, alimentos) {
  const cuantos = { inferior: 2, superior: 2, futbol: 2, descanso: 1 };
  let kcal = 0, dias = 0;
  for (const [t, n] of Object.entries(cuantos)) if (planes[t]) { kcal += totalPlan(planes[t], alimentos).kcal * n; dias += n; }
  return dias ? Math.round(kcal / dias) : 0;
}

// ---------- ⚡ Minicut: 3 semanas con comidas fijas ----------
// A diferencia del corte de 6 semanas, no escala tus planes: pone estas comidas (pensadas para 91 kg; con otro peso cambian las
// cantidades) y guarda los planes tuyos enteros en dt.corte.antes.planes; quien cambie «tus planes» usa planesPropios. La recarga come como un descanso: son solo 3 semanas.
// kcalMin: si el día de descanso queda por debajo, la app no lo ofrece (con menos de ~65 kg sería muy poca comida)
export const MINI = { semanas: 3, pesoBase: 91, kcalMin: 1200, mantenimientoKg: 27.5 };
const it = (alimento, cant) => ({ alimento, cant });
const DESAYUNO = { nombre: 'Desayuno', items: [it('huevo', 5), it('avena', 50), it('cafe', 1)] };
const PRE = { nombre: 'Pre-entreno', items: [it('proteina', 1), it('platano', 1)] };
const DESCANSO = [
  { nombre: 'Desayuno', items: [it('huevo', 6), it('almendras', 15), it('cafe', 1)] },
  { nombre: 'Almuerzo', items: [it('carne', 180), it('arroz', 100), it('verdura', 200), it('ensalada', 1)] },
  { nombre: 'Merienda', items: [it('proteina', 1), it('platano', 1)] },
  { nombre: 'Cena', items: [it('pollo', 250), it('verdura', 200)] },
];
const torso = (arrozAlmuerzo, arrozCena) => [
  DESAYUNO,
  { nombre: 'Almuerzo', items: [it('carne', 180), it('arroz', arrozAlmuerzo), it('ensalada', 1)] },
  PRE,
  { nombre: 'Cena', items: [it('pollo', 250), it('arroz', arrozCena), it('verdura', 200)] },
];
const COMIDAS_MINI = {
  inferior: torso(200, 200),
  superior: torso(150, 150),
  futbol: [
    DESAYUNO,
    { nombre: 'Almuerzo', items: [it('carne', 180), it('arroz', 250), it('ensalada', 1)] },
    { nombre: 'Pre-partido (2-3 h antes)', items: [it('pollo', 120), it('arroz', 200)] },
    { nombre: 'Antes de jugar (1 h)', items: [it('platano', 1)] },
    { nombre: 'Cena post-partido', items: [it('pollo', 200), it('arroz', 200), it('verdura', 150)] },
  ],
  descanso: DESCANSO,
  recarga: DESCANSO,
};
export const TIPOS_MINI = Object.keys(COMIDAS_MINI);
const copia = (o) => JSON.parse(JSON.stringify(o));
/** Tus planes de siempre: durante el minicut son los guardados, no las comidas de estas 3 semanas */
export const planesPropios = (dt) => (dt.corte && dt.corte.antes.planes) || dt.planes;

/** Cómo quedarían los planes en el minicut, sin cambiar nada: { config, alimentos, resultados, disponible }.
 *  alimentos: los tuyos más los del minicut que hubieras borrado */
export function planMini(dt, peso) {
  const usados = new Set(Object.values(COMIDAS_MINI).flat().flatMap((c) => c.items.map((i) => i.alimento)));
  const alimentos = [...dt.alimentos, ...copia(ALIMENTOS.filter((a) => usados.has(a.id) && !dt.alimentos.some((x) => x.id === a.id)))];
  const base = dt.config.carbKg ? dt.config : { ...dt.config, ...macrosPorKg(dt.planes, dt.alimentos, dt.config.pesoBase || peso) };
  const config = { ...base, protKg: { ...base.protKg }, carbKg: { ...base.carbKg }, grasaKg: { ...(base.grasaKg || {}) } };
  delete config.protFija;
  const r2 = (n) => Math.round((n / MINI.pesoBase) * 100) / 100;
  const resultados = TIPOS_MINI.filter((t) => dt.planes[t]).map((t) => {
    const plan = { ...copia(dt.planes[t]), comidas: copia(COMIDAS_MINI[t]) }, x = totalPlan(plan, alimentos);
    config.protKg[t] = r2(x.p); config.carbKg[t] = r2(x.c); config.grasaKg[t] = r2(x.g);
    const r = peso === MINI.pesoBase ? { plan, despues: x } : recalcular(plan, alimentos, objetivo(config, t, peso));
    return [t, { plan: r.plan, antes: totalPlan(dt.planes[t], dt.alimentos), despues: r.despues }];
  });
  const menor = Math.min(...resultados.map(([, r]) => r.despues.kcal));
  return { config, alimentos, resultados, disponible: resultados.length > 0 && menor >= MINI.kcalMin };
}

/** Empieza el minicut: guarda tus planes y macros, y pone las comidas de las 3 semanas. null si ya hay un corte o no se ofrece */
export function empezarMini(dt, peso, hoy) {
  if (dt.corte) return null;
  const r = planMini(dt, peso), cfg = dt.config;
  if (!r.disponible) return null;
  dt.corte = {
    tipo: 'mini', semanas: MINI.semanas, inicio: hoy, fin: sumarDias(hoy, MINI.semanas * 7), peso,
    antes: { protKg: cfg.protKg, carbKg: cfg.carbKg, grasaKg: cfg.grasaKg, protFija: cfg.protFija ?? null, pesoBase: cfg.pesoBase, planes: copia(dt.planes) },
  };
  dt.anterior = null;
  delete dt.carbAnterior;
  dt.alimentos = r.alimentos;
  dt.config = { ...r.config, pesoBase: peso };
  for (const [t, x] of r.resultados) dt.planes[t] = x.plan;
  return r;
}

/** El plan con que se comerá un día que viene: desde que termina el minicut, tus comidas de siempre.
 *  Si ya se pasó de fecha y no lo has cerrado, sigues comiendo lo del minicut */
export function planPrevisto(dt, tipo, fecha, hoy) {
  const k = dt.corte, vuelve = k && k.tipo === 'mini' && hoy < k.fin && fecha >= k.fin;
  return (vuelve && k.antes.planes[tipo]) || dt.planes[tipo];
}
/** Calorías para las 2 semanas de después, redondeadas a 50 */
export const mantenimiento = (peso) => Math.round((peso * MINI.mantenimientoKg) / 50) * 50;
/** Un tercio menos de series: 5 → 3, 4 → 3, 3 → 2; con 2 o menos quedan igual */
export const seriesMini = (n) => (n >= 3 ? Math.round((n * 2) / 3) : n);

/** Calorías que tocaban ese día por el minicut (el de ahora o el último, `fin` no incluido); null si ese día no había */
export function kcalMini(dt, fecha, tipo) {
  const k = dt && dt.corte, u = dt && dt.ultimoMini;
  if (k && k.tipo === 'mini' && fecha >= k.inicio) return dt.planes[tipo] ? Math.round(totalPlan(dt.planes[tipo], dt.alimentos).kcal) : null;
  return u && fecha >= u.inicio && fecha < u.fin ? u.kcal[tipo] ?? null : null;
}

/** 🚶 Caminata inclinada y pasos de cada día. dias: [{ fuerza, pierna, futbol, futbolManana, futbolAyer }] seguidos.
 *  La inclinada va después de la fuerza y nunca el día del partido; si sobran días, primero los que menos cansan para jugar.
 *  pasosMas: días sin pierna ni partido cerca, en los que caben 2.000 pasos más */
export function semanaMini(dias, metaInclinada = 3) {
  const costo = (d) => (d.futbolManana ? 2 : d.pierna ? 1 : 0);
  const elegidos = new Set(dias.map((d, i) => ({ d, i })).filter(({ d }) => d.fuerza && !d.futbol)
    .sort((a, b) => costo(a.d) - costo(b.d) || a.i - b.i).slice(0, Math.max(0, metaInclinada)).map(({ i }) => i));
  return dias.map((d, i) => ({
    inclinada: !elegidos.has(i) ? null : d.futbolManana ? '15-20 min suave' : d.pierna ? '20-25 min' : '25-30 min',
    pasosMas: !d.pierna && !d.futbol && !d.futbolManana && !d.futbolAyer,
  }));
}

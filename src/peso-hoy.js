// ⚖️ El peso de hoy de cada fila del gym: el ÚNICO lugar donde se decide. Lo usan el día, la hoja 🏋️ Gym de hoy, el descanso,
// la aproximación, 🏠 Hoy, 📊 Resumen y la imagen de la semana. Una regla nueva del peso se agrega aquí. Sin pantalla: todo
// recibe el estado (est) y el momento (c), así vale también para la rutina de un cliente.
//
// Orden: descarga > descargar hoy > plan de cuidado > semáforo > ⚡ minicut (nadie sube) > día suave > cuántos suben > +5 % > salto del equipo > tope de
// la máquina; al final, la decisión (src/decision-gym.js) puede bajar por estancamiento.
//
// c = momento(est, sem, …). modo:
//   'hoy'      la semana actual en el gym: cuenta todo
//   'proximo'  un entreno que no es hoy: no cuenta lo que es solo de hoy (molestia, sueño, cansancio, «Descargar hoy»)
//   'pasado'   una semana vieja: solo lo que se había levantado
import { iso, lunesDe, sumarDias } from './fechas.js';
import { ultimoRegistro, sugerencia, metaSesion, opcEj, esCorporal, pasoDe, alSalto, numero, formatoPeso, historial, ultimaSubida, tieneVariantes, varianteEn } from './gym.js';
import { esDescarga, filaDe, sinDescargas, sinPausas, metaDescarga, metaLiviana, pesoLiviano } from './descarga.js';
import { diaEnMini, metaMini, MOTIVO_MINI } from './minicut-gym.js';
import { rutinaDeSemana } from './rutina-versiones.js';
import { rutinaConExtras } from './dia-extra.js';
import { planDe, afectaPlan, metaPlan, decisionPlan, metaVuelta } from './dolor.js';
import { semaforo, cuidarMeta } from './articulaciones.js';
import { cuidadoDe, faseDe } from './analisis.js';
import { comoLlegas } from './entreno-hoy.js';
import { calentadoHoy } from './movilidad.js';
import { juegaEl } from './futbol.js';
import { elegirSubidas, metaSinSubir, pesoConTope, FASES } from './progresion.js';
import { aplicarTope, esMaquina, topeDe } from './maquinas-tope.js';
import { veredicto, pesoSinDolor } from './veredicto.js';
import { decisionEjercicio } from './decision-gym.js';

export const momento = (est, sem, { actual, hoy = iso(), fecha = hoy }) => ({ est, sem, hoy, fecha, modo: sem < actual ? 'pasado' : sem === actual && fecha === hoy ? 'hoy' : 'proximo' });

const topes = (est) => (est.config && est.config.topesMaquina) || {};
const listoDe = (c) => (((c.est.dias || {})[c.hoy]) || {}).listo || {};
const historia = (c, ej, i = 0, v) => historial(sinPausas(c.est.semanas, c.est), rutinaConExtras(c.est, c.sem), ej, i, c.sem - 1, v);
// Dónde está una fila { d, ej, f }: primero en la rutina de esa semana (una vieja puede tener un ejercicio que ya quitaste)
export function buscarFila(est, sem, clave) {
  const id = String(clave).split('@')[0];
  for (const r of [rutinaConExtras(est, sem), est.rutina || []]) for (const d of r) for (const ej of d.ejercicios) for (const f of ej.filas) if (f.id === id) return { d, ej, f };
  return null;
}
export const filtroDe = (c, ej, sufijo = '') => (tieneVariantes(ej) ? { ej, v: varianteEn(ej, (c.est.semanas || {})[c.sem] || {}, sufijo) } : null);
// La última vez que se hizo la fila, sin contar semanas de descarga
export function ultimoDe(c, f, filtro = null) {
  const deEsa = rutinaDeSemana(c.est, c.sem), enPlan = deEsa !== c.est.rutina && !deEsa.some((d) => d.ejercicios.some((ej) => ej.filas.includes(f))) && (c.est.rutina || []).some((d) => d.ejercicios.some((ej) => ej.filas.includes(f)));
  const rutina = rutinaConExtras(c.est, enPlan ? null : c.sem);
  return ultimoRegistro(sinDescargas(c.est.semanas, c.est), f, c.sem, filtro, rutina);
}
// 🔻 Descargar hoy (🚦): solo hoy; si toda la semana es de descarga, manda la semana
export const livianoHoy = (c) => c.modo === 'hoy' && !!listoDe(c).descarga;

// ⚡ ¿Ese día se hace dentro del minicut? (una semana vieja ya no se decide)
export const miniDe = (c, d) => c.modo !== 'pasado' && !esDescarga(c.sem, c.est) && diaEnMini(d, c.sem, c.est);

// ---------- La meta ----------
// 🛡️ Plan de cuidado (src/dolor.js) y, si no hay, el semáforo de la articulación
function metaSemaforo(c, f, ult, info) {
  const m = metaSesion(f, ult, opcEj(info && info.ej, ult)), { est, hoy, fecha } = c;
  if (!m || c.modo === 'pasado' || !info || info.ej.calentamiento) return m;
  for (const zona of Object.keys(est.cuidadoPlan || {})) {
    const plan = planDe(est, zona);
    if (plan && plan.desde <= fecha && afectaPlan(info.ej, zona, plan)) {
      const dec = decisionPlan(est, zona, hoy);
      if (plan.vuelta) return metaVuelta(m, f, ult, zona, ctxVuelta(c, info.ej, dec));
      return metaPlan(m, f, ult, plan, zona, !!(dec && dec.cambiar.includes(info.ej.nombre)));
    }
  }
  return c.modo === 'hoy' ? cuidarMeta(m, f, ult, semaforo(info.ej, cuidadoDe(hoy, est))) : m;
}
// 🦵 Lo que decide si sube en la vuelta suave. La movilidad de un entreno que no es hoy todavía no se sabe
function ctxVuelta(c, ej, dec) {
  const u = ultimaSubida(historial(sinDescargas(c.est.semanas, c.est), rutinaConExtras(c.est), ej, 0, c.sem - 1));
  return { semanasDesdeSubida: u ? c.sem - u.semana : null, dolorOk: !dec || dec.estado !== 'aliviar', partidoManana: juegaEl(c.est.config, sumarDias(c.fecha, 1)), calentado: c.modo === 'hoy' ? calentadoHoy(c.est, c.hoy) : undefined };
}
// 🎚️ Encima, el tope del día (src/progresion.js): suben solo los primeros según la fase de la comida; los demás repiten el
// peso y suman 1 rep. Y ninguna subida pasa de +5 % (o del salto mínimo de disco)
function metaCuidada(c, f0, ult, info) {
  const mini = !!info && !info.ej.calentamiento && miniDe(c, info.d), f = mini ? filaDe(f0, c.sem, c.est) : f0;
  const m = metaSemaforo(c, f, ult, info);
  // ⚡ Minicut: nadie sube. Lo que cuida una articulación (que puede pedir menos peso) sigue mandando
  if (mini && m) return m.plan || m.vuelta || (m.cuidado && m.cuidado.nivel !== 'verde') ? { ...metaSinSubir(m, f, ult, MOTIVO_MINI, 0), mini: true } : metaMini(f, ult) || m;
  if (!m || !m.sube || c.modo === 'pasado' || !info || info.ej.calentamiento) return m;
  // 🟡 Llegas cansado (🚦 Antes de entrenar): hoy nadie sube, se repite lo de la última vez
  if (c.modo === 'hoy' && info.d.id !== 'core' && (comoLlegas(c.est, info.d, c.hoy).lectura || {}).nivel === 'suave') return { ...metaSinSubir(m, f, ult, 'Hoy vas suave: repite el peso y las reps de la última vez. La próxima subes.', 0), suave: true };
  const s = subidasDelDia(c, info.d);
  if (!s.tope) return metaSinSubir(m, f, ult, MOTIVO_MINI, 0);
  if (!s.permitidos.has(info.ej.id)) return metaSinSubir(m, f, ult, '🎚️ ' + (c.modo === 'hoy' ? 'Hoy' : 'Ese día') + ' suben ' + s.tope + ' (' + FASES[s.fase].nombre + '): este espera a la próxima. Repite el peso y suma 1 rep.');
  const nuevo = pesoConTope(numero(ult && ult.peso), m.peso, m.unidad, pasoDe(info.ej, m.unidad));
  return nuevo < m.peso ? { ...m, peso: nuevo, texto: formatoPeso(nuevo) + ' ' + m.unidad + ' × ' + m.reps, motivo: m.motivo + ' Máximo +5 % por vez.' } : m;
}
// Quiénes suben ese día. Se recuerda hasta el próximo cambio de datos (olvidarSubidas): cada fila lo pregunta
let memo = new WeakMap();
export const olvidarSubidas = () => { memo = new WeakMap(); };
export function subidasDelDia(c, d) {
  if (!memo.has(c.est)) memo.set(c.est, new Map());
  const deEste = memo.get(c.est), clave = [d.id, c.sem, c.modo, c.hoy, c.fecha, JSON.stringify((c.est.semanas || {})[c.sem] || {}), JSON.stringify((c.est.dias || {})[c.hoy] || {})].join('|');
  if (deEste.has(clave)) return deEste.get(clave);
  const f0 = faseDe(c.hoy, c.est), cands = [];
  // ⚡ En el minicut nadie sube; un día que ya cae después vuelve a tener al menos una subida
  const t = miniDe(c, d) ? { ...f0, tope: 0 } : f0.mini && d.diaSemana ? { ...f0, tope: 1 } : f0;
  d.ejercicios.forEach((ej, pos) => {
    if (ej.calentamiento) return;
    const filtro = filtroDe(c, ej);
    if (!ej.filas.some((f) => { const m = metaSemaforo(c, f, ultimoDe(c, f, filtro), { d, ej, f }); return m && m.sube; })) return;
    const h = historia(c, ej), u = ultimaSubida(h);
    cands.push({ id: ej.id, ej, pos, semanasSinSubir: u ? c.sem - u.semana : h.length });
  });
  const r = { ...t, permitidos: elegirSubidas(cands, t.tope), candidatos: cands.length };
  if (deEste.size > 30) deEste.clear();
  deEste.set(clave, r);
  return r;
}
// ⚖️ Al final, el peso queda en un salto real del equipo y sin pasar el tope de la máquina; con tu peso corporal no se toca
export function metaDe(c, f, ult, info = f && buscarFila(c.est, c.sem, f.id)) {
  const m = esDescarga(c.sem, c.est) ? metaDescarga(f, ult) : livianoHoy(c) ? metaLiviana(f, ult) : metaCuidada(c, f, ult, info), ej = info && info.ej;
  if (!m || !ej || esCorporal(ej) || ej.calentamiento) return m;
  return sinPasarTope(aplicarTope(alSalto(m, ult, pasoDe(ej, m.unidad)), ej, topes(c.est), f), ej, topes(c.est));
}
// Si una sesión vieja quedó por encima del tope, repetirla tampoco pide más de lo que la máquina tiene (al anotar también baja)
function sinPasarTope(m, ej, cfg) {
  const u = m.unidad || 'kg', tope = topeDe(ej, cfg, u);
  if (m.peso == null || tope == null || m.peso <= tope + 0.01) return m;
  return { ...m, peso: tope, texto: String(m.texto || '').replace(formatoPeso(m.peso) + ' ' + u, formatoPeso(tope) + ' ' + u) };
}

// ---------- Veredicto y decisión ----------
// ⚖️ Veredicto de la fila (src/veredicto.js): con el historial hasta la semana anterior y el dolor de cada semana
const DOLOR_DE_MOLESTIA = { 1: 4, 2: 7 };
export function veredictoFila(c, ej, f, i, v, meta, ult) {
  if (!ej || ej.calentamiento || c.modo === 'pasado') return null;
  const hist = historia(c, ej, i, v);
  const r = veredicto({ fila: f, hist, meta, rir: ult && ult.rir, paso: pasoDe(ej, (ult && ult.unidad) || 'kg'), corporal: esCorporal(ej) });
  if (!r) return null;
  const dolorDe = (n) => {
    if (!(n > 0)) return null;
    let max = null;
    for (let k = 0; k < 7; k++) {
      const d = (c.est.dias || {})[sumarDias(lunesDe(n), k)] || {}, a = (d.dolor || {})[ej.nombre], b = DOLOR_DE_MOLESTIA[(d.molestias || {})[ej.nombre]];
      for (const x of [a, b]) if (x != null) max = Math.max(max ?? 0, Number(x));
    }
    return max;
  };
  const sin = hist.length && hist.some((p) => (dolorDe(p.semana) || 0) > 2) ? pesoSinDolor(hist, dolorDe) : null;
  return { ...r, sinDolor: sin };
}
// 🎯 La decisión de la fila (src/decision-gym.js): meta + veredicto + nivel en una sola respuesta. No en semanas pasadas ni en
// el calentamiento (ahí sigue la línea de siempre)
export function decisionFila(c, ej, f, i, v, meta, ult) {
  if (!ej || ej.calentamiento || c.modo === 'pasado' || !f || f.unidad === 's') return null;
  const hist = historia(c, ej, i, v), ver = veredictoFila(c, ej, f, i, v, meta, ult), u = (ult && ult.unidad) || 'kg', paso = pasoDe(ej, u), corporal = esCorporal(ej);
  const verAl = ver && ver.tipo === 'baja' && !corporal ? { ...ver, peso: alSalto({ peso: ver.peso, unidad: u, texto: '' }, ult, paso).peso } : ver;
  const d = decisionEjercicio({ fila: f, ult: ult && numero(ult.peso) != null ? ult : null, meta, ver: verAl, hist, paso, corporal });
  if (!d) return null;
  // Máquina sin tope conocido: al querer subir se pregunta. 0 en la config es «sí hay más» y no se vuelve a preguntar.
  // Si igual pide subir (dijeron que sí había más, o el tope no se aplicó), queda la opción de decir que no hay más peso.
  const cfg = topes(c.est), ultimoPeso = numero(ult && ult.peso), maquina = esMaquina(ej.nombre);
  const preguntaTope = d.accion === 'sube' && maquina && topeDe(ej, cfg, u) == null && cfg[ej.id] !== 0 && ultimoPeso > 0 ? ultimoPeso : null;
  const opcionTope = d.accion === 'sube' && maquina && !d.topeMaquina && preguntaTope == null && ultimoPeso > 0 ? ultimoPeso : null;
  return { ...d, sinDolor: ver ? ver.sinDolor : null, ...(preguntaTope != null ? { preguntaTope } : {}), ...(opcionTope != null ? { opcionTope } : {}) };
}

// ---------- Lo que se muestra y se guarda ----------
// La meta que ve la persona: la de arriba o, si la decisión es bajar por estancamiento, ese peso. null sin última vez
export function metaVista(c, ej, f, filtro = filtroDe(c, ej)) {
  const ult = ultimoDe(c, f, filtro), meta = metaDe(c, f, ult);
  if (!meta || meta.peso == null || !ult) return meta;
  const dec = decisionFila(c, ej, f, Math.max(0, ej.filas.findIndex((x) => x.id === f.id)), filtro ? filtro.v : null, meta, ult);
  return dec && dec.accion === 'baja' && dec.peso != null ? { ...meta, sube: false, peso: dec.peso, texto: dec.texto, motivo: dec.porque || meta.motivo } : meta;
}
// Sin meta (un ejercicio en segundos) queda la sugerencia de siempre, que en descarga no sube
const enMiniFila = (c, f) => { const x = f && buscarFila(c.est, c.sem, f.id); return !!x && !x.ej.calentamiento && miniDe(c, x.d); };
function sinSubir(c, sug, ult, f) {
  const mini = enMiniFila(c, f);
  if (!sug || (!esDescarga(c.sem, c.est) && !livianoHoy(c) && !mini)) return sug;
  const peso = esDescarga(c.sem, c.est) || (mini && !livianoHoy(c)) ? (sug.sube ? numero(ult.peso) : null) : pesoLiviano(numero(ult.peso));
  return peso == null ? sug : { sube: false, peso, unidad: sug.unidad, texto: formatoPeso(peso) + ' ' + sug.unidad };
}
// { sube, peso, unidad, texto }: lo que sale en la tarjeta, en el gris del campo y lo que se guarda si el campo está vacío
export function pesoDeHoy(c, ej, f, filtro = filtroDe(c, ej)) {
  const m = metaVista(c, ej, f, filtro);
  if (m && m.peso != null) return { sube: !!m.sube, peso: m.peso, unidad: m.unidad || 'kg', texto: m.texto };
  const ult = ultimoDe(c, f, filtro);
  return ult ? sinSubir(c, sugerencia(f, ult, opcEj(ej, ult)), ult, f) : null;
}

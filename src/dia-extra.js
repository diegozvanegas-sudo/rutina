// ＋ Día extra: un entreno que no está en el plan (repetir un día o armar uno libre). Vale solo para su fecha y no cambia la
// rutina. Sin pantalla: todo recibe el estado, para poder probarlo.
// Guardado: dias[fecha].extra = { id, nombre, extra: true, fecha, diaSemana, calentamiento, cardio, de, ejercicios }, con la
// misma forma que un día de la rutina. Sus ejercicios y filas llevan ids propios: repetir Empuje la misma semana no se mezcla
// con el del plan. Las series van en semanas[sem], como siempre; el historial se une por el nombre del ejercicio.
//
// Qué cuenta: volumen por músculo, historial, récords, carga, comida del día y días seguidos. Qué NO: los días del plan
// (constancia y puntaje): hacer uno de más no tapa uno que faltó, y no hacerlo no es faltar.
import { lunesDe, sumarDias, diaSemana, semanaDe } from './fechas.js';
import { PIERNAS, registrosDeFila, repsDe } from './gym.js';
import { rutinaDeSemana } from './rutina-versiones.js';

const copia = (x) => JSON.parse(JSON.stringify(x));
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const sirve = (x) => !!x && Array.isArray(x.ejercicios) && x.ejercicios.length > 0;

export const extraDe = (est, fecha) => { const x = ((est.dias || {})[fecha] || {}).extra; return sirve(x) ? x : null; };
export const extrasDeSemana = (est, sem) => Array.from({ length: 7 }, (_, i) => extraDe(est, sumarDias(lunesDe(sem), i))).filter(Boolean);
const todos = (est) => Object.keys(est.dias || {}).sort().map((f) => extraDe(est, f)).filter(Boolean);

// Cada extra va después del último día del plan que cae antes (o el mismo día): así «la última vez» sale en orden también
// dentro de la semana. Sin extras se devuelve la misma rutina (hay quien compara si es la de ahora)
function conDias(rutina, extras) {
  if (!extras.length) return rutina;
  const out = [...rutina];
  for (const x of extras) {
    const i = out.findIndex((d) => d.id !== 'core' && d.diaSemana > x.diaSemana);
    if (i < 0) out.push(x); else out.splice(i, 0, x);
  }
  return out;
}
/** Para el historial y la última vez: la rutina de esa semana y todos los días extra que ha habido */
export const rutinaConExtras = (est, sem) => conDias(sem == null ? est.rutina || [] : rutinaDeSemana(est, sem), todos(est));
/** Para lo de una semana (volumen, resumen, la fila de días): su rutina y solo los extras de esa semana */
export const semanaConExtras = (est, sem) => conDias(rutinaDeSemana(est, sem), extrasDeSemana(est, sem));

// Buscar por id en la rutina de ahora y en los extras
export const buscarDia = (est, id) => (est.rutina || []).find((d) => d.id === id) || (String(id).startsWith('x') ? todos(est).find((d) => d.id === id) : null) || null;
export const diaDeEjercicio = (est, id) => [...(est.rutina || []), ...todos(est)].find((d) => d.ejercicios.some((ej) => ej.id === id)) || null;

export const seriesHechas = (d, regs = {}) => d.ejercicios.reduce((s, ej) => s + ej.filas.reduce((n, f) => n + registrosDeFila(regs, f).reduce((k, r) => k + repsDe(r.reps).length, 0), 0), 0);
export const extraHecho = (est, fecha) => { const x = extraDe(est, fecha); return !!x && seriesHechas(x, (est.semanas || {})[semanaDe(fecha)] || {}) > 0; };

// ---------- Crear, cambiar y quitar ----------
// El ejercicio con ids nuevos. El tope de la máquina va por id: el nuevo lo hereda del mismo ejercicio
function ejNuevo(est, idDia, ej) {
  const id = idDia + '-' + nuevoId(), cfg = (est.config || {}).topesMaquina, tope = cfg && cfg[ej.id];
  if (tope != null) cfg[id] = copia(tope);
  // `ultimo` (el peso traído de la hoja) se queda: si nunca lo anotaste en la app, de ahí sale el peso
  const n = copia(ej);
  return { ...n, id, filas: n.filas.map((f, k) => ({ ...f, id: id + '-' + (k + 1) })) };
}
// Suelto: la biserie de un ejercicio era con el que le seguía en su día
const suelto = ({ biserie, ...ej }) => ej;

/** Crea el extra de esa fecha (uno por día). de: el día del plan que se repite, o null. null si ya hay uno o no hay ejercicios */
export function crearExtra(est, fecha, { de = null, nombre = '', ejercicios = [] }) {
  const base = de && (est.rutina || []).find((d) => d.id === de), lista = base ? base.ejercicios : ejercicios;
  if (extraDe(est, fecha) || !lista.length) return null;
  const id = 'x' + nuevoId();
  const x = { id, nombre: String(nombre).trim() || (base ? base.nombre : 'Día extra'), extra: true, fecha, diaSemana: diaSemana(fecha), de: base ? base.id : null, ejercicios: lista.map((ej) => ejNuevo(est, id, base ? ej : suelto(ej))) };
  if (base) for (const k of ['calentamiento', 'cardio', 'extras', 'notaCalentamiento']) if (base[k] != null) x[k] = copia(base[k]);
  if (!base && lista.some((ej) => PIERNAS.includes(ej.musculo))) x.calentamiento = 'pierna';
  ((est.dias ??= {})[fecha] ??= {}).extra = x;
  return x;
}
export function agregarAExtra(est, x, ej) { const n = ejNuevo(est, x.id, suelto(ej)); x.ejercicios.push(n); return n; }
/** Quita un ejercicio del extra; el último no (para eso se quita el día). Devuelve cómo deshacerlo, o null */
export function quitarDeExtra(x, id) {
  const i = x.ejercicios.findIndex((ej) => ej.id === id);
  if (i < 0 || x.ejercicios.length < 2) return null;
  const antes = x.ejercicios.slice(), previo = x.ejercicios[i - 1], biserie = previo && previo.biserie;
  x.ejercicios.splice(i, 1);
  // La biserie era con el que se fue: el de antes queda solo
  if (biserie) delete previo.biserie;
  return () => { x.ejercicios = antes; if (biserie) previo.biserie = biserie; };
}
/** Quita el día extra, su contador, su cardio y su core. Las series de sus ejercicios quedan guardadas (sin el día no
 *  cuentan ni se ven): así se puede deshacer. Devuelve cómo deshacerlo, o null */
export function quitarExtra(est, fecha) {
  const d = (est.dias || {})[fecha], x = d && d.extra;
  if (!x) return null;
  const entreno = d.entreno && d.entreno.dia === x.id ? d.entreno : null, regs = (est.semanas || {})[semanaDe(fecha)] || {}, suyos = {};
  delete d.extra;
  if (entreno) delete d.entreno;
  for (const k of Object.keys(regs)) if (k.endsWith('@' + x.id)) { suyos[k] = regs[k]; delete regs[k]; }
  return () => {
    d.extra = x;
    if (entreno && !d.entreno) d.entreno = entreno;
    Object.assign(regs, suyos);
  };
}

// ---------- Avisos antes de crearlo ----------
/** ejercicios: los que tendría. ayer: los días (del plan o extra) que caían ayer. juega(fecha): si hay fútbol ese día */
export function avisosExtra(est, fecha, ejercicios, { ayer = [], juega = () => false } = {}) {
  const mus = (l) => new Set(l.filter((ej) => !ej.calentamiento && ej.musculo).map((ej) => ej.musculo)), hoy = mus(ejercicios), out = [];
  const f = sumarDias(fecha, -1), regs = (est.semanas || {})[semanaDe(f)] || {};
  const hechos = mus(ayer.flatMap((d) => d.ejercicios.filter((ej) => seriesHechas({ ejercicios: [ej] }, regs) > 0)));
  const repetidos = [...hoy].filter((m) => hechos.has(m));
  if (repetidos.length) out.push('🔁 El día antes ya entrenaste ' + repetidos.join(', ').toLowerCase() + ': 48 horas de descanso rinden más. Haz otro grupo o quédate corto de series.');
  if ([...hoy].some((m) => PIERNAS.includes(m))) {
    if (juega(fecha)) out.push('⚽ Ese día juegas: pierna pesada antes del partido te quita piernas.');
    else if (juega(sumarDias(fecha, 1))) out.push('⚽ Al día siguiente juegas: deja la pierna para otro día o hazla liviana.');
  }
  return out;
}

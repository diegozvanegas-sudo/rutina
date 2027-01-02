// ⚡ El minicut en el Gym: un tercio menos de series con el mismo peso, 2-3 reps en reserva y sin subir. Aquí se decide si una
// sesión cae dentro del minicut y cómo quedan sus series; src/descarga.js (filaDe, ejDe, rutinaDe) lo aplica en toda la app y
// src/peso-hoy.js pone la meta. Sin pantalla. La rutina guardada nunca cambia: al terminar, las series vuelven solas.
// Manda la semana de descarga: nunca se recorta dos veces. El calentamiento y el 💪 core se quedan igual.
import { lunesDe, sumarDias } from './fechas.js';
import { numero, formatoPeso, repsDe } from './gym.js';
import { OBJETIVOS } from './datos_iniciales.js';
import { juegaEl } from './futbol.js';
import { rutinaConExtras } from './dia-extra.js';
import { seriesMini } from './corte.js';

export const RIR_MINI = '2-3';
// Con pierna y partido el mismo día, máximo estas series por ejercicio
export const MAX_DOBLE = 2;

// Los minicuts que ha habido: [{ inicio, fin }], con `fin` no incluido. El de ahora vale hasta su último día aunque no lo cierres
function rangos(est) {
  const dt = (est && est.dieta) || {}, k = dt.corte;
  return [...(dt.minis || []), ...(k && k.tipo === 'mini' ? [{ inicio: k.inicio, fin: k.fin }] : [])];
}
export const enMini = (est, fecha) => rangos(est).some((r) => fecha >= r.inicio && fecha < r.fin);
/** ¿La semana del gym es de minicut? Se mira el jueves: la mitad o más de la semana cae dentro */
export const semanaMiniGym = (sem, est) => enMini(est, sumarDias(lunesDe(sem), 3));
/** ¿Algún día de esa semana cae en el minicut? */
export const tocaSemana = (sem, est) => { const l = lunesDe(sem), fin = sumarDias(l, 6); return rangos(est).some((r) => r.inicio <= fin && r.fin > l); };

/** El día en que se hace esa sesión: el suyo, o aquel al que se movió. null si no tiene día (core) */
export function fechaDeSesion(d, sem, est) {
  if (!d || !d.diaSemana) return null;
  if (d.extra) return d.fecha || sumarDias(lunesDe(sem), d.diaSemana - 1);
  const f = sumarDias(lunesDe(sem), d.diaSemana - 1);
  return (((est.dias || {})[f]) || {}).movido || f;
}
/** ¿Esa sesión se hace dentro del minicut? */
export function diaEnMini(d, sem, est) {
  if (!d || d.id === 'core' || !tocaSemana(sem, est)) return false;
  const f = fechaDeSesion(d, sem, est);
  return f ? enMini(est, f) : semanaMiniGym(sem, est);
}
/** ¿Ese ejercicio lleva menos series por ser pierna con partido el mismo día? */
const dobleDia = (d, sem, est) => { const f = fechaDeSesion(d, sem, est); return d.calentamiento === 'pierna' && !!f && juegaEl(est.config, f); };

// Las filas de un ejercicio en el minicut. Se cuenta el ejercicio entero (1 top + 2 back-off son 3 → 2) y se quita desde la
// última fila, dejando al menos 1 en cada una: el top, que es lo que guarda la fuerza, es lo último que se toca.
// doble: pierna y partido el mismo día (máximo 2 en total). Cada fila sale con mini: true: completar el rango ahí no es «sube» (gym.js estadoFila)
export function filasMini(ej, doble = false) {
  if (!ej || ej.calentamiento) return ej ? ej.filas : [];
  const total = ej.filas.reduce((s, f) => s + (Number(f.series) || 0), 0), meta = doble ? Math.min(MAX_DOBLE, seriesMini(total)) : seriesMini(total);
  let sobran = total - meta;
  return [...ej.filas].reverse().map((f) => {
    const menos = Math.min(sobran, Math.max(0, (Number(f.series) || 0) - 1));
    sobran -= menos;
    return { ...f, series: menos > 0 ? f.series - menos : f.series, mini: true };
  }).reverse();
}
export const diaMini = (d, sem, est) => (diaEnMini(d, sem, est) ? { ...d, ejercicios: d.ejercicios.map((ej) => ({ ...ej, filas: filasMini(ej, dobleDia(d, sem, est)) })) } : d);

// El día de una fila o un ejercicio sueltos, por su id, en la rutina de esa semana
function buscar(sem, est, cumple) {
  for (const r of [rutinaConExtras(est, sem), est.rutina || []]) for (const d of r) for (const ej of d.ejercicios) if (cumple(ej)) return { d, ej };
  return null;
}
/** La fila con las series del minicut; la misma si no le toca. Parte de la rutina: pasarla dos veces no recorta dos veces */
export function filaMini(f, sem, est) {
  if (!f || !tocaSemana(sem, est)) return f;
  const x = buscar(sem, est, (ej) => ej.filas.some((y) => y.id === f.id));
  if (!x || !diaEnMini(x.d, sem, est)) return f;
  const y = filasMini(x.ej, dobleDia(x.d, sem, est)).find((z) => z.id === f.id);
  return y.mini ? { ...f, series: y.series, mini: true } : f;
}
export function ejMini(ej, sem, est) {
  if (!ej || !tocaSemana(sem, est)) return ej;
  return { ...ej, filas: ej.filas.map((f) => filaMini(f, sem, est)) };
}

/** El rango de series por músculo de esa semana: en el minicut el mínimo baja un tercio, como las series. Si no, el tuyo */
export function objetivosDe(sem, est) {
  const o = (est.config || {}).objetivos;
  if (!tocaSemana(sem, est)) return o;
  return Object.fromEntries(Object.entries({ _: OBJETIVOS._, ...(o || OBJETIVOS) }).map(([m, [min, max]]) => [m, [Math.round((min * 2) / 3), max]]));
}

/** 🎯 La meta en el minicut: el mismo peso y las mismas reps de la última vez, con menos series */
export function metaMini(fila, ultimo) {
  if (!fila || fila.unidad === 's' || !ultimo) return null;
  const peso = numero(ultimo.peso), u = ultimo.unidad || 'kg', n = fila.series || 1;
  if (peso == null) return null;
  const reps = repsDe(ultimo.reps).filter((x) => x > 0).slice(0, n);
  while (reps.length && reps.length < n) reps.push(reps[reps.length - 1]);
  return { peso, unidad: u, sube: false, mini: true, series: reps, reps: reps.length ? Math.max(...reps) : fila.min,
    texto: formatoPeso(peso) + ' ' + u + ' × ' + (reps.length ? reps.join(' ') : fila.min), motivo: MOTIVO_MINI };
}
export const MOTIVO_MINI = 'Minicut: mismo peso, sin subir, y deja ' + RIR_MINI + ' reps en reserva. Con menos comida, mantener la fuerza ya es ganar.';

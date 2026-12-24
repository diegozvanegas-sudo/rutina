// ✅ Tareas (sin pantalla, para probarlas): viven en e().recordatorios.lista como recordatorios de una vez con
// { tarea: true, unaVez: true, fecha?: 'AAAA-MM-DD' (para cuándo, opcional), nota?, importante?, creada?, haciendo?: true, etiqueta?: id, hechos: [{ fecha }] }.
// 🏷️ Etiquetas propias (al lado de Por hacer, Haciéndolo y Hechas): e().recordatorios.etiquetasTareas = [{ id, nombre }].
// Una tarea está en una sola parte: hecha manda, luego haciéndolo, luego su etiqueta.
// Con fecha avisan arriba ese día como cualquier recordatorio; hechas quedan en 🕘 Historial. La pestaña está en
// react/pantallas/RecordatoriosTareas.tsx y las acciones (tarea-*) en vistas/recordatorios.js.
import { iso, diasEntre, fechaCorta } from './fechas.js';

// Las de antes (de ＋ Anotar rápido, sin la marca) también cuentan: de una vez y sin fecha
export const esTarea = (x) => !!x && (x.tarea === true || (x.unaVez === true && !x.fecha && !x.diario));
export const hechaDe = (x) => ((x.hechos || []).length ? x.hechos[x.hechos.length - 1] : null);
// A medias: entre por hacer y hecha. Si ya está hecha, manda eso.
export const estaHaciendo = (x) => !!x && x.haciendo === true && !hechaDe(x);

// La etiqueta propia en la que está. Si la etiqueta ya no existe (se borró aquí o en otro equipo), la tarea vuelve a Por hacer.
export const etiquetaDe = (x, etiquetas) => (!x || !x.etiqueta || hechaDe(x) || estaHaciendo(x) ? null : (etiquetas || []).find((t) => t.id === x.etiqueta) || null);

export const LARGO_ETIQUETA = 24;
const limpio = (t) => String(t || '').trim().replace(/\s+/g, ' ');
const llano = (t) => limpio(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const FIJAS = ['Por hacer', 'Haciéndolo', 'Hechas'].map(llano);
// Un nombre de etiqueta que sirve ({ nombre }) o por qué no ({ error }). id: la que se está renombrando, para no chocar con ella misma
export function nombreEtiqueta(texto, etiquetas, id = '') {
  const nombre = [...limpio(texto)].slice(0, LARGO_ETIQUETA).join('').trim(), n = llano(nombre);
  if (!n) return { error: 'Escribe el nombre de la etiqueta' };
  if (FIJAS.includes(n) || (etiquetas || []).some((t) => t.id !== id && llano(t.nombre) === n)) return { error: 'Ya tienes «' + nombre + '»' };
  return { nombre };
}

// Para cuándo: sin fecha, vencida, hoy, mañana o más adelante (con el texto corto de la fila)
export function cuandoTarea(x, hoy = iso()) {
  if (!x.fecha) return { tipo: 'sin-fecha', texto: 'Sin fecha', falta: null };
  const falta = diasEntre(hoy, x.fecha);
  if (falta < 0) return { tipo: 'vencida', texto: falta === -1 ? 'Vencía ayer' : 'Vencida hace ' + -falta + ' días', falta };
  if (falta === 0) return { tipo: 'hoy', texto: 'Para hoy', falta };
  if (falta === 1) return { tipo: 'manana', texto: 'Para mañana', falta };
  return { tipo: 'despues', texto: 'Para el ' + fechaCorta(x.fecha) + (falta <= 7 ? ' · en ' + falta + ' días' : ''), falta };
}

// Por hacer y Haciéndolo: ⭐ primero, luego las que tienen fecha (la más cercana o vencida arriba) y al final las sin
// fecha, de la más nueva a la más vieja. Hechas: la última marcada arriba. Cada una con su índice en la lista.
const ordenAbierta = (a, b) => (b.x.importante ? 1 : 0) - (a.x.importante ? 1 : 0)
  || (a.x.fecha ? 0 : 1) - (b.x.fecha ? 0 : 1)
  || (a.x.fecha && b.x.fecha ? a.x.fecha.localeCompare(b.x.fecha) : b.i - a.i);

// propias: { id de la etiqueta: sus tareas }. Sin pasar etiquetas, las que tengan una cuentan como por hacer.
export function tareasDe(lista, hoy = iso(), etiquetas = []) {
  const todas = (lista || []).map((x, i) => ({ x, i })).filter(({ x }) => esTarea(x));
  const abiertas = (quiere) => todas.filter(({ x }) => !hechaDe(x) && quiere(x)).map((t) => ({ ...t, c: cuandoTarea(t.x, hoy) }));
  const pendientes = abiertas((x) => !estaHaciendo(x) && !etiquetaDe(x, etiquetas));
  const haciendo = abiertas((x) => estaHaciendo(x));
  const propias = Object.fromEntries((etiquetas || []).map((t) => [t.id, abiertas((x) => etiquetaDe(x, etiquetas)?.id === t.id).sort(ordenAbierta)]));
  pendientes.sort(ordenAbierta);
  haciendo.sort(ordenAbierta);
  const hechas = todas.filter(({ x }) => hechaDe(x)).map((t) => ({ ...t, h: hechaDe(t.x) }));
  hechas.sort((a, b) => b.h.fecha.localeCompare(a.h.fecha) || b.i - a.i);
  return { pendientes, haciendo, propias, hechas };
}

// Las cifras de arriba: por hacer, haciéndose, vencidas, para hoy y hechas en los últimos 7 días.
// Vencida y para hoy cuentan también si ya la estás haciendo: la fecha no se olvida.
export function resumenTareas(lista, hoy = iso()) {
  const { pendientes, haciendo, hechas } = tareasDe(lista, hoy);
  const abiertas = [...pendientes, ...haciendo];
  return {
    pendientes: pendientes.length,
    haciendo: haciendo.length,
    vencidas: abiertas.filter((t) => t.c.tipo === 'vencida').length,
    hoy: abiertas.filter((t) => t.c.tipo === 'hoy').length,
    hechasSemana: hechas.filter((t) => diasEntre(t.h.fecha, hoy) < 7).length,
    hechas: hechas.length,
  };
}

// Una tarea nueva con lo escrito (null si está vacío)
export function nuevaTarea(texto, fecha = '', id = 't' + Date.now().toString(36)) {
  const n = String(texto || '').trim().replace(/\s+/g, ' ');
  if (!n) return null;
  return { id, nombre: n.charAt(0).toUpperCase() + n.slice(1), icono: '✅', grupo: 'otros', tarea: true, unaVez: true, cadaDias: 0, cadaMeses: 0, cadaKm: 0,
    ...(/^\d{4}-\d{2}-\d{2}$/.test(fecha || '') ? { fecha } : {}), creada: iso(), hechos: [] };
}

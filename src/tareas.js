// ✅ Tareas (sin pantalla, para probarlas): viven en e().recordatorios.lista como recordatorios de una vez con
// { tarea: true, unaVez: true, fecha?: 'AAAA-MM-DD' (para cuándo, opcional), nota?, importante?, creada?, hechos: [{ fecha }] }.
// Con fecha avisan arriba ese día como cualquier recordatorio; hechas quedan en 🕘 Historial. La pestaña está en
// react/pantallas/RecordatoriosTareas.tsx y las acciones (tarea-*) en vistas/recordatorios.js.
import { iso, diasEntre, fechaCorta } from './fechas.js';

// Las de antes (de ＋ Anotar rápido, sin la marca) también cuentan: de una vez y sin fecha
export const esTarea = (x) => !!x && (x.tarea === true || (x.unaVez === true && !x.fecha && !x.diario));
export const hechaDe = (x) => ((x.hechos || []).length ? x.hechos[x.hechos.length - 1] : null);

// Para cuándo: sin fecha, vencida, hoy, mañana o más adelante (con el texto corto de la fila)
export function cuandoTarea(x, hoy = iso()) {
  if (!x.fecha) return { tipo: 'sin-fecha', texto: 'Sin fecha', falta: null };
  const falta = diasEntre(hoy, x.fecha);
  if (falta < 0) return { tipo: 'vencida', texto: falta === -1 ? 'Vencía ayer' : 'Vencida hace ' + -falta + ' días', falta };
  if (falta === 0) return { tipo: 'hoy', texto: 'Para hoy', falta };
  if (falta === 1) return { tipo: 'manana', texto: 'Para mañana', falta };
  return { tipo: 'despues', texto: 'Para el ' + fechaCorta(x.fecha) + (falta <= 7 ? ' · en ' + falta + ' días' : ''), falta };
}

// Por hacer: ⭐ primero, luego las que tienen fecha (la más cercana o vencida arriba) y al final las sin fecha, de la
// más nueva a la más vieja. Hechas: la última marcada arriba. Cada una con su índice en la lista (para editarla).
export function tareasDe(lista, hoy = iso()) {
  const todas = (lista || []).map((x, i) => ({ x, i })).filter(({ x }) => esTarea(x));
  const pendientes = todas.filter(({ x }) => !hechaDe(x)).map((t) => ({ ...t, c: cuandoTarea(t.x, hoy) }));
  pendientes.sort((a, b) => (b.x.importante ? 1 : 0) - (a.x.importante ? 1 : 0)
    || (a.x.fecha ? 0 : 1) - (b.x.fecha ? 0 : 1)
    || (a.x.fecha && b.x.fecha ? a.x.fecha.localeCompare(b.x.fecha) : b.i - a.i));
  const hechas = todas.filter(({ x }) => hechaDe(x)).map((t) => ({ ...t, h: hechaDe(t.x) }));
  hechas.sort((a, b) => b.h.fecha.localeCompare(a.h.fecha) || b.i - a.i);
  return { pendientes, hechas };
}

// Las cifras de arriba: por hacer, vencidas, para hoy y hechas en los últimos 7 días
export function resumenTareas(lista, hoy = iso()) {
  const { pendientes, hechas } = tareasDe(lista, hoy);
  return {
    pendientes: pendientes.length,
    vencidas: pendientes.filter((t) => t.c.tipo === 'vencida').length,
    hoy: pendientes.filter((t) => t.c.tipo === 'hoy').length,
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

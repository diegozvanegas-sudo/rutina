// 🎯 Modo «Entrenando» del Gym: mientras el entreno de hoy corre, la pantalla muestra solo el ejercicio en el que vas.
// Aquí las reglas, sin DOM (las pinta src/react/pantallas/GymFoco.tsx; el estado de la vista vive en src/vistas/gym.js).
// grupos: los pasos del día en orden (gruposDia: un ejercicio o una biserie de dos); falta(ej) = le quedan series.

// Qué se ve: 'entrenando' (un ejercicio), 'listo' (🏁 ya hiciste todo) o null (el día completo, como siempre).
// Solo hoy, en la semana actual, en el día que se está entrenando y sin haber tocado «Ver todo».
export function modoFoco({ entreno, diaId, sem, actual, verTodo, pendientes }) {
  if (verTodo || sem !== actual || !entreno || entreno.dia !== diaId || diaId === 'core') return null;
  if (!pendientes) return 'listo';
  return entreno.fin ? null : 'entrenando';
}

const indiceDe = (grupos, id) => (id ? grupos.findIndex((g) => g.some((ej) => ej.id === id)) : -1);
const pendiente = (g, falta) => g.some(falta);

// El paso que se ve: el elegido con ‹ › (si existe) o el del ejercicio en el que vas; si no, el primero pendiente
export function pasoEnFoco(grupos, { actualId, elegido, falta }) {
  const i = indiceDe(grupos, elegido);
  if (i >= 0) return i;
  const a = indiceDe(grupos, actualId);
  if (a >= 0) return a;
  return grupos.findIndex((g) => pendiente(g, falta));
}

// ‹ › da la vuelta
export function moverPaso(grupos, i, n) {
  if (!grupos.length) return -1;
  return (((i + n) % grupos.length) + grupos.length) % grupos.length;
}

// El que sigue: el próximo pendiente después de este (da la vuelta; null si no queda otro)
export function siguientePaso(grupos, i, falta) {
  for (let k = 1; k < grupos.length; k++) {
    const j = (i + k) % grupos.length;
    if (pendiente(grupos[j], falta)) return j;
  }
  return null;
}

// «Ejercicio 3 de 7» y cuántos van listos
export function posicion(grupos, i, falta) {
  return { n: i + 1, total: grupos.length, listos: grupos.filter((g) => !pendiente(g, falta)).length };
}

export const cuantosPendientes = (grupos, falta) => grupos.filter((g) => pendiente(g, falta)).length;

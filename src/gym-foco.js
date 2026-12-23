// 🎯 Modo «Entrenando» del Gym: un ejercicio a la vez. Entra con el reloj del entreno, o al abrir el día si la cuenta es cliente.
// Aquí las reglas, sin DOM (las pinta src/react/pantallas/GymFoco.tsx; el estado de la vista vive en src/vistas/gym.js).
// grupos: los pasos del día en orden (gruposDia: un ejercicio o una biserie de dos); falta(ej) = le quedan series.

// Qué se ve: 'entrenando' (un ejercicio), 'listo' (🏁 ya hiciste todo) o null (el día completo, como siempre).
// Solo la semana actual, sin haber tocado «Ver todo» y nunca en el core.
// Sin reloj: el día completo, salvo una cuenta cliente, que entra directo a un ejercicio.
// Con reloj: solo el día que se está entrenando. Si ya se terminó a medias, vuelve la lista.
export function modoFoco({ entreno, diaId, sem, actual, verTodo, pendientes, cliente }) {
  if (verTodo || sem !== actual || diaId === 'core') return null;
  if (!cliente && (!entreno || entreno.dia !== diaId)) return null;
  if (!pendientes) return 'listo';
  if (!cliente && entreno.fin) return null;
  return 'entrenando';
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

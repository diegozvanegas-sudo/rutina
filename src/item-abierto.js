// Qué elemento de una lista queda abierto cuando la lista cambia (Editar y 🥚 Alimentos). `abierto` es la ruta con su
// puesto («dieta.alimentos.3»): si el elemento se mueve, su ruta cambia y sin esto quedaría abierto el vecino.
const puesto = (abierto, ruta) => {
  if (!abierto || !abierto.startsWith(ruta + '.')) return null;
  const n = abierto.slice(ruta.length + 1);
  return /^\d+$/.test(n) ? Number(n) : null;
};

/** Se cambiaron de lugar el elemento a y el b */
export function trasMover(abierto, ruta, a, b) {
  const i = puesto(abierto, ruta);
  return i === a ? ruta + '.' + b : i === b ? ruta + '.' + a : abierto;
}

/** Se borró el elemento i: si era el abierto, no queda ninguno */
export function trasBorrar(abierto, ruta, i) {
  const n = puesto(abierto, ruta);
  return n == null || n < i ? abierto : n === i ? null : ruta + '.' + (n - 1);
}

/** Se agregó un elemento en el puesto i */
export function trasInsertar(abierto, ruta, i) {
  const n = puesto(abierto, ruta);
  return n == null || n < i ? abierto : ruta + '.' + (n + 1);
}

// 🗂️ Versiones de la rutina: cambiarla (nombre, series, orden, quitar o agregar ejercicios) vale desde la semana actual;
// las semanas anteriores se siguen viendo como se hicieron. Sin pantalla, para poder probarlo.
// est.rutina es siempre la rutina de ahora. est.rutinaVersiones = [{ hasta, rutina }] en orden: cada copia vale para las
// semanas que van hasta `hasta` (y después de la anterior). Los ejercicios y filas guardan su id, así los pesos anotados
// siguen unidos al ejercicio aunque le cambies el nombre.

const copia = (x) => JSON.parse(JSON.stringify(x));
const conDatos = (regs) => !!regs && Object.keys(regs).length > 0;

// La rutina como era esa semana (la de ahora si no hay copia que la cubra)
export function rutinaDeSemana(est, sem) {
  const v = (est.rutinaVersiones || []).find((x) => Number(sem) <= x.hasta);
  return v ? v.rutina : est.rutina || [];
}

// Antes de cambiar la rutina desde la semana `sem`: guarda la de ahora para las semanas anteriores que todavía no tienen
// copia (solo si alguna tiene algo anotado). Devuelve true si guardó una copia nueva.
export function congelarAntesDe(est, sem) {
  const lista = est.rutinaVersiones || [], ultima = lista[lista.length - 1], desde = ultima ? ultima.hasta : 0, hasta = Number(sem) - 1;
  if (!(hasta > desde)) return false;
  const usadas = Object.keys(est.semanas || {}).map(Number).some((n) => n > desde && n <= hasta && conDatos(est.semanas[n]));
  if (!usadas) return false;
  const rutina = copia(est.rutina || []);
  // Si quedó igual a la copia anterior, esa se alarga (no se guardan dos iguales)
  if (ultima && JSON.stringify(ultima.rutina) === JSON.stringify(rutina)) { ultima.hasta = hasta; return false; }
  est.rutinaVersiones = [...lista, { hasta, rutina }];
  return true;
}

// ¿La ruta de Editar es de la rutina? ("rutina", "rutina.0.ejercicios.2.nombre"…)
export const esDeRutina = (ruta) => ruta === 'rutina' || String(ruta || '').startsWith('rutina.');

// El día al que pertenece un ejercicio (objeto) en la rutina de ahora o en cualquier copia
export function diaDelEjercicio(est, ej) {
  for (const r of [est.rutina || [], ...(est.rutinaVersiones || []).map((v) => v.rutina)]) {
    const d = r.find((x) => x.ejercicios.includes(ej));
    if (d) return { d, rutina: r };
  }
  return null;
}

// Qué cambió de una semana a la de ahora (para avisar en una semana pasada): nombres cambiados, quitados y agregados
export function cambiosDesde(est, sem) {
  const antes = rutinaDeSemana(est, sem);
  if (antes === est.rutina) return null;
  const ejs = (r) => new Map(r.flatMap((d) => d.ejercicios.map((ej) => [ej.id, ej.nombre])));
  const a = ejs(antes), b = ejs(est.rutina || []);
  const renombrados = [...a].filter(([id, n]) => b.has(id) && b.get(id) !== n).map(([id, n]) => ({ antes: n, ahora: b.get(id) }));
  const quitados = [...a].filter(([id]) => !b.has(id)).map(([, n]) => n), agregados = [...b].filter(([id]) => !a.has(id)).map(([, n]) => n);
  return renombrados.length || quitados.length || agregados.length ? { renombrados, quitados, agregados } : null;
}

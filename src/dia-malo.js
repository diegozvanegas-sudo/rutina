// 🌧️ Día malo (en 🏠 Hoy): cuando estás sin energía, la app te deja solo lo mínimo para no romper la cadena. Al activarlo, el gym
// de hoy queda en la versión de 30 min y suave (si no lo habías elegido tú, en 🚦 Antes de entrenar); al quitarlo vuelve como
// estaba. dias[fecha].malo = { puso: { min?, energia? }, hechos: { i: true } }. Sin pantalla, para poder probarlo
import { e, guardar, dia } from './estado.js';
import { iso } from './fechas.js';

export const MINIMO = [
  { ic: '🏋️', t: 'Gym de 30 minutos, suave', d: 'Ya te lo dejé así en el Gym: mismo peso, sin fallo. Si no toca gym, camina 10 minutos.', ir: '#gym' },
  { ic: '🍳', t: 'Come simple y cumple la proteína', d: 'Algo del congelador, huevos o atún. Hoy lo único que cuenta es la proteína.' },
  { ic: '💧', t: 'Agua y 10 minutos afuera', d: 'La luz y moverte un poco bajan el cansancio más que el café.' },
  { ic: '📌', t: 'Una sola tarea pequeña', d: 'La que más te quite peso de encima. Lo demás puede esperar a mañana.' },
  { ic: '🛏️', t: 'A la cama 30 minutos antes', d: 'Celular fuera de la cama. Mañana vuelves a lo normal.' },
];
export const esMalo = (fecha = iso(), est = e()) => !!(((est.dias || {})[fecha] || {}).malo);
export const hechosMalo = (fecha = iso(), est = e()) => ((((est.dias || {})[fecha] || {}).malo || {}).hechos) || {};

export function alternarMalo(fecha = iso()) {
  const d = dia(fecha);
  if (d.malo) {
    const l = d.listo || {}, puso = d.malo.puso || {};
    for (const k of Object.keys(puso)) if (l[k] === puso[k]) delete l[k];
    if (d.listo && !Object.keys(d.listo).length) delete d.listo;
    delete d.malo;
  } else {
    const l = (d.listo ??= {}), puso = {};
    if (l.min == null) l.min = puso.min = 30;
    if (l.energia == null) l.energia = puso.energia = 1;
    d.malo = { puso };
  }
  guardar();
  return !!d.malo;
}
export function marcarMinimo(i, fecha = iso()) {
  const d = dia(fecha);
  if (!d.malo || !MINIMO[i]) return false;
  const h = (d.malo.hechos ??= {});
  if (h[i]) delete h[i]; else h[i] = true;
  guardar();
  return !!h[i];
}

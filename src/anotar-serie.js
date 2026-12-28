// ✍️ Con qué peso queda una fila al anotarle una serie: el ÚNICO lugar donde se decide. Lo usan los tres caminos: ＋ Serie en
// el día, la ronda de la biserie y la hoja 🏋️ Gym de hoy (vistas/gym.js anotarSeries). Sin pantalla, para poder probarlo.
import { numero, repsDe } from './gym.js';

export const textoPeso = (n) => String(n).replace('.', ',');

// reg: lo que ya hay en la fila · pedido: el peso de la casilla de la hoja (null si no hay) · sugerido: el de hoy
// (src/peso-hoy.js) · tope: el de la máquina en la unidad de la fila (null si no tiene) · propio: va con tu peso corporal
// Devuelve { peso, alTope }: peso = texto para guardar, o null si no se toca. alTope: se bajó al máximo de la máquina
export function pesoAlAnotar({ reg = {}, pedido = null, sugerido = null, tope = null, propio = false }) {
  if (propio) return { peso: null, alTope: false };
  const hay = String(reg.peso || '').trim(), n = pedido ?? (hay ? numero(hay) : sugerido);
  if (n == null) return { peso: null, alTope: false };
  // Con series ya hechas no se baja: ese peso es el que de verdad se levantó en ellas
  if (tope != null && n > tope + 0.01 && !repsDe(reg.reps).length) return { peso: textoPeso(tope), alTope: true };
  return { peso: pedido == null && hay ? null : textoPeso(n), alTope: false };
}

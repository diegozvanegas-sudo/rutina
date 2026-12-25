// 🏋️ Máquinas que no tienen más peso. Si la meta quiere pasar el tope, se queda ahí y el avance es otro:
// 15 s menos de descanso (hasta 60 s) o, si el descanso ya es corto, bajar en 3 segundos.
// Los cuatro de abajo son los de Diego. En las demás máquinas se pregunta al querer subir.
// La respuesta queda en e().config.topesMaquina[id]: un número (kg), { peso, unidad: 'discos' } si se contó en discos,
// o 0 si dijeron que sí hay más. Un tope en discos no frena un peso en kg, ni al revés: no se sabe cuánto pesa cada disco.
import { formatoPeso, numero } from './gym.js';
import { reloj } from './fechas.js';

const CONOCIDOS = [
  ['elevaciones de pantorrilla', 134],
  ['extension de cuadriceps', 134],
  ['maquina laterales', 91],
  ['apertura pecho maquina', 134],
];

const llano = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function topeConocido(nombre) {
  const n = llano(nombre);
  const x = CONOCIDOS.find(([k]) => n === k || n.includes(k));
  return x ? Number(x[1]) : null;
}

// Barra (aunque el nombre diga «barra/máquina») no se pregunta: siempre se le puede poner más disco.
export function esMaquina(nombre) {
  if (topeConocido(nombre) != null) return true;
  const n = llano(nombre);
  if (!n || /barra|olimpic/.test(n)) return false;
  return /maquina|polea|cable|jalon|prensa|smith|cruce|pec.?deck|contractor/.test(n);
}

// Lo que se escribió en la casilla: vacío borra (vuelve al conocido), 0 = sin tope, un número = ese máximo.
export function topePedido(texto) {
  const c = String(texto ?? '').trim().replace(',', '.');
  if (!c) return { ok: true, valor: null };
  const n = Number(c);
  if (!Number.isFinite(n) || n < 0) return { ok: false, valor: null };
  return { ok: true, valor: n === 0 ? 0 : n };
}

// Lo guardado para esa casilla. Vacío si sigue el conocido o no hay tope. "0" si dijeron que no tiene.
export function textoTopeGuardado(ej, config) {
  const g = config && ej ? config[ej.id] : undefined;
  if (g === 0) return '0';
  if (typeof g === 'number' && g > 0) return String(g).replace('.', ',');
  return '';
}

// El tope que se dijo en discos (null si es en kg o no hay)
export const topeEnDiscos = (ej, config) => { const g = config && ej ? config[ej.id] : null; return g && g.unidad === 'discos' && g.peso > 0 ? Number(g.peso) : null; };

// null = no hay tope (o dijeron que sí hay más). Un número = no pasar de ahí.
export function topeDe(ej, config, unidad = 'kg') {
  if (!ej) return null;
  const guardado = config && config[ej.id];
  if (guardado === 0) return null;
  if (unidad === 'discos') return topeEnDiscos(ej, config);
  if (guardado > 0) return Number(guardado);
  return topeConocido(ej.nombre);
}

export function planBMaquina(peso, unidad, descanso) {
  const u = unidad || 'kg', d = Number(descanso) || 0;
  const base = 'La máquina no da más de ' + formatoPeso(peso) + ' ' + u + '.';
  if (d > 60) {
    const nuevo = Math.max(60, d - 15);
    return { metodo: 'descanso', descanso: nuevo, texto: base + ' Hoy el mismo peso y descansa ' + reloj(nuevo) + ' en vez de ' + reloj(d) + '.' };
  }
  return { metodo: 'lento', descanso: d || null, texto: base + ' Hoy el mismo peso, bajando en 3 segundos.' };
}

// El paso de después, por si el de hoy sale fácil. No cambia el peso a mitad del ejercicio.
export function planBSiguiente(plan) {
  if (!plan) return '';
  if (plan.metodo === 'lento') return 'Si bajando en 3 segundos igual sale fácil, hazlo de otra forma (otra máquina o otro ángulo).';
  const d = Number(plan.descanso) || 0;
  if (d > 60) {
    const otro = Math.max(60, d - 15);
    return 'Si con ese descanso igual llegas fácil, la próxima descansa ' + reloj(otro) + ' en vez de ' + reloj(d) + '.';
  }
  return 'Si con ese descanso igual llegas fácil, la próxima baja en 3 segundos.';
}

// Si la meta sube por encima del tope, la deja en el tope. Si no hay tope, no la toca.
export function aplicarTope(meta, ej, config, fila) {
  if (!meta || !meta.sube || !ej) return meta;
  const tope = topeDe(ej, config, meta.unidad || 'kg');
  const peso = numero(meta.peso);
  if (tope == null || peso == null || peso <= tope + 0.01) return meta;
  const u = meta.unidad || 'kg', plan = planBMaquina(tope, u, fila && fila.descanso);
  const rango = fila && fila.min ? (fila.max > fila.min ? fila.min + '-' + fila.max : String(fila.max || fila.min)) : '';
  return { ...meta, sube: false, peso: tope, reps: fila && fila.max ? fila.max : meta.reps, series: null, saltoGrande: null,
    texto: formatoPeso(tope) + ' ' + u + (rango ? ' × ' + rango : ''), motivo: plan.texto, topeMaquina: plan };
}

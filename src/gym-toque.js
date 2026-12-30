// 👆 Anotar una serie de un toque (Gym en modo Directo): con qué reps viene llena la serie y cómo se corrige o se quita una ya
// hecha. Sin pantalla. Las usan src/vistas/gym.js (gym-toque, gym-corregir, gym-borrar-serie) y pantallas/GymToque.tsx
import { numero, repsDe, rirDeSerie, recortarRirs } from './gym.js';

export const rirValido = (v) => v != null && v !== '' && Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 4;
export const repsValidas = (n) => Number.isFinite(n) && n > 0 && n <= 200;

// Las reps de la serie que sigue: las de tu serie anterior de hoy; en la primera, las de la última vez. Si hoy toca más peso
// que la última vez (o no hay última vez), el mínimo del plan: con más peso no se esperan las mismas reps
export function repsSugeridas({ fila, reg, ult, peso = null }) {
  const hoy = repsDe(reg && reg.reps);
  if (hoy.length) return hoy[hoy.length - 1];
  const antes = repsDe(ult && ult.reps)[0], pesoAntes = numero(ult && ult.peso), min = (fila && fila.min) || 1;
  if (!(antes > 0)) return min;
  return peso != null && pesoAntes != null && peso > pesoAntes + 0.01 ? min : antes;
}

// El peso un salto más o menos, sin pasar de 0 ni del máximo de la máquina. Vacío: el primer salto
export function moverPeso(peso, sentido, paso, tope = null) {
  const n = Math.max(0, Math.round(((peso ?? 0) + sentido * paso) * 100) / 100);
  return tope != null && sentido > 0 ? Math.max(Math.min(n, tope), Math.min(peso ?? 0, n)) : n;
}

// Las reps de la fila con la serie k cambiada, en el texto que se guarda («9 8,5 8»)
export const conSerie = (reg, k, reps) => repsDe(reg.reps).map((n, i) => String(i === k ? reps : n).replace('.', ',')).join(' ');

// Quita la serie k con todo lo suyo (Te quedaban, la hora y las marcas de registro raro), sin correr lo de las demás
export function quitarSerie(reg, k) {
  const reps = repsDe(reg.reps), n = reps.length, sin = (l) => l.filter((_, i) => i !== k);
  if (!Number.isInteger(k) || k < 0 || k >= n) return reg;
  const rirs = sin(reps.map((_, i) => rirDeSerie(reg, i)));
  if (Array.isArray(reg.horas)) { reg.horas = sin(reg.horas); if (!reg.horas.some((x) => x != null)) delete reg.horas; }
  for (const c of ['incompletas', 'revisadas']) {
    if (!Array.isArray(reg[c])) continue;
    reg[c] = reg[c].filter((x) => x === 'p' || Number(x) !== k).map((x) => (x !== 'p' && Number(x) > k ? Number(x) - 1 : x));
    if (!reg[c].length) delete reg[c];
  }
  reg.reps = sin(reps).map((x) => String(x).replace('.', ',')).join(' ');
  return recortarRirs(reg, rirs);
}

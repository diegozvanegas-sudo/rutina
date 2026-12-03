// 🧠 El motor en este equipo (src/motor.js hace las cuentas). Ligero: al abrir la app si lo último tiene más de 6 h, y
// cuando cambian los datos. Prendido (interruptor de este equipo, localStorage 'rutina.motor'; no va a la nube): completo,
// con todo el historial, al abrir, cada 30 minutos mientras la app está abierta y cuando cambian los datos.
// El resultado va en e().motor y viaja por la nube: lo que calcula el PC lo ve el celular. Solo se guarda si cambió algo
// (o si lo último es de otro día / de hace más de 6 h), para no mandar a la nube a cada rato.
import { e, guardar, alCambiar } from './estado.js';
import { iso } from './fechas.js';
import { correrMotor, huella } from './motor.js';
import { faseDe } from './analisis.js';
import { registrar, toast } from './ui.js';

const CLAVE = 'rutina.motor', HORAS_VIEJO = 6, CADA = 30 * 60 * 1000, ESPERA_CAMBIO = 90 * 1000;
export const prendido = () => { try { return localStorage.getItem(CLAVE) === '1'; } catch { return false; } };
export const equipo = () => (typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? '📱 Celular' : '💻 PC');
let reloj = null, espera = null, corriendo = false;

// Calcula y guarda si hace falta. Devuelve el resultado (también si no lo guardó)
export function calcular(completo = prendido(), forzar = false) {
  const est = e();
  if (!est || corriendo) return est && est.motor;
  corriendo = true;
  try {
    const hoy = iso(), r = correrMotor(est, hoy, { completo, equipo: equipo(), hora: Date.now(), fase: faseDe(hoy, est) });
    const prev = est.motor, viejo = !prev || prev.fecha !== hoy || Date.now() - (prev.hora || 0) > HORAS_VIEJO * 3600 * 1000;
    // Un ligero no pisa un completo reciente del mismo día (el del PC vale más)
    if (!forzar && prev && prev.nivel === 'completo' && !completo && !viejo) return prev;
    if (forzar || viejo || huella(prev) !== huella(r)) { est.motor = r; guardar(); }
    return est.motor;
  } finally { corriendo = false; }
}
export function prender(si) {
  try { localStorage.setItem(CLAVE, si ? '1' : '0'); } catch { /* sin almacenamiento */ }
  programar();
  return calcular(si, true);
}
function programar() {
  clearInterval(reloj);
  reloj = prendido() ? setInterval(() => calcular(true), CADA) : null;
}
export function iniciarMotor() {
  setTimeout(() => { calcular(prendido()); programar(); }, 4000);
  // Cuando cambian los datos (anotar una serie, una comida…), con calma: 90 s después del último cambio
  alCambiar(() => { clearTimeout(espera); espera = setTimeout(() => calcular(prendido()), ESPERA_CAMBIO); });
}

// Botones de 📈 Progreso (src/react/pantallas/ProgresoMotor.tsx)
registrar({
  'motor-prender'(_, el) { const si = !!(el && el.checked); prender(si); toast(si ? '🧠 Motor prendido en este equipo: calcula con todo tu historial cada 30 min' : 'Motor apagado en este equipo (sigue el cálculo ligero)'); },
  'motor-calcular'() { calcular(prendido(), true); toast('🧠 Listo: decisiones al día'); },
});

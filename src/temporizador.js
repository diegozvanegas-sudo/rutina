// Un temporizador a la vez (descanso del gym, colgarse 60 s). Se guarda la hora de fin: sigue bien aunque se cierre la app.
import { e, guardar, guardarAqui, dia } from './estado.js';
import { pitido, prepararAudio } from './ui.js';
import { iso } from './fechas.js';
import { avisar, avisosActivos } from './avisos.js';

export function iniciar(tipo, segundos, nombre, datos = {}) {
  prepararAudio();
  e().activo = { tipo, nombre, total: segundos, fin: Date.now() + segundos * 1000, ...datos };
  guardarAqui();
}
export function detener() { e().activo = null; guardarAqui(); }
// seg negativo resta (−15 s del modo Entrenando): nunca antes de ahora
export function sumar(seg) {
  const a = e().activo;
  if (!a) return;
  a.fin = Math.max(Date.now(), Math.max(Date.now(), a.fin) + seg * 1000);
  a.total = Math.max(1, a.total + seg);
  guardarAqui();
}
export function restante() {
  const a = e().activo;
  return a ? (a.fin - Date.now()) / 1000 : 0;
}

// Se llama cada medio segundo desde main.js
export function revisar() {
  const a = e().activo;
  if (!a || Date.now() < a.fin) return;
  e().activo = null;
  if (a.tipo === 'habito') {
    const h = dia(a.fecha || iso()).habitos;
    h[a.habito] ??= { ts: Date.now() };
  }
  pitido(3);
  // Con la pantalla apagada o en otra app, el pitido no se oye: aviso del celular
  if (typeof document !== 'undefined' && document.hidden && avisosActivos()) avisar(a.tipo === 'descanso' ? '⏱ Descanso terminado' : '⏱ Tiempo', a.nombre || 'Sigue con la siguiente serie', 'temporizador');
  guardar();
}

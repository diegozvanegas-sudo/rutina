// 🎯 Metas grandes: hasta 3 metas de meses (plata, cuerpo, carrera…) con fecha límite, un número para medir el avance
// (opcional) y un solo paso por semana. El domingo se elige el paso de la semana que viene. Sin pantalla, para probarlo:
// la pintan MiVida.tsx (tarjeta completa) y HoyTarjetas.tsx (el paso de esta semana); acciones meta-g-* en vistas/mivida.js.
// Distinto de las fichas "Mis metas (12 pasos)" de Fénix, que son para pensar la meta; esto es para avanzarla cada semana.
// est.metasGrandes = [{ id, area, texto, limite, unidad, inicio, actual, objetivo, creada, lograda, pasos: { lunes: { texto, hecho } } }]
import { e } from './estado.js';
import { iso, sumarDias, diasEntre, diaSemana, lunesDeFecha } from './fechas.js';

export const AREAS_META = [['plata', '💰', 'Plata'], ['cuerpo', '💪', 'Cuerpo'], ['carrera', '🚀', 'Carrera'], ['otra', '⭐', 'Otra']];
export const MAX_METAS = 3;
export const iconoArea = (a) => (AREAS_META.find(([k]) => k === a) || AREAS_META[3])[1];

export const metasGrandes = (est = e()) => (est.metasGrandes ??= []);
export const activas = (est = e()) => metasGrandes(est).filter((m) => !m.lograda);

// Lo que se escribe en un campo: '1.500.000' y '2.000' (miles), '82,5' y '82.5' (decimales); '' = sin número
export function numeroEscrito(v) {
  let t = String(v ?? '').trim().replace(/\s|\$/g, '');
  if (!t) return '';
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return Number.isFinite(Number(t)) ? Number(t) : '';
}
const num = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v));
export function nuevaMeta({ area = 'otra', texto, limite = '', unidad = '', inicio = '', objetivo = '' }, hoy = iso(), est = e()) {
  texto = String(texto || '').trim();
  if (!texto) return { error: 'Escribe la meta' };
  if (activas(est).length >= MAX_METAS) return { error: 'Ya tienes ' + MAX_METAS + ' metas: termina o borra una antes. Pocas metas se cumplen; muchas, no.' };
  if (limite && limite <= hoy) return { error: 'La fecha límite tiene que ser después de hoy' };
  const m = { id: 'm' + Date.now().toString(36), area, texto, limite, unidad: String(unidad || '').trim(), inicio: num(inicio), actual: num(inicio), objetivo: num(objetivo), creada: hoy, lograda: '', pasos: {} };
  metasGrandes(est).push(m);
  return { meta: m };
}

// 0..1, o null si la meta no tiene número de inicio y de meta. Sirve para subir (ahorrar) y para bajar (peso, deuda)
export function avance(m) {
  if (m.inicio == null || m.objetivo == null || m.inicio === m.objetivo) return null;
  const a = m.actual == null ? m.inicio : m.actual;
  return Math.max(0, Math.min(1, (a - m.inicio) / (m.objetivo - m.inicio)));
}
// Parte del tiempo que ya pasó, de la creación a la fecha límite (null sin fecha)
export function tiempo(m, hoy = iso()) {
  if (!m.limite) return null;
  const total = diasEntre(m.creada, m.limite);
  return total > 0 ? Math.max(0, Math.min(1, diasEntre(m.creada, hoy) / total)) : 1;
}
// 'lograda' | 'vencida' | 'atrasada' (más de 10 puntos detrás del tiempo) | 'a tiempo' | null (sin número o sin fecha)
export function ritmo(m, hoy = iso()) {
  const a = avance(m), t = tiempo(m, hoy);
  if (a === 1) return 'lograda';
  if (m.limite && hoy > m.limite) return 'vencida';
  if (a == null || t == null) return null;
  return a + 0.1 < t ? 'atrasada' : 'a tiempo';
}
export const diasQuedan = (m, hoy = iso()) => (m.limite ? diasEntre(hoy, m.limite) : null);

// El paso de una semana (la clave es su lunes). El domingo, el que se elige es el de la semana que viene
export const semanaDePaso = (hoy = iso()) => lunesDeFecha(hoy);
export const esDomingo = (hoy = iso()) => diaSemana(hoy) === 7;
export const pasoDe = (m, lunes) => (m.pasos || {})[lunes] || null;
export function ponerPaso(m, lunes, texto) {
  texto = String(texto || '').trim();
  m.pasos ??= {};
  if (!texto) delete m.pasos[lunes];
  else m.pasos[lunes] = { ...(m.pasos[lunes] || {}), texto };
}
export function marcarPaso(m, lunes) {
  const p = pasoDe(m, lunes);
  if (p) p.hecho = !p.hecho;
  return p;
}

// Semanas con el paso hecho, de las últimas n desde que existe la meta (la actual cuenta solo si ya está hecha)
export function constancia(m, hoy = iso(), n = 8) {
  const esta = semanaDePaso(hoy), desde = lunesDeFecha(m.creada);
  let hechas = 0, total = 0;
  for (let i = 0; i < n; i++) {
    const l = sumarDias(esta, -7 * i);
    if (l < desde) break;
    const hecho = !!(pasoDe(m, l) || {}).hecho;
    if (i === 0 && !hecho) continue;
    total++; if (hecho) hechas++;
  }
  return { hechas, total };
}

// Para Hoy: cada meta activa con el paso de esta semana; el domingo, también el de la próxima
export function pasosDeHoy(hoy = iso(), est = e()) {
  const lunes = semanaDePaso(hoy), proxima = sumarDias(lunes, 7), domingo = esDomingo(hoy);
  return activas(est).map((m) => ({ m, lunes, paso: pasoDe(m, lunes), proxima: domingo ? proxima : null, pasoProxima: domingo ? pasoDe(m, proxima) : null }));
}

// 🗓️ Mi día por horas: el día de hoy en bloques (levantarte, comidas, trabajo profundo, gym o fútbol, estudio, cierre, cama)
// más los avisos y recordatorios con hora. Lo que la app ya sabe sale de ahí (la hora del partido y la de dormir son las de
// los avisos); lo demás tiene una hora de partida que cada quien mueve (config.dia.horas[k]) o quita del día
// (config.dia.ocultos[k]). Sin pantalla ni estado: recibe todo, para probarlo. La pinta DiaHoras.tsx (tarjeta de Hoy).
import { diaSemana } from './fechas.js';

export const aMin = (h) => (/^\d{1,2}:\d{2}$/.test(h || '') ? Number(h.split(':')[0]) * 60 + Number(h.split(':')[1]) : null);
export const aHora = (m) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };

// k: [icono, nombre, minutos, hora de partida]. 'cama' y 'futbol' salen de los avisos; 'cierre', de la cama
export const BLOQUES = {
  levantarse: ['☀️', 'Levantarte y primera hora', 45, null],
  desayuno: ['🍳', 'Desayuno', 30, '07:00'],
  trabajo: ['🧠', 'Trabajo profundo, sin celular', 120, '08:00'],
  almuerzo: ['🍽️', 'Almuerzo', 45, '12:30'],
  gym: ['🏋️', 'Gym', 75, '17:30'],
  futbol: ['⚽', 'Fútbol', 90, null],
  cena: ['🍲', 'Cena', 30, '19:30'],
  estudio: ['🎓', 'Estudio', 20, '20:30'],
  cierre: ['🌙', 'Cierre del día', 15, null],
  cama: ['🛏️', 'A la cama', 0, null],
};
// Avisos de la app que entran en el día (los demás ya están en un bloque o solo salen si hace falta)
const AVISOS_DIA = ['pastilla', 'pre-partido', 'platano', 'como-fue', 'revision'];

// d = { config, fecha, gym: { nombre } | null (si toca gym hoy), futbol (juega hoy), cama 'HH:MM', partido 'HH:MM',
//       avisos: [{ id, hora, icono, nombre }], recordatorios: [{ id, hora, icono, nombre }] }
// → { lista: [{ k, icono, nombre, hora, fin, min, tipo: 'bloque' | 'aviso', mover }] por hora, cruces: [[k, k]], ocultos: [k] }
export function diaPorHoras(d) {
  const cfg = (d.config && d.config.dia) || {}, horas = cfg.horas || {}, ocultos = cfg.ocultos || {}, semana = diaSemana(d.fecha) <= 5;
  const pastilla = (d.avisos || []).find((a) => a.id === 'pastilla');
  const partida = {
    levantarse: (pastilla && pastilla.hora) || '06:00',
    cierre: aHora((aMin(d.cama) ?? 23 * 60) - 45),
    cama: d.cama || '23:00',
    futbol: d.partido || '20:00',
  };
  const toca = { trabajo: semana, gym: !!d.gym && !d.futbol, futbol: !!d.futbol };
  const lista = [], quitados = [];
  for (const [k, [icono, nombre, min, def]] of Object.entries(BLOQUES)) {
    if (toca[k] === false) continue;
    if (ocultos[k]) { quitados.push(k); continue; }
    const hora = (k === 'cama' || k === 'futbol' ? null : horas[k]) || def || partida[k];
    const m = aMin(hora);
    lista.push({ k, icono, nombre: k === 'gym' && d.gym.nombre ? 'Gym · ' + d.gym.nombre : nombre, hora, min, fin: min ? aHora(m + min) : null, tipo: 'bloque', mover: k !== 'cierre' });
  }
  for (const a of d.avisos || []) if (AVISOS_DIA.includes(a.id)) lista.push({ k: 'aviso-' + a.id, icono: a.icono, nombre: a.nombre, hora: a.hora, min: 0, fin: null, tipo: 'aviso', mover: false });
  for (const r of d.recordatorios || []) lista.push({ k: 'rec-' + r.id, icono: r.icono || '🔔', nombre: r.nombre, hora: r.hora, min: 0, fin: null, tipo: 'aviso', mover: false });
  // Por hora; lo de la madrugada (antes de las 4) va al final, después de la cama
  const orden = (x) => { const m = aMin(x.hora) ?? 0; return m < 240 ? m + 1440 : m; };
  lista.sort((a, b) => orden(a) - orden(b) || (a.tipo === 'bloque' ? -1 : 1));
  // Bloques que se pisan (con al menos 10 minutos encima)
  const conTiempo = lista.filter((x) => x.min > 0), cruces = [];
  for (let i = 0; i < conTiempo.length; i++) for (let j = i + 1; j < conTiempo.length; j++) {
    const a = conTiempo[i], b = conTiempo[j], ai = orden(a), bi = orden(b);
    if (Math.min(ai + a.min, bi + b.min) - Math.max(ai, bi) >= 10) cruces.push([a.k, b.k]);
  }
  return { lista, cruces, ocultos: quitados };
}

// El índice de lo que va ahora (el bloque en curso o, si no hay, lo siguiente); lista.length si ya pasó todo
export function indiceAhora(lista, minutoDelDia) {
  const m = minutoDelDia < 240 ? minutoDelDia + 1440 : minutoDelDia, o = (x) => { const v = aMin(x.hora) ?? 0; return v < 240 ? v + 1440 : v; };
  const enCurso = lista.findIndex((x) => x.min > 0 && o(x) <= m && m < o(x) + x.min);
  if (enCurso >= 0) return enCurso;
  const sig = lista.findIndex((x) => o(x) >= m);
  return sig < 0 ? lista.length : sig;
}

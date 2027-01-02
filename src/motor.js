// 🧠 Motor propio: decide sin Claude con tus datos. No es conciencia: mide qué te pasa a ti (ritmo de fuerza, articulaciones
// que se quejan, sueño, proteína, ritmo del peso, carga) y saca las decisiones importantes de la semana, ordenadas por
// impacto. Sin pantalla, para poder probarlo. Lo corre src/motor-equipo.js en el celular o en el PC (ligero al abrir;
// completo, con todo el historial, si el motor está prendido en ese equipo) y lo guarda en est.motor, que viaja por la
// nube: lo que calcula el PC lo ve el celular. Lo muestra 📈 Progreso.
import { semanaDe, sumarDias, lunesDeFecha } from './fechas.js';
import { promedioSueno } from './registro.js';
import { progresoMes, historial, lineasFuerza } from './gym.js';
import { sinDescargas, sinPausas, sugerirDescarga } from './descarga.js';
import { FASES, PROTEINA_MIN, cargaArticulaciones, cuidadoSemana, CUIDADO_SEMANA } from './progresion.js';
import { molestiasRecientes, ARTICULACIONES, BANCO_DE } from './articulaciones.js';
import { rutinaConExtras, semanaConExtras } from './dia-extra.js';
import { base } from './recomendaciones.js';

export const VERSION_MOTOR = 1;
const f1 = (n) => (Math.round(n * 10) / 10).toLocaleString('es-CO');
const pct = (x) => (x >= 0 ? '+' : '') + f1(x * 100) + ' %';
const CON_ARTICULO = { hombro: 'el hombro', codo: 'el codo', muneca: 'la muñeca', espalda: 'la espalda baja', cadera: 'la cadera', rodilla: 'la rodilla', tobillo: 'el tobillo' };
const nombreArt = (z) => ARTICULACIONES[z].split(' ').slice(1).join(' ').toLowerCase();

// Ritmo de fuerza por semana de cada ejercicio (1RM estimado, de la primera a la última de la ventana) y la mediana
export function ritmoFuerza(est, sem, ventana = 8) {
  const semanas = sinDescargas(est.semanas, est), lista = [];
  for (const l of lineasFuerza((est.rutina || []).filter((d) => d.id !== 'core'))) {
    const h = historial(semanas, rutinaConExtras(est), l.ej, 0, sem, l.v).filter((p) => p.semana > 0 && p.semana > sem - ventana);
    if (h.length < 3) continue;
    const a = h[0], b = h[h.length - 1], n = b.semana - a.semana;
    if (n > 0 && a.rm > 0) lista.push({ nombre: l.nombre, semanal: (b.rm / a.rm - 1) / n, puntos: h.length });
  }
  const orden = lista.map((x) => x.semanal).sort((x, y) => x - y);
  return { ejercicios: lista, mediana: orden.length ? orden[Math.floor(orden.length / 2)] : null };
}

// Lo que el motor «sabe» de ti. completo: con todo el historial (más lento; lo hace el motor prendido)
export function perfilDe(est, hoy, { sem = semanaDe(hoy), completo = false, fase = null } = {}) {
  const molestias = molestiasRecientes(est, hoy, completo ? 90 : 28), porZona = {};
  for (const m of molestias) if (m.zona) porZona[m.zona] = (porZona[m.zona] || 0) + 1;
  const suenos = promedioSueno(est.dias || {}, Array.from({ length: 7 }, (_, i) => sumarDias(hoy, -i)));
  const fuerza = ritmoFuerza(est, sem, completo ? 52 : 8);
  return {
    ritmoFuerza: fuerza.mediana, ejerciciosConRitmo: fuerza.ejercicios.length,
    sensibles: Object.entries(porZona).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([zona, veces]) => ({ zona, veces })),
    sueno: suenos && suenos.noches >= 3 ? suenos.horas : null,
    estancados: progresoMes(sinPausas(est.semanas, est), rutinaConExtras(est), sem).filter((x) => x.est && x.est.estancado).map((x) => x.nombre),
    fase: fase && fase.fase, gkg: fase && fase.gkg != null ? Math.round(fase.gkg * 100) / 100 : null, tope: fase && fase.tope,
    ventanaDias: completo ? 90 : 28,
  };
}

// Las decisiones de la semana: [{ id, impacto 1-3, titulo, porque, ir }], las más importantes primero (máximo 6)
// fase: la de analisis.js faseDe (fase, peso, meta, ritmo kg/semana, gkg, tope)
// pesos: tasa de acierto por tipo (src/recomendaciones.js aciertos): desempata las de igual impacto
/** @param {any} est @param {string} hoy @param {any} perfil @param {{ sem?: number, fase?: any, pesos?: Record<string, number> }} [o] */
export function decisionesDe(est, hoy, perfil, { sem = semanaDe(hoy), fase = null, pesos = {} } = {}) {
  const out = [], poner = (id, impacto, titulo, porque, ir) => out.push({ id, impacto, titulo, porque, ir });
  // 🦴 Carga por articulación que subió de golpe con molestia
  const carga = cargaArticulaciones(est, sem, (s) => semanaConExtras(est, s), molestiasRecientes(est, hoy));
  for (const x of carga.zonas.filter((z) => z.alerta)) poner('carga-' + x.zona, 3, '⚠️ Baja 2-4 series de ' + nombreArt(x.zona) + ' esta semana', 'Su carga subió ' + pct(x.sube) + ' contra tus últimas semanas y te molestó hace poco.', '#gym/resumen');
  // ⚖️ Peso: bajar más de 1 % por semana se come el músculo; en corte sin bajar, no hay corte
  if (fase && fase.peso && fase.ritmo != null) {
    const porSemana = fase.ritmo / fase.peso;
    // ⚡ La primera semana del minicut baja más porque parte es agua: todavía no se cambia la comida
    if (porSemana < -0.01 && !(fase.mini && fase.mini <= 7)) poner('peso-rapido', 3, '🐢 Estás bajando muy rápido', 'Vas en ' + f1(fase.ritmo) + ' kg por semana (más de 1 % de tu peso): así se pierde músculo. Come ~200 kcal más al día.', '#dieta/peso');
    else if (fase.fase === 'corte' && fase.ritmo > 0.1) poner('peso-sube', 2, '⚖️ Tu meta es bajar, pero el peso sube', 'Vas en +' + f1(fase.ritmo) + ' kg por semana. Revisa porciones y lo que comes fuera del plan.', '#dieta');
  }
  // 🍗 Proteína
  if (perfil.gkg != null && perfil.gkg < PROTEINA_MIN) poner('proteina', 3, '🍗 Sube la proteína', 'Vas en ' + f1(perfil.gkg) + ' g por kg (meta ' + f1(PROTEINA_MIN) + '-2): ' + (fase && fase.peso ? 'unos ' + Math.round(fase.peso * 1.8) + ' g al día. ' : '') + 'Sin eso la fuerza no sube y la app sube menos ejercicios.', '#dieta');
  // 😴 Sueño
  if (perfil.sueno != null && perfil.sueno < 6.5) poner('sueno', 2, '😴 Duerme más antes que entrenar más', 'Promedio de ' + f1(perfil.sueno) + ' h esta semana: con menos de 7 se recupera peor y el semáforo no te deja subir.', '#hoy');
  // 🛡️ Articulaciones que se quejan seguido: su ejercicio de cuidado 3 veces esta semana
  const hechos = cuidadoSemana(est, lunesDeFecha(hoy));
  for (const s of perfil.sensibles.slice(0, 2)) {
    const zb = BANCO_DE[s.zona], n = hechos[zb] || 0;
    if (n < CUIDADO_SEMANA) poner('cuidar-' + s.zona, 2, '🛡️ Cuida ' + CON_ARTICULO[s.zona], 'Te molestó ' + s.veces + ' veces en ' + perfil.ventanaDias + ' días. Haz su ejercicio de 🛡️ Cuida tus articulaciones 3 veces esta semana (llevas ' + n + ').', '#gym');
  }
  // 🔻 Descarga
  const desc = sugerirDescarga(sem, est);
  if (desc) poner('descarga', 2, '🔻 Toca semana de descarga', desc.texto, '#gym');
  // 🔁 Estancados
  if (perfil.estancados.length) poner('estancados', perfil.estancados.length >= 3 ? 2 : 1, '🔁 ' + (perfil.estancados.length === 1 ? perfil.estancados[0] + ' no avanza' : perfil.estancados.length + ' ejercicios no avanzan'), perfil.estancados.slice(0, 3).join(', ') + ': cambia el rango de reps o la variante 3 semanas (insistir igual no sirve).', '#gym/resumen');
  // 🎚️ La fase (informativo)
  if (fase && fase.mini) poner('fase', 1, '⚡ Minicut: un tercio menos de series', 'El Gym ya trae las series recortadas. Mismo peso, sin subir y 2-3 reps en reserva: mantener la fuerza ya es ganar.', '#gym');
  else if (fase && FASES[fase.fase]) poner('fase', 1, FASES[fase.fase].nombre + ': suben máximo ' + fase.tope + ' por sesión', FASES[fase.fase].texto + (perfil.ritmoFuerza == null ? '' : Math.abs(perfil.ritmoFuerza) < 0.0005 ? ' Tu fuerza está estable.' : ' Tu fuerza va en ' + pct(perfil.ritmoFuerza) + ' por semana.'), '#gym');
  const peso = (d) => pesos[base(d.id)] ?? 0.5;
  return out.sort((a, b) => b.impacto - a.impacto || peso(b) - peso(a)).slice(0, 6);
}

// Todo junto. equipo: '💻 PC' o '📱 Celular'; hora: Date.now() (no entra a la comparación de si cambió algo)
/** @param {any} est @param {string} hoy @param {{ completo?: boolean, equipo?: string, hora?: number, fase?: any, pesos?: Record<string, number> }} [o] */
export function correrMotor(est, hoy, { completo = false, equipo = '', hora = 0, fase = null, pesos = {} } = {}) {
  const sem = Math.max(1, semanaDe(hoy), est.semanaAbierta || 0);
  const perfil = perfilDe(est, hoy, { sem, completo, fase });
  return { version: VERSION_MOTOR, fecha: hoy, hora, equipo, nivel: completo ? 'completo' : 'ligero', perfil, decisiones: decisionesDe(est, hoy, perfil, { sem, fase, pesos }) };
}
// ¿Cambió algo que valga guardar (y mandar a la nube)? Sin contar la hora ni el equipo
export const huella = (r) => (r ? JSON.stringify([r.version, r.fecha, r.nivel, r.perfil, r.decisiones]) : '');

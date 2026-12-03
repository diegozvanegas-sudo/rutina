// 📊 Tablero del deportista (arriba de 📈 Progreso): 6 cifras con su mini gráfico de 8 semanas y un estado (bien, ojo,
// mal, sin-dato) para leer de un vistazo cómo vas: objetivo, cuerpo, entreno, nutrición, actividad y recuperación.
// Sin pantalla, para poder probarlo; lo pinta src/react/pantallas/ProgresoTablero.tsx.
import { sumarDias, semanaDe } from './fechas.js';
import { pesos, tendencia } from './dieta.js';
import { promedioSueno, partidos } from './registro.js';
import { resumenSemana } from './gym.js';
import { molestiasRecientes } from './articulaciones.js';
import { rutinaDeSemana } from './rutina-versiones.js';
import { ritmoFuerza } from './motor.js';
import { OBJETIVOS } from './contexto.js';
import { FASES, PROTEINA_MIN } from './progresion.js';

const f1 = (n) => (Math.round(n * 10) / 10).toLocaleString('es-CO');
const prom = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const SEMANAS = 8;

// Los 7 días de cada una de las últimas 8 semanas (de la más vieja a la actual, que termina hoy)
const ventanas = (hoy) => Array.from({ length: SEMANAS }, (_, k) => Array.from({ length: 7 }, (_, i) => sumarDias(hoy, -7 * (SEMANAS - 1 - k) - i)));

/** @param {any} est @param {string} hoy @param {{ fase?: any }} [o] */
export function tablero(est, hoy, { fase = null } = {}) {
  const dias = est.dias || {}, dep = (est.config || {}).deportista || {}, meta = Number((((est.dieta || {}).config) || {}).meta) || null;
  const v = ventanas(hoy), lista = pesos(dias).filter((x) => x.fecha <= hoy);
  const sem = Math.max(1, semanaDe(hoy));
  const out = [];

  // 1. 🎯 Objetivo y fase: avance hacia la meta de peso desde el primer peso
  {
    const nombre = fase && FASES[fase.fase] ? FASES[fase.fase].nombre : null, obj = OBJETIVOS[dep.objetivo];
    const ini = lista.length ? lista[0].peso : null, ahora = tendencia(lista);
    const avance = meta && ini != null && ahora != null && ini !== meta ? Math.max(0, Math.min(1, (ini - ahora) / (ini - meta))) : null;
    out.push({ id: 'objetivo', titulo: '🎯 Objetivo', valor: obj ? obj.split(' ').slice(1).join(' ') : nombre || '—', nota: [nombre && obj ? nombre : null, meta ? 'meta ' + f1(meta) + ' kg' : null].filter(Boolean).join(' · ') || 'elige tu objetivo en tu perfil',
      anillo: avance, estado: obj || nombre ? 'bien' : 'sin-dato', ir: obj ? '#dieta/peso' : '#progreso' });
  }
  // 2. ⚖️ Cuerpo: promedio de peso por semana
  {
    const serie = v.map((d) => prom(lista.filter((x) => d.includes(x.fecha)).map((x) => x.peso)));
    const ahora = tendencia(lista), ritmo = fase && fase.ritmo != null ? fase.ritmo : null, porSemana = ritmo != null && ahora ? ritmo / ahora : null;
    const malo = porSemana != null && (porSemana < -0.01 || (fase && fase.fase === 'corte' && ritmo > 0.1));
    out.push({ id: 'cuerpo', titulo: '⚖️ Cuerpo', valor: ahora ? f1(ahora) + ' kg' : '—', nota: ritmo != null ? (ritmo > 0 ? '+' : '') + f1(ritmo) + ' kg por semana' : ahora ? 'pésate 4 mañanas para ver el ritmo' : 'anota tu peso',
      serie, estado: !ahora ? 'sin-dato' : malo ? 'ojo' : 'bien', ir: '#dieta/peso' });
  }
  // 3. 🏋️ Entreno: series hechas por semana (con la rutina que tenía esa semana) y ritmo de fuerza
  {
    const serie = Array.from({ length: SEMANAS }, (_, k) => sem - (SEMANAS - 1 - k)).map((s) => (s < 1 ? null : resumenSemana(rutinaDeSemana(est, s).filter((d) => d.id !== 'core'), (est.semanas || {})[s] || {}, (est.config || {}).objetivos).hechas));
    const r = resumenSemana(rutinaDeSemana(est, sem).filter((d) => d.id !== 'core'), (est.semanas || {})[sem] || {}, (est.config || {}).objetivos), fuerza = ritmoFuerza(est, sem).mediana;
    const pasado = serie.slice(0, -1).filter((x) => x != null), hubo = pasado.some((x) => x > 0) || r.hechas > 0;
    out.push({ id: 'entreno', titulo: '🏋️ Entreno', valor: r.plan ? r.hechas + '/' + r.plan : '—', nota: fuerza != null ? (Math.abs(fuerza) < 0.0005 ? 'fuerza estable' : 'fuerza ' + (fuerza > 0 ? '+' : '') + f1(fuerza * 100) + ' % por semana') : r.plan ? 'series de la semana ' + sem : 'arma tu rutina',
      serie, estado: !r.plan || !hubo ? 'sin-dato' : fuerza != null && fuerza < 0 ? 'ojo' : 'bien', ir: '#gym/resumen' });
  }
  // 4. 🍗 Nutrición: proteína por kg frente a la meta (1,6-2)
  {
    const g = fase && fase.gkg != null ? fase.gkg : null;
    out.push({ id: 'nutricion', titulo: '🍗 Proteína', valor: g != null ? f1(g) + ' g/kg' : '—', nota: g != null ? 'meta ' + f1(PROTEINA_MIN) + '-2' : 'marca tus comidas 4 días',
      anillo: g != null ? Math.min(1, g / 2) : null, estado: g == null ? 'sin-dato' : g < PROTEINA_MIN ? 'mal' : 'bien', ir: '#dieta' });
  }
  // 5. 👟 Actividad: pasos promedio por semana y fútbol de la semana
  {
    const serie = v.map((d) => prom(d.map((f) => Number(((dias[f] || {}).metas || {}).pasos) || 0).filter((x) => x > 0)));
    const pasos = serie[SEMANAS - 1], juegos = partidos(est).filter((p) => v[SEMANAS - 1].includes(p.fecha)), min = juegos.reduce((s, p) => s + (Number(p.minutos) || 0), 0);
    out.push({ id: 'actividad', titulo: '👟 Actividad', valor: pasos != null ? Math.round(pasos).toLocaleString('es-CO') + ' pasos' : juegos.length ? '⚽ ' + min + ' min' : '—',
      nota: juegos.length ? '⚽ ' + juegos.length + (juegos.length === 1 ? ' partido' : ' partidos') + (pasos != null ? ', ' + min + ' min' : ' en 7 días') : pasos != null ? 'promedio de 7 días' : 'anota tus pasos en Metas',
      serie, estado: pasos == null && !juegos.length ? 'sin-dato' : pasos != null && pasos < 7000 ? 'ojo' : 'bien', ir: '#metas' });
  }
  // 6. 😴 Recuperación: sueño promedio por semana y molestias recientes
  {
    const serie = v.map((d) => { const s = promedioSueno(dias, d); return s ? s.horas : null; });
    const sueno = serie[SEMANAS - 1], mol = molestiasRecientes(est, hoy, 14).length, listo = (dias[hoy] || {}).listo || {};
    const mal = (sueno != null && sueno < 6) || mol >= 3 || listo.dolor === 3;
    out.push({ id: 'recuperacion', titulo: '😴 Recuperación', valor: sueno != null ? f1(sueno) + ' h' : '—', nota: (mol ? '🤕 ' + mol + (mol === 1 ? ' molestia' : ' molestias') + ' en 14 días' : sueno != null ? 'sin molestias en 14 días' : 'anota tu sueño en Hoy'),
      serie, estado: sueno == null && !mol ? 'sin-dato' : mal ? 'mal' : (sueno != null && sueno < 7) || mol ? 'ojo' : 'bien', ir: '#hoy' });
  }
  return out;
}

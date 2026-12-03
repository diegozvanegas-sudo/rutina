// 🧪 Recomendaciones que se siguen: cada decisión del 🧠 motor (src/motor.js) se vuelve una recomendación que puedes
// ✓ Aplicar (te comprometes; la app guarda la cifra de hoy y la vuelve a medir en 14 días), ⏰ Posponer 7 días o
// ✕ Ignorar (no vuelve en 14 días). Al llegar la fecha compara antes y ahora y la marca ✅ funcionó o ❌ no.
// Esa tasa de acierto por tipo es la memoria deportiva: el motor la usa para ordenar las de igual impacto.
// Nada cambia tus datos solo: «Aplicar» no toca la rutina ni la dieta. Va en e().recomendaciones (viaja por la nube).
import { sumarDias, diasEntre } from './fechas.js';
import { promedioSueno } from './registro.js';
import { molestiasRecientes } from './articulaciones.js';

export const REVISAR_EN = 14, POSPONER = 7, IGNORAR = 14, MAXIMO = 60;
// El tipo base de una decisión: 'cuidar-codo' → 'cuidar'
export const base = (tipo) => String(tipo).split('-')[0] === 'peso' ? tipo : String(tipo).split('-')[0];
// Qué número se mide y hacia dónde es mejor (+1 subir, -1 bajar)
const MEJOR = { proteina: 1, sueno: 1, cuidar: -1, carga: -1, 'peso-rapido': 1, 'peso-sube': -1, estancados: -1 };
const NO_SE_SIGUE = new Set(['fase']);

export const lista = (est) => (est.recomendaciones ??= []);
const abierta = (r, hoy) => r.estado === 'nueva' || r.estado === 'aplicada' || (r.estado === 'pospuesta' && r.hasta > hoy);

// La cifra de hoy para un tipo. ctx: { fase (analisis.js faseDe), perfil (motor.js perfilDe) }
export function metricaDe(est, tipo, hoy, { fase = null, perfil = null } = {}) {
  const b = base(tipo), zona = String(tipo).split('-')[1];
  if (b === 'proteina') return fase && fase.gkg != null ? Math.round(fase.gkg * 100) / 100 : null;
  if (b === 'sueno') { const s = promedioSueno(est.dias || {}, Array.from({ length: 7 }, (_, i) => sumarDias(hoy, -i))); return s && s.noches >= 3 ? s.horas : null; }
  if (b === 'cuidar' || b === 'carga') return molestiasRecientes(est, hoy, 14).filter((m) => m.zona === zona).length;
  if (b === 'peso-rapido' || b === 'peso-sube') return fase && fase.ritmo != null ? Math.round(fase.ritmo * 100) / 100 : null;
  if (b === 'estancados') return perfil ? perfil.estancados.length : null;
  return null;
}

// Pone al día la lista con las decisiones de hoy. Devuelve true si cambió algo
export function sincronizar(est, decisiones, hoy) {
  const l = lista(est), antes = JSON.stringify(l), ids = new Set();
  for (const d of decisiones || []) {
    if (NO_SE_SIGUE.has(d.id)) continue;
    ids.add(d.id);
    const viva = l.find((r) => r.tipo === d.id && abierta(r, hoy));
    if (viva) { if (viva.estado === 'nueva') Object.assign(viva, { titulo: d.titulo, porque: d.porque, ir: d.ir }); continue; }
    const vuelta = l.find((r) => r.tipo === d.id && r.estado === 'pospuesta' && r.hasta <= hoy);
    if (vuelta) { Object.assign(vuelta, { estado: 'nueva', titulo: d.titulo, porque: d.porque, ir: d.ir }); delete vuelta.hasta; continue; }
    if (l.some((r) => r.tipo === d.id && r.estado === 'ignorada' && diasEntre(r.cambio || r.creada, hoy) < IGNORAR)) continue;
    l.push({ id: d.id + ':' + hoy, tipo: d.id, titulo: d.titulo, porque: d.porque, ir: d.ir, creada: hoy, estado: 'nueva' });
  }
  // Las nuevas que el motor ya no ve (el problema se fue solo) salen; las terminadas viejas se recortan
  for (let i = l.length - 1; i >= 0; i--) if (l[i].estado === 'nueva' && !ids.has(l[i].tipo)) l.splice(i, 1);
  while (l.length > MAXIMO) { const i = l.findIndex((r) => r.estado === 'evaluada' || r.estado === 'ignorada'); if (i < 0) break; l.splice(i, 1); }
  return JSON.stringify(l) !== antes;
}

const buscar = (est, id) => lista(est).find((r) => r.id === id);
export function aplicar(est, id, hoy, valor) {
  const r = buscar(est, id); if (!r) return null;
  Object.assign(r, { estado: 'aplicada', cambio: hoy, antes: valor ?? null, revisarEl: sumarDias(hoy, REVISAR_EN) });
  return r;
}
export function posponer(est, id, hoy) { const r = buscar(est, id); if (r) Object.assign(r, { estado: 'pospuesta', cambio: hoy, hasta: sumarDias(hoy, POSPONER) }); return r; }
export function ignorar(est, id, hoy) { const r = buscar(est, id); if (r) Object.assign(r, { estado: 'ignorada', cambio: hoy }); return r; }

// Mide las aplicadas que ya cumplieron su fecha. medir(tipo) → la cifra de hoy. Devuelve las que evaluó
export function evaluar(est, hoy, medir) {
  const hechas = [];
  for (const r of lista(est)) {
    if (r.estado !== 'aplicada' || !r.revisarEl || r.revisarEl > hoy) continue;
    const ahora = medir(r.tipo), dir = MEJOR[base(r.tipo)];
    r.ahora = ahora ?? null;
    r.resultado = r.antes == null || ahora == null || !dir ? 'sin-medir' : (dir > 0 ? ahora > r.antes : ahora < r.antes || (ahora === 0 && r.antes === 0)) ? 'funciono' : 'no';
    r.estado = 'evaluada'; r.evaluada = hoy;
    hechas.push(r);
  }
  return hechas;
}

// Tasa de acierto por tipo base (con un empujón a 0,5 cuando hay pocos casos): { cuidar: 0.67, … }
export function aciertos(est) {
  const n = {};
  for (const r of est.recomendaciones || []) if (r.resultado === 'funciono' || r.resultado === 'no') { const b = base(r.tipo), x = (n[b] ??= { si: 0, no: 0 }); x[r.resultado === 'funciono' ? 'si' : 'no']++; }
  return Object.fromEntries(Object.entries(n).map(([b, x]) => [b, Math.round(((x.si + 1) / (x.si + x.no + 2)) * 100) / 100]));
}

// 🤖 Qué gasta la IA: por cada llamada (src/ia.ts) se guardan los tokens que manda la API, el modelo, cuánto tardó y el
// costo estimado; y la última respuesta de cada tarea, para no pagar dos veces la misma pregunta el mismo día.
// Por cuenta y en este equipo (localStorage 'rutina.ia:<id>', como la clave: no va a la nube). Sin DOM: se prueba en
// tests/ia-uso.test.mjs. { usos: [{ f, t, m, e, s, ms, usd, g? }], resp: { tarea: { h, texto, f, usd } } }

// Precios por millón de tokens (US$), de la lista de Anthropic del 2026-11. Si cambian, se cambian aquí.
export const PRECIOS = {
  'claude-opus-5-5': { e: 4, s: 20 },
  'claude-sonnet-5-5': { e: 2, s: 10 },
  'claude-haiku-5-5': { e: 0.1, s: 0.5 },
};
// Qué modelo usa cada tarea: Opus donde hay que razonar con tus datos; Sonnet para ordenar una nota (pedido de 2026-12-07)
export const TAREAS = {
  semana: { nombre: '🧭 Revisión de la semana', modelo: 'claude-opus-5-5', esfuerzo: 'medium' },
  gastos: { nombre: '📊 Analizar gastos', modelo: 'claude-opus-5-5', esfuerzo: 'medium' },
  asesor: { nombre: '💬 Asesor de finanzas', modelo: 'claude-opus-5-5', esfuerzo: 'medium' },
  nota: { nombre: '🎙️ Ordenar una nota', modelo: 'claude-sonnet-5-5', esfuerzo: 'low' },
};
export const tareaDe = (t) => TAREAS[t] || TAREAS.semana;
const MAX_USOS = 300, HORAS_GUARDADA = 24;

// Costo de una respuesta según su usage (input_tokens, output_tokens). Sin precio conocido: null (no se inventa)
export function costo(modelo, uso) {
  const p = PRECIOS[modelo];
  if (!p || !uso) return null;
  const entrada = (uso.input_tokens || 0) + (uso.cache_creation_input_tokens || 0) + (uso.cache_read_input_tokens || 0);
  return (entrada * p.e + (uso.output_tokens || 0) * p.s) / 1e6;
}

// Huella corta del pedido (FNV-1a): mismo modelo + instrucciones + texto = misma huella
export function huella(...partes) {
  let h = 0x811c9dc5;
  const s = partes.join('\u0000');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36) + ':' + s.length;
}

// ---------- Dónde se guarda ----------
const BASE = 'rutina.ia';
let CLAVE = BASE;
// La cuenta que usa la app (estado.js, igual que uso.js): '' sin nube, ':<id>' con usuario, null mientras no se sabe quién entra
export function usarCuentaIA(sufijo) { CLAVE = sufijo == null ? null : BASE + sufijo; }
const almacen = () => (typeof localStorage === 'undefined' ? null : localStorage);
const vacio = () => ({ usos: [], resp: {} });
export function leerIA(al = almacen()) {
  try { const x = al && CLAVE && JSON.parse(al.getItem(CLAVE) || 'null'); return x && Array.isArray(x.usos) ? { resp: {}, ...x } : vacio(); } catch { return vacio(); }
}
function escribir(x, al = almacen()) { if (al && CLAVE) try { al.setItem(CLAVE, JSON.stringify(x)); } catch { /* sin espacio: no se mide */ } }

// Anota una llamada que fue a la API y guarda la respuesta para la huella
export function anotarLlamada({ tarea, modelo, uso, ms, h, texto, ahora = new Date() }, al = almacen()) {
  const x = leerIA(al), usd = costo(modelo, uso);
  x.usos.push({ f: ahora.toISOString(), t: tarea, m: modelo, e: (uso && uso.input_tokens) || 0, s: (uso && uso.output_tokens) || 0, ms: Math.round(ms || 0), usd });
  if (x.usos.length > MAX_USOS) x.usos.splice(0, x.usos.length - MAX_USOS);
  if (h && texto) x.resp[tarea] = { h, texto, f: ahora.toISOString(), usd };
  escribir(x, al);
  return usd;
}

// La respuesta guardada si el pedido es idéntico y tiene menos de 24 horas; si la hay, se anota como ahorro
export function respuestaGuardada(tarea, h, ahora = new Date(), al = almacen()) {
  const x = leerIA(al), r = x.resp[tarea];
  if (!r || r.h !== h || ahora - new Date(r.f) > HORAS_GUARDADA * 3600e3) return null;
  x.usos.push({ f: ahora.toISOString(), t: tarea, m: '', e: 0, s: 0, ms: 0, usd: 0, g: r.usd || 0 });
  if (x.usos.length > MAX_USOS) x.usos.splice(0, x.usos.length - MAX_USOS);
  escribir(x, al);
  return r.texto;
}

// Resumen de los últimos `dias` días: totales y por tarea (para la tarjeta 🤖 Uso de IA)
export function resumenIA(usos, ahora = new Date(), dias = 30) {
  const desde = ahora - dias * 86400e3, lista = usos.filter((u) => new Date(u.f) >= desde);
  const sumar = (l) => {
    const llamadas = l.filter((u) => u.g == null); // las que fueron a la API (las guardadas llevan g = lo que se ahorró)
    return {
      llamadas: llamadas.length,
      guardadas: l.length - llamadas.length,
      entrada: llamadas.reduce((a, u) => a + u.e, 0),
      salida: llamadas.reduce((a, u) => a + u.s, 0),
      usd: llamadas.reduce((a, u) => a + (u.usd || 0), 0),
      ahorro: l.reduce((a, u) => a + (u.g || 0), 0),
      seg: llamadas.length ? Math.round(llamadas.reduce((a, u) => a + u.ms, 0) / llamadas.length / 100) / 10 : 0,
      sinPrecio: llamadas.filter((u) => u.usd == null).length,
    };
  };
  const tareas = [...new Set(lista.map((u) => u.t))].map((t) => ({ tarea: t, nombre: tareaDe(t).nombre, ...sumar(lista.filter((u) => u.t === t)) }))
    .sort((a, b) => b.usd - a.usd);
  return { dias, ...sumar(lista), tareas };
}

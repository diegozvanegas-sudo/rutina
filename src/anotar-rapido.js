// ＋ Anotar rápido (sin pantalla, para probarlo): 💸 un gasto escrito de una («15.000 almuerzo», «25k gasolina», «8000»)
// y 🔔 un recordatorio de una vez o ✅ una tarea con solo el texto. Lo usa react/armazon/Anotar.tsx con las acciones de
// vistas/anotar-rapido.js. El gasto queda como cualquier otro movimiento de Finanzas; el recordatorio, en 🔔 Recordatorios.
import { iso, sumarDias } from './fechas.js';
import { leerMonto } from './finanzas.js';
import { categorizar, claveDe } from './extracto.js';
import { adivinarRecordatorio } from './recordatorios.js';

const llano = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

// Palabras de todos los días (las de comercios ya las sabe extracto.js)
const DIA_A_DIA = [
  [/almuerz|desayun|\bcena\b|comida|tinto|cafe|onces|empanada|arepa|helado|gaseosa|snack|mecato|pizza|hamburgues|perro caliente|domicilio|restaurante/, 'comida'],
  [/mercado|\bsuper\b|verdura|fruta|huevo|leche|\bpan\b|carne|pollo|tienda/, 'mercado'],
  [/gasolina|tanqueo|tanquear|combustible/, 'gasolina'],
  [/\bbus\b|pasaje|taxi|uber|didi|parqueadero|peaje|metro|transporte|moto|lavada|taller/, 'transporte'],
  [/drogueria|remedio|medicina|pastilla|cita medica|consulta|examen|odontolog|dentista/, 'salud'],
  [/cerveza|trago|rumba|cine|salida|fiesta|concierto|partido|cancha/, 'ocio'],
  [/ropa|camisa|pantalon|zapato|tenis|medias|buzo/, 'ropa'],
  [/regalo|detalle/, 'regalos'],
  [/recarga|plan del celular|internet|datos/, 'celular'],
  [/luz|agua|gas\b|servicio/, 'servicios'],
  [/arriendo|administracion/, 'vivienda'],
  [/peluquer|barber|corte de pelo|motilad|cosmetic/, 'cuidado'],
  [/gym|gimnasio|proteina|creatina|suplement/, 'gym'],
  [/curso|libro|universidad|matricula/, 'educacion'],
  [/perro|gato|mascota|veterinari|concentrado/, 'mascotas'],
];

// Separa el monto del resto: «15.000 almuerzo», «almuerzo 15mil», «$25k gasolina», «1,5M arriendo»
export function leerGastoRapido(texto) {
  const t = String(texto || '').trim();
  const m = t.match(/\$?\s*\d[\d.,]*\s*(mil\b|[km]\b)?/i);
  if (!m) return { monto: 0, nota: t };
  const crudo = m[0].replace(/\s*mil$/i, 'k').replace(/\s+/g, '');
  const nota = (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim();
  return { monto: leerMonto(crudo), nota: nota.charAt(0).toUpperCase() + nota.slice(1) };
}

// La categoría: lo que tú anotaste antes con esa palabra manda; luego el día a día; luego los comercios; si no, Otros
export function categoriaRapida(nota, fin) {
  const existe = (id) => ((fin && fin.categorias && fin.categorias.gasto) || []).some((c) => c.id === id);
  const valida = (r) => (r && existe(r.categoria) ? r : null);
  const t = llano(nota);
  if (!t) return { categoria: 'otros' };
  const k = claveDe(nota);
  const antes = [...((fin && fin.movimientos) || [])].reverse().find((m) => m.tipo === 'gasto' && m.categoria && m.categoria !== 'otros' && m.nota && claveDe(m.nota) === k);
  if (antes && valida(antes)) return { categoria: antes.categoria, ...(antes.sub ? { sub: antes.sub } : {}) };
  const dia = DIA_A_DIA.find(([re]) => re.test(t));
  if (dia && existe(dia[1])) return { categoria: dia[1] };
  const c = valida(categorizar(nota, 'gasto', (fin && fin.reglasExtracto) || {}));
  return c ? { categoria: c.categoria, ...(c.sub ? { sub: c.sub } : {}) } : { categoria: 'otros' };
}

// La cuenta de donde sale: la que más usaste en gastos los últimos 60 días (sin contar las tarjetas de crédito,
// para no cargarle una deuda sin querer); si no hay, efectivo
export function metodoRapido(fin, hoy = iso()) {
  const desde = sumarDias(hoy, -60), cuenta = {};
  const credito = new Set(((fin && fin.deudas) || []).filter((d) => d.metodo).map((d) => d.metodo));
  for (const m of (fin && fin.movimientos) || []) if (m.tipo === 'gasto' && m.fecha >= desde && m.metodo && !credito.has(m.metodo)) cuenta[m.metodo] = (cuenta[m.metodo] || 0) + 1;
  const hay = new Set(((fin && fin.metodos) || []).map((x) => x.id));
  const top = Object.entries(cuenta).filter(([id]) => hay.has(id)).sort((a, b) => b[1] - a[1])[0];
  return top ? top[0] : 'efectivo';
}

// Todo junto: el movimiento listo para agregarMovimiento, o null si no hay monto
export function gastoRapido(texto, fin, hoy = iso()) {
  const { monto, nota } = leerGastoRapido(texto);
  if (!monto) return null;
  return { tipo: 'gasto', monto, ...categoriaRapida(nota, fin), metodo: metodoRapido(fin, hoy), nota, fecha: hoy };
}

// 🔔 Recordatorio o ✅ tarea desde el texto. fecha: 'AAAA-MM-DD' (recordatorio de una vez) o vacío (tarea, sin fecha).
// Si el texto dice cada cuánto («pagar el agua cada mes»), queda como uno que se repite, empezando ese día.
export function recordatorioRapido(texto, { fecha = '', hora = '' } = {}, hoy = iso()) {
  const a = adivinarRecordatorio(texto);
  if (!a) return null;
  const { porAsignar, porQue, frecuenciaDicha, ...datos } = a;
  const conHora = /^\d{2}:\d{2}$/.test(hora) ? { hora } : {};
  if (frecuenciaDicha) return { ...datos, ...conHora, empieza: fecha || hoy, hechos: [] };
  return { ...datos, ...conHora, icono: fecha ? datos.icono : '✅', ...(fecha ? {} : { tarea: true }), cadaDias: 0, cadaMeses: 0, unaVez: true, ...(fecha ? { fecha } : {}), hechos: [] };
}

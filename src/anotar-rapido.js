// ＋ Anotar rápido (sin pantalla, para probarlo): 💸 un gasto escrito de una («15.000 almuerzo», «25k gasolina», «8000»)
// y 🔔 un recordatorio de una vez o ✅ una tarea con solo el texto. Lo usa react/armazon/Anotar.tsx con las acciones de
// vistas/anotar-rapido.js. El gasto queda como cualquier otro movimiento de Finanzas; el recordatorio, en 🔔 Recordatorios.
import { iso, sumarDias, diaSemana } from './fechas.js';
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

// Separa el monto del resto: «15.000 almuerzo», «almuerzo 15mil», «$25k gasolina», «1,5M arriendo».
// Si hay varios números («2 empanadas 5000»), manda el que parece plata ($, mil, k, M o puntos de miles) y luego el mayor;
// una fecha (24/12) o un número pegado a una letra (D3) no cuentan
const montoDe = (crudo) => leerMonto(crudo.replace(/\s*mil$/i, 'k').replace(/\s+/g, ''));
export function leerGastoRapido(texto) {
  const t = String(texto || '').trim();
  const todos = [...t.matchAll(/(?<![\p{L}\d/.,])\$?\s*\d[\d.,]*(?![\d/])\s*(mil\b|[km]\b)?/giu)]
    .map((x) => ({ x, plata: /\$|mil|[km]\s*$|\d[.,]\d{3}/i.test(x[0]), monto: montoDe(x[0]) })).filter((y) => y.monto > 0)
    .sort((a, b) => b.plata - a.plata || b.monto - a.monto);
  if (!todos.length) return { monto: 0, nota: t };
  const m = todos[0].x;
  const nota = (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim();
  return { monto: todos[0].monto, nota: nota.charAt(0).toUpperCase() + nota.slice(1) };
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

// 📅 El día escrito en el texto: «llamar al banco el viernes», «cita 30 de enero», «pagar mañana» → { fecha, texto sin el día }.
// null si no dice uno, si se repite («los viernes», «cada mes») o si la fecha no existe. Un día de la semana es el próximo, sin contar hoy
const DIAS_SEMANA = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
const MESES_AÑO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export function fechaDicha(texto, hoy = iso()) {
  const t = String(texto || '').replace(/\s+/g, ' ').trim(), n = t.toLowerCase().normalize('NFC').replace(/[áéíóú]/g, (c) => 'aeiou'['áéíóú'.indexOf(c)]);
  if (/\b(cada|tod[oa]s)\b|\blos (lunes|martes|miercoles|jueves|viernes|sabados?|domingos?)\b/.test(n)) return null;
  const da = (m, fecha) => {
    const queda = (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim();
    return queda && fecha ? { fecha, texto: queda } : null;
  };
  let m = n.match(/\b(?:para )?(?:el )?(\d{1,2}) de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)(?: (?:de|del) (\d{4}))?\b/);
  if (m) {
    const de = (año) => { const f = año + '-' + String(MESES_AÑO.indexOf(m[2]) + 1).padStart(2, '0') + '-' + m[1].padStart(2, '0'); return sumarDias(f, 0) === f ? f : null; };
    const año = Number(hoy.slice(0, 4)), f = de(m[3] || año);
    return da(m, m[3] || !f || f >= hoy ? f : de(año + 1));
  }
  m = n.match(/\b(?:para )?(?:el |este )(?:proximo )?(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/);
  if (m) return da(m, sumarDias(hoy, ((DIAS_SEMANA.indexOf(m[1]) + 1 - diaSemana(hoy) + 6) % 7) + 1));
  if ((m = n.match(/\b(?:para )?pasado mañana\b/))) return da(m, sumarDias(hoy, 2));
  if ((m = n.match(/(?<!\b(?:la|esta|cada|de) )\b(?:para )?mañana\b/))) return da(m, sumarDias(hoy, 1));
  if ((m = n.match(/\b(?:para )?hoy\b/))) return da(m, hoy);
  return null;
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

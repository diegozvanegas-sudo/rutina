// ⛽ Tanqueos de la moto o el carro (sin pantalla, para probarlo): cuánto rinde, cuánto va en gasolina y qué decir antes de
// guardar. Se guardan en el vehículo de Recordatorios: v.tanqueos = [{ id, fecha, km, gal, lleno, pago, mov }].
// El rendimiento solo sale de lleno a lleno: lo que se eche sin llenar se suma al próximo tanque lleno.
// mov = el gasto que quedó en Finanzas; si allá lo corrigen o lo borran, manda lo de Finanzas.
import { iso } from './fechas.js';
import { leerDecimal, leerEntero, leerMonto } from './numeros.js';
import { mesDe } from './finanzas-base.js';

export const GALONES_MAX = 60;
const lista = (v) => (v && v.tanqueos) || [];
const porKm = (l) => [...l].sort((a, b) => a.km - b.km || String(a.fecha).localeCompare(String(b.fecha)));

// Lo que escribió la persona → números. gal: null = vacío, NaN = mal escrito
export function leerTanqueo({ km, gal, pago, lleno }) {
  const g = String(gal ?? '').trim(), n = leerDecimal(g, 0.01, GALONES_MAX);
  return { km: leerEntero(km), gal: g ? n ?? NaN : null, pago: leerMonto(pago), lleno: !!lleno };
}

export const pagoDe = (t, fin) => {
  if (!t.mov) return t.pago || 0;
  const m = ((fin && fin.movimientos) || []).find((x) => x.id === t.mov);
  return m ? m.monto : 0;
};

// Cada tramo de lleno a lleno: { id, fecha, km (recorridos), gal, rinde, pago (null si falta el de alguno) }
export function tramos(tanqueos, fin) {
  const salida = [];
  let desde = null, gal = 0, pago = 0, falta = false;
  for (const t of porKm(tanqueos || [])) {
    if (desde != null) { const p = pagoDe(t, fin); gal += t.gal; pago += p; if (!p) falta = true; }
    if (!t.lleno) continue;
    if (desde != null && t.km > desde && gal > 0) salida.push({ id: t.id, fecha: t.fecha, km: t.km - desde, gal, rinde: (t.km - desde) / gal, pago: falta ? null : pago });
    desde = t.km; gal = 0; pago = 0; falta = false;
  }
  return salida;
}

// Lo de la tarjeta: promedio (todos los km entre todos los galones), el mes y los tanqueos del más nuevo al más viejo
export function resumenTanqueos(v, fin, hoy = iso()) {
  const ts = tramos(lista(v), fin), km = ts.reduce((s, t) => s + t.km, 0), gal = ts.reduce((s, t) => s + t.gal, 0);
  const mes = lista(v).filter((t) => mesDe(t.fecha) === mesDe(hoy)), rinde = new Map(ts.map((t) => [t.id, t.rinde]));
  return {
    promedio: gal ? km / gal : null, ultimo: ts.at(-1) || null, tramos: ts,
    mes: { gal: mes.reduce((s, t) => s + t.gal, 0), pago: mes.reduce((s, t) => s + pagoDe(t, fin), 0), veces: mes.length },
    lista: porKm(lista(v)).reverse().map((t) => ({ ...t, pagado: pagoDe(t, fin), rinde: rinde.get(t.id) ?? null })),
  };
}

// Cómo quedaría si se guarda x: { tipo, tramo?, falta? }. La pantalla y el aviso lo ponen en palabras
export function previaTanqueo(v, x, fin) {
  if (!(x.km > 0)) return { tipo: 'sin-km' };
  if (Number.isNaN(x.gal)) return { tipo: 'galones-mal' };
  if (x.gal == null) return { tipo: 'solo-km' };
  if (!x.lleno) return { tipo: 'sin-llenar' };
  const tramo = tramos([...lista(v), { ...x, id: 'previa', fecha: iso(), mov: undefined }], fin).find((t) => t.id === 'previa');
  if (tramo) return { tipo: 'rinde', tramo };
  return { tipo: lista(v).some((t) => t.lleno) ? 'revisa-km' : 'primero' };
}

// Un rendimiento que no cuadra casi siempre es una coma o un cero que faltó («21» por «2,1»)
export function noCuadra(rinde, promedio) {
  return promedio ? rinde > promedio * 2.2 || rinde < promedio / 2.2 : rinde > 400 || rinde < 15;
}

// La categoría del gasto: Gasolina; si la persona la quitó, Transporte, y si no, Otros
export function categoriaGasolina(fin) {
  const ids = new Set(((fin && fin.categorias && fin.categorias.gasto) || []).map((c) => c.id));
  return ['gasolina', 'transporte'].find((id) => ids.has(id)) || 'otros';
}
// El mismo pago ya anotado hoy a mano (en «Un gasto»), que no venga de otro tanqueo
export function gastoRepetido(fin, vehiculos, pago, hoy = iso()) {
  const usados = new Set((vehiculos || []).flatMap((v) => lista(v).map((t) => t.mov)).filter(Boolean)), c = categoriaGasolina(fin);
  return ((fin && fin.movimientos) || []).find((m) => m.tipo === 'gasto' && m.fecha === hoy && m.categoria === c && m.monto === pago && !usados.has(m.id)) || null;
}

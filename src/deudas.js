// 💳 Deudas sin pantalla: los tres tipos (tarjeta, préstamo, a una persona), la tasa E.A. ↔ mensual, crear una deuda
// desde el formulario, el resumen de arriba, los movimientos de cada una y quitar las fichas vacías de antes.
// El saldo, la cuota, el interés (d.tasa, % mensual) y el día de pago siguen siendo los de siempre (finanzas.js los usa).
import { iso, diasEntre } from './fechas.js';
import { mesDe, fechaPago, estadoDeuda, sumarMeses } from './finanzas.js';

export const TIPOS_DEUDA = {
  tarjeta: { icono: '💳', nombre: 'Tarjeta de crédito', grupo: 'Tarjetas' },
  prestamo: { icono: '🏦', nombre: 'Préstamo o crédito', grupo: 'Préstamos y créditos' },
  persona: { icono: '🤝', nombre: 'A una persona', grupo: 'A personas' },
};
// Las de antes no tienen tipo: con método de compra es tarjeta; si no, préstamo
export const tipoDeuda = (d) => (TIPOS_DEUDA[d.tipo] ? d.tipo : d.metodo ? 'tarjeta' : 'prestamo');

// Los bancos dan la tasa efectiva anual (E.A.); la app calcula con la mensual equivalente
const redondo = (n, dec) => Math.round(n * 10 ** dec) / 10 ** dec;
export const eaAMensual = (ea) => (Number(ea) > 0 ? redondo((Math.pow(1 + Number(ea) / 100, 1 / 12) - 1) * 100, 3) : 0);
export const mensualAEa = (m) => (Number(m) > 0 ? redondo((Math.pow(1 + Number(m) / 100, 12) - 1) * 100, 2) : 0);
// La E.A. que se ve: la que se escribió o la que sale de la mensual
export const eaDe = (d) => (d.ea > 0 ? d.ea : mensualAEa(d.tasa));

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const entero = (v, min, max) => { const n = Math.round(Number(v) || 0); return n >= min && n <= max ? n : null; };
const plata = (v) => Math.max(0, Math.round(Number(v) || 0));

// Crea la deuda con lo del formulario. Devuelve { deuda } o { error } (y no agrega nada)
export function crearDeuda(fin, datos, hoy = iso()) {
  const tipo = TIPOS_DEUDA[datos.tipo] ? datos.tipo : 'prestamo', nombre = String(datos.nombre || '').trim();
  const saldo = plata(datos.saldo), cupo = plata(datos.cupo), cuota = plata(datos.cuota), ea = Number(datos.ea) || 0;
  if (!nombre) return { error: tipo === 'persona' ? 'Escribe a quién le debes' : 'Escribe el nombre' };
  if (tipo === 'tarjeta' && !saldo && !cupo) return { error: 'Escribe el cupo o lo que debes hoy' };
  if (tipo !== 'tarjeta' && !saldo) return { error: 'Escribe cuánto debes' };
  if (tipo === 'tarjeta' && datos.metodo && fin.deudas.some((d) => d.metodo === datos.metodo)) return { error: 'Ese método de pago ya es de otra tarjeta' };
  const d = { id: 'd' + uid(), tipo, nombre, saldo, tasa: ea > 0 ? eaAMensual(ea) : Math.max(0, Number(datos.tasa) || 0), cuota, creada: hoy };
  if (ea > 0) d.ea = ea;
  const dia = entero(datos.dia, 1, 31);
  if (dia) d.dia = dia;
  if (tipo === 'tarjeta') {
    if (cupo) d.cupo = cupo;
    const corte = entero(datos.corte, 1, 31), manejo = plata(datos.manejo), u4 = String(datos.ultimos4 || '').replace(/\D/g, '').slice(-4);
    if (corte) d.corte = corte;
    if (manejo) d.manejo = manejo;
    if (u4) d.ultimos4 = u4;
    if (datos.metodo) d.metodo = datos.metodo;
  } else if (tipo === 'prestamo') {
    d.monto = plata(datos.monto) || saldo;
    const cuotas = entero(datos.cuotas, 1, 600);
    if (cuotas) d.cuotas = cuotas;
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(datos.limite || '')) d.limite = datos.limite;
  const nota = String(datos.nota || '').trim();
  if (nota) d.nota = nota;
  fin.deudas.push(d);
  return { deuda: d };
}

// Lo que se anotó con esa deuda: compras con la tarjeta (cargo) y pagos (deuda), lo más nuevo primero
export const movimientosDeuda = (fin, id) => fin.movimientos.filter((m) => m.deuda === id || m.cargo === id).sort((a, b) => b.fecha.localeCompare(a.fecha) || (b.creado || 0) - (a.creado || 0));
export const pagosDe = (fin, id) => fin.movimientos.filter((m) => m.deuda === id).length;

// La ficha vacía que creaba el botón de antes ("Tarjeta o crédito" en cero y sin nada anotado)
export const esFichaVacia = (fin, d) => d.nombre === 'Tarjeta o crédito' && !d.tipo && !d.saldo && !d.cuota && !d.metodo && !d.cupo && !fin.movimientos.some((m) => m.deuda === d.id || m.cargo === d.id);
export function quitarFichasVacias(fin) {
  const antes = fin.deudas.length;
  fin.deudas = fin.deudas.filter((d) => !esFichaVacia(fin, d));
  return antes - fin.deudas.length;
}

// La próxima vez que llega un día del mes (corte o pago), hoy incluido
export function proximaFecha(dia, hoy = iso()) {
  let fecha = fechaPago(dia, mesDe(hoy));
  if (fecha < hoy) fecha = fechaPago(dia, mesDe(sumarMeses(mesDe(hoy) + '-01', 1)));
  return { fecha, faltan: diasEntre(hoy, fecha) };
}

// Cuánto lleva pagado un préstamo (si se sabe cuánto le prestaron) y en qué cuota va
export function avanceDeuda(fin, d) {
  const monto = d.monto || 0, saldo = Math.max(0, d.saldo || 0);
  return { parte: monto ? Math.max(0, Math.min(1, (monto - saldo) / monto)) : null, pagado: monto ? Math.max(0, monto - saldo) : null, cuota: d.cuotas ? Math.min(d.cuotas, pagosDe(fin, d.id)) : null };
}

// Las que se terminaron de pagar (préstamos y deudas con personas en cero); una tarjeta sigue aunque esté en cero
export const deudaPagada = (d) => tipoDeuda(d) !== 'tarjeta' && !(d.saldo > 0);

// Lo de arriba: cuánto debes, cuotas e intereses del mes, cupo libre de las tarjetas y el próximo pago
export function resumenDeudas(fin, hoy = iso()) {
  const r = { total: 0, cuotas: 0, intereses: 0, manejo: 0, cupo: 0, usado: 0, libre: 0, porTipo: { tarjeta: 0, prestamo: 0, persona: 0 }, atrasadas: 0, proximo: null };
  for (const d of fin.deudas) {
    const t = tipoDeuda(d), saldo = Math.max(0, d.saldo || 0);
    r.total += saldo; r.porTipo[t] += saldo;
    if (saldo) { r.cuotas += d.cuota || 0; r.intereses += Math.round(saldo * ((d.tasa || 0) / 100)); }
    if (t === 'tarjeta') { r.manejo += d.manejo || 0; if (d.cupo) { r.cupo += d.cupo; r.usado += saldo; } }
    if (saldo && d.dia) {
      const s = estadoDeuda(fin, d, hoy);
      if (s.estado === 'vencido') r.atrasadas++;
      if (s.estado !== 'pagado' && (!r.proximo || s.fecha < r.proximo.fecha)) r.proximo = { id: d.id, nombre: d.nombre, fecha: s.fecha, faltan: s.faltan, monto: d.cuota || 0 };
    }
  }
  r.libre = Math.max(0, r.cupo - r.usado);
  return r;
}

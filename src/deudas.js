// 💳 Deudas sin pantalla: los tres tipos (tarjeta, préstamo, a una persona), la tasa E.A. ↔ mensual, crear una deuda
// desde el formulario, el resumen de arriba, los movimientos de cada una y quitar las fichas vacías de antes.
// El saldo, la cuota, el interés (d.tasa, % mensual) y el día de pago siguen siendo los de siempre (finanzas.js los usa).
import { iso, diasEntre } from './fechas.js';
import { mesDe, fechaPago, estadoDeuda, sumarMeses, agregarMovimiento, resumenMes, planPago } from './finanzas.js';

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
  // Con cuánto empezó (si ya habías abonado algo, la de antes); si no se dice, lo que debes hoy
  const monto = Math.max(plata(datos.monto), saldo);
  if (monto) d.monto = monto;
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
export const pagosDe = (fin, id) => fin.movimientos.filter((m) => m.deuda === id && !m.ajuste).length;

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

// Con cuánto empezó la deuda: la que se anotó (d.monto) o, en las de antes, el saldo de hoy más lo que ya abonaste a capital
// y menos las compras con la tarjeta. Lo pagado es capital (inicial + compras − saldo); los intereses van aparte.
export function avanceDeuda(fin, d) {
  let abonos = 0, cargos = 0, intereses = 0;
  for (const m of fin.movimientos) {
    if (m.cargo === d.id) cargos += m.monto || 0;
    else if (m.deuda === d.id && m.ajuste && m.abono < 0) { cargos -= m.abono; intereses += m.interes || 0; }
    else if (m.deuda === d.id) { abonos += m.abono || 0; intereses += m.interes || 0; }
  }
  const saldo = d.saldo || 0, inicial = d.monto > 0 ? d.monto : Math.max(0, saldo + abonos - cargos);
  const pagado = Math.max(0, inicial + cargos - Math.max(0, saldo));
  return { inicial, pagado, intereses, parte: inicial ? Math.max(0, Math.min(1, pagado / inicial)) : null, cuota: d.cuotas ? Math.min(d.cuotas, pagosDe(fin, d.id)) : null };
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

// ---------- 1. Ajustar con el extracto ----------
// El saldo no se cambia a mano: la diferencia con el extracto queda como un movimiento que explica cada peso.
// Si el banco dice más, son intereses o cobros que no anotaste (cuentan como gasto); si dice menos, un pago que no anotaste.
export function ajustarConExtracto(fin, d, saldoBanco, hoy = iso()) {
  const nuevo = Math.round(Number(saldoBanco) || 0), dif = nuevo - Math.round(d.saldo || 0);
  if (!dif) return null;
  return agregarMovimiento(fin, {
    tipo: 'gasto', categoria: 'deudas', metodo: '', monto: Math.abs(dif), interes: dif > 0 ? dif : 0, abono: -dif, deuda: d.id, ajuste: true,
    nota: dif > 0 ? 'Ajuste con el extracto: intereses o cobros sin anotar' : 'Ajuste con el extracto: pago sin anotar',
  }, hoy);
}

// ---------- 4. Alertas: cuotas frente al ingreso y cupo usado ----------
// Ingreso del mes: lo que ya entró o, si aún no llega, los ingresos fijos
export function cargaDeudas(fin, hoy = iso()) {
  const entro = resumenMes(fin, mesDe(hoy), hoy).ingresos, fijos = fin.fijos.filter((x) => x.tipo === 'ingreso').reduce((s, x) => s + (x.monto || 0), 0);
  const ingreso = Math.max(entro, fijos), cuotas = resumenDeudas(fin, hoy).cuotas, parte = ingreso ? cuotas / ingreso : null;
  return { ingreso, cuotas, parte, nivel: parte == null ? null : parte >= 0.4 ? 'alto' : parte >= 0.3 ? 'medio' : 'bien' };
}
// Más del 30 % del cupo usado baja el puntaje en las centrales de riesgo; más del 80 %, en rojo
export const nivelCupo = (parte) => (parte > 0.8 ? 'alto' : parte > 0.3 ? 'medio' : 'bien');

// ---------- 3. Plan para salir de todas ----------
// Mes a mes con un presupuesto fijo para deudas: primero la cuota de cada una y lo que sobra a la primera de la fila
// (avalancha: la de más interés; bola de nieve: la más pequeña). Al terminar una, su cuota pasa a la siguiente.
export function planSalida(deudas, presupuesto, estrategia = 'avalancha') {
  let lista = deudas.filter((d) => d.saldo > 0).map((d) => ({ id: d.id, nombre: d.nombre, s: d.saldo, r: (d.tasa || 0) / 100, min: d.cuota || 0 }));
  const minimo = lista.reduce((t, x) => t + x.min, 0), pago = Math.max(Number(presupuesto) || 0, minimo);
  const r = { meses: 0, intereses: 0, orden: [], minimo, alcanza: (Number(presupuesto) || 0) >= minimo };
  const fila = (a, b) => (estrategia === 'bola' ? a.s - b.s || b.r - a.r : b.r - a.r || a.s - b.s);
  while (lista.length && r.meses < 600) {
    const antes = lista.reduce((t, x) => t + x.s, 0);
    r.meses++;
    for (const x of lista) { const i = x.s * x.r; x.s += i; r.intereses += i; }
    let queda = pago;
    for (const x of lista) { const p = Math.min(x.min, x.s, queda); x.s -= p; queda -= p; }
    for (const x of [...lista].sort(fila)) { if (queda <= 0) break; const p = Math.min(x.s, queda); x.s -= p; queda -= p; }
    for (const x of lista) if (x.s < 1) r.orden.push({ id: x.id, nombre: x.nombre, mes: r.meses });
    lista = lista.filter((x) => x.s >= 1);
    if (lista.length && lista.reduce((t, x) => t + x.s, 0) >= antes) return { ...r, meses: Infinity, intereses: Infinity };
  }
  if (lista.length) return { ...r, meses: Infinity, intereses: Infinity };
  return { ...r, intereses: Math.round(r.intereses) };
}

// ---------- 2. Compras a cuotas con la tarjeta ----------
// Cada compra diferida: cuánto pagas al mes de capital, en qué cuota vas y cuándo termina (cuenta por meses desde la compra)
const mesesEntre = (a, b) => { const [y1, m1] = a.split('-').map(Number), [y2, m2] = b.split('-').map(Number); return (y2 - y1) * 12 + (m2 - m1); };
export function comprasACuotas(fin, d, hoy = iso()) {
  const lista = [];
  let alMes = 0, unaCuota = 0;
  for (const m of fin.movimientos) {
    if (m.cargo !== d.id) continue;
    const n = m.cuotasTarjeta || 1;
    if (n <= 1) { if (mesDe(m.fecha) === mesDe(hoy)) unaCuota += m.monto; continue; }
    const van = Math.min(n, mesesEntre(m.fecha, hoy) + 1);
    if (mesesEntre(m.fecha, hoy) >= n) continue;
    const cuota = Math.round(m.monto / n);
    alMes += cuota;
    lista.push({ id: m.id, nota: m.nota || '', categoria: m.categoria, fecha: m.fecha, monto: m.monto, cuotas: n, van, cuota, termina: sumarMeses(m.fecha, n - 1) });
  }
  return { lista: lista.sort((a, b) => a.termina.localeCompare(b.termina)), alMes, unaCuota };
}

// ---------- 5. ¿Alcanzas a pagar cuando quedaste? ----------
// Con la cuota de hoy, cuándo terminas; si es después de la fecha acordada, cuánto tendrías que pagar al mes para cumplir
export function cumplePlazo(d, hoy = iso()) {
  if (!d.limite || !(d.saldo > 0)) return null;
  const plan = planPago(d.saldo, d.tasa, d.cuota), termina = d.cuota && plan.meses !== Infinity ? sumarMeses(hoy, plan.meses) : null;
  const vencido = d.limite < hoy, meses = Math.max(0, mesesEntre(hoy, d.limite));
  if (!vencido && termina && termina <= d.limite) return { ok: true, termina };
  return { ok: false, vencido, termina, meses, necesitas: meses >= 1 ? cuotaFija(d.saldo, d.tasa, meses) : Math.round(d.saldo) };
}
// La cuota fija que paga un saldo en n meses (tasa mensual en %)
export function cuotaFija(saldo, tasa, n) {
  const r = (Number(tasa) || 0) / 100;
  return Math.ceil(r ? (saldo * r) / (1 - Math.pow(1 + r, -n)) : saldo / n);
}

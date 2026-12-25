// Lo que comparten Finanzas (finanzas.js) y Recordatorios (recordatorios.js): fechas de pago, estado de cada pago y los
// recordatorios que salen solos. Va aparte para que esos dos archivos no se importen en círculo. finanzas.js lo re-exporta.
import { desdeIso, iso, sumarDias, diasEntre } from './fechas.js';

export const mesDe = (fecha) => fecha.slice(0, 7);
export function diasDelMes(mes) {
  const [a, m] = mes.split('-').map(Number);
  return new Date(a, m, 0).getDate();
}
export function sumarMeses(fecha, n) {
  const d = desdeIso(fecha), dia = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return iso(d);
}

// ---------- Pagos fijos, deudas y préstamos ----------
// Fecha de pago de un mes (día 31 en un mes de 30 → día 30)
export function fechaPago(dia, mes) {
  return mes + '-' + String(Math.min(Number(dia) || 1, diasDelMes(mes))).padStart(2, '0');
}
// ¿Ese movimiento paga ese mes? mesFijo: cuando se pagó por adelantado o atrasado, el mes que cubre (si no, el de su fecha)
export const cubreMes = (m, clave, mes) => m.fijo === clave && (m.mesFijo || mesDe(m.fecha)) === mes;
export function estadoFijo(fin, fijo, hoy = iso()) {
  const mes = mesDe(hoy), fecha = fechaPago(fijo.dia, mes);
  const pago = fin.movimientos.find((m) => cubreMes(m, fijo.id, mes));
  if (pago) return { estado: 'pagado', fecha, pago };
  const faltan = diasEntre(hoy, fecha);
  return { estado: faltan < 0 ? 'vencido' : faltan <= 5 ? 'pronto' : 'pendiente', fecha, faltan };
}
// Lo que falta pagar de uno fijo, mirando también el mes de al lado: lo del mes pasado sin pagar (hasta 15 días después, si
// ya se había pagado antes: uno nuevo no nace vencido) y, con este mes ya pagado, el próximo si cae en 7 días o menos.
// mes: el que se está pagando. Con todo al día devuelve el estado de este mes ('pagado')
export function pagoPendiente(fin, fijo, hoy = iso()) {
  const mes = mesDe(hoy), en = (n) => mesDe(sumarMeses(mes + '-01', n)), previo = en(-1), sigue = en(1), movs = fin.movimientos;
  const fPrevia = fechaPago(fijo.dia, previo), atraso = diasEntre(fPrevia, hoy);
  const venia = movs.some((m) => m.fijo === fijo.id && (m.mesFijo || mesDe(m.fecha)) < previo);
  const aMano = fijo.categoria && movs.some((m) => !m.fijo && m.categoria === fijo.categoria && mesDe(m.fecha) === previo && Math.abs(m.monto - fijo.monto) <= fijo.monto * 0.1);
  if (atraso > 0 && atraso <= 15 && venia && !aMano && !movs.some((m) => cubreMes(m, fijo.id, previo))) return { estado: 'vencido', fecha: fPrevia, faltan: -atraso, mes: previo };
  const s = estadoFijo(fin, fijo, hoy);
  if (s.estado === 'pagado') {
    const fecha = fechaPago(fijo.dia, sigue), faltan = diasEntre(hoy, fecha);
    if (faltan <= 7 && !movs.some((m) => cubreMes(m, fijo.id, sigue))) return { estado: faltan <= 5 ? 'pronto' : 'pendiente', fecha, faltan, mes: sigue };
  }
  return { ...s, mes };
}
export const claveDeuda = (d) => ({ id: 'deuda:' + d.id, dia: d.dia });
export const clavePrestamo = (p) => ({ id: 'prestamo:' + p.id, dia: p.dia });
export function estadoDeuda(fin, deuda, hoy = iso()) {
  return estadoFijo(fin, { id: 'deuda:' + deuda.id, dia: deuda.dia }, hoy);
}
export const interesPrestamo = (p) => Math.round(Math.max(0, p.monto || 0) * ((p.tasa || 0) / 100));
// Los intereses que no te pagan se van sumando, si el préstamo lo pide: p.acumula 'simple' (el % siempre sobre lo prestado) o
// 'compuesto' (también sobre los intereses atrasados), desde p.desde. Suman cada mes cumplido y el día de cobro (p.dia) es ese
// mismo día. Nada se guarda: se calcula con los movimientos, así borrar un pago o corregir la fecha deja todo bien, y dos
// equipos no lo suman dos veces. p.monto sigue siendo solo lo prestado
export const acumulaIntereses = (p) => (p.acumula === 'simple' || p.acumula === 'compuesto') && p.tasa > 0 && /^\d{4}-\d\d-\d\d$/.test(p.desde || '');
// { capital, interes (negativo: pagó por adelantado), total, renglones: [{ fecha, tipo: 'interes' | 'cobro' | 'presto', monto, total }] } a esa fecha
export function cuentaPrestamo(fin, p, hoy = iso()) {
  if (!acumulaIntereses(p)) return { capital: p.monto || 0, interes: 0, total: p.monto || 0, renglones: [] };
  const movs = fin.movimientos.filter((m) => m.prestamo === p.id && m.fecha >= p.desde).sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.creado || 0) - (b.creado || 0));
  let capital = (p.monto || 0) + movs.reduce((s, m) => s + (m.abono || 0), 0), interes = 0, i = 0;
  const renglones = [], anotar = (fecha, tipo, monto) => renglones.push({ fecha, tipo, monto, total: capital + interes });
  const mover = (m) => { capital -= m.abono || 0; interes -= m.interes || 0; anotar(m.fecha, m.tipo, m.monto); };
  const base = () => Math.max(0, capital + (p.acumula === 'compuesto' ? interes : 0));
  for (let n = 1, ini = p.desde; ; n++) {
    const fin = sumarMeses(p.desde, n), cierra = fin <= hoy, dias = diasEntre(ini, fin);
    // Lo que entra o sale a mitad de mes cuenta solo por los días que estuvo
    let suma = 0, desde = ini;
    for (; i < movs.length && movs[i].fecha < fin && movs[i].fecha <= hoy; i++) { suma += base() * diasEntre(desde, movs[i].fecha); desde = movs[i].fecha; mover(movs[i]); if (capital <= 0 && capital + interes <= 0) suma = 0; /* pagó todo: ese mes ya no suma */ }
    if (!cierra) break;
    suma += base() * diasEntre(desde, fin);
    const monto = Math.round((suma / dias) * (p.tasa / 100));
    if (monto) { interes += monto; anotar(fin, 'interes', monto); }
    ini = fin;
  }
  return { capital, interes, total: capital + interes, renglones };
}
export const totalPrestamo = (fin, p, hoy = iso()) => Math.max(0, cuentaPrestamo(fin, p, hoy).total);
// Cuándo suma el próximo mes
export function proximoInteres(p, hoy = iso()) {
  let n = 1;
  while (sumarMeses(p.desde, n) <= hoy) n++;
  return sumarMeses(p.desde, n);
}
// El interés que toca cobrar: los atrasados y, si faltan 7 días o menos, también el que viene
export function interesPorCobrar(fin, p, hoy = iso()) {
  if (!acumulaIntereses(p)) return interesPrestamo(p);
  const sigue = proximoInteres(p, hoy);
  return Math.max(0, cuentaPrestamo(fin, p, diasEntre(hoy, sigue) <= 7 ? sigue : hoy).interes);
}
export const estadoCobro = (fin, p, hoy = iso()) => estadoFijo(fin, { id: 'prestamo:' + p.id, dia: p.dia }, hoy);

// ---------- Recordatorios ----------
// km por día según las lecturas del odómetro de los últimos 90 días (para estimar la fecha de un cambio por km)
export function ritmoKm(lecturas, hoy = iso()) {
  const desde = sumarDias(hoy, -90), l = lecturas.filter((x) => x.fecha >= desde).sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (l.length < 2) return null;
  const dias = diasEntre(l[0].fecha, l[l.length - 1].fecha);
  return dias > 0 ? (l[l.length - 1].km - l[0].km) / dias : null;
}
export const kmActual = (lecturas) => (lecturas.length ? Math.max(...lecturas.map((x) => x.km)) : null);

// Recordatorios que salen solos de Finanzas: pagos fijos, cuotas de deudas e intereses por cobrar de este mes
// (y lo del mes pasado sin pagar o lo de los primeros días del que viene: pagoPendiente)
export function recordatoriosAutomaticos(fin, hoy = iso()) {
  const lista = [];
  for (const f of fin.fijos) {
    if (f.tipo === 'ingreso') continue; // el salario no es un pago
    const s = pagoPendiente(fin, f, hoy);
    if (s.estado !== 'pagado') lista.push({ tipo: 'fijo', id: f.id, nombre: f.nombre, monto: f.monto, ...s });
  }
  for (const d of fin.deudas) {
    if (!(d.saldo > 0) || !d.dia) continue;
    const s = pagoPendiente(fin, claveDeuda(d), hoy);
    if (s.estado !== 'pagado') lista.push({ tipo: 'deuda', id: d.id, nombre: 'Cuota ' + d.nombre, monto: d.cuota, ...s });
  }
  // Corte de las tarjetas, 3 días antes: lo que compres hasta ese día entra en el próximo pago
  for (const d of fin.deudas) {
    if (!d.corte || !(d.tipo === 'tarjeta' || (!d.tipo && d.metodo))) continue;
    const fecha = fechaPago(d.corte, mesDe(hoy)), faltan = diasEntre(hoy, fecha);
    if (faltan >= 0 && faltan <= 3) lista.push({ tipo: 'corte', id: d.id, nombre: 'Corte de ' + d.nombre, monto: Math.max(0, d.saldo || 0), estado: 'pronto', fecha, faltan });
  }
  for (const p of fin.prestamos || []) {
    if (p.saldado || !(p.monto > 0) || !p.tasa || !p.dia) continue;
    const s = pagoPendiente(fin, clavePrestamo(p), hoy);
    const monto = acumulaIntereses(p) ? Math.max(0, cuentaPrestamo(fin, p, s.fecha > hoy ? s.fecha : hoy).interes) : interesPrestamo(p);
    if (s.estado !== 'pagado' && monto) lista.push({ tipo: 'cobro', id: p.id, nombre: 'Cobrar intereses: ' + p.nombre, monto, ...s });
  }
  return lista.sort((a, b) => a.fecha.localeCompare(b.fecha));
}
